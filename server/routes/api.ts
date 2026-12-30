import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { ENV, isMarketApiConfigured } from '../config/env.ts';
import { getDbStatus, getStorageMode, repo, retryMongoConnection } from '../db/repository.ts';
import {
  attachAuth,
  AuthedRequest,
  clearAuthCookie,
  enforceCsrfOnCookieAuth,
  requireAdmin,
  requireAuth,
  resolveCartOwner,
  sanitizeUser,
  setAuthCookie,
  signUserToken,
} from '../middleware/auth.ts';
import {
  DEFAULT_MANDI_RESOURCE_ID,
  RAW_COMMODITY_DISCLAIMER,
  evaluateFreshness,
  fetchMandiRecords,
  refreshMarketPricesFromApi,
} from '../services/marketPriceService.ts';
import {
  createRazorpayOrder,
  getRazorpayPublicStatus,
  verifyRazorpaySignature,
} from '../services/razorpayService.ts';
import { CartItemRecord, OrderItemRecord, OrderStatus } from '../types.ts';

export const apiRouter = Router();

// Ensure async rejections in Express 4 routes forward to error middleware instead of crashing the server
for (const method of ['get', 'post', 'put', 'delete', 'patch'] as const) {
  const original = apiRouter[method].bind(apiRouter);
  (apiRouter as any)[method] = (path: any, ...handlers: any[]) => {
    const wrapped = handlers.map((fn) =>
      typeof fn === 'function' && fn.length < 4
        ? (req: any, res: any, next: any) => Promise.resolve(fn(req, res, next)).catch(next)
        : fn
    );
    return original(path, ...wrapped);
  };
}

apiRouter.use(attachAuth);

function isSafeImageUrl(url: string): boolean {
  if (!url) return true;
  if (url.startsWith('/src/assets/')) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function generateOrderNumber(): string {
  const datePart = new Date().toISOString().slice(2, 10).replace(/-/g, '');
  const rand = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `NAT-${datePart}-${rand}`;
}

async function hydrateProducts(includeInactive = false) {
  const [products, packages, marketPrices] = await Promise.all([
    repo.listProducts(includeInactive),
    repo.listPackages(),
    repo.listMarketPrices(),
  ]);

  const pkgByProduct = new Map<string, typeof packages>();
  for (const pk of packages) {
    const list = pkgByProduct.get(pk.productId) || [];
    list.push(pk);
    pkgByProduct.set(pk.productId, list);
  }

  const mktByProduct = new Map(marketPrices.map((m) => [m.productId, evaluateFreshness(m)]));

  return products.map((product) => ({
    ...product,
    packages: (pkgByProduct.get(product.id) || []).sort((a, b) => a.volumeLitres - b.volumeLitres),
    marketPrice: mktByProduct.get(product.id) || null,
  }));
}

async function hydrateCart(ownerKey: string) {
  const cart = await repo.getCart(ownerKey);
  const [products, packages, settings] = await Promise.all([
    repo.listProducts(true),
    repo.listPackages(),
    repo.getSettings(),
  ]);

  const prodMap = new Map(products.map((p) => [p.id, p]));
  const pkgMap = new Map(packages.map((pk) => [pk.id, pk]));

  const validItems: CartItemRecord[] = [];
  const hydratedItems = [];
  let subtotalInr = 0;

  for (const item of cart.items) {
    const product = prodMap.get(item.productId);
    const pkg = pkgMap.get(item.packageId);
    if (!product || !pkg || !product.active || !pkg.active) continue;

    const clampedQty = Math.max(1, Math.min(item.quantity, pkg.stock > 0 ? pkg.stock : 1));
    const inStock = pkg.stock >= item.quantity;
    const lineTotalInr = pkg.sellingPriceInr * item.quantity;

    validItems.push({ productId: item.productId, packageId: item.packageId, quantity: item.quantity });
    subtotalInr += lineTotalInr;

    hydratedItems.push({
      productId: product.id,
      slug: product.slug,
      productName: product.name,
      productNameTa: product.nameTa,
      imageUrl: product.imageUrl,
      visualKey: product.visualKey,
      packageId: pkg.id,
      packageLabel: pkg.label,
      sku: pkg.sku,
      unitPriceInr: pkg.sellingPriceInr,
      quantity: item.quantity,
      maxAllowedQuantity: pkg.stock,
      suggestedQuantity: clampedQty,
      inStock,
      lineTotalInr,
    });
  }

  const deliveryChargeInr =
    hydratedItems.length === 0
      ? 0
      : subtotalInr >= settings.freeDeliveryThresholdInr
      ? 0
      : settings.deliveryChargeInr;

  const totalInr = subtotalInr + deliveryChargeInr;

  return {
    id: cart.id,
    ownerKey,
    items: hydratedItems,
    itemCount: hydratedItems.reduce((sum, i) => sum + i.quantity, 0),
    subtotalInr,
    deliveryChargeInr,
    freeDeliveryThresholdInr: settings.freeDeliveryThresholdInr,
    totalInr,
    hasStockIssues: hydratedItems.some((i) => !i.inStock),
  };
}

// ============================================================
// PUBLIC HEALTH / STORE CONFIG
// ============================================================
apiRouter.get('/config', async (_req: Request, res: Response) => {
  const [settings, hasAdmin] = await Promise.all([repo.getSettings(), repo.hasAnyAdmin()]);
  const db = getDbStatus();
  res.json({
    storageMode: getStorageMode(),
    dbStatus: {
      mode: db.mode,
      mongoUriConfigured: db.mongoUriConfigured,
      connected: db.connected,
      lastError: null,
      hint: db.hint,
    },
    razorpay: getRazorpayPublicStatus(),
    marketApiConfigured: isMarketApiConfigured(),
    adminSetupRequired: !hasAdmin && !ENV.ADMIN_INITIAL_PASSWORD,
    settings,
  });
});

// ============================================================
// AUTHENTICATION & PROFILE
// ============================================================
const registerSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(150),
  mobile: z.string().trim().regex(/^[0-9+\-\s]{8,15}$/, 'Enter a valid mobile number'),
  password: z.string().min(8, 'Password must be at least 8 characters').max(100),
});

const loginSchema = z.object({
  email: z.string().trim().email().max(150),
  password: z.string().min(1).max(100),
});

apiRouter.post('/auth/register', async (req: AuthedRequest, res: Response) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid registration data.' });
    return;
  }
  const existing = await repo.findUserByEmail(parsed.data.email);
  if (existing) {
    res.status(409).json({ error: 'An account with this email already exists.' });
    return;
  }
  const passwordHash = await bcrypt.hash(parsed.data.password, 12);
  const user = await repo.createUser({
    name: parsed.data.name,
    email: parsed.data.email,
    mobile: parsed.data.mobile,
    passwordHash,
    role: 'customer',
  });
  const token = signUserToken(user);
  setAuthCookie(res, token);
  res.status(201).json({ user: sanitizeUser(user), token });
});

apiRouter.post('/auth/login', async (req: AuthedRequest, res: Response) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Enter a valid email and password.' });
    return;
  }
  const user = await repo.findUserByEmail(parsed.data.email);
  if (!user) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }
  const valid = await bcrypt.compare(parsed.data.password, user.passwordHash);
  if (!valid) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }
  const token = signUserToken(user);
  setAuthCookie(res, token);
  res.json({ user: sanitizeUser(user), token });
});

// One-time atomic bootstrap for first admin account when ADMIN_INITIAL_PASSWORD is not set in env
let adminBootstrapLock = false;
apiRouter.post('/auth/admin-setup', async (req: AuthedRequest, res: Response) => {
  if (ENV.ADMIN_INITIAL_PASSWORD) {
    res.status(403).json({ error: 'Admin account is configured via server environment variables.' });
    return;
  }
  if (adminBootstrapLock) {
    res.status(409).json({ error: 'Admin setup is already in progress.' });
    return;
  }
  adminBootstrapLock = true;
  try {
    const alreadyExists = await repo.hasAnyAdmin();
    if (alreadyExists) {
      res.status(403).json({ error: 'An administrator account has already been set up.' });
      return;
    }
    const parsed = z
      .object({
        name: z.string().trim().min(2).max(100),
        email: z.string().trim().email().max(150),
        password: z.string().min(8, 'Admin password must be at least 8 characters').max(100),
      })
      .safeParse(req.body);

    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid admin setup input.' });
      return;
    }

    const existingEmail = await repo.findUserByEmail(parsed.data.email);
    const passwordHash = await bcrypt.hash(parsed.data.password, 12);

    const admin = existingEmail
      ? await repo.updateUser(existingEmail.id, { role: 'admin', passwordHash, name: parsed.data.name })
      : await repo.createUser({
          name: parsed.data.name,
          email: parsed.data.email,
          mobile: '',
          passwordHash,
          role: 'admin',
        });

    if (!admin) {
      res.status(500).json({ error: 'Could not initialize administrator account.' });
      return;
    }
    const token = signUserToken(admin);
    setAuthCookie(res, token);
    res.status(201).json({ user: sanitizeUser(admin), token });
  } finally {
    adminBootstrapLock = false;
  }
});

apiRouter.post('/auth/logout', (_req: Request, res: Response) => {
  clearAuthCookie(res);
  res.json({ ok: true });
});

apiRouter.get('/auth/me', (req: AuthedRequest, res: Response) => {
  if (!req.user) {
    res.json({ user: null });
    return;
  }
  res.json({ user: sanitizeUser(req.user) });
});

const addressSchema = z.object({
  label: z.string().trim().min(1).max(40),
  fullName: z.string().trim().min(2).max(100),
  mobile: z.string().trim().regex(/^[0-9+\-\s]{8,15}$/),
  addressLine: z.string().trim().min(5).max(300),
  city: z.string().trim().min(2).max(80),
  state: z.string().trim().min(2).max(80),
  pinCode: z.string().trim().regex(/^\d{6}$/, 'PIN code must be 6 digits'),
  isDefault: z.boolean().optional(),
});

apiRouter.put('/profile', requireAuth, async (req: AuthedRequest, res: Response) => {
  const parsed = z
    .object({
      name: z.string().trim().min(2).max(100),
      mobile: z.string().trim().regex(/^[0-9+\-\s]{8,15}$/),
    })
    .safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid profile data.' });
    return;
  }
  const updated = await repo.updateUser(req.user!.id, parsed.data);
  res.json({ user: updated ? sanitizeUser(updated) : null });
});

apiRouter.post('/profile/addresses', requireAuth, async (req: AuthedRequest, res: Response) => {
  const parsed = addressSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid address.' });
    return;
  }
  const user = await repo.findUserById(req.user!.id);
  if (!user) {
    res.status(404).json({ error: 'User not found.' });
    return;
  }
  const newAddr = {
    id: `addr_${crypto.randomBytes(4).toString('hex')}`,
    ...parsed.data,
    isDefault: parsed.data.isDefault ?? user.addresses.length === 0,
  };
  const nextAddresses = user.addresses.map((a) => (newAddr.isDefault ? { ...a, isDefault: false } : a));
  nextAddresses.push(newAddr);
  const updated = await repo.updateUser(user.id, { addresses: nextAddresses });
  res.status(201).json({ user: updated ? sanitizeUser(updated) : null });
});

apiRouter.delete('/profile/addresses/:addressId', requireAuth, async (req: AuthedRequest, res: Response) => {
  const user = await repo.findUserById(req.user!.id);
  if (!user) {
    res.status(404).json({ error: 'User not found.' });
    return;
  }
  const nextAddresses = user.addresses.filter((a) => a.id !== req.params.addressId);
  const updated = await repo.updateUser(user.id, { addresses: nextAddresses });
  res.json({ user: updated ? sanitizeUser(updated) : null });
});

// ============================================================
// PRODUCTS & PUBLIC CATALOG
// ============================================================
apiRouter.get('/products', async (req: Request, res: Response) => {
  const q = String(req.query.q || '').trim().toLowerCase();
  const method = String(req.query.extraction || '').trim().toLowerCase();
  let items = await hydrateProducts(false);

  if (q) {
    items = items.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.nameTa.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.extractionMethod.toLowerCase().includes(q)
    );
  }
  if (method === 'chekku') {
    items = items.filter((p) => p.extractionMethod.toLowerCase().includes('chekku'));
  } else if (method === 'modern') {
    items = items.filter((p) => p.extractionMethod.toLowerCase().includes('modern'));
  }
  res.json({ products: items });
});

apiRouter.get('/products/:slugOrId', async (req: Request, res: Response) => {
  const key = req.params.slugOrId;
  const product = (await repo.getProductBySlug(key)) || (await repo.getProductById(key));
  if (!product || !product.active) {
    res.status(404).json({ error: 'Product not found.' });
    return;
  }
  const [packages, marketPrice] = await Promise.all([
    repo.listPackages(product.id),
    repo.getMarketPriceByProductId(product.id),
  ]);
  res.json({
    product: {
      ...product,
      packages: packages.filter((pk) => pk.active).sort((a, b) => a.volumeLitres - b.volumeLitres),
      marketPrice: marketPrice ? evaluateFreshness(marketPrice) : null,
    },
  });
});

// ============================================================
// MARKET REFERENCE PRICES (PUBLIC READ)
// ============================================================
apiRouter.get('/market-prices', async (_req: Request, res: Response) => {
  const [products, prices] = await Promise.all([repo.listProducts(true), repo.listMarketPrices()]);
  const prodMap = new Map(products.map((p) => [p.id, p]));
  res.json({
    apiConfigured: isMarketApiConfigured(),
    resourceId: ENV.DATA_GOV_IN_RESOURCE_ID || DEFAULT_MANDI_RESOURCE_ID,
    sourceProvider: 'Government of India OGD (AGMARKNET / data.gov.in)',
    rawCommodityDisclaimer: RAW_COMMODITY_DISCLAIMER,
    prices: prices.map((m) => ({
      ...evaluateFreshness(m),
      productName: prodMap.get(m.productId)?.name || m.commodityName,
      productSlug: prodMap.get(m.productId)?.slug || '',
    })),
  });
});

// Backend proxy for data.gov.in Mandi Market Price API (keeps DATA_GOV_IN_API_KEY strictly server-side & avoids browser CORS).
apiRouter.get('/market-prices/mandi', async (req: Request, res: Response) => {
  const parsed = z
    .object({
      state: z.string().trim().max(80).optional(),
      commodity: z.string().trim().max(80).optional(),
      limit: z.coerce.number().int().min(1).max(50).optional(),
    })
    .safeParse(req.query);

  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid mandi query parameters.' });
    return;
  }

  const state = parsed.data.state !== undefined ? parsed.data.state : 'Tamil Nadu';
  const commodity = parsed.data.commodity !== undefined ? parsed.data.commodity : 'Groundnut';
  const limit = parsed.data.limit ?? 10;

  const result = await fetchMandiRecords({ state, commodity, limit });
  res.json(result);
});

// ============================================================
// CART (SERVER-BACKED PERSISTENT)
// ============================================================
apiRouter.get('/cart', resolveCartOwner, async (req: AuthedRequest, res: Response) => {
  const cart = await hydrateCart(req.cartOwnerKey!);
  res.json({ cart });
});

apiRouter.post('/cart/items', resolveCartOwner, enforceCsrfOnCookieAuth, async (req: AuthedRequest, res: Response) => {
  const parsed = z
    .object({
      productId: z.string().min(1),
      packageId: z.string().min(1),
      quantity: z.number().int().min(1).max(25),
    })
    .safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid cart item.' });
    return;
  }

  const product = await repo.getProductById(parsed.data.productId);
  const pkg = await repo.getPackageById(parsed.data.packageId);
  if (!product || !product.active || !pkg || !pkg.active || pkg.productId !== product.id) {
    res.status(404).json({ error: 'Selected product or package size is unavailable.' });
    return;
  }
  if (pkg.stock <= 0) {
    res.status(400).json({ error: 'This package size is currently out of stock.' });
    return;
  }

  const cart = await repo.getCart(req.cartOwnerKey!);
  const nextItems = [...cart.items];
  const idx = nextItems.findIndex(
    (i) => i.productId === parsed.data.productId && i.packageId === parsed.data.packageId
  );

  const desiredQty = idx >= 0 ? nextItems[idx].quantity + parsed.data.quantity : parsed.data.quantity;
  if (desiredQty > pkg.stock) {
    res.status(400).json({ error: `Only ${pkg.stock} unit(s) available in stock for ${product.name} (${pkg.label}).` });
    return;
  }

  if (idx >= 0) nextItems[idx] = { ...nextItems[idx], quantity: desiredQty };
  else nextItems.push({ productId: parsed.data.productId, packageId: parsed.data.packageId, quantity: desiredQty });

  await repo.saveCart(req.cartOwnerKey!, nextItems, req.user?.id || null);
  res.json({ cart: await hydrateCart(req.cartOwnerKey!) });
});

apiRouter.put('/cart/items', resolveCartOwner, enforceCsrfOnCookieAuth, async (req: AuthedRequest, res: Response) => {
  const parsed = z
    .object({
      packageId: z.string().min(1),
      quantity: z.number().int().min(0).max(50),
    })
    .safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid cart quantity update.' });
    return;
  }

  const cart = await repo.getCart(req.cartOwnerKey!);
  if (parsed.data.quantity === 0) {
    const filtered = cart.items.filter((i) => i.packageId !== parsed.data.packageId);
    await repo.saveCart(req.cartOwnerKey!, filtered, req.user?.id || null);
    res.json({ cart: await hydrateCart(req.cartOwnerKey!) });
    return;
  }

  const pkg = await repo.getPackageById(parsed.data.packageId);
  if (!pkg || !pkg.active) {
    res.status(404).json({ error: 'Package not found.' });
    return;
  }
  if (parsed.data.quantity > pkg.stock) {
    res.status(400).json({ error: `Only ${pkg.stock} unit(s) available in stock.` });
    return;
  }

  const updated = cart.items.map((i) =>
    i.packageId === parsed.data.packageId ? { ...i, quantity: parsed.data.quantity } : i
  );
  await repo.saveCart(req.cartOwnerKey!, updated, req.user?.id || null);
  res.json({ cart: await hydrateCart(req.cartOwnerKey!) });
});

apiRouter.delete('/cart/items/:packageId', resolveCartOwner, enforceCsrfOnCookieAuth, async (req: AuthedRequest, res: Response) => {
  const cart = await repo.getCart(req.cartOwnerKey!);
  const filtered = cart.items.filter((i) => i.packageId !== req.params.packageId);
  await repo.saveCart(req.cartOwnerKey!, filtered, req.user?.id || null);
  res.json({ cart: await hydrateCart(req.cartOwnerKey!) });
});

apiRouter.delete('/cart', resolveCartOwner, enforceCsrfOnCookieAuth, async (req: AuthedRequest, res: Response) => {
  await repo.saveCart(req.cartOwnerKey!, [], req.user?.id || null);
  res.json({ cart: await hydrateCart(req.cartOwnerKey!) });
});

// Merge guest cart into signed-in customer cart
apiRouter.post('/cart/merge', requireAuth, async (req: AuthedRequest, res: Response) => {
  const guestId = req.cookies?.naturora_cart_id || req.body?.guestCartId;
  const userKey = `user:${req.user!.id}`;
  if (typeof guestId === 'string' && /^[a-zA-Z0-9_-]{12,64}$/.test(guestId)) {
    const guestCart = await repo.getCart(`guest:${guestId}`);
    if (guestCart.items.length > 0) {
      const userCart = await repo.getCart(userKey);
      const merged = [...userCart.items];
      for (const item of guestCart.items) {
        const pkg = await repo.getPackageById(item.packageId);
        if (!pkg || pkg.stock <= 0) continue;
        const idx = merged.findIndex((m) => m.packageId === item.packageId);
        if (idx >= 0) {
          merged[idx].quantity = Math.min(pkg.stock, merged[idx].quantity + item.quantity);
        } else {
          merged.push({ ...item, quantity: Math.min(pkg.stock, item.quantity) });
        }
      }
      await repo.saveCart(userKey, merged, req.user!.id);
      await repo.saveCart(`guest:${guestId}`, [], null);
    }
  }
  res.json({ cart: await hydrateCart(userKey) });
});

// ============================================================
// CHECKOUT & ORDERS (SERVER-SIDE VALIDATED TOTALS)
// ============================================================
const checkoutSchema = z.object({
  customer: z.object({
    name: z.string().trim().min(2, 'Enter your full name').max(100),
    mobile: z.string().trim().regex(/^[0-9+\-\s]{8,15}$/, 'Enter a valid mobile number'),
    email: z.string().trim().email('Enter a valid email address').max(150),
    address: z.string().trim().min(5, 'Enter a complete delivery address').max(300),
    city: z.string().trim().min(2, 'Enter your city').max(80),
    state: z.string().trim().min(2, 'Enter your state').max(80),
    pinCode: z.string().trim().regex(/^\d{6}$/, 'PIN code must be 6 digits'),
  }),
});

apiRouter.post('/orders', resolveCartOwner, enforceCsrfOnCookieAuth, async (req: AuthedRequest, res: Response) => {
  const parsed = checkoutSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid checkout details.' });
    return;
  }

  const cart = await repo.getCart(req.cartOwnerKey!);
  if (cart.items.length === 0) {
    res.status(400).json({ error: 'Your cart is empty.' });
    return;
  }

  // Re-validate every product, latest selling price, and stock on the server
  const orderItems: OrderItemRecord[] = [];
  const decremented: Array<{ packageId: string; quantity: number }> = [];
  let subtotalInr = 0;

  try {
    for (const item of cart.items) {
      const product = await repo.getProductById(item.productId);
      const pkg = await repo.getPackageById(item.packageId);
      if (!product || !product.active || !pkg || !pkg.active) {
        throw new Error('One or more items in your cart are no longer available.');
      }
      const ok = await repo.decrementStock(pkg.id, item.quantity);
      if (!ok) {
        throw new Error(`Insufficient stock for ${product.name} (${pkg.label}).`);
      }
      decremented.push({ packageId: pkg.id, quantity: item.quantity });

      const lineTotalInr = pkg.sellingPriceInr * item.quantity;
      subtotalInr += lineTotalInr;

      orderItems.push({
        productId: product.id,
        packageId: pkg.id,
        productName: product.name,
        packageLabel: pkg.label,
        sku: pkg.sku,
        unitPriceInr: pkg.sellingPriceInr,
        quantity: item.quantity,
        lineTotalInr,
      });
    }
  } catch (err) {
    for (const d of decremented) {
      await repo.restoreStock(d.packageId, d.quantity);
    }
    res.status(400).json({ error: err instanceof Error ? err.message : 'Stock validation failed.' });
    return;
  }

  const settings = await repo.getSettings();
  const deliveryChargeInr =
    subtotalInr >= settings.freeDeliveryThresholdInr ? 0 : settings.deliveryChargeInr;
  const totalInr = subtotalInr + deliveryChargeInr;

  const order = await repo.createOrder({
    orderNumber: generateOrderNumber(),
    userId: req.user?.id || null,
    customer: parsed.data.customer,
    items: orderItems,
    subtotalInr,
    deliveryChargeInr,
    totalInr,
    orderStatus: 'Pending',
    paymentStatus: 'Awaiting Payment',
    paymentMethod: 'razorpay',
    razorpayOrderId: null,
    razorpayPaymentId: null,
    statusHistory: [
      {
        status: 'Pending',
        note: 'Order created with server-verified prices. Awaiting payment.',
        updatedAt: new Date().toISOString(),
      },
    ],
  });

  await repo.saveCart(req.cartOwnerKey!, [], req.user?.id || null);

  res.status(201).json({ order });
});

apiRouter.get('/orders/my', requireAuth, async (req: AuthedRequest, res: Response) => {
  const orders = await repo.listOrders(req.user!.id);
  res.json({ orders });
});

apiRouter.get('/orders/:orderId', async (req: AuthedRequest, res: Response) => {
  const order = await repo.getOrderById(req.params.orderId);
  if (!order) {
    res.status(404).json({ error: 'Order not found.' });
    return;
  }
  // Enforce access check: logged-in owner or admin, OR email match query param for guest receipt view
  const emailQuery = String(req.query.email || '').trim().toLowerCase();
  const isAdmin = req.user?.role === 'admin';
  const isOwner = req.user && order.userId && req.user.id === order.userId;
  const matchesEmail = emailQuery && emailQuery === order.customer.email.toLowerCase();

  if (!isAdmin && !isOwner && !matchesEmail) {
    res.status(403).json({ error: 'Sign in or provide the order email to view this order.' });
    return;
  }
  res.json({ order });
});

// ============================================================
// RAZORPAY PAYMENT ENDPOINTS (HONEST — NEVER FAKES SUCCESS)
// ============================================================
apiRouter.post('/payments/razorpay/create-order', async (req: AuthedRequest, res: Response) => {
  const orderId = String(req.body?.orderId || '').trim();
  const email = String(req.body?.email || '').trim().toLowerCase();
  const order = await repo.getOrderById(orderId);
  if (!order) {
    res.status(404).json({ error: 'Order not found.' });
    return;
  }
  const isOwner = req.user && (req.user.role === 'admin' || req.user.id === order.userId);
  const matchesEmail = email && email === order.customer.email.toLowerCase();
  if (!isOwner && !matchesEmail) {
    res.status(403).json({ error: 'Not authorized to initiate payment for this order.' });
    return;
  }
  if (order.paymentStatus === 'Paid') {
    res.status(400).json({ error: 'This order is already paid.' });
    return;
  }

  const rpStatus = getRazorpayPublicStatus();
  if (!rpStatus.configured) {
    await repo.createPayment({
      orderId: order.id,
      orderNumber: order.orderNumber,
      provider: 'razorpay',
      mode: 'unconfigured',
      razorpayOrderId: null,
      razorpayPaymentId: null,
      razorpaySignatureVerified: false,
      amountInr: order.totalInr,
      currency: 'INR',
      status: 'unconfigured',
      note: 'Razorpay credentials (RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET) are not configured on the server. Order remains Pending Payment.',
    });
    res.status(503).json({
      configured: false,
      error:
        'Razorpay payment gateway credentials are not configured on this server. Your order is saved as Awaiting Payment; no charge has been processed.',
      order,
    });
    return;
  }

  try {
    const rpOrder = await createRazorpayOrder(order.totalInr, order.orderNumber);
    await repo.updateOrder(order.id, { razorpayOrderId: rpOrder.id });
    await repo.createPayment({
      orderId: order.id,
      orderNumber: order.orderNumber,
      provider: 'razorpay',
      mode: rpStatus.mode === 'live' ? 'live' : 'test',
      razorpayOrderId: rpOrder.id,
      razorpayPaymentId: null,
      razorpaySignatureVerified: false,
      amountInr: order.totalInr,
      currency: 'INR',
      status: 'created',
      note: `Razorpay ${rpStatus.mode} order created.`,
    });

    res.json({
      configured: true,
      mode: rpStatus.mode,
      keyId: rpStatus.keyId,
      razorpayOrderId: rpOrder.id,
      amount: rpOrder.amount,
      currency: rpOrder.currency,
      orderNumber: order.orderNumber,
      customer: {
        name: order.customer.name,
        email: order.customer.email,
        contact: order.customer.mobile,
      },
    });
  } catch (err) {
    res.status(502).json({
      error: `Could not create Razorpay payment order: ${err instanceof Error ? err.message : 'Gateway error'}`,
    });
  }
});

apiRouter.post('/payments/razorpay/verify', async (req: AuthedRequest, res: Response) => {
  const parsed = z
    .object({
      orderId: z.string().min(1),
      razorpay_order_id: z.string().min(1),
      razorpay_payment_id: z.string().min(1),
      razorpay_signature: z.string().min(1),
    })
    .safeParse(req.body);

  if (!parsed.success) {
    res.status(400).json({ error: 'Incomplete payment verification payload.' });
    return;
  }

  const order = await repo.getOrderById(parsed.data.orderId);
  if (!order) {
    res.status(404).json({ error: 'Order not found.' });
    return;
  }

  const isValid = verifyRazorpaySignature(
    parsed.data.razorpay_order_id,
    parsed.data.razorpay_payment_id,
    parsed.data.razorpay_signature
  );

  if (!isValid) {
    await repo.updatePaymentByRazorpayOrderId(parsed.data.razorpay_order_id, {
      razorpayPaymentId: parsed.data.razorpay_payment_id,
      razorpaySignatureVerified: false,
      status: 'failed',
      note: 'Signature verification failed.',
    });
    await repo.updateOrder(order.id, {
      paymentStatus: 'Failed',
      statusHistory: [
        ...order.statusHistory,
        {
          status: order.orderStatus,
          note: 'Payment signature verification failed.',
          updatedAt: new Date().toISOString(),
        },
      ],
    });
    res.status(400).json({ error: 'Payment signature verification failed.' });
    return;
  }

  await repo.updatePaymentByRazorpayOrderId(parsed.data.razorpay_order_id, {
    razorpayPaymentId: parsed.data.razorpay_payment_id,
    razorpaySignatureVerified: true,
    status: 'verified',
    note: 'Razorpay HMAC-SHA256 signature verified on server.',
  });

  const updatedOrder = await repo.updateOrder(order.id, {
    paymentStatus: 'Paid',
    orderStatus: 'Confirmed',
    razorpayPaymentId: parsed.data.razorpay_payment_id,
    statusHistory: [
      ...order.statusHistory,
      {
        status: 'Confirmed',
        note: `Payment verified via Razorpay (${parsed.data.razorpay_payment_id}).`,
        updatedAt: new Date().toISOString(),
      },
    ],
  });

  res.json({ verified: true, order: updatedOrder });
});

// ============================================================
// CONTACT ENQUIRIES (PUBLIC SUBMIT)
// ============================================================
apiRouter.post('/contact', async (req: Request, res: Response) => {
  const parsed = z
    .object({
      name: z.string().trim().min(2).max(100),
      email: z.string().trim().email().max(150),
      phone: z.string().trim().max(20).optional().default(''),
      subject: z.string().trim().min(2).max(140),
      message: z.string().trim().min(10, 'Please enter at least 10 characters').max(2000),
    })
    .safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid enquiry form.' });
    return;
  }
  const saved = await repo.createContactMessage(parsed.data);
  res.status(201).json({ enquiry: saved });
});

// ============================================================
// ADMIN ROUTES (PROTECTED)
// ============================================================
apiRouter.get('/admin/overview', requireAdmin, async (_req: AuthedRequest, res: Response) => {
  const [products, packages, orders, totalCustomers, messages, marketPrices] = await Promise.all([
    repo.listProducts(true),
    repo.listPackages(),
    repo.listOrders(),
    repo.countCustomers(),
    repo.listContactMessages(),
    repo.listMarketPrices(),
  ]);

  const verifiedSalesInr = orders
    .filter((o) => o.paymentStatus === 'Paid' && o.orderStatus !== 'Cancelled')
    .reduce((sum, o) => sum + o.totalInr, 0);

  const pendingOrders = orders.filter((o) => o.orderStatus === 'Pending').length;
  const lowStockPackages = packages.filter((pk) => pk.stock <= pk.lowStockThreshold);

  const productMap = new Map(products.map((p) => [p.id, p]));

  res.json({
    storageMode: getStorageMode(),
    dbStatus: getDbStatus(),
    marketApiConfigured: isMarketApiConfigured(),
    razorpay: getRazorpayPublicStatus(),
    metrics: {
      totalProducts: products.length,
      totalCustomers,
      totalOrders: orders.length,
      verifiedSalesInr,
      pendingOrders,
      lowStockCount: lowStockPackages.length,
      openEnquiries: messages.filter((m) => m.status !== 'Resolved').length,
      liveMarketQuotes: marketPrices.filter((m) => evaluateFreshness(m).status === 'live').length,
    },
    lowStockPackages: lowStockPackages.map((pk) => ({
      ...pk,
      productName: productMap.get(pk.productId)?.name || pk.productId,
    })),
    recentOrders: orders.slice(0, 6),
  });
});

apiRouter.post('/admin/database/reconnect', requireAdmin, async (_req: AuthedRequest, res: Response) => {
  const status = await retryMongoConnection();
  res.json({ dbStatus: status });
});

apiRouter.get('/admin/products', requireAdmin, async (_req: AuthedRequest, res: Response) => {
  res.json({ products: await hydrateProducts(true) });
});

const productUpsertSchema = z.object({
  name: z.string().trim().min(2).max(100),
  nameTa: z.string().trim().max(120).optional().default(''),
  slug: z.string().trim().regex(/^[a-z0-9-]+$/).min(2).max(100),
  category: z.string().trim().max(60).optional().default('Cooking Oil'),
  description: z.string().trim().min(10).max(1200),
  descriptionTa: z.string().trim().max(1200).optional().default(''),
  extractionMethod: z.string().trim().min(2).max(120),
  extractionMethodTa: z.string().trim().max(120).optional().default(''),
  culinaryNotes: z.string().trim().max(500).optional().default(''),
  culinaryNotesTa: z.string().trim().max(500).optional().default(''),
  storageNotes: z.string().trim().max(500).optional().default(''),
  storageNotesTa: z.string().trim().max(500).optional().default(''),
  commodityKeyword: z.string().trim().min(2).max(80),
  densityKgPerLitre: z.number().min(0.8).max(1.05).default(0.915),
  imageUrl: z.string().trim().max(500).optional().default(''),
  featured: z.boolean().optional().default(false),
  active: z.boolean().optional().default(true),
});

apiRouter.post('/admin/products', requireAdmin, async (req: AuthedRequest, res: Response) => {
  const parsed = productUpsertSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid product data.' });
    return;
  }
  if (!isSafeImageUrl(parsed.data.imageUrl)) {
    res.status(400).json({ error: 'Image URL must use http, https, or a valid local asset path.' });
    return;
  }
  const existing = await repo.getProductBySlug(parsed.data.slug);
  if (existing) {
    res.status(409).json({ error: 'A product with this slug already exists.' });
    return;
  }

  const product = await repo.createProduct({
    ...parsed.data,
    visualKey: parsed.data.slug.replace(/-oil$/, ''),
  });

  // Create default 4 package sizes if provided, else starter prices ready to edit
  const pkgInputs: Array<{ label: '500 ml' | '1 L' | '2 L' | '5 L'; vol: number; price: number; stock: number }> =
    Array.isArray(req.body?.packages) && req.body.packages.length > 0
      ? req.body.packages
      : [
          { label: '500 ml', vol: 0.5, price: 150, stock: 20 },
          { label: '1 L', vol: 1, price: 290, stock: 30 },
          { label: '2 L', vol: 2, price: 570, stock: 15 },
          { label: '5 L', vol: 5, price: 1390, stock: 10 },
        ];

  const short = product.slug.slice(0, 3).toUpperCase();
  for (const t of pkgInputs) {
    if (!['500 ml', '1 L', '2 L', '5 L'].includes(t.label)) continue;
    await repo.createPackage({
      productId: product.id,
      label: t.label,
      volumeLitres: t.label === '500 ml' ? 0.5 : t.label === '1 L' ? 1 : t.label === '2 L' ? 2 : 5,
      sku: `NAT-${short}-${t.label.replace(/\s+/g, '')}-${crypto.randomBytes(1).toString('hex').toUpperCase()}`,
      sellingPriceInr: Math.max(1, Number(t.price) || 1),
      stock: Math.max(0, Math.floor(Number(t.stock) || 0)),
      lowStockThreshold: 10,
      active: true,
    });
  }

  await repo.upsertMarketPrice(product.id, {
    commodityName: product.commodityKeyword,
    status: 'unavailable',
    sourceName: 'AGMARKNET / data.gov.in',
    sourceType: 'none',
    conversionFactorNote: `Density factor: ${product.densityKgPerLitre} kg/L`,
    note: 'Awaiting live API sync or admin-verified manual reference price.',
  });

  res.status(201).json({ product });
});

apiRouter.put('/admin/products/:id', requireAdmin, async (req: AuthedRequest, res: Response) => {
  const parsed = productUpsertSchema.partial().safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid product update.' });
    return;
  }
  if (parsed.data.imageUrl !== undefined && !isSafeImageUrl(parsed.data.imageUrl)) {
    res.status(400).json({ error: 'Invalid image URL protocol.' });
    return;
  }
  const updated = await repo.updateProduct(req.params.id, parsed.data);
  if (!updated) {
    res.status(404).json({ error: 'Product not found.' });
    return;
  }
  res.json({ product: updated });
});

apiRouter.delete('/admin/products/:id', requireAdmin, async (req: AuthedRequest, res: Response) => {
  const deleted = await repo.deleteProduct(req.params.id);
  if (!deleted) {
    res.status(404).json({ error: 'Product not found.' });
    return;
  }
  res.json({ ok: true });
});

apiRouter.put('/admin/packages/:packageId', requireAdmin, async (req: AuthedRequest, res: Response) => {
  const parsed = z
    .object({
      sellingPriceInr: z.number().min(1).max(100000).optional(),
      stock: z.number().int().min(0).max(100000).optional(),
      lowStockThreshold: z.number().int().min(0).max(1000).optional(),
      active: z.boolean().optional(),
    })
    .safeParse(req.body);

  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid package update.' });
    return;
  }

  const existing = await repo.getPackageById(req.params.packageId);
  if (!existing) {
    res.status(404).json({ error: 'Package not found.' });
    return;
  }

  const updated = await repo.updatePackage(existing.id, parsed.data);

  if (parsed.data.sellingPriceInr !== undefined && parsed.data.sellingPriceInr !== existing.sellingPriceInr) {
    const product = await repo.getProductById(existing.productId);
    await repo.appendPriceHistory({
      productId: existing.productId,
      productName: product?.name || existing.productId,
      packageId: existing.id,
      packageLabel: existing.label,
      priceType: 'selling',
      previousPriceInr: existing.sellingPriceInr,
      newPriceInr: parsed.data.sellingPriceInr,
      unit: `INR / ${existing.label}`,
      source: 'Admin Dashboard',
      changedBy: req.user!.email,
    });
  }

  res.json({ package: updated });
});

// Market price management
apiRouter.post('/admin/market-prices/refresh', requireAdmin, async (_req: AuthedRequest, res: Response) => {
  const result = await refreshMarketPricesFromApi();
  res.json(result);
});

apiRouter.put('/admin/market-prices/:productId/manual', requireAdmin, async (req: AuthedRequest, res: Response) => {
  const parsed = z
    .object({
      pricePerLitreInr: z.number().min(1).max(10000),
      marketLocation: z.string().trim().min(2).max(120),
      state: z.string().trim().max(80).optional().default(''),
      sourceName: z.string().trim().min(2).max(140),
      note: z.string().trim().max(300).optional().default(''),
    })
    .safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid manual market price.' });
    return;
  }

  const product = await repo.getProductById(req.params.productId);
  if (!product) {
    res.status(404).json({ error: 'Product not found.' });
    return;
  }
  const existing = await repo.getMarketPriceByProductId(product.id);
  const nowIso = new Date().toISOString();

  const updated = await repo.upsertMarketPrice(product.id, {
    commodityName: product.commodityKeyword,
    status: 'manual',
    pricePerLitreInr: Number(parsed.data.pricePerLitreInr.toFixed(2)),
    rawPrice: Number(parsed.data.pricePerLitreInr.toFixed(2)),
    rawUnit: 'INR / Litre',
    conversionFactorNote: 'Entered directly in INR per Litre by administrator',
    marketLocation: parsed.data.marketLocation,
    market: parsed.data.marketLocation,
    district: '',
    state: parsed.data.state,
    variety: 'Manual Reference',
    grade: '',
    minPrice: null,
    maxPrice: null,
    modalPrice: null,
    isRawCommodity: false,
    sourceName: `${parsed.data.sourceName} (Manually Updated)`,
    sourceType: 'manual',
    arrivalDate: nowIso.slice(0, 10),
    lastFetchedAt: nowIso,
    lastVerifiedAt: nowIso,
    note: parsed.data.note || 'Manually updated fallback reference price entered by admin. Not a live API quote.',
  });

  await repo.appendPriceHistory({
    productId: product.id,
    productName: product.name,
    packageId: null,
    packageLabel: '1 L reference',
    priceType: 'market_manual',
    previousPriceInr: existing?.pricePerLitreInr ?? null,
    newPriceInr: Number(parsed.data.pricePerLitreInr.toFixed(2)),
    unit: 'INR / L',
    source: `${parsed.data.sourceName} · ${parsed.data.marketLocation} (Manual)`,
    changedBy: req.user!.email,
  });

  res.json({ marketPrice: updated });
});

apiRouter.get('/admin/price-history', requireAdmin, async (_req: AuthedRequest, res: Response) => {
  res.json({ history: await repo.listPriceHistory(120) });
});

// Orders & payments
apiRouter.get('/admin/orders', requireAdmin, async (_req: AuthedRequest, res: Response) => {
  const [orders, payments] = await Promise.all([repo.listOrders(), repo.listPayments()]);
  res.json({ orders, payments });
});

apiRouter.put('/admin/orders/:orderId/status', requireAdmin, async (req: AuthedRequest, res: Response) => {
  const parsed = z
    .object({
      orderStatus: z.enum(['Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered', 'Cancelled']),
      note: z.string().trim().max(240).optional().default(''),
    })
    .safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid order status.' });
    return;
  }
  const order = await repo.getOrderById(req.params.orderId);
  if (!order) {
    res.status(404).json({ error: 'Order not found.' });
    return;
  }
  const nextStatus = parsed.data.orderStatus as OrderStatus;
  if (nextStatus === 'Cancelled' && order.orderStatus !== 'Cancelled') {
    for (const item of order.items) {
      await repo.restoreStock(item.packageId, item.quantity);
    }
  }
  const updated = await repo.updateOrder(order.id, {
    orderStatus: nextStatus,
    statusHistory: [
      ...order.statusHistory,
      {
        status: nextStatus,
        note: parsed.data.note || `Updated to ${nextStatus} by ${req.user!.name}.`,
        updatedAt: new Date().toISOString(),
      },
    ],
  });
  res.json({ order: updated });
});

// Customers
apiRouter.get('/admin/customers', requireAdmin, async (_req: AuthedRequest, res: Response) => {
  const [users, orders] = await Promise.all([repo.listUsers(), repo.listOrders()]);
  const customers = users
    .filter((u) => u.role === 'customer')
    .map((u) => {
      const custOrders = orders.filter((o) => o.userId === u.id);
      return {
        ...sanitizeUser(u),
        orderCount: custOrders.length,
        totalOrderedInr: custOrders.reduce((s, o) => s + o.totalInr, 0),
        orders: custOrders.map((o) => ({
          id: o.id,
          orderNumber: o.orderNumber,
          totalInr: o.totalInr,
          orderStatus: o.orderStatus,
          paymentStatus: o.paymentStatus,
          createdAt: o.createdAt,
        })),
      };
    });
  res.json({ customers });
});

// Contact messages
apiRouter.get('/admin/contact-messages', requireAdmin, async (_req: AuthedRequest, res: Response) => {
  res.json({ messages: await repo.listContactMessages() });
});

apiRouter.put('/admin/contact-messages/:id', requireAdmin, async (req: AuthedRequest, res: Response) => {
  const parsed = z
    .object({
      status: z.enum(['New', 'In Review', 'Resolved']),
      adminNote: z.string().trim().max(500).optional().default(''),
    })
    .safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid enquiry update.' });
    return;
  }
  const updated = await repo.updateContactMessage(req.params.id, parsed.data);
  if (!updated) {
    res.status(404).json({ error: 'Enquiry not found.' });
    return;
  }
  res.json({ message: updated });
});

// Store settings (delivery fee, free shipping threshold, editable company info placeholders)
apiRouter.put('/admin/settings', requireAdmin, async (req: AuthedRequest, res: Response) => {
  const parsed = z
    .object({
      deliveryChargeInr: z.number().min(0).max(1000).optional(),
      freeDeliveryThresholdInr: z.number().min(0).max(50000).optional(),
      companyAddressPlaceholder: z.string().trim().max(300).optional(),
      companyPhonePlaceholder: z.string().trim().max(100).optional(),
      companyEmailPlaceholder: z.string().trim().max(150).optional(),
      companyHoursPlaceholder: z.string().trim().max(150).optional(),
      companyRegistrationPlaceholder: z.string().trim().max(200).optional(),
    })
    .safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid store settings.' });
    return;
  }
  const settings = await repo.updateSettings(parsed.data);
  res.json({ settings });
});

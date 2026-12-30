import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { ENV } from '../config/env.ts';
import {
  CartModel,
  ContactMessageModel,
  MarketPriceModel,
  OrderModel,
  PaymentModel,
  PriceHistoryModel,
  ProductModel,
  ProductPackageModel,
  StoreSettingsModel,
  UserModel,
} from '../models/mongooseModels.ts';
import {
  CartItemRecord,
  CartRecord,
  ContactMessageRecord,
  MarketPriceRecord,
  OrderRecord,
  PaymentRecord,
  PriceHistoryRecord,
  ProductPackageRecord,
  ProductRecord,
  PublicStoreSnapshot,
  StoreSettingsRecord,
  UserRecord,
} from '../types.ts';
import { buildSeedData } from './seedData.ts';

type StorageMode = 'mongodb' | 'local-file';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_FILE = path.join(DATA_DIR, 'naturora-store.json');

let mode: StorageMode = 'local-file';
let initPromise: Promise<void> | null = null;
let fileCache: PublicStoreSnapshot | null = null;
let lastConnectionError: string | null = null;

function sanitizeMongoError(raw: unknown): string {
  const text = raw instanceof Error ? raw.message : String(raw);
  // Strip any URI/credentials if a driver error ever echoes them
  return text.replace(/mongodb(\+srv)?:\/\/[^\s'"]+/gi, 'mongodb***');
}

function uid(prefix: string): string {
  return `${prefix}_${crypto.randomBytes(6).toString('hex')}`;
}

function stripMongo<T>(doc: any): T {
  if (!doc) return doc;
  const plain = typeof doc.toObject === 'function' ? doc.toObject() : { ...doc };
  delete plain._id;
  delete plain.__v;
  if (plain.createdAt instanceof Date) plain.createdAt = plain.createdAt.toISOString();
  if (plain.updatedAt instanceof Date) plain.updatedAt = plain.updatedAt.toISOString();
  return plain as T;
}

function loadLocalStore(): PublicStoreSnapshot {
  if (fileCache) return fileCache;
  fs.mkdirSync(DATA_DIR, { recursive: true });
  if (fs.existsSync(STORE_FILE)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(STORE_FILE, 'utf-8'));
      fileCache = parsed;
      return fileCache!;
    } catch {
      // Recreate cleanly if corrupt
    }
  }
  const seeded = buildSeedData();
  fileCache = {
    users: [],
    products: seeded.products,
    packages: seeded.packages,
    marketPrices: seeded.marketPrices,
    carts: [],
    orders: [],
    payments: [],
    contactMessages: [],
    priceHistory: [],
    settings: seeded.settings,
  };
  saveLocalStore(fileCache);
  return fileCache;
}

function saveLocalStore(snapshot: PublicStoreSnapshot): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmpFile = `${STORE_FILE}.${crypto.randomBytes(4).toString('hex')}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(snapshot, null, 2), 'utf-8');
  fs.renameSync(tmpFile, STORE_FILE);
  fileCache = snapshot;
}

async function ensureEnvAdminUser(): Promise<void> {
  if (!ENV.ADMIN_INITIAL_EMAIL || !ENV.ADMIN_INITIAL_PASSWORD) return;
  const existing = await repo.findUserByEmail(ENV.ADMIN_INITIAL_EMAIL);
  if (existing) {
    if (existing.role !== 'admin') {
      await repo.updateUser(existing.id, { role: 'admin' });
    }
    return;
  }
  const passwordHash = await bcrypt.hash(ENV.ADMIN_INITIAL_PASSWORD, 12);
  await repo.createUser({
    name: 'NATURORA Admin',
    email: ENV.ADMIN_INITIAL_EMAIL,
    mobile: '',
    passwordHash,
    role: 'admin',
  });
}

async function seedMongoIfEmpty(): Promise<void> {
  const count = await ProductModel.countDocuments();
  const seeded = buildSeedData();
  if (count === 0) {
    await ProductModel.insertMany(seeded.products);
    await ProductPackageModel.insertMany(seeded.packages);
    await MarketPriceModel.insertMany(seeded.marketPrices);
  }
  const settingsCount = await StoreSettingsModel.countDocuments({ id: 'default' });
  if (settingsCount === 0) {
    await StoreSettingsModel.create(seeded.settings);
  }
}

async function tryConnectMongo(): Promise<boolean> {
  if (!ENV.MONGODB_URI) {
    lastConnectionError = null;
    return false;
  }
  try {
    if (mongoose.connection.readyState === 1) {
      mode = 'mongodb';
      lastConnectionError = null;
      return true;
    }
    await mongoose.connect(ENV.MONGODB_URI, {
      serverSelectionTimeoutMS: 10000,
      connectTimeoutMS: 10000,
      family: 4,
    });
    mode = 'mongodb';
    lastConnectionError = null;
    await seedMongoIfEmpty();
    await ensureEnvAdminUser();
    console.log('[DB] Connected to MongoDB via Mongoose.');
    return true;
  } catch (err) {
    await mongoose.disconnect().catch(() => {});
    lastConnectionError = sanitizeMongoError(err);
    console.warn(
      `[DB] MongoDB unavailable; using local persistent repository fallback. Ensure Atlas Network Access allows 0.0.0.0/0 and cluster is active. (${lastConnectionError})`
    );
    return false;
  }
}

export async function initDatabase(): Promise<StorageMode> {
  if (!initPromise) {
    initPromise = (async () => {
      if (ENV.MONGODB_URI) {
        const connected = await tryConnectMongo();
        if (connected) return;
      }
      mode = 'local-file';
      loadLocalStore();
      await ensureEnvAdminUser();
      if (!ENV.MONGODB_URI) {
        console.log('[DB] Running with local persistent file repository (configure MONGODB_URI to connect MongoDB Atlas).');
      }
    })();
  }
  await initPromise;
  return mode;
}

export async function retryMongoConnection() {
  const connected = await tryConnectMongo();
  if (!connected) {
    mode = 'local-file';
    loadLocalStore();
  }
  return getDbStatus();
}

export function getStorageMode(): StorageMode {
  return mode;
}

export function getDbStatus() {
  return {
    mode,
    mongoUriConfigured: Boolean(ENV.MONGODB_URI),
    connected: mode === 'mongodb' && mongoose.connection.readyState === 1,
    lastError: lastConnectionError,
    hint:
      mode !== 'mongodb' && ENV.MONGODB_URI
        ? 'In MongoDB Atlas, go to Security → Network Access and add 0.0.0.0/0 (Allow Access from Anywhere), verify your M0 cluster is not paused, and confirm the database username/password in MONGODB_URI.'
        : null,
  };
}

export const repo = {
  // ---------------- USERS ----------------
  async hasAnyAdmin(): Promise<boolean> {
    if (mode === 'mongodb') {
      const c = await UserModel.countDocuments({ role: 'admin' });
      return c > 0;
    }
    return loadLocalStore().users.some((u) => u.role === 'admin');
  },

  async countCustomers(): Promise<number> {
    if (mode === 'mongodb') {
      return UserModel.countDocuments({ role: 'customer' });
    }
    return loadLocalStore().users.filter((u) => u.role === 'customer').length;
  },

  async listUsers(): Promise<UserRecord[]> {
    if (mode === 'mongodb') {
      const docs = await UserModel.find().sort({ createdAt: -1 }).lean();
      return docs.map((d) => stripMongo<UserRecord>(d));
    }
    return [...loadLocalStore().users].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async findUserByEmail(email: string): Promise<UserRecord | null> {
    const normalized = email.trim().toLowerCase();
    if (mode === 'mongodb') {
      const doc = await UserModel.findOne({ email: normalized }).lean();
      return doc ? stripMongo<UserRecord>(doc) : null;
    }
    return loadLocalStore().users.find((u) => u.email.toLowerCase() === normalized) || null;
  },

  async findUserById(id: string): Promise<UserRecord | null> {
    if (mode === 'mongodb') {
      const doc = await UserModel.findOne({ id }).lean();
      return doc ? stripMongo<UserRecord>(doc) : null;
    }
    return loadLocalStore().users.find((u) => u.id === id) || null;
  },

  async createUser(input: {
    name: string;
    email: string;
    mobile?: string;
    passwordHash: string;
    role: 'customer' | 'admin';
  }): Promise<UserRecord> {
    const now = new Date().toISOString();
    const record: UserRecord = {
      id: uid('usr'),
      name: input.name.trim(),
      email: input.email.trim().toLowerCase(),
      mobile: (input.mobile || '').trim(),
      passwordHash: input.passwordHash,
      role: input.role,
      addresses: [],
      createdAt: now,
      updatedAt: now,
    };
    if (mode === 'mongodb') {
      await UserModel.create(record);
      return record;
    }
    const store = loadLocalStore();
    store.users.push(record);
    saveLocalStore(store);
    return record;
  },

  async updateUser(id: string, patch: Partial<Pick<UserRecord, 'name' | 'mobile' | 'role' | 'addresses' | 'passwordHash'>>): Promise<UserRecord | null> {
    const now = new Date().toISOString();
    if (mode === 'mongodb') {
      const doc = await UserModel.findOneAndUpdate(
        { id },
        { $set: { ...patch, updatedAt: now } },
        { new: true }
      ).lean();
      return doc ? stripMongo<UserRecord>(doc) : null;
    }
    const store = loadLocalStore();
    const idx = store.users.findIndex((u) => u.id === id);
    if (idx === -1) return null;
    store.users[idx] = { ...store.users[idx], ...patch, updatedAt: now };
    saveLocalStore(store);
    return store.users[idx];
  },

  // ---------------- PRODUCTS ----------------
  async listProducts(includeInactive = false): Promise<ProductRecord[]> {
    if (mode === 'mongodb') {
      const filter = includeInactive ? {} : { active: true };
      const docs = await ProductModel.find(filter).sort({ createdAt: 1 }).lean();
      return docs.map((d) => stripMongo<ProductRecord>(d));
    }
    const rows = loadLocalStore().products;
    return includeInactive ? [...rows] : rows.filter((p) => p.active);
  },

  async getProductById(id: string): Promise<ProductRecord | null> {
    if (mode === 'mongodb') {
      const doc = await ProductModel.findOne({ id }).lean();
      return doc ? stripMongo<ProductRecord>(doc) : null;
    }
    return loadLocalStore().products.find((p) => p.id === id) || null;
  },

  async getProductBySlug(slug: string): Promise<ProductRecord | null> {
    const normalized = slug.trim().toLowerCase();
    if (mode === 'mongodb') {
      const doc = await ProductModel.findOne({ slug: normalized }).lean();
      return doc ? stripMongo<ProductRecord>(doc) : null;
    }
    return loadLocalStore().products.find((p) => p.slug === normalized) || null;
  },

  async createProduct(input: Omit<ProductRecord, 'id' | 'createdAt' | 'updatedAt'>): Promise<ProductRecord> {
    const now = new Date().toISOString();
    const record: ProductRecord = {
      ...input,
      id: uid('prod'),
      createdAt: now,
      updatedAt: now,
    };
    if (mode === 'mongodb') {
      await ProductModel.create(record);
      return record;
    }
    const store = loadLocalStore();
    store.products.push(record);
    saveLocalStore(store);
    return record;
  },

  async updateProduct(id: string, patch: Partial<Omit<ProductRecord, 'id' | 'createdAt'>>): Promise<ProductRecord | null> {
    const now = new Date().toISOString();
    if (mode === 'mongodb') {
      const doc = await ProductModel.findOneAndUpdate(
        { id },
        { $set: { ...patch, updatedAt: now } },
        { new: true }
      ).lean();
      return doc ? stripMongo<ProductRecord>(doc) : null;
    }
    const store = loadLocalStore();
    const idx = store.products.findIndex((p) => p.id === id);
    if (idx === -1) return null;
    store.products[idx] = { ...store.products[idx], ...patch, updatedAt: now };
    saveLocalStore(store);
    return store.products[idx];
  },

  async deleteProduct(id: string): Promise<boolean> {
    if (mode === 'mongodb') {
      const res = await ProductModel.deleteOne({ id });
      await ProductPackageModel.deleteMany({ productId: id });
      await MarketPriceModel.deleteMany({ productId: id });
      return (res.deletedCount || 0) > 0;
    }
    const store = loadLocalStore();
    const before = store.products.length;
    store.products = store.products.filter((p) => p.id !== id);
    store.packages = store.packages.filter((pk) => pk.productId !== id);
    store.marketPrices = store.marketPrices.filter((mp) => mp.productId !== id);
    saveLocalStore(store);
    return store.products.length < before;
  },

  // ---------------- PACKAGES ----------------
  async listPackages(productId?: string): Promise<ProductPackageRecord[]> {
    if (mode === 'mongodb') {
      const filter = productId ? { productId } : {};
      const docs = await ProductPackageModel.find(filter).sort({ volumeLitres: 1 }).lean();
      return docs.map((d) => stripMongo<ProductPackageRecord>(d));
    }
    const rows = loadLocalStore().packages;
    const filtered = productId ? rows.filter((p) => p.productId === productId) : rows;
    return [...filtered].sort((a, b) => a.volumeLitres - b.volumeLitres);
  },

  async getPackageById(id: string): Promise<ProductPackageRecord | null> {
    if (mode === 'mongodb') {
      const doc = await ProductPackageModel.findOne({ id }).lean();
      return doc ? stripMongo<ProductPackageRecord>(doc) : null;
    }
    return loadLocalStore().packages.find((p) => p.id === id) || null;
  },

  async createPackage(input: Omit<ProductPackageRecord, 'id' | 'createdAt' | 'updatedAt'>): Promise<ProductPackageRecord> {
    const now = new Date().toISOString();
    const record: ProductPackageRecord = {
      ...input,
      id: uid('pkg'),
      createdAt: now,
      updatedAt: now,
    };
    if (mode === 'mongodb') {
      await ProductPackageModel.create(record);
      return record;
    }
    const store = loadLocalStore();
    store.packages.push(record);
    saveLocalStore(store);
    return record;
  },

  async updatePackage(
    id: string,
    patch: Partial<Pick<ProductPackageRecord, 'sellingPriceInr' | 'stock' | 'lowStockThreshold' | 'active' | 'sku'>>
  ): Promise<ProductPackageRecord | null> {
    const now = new Date().toISOString();
    if (mode === 'mongodb') {
      const doc = await ProductPackageModel.findOneAndUpdate(
        { id },
        { $set: { ...patch, updatedAt: now } },
        { new: true }
      ).lean();
      return doc ? stripMongo<ProductPackageRecord>(doc) : null;
    }
    const store = loadLocalStore();
    const idx = store.packages.findIndex((p) => p.id === id);
    if (idx === -1) return null;
    store.packages[idx] = { ...store.packages[idx], ...patch, updatedAt: now };
    saveLocalStore(store);
    return store.packages[idx];
  },

  async decrementStock(packageId: string, quantity: number): Promise<boolean> {
    const now = new Date().toISOString();
    if (mode === 'mongodb') {
      const res = await ProductPackageModel.findOneAndUpdate(
        { id: packageId, stock: { $gte: quantity } },
        { $inc: { stock: -quantity }, $set: { updatedAt: now } },
        { new: true }
      );
      return Boolean(res);
    }
    const store = loadLocalStore();
    const idx = store.packages.findIndex((p) => p.id === packageId);
    if (idx === -1 || store.packages[idx].stock < quantity) return false;
    store.packages[idx] = {
      ...store.packages[idx],
      stock: store.packages[idx].stock - quantity,
      updatedAt: now,
    };
    saveLocalStore(store);
    return true;
  },

  async restoreStock(packageId: string, quantity: number): Promise<void> {
    const now = new Date().toISOString();
    if (mode === 'mongodb') {
      await ProductPackageModel.findOneAndUpdate(
        { id: packageId },
        { $inc: { stock: quantity }, $set: { updatedAt: now } }
      );
      return;
    }
    const store = loadLocalStore();
    const idx = store.packages.findIndex((p) => p.id === packageId);
    if (idx !== -1) {
      store.packages[idx] = {
        ...store.packages[idx],
        stock: store.packages[idx].stock + quantity,
        updatedAt: now,
      };
      saveLocalStore(store);
    }
  },

  // ---------------- MARKET PRICES ----------------
  async listMarketPrices(): Promise<MarketPriceRecord[]> {
    if (mode === 'mongodb') {
      const docs = await MarketPriceModel.find().lean();
      return docs.map((d) => stripMongo<MarketPriceRecord>(d));
    }
    return [...loadLocalStore().marketPrices];
  },

  async getMarketPriceByProductId(productId: string): Promise<MarketPriceRecord | null> {
    if (mode === 'mongodb') {
      const doc = await MarketPriceModel.findOne({ productId }).lean();
      return doc ? stripMongo<MarketPriceRecord>(doc) : null;
    }
    return loadLocalStore().marketPrices.find((m) => m.productId === productId) || null;
  },

  async upsertMarketPrice(productId: string, data: Partial<MarketPriceRecord> & { commodityName: string }): Promise<MarketPriceRecord> {
    const now = new Date().toISOString();
    const existing = await repo.getMarketPriceByProductId(productId);
    const next: MarketPriceRecord = {
      id: existing?.id || `mkt_${productId}`,
      productId,
      commodityName: data.commodityName,
      status: data.status ?? existing?.status ?? 'unavailable',
      pricePerLitreInr: data.pricePerLitreInr !== undefined ? data.pricePerLitreInr : (existing?.pricePerLitreInr ?? null),
      rawPrice: data.rawPrice !== undefined ? data.rawPrice : (existing?.rawPrice ?? null),
      rawUnit: data.rawUnit ?? existing?.rawUnit ?? '',
      conversionFactorNote: data.conversionFactorNote ?? existing?.conversionFactorNote ?? '',
      marketLocation: data.marketLocation ?? existing?.marketLocation ?? '',
      market: data.market ?? existing?.market ?? '',
      district: data.district ?? existing?.district ?? '',
      state: data.state ?? existing?.state ?? '',
      variety: data.variety ?? existing?.variety ?? '',
      grade: data.grade ?? existing?.grade ?? '',
      minPrice: data.minPrice !== undefined ? data.minPrice : (existing?.minPrice ?? null),
      maxPrice: data.maxPrice !== undefined ? data.maxPrice : (existing?.maxPrice ?? null),
      modalPrice: data.modalPrice !== undefined ? data.modalPrice : (existing?.modalPrice ?? null),
      isRawCommodity: data.isRawCommodity !== undefined ? data.isRawCommodity : (existing?.isRawCommodity ?? false),
      sourceName: data.sourceName ?? existing?.sourceName ?? '',
      sourceType: data.sourceType ?? existing?.sourceType ?? 'none',
      arrivalDate: data.arrivalDate ?? existing?.arrivalDate ?? '',
      lastFetchedAt: data.lastFetchedAt !== undefined ? data.lastFetchedAt : (existing?.lastFetchedAt ?? null),
      lastVerifiedAt: data.lastVerifiedAt !== undefined ? data.lastVerifiedAt : (existing?.lastVerifiedAt ?? null),
      note: data.note ?? existing?.note ?? '',
      updatedAt: now,
    };
    if (mode === 'mongodb') {
      await MarketPriceModel.findOneAndUpdate({ productId }, { $set: next }, { upsert: true, new: true });
      return next;
    }
    const store = loadLocalStore();
    const idx = store.marketPrices.findIndex((m) => m.productId === productId);
    if (idx === -1) store.marketPrices.push(next);
    else store.marketPrices[idx] = next;
    saveLocalStore(store);
    return next;
  },

  // ---------------- CARTS ----------------
  async getCart(ownerKey: string): Promise<CartRecord> {
    const now = new Date().toISOString();
    if (mode === 'mongodb') {
      const existing = await CartModel.findOne({ ownerKey }).lean();
      if (existing) return stripMongo<CartRecord>(existing);
      try {
        const doc = await CartModel.findOneAndUpdate(
          { ownerKey },
          {
            $setOnInsert: {
              id: uid('crt'),
              userId: null,
              items: [],
            },
          },
          { upsert: true, new: true }
        ).lean();
        return stripMongo<CartRecord>(doc);
      } catch (err: any) {
        // Concurrent request inserted the cart simultaneously; read the winning document
        if (err?.code === 11000) {
          const retry = await CartModel.findOne({ ownerKey }).lean();
          if (retry) return stripMongo<CartRecord>(retry);
        }
        throw err;
      }
    }
    const store = loadLocalStore();
    const found = store.carts.find((c) => c.ownerKey === ownerKey);
    if (found) return found;
    const fresh: CartRecord = { id: uid('crt'), ownerKey, userId: null, items: [], updatedAt: now };
    store.carts.push(fresh);
    saveLocalStore(store);
    return fresh;
  },

  async saveCart(ownerKey: string, items: CartItemRecord[], userId: string | null = null): Promise<CartRecord> {
    const now = new Date().toISOString();
    const clean = items.filter((i) => i.quantity > 0);
    if (mode === 'mongodb') {
      try {
        const doc = await CartModel.findOneAndUpdate(
          { ownerKey },
          {
            $set: { items: clean, userId },
            $setOnInsert: { id: uid('crt') },
          },
          { upsert: true, new: true }
        ).lean();
        return stripMongo<CartRecord>(doc);
      } catch (err: any) {
        if (err?.code === 11000) {
          const doc = await CartModel.findOneAndUpdate(
            { ownerKey },
            { $set: { items: clean, userId } },
            { new: true }
          ).lean();
          if (doc) return stripMongo<CartRecord>(doc);
        }
        throw err;
      }
    }
    const store = loadLocalStore();
    const idx = store.carts.findIndex((c) => c.ownerKey === ownerKey);
    if (idx === -1) {
      const fresh: CartRecord = { id: uid('crt'), ownerKey, userId, items: clean, updatedAt: now };
      store.carts.push(fresh);
      saveLocalStore(store);
      return fresh;
    }
    store.carts[idx] = { ...store.carts[idx], items: clean, userId: userId ?? store.carts[idx].userId, updatedAt: now };
    saveLocalStore(store);
    return store.carts[idx];
  },

  // ---------------- ORDERS ----------------
  async listOrders(userId?: string): Promise<OrderRecord[]> {
    if (mode === 'mongodb') {
      const filter = userId ? { userId } : {};
      const docs = await OrderModel.find(filter).sort({ createdAt: -1 }).lean();
      return docs.map((d) => stripMongo<OrderRecord>(d));
    }
    const rows = loadLocalStore().orders;
    const filtered = userId ? rows.filter((o) => o.userId === userId) : rows;
    return [...filtered].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async getOrderById(id: string): Promise<OrderRecord | null> {
    if (mode === 'mongodb') {
      const doc = await OrderModel.findOne({ $or: [{ id }, { orderNumber: id }] }).lean();
      return doc ? stripMongo<OrderRecord>(doc) : null;
    }
    return loadLocalStore().orders.find((o) => o.id === id || o.orderNumber === id) || null;
  },

  async createOrder(input: Omit<OrderRecord, 'id' | 'createdAt' | 'updatedAt'>): Promise<OrderRecord> {
    const now = new Date().toISOString();
    const record: OrderRecord = {
      ...input,
      id: uid('ord'),
      createdAt: now,
      updatedAt: now,
    };
    if (mode === 'mongodb') {
      await OrderModel.create(record);
      return record;
    }
    const store = loadLocalStore();
    store.orders.unshift(record);
    saveLocalStore(store);
    return record;
  },

  async updateOrder(id: string, patch: Partial<OrderRecord>): Promise<OrderRecord | null> {
    const now = new Date().toISOString();
    if (mode === 'mongodb') {
      const doc = await OrderModel.findOneAndUpdate(
        { id },
        { $set: { ...patch, updatedAt: now } },
        { new: true }
      ).lean();
      return doc ? stripMongo<OrderRecord>(doc) : null;
    }
    const store = loadLocalStore();
    const idx = store.orders.findIndex((o) => o.id === id);
    if (idx === -1) return null;
    store.orders[idx] = { ...store.orders[idx], ...patch, updatedAt: now };
    saveLocalStore(store);
    return store.orders[idx];
  },

  // ---------------- PAYMENTS ----------------
  async listPayments(): Promise<PaymentRecord[]> {
    if (mode === 'mongodb') {
      const docs = await PaymentModel.find().sort({ createdAt: -1 }).lean();
      return docs.map((d) => stripMongo<PaymentRecord>(d));
    }
    return [...loadLocalStore().payments].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async createPayment(input: Omit<PaymentRecord, 'id' | 'createdAt' | 'updatedAt'>): Promise<PaymentRecord> {
    const now = new Date().toISOString();
    const record: PaymentRecord = { ...input, id: uid('pay'), createdAt: now, updatedAt: now };
    if (mode === 'mongodb') {
      await PaymentModel.create(record);
      return record;
    }
    const store = loadLocalStore();
    store.payments.unshift(record);
    saveLocalStore(store);
    return record;
  },

  async updatePaymentByRazorpayOrderId(rpOrderId: string, patch: Partial<PaymentRecord>): Promise<PaymentRecord | null> {
    const now = new Date().toISOString();
    if (mode === 'mongodb') {
      const doc = await PaymentModel.findOneAndUpdate(
        { razorpayOrderId: rpOrderId },
        { $set: { ...patch, updatedAt: now } },
        { new: true }
      ).lean();
      return doc ? stripMongo<PaymentRecord>(doc) : null;
    }
    const store = loadLocalStore();
    const idx = store.payments.findIndex((p) => p.razorpayOrderId === rpOrderId);
    if (idx === -1) return null;
    store.payments[idx] = { ...store.payments[idx], ...patch, updatedAt: now };
    saveLocalStore(store);
    return store.payments[idx];
  },

  // ---------------- CONTACT MESSAGES ----------------
  async listContactMessages(): Promise<ContactMessageRecord[]> {
    if (mode === 'mongodb') {
      const docs = await ContactMessageModel.find().sort({ createdAt: -1 }).lean();
      return docs.map((d) => stripMongo<ContactMessageRecord>(d));
    }
    return [...loadLocalStore().contactMessages].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async createContactMessage(input: { name: string; email: string; phone: string; subject: string; message: string }): Promise<ContactMessageRecord> {
    const now = new Date().toISOString();
    const record: ContactMessageRecord = {
      id: uid('msg'),
      name: input.name.trim(),
      email: input.email.trim().toLowerCase(),
      phone: input.phone.trim(),
      subject: input.subject.trim(),
      message: input.message.trim(),
      status: 'New',
      adminNote: '',
      createdAt: now,
      updatedAt: now,
    };
    if (mode === 'mongodb') {
      await ContactMessageModel.create(record);
      return record;
    }
    const store = loadLocalStore();
    store.contactMessages.unshift(record);
    saveLocalStore(store);
    return record;
  },

  async updateContactMessage(id: string, patch: Partial<Pick<ContactMessageRecord, 'status' | 'adminNote'>>): Promise<ContactMessageRecord | null> {
    const now = new Date().toISOString();
    if (mode === 'mongodb') {
      const doc = await ContactMessageModel.findOneAndUpdate(
        { id },
        { $set: { ...patch, updatedAt: now } },
        { new: true }
      ).lean();
      return doc ? stripMongo<ContactMessageRecord>(doc) : null;
    }
    const store = loadLocalStore();
    const idx = store.contactMessages.findIndex((m) => m.id === id);
    if (idx === -1) return null;
    store.contactMessages[idx] = { ...store.contactMessages[idx], ...patch, updatedAt: now };
    saveLocalStore(store);
    return store.contactMessages[idx];
  },

  // ---------------- PRICE HISTORY ----------------
  async listPriceHistory(limit = 100): Promise<PriceHistoryRecord[]> {
    if (mode === 'mongodb') {
      const docs = await PriceHistoryModel.find().sort({ recordedAt: -1 }).limit(limit).lean();
      return docs.map((d) => stripMongo<PriceHistoryRecord>(d));
    }
    return [...loadLocalStore().priceHistory]
      .sort((a, b) => b.recordedAt.localeCompare(a.recordedAt))
      .slice(0, limit);
  },

  async appendPriceHistory(entry: Omit<PriceHistoryRecord, 'id' | 'recordedAt'>): Promise<PriceHistoryRecord> {
    const record: PriceHistoryRecord = {
      ...entry,
      id: uid('ph'),
      recordedAt: new Date().toISOString(),
    };
    if (mode === 'mongodb') {
      await PriceHistoryModel.create(record);
      return record;
    }
    const store = loadLocalStore();
    store.priceHistory.unshift(record);
    if (store.priceHistory.length > 500) store.priceHistory = store.priceHistory.slice(0, 500);
    saveLocalStore(store);
    return record;
  },

  // ---------------- SETTINGS ----------------
  async getSettings(): Promise<StoreSettingsRecord> {
    if (mode === 'mongodb') {
      const doc = await StoreSettingsModel.findOne({ id: 'default' }).lean();
      if (doc) return stripMongo<StoreSettingsRecord>(doc);
      const { id: _id, updatedAt: _u, ...settingsSeed } = buildSeedData().settings;
      try {
        const created = await StoreSettingsModel.findOneAndUpdate(
          { id: 'default' },
          { $setOnInsert: settingsSeed },
          { upsert: true, new: true }
        ).lean();
        return stripMongo<StoreSettingsRecord>(created);
      } catch (err: any) {
        if (err?.code === 11000) {
          const retry = await StoreSettingsModel.findOne({ id: 'default' }).lean();
          if (retry) return stripMongo<StoreSettingsRecord>(retry);
        }
        throw err;
      }
    }
    return loadLocalStore().settings;
  },

  async updateSettings(patch: Partial<Omit<StoreSettingsRecord, 'id'>>): Promise<StoreSettingsRecord> {
    const now = new Date().toISOString();
    if (mode === 'mongodb') {
      const doc = await StoreSettingsModel.findOneAndUpdate(
        { id: 'default' },
        { $set: { ...patch, updatedAt: now } },
        { upsert: true, new: true }
      ).lean();
      return stripMongo<StoreSettingsRecord>(doc);
    }
    const store = loadLocalStore();
    store.settings = { ...store.settings, ...patch, updatedAt: now };
    saveLocalStore(store);
    return store.settings;
  },
};

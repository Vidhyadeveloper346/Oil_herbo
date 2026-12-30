import React, { useCallback, useEffect, useState } from 'react';
import { Pencil, RefreshCw, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { useToast } from '../context/ToastContext.tsx';
import { apiRequest, formatDateTime, formatInr } from '../services/api.ts';
import {
  ContactMessage,
  MandiQueryResponse,
  MarketPrice,
  Order,
  OrderStatus,
  PriceHistoryEntry,
  Product,
  StoreSettings,
} from '../types/index.ts';

type Tab = 'overview' | 'products' | 'market' | 'orders' | 'customers' | 'enquiries' | 'settings';

function AdminAuthGate() {
  const { config, login, setupFirstAdmin, user, logout } = useAuth();
  const { notify } = useToast();
  const isSetup = Boolean(config?.adminSetupRequired);

  const [name, setName] = useState('NATURORA Admin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      if (isSetup) {
        await setupFirstAdmin({ name, email, password });
        notify('Administrator account created and signed in.');
      } else {
        const signed = await login(email, password);
        if (signed.role !== 'admin') {
          await logout();
          throw new Error('This account does not have administrator privileges.');
        }
        notify('Signed in to Admin Dashboard.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-16">
      <div className="bg-[#FFFFFF] border border-[#E3DFD3] p-8 space-y-5">
        <div>
          <p className="text-xs tracking-[0.14em] uppercase text-[#87621B] font-medium mb-1">
            Administration
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#1A3C2A]">
            {isSetup ? 'First-Run Admin Setup' : 'Admin Sign In'}
          </h1>
          <p className="mt-2 text-sm text-[#58655C] leading-relaxed">
            {isSetup
              ? 'No administrator password is configured yet. Claim the first admin account below to lock setup and manage products, selling prices, market references, and orders.'
              : 'Sign in with an administrator account to manage the NATURORA store.'}
          </p>
        </div>

        {user && user.role !== 'admin' && (
          <div className="p-3 bg-[#FBF4E4] border border-[#E3CFA0] text-xs text-[#6E5016]">
            Currently signed in as customer <strong>{user.email}</strong>. Sign out or sign in with an admin account below.
          </div>
        )}

        {error && (
          <div className="p-3 bg-[#FDF4F3] border border-[#DCABA6] text-sm text-[#7B2821]">{error}</div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {isSetup && (
            <label className="block text-sm">
              <span className="font-medium text-[#1F2922]">Admin Name</span>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1.5 w-full px-3 py-2.5 bg-[#FAF9F5] border border-[#D2CCB8]"
              />
            </label>
          )}
          <label className="block text-sm">
            <span className="font-medium text-[#1F2922]">Admin Email</span>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1.5 w-full px-3 py-2.5 bg-[#FAF9F5] border border-[#D2CCB8]"
            />
          </label>
          <label className="block text-sm">
            <span className="font-medium text-[#1F2922]">Password {isSetup ? '(min 8 chars)' : ''}</span>
            <input
              type="password"
              required
              minLength={isSetup ? 8 : 1}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1.5 w-full px-3 py-2.5 bg-[#FAF9F5] border border-[#D2CCB8]"
            />
          </label>
          <button
            type="submit"
            disabled={busy}
            className="w-full py-3 bg-[#1A3C2A] text-[#FAF9F5] text-sm font-medium hover:bg-[#12291C] disabled:opacity-50 cursor-pointer"
          >
            {busy ? 'Please wait...' : isSetup ? 'Create Admin Account' : 'Sign In'}
          </button>
        </form>
      </div>
    </div>
  );
}

export function AdminDashboardPage() {
  const { user, loading: authLoading, config, refreshConfig, logout } = useAuth();
  const { notify } = useToast();

  const [tab, setTab] = useState<Tab>('overview');
  const [overview, setOverview] = useState<any>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [marketPrices, setMarketPrices] = useState<MarketPrice[]>([]);
  const [priceHistory, setPriceHistory] = useState<PriceHistoryEntry[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [customers, setCustomers] = useState<any[]>([]);
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [settingsForm, setSettingsForm] = useState<StoreSettings | null>(null);
  const [busy, setBusy] = useState(false);

  // Add product form
  const [newProd, setNewProd] = useState({
    name: '',
    nameTa: '',
    slug: '',
    extractionMethod: 'Traditional Chekku (Wood-Pressed)',
    description: '',
    commodityKeyword: '',
    densityKgPerLitre: 0.915,
    imageUrl: '',
  });

  // Edit product inline state
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [editProd, setEditProd] = useState({
    name: '',
    nameTa: '',
    extractionMethod: '',
    description: '',
    commodityKeyword: '',
    densityKgPerLitre: 0.915,
    imageUrl: '',
    active: true,
  });
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Manual market price edits keyed by productId
  const [manualEdits, setManualEdits] = useState<Record<string, { price: string; location: string; source: string; note: string }>>({});
  const [lastMandiTest, setLastMandiTest] = useState<MandiQueryResponse | null>(null);

  // Package edits keyed by packageId
  const [pkgEdits, setPkgEdits] = useState<Record<string, { price: string; stock: string }>>({});

  // Enquiry admin notes keyed by message id
  const [enquiryNotes, setEnquiryNotes] = useState<Record<string, string>>({});

  const loadTabData = useCallback(async (activeTab: Tab) => {
    try {
      if (activeTab === 'overview') {
        const data = await apiRequest('/api/admin/overview');
        setOverview(data);
      } else if (activeTab === 'products') {
        const data = await apiRequest<{ products: Product[] }>('/api/admin/products');
        setProducts(data.products);
        const edits: Record<string, { price: string; stock: string }> = {};
        for (const p of data.products) {
          for (const pk of p.packages) {
            edits[pk.id] = { price: String(pk.sellingPriceInr), stock: String(pk.stock) };
          }
        }
        setPkgEdits(edits);
      } else if (activeTab === 'market') {
        const [mktRes, histRes, prodRes] = await Promise.all([
          apiRequest<{ prices: MarketPrice[] }>('/api/market-prices'),
          apiRequest<{ history: PriceHistoryEntry[] }>('/api/admin/price-history'),
          apiRequest<{ products: Product[] }>('/api/admin/products'),
        ]);
        setMarketPrices(mktRes.prices);
        setPriceHistory(histRes.history);
        setProducts(prodRes.products);
        const mEdits: Record<string, { price: string; location: string; source: string; note: string }> = {};
        for (const m of mktRes.prices) {
          mEdits[m.productId] = {
            price: m.pricePerLitreInr !== null ? String(m.pricePerLitreInr) : '',
            location: m.marketLocation || '',
            source: m.sourceType === 'manual' ? m.sourceName.replace(/\s*\(Manually Updated\)$/, '') : 'Wholesale Mandi Check',
            note: m.note || '',
          };
        }
        setManualEdits(mEdits);
      } else if (activeTab === 'orders') {
        const data = await apiRequest<{ orders: Order[] }>('/api/admin/orders');
        setOrders(data.orders);
      } else if (activeTab === 'customers') {
        const data = await apiRequest<{ customers: any[] }>('/api/admin/customers');
        setCustomers(data.customers);
      } else if (activeTab === 'enquiries') {
        const data = await apiRequest<{ messages: ContactMessage[] }>('/api/admin/contact-messages');
        setMessages(data.messages);
        const notes: Record<string, string> = {};
        for (const msg of data.messages) notes[msg.id] = msg.adminNote || '';
        setEnquiryNotes(notes);
      } else if (activeTab === 'settings') {
        if (config?.settings) setSettingsForm({ ...config.settings });
      }
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to load admin data.', 'error');
    }
  }, [config?.settings, notify]);

  useEffect(() => {
    if (user?.role === 'admin') {
      loadTabData(tab);
    }
  }, [user, tab, loadTabData]);

  if (authLoading) {
    return <div className="max-w-[1280px] mx-auto px-4 py-14"><div className="h-72 bg-[#FFFFFF] border border-[#E3DFD3] animate-pulse" /></div>;
  }

  if (!user || user.role !== 'admin') {
    return <AdminAuthGate />;
  }

  const handleSavePackage = async (packageId: string) => {
    const edit = pkgEdits[packageId];
    if (!edit) return;
    try {
      await apiRequest(`/api/admin/packages/${encodeURIComponent(packageId)}`, {
        method: 'PUT',
        body: JSON.stringify({
          sellingPriceInr: Number(edit.price),
          stock: Math.floor(Number(edit.stock)),
        }),
      });
      notify('Selling price and stock saved.');
      loadTabData('products');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to save package.', 'error');
    }
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const slug = (newProd.slug || newProd.name).trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      await apiRequest('/api/admin/products', {
        method: 'POST',
        body: JSON.stringify({
          ...newProd,
          slug,
          commodityKeyword: newProd.commodityKeyword || newProd.name,
          densityKgPerLitre: Number(newProd.densityKgPerLitre) || 0.915,
        }),
      });
      setNewProd({
        name: '',
        nameTa: '',
        slug: '',
        extractionMethod: 'Traditional Chekku (Wood-Pressed)',
        description: '',
        commodityKeyword: '',
        densityKgPerLitre: 0.915,
        imageUrl: '',
      });
      notify('Product added with starter package sizes.');
      loadTabData('products');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to add product.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const startEditProduct = (product: Product) => {
    setEditingProductId(product.id);
    setEditProd({
      name: product.name,
      nameTa: product.nameTa || '',
      extractionMethod: product.extractionMethod,
      description: product.description,
      commodityKeyword: product.commodityKeyword,
      densityKgPerLitre: product.densityKgPerLitre,
      imageUrl: product.imageUrl || '',
      active: product.active,
    });
  };

  const handleSaveEditProduct = async (e: React.FormEvent, productId: string) => {
    e.preventDefault();
    setBusy(true);
    try {
      await apiRequest(`/api/admin/products/${encodeURIComponent(productId)}`, {
        method: 'PUT',
        body: JSON.stringify({
          ...editProd,
          densityKgPerLitre: Number(editProd.densityKgPerLitre) || 0.915,
        }),
      });
      setEditingProductId(null);
      notify('Product details updated.');
      loadTabData('products');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to update product.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteProduct = async (id: string, name: string) => {
    try {
      await apiRequest(`/api/admin/products/${encodeURIComponent(id)}`, { method: 'DELETE' });
      setConfirmDeleteId(null);
      notify(`${name} removed.`);
      loadTabData('products');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to delete product.', 'error');
    }
  };

  const handleRefreshMarketApi = async () => {
    setBusy(true);
    try {
      const res = await apiRequest<{
        message: string;
        mandiTest?: MandiQueryResponse;
        prices: MarketPrice[];
      }>('/api/admin/market-prices/refresh', {
        method: 'POST',
      });
      if (res.mandiTest) setLastMandiTest(res.mandiTest);
      notify(res.message, res.mandiTest && !res.mandiTest.ok ? 'error' : 'info');
      loadTabData('market');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Market refresh failed.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveManualMarket = async (productId: string) => {
    const edit = manualEdits[productId];
    if (!edit || !edit.price || !edit.location || !edit.source) {
      notify('Enter price, market location, and source name.', 'error');
      return;
    }
    try {
      await apiRequest(`/api/admin/market-prices/${encodeURIComponent(productId)}/manual`, {
        method: 'PUT',
        body: JSON.stringify({
          pricePerLitreInr: Number(edit.price),
          marketLocation: edit.location,
          sourceName: edit.source,
          note: edit.note,
        }),
      });
      notify('Manual reference price saved and logged in PriceHistory.');
      loadTabData('market');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not save manual reference.', 'error');
    }
  };

  const handleOrderStatus = async (orderId: string, orderStatus: OrderStatus) => {
    try {
      await apiRequest(`/api/admin/orders/${encodeURIComponent(orderId)}/status`, {
        method: 'PUT',
        body: JSON.stringify({ orderStatus }),
      });
      notify(`Order updated to ${orderStatus}.`);
      loadTabData('orders');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to update order status.', 'error');
    }
  };

  const handleUpdateEnquiry = async (id: string, status: ContactMessage['status'], adminNote: string) => {
    try {
      await apiRequest(`/api/admin/contact-messages/${encodeURIComponent(id)}`, {
        method: 'PUT',
        body: JSON.stringify({ status, adminNote }),
      });
      notify('Enquiry updated.');
      loadTabData('enquiries');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not update enquiry.', 'error');
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settingsForm) return;
    try {
      await apiRequest('/api/admin/settings', {
        method: 'PUT',
        body: JSON.stringify({
          deliveryChargeInr: Number(settingsForm.deliveryChargeInr),
          freeDeliveryThresholdInr: Number(settingsForm.freeDeliveryThresholdInr),
          companyAddressPlaceholder: settingsForm.companyAddressPlaceholder,
          companyPhonePlaceholder: settingsForm.companyPhonePlaceholder,
          companyEmailPlaceholder: settingsForm.companyEmailPlaceholder,
          companyHoursPlaceholder: settingsForm.companyHoursPlaceholder,
          companyRegistrationPlaceholder: settingsForm.companyRegistrationPlaceholder,
        }),
      });
      await refreshConfig();
      notify('Store settings updated.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not save settings.', 'error');
    }
  };

  const handleReconnectMongo = async () => {
    setBusy(true);
    try {
      const res = await apiRequest<{ dbStatus: { connected: boolean; lastError: string | null; hint: string | null } }>(
        '/api/admin/database/reconnect',
        { method: 'POST' }
      );
      await refreshConfig();
      await loadTabData('overview');
      if (res.dbStatus.connected) {
        notify('Connected to MongoDB Atlas successfully.');
      } else {
        notify(res.dbStatus.hint || 'MongoDB is still unreachable. Falling back to local repository.', 'error');
      }
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Connection retry failed.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const tabs: Array<{ id: Tab; label: string }> = [
    { id: 'overview', label: 'Overview' },
    { id: 'products', label: 'Products & Prices' },
    { id: 'market', label: 'Market Prices' },
    { id: 'orders', label: 'Orders' },
    { id: 'customers', label: 'Customers' },
    { id: 'enquiries', label: 'Enquiries' },
    { id: 'settings', label: 'Settings' },
  ];

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E3DFD3]">
        <div>
          <p className="text-xs tracking-[0.14em] uppercase text-[#87621B] font-medium mb-1">
            Admin Dashboard
          </p>
          <h1 className="font-display text-4xl font-semibold text-[#1A3C2A]">
            Store Operations
          </h1>
          <p className="text-xs text-[#58655C] mt-1">
            Signed in as {user.email} · Database: {config?.storageMode === 'mongodb' ? 'MongoDB (Mongoose)' : 'Local persistent repository'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => logout()}
          className="px-4 py-2 text-xs font-medium border border-[#D2CCB8] text-[#3C4740] hover:bg-[#F3F0E7] self-start cursor-pointer"
        >
          Sign Out
        </button>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-1 p-1 bg-[#F3F0E7] border border-[#E3DFD3]" role="tablist">
        {tabs.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={tab === item.id}
            onClick={() => setTab(item.id)}
            className={`px-4 py-2 text-xs sm:text-sm font-medium whitespace-nowrap cursor-pointer transition-colors ${
              tab === item.id
                ? 'bg-[#1A3C2A] text-[#FAF9F5]'
                : 'text-[#3C4740] hover:text-[#1A3C2A]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* TAB: OVERVIEW */}
      {tab === 'overview' && overview && (
        <div className="space-y-8">
          <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
            {[
              { label: 'Total Products', value: overview.metrics.totalProducts },
              { label: 'Customers', value: overview.metrics.totalCustomers },
              { label: 'Total Orders', value: overview.metrics.totalOrders },
              { label: 'Verified Sales', value: formatInr(overview.metrics.verifiedSalesInr) },
              { label: 'Pending Orders', value: overview.metrics.pendingOrders },
              { label: 'Low Stock SKUs', value: overview.metrics.lowStockCount },
            ].map((kpi) => (
              <div key={kpi.label} className="bg-[#FFFFFF] border border-[#E3DFD3] p-5">
                <p className="text-xs text-[#58655C]">{kpi.label}</p>
                <p className="font-mono tabular-nums text-2xl font-medium text-[#1A3C2A] mt-2">
                  {kpi.value}
                </p>
              </div>
            ))}
          </div>

          <div className="grid lg:grid-cols-2 gap-6">
            <div className="bg-[#FFFFFF] border border-[#E3DFD3] p-6">
              <h2 className="font-display text-2xl font-semibold text-[#1A3C2A] mb-4">Low-Stock Alerts</h2>
              {overview.lowStockPackages.length === 0 ? (
                <p className="text-sm text-[#58655C]">All package sizes are comfortably stocked.</p>
              ) : (
                <div className="divide-y divide-[#E3DFD3] text-sm">
                  {overview.lowStockPackages.map((pk: any) => (
                    <div key={pk.id} className="py-2.5 flex justify-between">
                      <span>{pk.productName} ({pk.label})</span>
                      <span className="font-mono tabular-nums text-[#87621B] font-medium">
                        {pk.stock} left
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-[#FFFFFF] border border-[#E3DFD3] p-6">
              <h2 className="font-display text-2xl font-semibold text-[#1A3C2A] mb-4">Recent Orders</h2>
              {overview.recentOrders.length === 0 ? (
                <p className="text-sm text-[#58655C]">No customer orders yet.</p>
              ) : (
                <div className="divide-y divide-[#E3DFD3] text-sm">
                  {overview.recentOrders.map((ord: Order) => (
                    <div key={ord.id} className="py-2.5 flex justify-between gap-4">
                      <div>
                        <p className="font-mono text-xs text-[#1A3C2A]">{ord.orderNumber}</p>
                        <p className="text-xs text-[#58655C]">{ord.customer.name} · {ord.orderStatus}</p>
                      </div>
                      <span className="font-mono tabular-nums font-medium">{formatInr(ord.totalInr)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="bg-[#F3F0E7] border border-[#E3DFD3] p-5 text-xs text-[#3C4740] space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p><strong>Integration Readiness:</strong></p>
              {overview.dbStatus?.mongoUriConfigured && !overview.dbStatus?.connected && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleReconnectMongo}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#1A3C2A] text-[#FAF9F5] font-medium hover:bg-[#12291C] disabled:opacity-50 cursor-pointer"
                >
                  <RefreshCw className={`w-3 h-3 ${busy ? 'animate-spin' : ''}`} />
                  <span>Retry MongoDB Connection</span>
                </button>
              )}
            </div>
            <p>
              Database:{' '}
              {overview.storageMode === 'mongodb'
                ? 'Connected to MongoDB (Mongoose)'
                : overview.dbStatus?.mongoUriConfigured
                ? 'Local persistent repository active (MongoDB Atlas connection failed — see note below)'
                : 'Local persistent repository active (set MONGODB_URI in environment for MongoDB Atlas)'}
            </p>
            {overview.dbStatus?.hint && (
              <p className="text-[#87621B] leading-relaxed">{overview.dbStatus.hint}</p>
            )}
            <p>Market Data API (AGMARKNET / data.gov.in): {overview.marketApiConfigured ? 'Configured' : 'Not configured (set DATA_GOV_IN_API_KEY)'}</p>
            <p>Razorpay Payments: {overview.razorpay.configured ? `Configured (${overview.razorpay.mode} mode)` : 'Not configured (set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET)'}</p>
          </div>
        </div>
      )}

      {/* TAB: PRODUCTS & SELLING PRICES */}
      {tab === 'products' && (
        <div className="space-y-8">
          <div className="space-y-5">
            {products.map((product) => (
              <div key={product.id} className="bg-[#FFFFFF] border border-[#E3DFD3] p-6 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-[#E3DFD3]">
                  <div>
                    <h2 className="font-display text-2xl font-semibold text-[#1A3C2A]">{product.name}</h2>
                    <p className="text-xs text-[#58655C]">
                      {product.extractionMethod} · Keyword: {product.commodityKeyword} · Density: {product.densityKgPerLitre} kg/L
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => (editingProductId === product.id ? setEditingProductId(null) : startEditProduct(product))}
                      className="inline-flex items-center gap-1.5 text-xs text-[#1A3C2A] hover:opacity-75 cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      <span>{editingProductId === product.id ? 'Close Edit' : 'Edit'}</span>
                    </button>

                    {confirmDeleteId === product.id ? (
                      <div className="inline-flex items-center gap-2 text-xs">
                        <button
                          type="button"
                          onClick={() => handleDeleteProduct(product.id, product.name)}
                          className="px-2.5 py-1 bg-[#7B2821] text-white cursor-pointer"
                        >
                          Confirm Delete
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-2 py-1 border border-[#D2CCB8] text-[#3C4740] cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(product.id)}
                        className="inline-flex items-center gap-1.5 text-xs text-[#7B2821] hover:opacity-75 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete</span>
                      </button>
                    )}
                  </div>
                </div>

                {editingProductId === product.id && (
                  <form
                    onSubmit={(e) => handleSaveEditProduct(e, product.id)}
                    className="bg-[#FAF9F5] border border-[#E3DFD3] p-4 space-y-3 text-xs"
                  >
                    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                      <label className="block">
                        <span className="text-[#58655C]">Product Name</span>
                        <input
                          required
                          value={editProd.name}
                          onChange={(e) => setEditProd({ ...editProd, name: e.target.value })}
                          className="mt-1 w-full px-2.5 py-1.5 bg-[#FFFFFF] border border-[#D2CCB8]"
                        />
                      </label>
                      <label className="block">
                        <span className="text-[#58655C]">Tamil Name</span>
                        <input
                          value={editProd.nameTa}
                          onChange={(e) => setEditProd({ ...editProd, nameTa: e.target.value })}
                          className="mt-1 w-full px-2.5 py-1.5 bg-[#FFFFFF] border border-[#D2CCB8]"
                        />
                      </label>
                      <label className="block">
                        <span className="text-[#58655C]">Extraction Method</span>
                        <input
                          required
                          value={editProd.extractionMethod}
                          onChange={(e) => setEditProd({ ...editProd, extractionMethod: e.target.value })}
                          className="mt-1 w-full px-2.5 py-1.5 bg-[#FFFFFF] border border-[#D2CCB8]"
                        />
                      </label>
                      <label className="block">
                        <span className="text-[#58655C]">Commodity Keyword</span>
                        <input
                          required
                          value={editProd.commodityKeyword}
                          onChange={(e) => setEditProd({ ...editProd, commodityKeyword: e.target.value })}
                          className="mt-1 w-full px-2.5 py-1.5 bg-[#FFFFFF] border border-[#D2CCB8]"
                        />
                      </label>
                      <label className="block">
                        <span className="text-[#58655C]">Density (kg/L)</span>
                        <input
                          type="number"
                          step="0.001"
                          min="0.8"
                          max="1.05"
                          value={editProd.densityKgPerLitre}
                          onChange={(e) => setEditProd({ ...editProd, densityKgPerLitre: Number(e.target.value) })}
                          className="mt-1 w-full px-2.5 py-1.5 bg-[#FFFFFF] border border-[#D2CCB8] font-mono"
                        />
                      </label>
                      <label className="block">
                        <span className="text-[#58655C]">Image URL</span>
                        <input
                          value={editProd.imageUrl}
                          onChange={(e) => setEditProd({ ...editProd, imageUrl: e.target.value })}
                          className="mt-1 w-full px-2.5 py-1.5 bg-[#FFFFFF] border border-[#D2CCB8]"
                        />
                      </label>
                    </div>
                    <label className="block">
                      <span className="text-[#58655C]">Description</span>
                      <textarea
                        required
                        rows={2}
                        value={editProd.description}
                        onChange={(e) => setEditProd({ ...editProd, description: e.target.value })}
                        className="mt-1 w-full px-2.5 py-1.5 bg-[#FFFFFF] border border-[#D2CCB8]"
                      />
                    </label>
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <label className="inline-flex items-center gap-2 text-[#1F2922]">
                        <input
                          type="checkbox"
                          checked={editProd.active}
                          onChange={(e) => setEditProd({ ...editProd, active: e.target.checked })}
                        />
                        <span>Visible on storefront</span>
                      </label>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => setEditingProductId(null)}
                          className="px-3 py-1.5 border border-[#D2CCB8] text-[#3C4740] cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          disabled={busy}
                          className="px-4 py-1.5 bg-[#1A3C2A] text-[#FAF9F5] cursor-pointer disabled:opacity-50"
                        >
                          Save Product Details
                        </button>
                      </div>
                    </div>
                  </form>
                )}

                <div className="overflow-x-auto">
                  <table className="w-full text-sm border-collapse">
                    <thead>
                      <tr className="text-left text-xs text-[#58655C] border-b border-[#E3DFD3]">
                        <th className="py-2 pr-4">Pack Size</th>
                        <th className="py-2 pr-4">SKU</th>
                        <th className="py-2 pr-4">Selling Price (INR)</th>
                        <th className="py-2 pr-4">Stock Qty</th>
                        <th className="py-2">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E3DFD3]">
                      {product.packages.map((pk) => {
                        const edit = pkgEdits[pk.id] || { price: String(pk.sellingPriceInr), stock: String(pk.stock) };
                        return (
                          <tr key={pk.id}>
                            <td className="py-2.5 pr-4 font-medium">{pk.label}</td>
                            <td className="py-2.5 pr-4 font-mono text-xs text-[#58655C]">{pk.sku}</td>
                            <td className="py-2.5 pr-4">
                              <input
                                type="number"
                                min={1}
                                value={edit.price}
                                onChange={(e) =>
                                  setPkgEdits((prev) => ({
                                    ...prev,
                                    [pk.id]: { ...edit, price: e.target.value },
                                  }))
                                }
                                className="w-28 px-2.5 py-1.5 font-mono tabular-nums bg-[#FAF9F5] border border-[#D2CCB8]"
                              />
                            </td>
                            <td className="py-2.5 pr-4">
                              <input
                                type="number"
                                min={0}
                                value={edit.stock}
                                onChange={(e) =>
                                  setPkgEdits((prev) => ({
                                    ...prev,
                                    [pk.id]: { ...edit, stock: e.target.value },
                                  }))
                                }
                                className="w-24 px-2.5 py-1.5 font-mono tabular-nums bg-[#FAF9F5] border border-[#D2CCB8]"
                              />
                            </td>
                            <td className="py-2.5">
                              <button
                                type="button"
                                onClick={() => handleSavePackage(pk.id)}
                                className="px-3 py-1.5 text-xs bg-[#1A3C2A] text-[#FAF9F5] hover:bg-[#12291C] cursor-pointer"
                              >
                                Save
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
          </div>

          <form onSubmit={handleCreateProduct} className="bg-[#F3F0E7] border border-[#E3DFD3] p-6 space-y-4">
            <h3 className="font-display text-2xl font-semibold text-[#1A3C2A]">Add Cooking Oil Product</h3>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
              <input
                required
                placeholder="Product Name (English)"
                value={newProd.name}
                onChange={(e) => setNewProd({ ...newProd, name: e.target.value })}
                className="px-3 py-2 bg-[#FFFFFF] border border-[#D2CCB8]"
              />
              <input
                placeholder="Tamil Name (optional)"
                value={newProd.nameTa}
                onChange={(e) => setNewProd({ ...newProd, nameTa: e.target.value })}
                className="px-3 py-2 bg-[#FFFFFF] border border-[#D2CCB8]"
              />
              <input
                placeholder="Slug (e.g. cold-pressed-groundnut)"
                value={newProd.slug}
                onChange={(e) => setNewProd({ ...newProd, slug: e.target.value })}
                className="px-3 py-2 bg-[#FFFFFF] border border-[#D2CCB8]"
              />
              <input
                required
                placeholder="Extraction Method"
                value={newProd.extractionMethod}
                onChange={(e) => setNewProd({ ...newProd, extractionMethod: e.target.value })}
                className="px-3 py-2 bg-[#FFFFFF] border border-[#D2CCB8]"
              />
              <input
                required
                placeholder="Market Commodity Keyword"
                value={newProd.commodityKeyword}
                onChange={(e) => setNewProd({ ...newProd, commodityKeyword: e.target.value })}
                className="px-3 py-2 bg-[#FFFFFF] border border-[#D2CCB8]"
              />
              <input
                placeholder="Image URL (https://...)"
                value={newProd.imageUrl}
                onChange={(e) => setNewProd({ ...newProd, imageUrl: e.target.value })}
                className="px-3 py-2 bg-[#FFFFFF] border border-[#D2CCB8]"
              />
            </div>
            <textarea
              required
              rows={2}
              placeholder="Product description"
              value={newProd.description}
              onChange={(e) => setNewProd({ ...newProd, description: e.target.value })}
              className="w-full px-3 py-2 text-sm bg-[#FFFFFF] border border-[#D2CCB8]"
            />
            <button
              type="submit"
              disabled={busy}
              className="px-5 py-2.5 bg-[#1A3C2A] text-[#FAF9F5] text-sm cursor-pointer disabled:opacity-50"
            >
              Add Product
            </button>
          </form>
        </div>
      )}

      {/* TAB: MARKET PRICES & HISTORY */}
      {tab === 'market' && (
        <div className="space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#F3F0E7] border border-[#E3DFD3] p-5">
            <div className="text-sm text-[#3C4740]">
              <p className="font-semibold text-[#1A3C2A]">Live Raw Agricultural Commodity Feed (data.gov.in)</p>
              <p className="text-xs text-[#58655C] mt-1">
                {config?.marketApiConfigured
                  ? 'DATA_GOV_IN_API_KEY detected on the server. Sync retrieves Groundnut (Tamil Nadu, limit=10) first and stores actual mandi quotes in INR/Quintal — raw agricultural commodity reference prices, not finished cooking oil prices.'
                  : 'DATA_GOV_IN_API_KEY is not configured. Enter verified manual reference prices below — they are clearly labelled as manually updated and never override company selling prices.'}
              </p>
            </div>
            <button
              type="button"
              disabled={busy}
              onClick={handleRefreshMarketApi}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#1A3C2A] text-[#FAF9F5] text-xs font-medium whitespace-nowrap cursor-pointer disabled:opacity-50 self-start"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${busy ? 'animate-spin' : ''}`} />
              <span>Sync Live Feed</span>
            </button>
          </div>

          {lastMandiTest && (
            <div className="bg-[#FFFFFF] border border-[#E3DFD3] p-5 space-y-2 text-xs">
              <p className="font-semibold text-[#1A3C2A]">
                Latest Groundnut / Tamil Nadu Mandi Check (Dataset {lastMandiTest.resourceId})
              </p>
              <p className="text-[#58655C]">{lastMandiTest.message}</p>
              <p className="text-[#87621B]">{lastMandiTest.disclaimer}</p>
              {lastMandiTest.records.length > 0 && (
                <div className="overflow-x-auto pt-2">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-[#E3DFD3] text-[#58655C]">
                        <th className="py-1.5 pr-3">Commodity</th>
                        <th className="py-1.5 pr-3">Market</th>
                        <th className="py-1.5 pr-3">District</th>
                        <th className="py-1.5 pr-3 text-right">Modal (₹/Q)</th>
                        <th className="py-1.5">Arrival Date</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E3DFD3]">
                      {lastMandiTest.records.map((r, i) => (
                        <tr key={`${r.market}-${r.arrivalDate}-${i}`}>
                          <td className="py-1.5 pr-3">{r.commodity}</td>
                          <td className="py-1.5 pr-3">{r.market}</td>
                          <td className="py-1.5 pr-3">{r.district}</td>
                          <td className="py-1.5 pr-3 text-right font-mono tabular-nums">
                            {r.modalPriceInrPerQuintal !== null ? formatInr(r.modalPriceInrPerQuintal) : '—'}
                          </td>
                          <td className="py-1.5 font-mono">{r.arrivalDate || '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          <div className="space-y-4">
            {marketPrices.map((mp) => {
              const edit = manualEdits[mp.productId] || { price: '', location: '', source: '', note: '' };
              const prod = products.find((p) => p.id === mp.productId);
              const isRaw = Boolean(mp.isRawCommodity && mp.sourceType === 'api' && mp.rawPrice !== null);
              return (
                <div key={mp.id} className="bg-[#FFFFFF] border border-[#E3DFD3] p-5 space-y-4">
                  <div className="flex flex-wrap justify-between gap-2 pb-3 border-b border-[#E3DFD3]">
                    <div>
                      <h3 className="font-display text-xl font-semibold text-[#1A3C2A]">
                        {prod?.name || mp.productName || mp.commodityName}
                      </h3>
                      <p className="text-xs text-[#58655C]">
                        Status: <strong>{mp.status}</strong> · Current:{' '}
                        <span className="font-mono">
                          {isRaw
                            ? `${formatInr(mp.rawPrice!)}/Quintal (Raw Commodity)`
                            : mp.pricePerLitreInr !== null
                            ? `${formatInr(mp.pricePerLitreInr)}/L`
                            : 'Unavailable'}
                        </span>
                        {isRaw && (mp.market || mp.district) ? ` · ${[mp.market, mp.district].filter(Boolean).join(', ')}` : ''}
                        {' · '}Source: {mp.sourceName || '—'}
                      </p>
                      {isRaw && (
                        <p className="text-[11px] text-[#87621B] mt-0.5">
                          Raw agricultural commodity ({mp.commodityName}) — not finished cooking oil price.
                          {mp.arrivalDate ? ` Arrival: ${mp.arrivalDate}` : ''}
                        </p>
                      )}
                    </div>
                    <p className="text-xs font-mono text-[#58655C]">
                      {formatDateTime(mp.lastVerifiedAt || mp.lastFetchedAt)}
                    </p>
                  </div>

                  <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                    <input
                      type="number"
                      step="0.01"
                      placeholder="Manual INR / Litre"
                      value={edit.price}
                      onChange={(e) =>
                        setManualEdits((prev) => ({ ...prev, [mp.productId]: { ...edit, price: e.target.value } }))
                      }
                      className="px-3 py-2 bg-[#FAF9F5] border border-[#D2CCB8] font-mono"
                    />
                    <input
                      placeholder="Market Location (e.g. Pollachi)"
                      value={edit.location}
                      onChange={(e) =>
                        setManualEdits((prev) => ({ ...prev, [mp.productId]: { ...edit, location: e.target.value } }))
                      }
                      className="px-3 py-2 bg-[#FAF9F5] border border-[#D2CCB8]"
                    />
                    <input
                      placeholder="Source (e.g. Local Mandi Report)"
                      value={edit.source}
                      onChange={(e) =>
                        setManualEdits((prev) => ({ ...prev, [mp.productId]: { ...edit, source: e.target.value } }))
                      }
                      className="px-3 py-2 bg-[#FAF9F5] border border-[#D2CCB8]"
                    />
                    <button
                      type="button"
                      onClick={() => handleSaveManualMarket(mp.productId)}
                      className="px-4 py-2 bg-[#B88A2E] text-[#FAF9F5] font-medium hover:bg-[#9A7221] cursor-pointer"
                    >
                      Save Manual Fallback
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="bg-[#FFFFFF] border border-[#E3DFD3] p-6">
            <h2 className="font-display text-2xl font-semibold text-[#1A3C2A] mb-4">Price History</h2>
            {priceHistory.length === 0 ? (
              <p className="text-sm text-[#58655C]">No selling or market price changes recorded yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#E3DFD3] text-[#58655C]">
                      <th className="py-2 pr-3">Date</th>
                      <th className="py-2 pr-3">Product</th>
                      <th className="py-2 pr-3">Type</th>
                      <th className="py-2 pr-3 text-right">Previous</th>
                      <th className="py-2 pr-3 text-right">Updated</th>
                      <th className="py-2 pr-3">Source</th>
                      <th className="py-2">By</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E3DFD3]">
                    {priceHistory.map((h) => (
                      <tr key={h.id}>
                        <td className="py-2 pr-3 font-mono whitespace-nowrap">{formatDateTime(h.recordedAt)}</td>
                        <td className="py-2 pr-3">{h.productName} ({h.packageLabel})</td>
                        <td className="py-2 pr-3">{h.priceType}</td>
                        <td className="py-2 pr-3 text-right font-mono tabular-nums">{formatInr(h.previousPriceInr)}</td>
                        <td className="py-2 pr-3 text-right font-mono tabular-nums font-medium">{formatInr(h.newPriceInr)}</td>
                        <td className="py-2 pr-3 text-[#58655C]">{h.source}</td>
                        <td className="py-2 text-[#58655C]">{h.changedBy}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB: ORDERS */}
      {tab === 'orders' && (
        <div className="space-y-4">
          {orders.length === 0 ? (
            <div className="bg-[#FFFFFF] border border-[#E3DFD3] p-10 text-center text-sm text-[#58655C]">
              No customer orders have been placed yet.
            </div>
          ) : (
            orders.map((ord) => (
              <div key={ord.id} className="bg-[#FFFFFF] border border-[#E3DFD3] p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#E3DFD3]">
                  <div className="min-w-0">
                    <p className="font-mono text-sm font-medium text-[#1A3C2A]">{ord.orderNumber}</p>
                    <p className="text-xs text-[#58655C] break-words">
                      {ord.customer.name} · {ord.customer.mobile} · {ord.customer.email}
                    </p>
                    <p className="text-xs text-[#58655C] break-words">
                      {ord.customer.address}, {ord.customer.city}, {ord.customer.state} — {ord.customer.pinCode}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 shrink-0">
                    <div className="sm:text-right">
                      <p className="font-mono tabular-nums font-medium text-[#1A3C2A]">{formatInr(ord.totalInr)}</p>
                      <p className="text-xs text-[#58655C]">Payment: {ord.paymentStatus}</p>
                    </div>
                    <select
                      aria-label={`Order status for ${ord.orderNumber}`}
                      value={ord.orderStatus}
                      onChange={(e) => handleOrderStatus(ord.id, e.target.value as OrderStatus)}
                      className="px-3 py-2 text-xs bg-[#FAF9F5] border border-[#D2CCB8]"
                    >
                      {['Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered', 'Cancelled'].map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="text-xs text-[#3C4740] space-y-1">
                  {ord.items.map((item) => (
                    <div key={item.packageId} className="flex justify-between">
                      <span>{item.productName} ({item.packageLabel}) × {item.quantity}</span>
                      <span className="font-mono tabular-nums">{formatInr(item.lineTotalInr)}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB: CUSTOMERS */}
      {tab === 'customers' && (
        <div className="bg-[#FFFFFF] border border-[#E3DFD3] overflow-x-auto">
          <table className="w-full text-sm text-left border-collapse">
            <thead>
              <tr className="bg-[#F3F0E7] border-b border-[#E3DFD3] text-xs text-[#3C4740]">
                <th className="py-3 px-4">Customer</th>
                <th className="py-3 px-4">Email</th>
                <th className="py-3 px-4">Mobile</th>
                <th className="py-3 px-4 text-right">Orders</th>
                <th className="py-3 px-4 text-right">Total Ordered</th>
                <th className="py-3 px-4">Joined</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E3DFD3]">
              {customers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 px-4 text-center text-[#58655C]">
                    No registered customers yet.
                  </td>
                </tr>
              ) : (
                customers.map((c) => (
                  <tr key={c.id}>
                    <td className="py-3 px-4 font-medium">{c.name}</td>
                    <td className="py-3 px-4 text-[#58655C]">{c.email}</td>
                    <td className="py-3 px-4 font-mono text-xs">{c.mobile || '—'}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums">{c.orderCount}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums">{formatInr(c.totalOrderedInr)}</td>
                    <td className="py-3 px-4 font-mono text-xs text-[#58655C]">{formatDateTime(c.createdAt)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB: ENQUIRIES */}
      {tab === 'enquiries' && (
        <div className="space-y-4">
          {messages.length === 0 ? (
            <div className="bg-[#FFFFFF] border border-[#E3DFD3] p-10 text-center text-sm text-[#58655C]">
              No contact enquiries received yet.
            </div>
          ) : (
            messages.map((m) => (
              <div key={m.id} className="bg-[#FFFFFF] border border-[#E3DFD3] p-5 space-y-3 text-sm">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold text-[#1A3C2A]">{m.subject}</p>
                    <p className="text-xs text-[#58655C]">
                      {m.name} · {m.email} {m.phone ? `· ${m.phone}` : ''} · {formatDateTime(m.createdAt)}
                    </p>
                  </div>
                  <select
                    aria-label={`Status for enquiry ${m.subject}`}
                    value={m.status}
                    onChange={(e) => handleUpdateEnquiry(m.id, e.target.value as ContactMessage['status'], enquiryNotes[m.id] ?? m.adminNote)}
                    className="px-3 py-1.5 text-xs bg-[#FAF9F5] border border-[#D2CCB8]"
                  >
                    <option value="New">New</option>
                    <option value="In Review">In Review</option>
                    <option value="Resolved">Resolved</option>
                  </select>
                </div>
                <p className="text-[#3C4740] whitespace-pre-line">{m.message}</p>
                <div className="pt-2 border-t border-[#E3DFD3] flex flex-col sm:flex-row gap-2">
                  <input
                    placeholder="Admin follow-up note..."
                    value={enquiryNotes[m.id] ?? m.adminNote}
                    onChange={(e) => setEnquiryNotes((prev) => ({ ...prev, [m.id]: e.target.value }))}
                    className="flex-1 px-3 py-1.5 text-xs bg-[#FAF9F5] border border-[#D2CCB8]"
                  />
                  <button
                    type="button"
                    onClick={() => handleUpdateEnquiry(m.id, m.status, enquiryNotes[m.id] ?? m.adminNote)}
                    className="px-4 py-1.5 text-xs bg-[#1A3C2A] text-[#FAF9F5] cursor-pointer whitespace-nowrap"
                  >
                    Save Note
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB: SETTINGS */}
      {tab === 'settings' && settingsForm && (
        <form onSubmit={handleSaveSettings} className="bg-[#FFFFFF] border border-[#E3DFD3] p-6 sm:p-8 space-y-5 max-w-3xl">
          <h2 className="font-display text-2xl font-semibold text-[#1A3C2A]">Delivery & Company Placeholders</h2>
          <div className="grid sm:grid-cols-2 gap-4 text-sm">
            <label className="block">
              <span className="font-medium">Delivery Charge (INR)</span>
              <input
                type="number"
                min={0}
                value={settingsForm.deliveryChargeInr}
                onChange={(e) => setSettingsForm({ ...settingsForm, deliveryChargeInr: Number(e.target.value) })}
                className="mt-1.5 w-full px-3 py-2 bg-[#FAF9F5] border border-[#D2CCB8] font-mono"
              />
            </label>
            <label className="block">
              <span className="font-medium">Free Delivery Threshold (INR)</span>
              <input
                type="number"
                min={0}
                value={settingsForm.freeDeliveryThresholdInr}
                onChange={(e) => setSettingsForm({ ...settingsForm, freeDeliveryThresholdInr: Number(e.target.value) })}
                className="mt-1.5 w-full px-3 py-2 bg-[#FAF9F5] border border-[#D2CCB8] font-mono"
              />
            </label>
          </div>
          <label className="block text-sm">
            <span className="font-medium">Company Facility Address</span>
            <input
              value={settingsForm.companyAddressPlaceholder}
              onChange={(e) => setSettingsForm({ ...settingsForm, companyAddressPlaceholder: e.target.value })}
              className="mt-1.5 w-full px-3 py-2 bg-[#FAF9F5] border border-[#D2CCB8]"
            />
          </label>
          <div className="grid sm:grid-cols-2 gap-4 text-sm">
            <label className="block">
              <span className="font-medium">Official Phone</span>
              <input
                value={settingsForm.companyPhonePlaceholder}
                onChange={(e) => setSettingsForm({ ...settingsForm, companyPhonePlaceholder: e.target.value })}
                className="mt-1.5 w-full px-3 py-2 bg-[#FAF9F5] border border-[#D2CCB8]"
              />
            </label>
            <label className="block">
              <span className="font-medium">Official Email</span>
              <input
                value={settingsForm.companyEmailPlaceholder}
                onChange={(e) => setSettingsForm({ ...settingsForm, companyEmailPlaceholder: e.target.value })}
                className="mt-1.5 w-full px-3 py-2 bg-[#FAF9F5] border border-[#D2CCB8]"
              />
            </label>
          </div>
          <label className="block text-sm">
            <span className="font-medium">Business Hours</span>
            <input
              value={settingsForm.companyHoursPlaceholder}
              onChange={(e) => setSettingsForm({ ...settingsForm, companyHoursPlaceholder: e.target.value })}
              className="mt-1.5 w-full px-3 py-2 bg-[#FAF9F5] border border-[#D2CCB8]"
            />
          </label>
          <label className="block text-sm">
            <span className="font-medium">Registration / License Details</span>
            <input
              value={settingsForm.companyRegistrationPlaceholder}
              onChange={(e) => setSettingsForm({ ...settingsForm, companyRegistrationPlaceholder: e.target.value })}
              className="mt-1.5 w-full px-3 py-2 bg-[#FAF9F5] border border-[#D2CCB8]"
            />
          </label>
          <button
            type="submit"
            className="px-6 py-2.5 bg-[#1A3C2A] text-[#FAF9F5] text-sm font-medium hover:bg-[#12291C] cursor-pointer"
          >
            Save Settings
          </button>
        </form>
      )}
    </div>
  );
}

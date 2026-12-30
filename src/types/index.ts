export type Language = 'en' | 'ta';

export interface SavedAddress {
  id: string;
  label: string;
  fullName: string;
  mobile: string;
  addressLine: string;
  city: string;
  state: string;
  pinCode: string;
  isDefault: boolean;
}

export interface User {
  id: string;
  name: string;
  email: string;
  mobile: string;
  role: 'customer' | 'admin';
  addresses: SavedAddress[];
  createdAt: string;
}

export interface ProductPackage {
  id: string;
  productId: string;
  label: '500 ml' | '1 L' | '2 L' | '5 L';
  volumeLitres: number;
  sku: string;
  sellingPriceInr: number;
  stock: number;
  lowStockThreshold: number;
  active: boolean;
}

export interface MarketPrice {
  id: string;
  productId: string;
  productName?: string;
  productSlug?: string;
  commodityName: string;
  status: 'live' | 'stale' | 'manual' | 'unavailable';
  pricePerLitreInr: number | null;
  rawPrice: number | null;
  rawUnit: string;
  conversionFactorNote: string;
  marketLocation: string;
  market?: string;
  district?: string;
  state: string;
  variety: string;
  grade?: string;
  minPrice?: number | null;
  maxPrice?: number | null;
  modalPrice?: number | null;
  isRawCommodity?: boolean;
  sourceName: string;
  sourceType: 'api' | 'manual' | 'none';
  arrivalDate: string;
  lastFetchedAt: string | null;
  lastVerifiedAt: string | null;
  note: string;
  updatedAt: string;
}

export interface MandiApiRecord {
  state: string;
  district: string;
  market: string;
  commodity: string;
  variety: string;
  grade: string;
  arrivalDate: string;
  minPriceInrPerQuintal: number | null;
  maxPriceInrPerQuintal: number | null;
  modalPriceInrPerQuintal: number | null;
  unit: string;
  priceType: 'raw_agricultural_commodity';
}

export interface MandiQueryResponse {
  configured: boolean;
  ok: boolean;
  httpStatus: number | null;
  resourceId: string;
  sourceName: string;
  priceType: 'raw_agricultural_commodity';
  disclaimer: string;
  query: {
    state: string;
    commodity: string;
    format: 'json';
    limit: number;
  };
  total: number;
  count: number;
  fetchedAt: string;
  message: string;
  error: string | null;
  records: MandiApiRecord[];
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  nameTa: string;
  category: string;
  description: string;
  descriptionTa: string;
  extractionMethod: string;
  extractionMethodTa: string;
  culinaryNotes: string;
  culinaryNotesTa: string;
  storageNotes: string;
  storageNotesTa: string;
  commodityKeyword: string;
  densityKgPerLitre: number;
  imageUrl: string;
  visualKey: string;
  featured: boolean;
  active: boolean;
  packages: ProductPackage[];
  marketPrice: MarketPrice | null;
}

export interface CartItem {
  productId: string;
  slug: string;
  productName: string;
  productNameTa: string;
  imageUrl: string;
  visualKey: string;
  packageId: string;
  packageLabel: string;
  sku: string;
  unitPriceInr: number;
  quantity: number;
  maxAllowedQuantity: number;
  suggestedQuantity: number;
  inStock: boolean;
  lineTotalInr: number;
}

export interface Cart {
  id: string;
  items: CartItem[];
  itemCount: number;
  subtotalInr: number;
  deliveryChargeInr: number;
  freeDeliveryThresholdInr: number;
  totalInr: number;
  hasStockIssues: boolean;
}

export type OrderStatus = 'Pending' | 'Confirmed' | 'Processing' | 'Shipped' | 'Delivered' | 'Cancelled';
export type PaymentStatus = 'Unpaid' | 'Awaiting Payment' | 'Pending Verification' | 'Paid' | 'Failed';

export interface Order {
  id: string;
  orderNumber: string;
  userId: string | null;
  customer: {
    name: string;
    mobile: string;
    email: string;
    address: string;
    city: string;
    state: string;
    pinCode: string;
  };
  items: Array<{
    productId: string;
    packageId: string;
    productName: string;
    packageLabel: string;
    sku: string;
    unitPriceInr: number;
    quantity: number;
    lineTotalInr: number;
  }>;
  subtotalInr: number;
  deliveryChargeInr: number;
  totalInr: number;
  orderStatus: OrderStatus;
  paymentStatus: PaymentStatus;
  paymentMethod: 'razorpay' | 'pending_manual';
  razorpayOrderId: string | null;
  razorpayPaymentId: string | null;
  statusHistory: Array<{ status: string; note: string; updatedAt: string }>;
  createdAt: string;
  updatedAt: string;
}

export interface StoreSettings {
  id: string;
  deliveryChargeInr: number;
  freeDeliveryThresholdInr: number;
  companyAddressPlaceholder: string;
  companyPhonePlaceholder: string;
  companyEmailPlaceholder: string;
  companyHoursPlaceholder: string;
  companyRegistrationPlaceholder: string;
}

export interface StoreConfig {
  storageMode: 'mongodb' | 'local-file';
  dbStatus?: {
    mode: 'mongodb' | 'local-file';
    mongoUriConfigured: boolean;
    connected: boolean;
    lastError: string | null;
    hint: string | null;
  };
  razorpay: {
    configured: boolean;
    mode: 'test' | 'live' | 'unconfigured';
    keyId: string | null;
  };
  marketApiConfigured: boolean;
  adminSetupRequired: boolean;
  settings: StoreSettings;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
  status: 'New' | 'In Review' | 'Resolved';
  adminNote: string;
  createdAt: string;
}

export interface PriceHistoryEntry {
  id: string;
  productId: string;
  productName: string;
  packageId: string | null;
  packageLabel: string;
  priceType: 'selling' | 'market_api' | 'market_manual';
  previousPriceInr: number | null;
  newPriceInr: number;
  unit: string;
  source: string;
  changedBy: string;
  recordedAt: string;
}

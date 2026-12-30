export type UserRole = 'customer' | 'admin';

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

export interface UserRecord {
  id: string;
  name: string;
  email: string;
  mobile: string;
  passwordHash: string;
  role: UserRole;
  addresses: SavedAddress[];
  createdAt: string;
  updatedAt: string;
}

export interface ProductRecord {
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
  createdAt: string;
  updatedAt: string;
}

export type PackageLabel = '500 ml' | '1 L' | '2 L' | '5 L';

export interface ProductPackageRecord {
  id: string;
  productId: string;
  label: PackageLabel;
  volumeLitres: number;
  sku: string;
  sellingPriceInr: number;
  stock: number;
  lowStockThreshold: number;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export type MarketPriceStatus = 'live' | 'stale' | 'manual' | 'unavailable';

export interface MarketPriceRecord {
  id: string;
  productId: string;
  commodityName: string;
  status: MarketPriceStatus;
  pricePerLitreInr: number | null;
  rawPrice: number | null;
  rawUnit: string;
  conversionFactorNote: string;
  marketLocation: string;
  market: string;
  district: string;
  state: string;
  variety: string;
  grade: string;
  minPrice: number | null;
  maxPrice: number | null;
  modalPrice: number | null;
  isRawCommodity: boolean;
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

export interface MandiQueryResult {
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

export interface CartItemRecord {
  productId: string;
  packageId: string;
  quantity: number;
}

export interface CartRecord {
  id: string;
  ownerKey: string;
  userId: string | null;
  items: CartItemRecord[];
  updatedAt: string;
}

export type OrderStatus = 'Pending' | 'Confirmed' | 'Processing' | 'Shipped' | 'Delivered' | 'Cancelled';
export type PaymentStatus = 'Unpaid' | 'Awaiting Payment' | 'Pending Verification' | 'Paid' | 'Failed';

export interface OrderItemRecord {
  productId: string;
  packageId: string;
  productName: string;
  packageLabel: string;
  sku: string;
  unitPriceInr: number;
  quantity: number;
  lineTotalInr: number;
}

export interface OrderRecord {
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
  items: OrderItemRecord[];
  subtotalInr: number;
  deliveryChargeInr: number;
  totalInr: number;
  orderStatus: OrderStatus;
  paymentStatus: PaymentStatus;
  paymentMethod: 'razorpay' | 'pending_manual';
  razorpayOrderId: string | null;
  razorpayPaymentId: string | null;
  statusHistory: Array<{
    status: string;
    note: string;
    updatedAt: string;
  }>;
  createdAt: string;
  updatedAt: string;
}

export interface PaymentRecord {
  id: string;
  orderId: string;
  orderNumber: string;
  provider: 'razorpay';
  mode: 'test' | 'live' | 'unconfigured';
  razorpayOrderId: string | null;
  razorpayPaymentId: string | null;
  razorpaySignatureVerified: boolean;
  amountInr: number;
  currency: string;
  status: 'created' | 'verified' | 'failed' | 'unconfigured';
  note: string;
  createdAt: string;
  updatedAt: string;
}

export interface ContactMessageRecord {
  id: string;
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
  status: 'New' | 'In Review' | 'Resolved';
  adminNote: string;
  createdAt: string;
  updatedAt: string;
}

export interface PriceHistoryRecord {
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

export interface StoreSettingsRecord {
  id: string;
  deliveryChargeInr: number;
  freeDeliveryThresholdInr: number;
  companyAddressPlaceholder: string;
  companyPhonePlaceholder: string;
  companyEmailPlaceholder: string;
  companyHoursPlaceholder: string;
  companyRegistrationPlaceholder: string;
  updatedAt: string;
}

export interface PublicStoreSnapshot {
  users: UserRecord[];
  products: ProductRecord[];
  packages: ProductPackageRecord[];
  marketPrices: MarketPriceRecord[];
  carts: CartRecord[];
  orders: OrderRecord[];
  payments: PaymentRecord[];
  contactMessages: ContactMessageRecord[];
  priceHistory: PriceHistoryRecord[];
  settings: StoreSettingsRecord;
}

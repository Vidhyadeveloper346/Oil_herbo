import mongoose, { Schema } from 'mongoose';

const AddressSchema = new Schema(
  {
    id: { type: String, required: true },
    label: { type: String, required: true, trim: true },
    fullName: { type: String, required: true, trim: true },
    mobile: { type: String, required: true, trim: true },
    addressLine: { type: String, required: true, trim: true },
    city: { type: String, required: true, trim: true },
    state: { type: String, required: true, trim: true },
    pinCode: { type: String, required: true, trim: true },
    isDefault: { type: Boolean, default: false },
  },
  { _id: false }
);

const UserSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    mobile: { type: String, default: '', trim: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ['customer', 'admin'], default: 'customer', index: true },
    addresses: { type: [AddressSchema], default: [] },
  },
  { timestamps: true, collection: 'Users' }
);

const ProductSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    name: { type: String, required: true, trim: true },
    nameTa: { type: String, default: '', trim: true },
    category: { type: String, default: 'Cooking Oil', trim: true },
    description: { type: String, required: true },
    descriptionTa: { type: String, default: '' },
    extractionMethod: { type: String, required: true },
    extractionMethodTa: { type: String, default: '' },
    culinaryNotes: { type: String, default: '' },
    culinaryNotesTa: { type: String, default: '' },
    storageNotes: { type: String, default: '' },
    storageNotesTa: { type: String, default: '' },
    commodityKeyword: { type: String, required: true },
    densityKgPerLitre: { type: Number, required: true, default: 0.915 },
    imageUrl: { type: String, default: '' },
    visualKey: { type: String, default: '' },
    featured: { type: Boolean, default: false },
    active: { type: Boolean, default: true },
  },
  { timestamps: true, collection: 'Products' }
);

const ProductPackageSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    productId: { type: String, required: true, index: true },
    label: { type: String, enum: ['500 ml', '1 L', '2 L', '5 L'], required: true },
    volumeLitres: { type: Number, required: true },
    sku: { type: String, required: true, unique: true },
    sellingPriceInr: { type: Number, required: true, min: 1 },
    stock: { type: Number, required: true, min: 0, default: 0 },
    lowStockThreshold: { type: Number, default: 10 },
    active: { type: Boolean, default: true },
  },
  { timestamps: true, collection: 'ProductPackages' }
);

const MarketPriceSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    productId: { type: String, required: true, unique: true, index: true },
    commodityName: { type: String, required: true },
    status: {
      type: String,
      enum: ['live', 'stale', 'manual', 'unavailable'],
      default: 'unavailable',
    },
    pricePerLitreInr: { type: Number, default: null },
    rawPrice: { type: Number, default: null },
    rawUnit: { type: String, default: '' },
    conversionFactorNote: { type: String, default: '' },
    marketLocation: { type: String, default: '' },
    market: { type: String, default: '' },
    district: { type: String, default: '' },
    state: { type: String, default: '' },
    variety: { type: String, default: '' },
    grade: { type: String, default: '' },
    minPrice: { type: Number, default: null },
    maxPrice: { type: Number, default: null },
    modalPrice: { type: Number, default: null },
    isRawCommodity: { type: Boolean, default: false },
    sourceName: { type: String, default: '' },
    sourceType: { type: String, enum: ['api', 'manual', 'none'], default: 'none' },
    arrivalDate: { type: String, default: '' },
    lastFetchedAt: { type: String, default: null },
    lastVerifiedAt: { type: String, default: null },
    note: { type: String, default: '' },
  },
  { timestamps: true, collection: 'MarketPrices' }
);

const CartItemSchema = new Schema(
  {
    productId: { type: String, required: true },
    packageId: { type: String, required: true },
    quantity: { type: Number, required: true, min: 1, max: 50 },
  },
  { _id: false }
);

const CartSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    ownerKey: { type: String, required: true, unique: true, index: true },
    userId: { type: String, default: null, index: true },
    items: { type: [CartItemSchema], default: [] },
  },
  { timestamps: true, collection: 'Carts' }
);

const OrderItemSchema = new Schema(
  {
    productId: { type: String, required: true },
    packageId: { type: String, required: true },
    productName: { type: String, required: true },
    packageLabel: { type: String, required: true },
    sku: { type: String, required: true },
    unitPriceInr: { type: Number, required: true },
    quantity: { type: Number, required: true, min: 1 },
    lineTotalInr: { type: Number, required: true },
  },
  { _id: false }
);

const OrderStatusHistorySchema = new Schema(
  {
    status: { type: String, required: true },
    note: { type: String, default: '' },
    updatedAt: { type: String, required: true },
  },
  { _id: false }
);

const OrderSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    orderNumber: { type: String, required: true, unique: true, index: true },
    userId: { type: String, default: null, index: true },
    customer: {
      name: { type: String, required: true },
      mobile: { type: String, required: true },
      email: { type: String, required: true },
      address: { type: String, required: true },
      city: { type: String, required: true },
      state: { type: String, required: true },
      pinCode: { type: String, required: true },
    },
    items: { type: [OrderItemSchema], required: true },
    subtotalInr: { type: Number, required: true },
    deliveryChargeInr: { type: Number, required: true },
    totalInr: { type: Number, required: true },
    orderStatus: {
      type: String,
      enum: ['Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered', 'Cancelled'],
      default: 'Pending',
      index: true,
    },
    paymentStatus: {
      type: String,
      enum: ['Unpaid', 'Awaiting Payment', 'Pending Verification', 'Paid', 'Failed'],
      default: 'Awaiting Payment',
      index: true,
    },
    paymentMethod: {
      type: String,
      enum: ['razorpay', 'pending_manual'],
      default: 'razorpay',
    },
    razorpayOrderId: { type: String, default: null },
    razorpayPaymentId: { type: String, default: null },
    statusHistory: { type: [OrderStatusHistorySchema], default: [] },
  },
  { timestamps: true, collection: 'Orders' }
);

const PaymentSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    orderId: { type: String, required: true, index: true },
    orderNumber: { type: String, required: true },
    provider: { type: String, enum: ['razorpay'], default: 'razorpay' },
    mode: { type: String, enum: ['test', 'live', 'unconfigured'], default: 'test' },
    razorpayOrderId: { type: String, default: null },
    razorpayPaymentId: { type: String, default: null },
    razorpaySignatureVerified: { type: Boolean, default: false },
    amountInr: { type: Number, required: true },
    currency: { type: String, default: 'INR' },
    status: {
      type: String,
      enum: ['created', 'verified', 'failed', 'unconfigured'],
      default: 'created',
    },
    note: { type: String, default: '' },
  },
  { timestamps: true, collection: 'Payments' }
);

const ContactMessageSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true, lowercase: true },
    phone: { type: String, default: '', trim: true },
    subject: { type: String, required: true, trim: true },
    message: { type: String, required: true, trim: true },
    status: { type: String, enum: ['New', 'In Review', 'Resolved'], default: 'New' },
    adminNote: { type: String, default: '' },
  },
  { timestamps: true, collection: 'ContactMessages' }
);

const PriceHistorySchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    productId: { type: String, required: true, index: true },
    productName: { type: String, required: true },
    packageId: { type: String, default: null },
    packageLabel: { type: String, default: '' },
    priceType: { type: String, enum: ['selling', 'market_api', 'market_manual'], required: true },
    previousPriceInr: { type: Number, default: null },
    newPriceInr: { type: Number, required: true },
    unit: { type: String, required: true },
    source: { type: String, default: '' },
    changedBy: { type: String, default: 'system' },
    recordedAt: { type: String, required: true },
  },
  { timestamps: true, collection: 'PriceHistory' }
);

const StoreSettingsSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, default: 'default' },
    deliveryChargeInr: { type: Number, default: 60 },
    freeDeliveryThresholdInr: { type: Number, default: 1200 },
    companyAddressPlaceholder: { type: String, default: '[Company Street Address, City, State, PIN — Edit in Admin Settings]' },
    companyPhonePlaceholder: { type: String, default: '[Official Contact Number — Edit in Admin Settings]' },
    companyEmailPlaceholder: { type: String, default: '[Official Email Address — Edit in Admin Settings]' },
    companyHoursPlaceholder: { type: String, default: '[Business Hours — Edit in Admin Settings]' },
    companyRegistrationPlaceholder: { type: String, default: '[FSSAI / GST / Company Registration Number — Edit in Admin Settings]' },
  },
  { timestamps: true, collection: 'StoreSettings' }
);

export const UserModel = mongoose.models.User || mongoose.model('User', UserSchema);
export const ProductModel = mongoose.models.Product || mongoose.model('Product', ProductSchema);
export const ProductPackageModel = mongoose.models.ProductPackage || mongoose.model('ProductPackage', ProductPackageSchema);
export const MarketPriceModel = mongoose.models.MarketPrice || mongoose.model('MarketPrice', MarketPriceSchema);
export const CartModel = mongoose.models.Cart || mongoose.model('Cart', CartSchema);
export const OrderModel = mongoose.models.Order || mongoose.model('Order', OrderSchema);
export const PaymentModel = mongoose.models.Payment || mongoose.model('Payment', PaymentSchema);
export const ContactMessageModel = mongoose.models.ContactMessage || mongoose.model('ContactMessage', ContactMessageSchema);
export const PriceHistoryModel = mongoose.models.PriceHistory || mongoose.model('PriceHistory', PriceHistorySchema);
export const StoreSettingsModel = mongoose.models.StoreSettings || mongoose.model('StoreSettings', StoreSettingsSchema);

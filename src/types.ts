export type GarmentSize = 'S' | 'M' | 'L' | 'XL' | 'XXL';

export const GARMENT_SIZES: GarmentSize[] = ['S', 'M', 'L', 'XL', 'XXL'];

export interface ColorOption {
  name: string;
  hex: string;
  imageUrl?: string;
}

export type StockMatrix = Record<string, Record<GarmentSize, number>>;

export interface CategoryRecord {
  id: string;
  name: string;
  slug: string;
  description: string;
  imageUrl: string;
  sortOrder: number;
  active: boolean;
  isVirtual?: boolean; // New Arrivals, Offers
}

export interface SubcategoryRecord {
  id: string;
  categoryId: string;
  name: string;
  slug: string;
  active: boolean;
}

export type GarmentIllustrationType =
  | 'shirt'
  | 'tshirt'
  | 'polo'
  | 'jeans'
  | 'trouser'
  | 'cargo'
  | 'kurta'
  | 'jacket'
  | 'shorts'
  | 'blazer';

export interface ProductRecord {
  id: string;
  sku: string;
  name: string;
  description: string;
  categoryId: string;
  subcategoryId: string;
  sellingPrice: number;
  originalPrice: number;
  discountPercent: number;
  colors: ColorOption[];
  sizes: GarmentSize[];
  stockByColorSize: StockMatrix;
  images: string[];
  illustrationType: GarmentIllustrationType;
  pattern?: 'plain' | 'checks' | 'striped' | 'printed' | 'denim' | 'embroidered';
  isNewArrival: boolean;
  isBestSeller: boolean;
  isTrending: boolean;
  isOffer: boolean;
  isSoldOut: boolean;
  isDemoInventory: boolean;
  deleted?: boolean;
  fabric?: string;
  fit?: string;
  care?: string;
}

export interface CartItem {
  key: string; // productId::color::size
  productId: string;
  sku: string;
  name: string;
  color: string;
  colorHex: string;
  size: GarmentSize;
  quantity: number;
  unitPrice: number;
  originalPrice: number;
  imageUrl: string;
  maxStock: number;
}

export interface SavedAddress {
  id: string;
  ownerId: string;
  fullName: string;
  phone: string;
  whatsapp?: string;
  addressLine: string;
  city: string;
  state: string;
  pincode: string;
  label: 'Home' | 'Work' | 'Other';
  isDefault: boolean;
  createdAt?: unknown;
}

export type OrderStatus =
  | 'Pending'
  | 'Confirmed'
  | 'Processing'
  | 'Shipped'
  | 'Delivered'
  | 'Cancelled';

export type PaymentMethod = 'UPI_RAZORPAY' | 'COD';
export type PaymentStatus = 'Pending' | 'Paid' | 'Failed' | 'COD Pending';
export type WhatsAppDeliveryStatus =
  | 'Pending'
  | 'API Delivered'
  | 'Click-to-Chat Ready'
  | 'Failed';

export interface OrderLineItem {
  productId: string;
  sku: string;
  name: string;
  color: string;
  size: GarmentSize;
  quantity: number;
  unitPrice: number;
  imageUrl: string;
}

export interface OrderRecord {
  orderId: string;
  ownerId: string;
  customerName: string;
  phone: string;
  whatsapp?: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  items: OrderLineItem[];
  subtotal: number;
  discount: number;
  couponCode?: string;
  loyaltyPointsUsed?: number;
  loyaltyDiscount?: number;
  total: number;
  paymentMethod?: PaymentMethod;
  paymentStatus?: PaymentStatus;
  orderStatus: OrderStatus;
  whatsappStatus: WhatsAppDeliveryStatus;
  whatsappMessagePreview?: string;
  loyaltyPointsCredited?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CustomerLeadRecord {
  id: string;
  name: string;
  phone: string;
  marketingConsent: boolean;
  source: string;
  createdAt?: unknown;
}

export interface LoyaltyAccountRecord {
  ownerId: string;
  balance: number;
  lifetimeEarned: number;
  lifetimeRedeemed: number;
  updatedAt?: unknown;
}

export interface LoyaltyTransactionRecord {
  id: string;
  ownerId: string;
  orderId?: string;
  type: 'earn' | 'redeem' | 'adjustment';
  points: number;
  description: string;
  createdAt?: unknown;
}

export interface ReviewRecord {
  id: string;
  ownerId: string;
  authorName: string;
  productId: string;
  rating: number;
  comment: string;
  verified?: boolean;
  createdAt?: unknown;
}

export interface CouponRecord {
  id: string;
  code: string;
  discountType: 'percent' | 'flat';
  value: number;
  minOrder: number;
  maxDiscount?: number;
  description?: string;
  active: boolean;
  updatedAt?: unknown;
}

export interface BannerRecord {
  id: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  ctaTarget: string;
  imageUrl: string;
  active: boolean;
  sortOrder: number;
  updatedAt?: unknown;
}

export interface FestivalCampaignRecord {
  id: string;
  festival: string;
  title: string;
  message: string;
  imageUrl?: string;
  status: 'Draft' | 'Sent via API' | 'Ready for Manual Send';
  recipientCount: number;
  createdAt?: unknown;
}

export interface StoreSettingsRecord {
  storeName: string;
  address: string;
  whatsappNumber: string;
  phone: string;
  openingHours: string;
  currencySymbol: string;
  loyaltyPointsPerHundred: number;
  pointValueInRupees: number;
  freeDeliveryThreshold: number;
  deliveryFee: number;
  codEnabled: boolean;
  whatsappTemplatePrefix: string;
  updatedAt?: unknown;
}

export interface InventoryHistoryRecord {
  id: string;
  productId: string;
  productName: string;
  color: string;
  size: GarmentSize;
  delta: number;
  newStock: number;
  reason: string;
  actorId: string;
  createdAt?: unknown;
}

export interface UserProfileRecord {
  uid: string;
  displayName: string;
  email: string;
  phone?: string;
  whatsapp?: string;
  marketingConsent?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface OwnershipRecord {
  ownerEmail: string;
  ownerUid: string;
  previousOwnerEmail?: string;
  lastInviteId?: string;
  transferredAt?: unknown;
  updatedAt?: unknown;
}

export interface OwnershipInviteRecord {
  inviteId: string;
  fromOwnerUid: string;
  fromOwnerEmail: string;
  targetEmail: string;
  status: 'pending' | 'accepted' | 'cancelled';
  acceptedByUid?: string;
  acceptedAt?: unknown;
  expiresAtMs: number;
  createdAt?: unknown;
}

export interface AdminCollaboratorRecord {
  uid: string;
  email: string;
  role: 'owner' | 'manager';
  createdAt?: unknown;
}

export type AppView =
  | 'home'
  | 'shop'
  | 'categories'
  | 'product'
  | 'offers'
  | 'cart'
  | 'checkout'
  | 'order-status'
  | 'account'
  | 'orders'
  | 'about'
  | 'contact'
  | 'admin'
  | 'accept-ownership';

export interface IntegrationStatus {
  whatsappApiConfigured: boolean;
  storeWhatsapp: string;
}

export interface QuickWhatsAppOrderDraft {
  product: ProductRecord;
  colorName?: string;
  size?: GarmentSize;
  quantity?: number;
}

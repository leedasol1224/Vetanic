import { Product } from './product';
import type { PricingLineItemSnapshot } from '../../shared/pricingEngine.js';

export interface OrderItem {
  product: Product;
  quantity: number;
}

export type ContactMethod = 'WhatsApp' | 'Instagram DM' | 'SMS';
export type CustomerType = 'new' | 'existing';
export type DeliveryMethod = 'standard' | 'express';
export type PaymentMethod = 'paynow' | 'bank_transfer';
export type ReferralSource = 'Singapore Pet Festival' | 'Instagram' | 'Friend / Referral' | 'Other';

export type OrderStatus =
  | 'Pending Confirmation'
  | 'Confirmed'
  | 'Awaiting Payment'
  | 'Paid'
  | 'Preparing'
  | 'Out for Delivery'
  | 'Completed'
  | 'Cancelled';

export interface CustomerDetails {
  fullName: string;
  email: string;
  contactNumber: string;
  instagramAccount?: string;
  preferredContact: ContactMethod;
  customerType: CustomerType;
}

export interface DeliveryDetails {
  deliveryMethod: DeliveryMethod;
  deliveryAddress?: string;
  postalCode?: string;
}

export interface OrderAcknowledgements {
  stockAvailabilityConfirmed: boolean;
  petAllergyChecked: boolean;
  wellnessSupplementAcknowledged: boolean;
}

export interface PricingSummary {
  campaignId?: string | null;
  campaignName?: string | null;
  isPromoActive?: boolean;
  regularSubtotal: number;
  productSubtotal: number;
  volumeDiscount?: number;
  specialBundleDiscount?: number;
  bundleDiscount: number;
  productTotal: number;
  deliveryFee: number;
  estimatedTotal: number;
  savingsAmount: number;
  everydayCareCount: number;
  wellnessSupportCount: number;
  treatsCount: number;
  completeVCount?: number;
  omega3MiniCount?: number;
  bundleCount?: number;
  lineItems?: PricingLineItemSnapshot[];
  upsellMessages: string[];
  freeDeliveryMessage: string;
  isFreeDeliveryUnlocked: boolean;
  freeDeliveryThresholdDelta: number;
}

export interface OrderPricingSnapshot {
  campaignId?: string | null;
  campaignName?: string | null;
  regularSubtotal?: number;
  subtotal: number;
  volumeDiscount?: number;
  specialBundleDiscount?: number;
  bundleDiscount: number;
  totalSavings?: number;
  productTotal: number;
  deliveryFee: number;
  estimatedTotal: number;
  lineItems?: PricingLineItemSnapshot[];
}

export interface OrderSubmission {
  customer: CustomerDetails;
  delivery: DeliveryDetails;
  paymentPreference: PaymentMethod;
  acknowledgements: OrderAcknowledgements;
  referralSource: ReferralSource;
  otherReferralSource?: string;
  items: Array<{
    productId: string;
    productName: string;
    packageSize: string;
    quantity: number;
    unitPrice: number;
    regularUnitPrice?: number;
    lineTotal?: number;
    isBundle?: boolean;
    components?: Array<{
      productId: string;
      productName: string;
      quantity: number;
    }>;
  }>;
  pricing?: OrderPricingSnapshot;
}

export interface OrderRecord extends OrderSubmission {
  id: string;
  orderReference: string;
  createdAt: string;
  status: OrderStatus;
  totalItemCount: number;
  internalNotes?: string;
  inventoryDeducted?: boolean;
  inventoryDeductedAt?: string;
  inventoryRestored?: boolean;
  inventoryRestoredAt?: string;
}

export interface VolumeTier {
  quantity: number;
  totalCents: number;
  label: string;
}

export interface VolumeBreakdownItem {
  tierQuantity: number;
  count: number;
  tierTotalCents: number;
  label: string;
}

export interface ProductPricingCatalogEntry {
  id: string;
  name: string;
  shortName: string;
  packageSize: string;
  regularPriceCents: number;
  salePriceCents: number;
  inYearEndSale: boolean;
  volumeTiers?: VolumeTier[];
}

export interface BundleComponentDef {
  productId: string;
  productName: string;
  fullName: string;
  quantity: number;
  imageUrl: string;
}

export interface YearEndBundleDef {
  id: string;
  code: 'BUNDLE_A' | 'BUNDLE_B' | 'BUNDLE_C';
  name: string;
  tagline: string;
  petType: 'dog' | 'cat' | 'both';
  petTypeLabel: 'DOG + CAT' | 'DOG ONLY' | 'CATS ONLY';
  packageSize: string;
  components: BundleComponentDef[];
  combinedRegularCents: number;
  combinedIndividualSaleCents: number;
  bundlePriceCents: number;
  savingsVsRegularCents: number;
  activationRule: 'primary' | 'fallback_when_hairball_sold_out' | 'always_in_campaign';
  fallbackTriggerProductId?: string;
  showAvailableCount: boolean;
}

export interface BundleAvailability {
  bundleId: string;
  isCampaignActive: boolean;
  isVisible: boolean;
  isActivated: boolean;
  isPurchasable: boolean;
  isSoldOut: boolean;
  availableQuantity: number;
  limitingProductId: string | null;
}

export interface AuthoritativeProductPrice {
  productId: string;
  regularPriceCents: number;
  salePriceCents: number;
  activePriceCents: number;
  regularPrice: number;
  salePrice: number;
  activePrice: number;
  isPromo: boolean;
  discountPercent: number;
  volumeTiers: VolumeTier[];
}

export interface PricingLineItemSnapshot {
  productId: string;
  productName: string;
  packageSize: string;
  quantity: number;
  isBundle: boolean;
  bundleCode?: string;
  regularUnitPrice: number;
  promoUnitPrice: number;
  effectiveUnitPrice: number;
  lineRegularTotal: number;
  lineTotal: number;
  lineSavings: number;
  volumeBreakdown: VolumeBreakdownItem[];
  components: Array<{
    productId: string;
    productName: string;
    fullName: string;
    quantityPerBundle: number;
    totalQuantity: number;
  }>;
}

export interface AuthoritativeOrderPricingResult {
  campaignId: string | null;
  campaignName: string | null;
  isPromoActive: boolean;
  regularSubtotal: number;
  productSubtotal: number;
  volumeDiscount: number;
  specialBundleDiscount: number;
  bundleDiscount: number;
  productTotal: number;
  deliveryFee: number;
  estimatedTotal: number;
  savingsAmount: number;
  cents: {
    regularSubtotal: number;
    productSubtotal: number;
    volumeDiscount: number;
    specialBundleDiscount: number;
    bundleDiscount: number;
    productTotal: number;
    deliveryFee: number;
    estimatedTotal: number;
    savingsAmount: number;
  };
  everydayCareCount: number;
  wellnessSupportCount: number;
  treatsCount: number;
  completeVCount: number;
  omega3MiniCount: number;
  bundleCount: number;
  lineItems: PricingLineItemSnapshot[];
  upsellMessages: string[];
  freeDeliveryMessage: string;
  isFreeDeliveryUnlocked: boolean;
  freeDeliveryThresholdDelta: number;
}

export const YEAR_END_2026_CAMPAIGN: {
  id: string;
  name: string;
  shortLabel: string;
  badgeText: string;
  dateRangeLabel: string;
  shortDateRangeLabel: string;
  maxDiscountPercent: number;
  startDate: string;
  endDate: string;
  endDateExclusive: string;
  timezone: string;
};

export const HOLIDAY_BREAK_NOTICE: {
  enabled: boolean;
  showDuringCampaignOnly: boolean;
  disableOrderingAfterEnd: boolean;
  message: string;
  shortTag: string;
};

export const DELIVERY_POLICY: {
  freeThresholdCents: number;
  freeThreshold: number;
  standardFeeCents: number;
  standardFee: number;
  expressFeeCents: number;
  expressFee: number;
  customerWording: string;
};

export const PRODUCT_PRICING_TABLE: Record<string, ProductPricingCatalogEntry>;
export const YEAR_END_BUNDLES: YearEndBundleDef[];
export const YEAR_END_BUNDLES_BY_ID: Record<string, YearEndBundleDef>;

export function centsToDollars(cents: number): number;
export function dollarsToCents(dollars: number): number;
export function isYearEndSaleActive(date?: Date | string): boolean;
export function calculateDiscountPercent(regularCents: number, promoCents: number): number;
export function calculateOptimalVolumePriceCents(
  quantity: number,
  tiers: VolumeTier[]
): { totalCents: number; breakdown: VolumeBreakdownItem[] };
export function getAuthoritativeProductPricing(
  productId: string,
  date?: Date | string
): AuthoritativeProductPrice;
export function isSpecialBundleId(id: string): boolean;
export function getSpecialBundleById(id: string): YearEndBundleDef | null;
export function getBundleAvailability(
  bundleId: string,
  stockMap: Record<string, number>,
  date?: Date | string
): BundleAvailability;
export function expandItemsToComponentUnits(
  items: Array<{
    productId?: string;
    product?: { id: string };
    quantity: number;
    components?: Array<{ productId: string; quantity?: number; quantityPerBundle?: number }>;
  }>
): Record<string, number>;
export function validateItemsAgainstInventory(
  items: Array<{ productId?: string; product?: { id: string }; quantity: number }>,
  stockMap: Record<string, number>,
  date?: Date | string
): {
  valid: boolean;
  errors: string[];
  requiredByComponent: Record<string, number>;
};
export function calculateDeliveryFeeCents(
  deliveryMethod: 'standard' | 'express' | string,
  discountedProductTotalCents: number
): number;
export function calculateAuthoritativeOrderPricing(
  items: Array<{ productId?: string; product?: { id: string }; quantity: number }>,
  deliveryMethod?: 'standard' | 'express',
  date?: Date | string
): AuthoritativeOrderPricingResult;

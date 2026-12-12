import { OrderItem, DeliveryMethod, PricingSummary } from '../types/order';
import { Product } from '../types/product';
import {
  YEAR_END_BUNDLES_BY_ID,
  getAuthoritativeProductPricing,
  calculateAuthoritativeOrderPricing,
  calculateOptimalVolumePriceCents,
  calculateDiscountPercent,
  centsToDollars,
  isYearEndSaleActive,
  isSpecialBundleId,
  getSpecialBundleById,
  getBundleAvailability,
  expandItemsToComponentUnits,
  validateItemsAgainstInventory,
  type VolumeTier,
  type YearEndBundleDef,
} from '../../shared/pricingEngine.js';

export {
  calculateOptimalVolumePriceCents,
  calculateDiscountPercent,
  centsToDollars,
  isSpecialBundleId,
  getSpecialBundleById,
  getBundleAvailability,
  expandItemsToComponentUnits,
  validateItemsAgainstInventory,
};

export interface ProductPriceInfo {
  regularPrice: number;
  launchPrice: number;
  activePrice: number;
  isPromo: boolean;
  discountPercent: number;
  volumeTiers: VolumeTier[];
  bundleOfferText?: string;
}

/**
 * Returns formatted and active pricing for an individual product or special bundle.
 * Backed by the shared integer-cents pricing engine.
 */
export function getProductPricing(product: Product, date: Date = new Date()): ProductPriceInfo {
  const promoActive = isYearEndSaleActive(date);

  // Special Bundle item
  if (product.isBundle || isSpecialBundleId(product.id)) {
    const bundle = YEAR_END_BUNDLES_BY_ID[product.id];
    if (bundle) {
      const regularPrice = centsToDollars(bundle.combinedRegularCents);
      const salePrice = centsToDollars(bundle.bundlePriceCents);
      const activePrice = promoActive ? salePrice : regularPrice;
      const discountPercent = promoActive
        ? calculateDiscountPercent(bundle.combinedRegularCents, bundle.bundlePriceCents)
        : 0;

      return {
        regularPrice,
        launchPrice: salePrice,
        activePrice,
        isPromo: promoActive,
        discountPercent,
        volumeTiers: [],
        bundleOfferText: promoActive
          ? `Save S$${centsToDollars(bundle.savingsVsRegularCents).toFixed(2)} compared with regular prices`
          : undefined,
      };
    }
  }

  // Standard catalogue product
  const auth = getAuthoritativeProductPricing(product.id, date);
  if (auth.regularPriceCents > 0) {
    let bundleOfferText: string | undefined;
    if (auth.isPromo && auth.volumeTiers.length > 1) {
      bundleOfferText = 'Buy More, Save More';
    }

    return {
      regularPrice: auth.regularPrice,
      launchPrice: auth.salePrice,
      activePrice: auth.activePrice,
      isPromo: auth.isPromo,
      discountPercent: auth.discountPercent,
      volumeTiers: auth.volumeTiers,
      bundleOfferText,
    };
  }

  // Fallback for unknown products (always regular price, never invent promo)
  return {
    regularPrice: product.regularPrice,
    launchPrice: product.regularPrice,
    activePrice: product.regularPrice,
    isPromo: false,
    discountPercent: 0,
    volumeTiers: [],
  };
}

/**
 * Converts a Year-End Special Bundle definition into a cart-compatible Product object
 * so it flows seamlessly through OrderContext, CartDrawer, OrderPage, and Order Records.
 */
export function createBundleCartProduct(bundle: YearEndBundleDef): Product {
  return {
    id: bundle.id,
    sku: `VET-${bundle.code}`,
    slug: bundle.id,
    name: bundle.name,
    petType: bundle.petType,
    petTypeLabel: bundle.petTypeLabel,
    category: bundle.petType === 'cat' ? 'kidney-urinary' : 'treats',
    categoryName: 'Year-End Bundle',
    collection: 'standard',
    collectionName: 'Special Bundle',
    salesChannel: 'consumer',
    shortDescription: bundle.tagline,
    packageSize: bundle.packageSize,
    imageUrl: bundle.components[0]?.imageUrl || '/images/products/urena-clear.png',
    galleryImages: bundle.components.map((c) => c.imageUrl),
    isAvailable: true,
    displayOrder: 0,
    regularPrice: centsToDollars(bundle.combinedRegularCents),
    launchPrice: centsToDollars(bundle.bundlePriceCents),
    bundleOfferText: `Save S$${centsToDollars(bundle.savingsVsRegularCents).toFixed(2)} compared with regular prices`,
    isBundle: true,
    bundleCode: bundle.code,
    bundleComponents: bundle.components,
    details: {
      keyBenefits: [bundle.tagline],
      mainIngredients: [],
      fullIngredients: '',
      howToFeed: '',
      feedingUsageGuide: '',
      recommendedDailyAmount: '',
      suitablePetType: bundle.petTypeLabel,
      suitableLifeStage: 'All life stages',
      packageSize: bundle.packageSize,
      countryOfOrigin: 'South Korea',
      storageInstructions: '',
      precautions: [],
    },
  };
}

/**
 * Comprehensive Order Pricing Calculator (Integer-Cents Shared Engine).
 */
export function calculateOrderPricing(
  items: OrderItem[],
  deliveryMethod: DeliveryMethod = 'standard',
  date: Date = new Date()
): PricingSummary {
  const result = calculateAuthoritativeOrderPricing(
    items.map((i) => ({ productId: i.product.id, quantity: i.quantity })),
    deliveryMethod,
    date
  );

  return {
    campaignId: result.campaignId,
    campaignName: result.campaignName,
    isPromoActive: result.isPromoActive,
    regularSubtotal: result.regularSubtotal,
    productSubtotal: result.productSubtotal,
    volumeDiscount: result.volumeDiscount,
    specialBundleDiscount: result.specialBundleDiscount,
    bundleDiscount: result.bundleDiscount,
    productTotal: result.productTotal,
    deliveryFee: result.deliveryFee,
    estimatedTotal: result.estimatedTotal,
    savingsAmount: result.savingsAmount,
    everydayCareCount: result.everydayCareCount,
    wellnessSupportCount: result.wellnessSupportCount,
    treatsCount: result.treatsCount,
    completeVCount: result.completeVCount,
    omega3MiniCount: result.omega3MiniCount,
    bundleCount: result.bundleCount,
    lineItems: result.lineItems,
    upsellMessages: result.upsellMessages,
    freeDeliveryMessage: result.freeDeliveryMessage,
    isFreeDeliveryUnlocked: result.isFreeDeliveryUnlocked,
    freeDeliveryThresholdDelta: result.freeDeliveryThresholdDelta,
  };
}

/**
 * Helper to get the optimal line total for a single cart item (respecting volume tiers & bundles).
 */
export function getCartLineTotal(product: Product, quantity: number, date: Date = new Date()): {
  lineTotal: number;
  lineRegularTotal: number;
  lineSavings: number;
  hasVolumeDiscount: boolean;
} {
  if (quantity <= 0) {
    return { lineTotal: 0, lineRegularTotal: 0, lineSavings: 0, hasVolumeDiscount: false };
  }
  const summary = calculateAuthoritativeOrderPricing(
    [{ productId: product.id, quantity }],
    'standard',
    date
  );
  const line = summary.lineItems[0];
  if (!line) {
    const p = getProductPricing(product, date);
    const total = Number((p.activePrice * quantity).toFixed(2));
    const reg = Number((p.regularPrice * quantity).toFixed(2));
    return {
      lineTotal: total,
      lineRegularTotal: reg,
      lineSavings: Number(Math.max(0, reg - total).toFixed(2)),
      hasVolumeDiscount: false,
    };
  }
  return {
    lineTotal: line.lineTotal,
    lineRegularTotal: line.lineRegularTotal,
    lineSavings: line.lineSavings,
    hasVolumeDiscount: summary.volumeDiscount > 0,
  };
}

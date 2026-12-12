/**
 * VETANIC Singapore — Shared Authoritative Pricing, Promotion, Bundle & Inventory Rules
 *
 * Single source of truth used by BOTH frontend (src/) and backend serverless APIs (api/).
 * All monetary calculations use integer cents to prevent floating-point rounding drift.
 */

export const YEAR_END_2026_CAMPAIGN = {
  id: 'year_end_2026',
  name: 'VETANIC Year-End Sale',
  shortLabel: 'Year-End Sale',
  badgeText: 'Year-End Sale',
  dateRangeLabel: '12–23 DECEMBER 2026',
  shortDateRangeLabel: '12–23 Dec',
  maxDiscountPercent: 43,
  startDate: '2026-12-12T00:00:00+08:00',
  endDate: '2026-12-23T23:59:59+08:00',
  /** Exclusive upper bound: 24 Dec 2026 00:00:00 Asia/Singapore */
  endDateExclusive: '2026-12-24T00:00:00+08:00',
  timezone: 'Asia/Singapore',
};

/**
 * Separate configuration for Holiday Break Notice (independent of campaign expiry
 * and never disables ordering automatically unless explicitly configured).
 */
export const HOLIDAY_BREAK_NOTICE = {
  enabled: true,
  showDuringCampaignOnly: true,
  disableOrderingAfterEnd: false,
  message:
    'Place your order by 23 December before our holiday break. Orders are subject to stock availability and confirmation.',
  shortTag: 'Last orders before our holiday break',
};

/**
 * Permanent Delivery Policy (remains S$100+ after Year-End Sale ends)
 */
export const DELIVERY_POLICY = {
  freeThresholdCents: 10000, // S$100.00
  freeThreshold: 100.0,
  standardFeeCents: 450, // S$4.50
  standardFee: 4.5,
  expressFeeCents: 900, // S$9.00
  expressFee: 9.0,
  customerWording: 'FREE Standard Delivery on orders S$100+',
};

/**
 * Authoritative product pricing table (integer cents).
 * Permanent regular prices are NEVER altered; Year-End Sale prices apply only during year_end_2026.
 * Joint Support is intentionally excluded from Year-End Sale promotional pricing.
 */
export const PRODUCT_PRICING_TABLE = {
  'complete-v': {
    id: 'complete-v',
    name: 'Complete V',
    shortName: 'Complete V',
    packageSize: '48 g (12 g × 4 sticks)',
    regularPriceCents: 1490,
    salePriceCents: 990,
    inYearEndSale: true,
    volumeTiers: [
      { quantity: 1, totalCents: 990, label: '1 box' },
      { quantity: 3, totalCents: 2700, label: '3 boxes' },
      { quantity: 5, totalCents: 4200, label: '5 boxes' },
      { quantity: 10, totalCents: 7900, label: '10 boxes' },
    ],
  },
  'fresh-omega-3-mini': {
    id: 'fresh-omega-3-mini',
    name: 'Fresh Omega-3 Mini',
    shortName: 'Fresh Omega-3 Mini',
    packageSize: '30 capsules',
    regularPriceCents: 2490,
    salePriceCents: 1790,
    inYearEndSale: true,
    volumeTiers: [
      { quantity: 1, totalCents: 1790, label: '1 box' },
      { quantity: 2, totalCents: 3400, label: '2 boxes' },
      { quantity: 3, totalCents: 4800, label: '3 boxes' },
    ],
  },
  'urena-clear': {
    id: 'urena-clear',
    name: 'Urena Clear for Cats',
    shortName: 'Urena Clear',
    packageSize: '30 sachets',
    regularPriceCents: 3490,
    salePriceCents: 2190,
    inYearEndSale: true,
  },
  'hairball-care': {
    id: 'hairball-care',
    name: 'Hairball Care for Cats',
    shortName: 'Hairball Care',
    packageSize: '30 sachets',
    regularPriceCents: 3490,
    salePriceCents: 2190,
    inYearEndSale: true,
  },
  'sweet-potato-pumpkin-treats': {
    id: 'sweet-potato-pumpkin-treats',
    name: "Paju's Sweet Potato & Pumpkin Treats",
    shortName: "Paju's Sweet Potato & Pumpkin Treats",
    packageSize: '120 g (10 g × 12 sticks)',
    regularPriceCents: 1390,
    salePriceCents: 790,
    inYearEndSale: true,
  },
  'freeze-dried-vegetables': {
    id: 'freeze-dried-vegetables',
    name: '100% Korean Freeze-Dried Vegetables',
    shortName: '100% Korean Freeze-Dried Vegetables',
    packageSize: '40 g',
    regularPriceCents: 1890,
    salePriceCents: 1290,
    inYearEndSale: true,
  },
  'soft-dental-chew': {
    id: 'soft-dental-chew',
    name: 'Soft Dental Chew (Yogurt Flavor)',
    shortName: 'Soft Dental Chew',
    packageSize: '200 g (25 chews)',
    regularPriceCents: 3490,
    salePriceCents: 2490,
    inYearEndSale: true,
  },
  'fresh-omega-3-premium': {
    id: 'fresh-omega-3-premium',
    name: 'Fresh Omega-3 Premium',
    shortName: 'Fresh Omega-3 Premium',
    packageSize: '30 capsules',
    regularPriceCents: 3490,
    salePriceCents: 2690,
    inYearEndSale: true,
  },
  'clear-eyes': {
    id: 'clear-eyes',
    name: 'Clear Eyes ver 2.0',
    shortName: 'Clear Eyes',
    packageSize: '30 sachets',
    regularPriceCents: 2490,
    salePriceCents: 1890,
    inYearEndSale: true,
  },
  probiotics: {
    id: 'probiotics',
    name: 'Probiotics for Dogs & Cats',
    shortName: 'Probiotics',
    packageSize: '30 sachets',
    regularPriceCents: 3490,
    salePriceCents: 2790,
    inYearEndSale: true,
  },
  'joint-support': {
    id: 'joint-support',
    name: 'Joint Support ver 2.0',
    shortName: 'Joint Support',
    packageSize: '30 sachets',
    regularPriceCents: 2490,
    salePriceCents: 2490,
    inYearEndSale: false,
  },
};

/**
 * Year-End Special Bundles.
 * Bundles share physical stock with their component products (no separate virtual stock).
 */
export const YEAR_END_BUNDLES = [
  {
    id: 'bundle-cat-wellness-duo',
    code: 'BUNDLE_A',
    name: 'Cat Wellness Duo',
    tagline: 'Urinary & hairball care essentials paired for cats',
    petType: 'cat',
    petTypeLabel: 'CATS ONLY',
    packageSize: 'Urena Clear × 1 + Hairball Care × 1',
    components: [
      {
        productId: 'urena-clear',
        productName: 'Urena Clear',
        fullName: 'Urena Clear for Cats',
        quantity: 1,
        imageUrl: '/images/products/urena-clear.png',
      },
      {
        productId: 'hairball-care',
        productName: 'Hairball Care',
        fullName: 'Hairball Care for Cats',
        quantity: 1,
        imageUrl: '/images/products/hairball-care.png',
      },
    ],
    combinedRegularCents: 6980,
    combinedIndividualSaleCents: 4380,
    bundlePriceCents: 3900,
    savingsVsRegularCents: 3080,
    activationRule: 'primary',
    showAvailableCount: true,
  },
  {
    id: 'bundle-cat-daily-wellness',
    code: 'BUNDLE_B',
    name: 'Cat Daily Wellness',
    tagline: 'Urinary & gut health duo for everyday feline care',
    petType: 'cat',
    petTypeLabel: 'CATS ONLY',
    packageSize: 'Urena Clear × 1 + Probiotics × 1',
    components: [
      {
        productId: 'urena-clear',
        productName: 'Urena Clear',
        fullName: 'Urena Clear for Cats',
        quantity: 1,
        imageUrl: '/images/products/urena-clear.png',
      },
      {
        productId: 'probiotics',
        productName: 'Probiotics',
        fullName: 'Probiotics for Dogs & Cats',
        quantity: 1,
        imageUrl: '/images/products/probiotics.png',
      },
    ],
    combinedRegularCents: 6980,
    combinedIndividualSaleCents: 4980,
    bundlePriceCents: 4500,
    savingsVsRegularCents: 2480,
    activationRule: 'fallback_when_hairball_sold_out',
    fallbackTriggerProductId: 'hairball-care',
    showAvailableCount: true,
  },
  {
    id: 'bundle-korean-treat-duo',
    code: 'BUNDLE_C',
    name: 'Korean Treat Duo',
    tagline: 'Wholesome Korean farm-sourced superfood treats',
    petType: 'both',
    petTypeLabel: 'DOG + CAT',
    packageSize: "Paju's Sweet Potato & Pumpkin Treats × 1 + 100% Korean Freeze-Dried Vegetables × 1",
    components: [
      {
        productId: 'sweet-potato-pumpkin-treats',
        productName: "Paju's Sweet Potato & Pumpkin Treats",
        fullName: "Paju's Sweet Potato & Pumpkin Treats",
        quantity: 1,
        imageUrl: '/images/products/sweet-potato-pumpkin-treats.png',
      },
      {
        productId: 'freeze-dried-vegetables',
        productName: '100% Korean Freeze-Dried Vegetables',
        fullName: '100% Korean Freeze-Dried Vegetables',
        quantity: 1,
        imageUrl: '/images/products/freeze-dried-vegetables.png',
      },
    ],
    combinedRegularCents: 3280,
    combinedIndividualSaleCents: 2080,
    bundlePriceCents: 1800,
    savingsVsRegularCents: 1480,
    activationRule: 'always_in_campaign',
    showAvailableCount: true,
  },
];

export const YEAR_END_BUNDLES_BY_ID = Object.fromEntries(
  YEAR_END_BUNDLES.map((b) => [b.id, b])
);

export function centsToDollars(cents) {
  return Math.round(cents) / 100;
}

export function dollarsToCents(dollars) {
  return Math.round(Number(dollars || 0) * 100);
}

/**
 * Checks whether the VETANIC Year-End Sale (`year_end_2026`) is active at `date`.
 * Active from 12 Dec 2026 00:00:00 SGT through 23 Dec 2026 23:59:59.999 SGT.
 * Automatically deactivates at 24 Dec 2026 00:00:00 SGT.
 */
export function isYearEndSaleActive(date = new Date()) {
  const start = new Date(YEAR_END_2026_CAMPAIGN.startDate).getTime();
  const endExclusive = new Date(YEAR_END_2026_CAMPAIGN.endDateExclusive).getTime();
  const now = date instanceof Date ? date.getTime() : new Date(date).getTime();
  return now >= start && now < endExclusive;
}

/**
 * Calculates automatically rounded integer discount percentage from actual regular and promo cents.
 */
export function calculateDiscountPercent(regularCents, promoCents) {
  if (!regularCents || regularCents <= 0 || promoCents >= regularCents) return 0;
  return Math.round(((regularCents - promoCents) / regularCents) * 100);
}

/**
 * Dynamic Programming optimal tier pricing algorithm in integer cents.
 * Guarantees the mathematically lowest total cost for any quantity >= 0,
 * rather than assuming a greedy largest-tier approach is optimal.
 */
export function calculateOptimalVolumePriceCents(quantity, tiers) {
  if (!quantity || quantity <= 0) {
    return { totalCents: 0, breakdown: [] };
  }
  const sortedTiers = [...tiers].sort((a, b) => a.quantity - b.quantity);
  const dp = new Array(quantity + 1).fill(Infinity);
  const choice = new Array(quantity + 1).fill(null);
  dp[0] = 0;

  for (let q = 1; q <= quantity; q++) {
    for (const tier of sortedTiers) {
      if (tier.quantity <= q && dp[q - tier.quantity] !== Infinity) {
        const candidate = dp[q - tier.quantity] + tier.totalCents;
        if (candidate < dp[q]) {
          dp[q] = candidate;
          choice[q] = tier;
        }
      }
    }
  }

  const tierCounts = new Map();
  let rem = quantity;
  while (rem > 0 && choice[rem]) {
    const t = choice[rem];
    tierCounts.set(t.quantity, (tierCounts.get(t.quantity) || 0) + 1);
    rem -= t.quantity;
  }

  const breakdown = [...tierCounts.entries()]
    .sort((a, b) => b[0] - a[0])
    .map(([tierQuantity, count]) => {
      const t = sortedTiers.find((x) => x.quantity === tierQuantity);
      return {
        tierQuantity,
        count,
        tierTotalCents: t.totalCents,
        label: t.label,
      };
    });

  return { totalCents: dp[quantity], breakdown };
}

/**
 * Get active pricing info for a single product ID at a given timestamp.
 */
export function getAuthoritativeProductPricing(productId, date = new Date()) {
  const entry = PRODUCT_PRICING_TABLE[productId];
  const campaignActive = isYearEndSaleActive(date);

  if (!entry) {
    return {
      productId,
      regularPriceCents: 0,
      salePriceCents: 0,
      activePriceCents: 0,
      regularPrice: 0,
      salePrice: 0,
      activePrice: 0,
      isPromo: false,
      discountPercent: 0,
      volumeTiers: [],
    };
  }

  const isPromo = campaignActive && Boolean(entry.inYearEndSale) && entry.salePriceCents < entry.regularPriceCents;
  const activePriceCents = isPromo ? entry.salePriceCents : entry.regularPriceCents;
  const discountPercent = isPromo ? calculateDiscountPercent(entry.regularPriceCents, entry.salePriceCents) : 0;

  return {
    productId: entry.id,
    regularPriceCents: entry.regularPriceCents,
    salePriceCents: entry.salePriceCents,
    activePriceCents,
    regularPrice: centsToDollars(entry.regularPriceCents),
    salePrice: centsToDollars(entry.salePriceCents),
    activePrice: centsToDollars(activePriceCents),
    isPromo,
    discountPercent,
    volumeTiers: isPromo && Array.isArray(entry.volumeTiers) ? entry.volumeTiers : [],
  };
}

/**
 * Checks whether an ID corresponds to a Year-End Special Bundle.
 */
export function isSpecialBundleId(id) {
  return Boolean(YEAR_END_BUNDLES_BY_ID[id]);
}

export function getSpecialBundleById(id) {
  return YEAR_END_BUNDLES_BY_ID[id] || null;
}

/**
 * Dynamically computes bundle availability from live component stock map.
 * Handles Bundle A (Cat Wellness Duo) -> Bundle B (Cat Daily Wellness) automatic
 * activation/restoration based on Hairball Care availability.
 */
export function getBundleAvailability(bundleId, stockMap, date = new Date()) {
  const bundle = YEAR_END_BUNDLES_BY_ID[bundleId];
  if (!bundle) {
    return {
      bundleId,
      isCampaignActive: false,
      isVisible: false,
      isActivated: false,
      isPurchasable: false,
      isSoldOut: true,
      availableQuantity: 0,
      limitingProductId: null,
    };
  }

  const campaignActive = isYearEndSaleActive(date);
  if (!campaignActive) {
    return {
      bundleId,
      isCampaignActive: false,
      isVisible: false,
      isActivated: false,
      isPurchasable: false,
      isSoldOut: true,
      availableQuantity: 0,
      limitingProductId: null,
    };
  }

  // Calculate raw max bundle sets from component stocks
  let rawAvailable = Infinity;
  let limitingProductId = null;
  for (const comp of bundle.components) {
    const compStock = Math.max(0, Number(stockMap[comp.productId] ?? 0));
    const setsForComp = Math.floor(compStock / comp.quantity);
    if (setsForComp < rawAvailable) {
      rawAvailable = setsForComp;
      limitingProductId = comp.productId;
    }
  }
  if (!Number.isFinite(rawAvailable)) rawAvailable = 0;

  if (bundle.activationRule === 'fallback_when_hairball_sold_out') {
    const hairballStock = Math.max(0, Number(stockMap[bundle.fallbackTriggerProductId] ?? 0));
    const isActivated = hairballStock <= 0;
    return {
      bundleId,
      isCampaignActive: true,
      isVisible: isActivated,
      isActivated,
      isPurchasable: isActivated && rawAvailable > 0,
      isSoldOut: isActivated && rawAvailable <= 0,
      availableQuantity: isActivated ? rawAvailable : 0,
      limitingProductId: rawAvailable <= 0 ? limitingProductId : null,
    };
  }

  // Primary or always_in_campaign bundles are always visible during the campaign
  return {
    bundleId,
    isCampaignActive: true,
    isVisible: true,
    isActivated: true,
    isPurchasable: rawAvailable > 0,
    isSoldOut: rawAvailable <= 0,
    availableQuantity: rawAvailable,
    limitingProductId: rawAvailable <= 0 ? limitingProductId : null,
  };
}

/**
 * Expands a list of cart/order items (mixing individual products and special bundles)
 * into total physical units required per underlying product ID.
 * Used for shared cart validation, order submission validation, and atomic Paid stock deduction.
 */
export function expandItemsToComponentUnits(items) {
  const totals = {};
  for (const raw of items || []) {
    const productId = raw.productId || raw.product?.id;
    const qty = Math.max(0, Number(raw.quantity || 0));
    if (!productId || qty <= 0) continue;

    const bundle = YEAR_END_BUNDLES_BY_ID[productId];
    if (bundle) {
      for (const comp of bundle.components) {
        totals[comp.productId] = (totals[comp.productId] || 0) + comp.quantity * qty;
      }
    } else if (Array.isArray(raw.components) && raw.components.length > 0) {
      // Fallback for stored snapshots with explicit component breakdown
      for (const comp of raw.components) {
        totals[comp.productId] = (totals[comp.productId] || 0) + Number(comp.quantity || 1) * qty;
      }
    } else {
      totals[productId] = (totals[productId] || 0) + qty;
    }
  }
  return totals;
}

/**
 * Validates all cart/order items against live component stock map & active campaign rules.
 * Ensures:
 * - No virtual bundle is ordered if campaign expired or bundle is inactive
 * - Combined individual + volume + bundle component units never exceed live stock
 * - No sold-out product or bundle can be submitted
 */
export function validateItemsAgainstInventory(items, stockMap, date = new Date()) {
  const errors = [];
  const campaignActive = isYearEndSaleActive(date);

  for (const raw of items || []) {
    const productId = raw.productId || raw.product?.id;
    const qty = Number(raw.quantity || 0);
    if (!productId || qty <= 0) {
      errors.push('Invalid item or quantity in order.');
      continue;
    }

    const bundle = YEAR_END_BUNDLES_BY_ID[productId];
    if (bundle) {
      if (!campaignActive) {
        errors.push(`${bundle.name} is only available during the VETANIC Year-End Sale.`);
        continue;
      }
      const availability = getBundleAvailability(bundle.id, stockMap, date);
      if (!availability.isActivated) {
        errors.push(`${bundle.name} is currently not active.`);
        continue;
      }
      if (!availability.isPurchasable || availability.availableQuantity <= 0) {
        errors.push(`${bundle.name} is currently Sold Out.`);
        continue;
      }
      if (qty > availability.availableQuantity) {
        errors.push(
          `Only ${availability.availableQuantity} ${bundle.name} ${availability.availableQuantity === 1 ? 'set' : 'sets'} available in stock.`
        );
      }
    } else {
      const productMeta = PRODUCT_PRICING_TABLE[productId];
      const stock = Math.max(0, Number(stockMap[productId] ?? 0));
      if (stock <= 0) {
        errors.push(`${productMeta?.name || productId} is currently Sold Out.`);
      } else if (qty > stock) {
        errors.push(`Only ${stock} available in stock for ${productMeta?.name || productId}.`);
      }
    }
  }

  // Check aggregate component consumption across individual items + special bundles
  const requiredByComponent = expandItemsToComponentUnits(items);
  for (const [compId, requiredQty] of Object.entries(requiredByComponent)) {
    const availableStock = Math.max(0, Number(stockMap[compId] ?? 0));
    if (requiredQty > availableStock) {
      const meta = PRODUCT_PRICING_TABLE[compId];
      const label = meta?.shortName || meta?.name || compId;
      errors.push(
        availableStock <= 0
          ? `${label} is currently Sold Out.`
          : `Only ${availableStock} unit${availableStock === 1 ? '' : 's'} of ${label} available in stock (your cart requires ${requiredQty} across individual items and bundles).`
      );
    }
  }

  return {
    valid: errors.length === 0,
    errors: [...new Set(errors)],
    requiredByComponent,
  };
}

/**
 * Computes delivery fee in integer cents from discounted product subtotal.
 */
export function calculateDeliveryFeeCents(deliveryMethod, discountedProductTotalCents) {
  if (deliveryMethod === 'express') {
    return DELIVERY_POLICY.expressFeeCents;
  }
  if (discountedProductTotalCents >= DELIVERY_POLICY.freeThresholdCents) {
    return 0;
  }
  return DELIVERY_POLICY.standardFeeCents;
}

/**
 * Authoritative Integer-Cents Order Pricing Engine.
 * Used identically in frontend and backend.
 *
 * Input items format: Array<{ productId: string, quantity: number, productName?: string, packageSize?: string }>
 */
export function calculateAuthoritativeOrderPricing(items, deliveryMethod = 'standard', date = new Date()) {
  const campaignActive = isYearEndSaleActive(date);

  let regularSubtotalCents = 0;
  let individualPromoSubtotalCents = 0;
  let productTotalCents = 0;
  let volumeDiscountCents = 0;
  let specialBundleDiscountCents = 0;

  let completeVCount = 0;
  let omega3MiniCount = 0;
  let bundleCount = 0;

  // Consolidate quantities by productId/bundleId so duplicate lines cannot split volume tiers
  const qtyById = new Map();
  for (const raw of items || []) {
    const id = raw.productId || raw.product?.id;
    const qty = Math.max(0, Math.floor(Number(raw.quantity || 0)));
    if (!id || qty <= 0) continue;
    qtyById.set(id, (qtyById.get(id) || 0) + qty);
  }

  const lineItems = [];

  for (const [id, qty] of qtyById.entries()) {
    const bundle = YEAR_END_BUNDLES_BY_ID[id];
    if (bundle) {
      bundleCount += qty;
      const lineRegularCents = bundle.combinedRegularCents * qty;
      const lineIndivSaleCents = bundle.combinedIndividualSaleCents * qty;
      // Bundle price applies during campaign; if campaign expired, falls back to combined regular
      const appliedUnitCents = campaignActive ? bundle.bundlePriceCents : bundle.combinedRegularCents;
      const lineFinalCents = appliedUnitCents * qty;
      const lineSavingsCents = Math.max(0, lineRegularCents - lineFinalCents);
      const lineExtraBundleDiscountCents = campaignActive
        ? Math.max(0, lineIndivSaleCents - lineFinalCents)
        : 0;

      regularSubtotalCents += lineRegularCents;
      individualPromoSubtotalCents += campaignActive ? lineIndivSaleCents : lineRegularCents;
      productTotalCents += lineFinalCents;
      specialBundleDiscountCents += lineExtraBundleDiscountCents;

      lineItems.push({
        productId: bundle.id,
        productName: bundle.name,
        packageSize: bundle.packageSize,
        quantity: qty,
        isBundle: true,
        bundleCode: bundle.code,
        regularUnitPrice: centsToDollars(bundle.combinedRegularCents),
        promoUnitPrice: centsToDollars(appliedUnitCents),
        effectiveUnitPrice: centsToDollars(appliedUnitCents),
        lineRegularTotal: centsToDollars(lineRegularCents),
        lineTotal: centsToDollars(lineFinalCents),
        lineSavings: centsToDollars(lineSavingsCents),
        volumeBreakdown: [],
        components: bundle.components.map((c) => ({
          productId: c.productId,
          productName: c.productName,
          fullName: c.fullName,
          quantityPerBundle: c.quantity,
          totalQuantity: c.quantity * qty,
        })),
      });
      continue;
    }

    const catalog = PRODUCT_PRICING_TABLE[id];
    if (!catalog) {
      continue;
    }

    if (id === 'complete-v') completeVCount += qty;
    if (id === 'fresh-omega-3-mini') omega3MiniCount += qty;

    const pInfo = getAuthoritativeProductPricing(id, date);
    const lineRegularCents = pInfo.regularPriceCents * qty;
    const lineIndivPromoCents = pInfo.activePriceCents * qty;

    let lineFinalCents = lineIndivPromoCents;
    let volumeBreakdown = [];

    if (campaignActive && pInfo.volumeTiers.length > 0) {
      const optimal = calculateOptimalVolumePriceCents(qty, pInfo.volumeTiers);
      lineFinalCents = optimal.totalCents;
      volumeBreakdown = optimal.breakdown;
      volumeDiscountCents += Math.max(0, lineIndivPromoCents - lineFinalCents);
    }

    const lineSavingsCents = Math.max(0, lineRegularCents - lineFinalCents);
    const effectiveUnitCents = Math.round(lineFinalCents / qty);

    regularSubtotalCents += lineRegularCents;
    individualPromoSubtotalCents += lineIndivPromoCents;
    productTotalCents += lineFinalCents;

    lineItems.push({
      productId: catalog.id,
      productName: catalog.name,
      packageSize: catalog.packageSize,
      quantity: qty,
      isBundle: false,
      regularUnitPrice: centsToDollars(pInfo.regularPriceCents),
      promoUnitPrice: centsToDollars(pInfo.activePriceCents),
      effectiveUnitPrice: centsToDollars(effectiveUnitCents),
      lineRegularTotal: centsToDollars(lineRegularCents),
      lineTotal: centsToDollars(lineFinalCents),
      lineSavings: centsToDollars(lineSavingsCents),
      volumeBreakdown,
      components: [],
    });
  }

  const totalSavingsCents = Math.max(0, regularSubtotalCents - productTotalCents);
  const bundleDiscountCents = volumeDiscountCents + specialBundleDiscountCents;

  // Free delivery eligibility uses final discounted product subtotal, excluding delivery fee
  const isFreeDeliveryUnlocked = productTotalCents >= DELIVERY_POLICY.freeThresholdCents;
  const freeDeliveryThresholdDeltaCents = Math.max(0, DELIVERY_POLICY.freeThresholdCents - productTotalCents);
  const deliveryFeeCents = calculateDeliveryFeeCents(deliveryMethod, productTotalCents);
  const estimatedTotalCents = productTotalCents + deliveryFeeCents;

  // Helpful, non-intrusive Year-End volume upsell tips
  const upsellMessages = [];
  if (campaignActive) {
    if (completeVCount === 2) {
      upsellMessages.push('Add 1 more box of Complete V to unlock the 3-box Year-End offer (S$27.00 — save S$2.70 more).');
    } else if (completeVCount === 4) {
      upsellMessages.push('Add 1 more box of Complete V to unlock the 5-box Year-End offer (S$42.00).');
    } else if (completeVCount === 9) {
      upsellMessages.push('Add 1 more box of Complete V to unlock the 10-box Year-End offer (S$79.00).');
    }

    if (omega3MiniCount === 1) {
      upsellMessages.push('Buy More, Save More: Get 2 boxes of Fresh Omega-3 Mini for S$34.00 or 3 boxes for S$48.00.');
    } else if (omega3MiniCount === 2) {
      upsellMessages.push('Add 1 more box of Fresh Omega-3 Mini to unlock the 3-box Year-End offer (S$48.00).');
    }
  }

  let freeDeliveryMessage = '';
  if (isFreeDeliveryUnlocked) {
    freeDeliveryMessage = "You've unlocked FREE Standard Delivery! (S$100+)";
  } else if (productTotalCents > 0) {
    freeDeliveryMessage = `Add S$${centsToDollars(freeDeliveryThresholdDeltaCents).toFixed(2)} more to enjoy FREE Standard Delivery on orders S$100+.`;
  }

  return {
    campaignId: campaignActive ? YEAR_END_2026_CAMPAIGN.id : null,
    campaignName: campaignActive ? YEAR_END_2026_CAMPAIGN.name : null,
    isPromoActive: campaignActive,
    regularSubtotal: centsToDollars(regularSubtotalCents),
    productSubtotal: centsToDollars(individualPromoSubtotalCents),
    volumeDiscount: centsToDollars(volumeDiscountCents),
    specialBundleDiscount: centsToDollars(specialBundleDiscountCents),
    bundleDiscount: centsToDollars(bundleDiscountCents),
    productTotal: centsToDollars(productTotalCents),
    deliveryFee: centsToDollars(deliveryFeeCents),
    estimatedTotal: centsToDollars(estimatedTotalCents),
    savingsAmount: centsToDollars(totalSavingsCents),
    // Exact cent values for zero-drift comparisons
    cents: {
      regularSubtotal: regularSubtotalCents,
      productSubtotal: individualPromoSubtotalCents,
      volumeDiscount: volumeDiscountCents,
      specialBundleDiscount: specialBundleDiscountCents,
      bundleDiscount: bundleDiscountCents,
      productTotal: productTotalCents,
      deliveryFee: deliveryFeeCents,
      estimatedTotal: estimatedTotalCents,
      savingsAmount: totalSavingsCents,
    },
    everydayCareCount: 0,
    wellnessSupportCount: 0,
    treatsCount: 0,
    completeVCount,
    omega3MiniCount,
    bundleCount,
    lineItems,
    upsellMessages,
    freeDeliveryMessage,
    isFreeDeliveryUnlocked,
    freeDeliveryThresholdDelta: centsToDollars(freeDeliveryThresholdDeltaCents),
  };
}

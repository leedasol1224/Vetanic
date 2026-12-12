/**
 * Centralized Promotion & Campaign Configuration for VETANIC Singapore
 *
 * Active Campaign: VETANIC Year-End Sale (year_end_2026)
 * Period: 12 December 2026 00:00:00 through 23 December 2026 23:59:59 Asia/Singapore (UTC+8)
 * Automatically expires on 24 December 2026 00:00:00 Asia/Singapore.
 */
import {
  YEAR_END_2026_CAMPAIGN,
  HOLIDAY_BREAK_NOTICE,
  DELIVERY_POLICY,
  YEAR_END_BUNDLES,
  YEAR_END_BUNDLES_BY_ID,
  PRODUCT_PRICING_TABLE,
  isYearEndSaleActive,
  calculateDiscountPercent,
} from '../../shared/pricingEngine.js';

export {
  YEAR_END_2026_CAMPAIGN,
  HOLIDAY_BREAK_NOTICE,
  DELIVERY_POLICY,
  YEAR_END_BUNDLES,
  YEAR_END_BUNDLES_BY_ID,
  PRODUCT_PRICING_TABLE,
  isYearEndSaleActive,
  calculateDiscountPercent,
};

export interface PromotionConfig {
  id: string;
  name: string;
  badgeText: string;
  announcementText: string;
  startDate: string;
  endDate: string;
  freeDeliveryThreshold: number;
  standardDeliveryFee: number;
  sameDayDeliveryFee: number;
  everydayCare: {
    internalId: 'pricing_group_1';
    displayName: 'Everyday Care';
    regularPrice: number;
    launchPrice: number;
    bundle2Price: number;
    bundle3Price: number;
    bundleDescription: string;
  };
  wellnessSupport: {
    internalId: 'pricing_group_2';
    displayName: 'Wellness Support';
    regularPrice: number;
    launchPrice: number;
    bundle2Price: number;
    bundle3Price: number;
    bundleDescription: string;
  };
  treats: {
    'sweet-potato-pumpkin-treats': {
      internalId: 'treat_sweet_potato';
      displayName: 'Sweet Potato & Pumpkin Treats';
      regularPrice: number;
      launchPrice: number;
      bundle2Price: number;
      bundle3Price: number;
    };
    'freeze-dried-vegetables': {
      internalId: 'treat_freeze_dried';
      displayName: 'Freeze-Dried Vegetables';
      regularPrice: number;
      launchPrice: number;
      bundle2Price: number;
      bundle3Price: number;
    };
  };
  completeV: {
    internalId: 'complete_v';
    displayName: 'Complete V';
    regularPrice: number;
    launchPrice: number;
    bundle2Price: number;
    bundle3Price: number;
    bundleDescription: string;
  };
}

/**
 * Historical archive: October 2026 Singapore Launch (Ended 31 Oct 2026 — Inactive)
 * Retained strictly for reference/historical records and catalogue regular price bindings.
 */
export const OCTOBER_2026_LAUNCH_PROMOTION: PromotionConfig = {
  id: 'oct-2026-launch',
  name: 'October 2026 Singapore Launch',
  badgeText: 'October Launch Price',
  announcementText: 'VETANIC Singapore Launch Special (Ended 31 October 2026)',
  startDate: '2026-10-01T00:00:00+08:00',
  endDate: '2026-10-31T23:59:59+08:00',
  freeDeliveryThreshold: DELIVERY_POLICY.freeThreshold,
  standardDeliveryFee: DELIVERY_POLICY.standardFee,
  sameDayDeliveryFee: DELIVERY_POLICY.expressFee,
  everydayCare: {
    internalId: 'pricing_group_1',
    displayName: 'Everyday Care',
    regularPrice: 24.90,
    launchPrice: 24.90,
    bundle2Price: 49.80,
    bundle3Price: 74.70,
    bundleDescription: ''
  },
  wellnessSupport: {
    internalId: 'pricing_group_2',
    displayName: 'Wellness Support',
    regularPrice: 34.90,
    launchPrice: 34.90,
    bundle2Price: 69.80,
    bundle3Price: 104.70,
    bundleDescription: ''
  },
  treats: {
    'sweet-potato-pumpkin-treats': {
      internalId: 'treat_sweet_potato',
      displayName: 'Sweet Potato & Pumpkin Treats',
      regularPrice: 13.90,
      launchPrice: 13.90,
      bundle2Price: 27.80,
      bundle3Price: 41.70
    },
    'freeze-dried-vegetables': {
      internalId: 'treat_freeze_dried',
      displayName: 'Freeze-Dried Vegetables',
      regularPrice: 18.90,
      launchPrice: 18.90,
      bundle2Price: 37.80,
      bundle3Price: 56.70
    }
  },
  completeV: {
    internalId: 'complete_v',
    displayName: 'Complete V',
    regularPrice: 14.90,
    launchPrice: 14.90,
    bundle2Price: 29.80,
    bundle3Price: 44.70,
    bundleDescription: ''
  }
};

/**
 * Active Campaign Configuration (VETANIC Year-End Sale — year_end_2026)
 */
export const ACTIVE_PROMOTION = YEAR_END_2026_CAMPAIGN;

/**
 * Compatibility export used by permanent product catalogue for regular prices
 * and by legacy components reading badge/campaign metadata.
 */
export const ACTIVE_LAUNCH_PROMOTION: PromotionConfig = {
  ...OCTOBER_2026_LAUNCH_PROMOTION,
  id: YEAR_END_2026_CAMPAIGN.id,
  name: YEAR_END_2026_CAMPAIGN.name,
  badgeText: YEAR_END_2026_CAMPAIGN.badgeText,
  announcementText: `Year-End Sale · Up to ${YEAR_END_2026_CAMPAIGN.maxDiscountPercent}% OFF · ${YEAR_END_2026_CAMPAIGN.shortDateRangeLabel}`,
  startDate: YEAR_END_2026_CAMPAIGN.startDate,
  endDate: YEAR_END_2026_CAMPAIGN.endDate,
  freeDeliveryThreshold: DELIVERY_POLICY.freeThreshold,
  standardDeliveryFee: DELIVERY_POLICY.standardFee,
  sameDayDeliveryFee: DELIVERY_POLICY.expressFee,
};

export const LAUNCH_PROMOTION = ACTIVE_LAUNCH_PROMOTION;
export const HISTORICAL_PROMOTIONS = [OCTOBER_2026_LAUNCH_PROMOTION];

/**
 * Checks if the currently active campaign (VETANIC Year-End Sale) is live.
 * Active: 12 Dec 2026 00:00:00 SGT – 23 Dec 2026 23:59:59 SGT.
 * Automatically returns false from 24 Dec 2026 00:00:00 SGT onward.
 */
export function isActiveCampaignLive(currentDate: Date = new Date()): boolean {
  return isYearEndSaleActive(currentDate);
}

/**
 * Backward-compatible alias for active promotion status.
 */
export function isLaunchPromoActive(currentDate: Date = new Date()): boolean {
  return isYearEndSaleActive(currentDate);
}

/**
 * Checks whether the Holiday Break customer notice should be displayed.
 * Configured separately from campaign expiry.
 */
export function isHolidayBreakNoticeVisible(currentDate: Date = new Date()): boolean {
  if (!HOLIDAY_BREAK_NOTICE.enabled) return false;
  if (HOLIDAY_BREAK_NOTICE.showDuringCampaignOnly) {
    return isYearEndSaleActive(currentDate);
  }
  return true;
}

import { DELIVERY_POLICY, calculateDeliveryFeeCents, centsToDollars, dollarsToCents } from '../../shared/pricingEngine.js';

export type DeliveryOptionId = 'standard' | 'express';

export interface DeliveryConfigOption {
  id: DeliveryOptionId;
  name: string;
  subtitle: string;
  baseFee: number;
  freeThreshold: number; // 0 if never free
  estimatedTime: string;
}

export const DELIVERY_CONFIG: {
  options: Record<DeliveryOptionId, DeliveryConfigOption>;
  freeThreshold: number;
  customerWording: string;
} = {
  freeThreshold: DELIVERY_POLICY.freeThreshold, // S$100.00 (permanent policy)
  customerWording: DELIVERY_POLICY.customerWording,
  options: {
    standard: {
      id: 'standard',
      name: 'Standard Delivery',
      subtitle: 'Standard local delivery (Singapore)',
      baseFee: DELIVERY_POLICY.standardFee,
      freeThreshold: DELIVERY_POLICY.freeThreshold,
      estimatedTime: '2–3 business days'
    },
    express: {
      id: 'express',
      name: 'Express Delivery',
      subtitle: 'Faster delivery option',
      baseFee: DELIVERY_POLICY.expressFee,
      freeThreshold: 0, // Express maintains existing surcharge & rules
      estimatedTime: 'Faster delivery option'
    }
  }
};

export function calculateDeliveryFee(method: DeliveryOptionId, subtotalAfterDiscount: number): number {
  const feeCents = calculateDeliveryFeeCents(method, dollarsToCents(subtotalAfterDiscount));
  return centsToDollars(feeCents);
}

export function formatDeliveryLabel(method: DeliveryOptionId | string): string {
  if (method === 'express') return 'Express Delivery';
  return 'Standard Delivery';
}

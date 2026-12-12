import { createClient } from '@supabase/supabase-js';
import { getLiveAuthoritativeInventory, toStockQuantityMap } from './_inventory.js';
import {
  calculateAuthoritativeOrderPricing,
  validateItemsAgainstInventory,
  dollarsToCents,
} from '../shared/pricingEngine.js';

function getPublicSupabaseClient() {
  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '';
  const publicKey =
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
    process.env.VITE_SUPABASE_ANON_KEY ||
    process.env.SUPABASE_ANON_KEY ||
    '';

  if (!supabaseUrl || !publicKey) {
    return null;
  }

  return createClient(supabaseUrl, publicKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', req.headers.origin || '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ success: false, error: 'Method Not Allowed' });
  }

  let body = req.body;
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body);
    } catch {
      body = {};
    }
  }

  const {
    customer,
    delivery,
    paymentPreference,
    referralSource,
    otherReferralSource,
    items,
    acknowledgements,
    clientEstimatedTotal,
  } = body || {};

  try {
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        success: false,
        code: 'EMPTY_ITEMS',
        error: 'Cannot submit an order with no items.',
      });
    }

    const isAcknowledged = Boolean(
      acknowledgements?.stockAvailabilityConfirmed &&
        acknowledgements?.petAllergyChecked &&
        acknowledgements?.wellnessSupplementAcknowledged
    );

    if (!isAcknowledged) {
      return res.status(400).json({
        success: false,
        code: 'ACKNOWLEDGEMENT_REQUIRED',
        error: 'Please accept all order acknowledgements before submitting.',
      });
    }

    // 1. Revalidate live authoritative inventory (shared between individual products + bundles)
    const now = new Date();
    const { inventory } = await getLiveAuthoritativeInventory();
    const stockMap = toStockQuantityMap(inventory);
    const stockValidation = validateItemsAgainstInventory(items, stockMap, now);

    if (!stockValidation.valid) {
      return res.status(409).json({
        success: false,
        code: 'INSUFFICIENT_STOCK',
        error: stockValidation.errors[0] || 'One or more items exceed available stock.',
        errors: stockValidation.errors,
        inventory,
      });
    }

    // 2. Authoritative server-side integer-cents price recalculation
    const deliveryMethod = delivery?.deliveryMethod === 'express' ? 'express' : 'standard';
    const recalculated = calculateAuthoritativeOrderPricing(items, deliveryMethod, now);

    if (!recalculated.lineItems || recalculated.lineItems.length === 0) {
      return res.status(400).json({
        success: false,
        code: 'INVALID_ITEMS',
        error: 'No valid purchasable products were found in your order.',
      });
    }

    // 3. Detect price drift / campaign expiration between cart view and submission
    if (typeof clientEstimatedTotal === 'number' && Number.isFinite(clientEstimatedTotal)) {
      const clientCents = dollarsToCents(clientEstimatedTotal);
      if (clientCents !== recalculated.cents.estimatedTotal) {
        return res.status(409).json({
          success: false,
          code: 'PRICE_CHANGED',
          error: `Your order total has been updated to S$${recalculated.estimatedTotal.toFixed(2)} because promotional pricing or availability changed. Please review your updated summary and submit again.`,
          recalculatedPricing: recalculated,
        });
      }
    }

    // 4. Construct authoritative RPC payload & immutable pricing snapshot
    const rpcItems = recalculated.lineItems.map((line) => ({
      productId: line.productId,
      productName: line.productName,
      packageSize: line.packageSize,
      quantity: line.quantity,
      unitPrice: line.effectiveUnitPrice,
    }));

    const pricingSnapshot = {
      campaignId: recalculated.campaignId,
      campaignName: recalculated.campaignName,
      regularSubtotal: recalculated.regularSubtotal,
      subtotal: recalculated.productSubtotal,
      volumeDiscount: recalculated.volumeDiscount,
      specialBundleDiscount: recalculated.specialBundleDiscount,
      bundleDiscount: recalculated.bundleDiscount,
      totalSavings: recalculated.savingsAmount,
      productTotal: recalculated.productTotal,
      deliveryFee: recalculated.deliveryFee,
      estimatedTotal: recalculated.estimatedTotal,
      lineItems: recalculated.lineItems,
    };

    // 5. Submit atomically through existing public Supabase RPC (respecting RLS & schema)
    const supabase = getPublicSupabaseClient();
    if (!supabase) {
      return res.status(500).json({
        success: false,
        code: 'SUPABASE_NOT_CONFIGURED',
        error: 'Database client is not configured on the server.',
      });
    }

    const { data: rpcData, error: rpcError } = await supabase.rpc('submit_customer_order', {
      p_customer: {
        fullName: customer?.fullName || '',
        email: customer?.email || '',
        contactNumber: customer?.contactNumber || '',
        instagramAccount: customer?.instagramAccount || null,
        preferredContact: customer?.preferredContact || 'WhatsApp',
        customerType: customer?.customerType || 'new',
      },
      p_delivery: {
        deliveryMethod,
        deliveryAddress: delivery?.deliveryAddress || '',
        postalCode: delivery?.postalCode || '',
      },
      p_payment_preference: paymentPreference || 'paynow',
      p_referral_source: referralSource || 'Other',
      p_other_referral: otherReferralSource || null,
      p_items: rpcItems,
      p_pricing: pricingSnapshot,
      p_acknowledgement: isAcknowledged,
    });

    if (rpcError || !rpcData?.success) {
      console.error('[ORDER SUBMISSION FAILED] RPC: submit_customer_order', {
        code: rpcError?.code || 'RPC_FAILURE',
        message: rpcError?.message || 'Database rejected order',
        details: rpcError?.details || null,
        hint: rpcError?.hint || null,
      });
      return res.status(400).json({
        success: false,
        code: rpcError?.code || 'RPC_FAILURE',
        error: rpcError?.message || 'Unable to record your order request.',
      });
    }

    return res.status(200).json({
      success: true,
      order: {
        id: rpcData.order_id,
        orderReference: rpcData.order_reference,
        createdAt: rpcData.created_at || now.toISOString(),
        status: 'Pending Confirmation',
        totalItemCount: rpcData.total_item_count,
        items: recalculated.lineItems.map((line) => ({
          productId: line.productId,
          productName: line.productName,
          packageSize: line.packageSize,
          quantity: line.quantity,
          unitPrice: line.effectiveUnitPrice,
          regularUnitPrice: line.regularUnitPrice,
          lineTotal: line.lineTotal,
          isBundle: line.isBundle,
          components: line.components.map((c) => ({
            productId: c.productId,
            productName: c.productName,
            quantity: c.quantityPerBundle,
          })),
        })),
        pricing: pricingSnapshot,
      },
    });
  } catch (err) {
    console.error('[ORDER SUBMISSION FAILED] Unexpected server error:', {
      name: err?.name,
      message: err?.message,
    });
    return res.status(500).json({
      success: false,
      code: 'SERVER_ERROR',
      error: 'An unexpected error occurred while processing your order.',
    });
  }
}

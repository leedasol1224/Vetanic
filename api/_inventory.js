import { getSupabaseAdmin } from './_auth.js';

/**
 * Confirmed baseline inventory data (authoritative fallback when no Supabase ledger movements exist).
 * IMPORTANT: Never overwrite live Supabase inventory with planning estimates.
 */
export const BASELINE_INVENTORY = {
  'complete-v': { stock: 150, expiryDate: '15 Mar 2028', isAvailable: true },
  'urena-clear': { stock: 22, expiryDate: '10 Jul 2027', isAvailable: true },
  'hairball-care': { stock: 6, expiryDate: '13 Jul 2027', isAvailable: true },
  probiotics: { stock: 8, expiryDate: '23 Mar 2028', isAvailable: true },
  'clear-eyes': { stock: 11, expiryDate: '21 Jan 2028', isAvailable: true },
  'sweet-potato-pumpkin-treats': { stock: 4, expiryDate: '5 May 2027', isAvailable: true },
  'freeze-dried-vegetables': { stock: 26, expiryDate: '14 Dec 2027', isAvailable: true },
  'soft-dental-chew': { stock: 30, expiryDate: '12 Nov 2027', isAvailable: true },
  'fresh-omega-3-mini': { stock: 101, expiryDate: '2 Jul 2028', isAvailable: true },
  'fresh-omega-3-premium': { stock: 34, expiryDate: '26 Feb 2028', isAvailable: true },
  'joint-support': { stock: 0, expiryDate: '—', isAvailable: false },
};

/**
 * Fetches live authoritative inventory from Supabase (inventory_movements ledger),
 * falling back to confirmed baseline quantities for products without movements yet.
 */
export async function getLiveAuthoritativeInventory(supabaseAdminClient = null) {
  const liveInventory = JSON.parse(JSON.stringify(BASELINE_INVENTORY));
  let source = 'authoritative_database';

  try {
    const supabaseAdmin = supabaseAdminClient || getSupabaseAdmin();
    if (supabaseAdmin) {
      const { data: movements, error: mError } = await supabaseAdmin
        .from('inventory_movements')
        .select('product_id, stock_after, created_at')
        .order('created_at', { ascending: false });

      if (!mError && Array.isArray(movements) && movements.length > 0) {
        const resolvedProducts = new Set();
        for (const m of movements) {
          if (!resolvedProducts.has(m.product_id) && typeof m.stock_after === 'number') {
            resolvedProducts.add(m.product_id);
            const qty = Math.max(0, m.stock_after);
            if (liveInventory[m.product_id]) {
              liveInventory[m.product_id].stock = qty;
              liveInventory[m.product_id].isAvailable = qty > 0;
            } else {
              liveInventory[m.product_id] = { stock: qty, expiryDate: '—', isAvailable: qty > 0 };
            }
          }
        }
        source = 'supabase_ledger';
      }
    }
  } catch (err) {
    console.warn('Live inventory lookup fallback notice:', err?.message || err);
  }

  return { inventory: liveInventory, source };
}

/**
 * Converts detailed inventory map to a simple { [productId]: number } stock map.
 */
export function toStockQuantityMap(inventoryMap) {
  const stockMap = {};
  for (const [productId, entry] of Object.entries(inventoryMap || {})) {
    stockMap[productId] = Math.max(0, Number(entry?.stock ?? 0));
  }
  return stockMap;
}

import { verifyAdminSession, getSupabaseAdmin } from "./_auth.js";
import { getLiveAuthoritativeInventory, toStockQuantityMap } from "./_inventory.js";
import { expandItemsToComponentUnits, PRODUCT_PRICING_TABLE } from "../shared/pricingEngine.js";

const CANONICAL_STATUS_MAP = {
  "pending_confirmation": "pending_confirmation",
  "confirmed": "confirmed",
  "awaiting_payment": "awaiting_payment",
  "paid": "paid",
  "preparing": "preparing",
  "out_for_delivery": "out_for_delivery",
  "completed": "completed",
  "cancelled": "cancelled",
  "Pending Confirmation": "pending_confirmation",
  "Confirmed": "confirmed",
  "Awaiting Payment": "awaiting_payment",
  "Paid": "paid",
  "Preparing": "preparing",
  "Out for Delivery": "out_for_delivery",
  "Completed": "completed",
  "Cancelled": "cancelled"
};

function toCanonicalStatus(status) {
  if (!status) return "pending_confirmation";
  const clean = String(status).trim();
  if (CANONICAL_STATUS_MAP[clean]) {
    return CANONICAL_STATUS_MAP[clean];
  }
  const snake = clean.toLowerCase().replace(/[\s-]+/g, "_");
  return CANONICAL_STATUS_MAP[snake] || "pending_confirmation";
}

function isUuid(val) {
  return typeof val === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(val.trim());
}

/**
 * Expands a database order's items (including special bundles via pricing snapshot or catalog)
 * into physical component quantities { [productId]: totalUnits }.
 */
function getOrderComponentQuantities(orderRow) {
  const items = Array.isArray(orderRow?.order_items) ? orderRow.order_items : [];
  const snapshotLines = Array.isArray(orderRow?.pricing?.lineItems) ? orderRow.pricing.lineItems : [];

  const enriched = items.map((item) => {
    const snap = snapshotLines.find((l) => l.productId === item.product_id);
    return {
      productId: item.product_id,
      quantity: item.quantity,
      components: Array.isArray(snap?.components)
        ? snap.components.map((c) => ({
            productId: c.productId,
            quantity: c.quantityPerBundle || c.quantity || 1
          }))
        : undefined
    };
  });

  return expandItemsToComponentUnits(enriched);
}

export default async function handler(req, res) {
  // Set CORS and security headers
  res.setHeader("Access-Control-Allow-Credentials", "true");
  res.setHeader("Access-Control-Allow-Origin", req.headers.origin || "*");
  res.setHeader("Access-Control-Allow-Methods", "GET,OPTIONS,POST,DELETE");
  res.setHeader(
    "Access-Control-Allow-Headers",
    "X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version, Authorization"
  );

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  // 1. Verify admin session server-side
  const authResult = verifyAdminSession(req);
  if (!authResult.isValid) {
    return res.status(401).json({
      success: false,
      error: authResult.error || "Unauthorized. Admin session required."
    });
  }

  // 2. Initialize Supabase Admin client with service_role key
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    return res.status(500).json({
      success: false,
      error: "Server configuration error: SUPABASE_SERVICE_ROLE_KEY is not configured in Vercel."
    });
  }

  // --- GET: Fetch all orders or a single order ---
  if (req.method === "GET") {
    const idOrRef = req.query?.id || req.query?.orderReference;

    try {
      if (idOrRef) {
        let query = supabaseAdmin
          .from("orders")
          .select(`
            *,
            order_items (*)
          `);

        if (isUuid(idOrRef)) {
          query = query.eq("id", idOrRef.trim());
        } else {
          query = query.eq("order_reference", idOrRef.trim());
        }

        const { data, error } = await query.maybeSingle();

        if (error) throw error;
        return res.status(200).json({ success: true, data });
      }

      // Fetch all orders
      const { data, error } = await supabaseAdmin
        .from("orders")
        .select(`
          *,
          order_items (*)
        `)
        .order("created_at", { ascending: false });

      if (error) throw error;
      return res.status(200).json({ success: true, data: data || [] });
    } catch (err) {
      console.error("Supabase admin fetch orders error:", err);
      return res.status(500).json({
        success: false,
        error: err.message || "Failed to fetch orders from database"
      });
    }
  }

  // --- POST / DELETE: Update order status, internal notes, or bulk delete ---
  if (req.method === "POST" || req.method === "DELETE") {
    let body = req.body;
    if (typeof body === "string") {
      try {
        body = JSON.parse(body);
      } catch {
        body = {};
      }
    }

    const { action, id, orderReference, status, notes, updates, orderIds, restoreInventory } = body || {};

    try {
      // --- ACTION: BULK DELETE ---
      if (action === "bulk_delete" || req.method === "DELETE") {
        const rawIds = Array.isArray(orderIds) ? orderIds : (id || orderReference ? [id || orderReference] : []);
        const targetIds = rawIds.filter(Boolean).map(x => String(x).trim());

        if (targetIds.length === 0) {
          return res.status(400).json({ success: false, error: "No order IDs or references provided for deletion" });
        }

        const uuidList = targetIds.filter(isUuid);
        const refList = targetIds.filter(x => !isUuid(x));

        // Fetch targeted orders to check inventory deduction status and retrieve exact UUIDs & references
        let fetchQuery = supabaseAdmin
          .from("orders")
          .select("id, order_reference, customer_name, pricing, inventory_deducted, inventory_restored, order_items (*)");
        if (uuidList.length > 0 && refList.length > 0) {
          fetchQuery = fetchQuery.or(`id.in.(${uuidList.join(",")}),order_reference.in.(${refList.join(",")})`);
        } else if (uuidList.length > 0) {
          fetchQuery = fetchQuery.in("id", uuidList);
        } else {
          fetchQuery = fetchQuery.in("order_reference", refList);
        }

        const { data: matchedOrders, error: fetchErr } = await fetchQuery;
        if (fetchErr) throw fetchErr;

        const allOrderUuids = (matchedOrders || []).map(o => o.id);
        const allOrderRefs = (matchedOrders || []).map(o => o.order_reference);

        // Safely restore component stock if inventory was deducted and restoration is requested
        let restoredCount = 0;
        if (restoreInventory !== false && matchedOrders && matchedOrders.length > 0) {
          const { inventory } = await getLiveAuthoritativeInventory(supabaseAdmin);
          const runningStock = toStockQuantityMap(inventory);

          for (const ord of matchedOrders) {
            if (ord.inventory_deducted && !ord.inventory_restored) {
              const componentUnits = getOrderComponentQuantities(ord);
              for (const [compId, qty] of Object.entries(componentUnits)) {
                if (qty <= 0) continue;
                const stockBefore = runningStock[compId] ?? 0;
                const stockAfter = stockBefore + qty;
                runningStock[compId] = stockAfter;
                const meta = PRODUCT_PRICING_TABLE[compId];
                try {
                  await supabaseAdmin.from("inventory_movements").insert({
                    product_id: compId,
                    product_name: meta?.name || compId,
                    sku: compId,
                    movement_type: "Cancellation Restock",
                    quantity_change: qty,
                    stock_before: stockBefore,
                    stock_after: stockAfter,
                    order_id: ord.id,
                    order_reference: ord.order_reference,
                    reason: `Restocked before deleting order ${ord.order_reference}`,
                    internal_note: `Bulk deleted by admin session`,
                    admin_user: authResult.user?.name || "VETANIC Admin"
                  });
                  restoredCount += 1;
                } catch (stockErr) {
                  console.warn("Stock restoration notice during deletion:", stockErr);
                }
              }
            }
          }
        }

        // 1. Delete associated communication logs
        if (allOrderUuids.length > 0) {
          await supabaseAdmin.from("communication_logs").delete().in("order_id", allOrderUuids);
        }
        if (allOrderRefs.length > 0) {
          await supabaseAdmin.from("communication_logs").delete().in("order_reference", allOrderRefs);
        }

        // 2. Delete associated admin notifications
        if (allOrderUuids.length > 0) {
          await supabaseAdmin.from("admin_notifications").delete().in("order_id", allOrderUuids);
        }
        if (allOrderRefs.length > 0) {
          await supabaseAdmin.from("admin_notifications").delete().in("order_reference", allOrderRefs);
        }

        // 3. Delete associated order items
        if (allOrderUuids.length > 0) {
          await supabaseAdmin.from("order_items").delete().in("order_id", allOrderUuids);
        }

        // 4. Delete the orders
        let deleteQuery = supabaseAdmin.from("orders").delete();
        if (allOrderUuids.length > 0) {
          deleteQuery = deleteQuery.in("id", allOrderUuids);
        } else if (allOrderRefs.length > 0) {
          deleteQuery = deleteQuery.in("order_reference", allOrderRefs);
        }
        const { error: deleteErr } = await deleteQuery;
        if (deleteErr) throw deleteErr;

        return res.status(200).json({
          success: true,
          deletedCount: targetIds.length,
          restoredCount
        });
      }

      // --- ACTION: UPDATE STATUS (With Server-Side Stock Validation & Atomic Component Deduction) ---
      if (action === "update_status") {
        const targetId = (id || orderReference || "").trim();
        if (!targetId) {
          return res.status(400).json({ success: false, error: "Order ID or reference is required" });
        }

        const canonicalStatus = toCanonicalStatus(status);

        // Fetch authoritative order row including order_items and pricing snapshot
        let orderQuery = supabaseAdmin
          .from("orders")
          .select("*, order_items (*)");
        if (isUuid(targetId)) {
          orderQuery = orderQuery.eq("id", targetId);
        } else {
          orderQuery = orderQuery.eq("order_reference", targetId);
        }

        const { data: existingOrder, error: fetchOrderErr } = await orderQuery.maybeSingle();
        if (fetchOrderErr) throw fetchOrderErr;
        if (!existingOrder) {
          return res.status(404).json({ success: false, error: "Order not found" });
        }

        const componentUnits = getOrderComponentQuantities(existingOrder);
        const nowIso = new Date().toISOString();

        const payload = {
          ...(updates || {}),
          status: canonicalStatus
        };

        // 1. Revalidate stock on Confirmation (no deduction yet)
        if (canonicalStatus === "confirmed" && !existingOrder.inventory_deducted) {
          const { inventory } = await getLiveAuthoritativeInventory(supabaseAdmin);
          const stockMap = toStockQuantityMap(inventory);
          const shortages = [];
          for (const [compId, reqQty] of Object.entries(componentUnits)) {
            const avail = stockMap[compId] ?? 0;
            if (reqQty > avail) {
              const name = PRODUCT_PRICING_TABLE[compId]?.shortName || compId;
              shortages.push(`${name}: needs ${reqQty}, only ${avail} in stock`);
            }
          }
          if (shortages.length > 0) {
            return res.status(409).json({
              success: false,
              code: "INSUFFICIENT_STOCK",
              error: `Cannot confirm order — insufficient stock (${shortages.join("; ")})`
            });
          }
        }

        // 2. Atomic stock validation & component deduction on Paid transition (once only)
        if (canonicalStatus === "paid" && !existingOrder.inventory_deducted) {
          const { inventory } = await getLiveAuthoritativeInventory(supabaseAdmin);
          const stockMap = toStockQuantityMap(inventory);
          const shortages = [];

          for (const [compId, reqQty] of Object.entries(componentUnits)) {
            const avail = stockMap[compId] ?? 0;
            if (reqQty > avail) {
              const name = PRODUCT_PRICING_TABLE[compId]?.shortName || compId;
              shortages.push(`${name}: needs ${reqQty}, only ${avail} in stock`);
            }
          }

          if (shortages.length > 0) {
            return res.status(409).json({
              success: false,
              code: "INSUFFICIENT_STOCK",
              error: `Cannot mark Paid — insufficient component stock (${shortages.join("; ")})`
            });
          }

          // Atomically claim the deduction flag before writing movements to prevent double-deduction
          payload.inventory_deducted = true;
          payload.inventory_deducted_at = nowIso;

          const { data: claimedRows, error: claimErr } = await supabaseAdmin
            .from("orders")
            .update(payload)
            .eq("id", existingOrder.id)
            .eq("inventory_deducted", false)
            .select("id");

          if (claimErr) throw claimErr;

          if (Array.isArray(claimedRows) && claimedRows.length > 0) {
            const movementRows = Object.entries(componentUnits)
              .filter(([, qty]) => qty > 0)
              .map(([compId, qty]) => {
                const stockBefore = stockMap[compId] ?? 0;
                const stockAfter = Math.max(0, stockBefore - qty);
                const meta = PRODUCT_PRICING_TABLE[compId];
                return {
                  product_id: compId,
                  product_name: meta?.name || compId,
                  sku: compId,
                  movement_type: "Sale",
                  quantity_change: -qty,
                  stock_before: stockBefore,
                  stock_after: stockAfter,
                  order_id: existingOrder.id,
                  order_reference: existingOrder.order_reference,
                  reason: `Sale from Order ${existingOrder.order_reference}`,
                  internal_note: `Customer: ${existingOrder.customer_name} (${(existingOrder.payment_method || "").toUpperCase()})`,
                  admin_user: authResult.user?.name || "VETANIC Admin"
                };
              });

            if (movementRows.length > 0) {
              const { error: mvtErr } = await supabaseAdmin.from("inventory_movements").insert(movementRows);
              if (mvtErr) {
                console.error("Failed to insert Paid stock deduction movements:", mvtErr);
              }
            }
          }

          return res.status(200).json({
            success: true,
            status: canonicalStatus,
            inventoryDeducted: true,
            inventoryDeductedAt: nowIso
          });
        }

        // 3. Atomic component restoration when cancelling a previously Paid/deducted order (once only)
        if (canonicalStatus === "cancelled" && existingOrder.inventory_deducted && !existingOrder.inventory_restored) {
          const { inventory } = await getLiveAuthoritativeInventory(supabaseAdmin);
          const stockMap = toStockQuantityMap(inventory);

          payload.inventory_restored = true;
          payload.inventory_restored_at = nowIso;

          const { data: claimedRows, error: claimErr } = await supabaseAdmin
            .from("orders")
            .update(payload)
            .eq("id", existingOrder.id)
            .eq("inventory_restored", false)
            .select("id");

          if (claimErr) throw claimErr;

          if (Array.isArray(claimedRows) && claimedRows.length > 0) {
            const movementRows = Object.entries(componentUnits)
              .filter(([, qty]) => qty > 0)
              .map(([compId, qty]) => {
                const stockBefore = stockMap[compId] ?? 0;
                const stockAfter = stockBefore + qty;
                const meta = PRODUCT_PRICING_TABLE[compId];
                return {
                  product_id: compId,
                  product_name: meta?.name || compId,
                  sku: compId,
                  movement_type: "Cancellation Restock",
                  quantity_change: qty,
                  stock_before: stockBefore,
                  stock_after: stockAfter,
                  order_id: existingOrder.id,
                  order_reference: existingOrder.order_reference,
                  reason: `Restocked from cancelled order ${existingOrder.order_reference}`,
                  internal_note: `Order ${existingOrder.order_reference} cancelled by admin`,
                  admin_user: authResult.user?.name || "VETANIC Admin"
                };
              });

            if (movementRows.length > 0) {
              const { error: mvtErr } = await supabaseAdmin.from("inventory_movements").insert(movementRows);
              if (mvtErr) {
                console.error("Failed to insert Cancellation stock restoration movements:", mvtErr);
              }
            }
          }

          return res.status(200).json({
            success: true,
            status: canonicalStatus,
            inventoryRestored: true,
            inventoryRestoredAt: nowIso
          });
        }

        // 4. Standard status transition (no additional stock deduction or restoration)
        // Strip inventory_deducted / inventory_restored overrides from client payload so only server controls them
        delete payload.inventory_deducted;
        delete payload.inventory_deducted_at;
        delete payload.inventory_restored;
        delete payload.inventory_restored_at;

        const { error: updateErr } = await supabaseAdmin
          .from("orders")
          .update(payload)
          .eq("id", existingOrder.id);

        if (updateErr) throw updateErr;

        return res.status(200).json({
          success: true,
          status: canonicalStatus
        });
      }

      // --- ACTION: UPDATE NOTES ---
      if (action === "update_notes") {
        const targetId = (id || orderReference || "").trim();
        if (!targetId) {
          return res.status(400).json({ success: false, error: "Order ID or reference is required" });
        }

        let updateQuery = supabaseAdmin.from("orders").update({ internal_notes: notes || "" });
        if (isUuid(targetId)) {
          updateQuery = updateQuery.eq("id", targetId);
        } else {
          updateQuery = updateQuery.eq("order_reference", targetId);
        }

        const { error: updateErr } = await updateQuery;
        if (updateErr) throw updateErr;

        return res.status(200).json({ success: true });
      }

      return res.status(400).json({ success: false, error: `Unsupported action: ${action}` });
    } catch (err) {
      console.error("Supabase admin order action error:", err);
      return res.status(500).json({
        success: false,
        error: err.message || "Failed to execute order operation in database"
      });
    }
  }

  return res.status(405).json({ error: "Method Not Allowed" });
}

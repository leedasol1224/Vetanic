import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { OrderSubmission, OrderRecord, OrderStatus, DeliveryMethod, ContactMethod, CustomerType, PaymentMethod, ReferralSource } from '../types/order';
import { toCanonicalStatus, toDisplayStatus } from './orderStatus';
import { ContactEnquiry } from '../types/enquiry';
import { AdminNotification } from '../types/notification';
import { CommunicationLog } from '../types/communication';
import { saveLocalOrder, saveLocalEnquiry, getOrders, saveOrdersToStorage } from './storage';
import { syncInventoryWithSupabase } from './inventory';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
const supabasePublishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY || '';

export const isSupabaseConfigured = Boolean(
  supabaseUrl && 
  supabasePublishableKey && 
  supabaseUrl.startsWith('http') && 
  !supabaseUrl.includes('placeholder')
);

// Public client used for public storefront operations (order submission & guest order lookup)
export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabasePublishableKey)
  : null;

interface DbOrderRow {
  id: string;
  order_reference: string;
  created_at: string;
  customer_name: string;
  email: string;
  contact_number: string;
  instagram_account?: string | null;
  preferred_contact: string;
  customer_type: string;
  delivery_method: string;
  delivery_address?: string | null;
  postal_code?: string | null;
  payment_method: string;
  referral_source: string;
  other_referral_source?: string | null;
  acknowledgement: boolean;
  status: string;
  pricing?: {
    subtotal: number;
    bundleDiscount: number;
    productTotal: number;
    deliveryFee: number;
    estimatedTotal: number;
  } | null;
  total_item_count?: number;
  internal_notes?: string | null;
  inventory_deducted?: boolean;
  inventory_deducted_at?: string | null;
  inventory_restored?: boolean;
  inventory_restored_at?: string | null;
  order_items?: Array<{
    id: string;
    product_id: string;
    product_name: string;
    package_size: string;
    quantity: number;
    unit_price?: number;
  }>;
}

/**
 * Maps raw PostgreSQL Supabase rows into strongly typed OrderRecord
 */
export function mapDbRowToOrderRecord(row: DbOrderRow): OrderRecord {
  const items = (row.order_items || []).map((item) => ({
    productId: item.product_id,
    productName: item.product_name,
    packageSize: item.package_size,
    quantity: item.quantity,
    unitPrice: item.unit_price !== undefined ? Number(item.unit_price) : 0
  }));

  const totalCount = row.total_item_count || items.reduce((sum, item) => sum + item.quantity, 0);

  return {
    id: row.id,
    orderReference: row.order_reference,
    createdAt: row.created_at,
    customer: {
      fullName: row.customer_name,
      email: row.email,
      contactNumber: row.contact_number,
      instagramAccount: row.instagram_account || undefined,
      preferredContact: row.preferred_contact as ContactMethod,
      customerType: row.customer_type as CustomerType
    },
    delivery: {
      deliveryMethod: row.delivery_method as DeliveryMethod,
      deliveryAddress: row.delivery_address || undefined,
      postalCode: row.postal_code || undefined
    },
    paymentPreference: row.payment_method as PaymentMethod,
    referralSource: row.referral_source as ReferralSource,
    otherReferralSource: row.other_referral_source || undefined,
    acknowledgements: {
      stockAvailabilityConfirmed: true,
      petAllergyChecked: true,
      wellnessSupplementAcknowledged: true
    },
    items,
    pricing: row.pricing || undefined,
    status: toDisplayStatus(row.status),
    totalItemCount: totalCount,
    internalNotes: row.internal_notes || '',
    inventoryDeducted: row.inventory_deducted || false,
    inventoryDeductedAt: row.inventory_deducted_at || undefined,
    inventoryRestored: row.inventory_restored || false,
    inventoryRestoredAt: row.inventory_restored_at || undefined
  };
}

/**
 * Submit an order with authoritative server-side inventory & pricing validation
 * and atomic insertion into Supabase (Customer Storefront).
 */
export async function submitOrderRequest(orderData: OrderSubmission): Promise<OrderRecord> {
  const totalCount = orderData.items.reduce((sum, item) => sum + item.quantity, 0);
  const isAcknowledged = Boolean(
    orderData.acknowledgements?.stockAvailabilityConfirmed &&
    orderData.acknowledgements?.petAllergyChecked &&
    orderData.acknowledgements?.wellnessSupplementAcknowledged
  );

  // 1. Primary path: Authoritative server-side endpoint (/api/submit-order)
  // Validates shared component stock, recalculates exact integer-cents pricing, and invokes submit_customer_order RPC.
  let shouldFallbackToDirectRpc = false;
  try {
    const apiRes = await fetch('/api/submit-order', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customer: orderData.customer,
        delivery: orderData.delivery,
        paymentPreference: orderData.paymentPreference,
        referralSource: orderData.referralSource,
        otherReferralSource: orderData.otherReferralSource,
        items: orderData.items,
        acknowledgements: orderData.acknowledgements,
        clientEstimatedTotal: orderData.pricing?.estimatedTotal
      })
    });

    const apiJson = await apiRes.json().catch(() => null);

    if (apiRes.ok && apiJson?.success && apiJson?.order) {
      const createdRecord: OrderRecord = {
        ...orderData,
        id: apiJson.order.id,
        orderReference: apiJson.order.orderReference,
        createdAt: apiJson.order.createdAt || new Date().toISOString(),
        status: 'Pending Confirmation',
        totalItemCount: apiJson.order.totalItemCount || totalCount,
        items: apiJson.order.items || orderData.items,
        pricing: apiJson.order.pricing || orderData.pricing,
        internalNotes: '',
        inventoryDeducted: false,
        inventoryRestored: false
      };

      try {
        const localOrders = getOrders();
        localOrders.unshift(createdRecord);
        saveOrdersToStorage(localOrders);
      } catch {
        // Non-critical
      }

      return createdRecord;
    }

    // Business validation errors (400 / 409) must NOT fall back — surface cleanly to customer
    if (apiRes.status === 400 || apiRes.status === 409) {
      const bizErr: any = new Error(apiJson?.error || 'Please review your order details and try again.');
      bizErr.code = apiJson?.code || 'VALIDATION_ERROR';
      bizErr.recalculatedPricing = apiJson?.recalculatedPricing;
      bizErr.errors = apiJson?.errors;
      throw bizErr;
    }

    // 404 (e.g., static preview without API routes) or server config fallback
    if (apiRes.status === 404 || apiJson?.code === 'SUPABASE_NOT_CONFIGURED') {
      shouldFallbackToDirectRpc = true;
    } else {
      const srvErr: any = new Error(apiJson?.error || `Order submission failed (HTTP ${apiRes.status})`);
      srvErr.code = apiJson?.code || `HTTP_${apiRes.status}`;
      throw srvErr;
    }
  } catch (apiEx: any) {
    if (apiEx?.code === 'INSUFFICIENT_STOCK' || apiEx?.code === 'PRICE_CHANGED' || apiEx?.code === 'VALIDATION_ERROR' || apiEx?.code === 'EMPTY_ITEMS' || apiEx?.code === 'ACKNOWLEDGEMENT_REQUIRED') {
      throw apiEx;
    }
    shouldFallbackToDirectRpc = true;
  }

  // 2. Fallback path: Direct Supabase RPC (when serverless /api route is unavailable)
  if (shouldFallbackToDirectRpc && isSupabaseConfigured && supabase) {
    try {
      const { data: rpcData, error: rpcError } = await supabase.rpc('submit_customer_order', {
        p_customer: {
          fullName: orderData.customer.fullName,
          email: orderData.customer.email,
          contactNumber: orderData.customer.contactNumber,
          instagramAccount: orderData.customer.instagramAccount || null,
          preferredContact: orderData.customer.preferredContact,
          customerType: orderData.customer.customerType
        },
        p_delivery: {
          deliveryMethod: orderData.delivery.deliveryMethod,
          deliveryAddress: orderData.delivery.deliveryAddress || '',
          postalCode: orderData.delivery.postalCode || ''
        },
        p_payment_preference: orderData.paymentPreference,
        p_referral_source: orderData.referralSource,
        p_other_referral: orderData.otherReferralSource || null,
        p_items: orderData.items.map((item) => ({
          productId: item.productId,
          productName: item.productName,
          packageSize: item.packageSize,
          quantity: item.quantity,
          unitPrice: item.unitPrice || 0
        })),
        p_pricing: orderData.pricing || null,
        p_acknowledgement: isAcknowledged
      });

      if (!rpcError && rpcData && rpcData.success) {
        const createdRecord: OrderRecord = {
          ...orderData,
          id: rpcData.order_id,
          orderReference: rpcData.order_reference,
          createdAt: rpcData.created_at || new Date().toISOString(),
          status: 'Pending Confirmation',
          totalItemCount: rpcData.total_item_count || totalCount,
          internalNotes: '',
          inventoryDeducted: false,
          inventoryRestored: false
        };

        try {
          const localOrders = getOrders();
          localOrders.unshift(createdRecord);
          saveOrdersToStorage(localOrders);
        } catch {
          // Non-critical
        }

        return createdRecord;
      }

      if (rpcError) {
        console.error('Order submission failed | RPC: submit_customer_order', {
          code: rpcError.code || 'UNKNOWN_CODE',
          message: rpcError.message || 'Database rejected order',
          details: rpcError.details || null,
          hint: rpcError.hint || null
        });
        const customErr: any = new Error(rpcError.message || 'Order submission rejected by database');
        customErr.code = rpcError.code;
        customErr.details = rpcError.details;
        customErr.hint = rpcError.hint;
        throw customErr;
      }
    } catch (rpcEx: any) {
      console.error('Order submission failed | RPC: submit_customer_order', {
        code: rpcEx?.code || rpcEx?.name || 'NETWORK_OR_RPC_ERROR',
        message: rpcEx?.message || 'Failed to submit order request to database',
        details: rpcEx?.details || rpcEx?.cause?.message || null,
        hint: rpcEx?.hint || 'Check database connectivity and network status.'
      });
      throw rpcEx;
    }
  }

  // Fallback to local storage only if Supabase is completely unconfigured (offline dev)
  return saveLocalOrder(orderData);
}

/**
 * Fetch all orders via secure Serverless Admin API (authoritative source of truth).
 */
export async function fetchOrdersFromDb(): Promise<OrderRecord[]> {
  try {
    const res = await fetch('/api/admin-orders', {
      method: 'GET',
      credentials: 'include'
    });

    if (res.ok) {
      const result = await res.json();
      if (result.success && Array.isArray(result.data)) {
        const records = result.data.map((row: DbOrderRow) => mapDbRowToOrderRecord(row));
        saveOrdersToStorage(records);
        return records;
      }
    }
  } catch (err) {
    console.warn('Admin API orders fetch notice:', err);
  }

  return getOrders();
}

/**
 * Fetch a single order by ID or orderReference via secure Serverless Admin API.
 */
export async function fetchOrderByIdFromDb(idOrRef: string): Promise<OrderRecord | undefined> {
  if (!idOrRef) return undefined;

  try {
    const res = await fetch(`/api/admin-orders?id=${encodeURIComponent(idOrRef)}`, {
      method: 'GET',
      credentials: 'include'
    });

    if (res.ok) {
      const result = await res.json();
      if (result.success && result.data) {
        return mapDbRowToOrderRecord(result.data as DbOrderRow);
      }
    }
  } catch (err) {
    console.warn('Admin API single order fetch notice:', err);
  }

  const localOrders = getOrders();
  return localOrders.find((o) => o.id === idOrRef || o.orderReference === idOrRef);
}

/**
 * Update order status via secure Serverless Admin API.
 * Server atomically validates stock on Confirmed & Paid, deducts component stock once on Paid,
 * and restores component stock once when a Paid order is Cancelled.
 */
export async function updateOrderStatusInDb(idOrRef: string, newStatus: OrderStatus | string): Promise<boolean> {
  const order = await fetchOrderByIdFromDb(idOrRef);
  if (!order) throw new Error('Order not found');

  const canonicalStatus = toCanonicalStatus(newStatus);
  const displayStatus = toDisplayStatus(newStatus);

  const res = await fetch('/api/admin-orders', {
    method: 'POST',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      action: 'update_status',
      id: order.id,
      orderReference: order.orderReference,
      status: canonicalStatus
    })
  });

  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    throw new Error(errData.error || `Server responded with HTTP ${res.status}`);
  }

  const json = await res.json();
  if (!json.success) {
    throw new Error(json.error || 'Failed to update order status');
  }

  // Confirmed database write -> update local cache & resync authoritative inventory
  try {
    const orders = getOrders();
    const idx = orders.findIndex((o) => o.id === order.id || o.orderReference === order.orderReference);
    if (idx > -1) {
      orders[idx].status = displayStatus;
      if (json.inventoryDeducted !== undefined) {
        orders[idx].inventoryDeducted = Boolean(json.inventoryDeducted);
        orders[idx].inventoryDeductedAt = json.inventoryDeductedAt;
      }
      if (json.inventoryRestored !== undefined) {
        orders[idx].inventoryRestored = Boolean(json.inventoryRestored);
        orders[idx].inventoryRestoredAt = json.inventoryRestoredAt;
      }
      saveOrdersToStorage(orders);
    }
  } catch (e) {
    console.error('Failed to update status in local cache', e);
  }

  // Pull updated stock ledger into frontend cache immediately
  syncInventoryWithSupabase().catch(() => {});

  return true;
}

/**
 * Bulk delete orders via secure Serverless Admin API.
 */
export async function deleteOrdersFromDb(
  orderIds: string[], 
  restoreInventory: boolean = true
): Promise<{ success: boolean; deletedCount: number; restoredCount?: number }> {
  if (!orderIds || orderIds.length === 0) {
    return { success: true, deletedCount: 0 };
  }

  const res = await fetch('/api/admin-orders', {
    method: 'POST',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      action: 'bulk_delete',
      orderIds,
      restoreInventory
    })
  });

  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    throw new Error(errData.error || `Failed to delete orders (HTTP ${res.status})`);
  }

  const json = await res.json();
  if (!json.success) {
    throw new Error(json.error || 'Failed to delete orders from database');
  }

  // Prune local storage cache
  try {
    const orders = getOrders();
    const remaining = orders.filter((o) => !orderIds.includes(o.id) && !orderIds.includes(o.orderReference));
    saveOrdersToStorage(remaining);
  } catch (e) {
    console.error('Failed to prune local cache after deletion', e);
  }

  return {
    success: true,
    deletedCount: json.deletedCount || orderIds.length,
    restoredCount: json.restoredCount || 0
  };
}

/**
 * Update order internal notes via secure Serverless Admin API.
 */
export async function updateOrderInternalNotesInDb(idOrRef: string, notes: string): Promise<boolean> {
  try {
    await fetch('/api/admin-orders', {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        action: 'update_notes',
        id: idOrRef,
        notes
      })
    });
  } catch (err) {
    console.warn('Admin API update internal notes notice:', err);
  }

  // Update local storage cache
  try {
    const orders = getOrders();
    const idx = orders.findIndex((o) => o.id === idOrRef || o.orderReference === idOrRef);
    if (idx > -1) {
      orders[idx].internalNotes = notes;
      saveOrdersToStorage(orders);
    }
  } catch (e) {
    console.error('Failed to update internal notes in local storage', e);
  }

  return true;
}

/**
 * Fetch communication logs via secure Serverless Admin API.
 */
export async function fetchCommunicationLogsFromDb(orderId: string): Promise<CommunicationLog[]> {
  try {
    const res = await fetch(`/api/admin-communications?orderId=${encodeURIComponent(orderId)}`, {
      method: 'GET',
      credentials: 'include'
    });

    if (res.ok) {
      const result = await res.json();
      if (result.success && Array.isArray(result.data)) {
        return result.data.map((d: any) => ({
          id: d.id,
          orderId: d.order_id,
          orderReference: d.order_reference,
          templateType: d.template_type,
          channel: d.channel,
          message: d.message,
          adminUser: d.admin_user,
          createdAt: d.created_at,
          status: d.status
        }));
      }
    }
  } catch (err) {
    console.warn('Admin API communication logs fetch notice:', err);
  }

  return [];
}

/**
 * Save communication log via secure Serverless Admin API.
 */
export async function saveCommunicationLogInDb(
  logData: Omit<CommunicationLog, 'id' | 'createdAt'>
): Promise<CommunicationLog> {
  const newLog: CommunicationLog = {
    ...logData,
    id: `log-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    createdAt: new Date().toISOString()
  };

  try {
    const res = await fetch('/api/admin-communications', {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(logData)
    });

    if (res.ok) {
      const result = await res.json();
      if (result.success && result.data) {
        newLog.id = result.data.id;
        newLog.createdAt = result.data.created_at;
      }
    }
  } catch (err) {
    console.warn('Admin API save communication log notice:', err);
  }

  return newLog;
}

/**
 * Fetch admin notifications via secure Serverless Admin API.
 */
export async function fetchAdminNotificationsFromDb(): Promise<AdminNotification[]> {
  try {
    const res = await fetch('/api/admin-notifications', {
      method: 'GET',
      credentials: 'include'
    });

    if (res.ok) {
      const result = await res.json();
      if (result.success && Array.isArray(result.data)) {
        return result.data.map((d: any) => ({
          id: d.id,
          orderId: d.order_id,
          orderReference: d.order_reference,
          customerName: d.customer_name,
          totalAmount: Number(d.total_amount) || 0,
          itemCount: d.item_count || 1,
          read: d.read || false,
          createdAt: d.created_at,
          type: 'new_order',
          message: `${d.customer_name} placed order ${d.order_reference} (${d.item_count} items · SGD ${Number(d.total_amount).toFixed(2)})`
        }));
      }
    }
  } catch (err) {
    console.warn('Admin API notifications fetch notice:', err);
  }

  return [];
}

/**
 * Mark notification as read via secure Serverless Admin API.
 */
export async function markNotificationReadInDb(id: string): Promise<void> {
  try {
    await fetch('/api/admin-notifications', {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ action: 'mark_read', id })
    });
  } catch (err) {
    console.warn('Admin API mark notification read notice:', err);
  }
}

/**
 * Submit contact enquiry to Supabase or local storage.
 */
export async function submitContactEnquiry(enquiry: Omit<ContactEnquiry, 'id' | 'createdAt' | 'status'>): Promise<ContactEnquiry> {
  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase
        .from('enquiries')
        .insert({
          name: enquiry.name,
          email: enquiry.email,
          subject: enquiry.subject,
          message: enquiry.message,
          status: 'new'
        })
        .select('id, created_at, status')
        .single();

      if (error) throw error;

      return {
        ...enquiry,
        id: data.id,
        createdAt: data.created_at,
        status: data.status
      };
    } catch (err) {
      console.warn('Supabase enquiry submit failed, saving locally:', err);
      return saveLocalEnquiry(enquiry);
    }
  }

  return saveLocalEnquiry(enquiry);
}

/**
 * Fetch storefront inventory directly backed by Supabase / Serverless API.
 * Returns a map of productId -> { currentStock: number; expiryDate: string; isAvailable: boolean }
 */
export async function fetchStorefrontInventoryFromSupabase(): Promise<Record<string, { currentStock: number; expiryDate: string; isAvailable: boolean }> | null> {
  // 1. Fetch from serverless API backed by Supabase
  try {
    const res = await fetch('/api/inventory', {
      method: 'GET',
      headers: {
        'Accept': 'application/json'
      }
    });

    if (res.ok) {
      const data = await res.json();
      if (data && data.success && data.inventory) {
        const result: Record<string, { currentStock: number; expiryDate: string; isAvailable: boolean }> = {};
        Object.entries(data.inventory).forEach(([pid, item]: [string, any]) => {
          const stock = typeof item.stock === 'number' ? Math.max(0, item.stock) : (item.currentStock ?? 0);
          result[pid] = {
            currentStock: stock,
            expiryDate: item.expiryDate || '—',
            isAvailable: item.isAvailable !== false && stock > 0
          };
        });
        return result;
      }
    }
  } catch (err) {
    console.warn('Storefront inventory API fetch notice:', err);
  }

  // 2. Direct Supabase client query fallback if public products exist
  if (isSupabaseConfigured && supabase) {
    try {
      const { data: prods, error: pError } = await supabase
        .from('products')
        .select('*');

      if (!pError && Array.isArray(prods) && prods.length > 0) {
        const result: Record<string, { currentStock: number; expiryDate: string; isAvailable: boolean }> = {};
        prods.forEach((p: any) => {
          const stock = typeof p.current_stock === 'number' ? p.current_stock : (p.stock ?? 0);
          result[p.id] = {
            currentStock: Math.max(0, stock),
            expiryDate: p.expiry_date || '—',
            isAvailable: p.is_available !== false && stock > 0
          };
        });
        return result;
      }
    } catch (err) {
      console.warn('Direct Supabase storefront inventory query notice:', err);
    }
  }

  return null;
}

/**
 * Fetch inventory movements via secure Serverless Admin API.
 */
export async function fetchInventoryMovementsFromDb(): Promise<import('../types/inventory').InventoryMovement[]> {
  try {
    const res = await fetch('/api/admin-inventory', {
      method: 'GET',
      credentials: 'include'
    });

    if (res.ok) {
      const result = await res.json();
      if (result.success && Array.isArray(result.data)) {
        return result.data.map((d: any) => ({
          id: d.id,
          productId: d.product_id,
          productName: d.product_name,
          sku: d.sku,
          createdAt: d.created_at,
          movementType: d.movement_type,
          quantityChange: d.quantity_change,
          stockBefore: d.stock_before,
          stockAfter: d.stock_after,
          orderId: d.order_id,
          orderReference: d.order_reference,
          reason: d.reason,
          internalNote: d.internal_note,
          adminUser: d.admin_user
        }));
      }
    }
  } catch (err) {
    console.warn('Admin API inventory movements fetch notice:', err);
  }

  return [];
}

/**
 * Save inventory movement via secure Serverless Admin API.
 */
export async function saveInventoryMovementToDb(movement: import('../types/inventory').InventoryMovement): Promise<void> {
  try {
    await fetch('/api/admin-inventory', {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(movement)
    });
  } catch (err) {
    console.warn('Admin API save inventory movement notice:', err);
  }
}

import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { 
  ArrowLeft, 
  Truck, 
  ShieldCheck, 
  FileText, 
  Save, 
  User, 
  CheckCircle2,
  Loader2
} from 'lucide-react';
import { fetchOrderByIdFromDb, updateOrderStatusInDb, updateOrderInternalNotesInDb } from '../../lib/supabase';
import { getOrderById } from '../../lib/storage';
import { OrderRecord, OrderStatus } from '../../types/order';
import { PRODUCTS } from '../../data/products';
import { getSpecialBundleById } from '../../lib/pricing';
import { CustomerResponseSection } from '../../components/admin/CustomerResponseSection';

const ORDER_STATUS_OPTIONS: OrderStatus[] = [
  'Pending Confirmation',
  'Confirmed',
  'Awaiting Payment',
  'Paid',
  'Preparing',
  'Out for Delivery',
  'Completed',
  'Cancelled'
];

export const AdminOrderDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();

  const [order, setOrder] = useState<OrderRecord | undefined>(() => id ? getOrderById(id) : undefined);
  const [currentStatus, setCurrentStatus] = useState<OrderStatus>(() => (id && getOrderById(id)?.status) || 'Pending Confirmation');
  const [notes, setNotes] = useState(() => (id && getOrderById(id)?.internalNotes) || '');
  const [isLoading, setIsLoading] = useState(true);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [saveNotesSuccess, setSaveNotesSuccess] = useState(false);
  const [saveStatusSuccess, setSaveStatusSuccess] = useState(false);

  const loadOrder = async () => {
    if (id) {
      // Check local cache first
      const localFound = getOrderById(id);
      if (localFound) {
        setOrder(localFound);
        setCurrentStatus(localFound.status);
        setNotes(localFound.internalNotes || '');
      }

      // Fetch latest from database
      try {
        const liveOrder = await fetchOrderByIdFromDb(id);
        if (liveOrder) {
          setOrder(liveOrder);
          setCurrentStatus(liveOrder.status);
          setNotes(liveOrder.internalNotes || '');
        }
      } catch (err) {
        console.error('Failed to load order from database:', err);
      } finally {
        setIsLoading(false);
      }
    }
  };

  useEffect(() => {
    loadOrder();
  }, [id]);

  if (isLoading && !order) {
    return (
      <div className="bg-white rounded-3xl p-12 border border-[#DED7CE] shadow-soft text-center space-y-3">
        <p className="text-sm font-semibold text-charcoal">Loading order details...</p>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="bg-white rounded-3xl p-10 border border-[#DED7CE] shadow-soft text-center space-y-4">
        <h2 className="text-xl font-bold text-[#222222]">Order Request Not Found</h2>
        <p className="text-xs text-[#6F6A65]">The requested order reference could not be located.</p>
        <Link
          to="/business/doridori/orders"
          className="inline-flex items-center gap-2 bg-[#9E2328] text-white font-bold text-xs px-5 py-2.5 rounded-xl"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to All Orders</span>
        </Link>
      </div>
    );
  }

  const handleStatusChange = async (newStatus: OrderStatus) => {
    if (!order || isUpdatingStatus) return;
    setStatusError(null);
    setIsUpdatingStatus(true);
    const previousStatus = currentStatus;

    try {
      await updateOrderStatusInDb(order.id, newStatus);
      setCurrentStatus(newStatus);
      setOrder((prev) => prev ? { ...prev, status: newStatus } : prev);
      setSaveStatusSuccess(true);
      setTimeout(() => setSaveStatusSuccess(false), 2500);
    } catch (err: unknown) {
      console.error('Failed to update status in database:', err);
      setCurrentStatus(previousStatus);
      setStatusError((err as Error)?.message || 'Failed to update order status');
      setTimeout(() => setStatusError(null), 5000);
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const handleSaveNotes = async () => {
    if (!order) return;
    await updateOrderInternalNotesInDb(order.id, notes);
    setSaveNotesSuccess(true);
    setTimeout(() => setSaveNotesSuccess(false), 2000);
  };

  // Helper for product images
  const getProductImage = (productId: string) => {
    const prod = PRODUCTS.find((p) => p.id === productId);
    return prod ? prod.imageUrl : '/images/products/fresh-omega-3-mini.png';
  };

  return (
    <div className="space-y-8 animate-soft-in">
      {/* Top Header & Breadcrumb */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            to="/business/doridori/orders"
            className="p-2 rounded-xl bg-white border border-[#DED7CE] text-[#222222] hover:bg-[#FAF7F2] transition-colors"
            title="Back to Orders"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-2xl font-serif font-bold text-[#222222] tracking-tight">
                Order {order.orderReference}
              </h1>
              <span className="text-xs font-mono bg-[#FAF7F2] text-[#6F6A65] px-2 py-0.5 rounded-md border border-[#DED7CE]">
                {order.customer.customerType === 'new' ? 'New Customer' : 'Existing Customer'}
              </span>
              {order.pricing?.campaignId && (
                <span className="text-[11px] font-bold bg-[#BE3A34]/10 text-[#BE3A34] px-2.5 py-0.5 rounded-full border border-[#BE3A34]/20">
                  Campaign: {order.pricing.campaignId}
                </span>
              )}
            </div>
            <p className="text-xs text-[#6F6A65] mt-0.5">
              Submitted on{' '}
              {new Date(order.createdAt).toLocaleDateString('en-SG', {
                weekday: 'short',
                year: 'numeric',
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
              })}
            </p>
          </div>
        </div>

        {/* Status Dropdown Controller */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-2">
          <div className="flex items-center gap-2 bg-white p-2 rounded-2xl border border-[#DED7CE] shadow-xs">
            <span className="text-xs font-bold text-[#6F6A65] px-2 uppercase">Status:</span>
            <select
              value={currentStatus}
              disabled={isUpdatingStatus}
              onChange={(e) => handleStatusChange(e.target.value as OrderStatus)}
              className="text-xs font-bold px-3 py-2 rounded-xl bg-[#FAF7F2] border border-[#DED7CE] text-[#222222] focus:outline-none focus:ring-2 focus:ring-[#9E2328] cursor-pointer disabled:opacity-60"
            >
              {ORDER_STATUS_OPTIONS.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
            {isUpdatingStatus && (
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-brand-600 bg-brand-50 px-2.5 py-1 rounded-lg animate-pulse">
                <Loader2 className="w-3 h-3 animate-spin" />
                Updating...
              </span>
            )}
            {saveStatusSuccess && !isUpdatingStatus && (
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg">
                <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                Status updated
              </span>
            )}
          </div>
          {statusError && (
            <span className="text-[11px] font-semibold text-red-700 bg-red-50 border border-red-200 px-3 py-1 rounded-xl">
              ⚠️ {statusError}
            </span>
          )}
        </div>
      </div>

      {/* Main Content Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column (8 cols): Ordered Products, Customer Response Section, Delivery Details */}
        <div className="lg:col-span-8 space-y-6">
          {/* Section: Customer Response Engine */}
          <CustomerResponseSection order={order} />

          {/* Section: Ordered Products Breakdown */}
          <div className="bg-white rounded-3xl border border-[#DED7CE] shadow-soft p-6 sm:p-7">
            <h2 className="text-base font-serif font-bold text-[#222222] mb-4 flex items-center justify-between">
              <span>Ordered Products ({order.totalItemCount} units)</span>
              <span className="text-xs font-normal text-[#6F6A65]">
                {order.items.length} unique {order.items.length === 1 ? 'item' : 'items'}
              </span>
            </h2>

            <div className="space-y-3">
              {order.items.map((item, idx) => {
                const snap = order.pricing?.lineItems?.find((l) => l.productId === item.productId);
                const bundleDef = getSpecialBundleById(item.productId);
                const components =
                  snap?.components && snap.components.length > 0
                    ? snap.components.map((c) => ({
                        productId: c.productId,
                        productName: c.productName,
                        qty: c.totalQuantity || c.quantityPerBundle * item.quantity,
                      }))
                    : bundleDef
                      ? bundleDef.components.map((c) => ({
                          productId: c.productId,
                          productName: c.productName,
                          qty: c.quantity * item.quantity,
                        }))
                      : [];
                const lineTotal =
                  typeof snap?.lineTotal === 'number'
                    ? snap.lineTotal
                    : item.unitPrice * item.quantity;

                return (
                  <div
                    key={idx}
                    className="flex items-start justify-between gap-4 p-4 rounded-2xl bg-[#FAF7F2] border border-[#DED7CE]/80"
                  >
                    <div className="flex items-start gap-3.5 min-w-0">
                      {bundleDef ? (
                        <div className="w-14 h-14 rounded-xl bg-white border border-[#DED7CE] p-1 flex items-center justify-center gap-0.5 flex-shrink-0">
                          {bundleDef.components.map((c) => (
                            <img
                              key={c.productId}
                              src={c.imageUrl}
                              alt={c.productName}
                              className="w-6 h-10 object-contain"
                            />
                          ))}
                        </div>
                      ) : (
                        <img
                          src={getProductImage(item.productId)}
                          alt={item.productName}
                          className="w-14 h-14 object-contain rounded-xl bg-white border border-[#DED7CE] p-1 flex-shrink-0"
                        />
                      )}
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className="text-xs sm:text-sm font-bold text-[#222222] truncate">
                            {item.productName}
                          </h4>
                          {(snap?.isBundle || bundleDef) && (
                            <span className="text-[10px] font-bold bg-[#BE3A34]/10 text-[#BE3A34] px-2 py-0.5 rounded-full">
                              Special Bundle
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-[#6F6A65] mt-0.5">
                          {item.packageSize} • Applied Unit: S${item.unitPrice.toFixed(2)}
                          {snap?.regularUnitPrice && snap.regularUnitPrice > snap.promoUnitPrice && (
                            <span className="ml-1.5 line-through text-[#958E87]">
                              Reg S${snap.regularUnitPrice.toFixed(2)}
                            </span>
                          )}
                        </div>
                        {components.length > 0 && (
                          <div className="mt-1.5 space-y-0.5 text-[11px] text-[#222222] bg-white/80 rounded-lg px-2.5 py-1.5 border border-[#DED7CE]/70">
                            <span className="text-[10px] uppercase font-bold text-[#6F6A65] block">
                              Bundle Components (deducted from stock on Paid):
                            </span>
                            {components.map((c) => (
                              <div key={c.productId}>
                                - {c.productName} × {c.qty}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="text-right flex-shrink-0">
                      <div className="text-xs text-[#6F6A65] font-medium">
                        Qty: <strong className="text-[#222222] font-bold">{item.quantity}</strong>
                      </div>
                      <div className="text-sm font-serif font-bold text-[#222222] mt-0.5">
                        S${lineTotal.toFixed(2)}
                      </div>
                      {snap && snap.lineSavings > 0 && (
                        <div className="text-[10px] text-[#BE3A34] font-semibold">
                          Saved S${snap.lineSavings.toFixed(2)}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Pricing Financial Summary (Immutable Order Snapshot) */}
            {order.pricing && (
              <div className="mt-6 pt-5 border-t border-[#DED7CE] space-y-2 text-xs text-[#222222]">
                {order.pricing.campaignName && (
                  <div className="flex justify-between text-[#BE3A34] font-semibold pb-1">
                    <span>Applied Campaign:</span>
                    <span>
                      {order.pricing.campaignName} ({order.pricing.campaignId})
                    </span>
                  </div>
                )}

                <div className="flex justify-between">
                  <span className="text-[#6F6A65]">Regular Product Total:</span>
                  <span>
                    S${(order.pricing.regularSubtotal ?? order.pricing.subtotal).toFixed(2)}
                  </span>
                </div>

                {(order.pricing.volumeDiscount ?? 0) > 0 && (
                  <div className="flex justify-between text-[#9E2328] font-medium">
                    <span>Volume Discount:</span>
                    <span>- S${order.pricing.volumeDiscount!.toFixed(2)}</span>
                  </div>
                )}

                {(order.pricing.specialBundleDiscount ?? 0) > 0 && (
                  <div className="flex justify-between text-[#9E2328] font-medium">
                    <span>Special Bundle Discount:</span>
                    <span>- S${order.pricing.specialBundleDiscount!.toFixed(2)}</span>
                  </div>
                )}

                {(order.pricing.totalSavings ?? order.pricing.bundleDiscount) > 0 && (
                  <div className="flex justify-between text-[#9E2328] font-semibold">
                    <span>Total Promotional Savings:</span>
                    <span>
                      - S${(order.pricing.totalSavings ?? order.pricing.bundleDiscount).toFixed(2)}
                    </span>
                  </div>
                )}

                <div className="flex justify-between">
                  <span className="text-[#6F6A65]">Product Subtotal:</span>
                  <span className="font-semibold">S${order.pricing.productTotal.toFixed(2)}</span>
                </div>

                <div className="flex justify-between">
                  <span className="text-[#6F6A65]">
                    Delivery ({order.delivery.deliveryMethod === 'express' ? 'Express Delivery' : 'Standard Delivery'}):
                  </span>
                  <span>
                    {order.pricing.deliveryFee === 0 ? 'FREE' : `S$${order.pricing.deliveryFee.toFixed(2)}`}
                  </span>
                </div>

                <div className="flex justify-between font-serif font-bold text-base pt-3 border-t border-[#DED7CE] text-[#222222]">
                  <span>Final Total:</span>
                  <span className="text-[#BE3A34]">S${order.pricing.estimatedTotal.toFixed(2)}</span>
                </div>
              </div>
            )}
          </div>

          {/* Section: Delivery & Fulfillment Arrangements */}
          <div className="bg-white rounded-3xl border border-[#DED7CE] shadow-soft p-6 sm:p-7 space-y-4">
            <h2 className="text-base font-serif font-bold text-[#222222] flex items-center gap-2">
              <Truck className="w-4 h-4 text-[#BE3A34]" />
              <span>Delivery & Fulfillment Arrangements</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="p-4 bg-[#FAF7F2] rounded-2xl border border-[#DED7CE]">
                <span className="text-[10px] text-[#6F6A65] uppercase font-bold block mb-1">
                  Delivery Method
                </span>
                <span className="font-bold text-[#222222] text-sm">
                  {order.delivery.deliveryMethod === 'express'
                    ? 'Express Delivery'
                    : 'Standard Delivery'}
                </span>
              </div>

              <div className="p-4 bg-[#FAF7F2] rounded-2xl border border-[#DED7CE]">
                <span className="text-[10px] text-[#6F6A65] uppercase font-bold block mb-1">
                  Payment Preference
                </span>
                <span className="font-bold text-[#222222] text-sm uppercase">
                  {order.paymentPreference === 'paynow' ? 'PayNow (Mobile)' : 'Bank Transfer'}
                </span>
              </div>

              {order.delivery.deliveryAddress && (
                <div className="sm:col-span-2 p-4 bg-[#FAF7F2] rounded-2xl border border-[#DED7CE]">
                  <span className="text-[10px] text-[#6F6A65] uppercase font-bold block mb-1">
                    Shipping Address
                  </span>
                  <p className="font-medium text-[#222222] text-xs sm:text-sm">
                    {order.delivery.deliveryAddress}
                  </p>
                  <span className="text-xs text-[#6F6A65] mt-1 block">
                    Singapore Postal Code: <strong>{order.delivery.postalCode}</strong>
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Column (4 cols): Customer Details & Internal Notes */}
        <div className="lg:col-span-4 space-y-6">
          {/* Customer Details */}
          <div className="bg-white rounded-3xl border border-[#DED7CE] shadow-soft p-6 space-y-5">
            <h2 className="text-base font-serif font-bold text-[#222222] flex items-center gap-2">
              <User className="w-4 h-4 text-[#9E2328]" />
              <span>Customer Information</span>
            </h2>

            <div className="space-y-3.5 text-xs">
              <div>
                <span className="text-[10px] text-[#6F6A65] uppercase font-bold block">Name</span>
                <span className="font-bold text-[#222222] text-sm">{order.customer.fullName}</span>
              </div>

              <div>
                <span className="text-[10px] text-[#6F6A65] uppercase font-bold block">Email</span>
                <a href={`mailto:${order.customer.email}`} className="font-medium text-[#9E2328] hover:underline">
                  {order.customer.email}
                </a>
              </div>

              <div>
                <span className="text-[10px] text-[#6F6A65] uppercase font-bold block">Phone / Mobile</span>
                <span className="font-medium text-[#222222]">{order.customer.contactNumber}</span>
              </div>

              <div>
                <span className="text-[10px] text-[#6F6A65] uppercase font-bold block">Preferred Contact Channel</span>
                <span className="inline-flex items-center gap-1 font-bold text-[#9E2328] bg-[#9E2328]/10 px-2.5 py-1 rounded-lg border border-[#9E2328]/20 mt-0.5">
                  {order.customer.preferredContact}
                </span>
              </div>

              {order.customer.instagramAccount && (
                <div>
                  <span className="text-[10px] text-[#6F6A65] uppercase font-bold block">Instagram</span>
                  <span className="font-medium text-[#222222]">{order.customer.instagramAccount}</span>
                </div>
              )}
            </div>
          </div>

          {/* Acknowledgements & Marketing Source */}
          <div className="bg-white rounded-3xl border border-[#DED7CE] shadow-soft p-6 space-y-4">
            <h2 className="text-base font-serif font-bold text-[#222222] flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>Customer Verification</span>
            </h2>

            <div className="space-y-2 text-xs text-[#222222]">
              <div className="flex items-center gap-2 p-2.5 bg-[#FAF7F2] rounded-xl border border-[#DED7CE]/70">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
                <span>Stock confirmation acknowledged</span>
              </div>
              <div className="flex items-center gap-2 p-2.5 bg-[#FAF7F2] rounded-xl border border-[#DED7CE]/70">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
                <span>Pet allergy responsibility acknowledged</span>
              </div>
              <div className="flex items-center gap-2 p-2.5 bg-[#FAF7F2] rounded-xl border border-[#DED7CE]/70">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
                <span>Wellness supplement scope acknowledged</span>
              </div>
            </div>

            <div className="pt-2 border-t border-[#DED7CE]/70 text-xs">
              <span className="text-[#6F6A65]">Marketing source:</span>{' '}
              <strong className="text-[#222222]">{order.referralSource}</strong>
              {order.otherReferralSource && (
                <span className="text-[#6F6A65] ml-1">({order.otherReferralSource})</span>
              )}
            </div>
          </div>

          {/* Internal Business Notes Editor (Confidential) */}
          <div className="bg-white rounded-3xl border border-[#DED7CE] shadow-soft p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-serif font-bold text-[#222222] flex items-center gap-2">
                <FileText className="w-4 h-4 text-[#9E2328]" />
                <span>Internal Business Notes</span>
              </h2>
              <span className="text-[10px] bg-amber-50 text-amber-800 border border-amber-200 px-2 py-0.5 rounded-full font-bold uppercase">
                Confidential
              </span>
            </div>

            <p className="text-[11px] text-[#6F6A65]">
              Private notes for the VETANIC team. Never visible to the customer.
            </p>

            <textarea
              rows={5}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Stock confirmed with warehouse. Customer requested evening delivery slot. PayNow received."
              className="w-full text-xs p-3 rounded-xl border border-[#DED7CE] bg-[#FAF7F2] text-[#222222] focus:outline-none focus:ring-2 focus:ring-[#9E2328] focus:border-[#9E2328] resize-none"
            />

            <button
              type="button"
              onClick={handleSaveNotes}
              className="w-full flex items-center justify-center gap-2 bg-[#9E2328] hover:bg-[#841C21] text-white font-bold text-xs py-2.5 px-4 rounded-xl shadow-xs transition-colors cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>{saveNotesSuccess ? 'Notes Saved!' : 'Save Internal Notes'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

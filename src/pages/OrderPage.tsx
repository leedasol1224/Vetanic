import React, { useState, useRef, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useOrder } from '../context/OrderContext';
import { OrderItemRow } from '../components/order/OrderItemRow';
import { OrderSuccessView } from '../components/order/OrderSuccessView';
import { DeliveryProgressBar } from '../components/order/DeliveryProgressBar';
import { 
  ContactMethod, 
  CustomerType, 
  PaymentMethod, 
  ReferralSource, 
  OrderSubmission 
} from '../types/order';
import { 
  ShoppingBag, 
  Plus, 
  User, 
  Truck, 
  CreditCard, 
  ShieldCheck, 
  AlertCircle, 
  Send, 
  Sparkles,
  ArrowRight,
  Tag,
  Loader2,
  CheckCircle2
} from 'lucide-react';
import {
  calculateOrderPricing,
  validateItemsAgainstInventory,
} from '../lib/pricing';
import {
  HOLIDAY_BREAK_NOTICE,
  isHolidayBreakNoticeVisible,
} from '../config/promotions';
import { saveGuestSession } from '../lib/guestOrderLookup';

export const OrderPage: React.FC = () => {
  const navigate = useNavigate();
  const { 
    items, 
    updateQuantity, 
    removeFromOrder, 
    deliveryMethod,
    setDeliveryMethod,
    pricingSummary,
    submitOrder, 
    lastSubmittedOrder, 
    setLastSubmittedOrder,
    getStockMap,
    refreshInventory
  } = useOrder();

  const showHolidayNotice = isHolidayBreakNoticeVisible();

  // Form State
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [contactNumber, setContactNumber] = useState('');
  const [instagramAccount, setInstagramAccount] = useState('');
  const [preferredContact, setPreferredContact] = useState<ContactMethod>('WhatsApp');
  const [customerType, setCustomerType] = useState<CustomerType>('new');

  // Delivery Address State with Singapore OneMap Integration
  const [postalCode, setPostalCode] = useState('');
  const [streetAddress, setStreetAddress] = useState('');
  const [unitNumber, setUnitNumber] = useState('');
  const [lookupStatus, setLookupStatus] = useState<'idle' | 'searching' | 'found' | 'fallback'>('idle');
  const [lookupMessage, setLookupMessage] = useState<string | null>(null);

  const lastSearchedPostal = useRef('');
  const abortControllerRef = useRef<AbortController | null>(null);

  const performPostalLookup = useCallback(async (cleanPostal: string) => {
    if (cleanPostal.length !== 6 || cleanPostal === lastSearchedPostal.current) {
      return;
    }

    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setLookupStatus('searching');
    setLookupMessage(null);

    try {
      const res = await fetch(`/api/onemap-search?postal=${encodeURIComponent(cleanPostal)}`, {
        signal: controller.signal
      });

      const data = await res.json();
      lastSearchedPostal.current = cleanPostal;

      if (data && data.success && data.found && data.address) {
        setStreetAddress(data.address);
        setLookupStatus('found');
        setLookupMessage(null);
      } else {
        setLookupStatus('fallback');
        setLookupMessage(
          data.message || "We couldn't find this postal code automatically. Please enter your address manually."
        );
      }
    } catch (err: unknown) {
      if ((err as Error)?.name === 'AbortError') return;
      lastSearchedPostal.current = cleanPostal;
      setLookupStatus('fallback');
      setLookupMessage("We couldn't find this postal code automatically. Please enter your address manually.");
    }
  }, []);

  const handlePostalChange = (val: string) => {
    const clean = val.replace(/\D/g, '').slice(0, 6);
    setPostalCode(clean);

    if (clean.length === 6) {
      performPostalLookup(clean);
    } else {
      if (lookupStatus !== 'idle') {
        setLookupStatus('idle');
        setLookupMessage(null);
      }
    }
  };

  const [paymentPreference, setPaymentPreference] = useState<PaymentMethod>('paynow');

  // Acknowledgements
  const [ackStock, setAckStock] = useState(false);
  const [ackAllergy, setAckAllergy] = useState(false);
  const [ackWellness, setAckWellness] = useState(false);
  const [consentTerms, setConsentTerms] = useState(false);

  // Marketing Source
  const [referralSource, setReferralSource] = useState<ReferralSource>('Instagram');
  const [otherReferral, setOtherReferral] = useState('');

  // Submission Status
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // If order was just submitted, show success view
  if (lastSubmittedOrder) {
    return (
      <main className="flex-1 bg-[#FAF7F2]">
        <OrderSuccessView
          order={lastSubmittedOrder}
          onReset={() => setLastSubmittedOrder(null)}
        />
      </main>
    );
  }

  // If no items in order
  if (items.length === 0) {
    return (
      <main className="flex-1 bg-[#FAF7F2] py-16 px-4">
        <div className="max-w-md mx-auto bg-white rounded-3xl p-8 sm:p-10 border border-[#DED7CE] shadow-soft text-center space-y-6">
          <div className="w-16 h-16 rounded-2xl bg-[#FAF7F2] border border-[#DED7CE] flex items-center justify-center text-brand-600 mx-auto">
            <ShoppingBag className="w-8 h-8" />
          </div>

          <div>
            <h1 className="text-2xl font-serif font-bold text-charcoal">
              Your Order is Empty
            </h1>
            <p className="text-sm text-charcoal-muted mt-2">
              Browse our Korean pet wellness catalogue and choose products for your dog or cat.
            </p>
          </div>

          <Link
            to="/products"
            className="inline-flex items-center justify-center gap-2 w-full bg-brand-600 hover:bg-brand-700 text-white font-bold py-3.5 px-6 rounded-2xl shadow-sm transition-all"
          >
            <span>Explore Products</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </main>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    // Validation
    if (!fullName.trim()) {
      setErrorMessage('Please enter your full name.');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setErrorMessage('Please enter a valid email address.');
      return;
    }
    if (!contactNumber.trim()) {
      setErrorMessage('Please enter your contact number.');
      return;
    }

    const cleanPostal = postalCode.trim();
    const cleanStreet = streetAddress.trim();
    const cleanUnit = unitNumber.trim();

    if (!cleanPostal || cleanPostal.length !== 6) {
      setErrorMessage('Please enter a valid 6-digit Singapore postal code.');
      return;
    }

    if (!cleanStreet) {
      setErrorMessage('Please provide your delivery block / street address.');
      return;
    }

    const fullDeliveryAddress = cleanUnit ? `${cleanStreet}, ${cleanUnit}` : cleanStreet;

    if (!ackStock || !ackAllergy || !ackWellness) {
      setErrorMessage('Please check all three acknowledgements before submitting.');
      return;
    }

    if (!consentTerms) {
      setErrorMessage('Please agree to the Terms & Conditions and Privacy Policy before submitting.');
      return;
    }

    if (referralSource === 'Other' && !otherReferral.trim()) {
      setErrorMessage('Please specify how you heard about us.');
      return;
    }

    // 1. Validate shared inventory across individual products, volume tiers, and special bundles
    const now = new Date();
    const stockValidation = validateItemsAgainstInventory(items, getStockMap(), now);
    if (!stockValidation.valid) {
      setErrorMessage(
        stockValidation.errors[0] || 'One or more items in your order exceed available stock.'
      );
      return;
    }

    // 2. Recalculate current cart right before submission to detect campaign expiry or price changes
    const freshPricing = calculateOrderPricing(items, deliveryMethod, now);
    if (Math.round(freshPricing.estimatedTotal * 100) !== Math.round(pricingSummary.estimatedTotal * 100)) {
      await refreshInventory();
      setErrorMessage(
        `Your order total has been updated to S$${freshPricing.estimatedTotal.toFixed(2)} because promotional pricing or campaign availability changed. Please review your updated summary and submit again.`
      );
      return;
    }

    const lineItems = freshPricing.lineItems || [];
    const submissionPayload: OrderSubmission = {
      customer: {
        fullName: fullName.trim(),
        email: email.trim(),
        contactNumber: contactNumber.trim(),
        instagramAccount: instagramAccount.trim() || undefined,
        preferredContact,
        customerType
      },
      delivery: {
        deliveryMethod,
        deliveryAddress: fullDeliveryAddress,
        postalCode: cleanPostal
      },
      paymentPreference,
      acknowledgements: {
        stockAvailabilityConfirmed: ackStock,
        petAllergyChecked: ackAllergy,
        wellnessSupplementAcknowledged: ackWellness
      },
      referralSource,
      otherReferralSource: referralSource === 'Other' ? otherReferral.trim() : undefined,
      items: items.map((item) => {
        const snap = lineItems.find((l) => l.productId === item.product.id);
        return {
          productId: item.product.id,
          productName: item.product.name,
          packageSize: item.product.packageSize,
          quantity: item.quantity,
          unitPrice: snap ? snap.effectiveUnitPrice : item.product.regularPrice,
          regularUnitPrice: snap ? snap.regularUnitPrice : item.product.regularPrice,
          lineTotal: snap ? snap.lineTotal : Number((item.product.regularPrice * item.quantity).toFixed(2)),
          isBundle: Boolean(snap?.isBundle || item.product.isBundle),
          components: snap?.components?.map((c) => ({
            productId: c.productId,
            productName: c.productName,
            quantity: c.quantityPerBundle
          }))
        };
      }),
      pricing: {
        campaignId: freshPricing.campaignId,
        campaignName: freshPricing.campaignName,
        regularSubtotal: freshPricing.regularSubtotal,
        subtotal: freshPricing.productSubtotal,
        volumeDiscount: freshPricing.volumeDiscount,
        specialBundleDiscount: freshPricing.specialBundleDiscount,
        bundleDiscount: freshPricing.bundleDiscount,
        totalSavings: freshPricing.savingsAmount,
        productTotal: freshPricing.productTotal,
        deliveryFee: freshPricing.deliveryFee,
        estimatedTotal: freshPricing.estimatedTotal,
        lineItems: freshPricing.lineItems
      }
    };

    try {
      setIsSubmitting(true);
      const order = await submitOrder(submissionPayload);
      saveGuestSession(order.orderReference);
      navigate(`/order/success/${order.orderReference}`);
    } catch (err: any) {
      console.error('[ORDER SUBMISSION FAILED]', {
        code: err?.code || err?.name || 'UNKNOWN_ERROR',
        message: err?.message || 'Failed to submit order',
        details: err?.details || err?.cause?.message || null,
        hint: err?.hint || null
      });
      if (err?.code === 'PRICE_CHANGED' || err?.code === 'INSUFFICIENT_STOCK') {
        await refreshInventory();
        setErrorMessage(err.message);
      } else if (err?.message && (err.message.includes('stock') || err.message.includes('available') || err.message.includes('Sold Out'))) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage(
          'We encountered an issue recording your order request. Please try submitting again, or message us directly on Instagram @vetanic_global for immediate assistance.'
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const totalQuantity = items.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <main className="flex-1 bg-[#FAF7F2] py-10 md:py-16">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-brand-50 text-brand-600 text-xs font-bold uppercase tracking-wider mb-2 border border-brand-200">
            <Sparkles className="w-3.5 h-3.5 text-brand-600" />
            <span>Singapore Direct Order Request</span>
          </div>

          <h1 className="text-3xl sm:text-4xl font-serif font-bold text-charcoal tracking-tight">
            Order Request
          </h1>

          <p className="text-xs sm:text-sm text-charcoal-muted mt-2 max-w-xl mx-auto">
            Submit your product request. Our team will verify stock and contact you directly with final order amount and payment details.
          </p>
        </div>

        {/* Free Delivery & Volume Offer progress banner */}
        <div className="mb-6 space-y-3">
          <DeliveryProgressBar />
          {showHolidayNotice && (
            <div className="p-3.5 rounded-2xl bg-[#FAF7F2] border border-[#DED7CE] flex items-center gap-2.5 text-xs text-charcoal">
              <AlertCircle className="w-4 h-4 text-[#BE3A34] flex-shrink-0" />
              <span className="font-medium leading-relaxed">{HOLIDAY_BREAK_NOTICE.message}</span>
            </div>
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-8">
          {/* STEP 1: Selected Products */}
          <section className="bg-white rounded-3xl p-6 sm:p-8 border border-[#DED7CE] shadow-card">
            <div className="flex items-center justify-between pb-4 mb-4 border-b border-[#DED7CE]/70">
              <div className="flex items-center gap-2.5">
                <span className="w-7 h-7 rounded-lg bg-brand-600 text-white text-xs font-bold flex items-center justify-center">
                  1
                </span>
                <h2 className="text-lg font-bold text-charcoal">
                  Your Products
                </h2>
              </div>

              <Link
                to="/products"
                className="inline-flex items-center gap-1 text-xs font-bold text-brand-600 hover:text-brand-700 bg-brand-50 hover:bg-brand-100 px-3 py-1.5 rounded-lg border border-brand-200 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add More Products</span>
              </Link>
            </div>

            <div className="space-y-3">
              {items.map((item) => (
                <OrderItemRow
                  key={item.product.id}
                  item={item}
                  onUpdateQuantity={updateQuantity}
                  onRemove={removeFromOrder}
                />
              ))}
            </div>

            <div className="mt-4 pt-4 border-t border-[#DED7CE]/70 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 text-xs font-medium text-charcoal-muted">
              <div>
                Total Selected: <strong className="text-charcoal font-bold">{totalQuantity} {totalQuantity === 1 ? 'unit' : 'units'}</strong>
              </div>
              {pricingSummary.savingsAmount > 0 && (
                <div className="inline-flex items-center gap-1 text-xs font-bold text-[#BE3A34] bg-brand-50 px-3 py-1 rounded-lg border border-brand-200">
                  <Tag className="w-3.5 h-3.5 text-[#BE3A34]" />
                  <span>You save S${pricingSummary.savingsAmount.toFixed(2)} with Year-End Sale offers!</span>
                </div>
              )}
            </div>
          </section>

          {/* STEP 2: Customer Details */}
          <section className="bg-white rounded-3xl p-6 sm:p-8 border border-[#DED7CE] shadow-card">
            <div className="flex items-center gap-2.5 pb-4 mb-6 border-b border-[#DED7CE]/70">
              <span className="w-7 h-7 rounded-lg bg-brand-600 text-white text-xs font-bold flex items-center justify-center">
                2
              </span>
              <div className="flex items-center gap-2">
                <User className="w-4 h-4 text-brand-600" />
                <h2 className="text-lg font-bold text-charcoal">
                  Customer Details
                </h2>
              </div>
            </div>

            <div className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-charcoal uppercase tracking-wider mb-1.5">
                    Full Name <span className="text-brand-600">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Rachel Tan"
                    className="w-full text-sm px-4 py-2.5 rounded-xl border border-[#DED7CE] focus:outline-none focus:ring-2 focus:ring-brand-600 focus:border-brand-600 bg-[#FAF7F2]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-charcoal uppercase tracking-wider mb-1.5">
                    Email Address <span className="text-brand-600">*</span>
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="e.g. rachel@example.com"
                    className="w-full text-sm px-4 py-2.5 rounded-xl border border-[#DED7CE] focus:outline-none focus:ring-2 focus:ring-brand-600 focus:border-brand-600 bg-[#FAF7F2]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-charcoal uppercase tracking-wider mb-1.5">
                    Contact Number <span className="text-brand-600">*</span>
                  </label>
                  <input
                    type="tel"
                    required
                    value={contactNumber}
                    onChange={(e) => setContactNumber(e.target.value)}
                    placeholder="e.g. +65 9123 4567"
                    className="w-full text-sm px-4 py-2.5 rounded-xl border border-[#DED7CE] focus:outline-none focus:ring-2 focus:ring-brand-600 focus:border-brand-600 bg-[#FAF7F2]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-charcoal uppercase tracking-wider mb-1.5">
                    Instagram Account <span className="text-xs text-charcoal-muted font-normal">(Optional)</span>
                  </label>
                  <input
                    type="text"
                    value={instagramAccount}
                    onChange={(e) => setInstagramAccount(e.target.value)}
                    placeholder="e.g. @rachel_pets"
                    className="w-full text-sm px-4 py-2.5 rounded-xl border border-[#DED7CE] focus:outline-none focus:ring-2 focus:ring-brand-600 focus:border-brand-600 bg-[#FAF7F2]"
                  />
                </div>
              </div>

              {/* Preferred Contact Method */}
              <div>
                <label className="block text-xs font-bold text-charcoal uppercase tracking-wider mb-2">
                  Preferred Contact Method <span className="text-brand-600">*</span>
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {(['WhatsApp', 'Instagram DM', 'SMS'] as ContactMethod[]).map((method) => (
                    <label
                      key={method}
                      className={`flex items-center gap-2 p-3 rounded-xl border text-xs font-semibold cursor-pointer transition-all ${
                        preferredContact === method
                          ? 'border-brand-600 bg-brand-50 text-brand-600 ring-1 ring-brand-600 font-bold'
                          : 'border-[#DED7CE] hover:bg-[#FAF7F2] text-charcoal'
                      }`}
                    >
                      <input
                        type="radio"
                        name="preferredContact"
                        value={method}
                        checked={preferredContact === method}
                        onChange={() => setPreferredContact(method)}
                        className="text-brand-600 focus:ring-brand-600"
                      />
                      <span>{method}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Customer Status */}
              <div>
                <label className="block text-xs font-bold text-charcoal uppercase tracking-wider mb-2">
                  Customer Status <span className="text-brand-600">*</span>
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <label
                    className={`flex items-center gap-2 p-3 rounded-xl border text-xs font-semibold cursor-pointer transition-all ${
                      customerType === 'new'
                        ? 'border-brand-600 bg-brand-50 text-brand-600 ring-1 ring-brand-600 font-bold'
                        : 'border-[#DED7CE] hover:bg-[#FAF7F2] text-charcoal'
                    }`}
                  >
                    <input
                      type="radio"
                      name="customerType"
                      value="new"
                      checked={customerType === 'new'}
                      onChange={() => setCustomerType('new')}
                      className="text-brand-600 focus:ring-brand-600"
                    />
                    <span>I am a new customer</span>
                  </label>

                  <label
                    className={`flex items-center gap-2 p-3 rounded-xl border text-xs font-semibold cursor-pointer transition-all ${
                      customerType === 'existing'
                        ? 'border-brand-600 bg-brand-50 text-brand-600 ring-1 ring-brand-600 font-bold'
                        : 'border-[#DED7CE] hover:bg-[#FAF7F2] text-charcoal'
                    }`}
                  >
                    <input
                      type="radio"
                      name="customerType"
                      value="existing"
                      checked={customerType === 'existing'}
                      onChange={() => setCustomerType('existing')}
                      className="text-brand-600 focus:ring-brand-600"
                    />
                    <span>I am an existing customer</span>
                  </label>
                </div>
              </div>
            </div>
          </section>

          {/* STEP 3: Delivery Details */}
          <section className="bg-white rounded-3xl p-6 sm:p-8 border border-[#DED7CE] shadow-card">
            <div className="flex items-center gap-2.5 pb-4 mb-6 border-b border-[#DED7CE]/70">
              <span className="w-7 h-7 rounded-lg bg-brand-600 text-white text-xs font-bold flex items-center justify-center">
                3
              </span>
              <div className="flex items-center gap-2">
                <Truck className="w-4 h-4 text-brand-600" />
                <h2 className="text-lg font-bold text-charcoal">
                  Delivery Method
                </h2>
              </div>
            </div>

            <div className="space-y-4">
              <label className="block text-xs font-bold text-charcoal uppercase tracking-wider mb-1">
                How would you like to receive your order? <span className="text-brand-600">*</span>
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label
                  className={`flex flex-col justify-between p-4 rounded-2xl border text-xs cursor-pointer transition-all ${
                    deliveryMethod === 'standard'
                      ? 'border-brand-600 bg-brand-50/80 text-charcoal ring-1 ring-brand-600 font-bold'
                      : 'border-[#DED7CE] hover:bg-[#FAF7F2] text-charcoal'
                  }`}
                >
                  <div className="flex items-center gap-2 mb-1">
                    <input
                      type="radio"
                      name="deliveryMethod"
                      value="standard"
                      checked={deliveryMethod === 'standard'}
                      onChange={() => setDeliveryMethod('standard')}
                      className="text-brand-600 focus:ring-brand-600"
                    />
                    <span className="font-bold">Standard Delivery</span>
                  </div>
                  <span className="text-[11px] text-charcoal-muted ml-5">
                    {pricingSummary.isFreeDeliveryUnlocked ? (
                      <strong className="text-brand-600 font-bold">FREE (Orders S$100+)</strong>
                    ) : (
                      'S$4.50 (FREE on orders S$100+)'
                    )}
                  </span>
                </label>

                <label
                  className={`flex flex-col justify-between p-4 rounded-2xl border text-xs cursor-pointer transition-all ${
                    deliveryMethod === 'express'
                      ? 'border-brand-600 bg-brand-50/80 text-charcoal ring-1 ring-brand-600 font-bold'
                      : 'border-[#DED7CE] hover:bg-[#FAF7F2] text-charcoal'
                  }`}
                >
                  <div className="flex items-center gap-2 mb-1">
                    <input
                      type="radio"
                      name="deliveryMethod"
                      value="express"
                      checked={deliveryMethod === 'express'}
                      onChange={() => setDeliveryMethod('express')}
                      className="text-brand-600 focus:ring-brand-600"
                    />
                    <span className="font-bold">Express Delivery</span>
                  </div>
                  <span className="text-[11px] text-charcoal-muted ml-5">
                    Faster delivery option (+SGD 9.00)
                  </span>
                </label>
              </div>

              {/* Delivery Address Fields with Singapore OneMap Auto-Lookup */}
              <div className="pt-2 space-y-4 animate-soft-in">
                {/* 1. Postal Code (First) */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-xs font-bold text-charcoal uppercase tracking-wider">
                      Postal Code <span className="text-brand-600">*</span>
                    </label>
                    {lookupStatus === 'searching' && (
                      <span className="inline-flex items-center gap-1.5 text-xs text-brand-600 font-medium animate-pulse">
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        Finding address...
                      </span>
                    )}
                    {lookupStatus === 'found' && (
                      <span className="inline-flex items-center gap-1 text-xs text-emerald-700 font-semibold">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        Address found ✓
                      </span>
                    )}
                  </div>
                  <div className="relative">
                    <input
                      type="text"
                      required
                      maxLength={6}
                      inputMode="numeric"
                      pattern="[0-9]*"
                      value={postalCode}
                      onChange={(e) => handlePostalChange(e.target.value)}
                      placeholder="e.g. 307683"
                      className="w-full text-sm px-4 py-2.5 rounded-xl border border-[#DED7CE] focus:outline-none focus:ring-2 focus:ring-brand-600 focus:border-brand-600 bg-[#FAF7F2] font-mono tracking-wider"
                    />
                    {lookupStatus === 'searching' && (
                      <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-brand-600">
                        <Loader2 className="w-4 h-4 animate-spin" />
                      </div>
                    )}
                  </div>
                  {lookupStatus === 'fallback' && (
                    <p className="mt-1.5 text-[11px] text-amber-800 bg-amber-50 border border-amber-200/70 rounded-lg px-3 py-1.5 flex items-center gap-1.5">
                      <AlertCircle className="w-3.5 h-3.5 text-amber-600 flex-shrink-0" />
                      <span>{lookupMessage || "We couldn't find this postal code automatically. Please enter your address manually."}</span>
                    </p>
                  )}
                </div>

                {/* 2. Block / Street / Building (Auto-filled & Editable) */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-xs font-bold text-charcoal uppercase tracking-wider">
                      Block / Street / Building <span className="text-brand-600">*</span>
                    </label>
                    <span className="text-[11px] text-charcoal-muted">
                      (Auto-filled, editable)
                    </span>
                  </div>
                  <input
                    type="text"
                    required
                    value={streetAddress}
                    onChange={(e) => setStreetAddress(e.target.value)}
                    placeholder="e.g. Blk 238 Thomson Road, Novena Square"
                    className="w-full text-sm px-4 py-2.5 rounded-xl border border-[#DED7CE] focus:outline-none focus:ring-2 focus:ring-brand-600 focus:border-brand-600 bg-[#FAF7F2]"
                  />
                </div>

                {/* 3. Unit Number (Manual) */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-xs font-bold text-charcoal uppercase tracking-wider">
                      Unit Number
                    </label>
                    <span className="text-[11px] text-charcoal-muted">
                      (e.g. #08-12, or leave blank if landed property)
                    </span>
                  </div>
                  <input
                    type="text"
                    value={unitNumber}
                    onChange={(e) => setUnitNumber(e.target.value)}
                    placeholder="e.g. #08-12"
                    className="w-full text-sm px-4 py-2.5 rounded-xl border border-[#DED7CE] focus:outline-none focus:ring-2 focus:ring-brand-600 focus:border-brand-600 bg-[#FAF7F2]"
                  />
                </div>
              </div>
            </div>
          </section>

          {/* STEP 4: Payment Preference */}
          <section className="bg-white rounded-3xl p-6 sm:p-8 border border-[#DED7CE] shadow-card">
            <div className="flex items-center gap-2.5 pb-4 mb-4 border-b border-[#DED7CE]/70">
              <span className="w-7 h-7 rounded-lg bg-brand-600 text-white text-xs font-bold flex items-center justify-center">
                4
              </span>
              <div className="flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-brand-600" />
                <h2 className="text-lg font-bold text-charcoal">
                  Payment Preference
                </h2>
              </div>
            </div>

            {/* Prominent Notice */}
            <div className="p-4 bg-[#FAF7F2] rounded-2xl border border-[#DED7CE] mb-5 text-charcoal space-y-1">
              <div className="flex items-center gap-2 font-bold text-xs text-brand-600">
                <AlertCircle className="w-4 h-4 text-brand-600" />
                <span>Please do not make payment yet.</span>
              </div>
              <p className="text-xs text-charcoal-muted leading-relaxed">
                We will confirm product availability, your final total and delivery arrangements before sending official payment instructions.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label
                className={`flex items-center gap-3 p-4 rounded-2xl border text-xs font-semibold cursor-pointer transition-all ${
                  paymentPreference === 'paynow'
                    ? 'border-brand-600 bg-brand-50 text-charcoal ring-1 ring-brand-600 font-bold'
                    : 'border-[#DED7CE] hover:bg-[#FAF7F2] text-charcoal'
                }`}
              >
                <input
                  type="radio"
                  name="paymentPreference"
                  value="paynow"
                  checked={paymentPreference === 'paynow'}
                  onChange={() => setPaymentPreference('paynow')}
                  className="text-brand-600 focus:ring-brand-600"
                />
                <div>
                  <div className="font-bold text-sm">PayNow (Mobile)</div>
                  <div className="text-[11px] text-charcoal-muted font-normal">
                    PayNow transfer via mobile number
                  </div>
                </div>
              </label>

              <label
                className={`flex items-center gap-3 p-4 rounded-2xl border text-xs font-semibold cursor-pointer transition-all ${
                  paymentPreference === 'bank_transfer'
                    ? 'border-brand-600 bg-brand-50 text-charcoal ring-1 ring-brand-600 font-bold'
                    : 'border-[#DED7CE] hover:bg-[#FAF7F2] text-charcoal'
                }`}
              >
                <input
                  type="radio"
                  name="paymentPreference"
                  value="bank_transfer"
                  checked={paymentPreference === 'bank_transfer'}
                  onChange={() => setPaymentPreference('bank_transfer')}
                  className="text-brand-600 focus:ring-brand-600"
                />
                <div>
                  <div className="font-bold text-sm">Bank Transfer</div>
                  <div className="text-[11px] text-charcoal-muted font-normal">
                    Direct local bank account transfer
                  </div>
                </div>
              </label>
            </div>
          </section>

          {/* STEP 5: Important Acknowledgements */}
          <section className="bg-white rounded-3xl p-6 sm:p-8 border border-[#DED7CE] shadow-card">
            <div className="flex items-center gap-2.5 pb-4 mb-4 border-b border-[#DED7CE]/70">
              <span className="w-7 h-7 rounded-lg bg-brand-600 text-white text-xs font-bold flex items-center justify-center">
                5
              </span>
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-brand-600" />
                <h2 className="text-lg font-bold text-charcoal">
                  Important Acknowledgements
                </h2>
              </div>
            </div>

            <p className="text-xs text-charcoal-muted mb-4">
              Please confirm all 3 statements below to proceed with your order request:
            </p>

            <div className="space-y-3.5">
              <label className="flex items-start gap-3 p-3.5 rounded-2xl bg-[#FAF7F2] border border-[#DED7CE] cursor-pointer hover:border-brand-300 transition-colors">
                <input
                  type="checkbox"
                  required
                  checked={ackStock}
                  onChange={(e) => setAckStock(e.target.checked)}
                  className="mt-0.5 rounded text-brand-600 focus:ring-brand-600 w-4 h-4"
                />
                <span className="text-xs text-charcoal leading-relaxed">
                  I understand that my order is subject to stock availability and will only be confirmed after I receive a confirmation message.
                </span>
              </label>

              <label className="flex items-start gap-3 p-3.5 rounded-2xl bg-[#FAF7F2] border border-[#DED7CE] cursor-pointer hover:border-brand-300 transition-colors">
                <input
                  type="checkbox"
                  required
                  checked={ackAllergy}
                  onChange={(e) => setAckAllergy(e.target.checked)}
                  className="mt-0.5 rounded text-brand-600 focus:ring-brand-600 w-4 h-4"
                />
                <span className="text-xs text-charcoal leading-relaxed">
                  I have checked the product information and will inform the seller of any known allergies or sensitivities my pet may have.
                </span>
              </label>

              <label className="flex items-start gap-3 p-3.5 rounded-2xl bg-[#FAF7F2] border border-[#DED7CE] cursor-pointer hover:border-brand-300 transition-colors">
                <input
                  type="checkbox"
                  required
                  checked={ackWellness}
                  onChange={(e) => setAckWellness(e.target.checked)}
                  className="mt-0.5 rounded text-brand-600 focus:ring-brand-600 w-4 h-4"
                />
                <span className="text-xs text-charcoal leading-relaxed">
                  I understand that pet supplements are intended to support general wellness and are not a substitute for veterinary diagnosis or treatment.
                </span>
              </label>
            </div>
          </section>

          {/* STEP 6: Referral Source */}
          <section className="bg-white rounded-3xl p-6 sm:p-8 border border-[#DED7CE] shadow-card">
            <div className="flex items-center gap-2.5 pb-4 mb-4 border-b border-[#DED7CE]/70">
              <span className="w-7 h-7 rounded-lg bg-brand-600 text-white text-xs font-bold flex items-center justify-center">
                6
              </span>
              <h2 className="text-lg font-bold text-charcoal">
                How did you hear about us?
              </h2>
            </div>

            <div className="space-y-3">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {(['Singapore Pet Festival', 'Instagram', 'Friend / Referral', 'Other'] as ReferralSource[]).map((src) => (
                  <label
                    key={src}
                    className={`flex items-center gap-2 p-3 rounded-xl border text-xs font-semibold cursor-pointer transition-all ${
                      referralSource === src
                        ? 'border-brand-600 bg-brand-50 text-brand-600 ring-1 ring-brand-600 font-bold'
                        : 'border-[#DED7CE] hover:bg-[#FAF7F2] text-charcoal'
                    }`}
                  >
                    <input
                      type="radio"
                      name="referralSource"
                      value={src}
                      checked={referralSource === src}
                      onChange={() => setReferralSource(src)}
                      className="text-brand-600 focus:ring-brand-600"
                    />
                    <span>{src}</span>
                  </label>
                ))}
              </div>

              {referralSource === 'Other' && (
                <div className="pt-2 animate-soft-in">
                  <input
                    type="text"
                    required
                    value={otherReferral}
                    onChange={(e) => setOtherReferral(e.target.value)}
                    placeholder="Please specify (e.g. Vet clinic, Search engine, etc.)"
                    className="w-full text-sm px-4 py-2.5 rounded-xl border border-[#DED7CE] focus:outline-none focus:ring-2 focus:ring-brand-600 focus:border-brand-600 bg-[#FAF7F2]"
                  />
                </div>
              )}
            </div>
          </section>

          {/* Error display */}
          {errorMessage && (
            <div className="p-4 bg-brand-50 border border-brand-200 rounded-2xl flex items-center gap-2 text-xs font-bold text-brand-700">
              <AlertCircle className="w-4 h-4 text-brand-600 flex-shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* FINAL ORDER SUMMARY & SUBMIT */}
          <div className="bg-[#222222] text-[#FAF7F2] rounded-3xl p-6 sm:p-8 shadow-soft-lg space-y-6 border border-[#333333]">
            <div>
              <span className="text-xs font-bold text-[#A8B89A] uppercase tracking-widest block mb-1">
                Order Review
              </span>
              <h3 className="text-xl font-serif font-bold text-white">
                Submit Your Request
              </h3>
            </div>

            {/* Financial Breakdown */}
            <div className="space-y-2.5 border-y border-[#3D3D3D] py-4 text-xs text-[#DED7CE]">
              <div className="flex justify-between items-center">
                <span>Regular Product Total ({totalQuantity} {totalQuantity === 1 ? 'item' : 'items'}):</span>
                <span className="font-semibold text-white">
                  S${pricingSummary.regularSubtotal.toFixed(2)}
                </span>
              </div>

              {pricingSummary.savingsAmount > 0 && (
                <div className="flex justify-between items-center text-[#F6DEC0] font-semibold">
                  <span className="flex items-center gap-1">
                    <Tag className="w-3.5 h-3.5 text-[#F6DEC0]" />
                    <span>Year-End Sale Savings:</span>
                  </span>
                  <span className="font-bold">
                    - S${pricingSummary.savingsAmount.toFixed(2)}
                  </span>
                </div>
              )}

              <div className="flex justify-between items-center pt-1 border-t border-[#3D3D3D]">
                <span className="font-semibold text-white">Product Subtotal:</span>
                <span className="font-bold text-white">
                  S${pricingSummary.productTotal.toFixed(2)}
                </span>
              </div>

              <div className="flex justify-between items-center">
                <span>Delivery Fee ({deliveryMethod === 'express' ? 'Express Delivery' : 'Standard Delivery'}):</span>
                <span className="font-semibold text-white">
                  {pricingSummary.deliveryFee === 0 ? (
                    <span className="text-[#A8B89A] font-bold">FREE</span>
                  ) : (
                    `S$${pricingSummary.deliveryFee.toFixed(2)}`
                  )}
                </span>
              </div>

              <div className="flex justify-between items-center pt-2 border-t border-[#3D3D3D] text-sm">
                <span className="font-bold text-white">Final Total:</span>
                <span className="font-serif font-bold text-xl text-white">
                  S${pricingSummary.estimatedTotal.toFixed(2)}
                </span>
              </div>
            </div>

            {/* Required Customer Policy Consent */}
            <div className="pt-1">
              <label className="flex items-start gap-3 p-3.5 rounded-2xl bg-[#2D2D2D] border border-[#3D3D3D] cursor-pointer hover:border-brand-500 transition-colors">
                <input
                  type="checkbox"
                  required
                  checked={consentTerms}
                  onChange={(e) => setConsentTerms(e.target.checked)}
                  className="mt-0.5 rounded text-brand-600 focus:ring-brand-600 w-4 h-4 bg-[#1A1A1A] border-[#4D4D4D]"
                />
                <span className="text-xs text-[#DED7CE] leading-relaxed select-none">
                  I have read and agree to the{' '}
                  <Link
                    to="/terms"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-white font-bold underline underline-offset-2 hover:text-brand-400"
                    onClick={(e) => e.stopPropagation()}
                  >
                    Terms & Conditions
                  </Link>{' '}
                  and acknowledge the{' '}
                  <Link
                    to="/privacy"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-white font-bold underline underline-offset-2 hover:text-brand-400"
                    onClick={(e) => e.stopPropagation()}
                  >
                    Privacy Policy
                  </Link>
                  .
                </span>
              </label>
            </div>

            {/* Primary CTA Button */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-4 px-6 rounded-2xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-sm tracking-wide uppercase transition-all shadow-md active:scale-[0.99] flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {isSubmitting ? (
                <span>Submitting Request...</span>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  <span>Submit Order Request</span>
                </>
              )}
            </button>

            <div className="text-[11px] text-center text-[#958E87] leading-relaxed space-y-1">
              <p>
                * Payment is not collected at this step. We will confirm product availability, your final total and delivery arrangements before sending payment instructions.
              </p>
              <p className="text-[#DED7CE] font-medium">
                Accepted Payment: PayNow (Mobile) · Bank Transfer
              </p>
            </div>
          </div>
        </form>
      </div>
    </main>
  );
};

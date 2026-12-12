import React from 'react';
import { Link } from 'react-router-dom';
import { Gift, Plus, Minus, Sparkles, ArrowRight, CheckCircle2 } from 'lucide-react';
import { YEAR_END_BUNDLES, isYearEndSaleActive } from '../../config/promotions';
import { useOrder } from '../../context/OrderContext';
import { PetBadge } from '../common/Badge';
import { calculateDiscountPercent, centsToDollars } from '../../lib/pricing';

interface YearEndBundlesSectionProps {
  compact?: boolean;
}

export const YearEndBundlesSection: React.FC<YearEndBundlesSectionProps> = ({ compact = false }) => {
  const {
    addBundleToOrder,
    updateQuantity,
    getItemQuantity,
    getBundleStatus,
    isMaxStockReached,
    getStockLimitMessage,
  } = useOrder();

  if (!isYearEndSaleActive()) {
    return null;
  }

  // Only render bundles that are visible under live inventory activation rules
  // (e.g., Cat Wellness Duo primary; Cat Daily Wellness activates automatically when Hairball Care sells out)
  const visibleBundles = YEAR_END_BUNDLES.map((bundle) => ({
    bundle,
    status: getBundleStatus(bundle.id),
  })).filter(({ status }) => status.isVisible);

  if (visibleBundles.length === 0) {
    return null;
  }

  return (
    <section
      id="year-end-bundles"
      className={
        compact
          ? 'py-14 sm:py-18 bg-[#E9E0D4]/45 border-y border-[#DED7CE] scroll-mt-24'
          : 'mb-14 scroll-mt-28'
      }
    >
      <div className={compact ? 'max-w-7xl mx-auto px-4 sm:px-6 lg:px-8' : ''}>
        {/* Header */}
        <div
          className={
            compact
              ? 'flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8'
              : 'bg-gradient-to-r from-[#FAF7F2] via-[#E9E0D4]/55 to-[#FAF7F2] rounded-3xl p-6 sm:p-8 border border-[#DED7CE] mb-8'
          }
        >
          <div className={compact ? 'space-y-1.5' : 'text-center max-w-2xl mx-auto space-y-2'}>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#BE3A34] text-white text-[11px] font-bold uppercase tracking-wider shadow-xs">
              <Gift className="w-3.5 h-3.5 text-[#F6DEC0]" />
              <span>Year-End Special Bundles</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-serif font-bold text-[#222222] tracking-tight">
              {compact ? 'Curated Holiday Duos' : 'Exclusive Year-End Bundles'}
            </h2>
            <p className="text-xs sm:text-sm text-charcoal-muted leading-relaxed">
              Paired favourites at special Year-End bundle pricing — using live shared inventory while stocks last.
            </p>
          </div>

          {compact && (
            <Link
              to="/products#year-end-bundles"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#BE3A34] hover:text-[#9E2328] underline underline-offset-4 self-start sm:self-auto"
            >
              <span>View All Year-End Deals</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          )}
        </div>

        {/* Bundle Cards Grid */}
        <div
          className={`grid grid-cols-1 ${
            visibleBundles.length === 1
              ? 'max-w-xl mx-auto'
              : visibleBundles.length === 2
                ? 'md:grid-cols-2'
                : 'md:grid-cols-2 lg:grid-cols-3'
          } gap-6`}
        >
          {visibleBundles.map(({ bundle, status }) => {
            const currentQty = getItemQuantity(bundle.id);
            const isMaxReached = isMaxStockReached(bundle.id);
            const limitMessage = getStockLimitMessage(bundle.id);
            const regularPrice = centsToDollars(bundle.combinedRegularCents);
            const indivSalePrice = centsToDollars(bundle.combinedIndividualSaleCents);
            const bundlePrice = centsToDollars(bundle.bundlePriceCents);
            const savingsVsRegular = centsToDollars(bundle.savingsVsRegularCents);
            const discountPct = calculateDiscountPercent(
              bundle.combinedRegularCents,
              bundle.bundlePriceCents
            );

            return (
              <div
                key={bundle.id}
                className={`relative flex flex-col bg-white rounded-3xl overflow-hidden border transition-all duration-300 shadow-card ${
                  status.isPurchasable
                    ? 'border-[#DED7CE] hover:border-[#BE3A34]/60 hover:shadow-soft-lg'
                    : 'border-[#DED7CE]/80 opacity-85'
                }`}
              >
                {/* Top festive ribbon accent */}
                <div className="h-1 w-full bg-gradient-to-r from-[#BE3A34] via-[#D8B480] to-[#BE3A34]" />

                {/* Official Dual Product Image Showcase */}
                <div className="relative bg-[#FAF7F2]/60 p-6 border-b border-[#DED7CE]/70">
                  <div className="flex items-center justify-between mb-3">
                    <PetBadge type={bundle.petType} size="sm" />
                    <div className="flex items-center gap-1.5">
                      {!status.isPurchasable ? (
                        <span className="bg-charcoal/85 text-white text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                          Sold Out
                        </span>
                      ) : (
                        <span className="bg-[#BE3A34] text-white text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider shadow-xs">
                          {discountPct}% OFF
                        </span>
                      )}
                      {currentQty > 0 && status.isPurchasable && (
                        <span className="bg-[#222222] text-white text-[10px] font-bold px-2.5 py-0.5 rounded-full">
                          {currentQty} in Order
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Two official product images side-by-side */}
                  <div className="grid grid-cols-2 gap-3 items-center justify-items-center py-2">
                    {bundle.components.map((comp, idx) => (
                      <div
                        key={comp.productId}
                        className="relative w-full aspect-square max-w-[140px] bg-white rounded-2xl border border-[#DED7CE]/80 p-3 flex items-center justify-center shadow-xs"
                      >
                        <img
                          src={comp.imageUrl}
                          alt={comp.fullName}
                          className="w-full h-full object-contain"
                          loading="lazy"
                        />
                        {idx === 0 && (
                          <span
                            aria-hidden="true"
                            className="absolute -right-3.5 top-1/2 -translate-y-1/2 z-10 w-6 h-6 rounded-full bg-[#BE3A34] text-white text-xs font-extrabold flex items-center justify-center shadow-sm border-2 border-white"
                          >
                            +
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Bundle Details */}
                <div className="flex flex-col flex-1 p-5 sm:p-6 space-y-4">
                  <div>
                    <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#BE3A34] uppercase tracking-wider mb-1">
                      <Sparkles className="w-3 h-3" />
                      <span>Year-End Special Bundle</span>
                    </div>
                    <h3 className="text-lg sm:text-xl font-serif font-bold text-[#222222]">
                      {bundle.name}
                    </h3>
                    <p className="text-xs text-charcoal-muted mt-1">{bundle.tagline}</p>
                  </div>

                  {/* Included Component Products */}
                  <div className="bg-[#FAF7F2] rounded-2xl p-3.5 border border-[#DED7CE]/80 space-y-1.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-charcoal-muted block">
                      Includes:
                    </span>
                    {bundle.components.map((comp) => (
                      <div
                        key={comp.productId}
                        className="flex items-center gap-2 text-xs font-semibold text-[#222222]"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#BE3A34] flex-shrink-0" />
                        <span>
                          {comp.productName} × {comp.quantity}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* Pricing & Savings */}
                  <div className="pt-2 border-t border-[#DED7CE]/60 space-y-1.5 mt-auto">
                    <div className="flex items-baseline gap-2.5 flex-wrap">
                      <span className="text-2xl font-serif font-bold text-[#BE3A34]">
                        S${bundlePrice.toFixed(2)}
                      </span>
                      <span className="text-sm text-charcoal-muted line-through">
                        S${regularPrice.toFixed(2)}
                      </span>
                      <span className="text-[11px] font-bold text-[#BE3A34] bg-[#BE3A34]/10 px-2 py-0.5 rounded-full">
                        Save S${savingsVsRegular.toFixed(2)}
                      </span>
                    </div>

                    <p className="text-[11px] text-charcoal-muted">
                      Save <strong className="text-[#222222]">S${savingsVsRegular.toFixed(2)}</strong> compared with regular prices (vs S${indivSalePrice.toFixed(2)} individual sale).
                    </p>

                    {/* Dynamic Availability Badges */}
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <span className="text-[11px] font-semibold text-charcoal-muted bg-[#FAF7F2] px-2.5 py-0.5 rounded-full border border-[#DED7CE]">
                        Limited quantities
                      </span>
                      {status.isPurchasable && (
                        <span className="text-[11px] font-bold text-amber-800 bg-amber-50 px-2.5 py-0.5 rounded-full border border-amber-200">
                          {status.availableQuantity}{' '}
                          {status.availableQuantity === 1 ? 'set' : 'sets'} available
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Add / Quantity Controls */}
                  <div className="pt-1">
                    {!status.isPurchasable ? (
                      <button
                        type="button"
                        disabled
                        className="w-full py-3 px-4 text-xs font-bold rounded-xl bg-gray-100 text-gray-400 border border-gray-200 cursor-not-allowed text-center"
                      >
                        Sold Out
                      </button>
                    ) : currentQty === 0 ? (
                      <button
                        type="button"
                        disabled={isMaxReached}
                        onClick={() => addBundleToOrder(bundle.id, 1)}
                        className={`w-full inline-flex items-center justify-center gap-1.5 py-3 px-4 text-xs font-bold rounded-xl transition-all shadow-sm ${
                          isMaxReached
                            ? 'bg-gray-100 text-gray-400 border border-gray-200 cursor-not-allowed'
                            : 'bg-[#BE3A34] hover:bg-[#9E2328] text-white hover:shadow active:scale-[0.99]'
                        }`}
                      >
                        <Plus className="w-4 h-4" />
                        <span>
                          {isMaxReached
                            ? 'Stock Limit Reached in Cart'
                            : `Add Bundle · S$${bundlePrice.toFixed(2)}`}
                        </span>
                      </button>
                    ) : (
                      <div className="flex items-center justify-between w-full bg-brand-50 border border-brand-200 rounded-xl p-1 shadow-sm">
                        <button
                          type="button"
                          onClick={() => updateQuantity(bundle.id, currentQty - 1)}
                          className="w-9 h-9 flex items-center justify-center bg-white hover:bg-brand-100 text-brand-700 rounded-lg transition-colors border border-brand-200/80 shadow-xs"
                          aria-label="Decrease bundle quantity"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>

                        <span className="text-xs font-bold text-charcoal min-w-[2rem] text-center">
                          {currentQty} {currentQty === 1 ? 'set' : 'sets'} in Order
                        </span>

                        <button
                          type="button"
                          disabled={isMaxReached}
                          onClick={() => updateQuantity(bundle.id, currentQty + 1)}
                          className={`w-9 h-9 flex items-center justify-center rounded-lg transition-colors shadow-xs ${
                            isMaxReached
                              ? 'bg-gray-200 text-gray-400 cursor-not-allowed opacity-60'
                              : 'bg-[#BE3A34] hover:bg-[#9E2328] text-white'
                          }`}
                          aria-label="Increase bundle quantity"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}

                    {limitMessage && (currentQty > 0 || isMaxReached) && status.isPurchasable && (
                      <div className="mt-2 text-center">
                        <span className="text-[11px] font-semibold text-amber-800 bg-amber-50 px-2.5 py-0.5 rounded-full border border-amber-200/80 inline-block">
                          {limitMessage}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

import React from 'react';
import { Truck, Sparkles } from 'lucide-react';
import { useOrder } from '../../context/OrderContext';
import { Link } from 'react-router-dom';
import { DELIVERY_CONFIG } from '../../lib/delivery';

export const DeliveryProgressBar: React.FC = () => {
  const { pricingSummary } = useOrder();

  const { productTotal, isFreeDeliveryUnlocked, freeDeliveryThresholdDelta, upsellMessages } = pricingSummary;
  const progressPercent = Math.min(
    100,
    Math.round((productTotal / DELIVERY_CONFIG.freeThreshold) * 100)
  );

  return (
    <div className="bg-white rounded-2xl p-4 sm:p-5 border border-[#DED7CE] shadow-sm space-y-3.5 animate-soft-in">
      {/* Progress Bar & Header */}
      <div>
        <div className="flex items-center justify-between gap-2 mb-2">
          <div className="flex items-center gap-2 text-xs font-bold text-charcoal">
            <Truck className="w-4 h-4 text-brand-600" />
            <span>
              {isFreeDeliveryUnlocked ? (
                <span className="text-brand-600 font-bold">
                  You've unlocked FREE Standard Delivery! (S$100+)
                </span>
              ) : (
                <span>
                  Add <strong className="text-charcoal font-bold">S${freeDeliveryThresholdDelta.toFixed(2)}</strong> more to enjoy FREE Standard Delivery on orders S$100+.
                </span>
              )}
            </span>
          </div>

          <span className="text-[11px] font-bold text-charcoal bg-[#FAF7F2] px-2 py-0.5 rounded-full border border-[#DED7CE]">
            {progressPercent}%
          </span>
        </div>

        {/* Progress track */}
        <div className="w-full h-2 rounded-full bg-[#FAF7F2] border border-[#DED7CE]/60 overflow-hidden">
          <div
            className={`h-full transition-all duration-500 rounded-full ${
              isFreeDeliveryUnlocked ? 'bg-brand-600' : 'bg-sage-400'
            }`}
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {/* Volume Offer Upsell Alerts */}
      {upsellMessages.length > 0 && (
        <div className="pt-2 border-t border-[#DED7CE]/60 space-y-2">
          {upsellMessages.map((msg, idx) => (
            <div
              key={idx}
              className="p-3 bg-[#FAF7F2] rounded-xl border border-[#DED7CE] text-xs text-charcoal flex items-start justify-between gap-2"
            >
              <div className="flex items-start gap-2">
                <Sparkles className="w-4 h-4 text-brand-600 flex-shrink-0 mt-0.5" />
                <span className="font-medium">{msg}</span>
              </div>
              <Link
                to="/products"
                className="inline-flex items-center gap-1 text-[11px] font-bold text-brand-600 hover:text-brand-700 underline underline-offset-2 flex-shrink-0"
              >
                <span>Browse</span>
              </Link>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

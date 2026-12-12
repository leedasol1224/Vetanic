import React from 'react';
import { Link } from 'react-router-dom';
import { Sparkles, ArrowRight, Truck } from 'lucide-react';
import { YEAR_END_2026_CAMPAIGN, isYearEndSaleActive } from '../../config/promotions';
import { DELIVERY_CONFIG } from '../../lib/delivery';

export const AnnouncementBar: React.FC = () => {
  const saleActive = isYearEndSaleActive();

  if (saleActive) {
    return (
      <div className="bg-[#BE3A34] text-[#FAF7F2] text-xs font-medium py-2.5 px-3 sm:px-4 text-center border-b border-[#9E2328] relative z-50">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2.5 leading-snug">
          <div className="flex items-center justify-center gap-1.5 flex-wrap">
            <Sparkles className="w-3.5 h-3.5 text-[#F6DEC0] flex-shrink-0" />
            <span className="font-bold tracking-wide text-white">
              Year-End Sale · Up to {YEAR_END_2026_CAMPAIGN.maxDiscountPercent}% OFF · {YEAR_END_2026_CAMPAIGN.shortDateRangeLabel}
            </span>
          </div>
          <span className="text-[#F6DEC0]/60 hidden sm:inline">•</span>
          <div className="flex items-center justify-center gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1 text-[#FAF7F2]/95 font-semibold">
              <Truck className="w-3.5 h-3.5 text-[#F6DEC0] flex-shrink-0" />
              <span>{DELIVERY_CONFIG.customerWording}</span>
            </span>
            <Link
              to="/products"
              className="inline-flex items-center gap-1 font-bold text-[#F6DEC0] hover:text-white underline underline-offset-2 transition-colors"
            >
              <span>Shop Sale</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#E9E0D4] text-charcoal text-xs font-medium py-2.5 px-4 text-center border-b border-[#DED7CE] relative z-50">
      <div className="max-w-7xl mx-auto flex items-center justify-center gap-2 flex-wrap">
        <span className="flex items-center gap-1.5 font-bold text-brand-600">
          <Truck className="w-3.5 h-3.5 text-brand-600" />
          <span>{DELIVERY_CONFIG.customerWording}</span>
        </span>
        <span className="text-[#6F6A65] hidden sm:inline">•</span>
        <span className="text-charcoal font-normal">
          Thoughtfully formulated Korean companion care
        </span>
        <Link
          to="/products"
          className="inline-flex items-center gap-1 font-bold text-brand-600 hover:text-brand-700 underline underline-offset-2 ml-1 transition-colors"
        >
          <span>Explore Products</span>
          <ArrowRight className="w-3 h-3" />
        </Link>
      </div>
    </div>
  );
};

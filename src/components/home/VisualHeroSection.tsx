import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Gift, Truck, CalendarClock, Sparkles } from 'lucide-react';
import { brandAssets } from '../../data/brandAssets';
import {
  YEAR_END_2026_CAMPAIGN,
  isYearEndSaleActive,
  isHolidayBreakNoticeVisible,
} from '../../config/promotions';

export const VisualHeroSection: React.FC = () => {
  const saleActive = isYearEndSaleActive();
  const showHolidayNotice = isHolidayBreakNoticeVisible();

  if (saleActive) {
    return (
      <section className="relative w-full overflow-hidden bg-[#222222]">
        {/* Subtle festive ribbon accent */}
        <div className="h-1 w-full bg-gradient-to-r from-[#9E2328] via-[#D8B480] to-[#9E2328]" />

        <div className="relative min-h-[560px] sm:min-h-[620px] lg:min-h-[680px] flex flex-col justify-between">
          {/* Background Official Product + Pet Lifestyle Image */}
          <div className="absolute inset-0 w-full h-full">
            <img
              src={brandAssets.homepage.heroProductPetImage}
              alt="VETANIC Year-End Sale — Korean Pet Wellness"
              className="w-full h-full object-cover object-[center_22%] sm:object-[center_28%] md:object-[68%_30%] lg:object-[74%_35%]"
            />
            {/* Clean editorial gradient scrim for crisp text legibility on desktop and mobile */}
            <div className="absolute inset-0 bg-gradient-to-t from-[#1A1817]/90 via-[#1A1817]/75 to-[#1A1817]/45 sm:bg-gradient-to-r sm:from-[#1A1817]/90 sm:via-[#1A1817]/70 sm:to-[#1A1817]/15" />
          </div>

          {/* Main Hero Content */}
          <div className="relative flex-1 flex items-end sm:items-center">
            <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-20 pb-10 sm:py-20">
              <div className="max-w-xl">
                {/* 1. Top Campaign Labels */}
                <div className="flex flex-wrap items-center gap-2 mb-5">
                  <span className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.14em] font-extrabold text-white bg-[#BE3A34] px-3.5 py-1.5 rounded-full shadow-sm">
                    <Sparkles className="w-3 h-3 text-[#F6DEC0]" />
                    <span>VETANIC YEAR-END SALE</span>
                  </span>
                  <span className="inline-flex items-center text-[11px] uppercase tracking-[0.1em] font-bold text-[#222222] bg-[#FAF7F2]/95 px-3 py-1.5 rounded-full">
                    {YEAR_END_2026_CAMPAIGN.dateRangeLabel}
                  </span>
                </div>

                {/* 2. Primary Visual Focus: Oversized Discount Headline */}
                <h1 className="text-5xl sm:text-6xl lg:text-7xl xl:text-[5rem] font-heading font-black text-white tracking-tight leading-[0.98] drop-shadow-sm">
                  UP TO {YEAR_END_2026_CAMPAIGN.maxDiscountPercent}% OFF
                </h1>

                {/* 3. Concise Supporting Line */}
                <p className="mt-3.5 sm:mt-4 text-base sm:text-lg lg:text-xl font-medium text-[#F6DEC0] tracking-wide">
                  Exclusive bundles · Buy more, save more
                </p>

                {/* 4. Visually Lighter Essential Benefit Lines */}
                <ul className="mt-5 sm:mt-6 space-y-1.5 text-xs sm:text-sm text-[#FAF7F2]/85 font-normal">
                  <li className="flex items-center gap-2">
                    <Truck className="w-3.5 h-3.5 text-[#E9E0D4]/90 flex-shrink-0" />
                    <span>Free standard delivery on orders S$100+</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#D8B480] ml-1 mr-1 flex-shrink-0" />
                    <span>Limited quantities · While stocks last</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#D8B480] ml-1 mr-1 flex-shrink-0" />
                    <span>Last orders before our holiday break</span>
                  </li>
                </ul>

                {/* 5. Two CTA Buttons (Primary Red Stands Out Strongly) */}
                <div className="mt-7 sm:mt-8 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                  <Link
                    to="/products"
                    className="inline-flex items-center justify-center gap-2.5 bg-[#BE3A34] hover:bg-[#9E2328] text-white font-bold text-sm sm:text-[15px] px-8 py-4 rounded-full shadow-xl hover:shadow-2xl ring-1 ring-white/15 transition-all duration-300 active:scale-[0.98]"
                  >
                    <span>Shop Year-End Sale</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                  <Link
                    to="/products#year-end-bundles"
                    className="inline-flex items-center justify-center gap-2 bg-[#1A1817]/50 hover:bg-[#1A1817]/70 backdrop-blur-sm text-white font-semibold text-sm px-7 py-4 rounded-full border border-white/60 transition-all duration-300 active:scale-[0.98]"
                  >
                    <Gift className="w-4 h-4 text-[#F6DEC0]" />
                    <span>Explore Special Bundles</span>
                  </Link>
                </div>
              </div>
            </div>
          </div>

          {/* 6. Clean Short Bottom Notice Bar */}
          {showHolidayNotice && (
            <div className="relative border-t border-white/15 bg-[#1A1817]/75 backdrop-blur-md">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-center sm:justify-start gap-2 text-xs text-[#FAF7F2]/90">
                <CalendarClock className="w-3.5 h-3.5 text-[#F6DEC0] flex-shrink-0" />
                <span>Place your order by 23 December before our holiday break.</span>
              </div>
            </div>
          )}
        </div>
      </section>
    );
  }

  // Evergreen Hero (automatically restored from 24 Dec 2026 00:00 SGT)
  return (
    <section className="relative w-full overflow-hidden bg-[#FAF7F2]">
      <div className="relative min-h-[560px] sm:min-h-[640px] lg:min-h-[720px] flex items-center justify-center">
        <div className="absolute inset-0 w-full h-full">
          <img
            src={brandAssets.homepage.heroProductPetImage}
            alt="VETANIC Probiotics for Dogs & Cats"
            className="w-full h-full object-cover object-[center_25%] sm:object-[center_30%] md:object-[65%_30%] lg:object-[70%_35%]"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-charcoal/80 via-charcoal/35 to-transparent sm:bg-gradient-to-r sm:from-charcoal/75 sm:via-charcoal/35 sm:to-transparent" />
        </div>

        <div className="relative max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-20 sm:py-32 flex flex-col justify-end sm:justify-center items-start text-white">
          <div className="max-w-xl space-y-4 sm:space-y-6">
            <span className="inline-block text-[11px] uppercase tracking-wider font-extrabold text-[#BE3A34] bg-[#FAF7F2]/95 backdrop-blur-md px-3.5 py-1 rounded-full border border-[#DED7CE] shadow-xs">
              Korean Pet Wellness
            </span>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-heading font-extrabold text-white tracking-tight leading-[1.1]">
              Everyday care, made with love.
            </h1>

            <p className="text-lg sm:text-xl text-[#FAF7F2] font-normal leading-snug">
              Korean pet wellness, now in Singapore.
            </p>

            <div className="pt-2">
              <Link
                to="/products"
                className="inline-flex items-center justify-center gap-2.5 bg-brand-600 hover:bg-brand-700 text-white font-bold text-sm px-8 py-4 rounded-full shadow-lg hover:shadow-xl transition-all duration-300 active:scale-[0.98]"
              >
                <span>Shop VETANIC</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

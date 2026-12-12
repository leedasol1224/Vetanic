import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Gift, Sparkles, Truck, CalendarClock } from 'lucide-react';
import { brandAssets } from '../../data/brandAssets';
import {
  YEAR_END_2026_CAMPAIGN,
  HOLIDAY_BREAK_NOTICE,
  isYearEndSaleActive,
  isHolidayBreakNoticeVisible,
} from '../../config/promotions';
import { DELIVERY_CONFIG } from '../../lib/delivery';

export const VisualHeroSection: React.FC = () => {
  const saleActive = isYearEndSaleActive();
  const showHolidayNotice = isHolidayBreakNoticeVisible();

  if (saleActive) {
    return (
      <section className="relative w-full overflow-hidden bg-[#FAF7F2]">
        {/* Subtle festive top ribbon accent */}
        <div className="h-1 w-full bg-gradient-to-r from-[#9E2328] via-[#D8B480] to-[#9E2328]" />

        <div className="relative min-h-[600px] sm:min-h-[660px] lg:min-h-[720px] flex items-center justify-center">
          {/* Background Official Product + Pet Lifestyle Image */}
          <div className="absolute inset-0 w-full h-full">
            <img
              src={brandAssets.homepage.heroProductPetImage}
              alt="VETANIC Year-End Sale — Korean Pet Wellness"
              className="w-full h-full object-cover object-[center_25%] sm:object-[center_30%] md:object-[68%_30%] lg:object-[72%_35%]"
            />
            {/* Warm editorial gradient overlay for crisp typography & festive warmth */}
            <div className="absolute inset-0 bg-gradient-to-t from-[#222222]/90 via-[#222222]/55 to-[#222222]/25 sm:bg-gradient-to-r sm:from-[#222222]/90 sm:via-[#222222]/60 sm:to-transparent" />
          </div>

          {/* Subtle minimal festive sparkle ornament (top-right decorative accent) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-8 right-8 hidden md:flex items-center gap-2 px-4 py-2 rounded-full bg-[#FAF7F2]/15 backdrop-blur-md border border-[#E9E0D4]/30 text-[#FAF7F2] text-[11px] font-semibold tracking-wider uppercase"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#F2D5A7]" />
            <span>Holiday Edition · Singapore</span>
          </div>

          {/* Content Container */}
          <div className="relative max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24 flex flex-col justify-end sm:justify-center items-start text-white">
            <div className="max-w-xl space-y-4 sm:space-y-5">
              {/* Festive Ribbon Tag & Dates */}
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.14em] font-extrabold text-white bg-[#BE3A34] px-3.5 py-1.5 rounded-full shadow-sm border border-[#D8B480]/40">
                  <Sparkles className="w-3 h-3 text-[#F6DEC0]" />
                  <span>VETANIC YEAR-END SALE</span>
                </span>
                <span className="inline-flex items-center text-[11px] uppercase tracking-wider font-bold text-[#222222] bg-[#FAF7F2]/95 px-3 py-1.5 rounded-full border border-[#E9E0D4]">
                  {YEAR_END_2026_CAMPAIGN.dateRangeLabel}
                </span>
              </div>

              {/* Headline */}
              <div className="space-y-2">
                <div className="text-3xl sm:text-5xl lg:text-[3.5rem] font-heading font-extrabold text-white tracking-tight leading-[1.06]">
                  UP TO {YEAR_END_2026_CAMPAIGN.maxDiscountPercent}% OFF
                </div>
                <p className="text-xl sm:text-2xl font-serif text-[#FAF7F2] font-medium leading-snug">
                  A little extra love for your furry ones.
                </p>
              </div>

              {/* Campaign Highlights */}
              <div className="space-y-2 pt-1 text-xs sm:text-sm text-[#FAF7F2]/95">
                <p className="font-semibold text-[#F6DEC0] tracking-wide">
                  Exclusive bundles · Buy more, save more
                </p>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#E9E0D4]">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-white">
                    <Truck className="w-3.5 h-3.5 text-[#F6DEC0]" />
                    <span>{DELIVERY_CONFIG.customerWording}</span>
                  </span>
                  <span className="hidden sm:inline text-[#E9E0D4]/50">•</span>
                  <span>Limited quantities · While stocks last</span>
                </div>
                <p className="inline-flex items-center gap-1.5 text-xs text-[#E9E0D4]/90">
                  <CalendarClock className="w-3.5 h-3.5 text-[#F6DEC0]" />
                  <span>{HOLIDAY_BREAK_NOTICE.shortTag}</span>
                </p>
              </div>

              {/* Primary & Secondary CTAs */}
              <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                <Link
                  to="/products"
                  className="inline-flex items-center justify-center gap-2.5 bg-[#BE3A34] hover:bg-[#9E2328] text-white font-bold text-sm px-8 py-4 rounded-full shadow-lg hover:shadow-xl transition-all duration-300 active:scale-[0.98]"
                >
                  <span>Shop Year-End Sale</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/products#year-end-bundles"
                  className="inline-flex items-center justify-center gap-2 bg-[#FAF7F2]/95 hover:bg-white text-[#222222] font-bold text-sm px-7 py-4 rounded-full border border-[#E9E0D4] shadow-md transition-all duration-300 active:scale-[0.98]"
                >
                  <Gift className="w-4 h-4 text-[#BE3A34]" />
                  <span>Explore Special Bundles</span>
                </Link>
              </div>

              {/* Holiday Break Customer Notice */}
              {showHolidayNotice && (
                <div className="pt-1">
                  <p className="text-[11px] sm:text-xs text-[#E9E0D4]/90 bg-[#222222]/55 backdrop-blur-xs border border-[#E9E0D4]/20 rounded-2xl px-4 py-2.5 leading-relaxed max-w-lg">
                    {HOLIDAY_BREAK_NOTICE.message}
                  </p>
                </div>
              )}
            </div>
          </div>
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

import React, { useState, useEffect, useMemo } from 'react';
import { useSearchParams, useLocation } from 'react-router-dom';
import { PRODUCTS } from '../data/products';
import { ProductCard } from '../components/products/ProductCard';
import { ProductFilters } from '../components/products/ProductFilters';
import { YearEndBundlesSection } from '../components/products/YearEndBundlesSection';
import { PetType, ProductCategory } from '../types/product';
import { Sparkles, RotateCcw, CalendarClock } from 'lucide-react';
import { sortProductsByStockAvailability } from '../lib/inventory';
import { useOrder } from '../context/OrderContext';
import {
  YEAR_END_2026_CAMPAIGN,
  HOLIDAY_BREAK_NOTICE,
  isYearEndSaleActive,
  isHolidayBreakNoticeVisible,
} from '../config/promotions';

export const ProductsPage: React.FC = () => {
  const { inventoryVersion } = useOrder();
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  const [selectedPet, setSelectedPet] = useState<'all' | PetType>('all');
  const [selectedCategory, setSelectedCategory] = useState<'all' | ProductCategory>('all');

  const saleActive = isYearEndSaleActive();
  const showHolidayNotice = isHolidayBreakNoticeVisible();

  // Support smooth anchor jump to #year-end-bundles
  useEffect(() => {
    if (location.hash === '#year-end-bundles') {
      const el = document.getElementById('year-end-bundles');
      if (el) {
        setTimeout(() => {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 80);
      }
    }
  }, [location.hash]);

  // Read URL query parameters on mount or change
  useEffect(() => {
    const categoryParam = searchParams.get('category') as ProductCategory | null;
    const petParam = searchParams.get('pet') as PetType | null;

    if (categoryParam) {
      setSelectedCategory(categoryParam);
    } else {
      setSelectedCategory('all');
    }

    if (petParam) {
      setSelectedPet(petParam);
    } else {
      setSelectedPet('all');
    }
  }, [searchParams]);

  const handlePetChange = (pet: 'all' | PetType) => {
    setSelectedPet(pet);
    const newParams = new URLSearchParams(searchParams);
    if (pet === 'all') {
      newParams.delete('pet');
    } else {
      newParams.set('pet', pet);
    }
    setSearchParams(newParams);
  };

  const handleCategoryChange = (cat: 'all' | ProductCategory) => {
    setSelectedCategory(cat);
    const newParams = new URLSearchParams(searchParams);
    if (cat === 'all') {
      newParams.delete('category');
    } else {
      newParams.set('category', cat);
    }
    setSearchParams(newParams);
  };

  const handleResetFilters = () => {
    setSelectedPet('all');
    setSelectedCategory('all');
    setSearchParams({});
  };

  // Filter & sort products (in-stock first, sold-out at the bottom)
  const displayedProducts = useMemo(() => {
    const filtered = PRODUCTS.filter((product) => {
      if (selectedPet !== 'all') {
        if (selectedPet === 'dog' && product.petType === 'cat') return false;
        if (selectedPet === 'cat' && product.petType === 'dog') return false;
      }

      if (selectedCategory !== 'all') {
        if (product.category !== selectedCategory) return false;
      }

      return true;
    });

    return sortProductsByStockAvailability(filtered);
  }, [selectedPet, selectedCategory, inventoryVersion]);

  return (
    <main className="flex-1 bg-[#FAF7F2] py-12 md:py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Page Header */}
        <div className="text-center max-w-2xl mx-auto mb-10">
          {saleActive ? (
            <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#BE3A34] text-white text-xs font-bold uppercase tracking-wider mb-3 shadow-xs">
              <Sparkles className="w-3.5 h-3.5 text-[#F6DEC0]" />
              <span>
                {YEAR_END_2026_CAMPAIGN.name} · {YEAR_END_2026_CAMPAIGN.shortDateRangeLabel}
              </span>
            </div>
          ) : (
            <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-brand-50 text-brand-600 text-xs font-bold uppercase tracking-wider mb-3 border border-brand-200">
              <Sparkles className="w-3.5 h-3.5 text-brand-600" />
              <span>Singapore Official Range</span>
            </div>
          )}

          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-serif font-bold text-charcoal tracking-tight mb-3">
            {saleActive ? 'Year-End Sale Catalogue' : 'Our Products'}
          </h1>

          <p className="text-base text-charcoal-muted">
            {saleActive
              ? 'Up to 40% off individual essentials, Buy More Save More tiers, and limited Year-End bundles.'
              : 'Find everyday wellness support for your companion.'}
          </p>

          {showHolidayNotice && (
            <div className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-white border border-[#DED7CE] text-xs text-charcoal-muted shadow-xs">
              <CalendarClock className="w-4 h-4 text-[#BE3A34] flex-shrink-0" />
              <span>{HOLIDAY_BREAK_NOTICE.message}</span>
            </div>
          )}
        </div>

        {/* Dedicated Year-End Special Bundles Section (auto-hides after 23 Dec) */}
        <YearEndBundlesSection />

        {/* Filter Controls */}
        <div className="mb-10 max-w-4xl mx-auto">
          <ProductFilters
            selectedPet={selectedPet}
            selectedCategory={selectedCategory}
            onPetChange={handlePetChange}
            onCategoryChange={handleCategoryChange}
          />
        </div>

        {/* Active Filter Pill Counter */}
        <div className="flex items-center justify-between mb-6 text-xs text-charcoal-muted font-medium">
          <div>
            Showing <strong className="text-charcoal font-bold">{displayedProducts.length}</strong> of {PRODUCTS.length} products
            {(selectedPet !== 'all' || selectedCategory !== 'all') && (
              <span className="ml-2 text-brand-600 font-semibold">(Filtered)</span>
            )}
          </div>

          {(selectedPet !== 'all' || selectedCategory !== 'all') && (
            <button
              onClick={handleResetFilters}
              className="inline-flex items-center gap-1 text-xs font-bold text-brand-600 hover:text-brand-700 underline underline-offset-2"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset Filters</span>
            </button>
          )}
        </div>

        {/* Products Grid */}
        {displayedProducts.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {displayedProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-3xl p-12 text-center border border-[#DED7CE] max-w-md mx-auto my-8">
            <div className="w-12 h-12 rounded-full bg-[#FAF7F2] border border-[#DED7CE] mx-auto flex items-center justify-center text-brand-600 mb-4">
              🐾
            </div>
            <h3 className="text-lg font-bold text-charcoal mb-2">No matching products found</h3>
            <p className="text-xs text-charcoal-muted mb-6">
              Try adjusting your pet or category filter to discover other wellness essentials.
            </p>
            <button
              onClick={handleResetFilters}
              className="inline-flex items-center gap-2 bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold px-5 py-2.5 rounded-full transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Show All Products</span>
            </button>
          </div>
        )}
      </div>
    </main>
  );
};

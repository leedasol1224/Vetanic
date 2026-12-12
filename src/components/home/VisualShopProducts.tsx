import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Minus, ArrowRight, Tag } from 'lucide-react';
import { PRODUCTS } from '../../data/products';
import { PetBadge } from '../common/Badge';
import { useOrder } from '../../context/OrderContext';
import { getProductPricing } from '../../lib/pricing';
import { sortProductsByStockAvailability } from '../../lib/inventory';
import { isYearEndSaleActive } from '../../config/promotions';

export const VisualShopProducts: React.FC = () => {
  const [selectedPetFilter, setSelectedPetFilter] = useState<'all' | 'dog' | 'cat'>('all');
  const {
    addToOrder,
    updateQuantity,
    getItemQuantity,
    getProductStock,
    isMaxStockReached,
    getStockLimitMessage,
    inventoryVersion,
  } = useOrder();

  const saleActive = isYearEndSaleActive();

  // Filter 4 featured products based on pet type and sort in-stock first
  const displayProducts = useMemo(() => {
    let filtered = PRODUCTS;
    if (selectedPetFilter === 'dog') {
      filtered = PRODUCTS.filter((p) => p.petType === 'dog' || p.petType === 'both');
    } else if (selectedPetFilter === 'cat') {
      filtered = PRODUCTS.filter((p) => p.petType === 'cat' || p.petType === 'both');
    }
    const sorted = sortProductsByStockAvailability(filtered);
    return sorted.slice(0, 4);
  }, [selectedPetFilter, inventoryVersion]);

  return (
    <section className="py-16 sm:py-24 bg-[#FAF7F2]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header & Minimal Filters */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 mb-12">
          <div>
            <span className="text-xs font-bold text-brand-600 uppercase tracking-wider block mb-1.5">
              {saleActive ? 'Year-End Sale Picks' : 'Daily Essentials'}
            </span>
            <h2 className="text-3xl sm:text-4xl font-serif font-bold text-charcoal tracking-tight">
              {saleActive ? 'Shop Year-End Offers.' : 'Find their everyday care.'}
            </h2>
          </div>

          {/* DOG | CAT | ALL Filter Tabs */}
          <div className="flex items-center gap-1.5 bg-white p-1 rounded-full border border-[#DED7CE] shadow-xs self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setSelectedPetFilter('all')}
              className={`px-5 py-2 rounded-full text-xs font-bold transition-all ${
                selectedPetFilter === 'all'
                  ? 'bg-brand-600 text-white shadow-xs'
                  : 'text-charcoal-muted hover:text-charcoal hover:bg-[#FAF7F2]'
              }`}
            >
              ALL
            </button>
            <button
              type="button"
              onClick={() => setSelectedPetFilter('dog')}
              className={`px-5 py-2 rounded-full text-xs font-bold transition-all ${
                selectedPetFilter === 'dog'
                  ? 'bg-brand-600 text-white shadow-xs'
                  : 'text-charcoal-muted hover:text-charcoal hover:bg-[#FAF7F2]'
              }`}
            >
              DOG
            </button>
            <button
              type="button"
              onClick={() => setSelectedPetFilter('cat')}
              className={`px-5 py-2 rounded-full text-xs font-bold transition-all ${
                selectedPetFilter === 'cat'
                  ? 'bg-brand-600 text-white shadow-xs'
                  : 'text-charcoal-muted hover:text-charcoal hover:bg-[#FAF7F2]'
              }`}
            >
              CAT
            </button>
          </div>
        </div>

        {/* 4 Large Product Photography Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
          {displayProducts.map((product) => {
            const pricing = getProductPricing(product);
            const currentQuantity = getItemQuantity(product.id);
            const stock = getProductStock(product.id);
            const inStock = stock > 0 && product.isAvailable !== false;
            const isMaxReached = isMaxStockReached(product.id);
            const limitMessage = getStockLimitMessage(product.id);
            const isLowStock = inStock && stock <= 6;

            return (
              <div
                key={product.id}
                className="group relative flex flex-col bg-white rounded-3xl overflow-hidden border border-[#DED7CE] hover:border-brand-300 shadow-card hover:shadow-soft-lg transition-all duration-300"
              >
                {/* Large Product Photography Stage */}
                <Link to={`/products/${product.id}`} className="flex flex-col flex-1">
                  <div className="relative aspect-square w-full bg-white p-6 flex items-center justify-center border-b border-[#DED7CE]/50">
                    <img
                      src={product.imageUrl}
                      alt={product.name}
                      className="h-full w-full object-contain object-center group-hover:scale-105 transition-transform duration-500"
                      loading="lazy"
                    />

                    {/* Pet Badge */}
                    <div className="absolute top-3.5 left-3.5">
                      <PetBadge type={product.petType} size="sm" />
                    </div>

                    {/* Sold Out or Discount Badge */}
                    {!inStock ? (
                      <div className="absolute top-3.5 right-3.5 bg-charcoal/85 text-white text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider shadow-sm">
                        Sold Out
                      </div>
                    ) : pricing.isPromo && pricing.discountPercent > 0 ? (
                      <div className="absolute top-3.5 right-3.5 bg-[#BE3A34] text-white text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider shadow-sm">
                        {pricing.discountPercent}% OFF
                      </div>
                    ) : null}

                    {/* Dynamic Low Stock indicator */}
                    {isLowStock && (
                      <div className="absolute bottom-3 left-3.5 bg-amber-50/95 text-amber-800 border border-amber-200 text-[10px] font-bold px-2.5 py-0.5 rounded-full">
                        Only {stock} left
                      </div>
                    )}
                  </div>

                  {/* Clean Visual Card Body */}
                  <div className="flex flex-col flex-1 p-5 pb-3">
                    <span className="text-[11px] font-semibold text-charcoal-muted uppercase tracking-wider mb-1">
                      {product.categoryName}
                    </span>

                    <h3 className="text-base font-bold text-charcoal group-hover:text-brand-600 transition-colors line-clamp-1">
                      {product.name}
                    </h3>

                    {/* Price */}
                    <div className="mt-2 flex items-baseline gap-2 flex-wrap">
                      <span
                        className={`text-base font-bold font-serif ${
                          pricing.isPromo ? 'text-[#BE3A34]' : 'text-charcoal'
                        }`}
                      >
                        S${pricing.activePrice.toFixed(2)}
                      </span>
                      {pricing.isPromo && (
                        <span className="text-xs text-charcoal-muted line-through">
                          S${pricing.regularPrice.toFixed(2)}
                        </span>
                      )}
                    </div>

                    {pricing.isPromo && pricing.volumeTiers.length > 1 && (
                      <div className="mt-1 flex items-center gap-1">
                        <Tag className="w-3 h-3 text-[#BE3A34]" />
                        <span className="text-[11px] font-semibold text-[#BE3A34]">
                          Buy More, Save More
                        </span>
                      </div>
                    )}
                  </div>
                </Link>

                {/* Inline Quantity Control Bar */}
                <div className="p-5 pt-0 mt-auto">
                  {!inStock ? (
                    <button
                      type="button"
                      disabled
                      className="w-full py-2.5 px-4 text-xs font-bold rounded-xl bg-gray-100 text-gray-400 border border-gray-200 cursor-not-allowed text-center"
                    >
                      Sold Out
                    </button>
                  ) : currentQuantity === 0 ? (
                    <button
                      type="button"
                      disabled={isMaxReached}
                      onClick={(e) => {
                        e.preventDefault();
                        if (!inStock || isMaxReached) return;
                        addToOrder(product, 1);
                      }}
                      className={`w-full inline-flex items-center justify-center gap-1.5 py-2.5 px-4 text-xs font-bold rounded-xl transition-all shadow-sm ${
                        isMaxReached
                          ? 'bg-gray-100 text-gray-400 border border-gray-200 cursor-not-allowed'
                          : 'bg-brand-600 hover:bg-brand-700 text-white hover:shadow active:scale-[0.99]'
                      }`}
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>{isMaxReached ? 'Stock Limit Reached' : 'Add to Order'}</span>
                    </button>
                  ) : (
                    <div className="flex items-center justify-between w-full bg-brand-50 border border-brand-200 rounded-xl p-1 shadow-sm">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          updateQuantity(product.id, currentQuantity - 1);
                        }}
                        className="w-8 h-8 flex items-center justify-center bg-white hover:bg-brand-100 text-brand-700 rounded-lg transition-colors border border-brand-200/80 shadow-xs"
                        aria-label="Decrease quantity"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>

                      <span className="text-xs font-bold text-charcoal min-w-[2rem] text-center">
                        {currentQuantity} in Order
                      </span>

                      <button
                        type="button"
                        disabled={isMaxReached}
                        onClick={(e) => {
                          e.preventDefault();
                          if (isMaxReached) return;
                          updateQuantity(product.id, currentQuantity + 1);
                        }}
                        className={`w-8 h-8 flex items-center justify-center rounded-lg transition-colors shadow-xs ${
                          isMaxReached
                            ? 'bg-gray-200 text-gray-400 cursor-not-allowed opacity-60'
                            : 'bg-brand-600 hover:bg-brand-700 text-white'
                        }`}
                        title={limitMessage || 'Increase quantity'}
                        aria-label="Increase quantity"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}

                  {limitMessage && (currentQuantity > 0 || isMaxReached) && inStock && (
                    <div className="mt-2 text-center">
                      <span className="text-[11px] font-semibold text-amber-800 bg-amber-50 px-2.5 py-0.5 rounded-full border border-amber-200/80 inline-block shadow-xs">
                        {limitMessage}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* View All Products Link */}
        <div className="mt-12 text-center">
          <Link
            to="/products"
            className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-brand-600 hover:text-brand-700 underline underline-offset-4"
          >
            <span>Explore All Products</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </section>
  );
};

import React from 'react';
import { Link } from 'react-router-dom';
import { Plus, Minus, Tag } from 'lucide-react';
import { Product } from '../../types/product';
import { PetBadge } from '../common/Badge';
import { useOrder } from '../../context/OrderContext';
import { getProductPricing } from '../../lib/pricing';

interface ProductCardProps {
  product: Product;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product }) => {
  const {
    addToOrder,
    updateQuantity,
    getItemQuantity,
    getProductStock,
    isMaxStockReached,
    getStockLimitMessage,
  } = useOrder();

  const stock = getProductStock(product.id);
  const inStock = stock > 0 && product.isAvailable !== false;
  const currentQuantity = getItemQuantity(product.id);
  const pricing = getProductPricing(product);
  const isMaxReached = isMaxStockReached(product.id);
  const limitMessage = getStockLimitMessage(product.id);
  const isLowStock = inStock && stock <= 6;

  const isVeterinaryOnly = product.salesChannel === 'veterinary_only';

  const handleAddInitial = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!inStock || isVeterinaryOnly || isMaxReached) return;
    addToOrder(product, 1);
  };

  const handleIncrement = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!inStock || isVeterinaryOnly || isMaxReached) return;
    updateQuantity(product.id, currentQuantity + 1);
  };

  const handleDecrement = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    updateQuantity(product.id, currentQuantity - 1);
  };

  return (
    <div className="group relative flex flex-col bg-white rounded-3xl overflow-hidden border border-[#DED7CE] hover:border-brand-300 shadow-card hover:shadow-soft-lg transition-all duration-300">
      {/* Clickable Card Link to Individual Product Page */}
      <Link to={`/products/${product.id}`} className="flex flex-col flex-1">
        {/* Product Image Stage */}
        <div className="relative aspect-square w-full overflow-hidden bg-white p-6 flex items-center justify-center border-b border-[#DED7CE]/60">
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

          {/* Right Status Badges: Sold Out, Discount %, In Order */}
          <div className="absolute top-3.5 right-3.5 flex flex-col items-end gap-1.5">
            {isVeterinaryOnly ? (
              <div className="bg-[#BE3A34] text-white text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider shadow-sm">
                Veterinary Clinics Only
              </div>
            ) : !inStock ? (
              <div className="bg-charcoal/85 text-white text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider shadow-sm">
                Sold Out
              </div>
            ) : (
              <>
                {pricing.isPromo && pricing.discountPercent > 0 && (
                  <div className="bg-[#BE3A34] text-white text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider shadow-sm">
                    {pricing.discountPercent}% OFF
                  </div>
                )}
                {currentQuantity > 0 && (
                  <div className="bg-[#222222] text-white text-[10px] font-bold px-2.5 py-0.5 rounded-full shadow-sm">
                    {currentQuantity} in Order
                  </div>
                )}
              </>
            )}
          </div>

          {/* Dynamic Low-Stock Badge (never hard-coded; calculated from live stock) */}
          {isLowStock && !isVeterinaryOnly && (
            <div className="absolute bottom-3 left-3.5 bg-amber-50/95 text-amber-800 border border-amber-200 text-[10px] font-bold px-2.5 py-0.5 rounded-full shadow-xs">
              Only {stock} left
            </div>
          )}
        </div>

        {/* Card Body */}
        <div className="flex flex-col flex-1 p-5 pb-3">
          <div className="flex items-center justify-between gap-2 mb-1">
            <span className="text-[11px] font-semibold text-charcoal-muted uppercase tracking-wider">
              {product.categoryName}
            </span>
            <span className="text-[11px] text-charcoal-muted font-medium">
              {product.packageSize}
            </span>
          </div>

          <h3 className="text-base font-bold text-charcoal group-hover:text-brand-600 transition-colors line-clamp-1">
            {product.name}
          </h3>

          <p className="text-xs text-charcoal-muted line-clamp-1 mt-1 mb-3">
            {product.shortDescription}
          </p>

          {/* Pricing & Year-End Sale Info */}
          <div className="mt-auto pt-2 border-t border-[#DED7CE]/40 space-y-1">
            {isVeterinaryOnly ? (
              <div>
                <span className="text-sm font-bold text-charcoal">
                  Veterinary Clinic Exclusive
                </span>
                <div className="mt-1 flex items-center gap-2">
                  <span className="text-[11px] text-charcoal-muted font-medium">
                    Available via licensed veterinary clinics
                  </span>
                </div>
              </div>
            ) : (
              <>
                <div className="flex items-baseline gap-2 flex-wrap">
                  <span
                    className={`text-base font-bold font-serif ${
                      pricing.isPromo ? 'text-[#BE3A34]' : 'text-charcoal'
                    }`}
                  >
                    S${pricing.activePrice.toFixed(2)}
                  </span>

                  {pricing.isPromo && (
                    <>
                      <span className="text-xs text-charcoal-muted line-through">
                        S${pricing.regularPrice.toFixed(2)}
                      </span>
                      <span className="text-[10px] font-bold text-[#BE3A34] bg-[#BE3A34]/10 px-1.5 py-0.5 rounded">
                        {pricing.discountPercent}% OFF
                      </span>
                    </>
                  )}
                </div>

                {pricing.isPromo && pricing.volumeTiers.length > 1 && (
                  <div className="flex items-center gap-1 pt-0.5">
                    <Tag className="w-3 h-3 text-[#BE3A34] flex-shrink-0" />
                    <span className="text-[11px] text-[#BE3A34] font-semibold">
                      Buy More, Save More
                    </span>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </Link>

      {/* Dynamic Action Button Bar */}
      <div className="p-5 pt-0 mt-auto">
        {isVeterinaryOnly ? (
          <Link
            to={`/products/${product.id}`}
            className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 px-4 text-xs font-bold rounded-xl bg-[#FAF7F2] hover:bg-[#F4EFE7] text-charcoal border border-[#DED7CE] hover:border-brand-300 transition-all shadow-xs"
          >
            <span>Clinic Exclusive · View Details</span>
          </Link>
        ) : !inStock ? (
          <button
            type="button"
            disabled
            className="w-full py-2.5 px-4 text-xs font-bold rounded-xl bg-gray-100 text-gray-400 border border-gray-200 cursor-not-allowed text-center"
            title="Currently out of stock"
          >
            Sold Out
          </button>
        ) : currentQuantity === 0 ? (
          <button
            type="button"
            disabled={isMaxReached}
            onClick={handleAddInitial}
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
              onClick={handleDecrement}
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
              onClick={handleIncrement}
              disabled={isMaxReached}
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
};

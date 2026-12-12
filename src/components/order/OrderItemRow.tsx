import React from 'react';
import { Minus, Plus, Trash2, Gift } from 'lucide-react';
import { OrderItem } from '../../types/order';
import { PetBadge } from '../common/Badge';
import { getProductPricing, getCartLineTotal, getSpecialBundleById } from '../../lib/pricing';
import { useOrder } from '../../context/OrderContext';

interface OrderItemRowProps {
  item: OrderItem;
  onUpdateQuantity: (productId: string, quantity: number) => void;
  onRemove: (productId: string) => void;
}

export const OrderItemRow: React.FC<OrderItemRowProps> = ({
  item,
  onUpdateQuantity,
  onRemove,
}) => {
  const { isMaxStockReached, getStockLimitMessage } = useOrder();
  const { product, quantity } = item;
  const pricing = getProductPricing(product);
  const lineCalc = getCartLineTotal(product, quantity);
  const isMaxReached = isMaxStockReached(product.id);
  const limitMessage = getStockLimitMessage(product.id);
  const bundleDef = getSpecialBundleById(product.id);

  return (
    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-4 bg-white rounded-2xl border border-[#DED7CE] shadow-sm">
      {/* Product Image & Meta */}
      <div className="flex items-center gap-3.5 flex-1 min-w-0">
        {bundleDef ? (
          <div className="w-16 h-16 rounded-xl p-1 border border-[#DED7CE] bg-[#FAF7F2] flex items-center justify-center gap-0.5 flex-shrink-0">
            {bundleDef.components.map((c) => (
              <img
                key={c.productId}
                src={c.imageUrl}
                alt={c.productName}
                className="w-7 h-12 object-contain"
              />
            ))}
          </div>
        ) : (
          <img
            src={product.imageUrl}
            alt={product.name}
            className="w-16 h-16 rounded-xl object-contain p-1 border border-[#DED7CE] bg-white flex-shrink-0"
          />
        )}

        <div className="min-w-0">
          <div className="flex items-center gap-2 mb-0.5 flex-wrap">
            <PetBadge type={product.petType} size="sm" />
            {bundleDef ? (
              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#BE3A34] bg-[#BE3A34]/10 px-2 py-0.5 rounded-full">
                <Gift className="w-3 h-3" />
                <span>Year-End Bundle</span>
              </span>
            ) : (
              <span className="text-[11px] text-charcoal-muted font-medium">
                {product.packageSize}
              </span>
            )}
          </div>
          <h4 className="text-sm font-bold text-charcoal truncate">
            {product.name}
          </h4>

          {bundleDef && (
            <div className="text-[11px] text-charcoal-muted mt-0.5 space-y-0.5">
              {bundleDef.components.map((c) => (
                <div key={c.productId}>
                  - {c.productName} × {c.quantity * quantity}
                </div>
              ))}
            </div>
          )}

          <div className="flex items-baseline gap-1.5 mt-0.5 flex-wrap">
            <span className={`text-xs font-bold ${pricing.isPromo ? 'text-[#BE3A34]' : 'text-charcoal'}`}>
              S${pricing.activePrice.toFixed(2)}
            </span>
            {pricing.isPromo && (
              <>
                <span className="text-[10px] text-charcoal-muted line-through">
                  S${pricing.regularPrice.toFixed(2)}
                </span>
                {pricing.discountPercent > 0 && (
                  <span className="text-[10px] font-bold text-[#BE3A34]">
                    ({pricing.discountPercent}% OFF)
                  </span>
                )}
              </>
            )}
            {lineCalc.hasVolumeDiscount && (
              <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded">
                Buy More, Save More applied
              </span>
            )}
          </div>

          {isMaxReached && limitMessage && (
            <p className="text-[11px] text-amber-700 font-semibold mt-1">
              {limitMessage}
            </p>
          )}
        </div>
      </div>

      {/* Quantity, Line Total & Remove controls */}
      <div className="flex items-center justify-between sm:justify-end gap-4 w-full sm:w-auto pt-2 sm:pt-0 border-t sm:border-t-0 border-[#DED7CE]/60">
        <div className="flex items-center border border-[#DED7CE] rounded-xl bg-[#FAF7F2] p-0.5">
          <button
            type="button"
            onClick={() => onUpdateQuantity(product.id, quantity - 1)}
            className="p-1.5 text-charcoal hover:bg-white rounded-lg transition-colors disabled:opacity-40"
            disabled={quantity <= 1}
            aria-label="Decrease quantity"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <span className="px-3 text-xs font-bold text-charcoal min-w-[2rem] text-center">
            {quantity}
          </span>
          <button
            type="button"
            onClick={() => onUpdateQuantity(product.id, quantity + 1)}
            disabled={isMaxReached}
            className="p-1.5 text-charcoal hover:bg-white rounded-lg transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            aria-label="Increase quantity"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="text-right min-w-[5.5rem]">
          <div className="text-xs font-bold text-charcoal">
            S${lineCalc.lineTotal.toFixed(2)}
          </div>
          {lineCalc.lineSavings > 0 ? (
            <div className="text-[10px] text-charcoal-muted line-through">
              S${lineCalc.lineRegularTotal.toFixed(2)}
            </div>
          ) : (
            <div className="text-[10px] text-charcoal-muted">
              ({quantity} × S${pricing.activePrice.toFixed(2)})
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => onRemove(product.id)}
          className="text-gray-400 hover:text-brand-600 p-2 rounded-xl hover:bg-brand-50 transition-colors"
          title="Remove from order"
          aria-label="Remove item"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};

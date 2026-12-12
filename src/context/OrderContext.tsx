import React, { createContext, useContext, useState, useEffect, ReactNode, useMemo, useCallback } from 'react';
import { Product } from '../types/product';
import { OrderItem, OrderSubmission, OrderRecord, DeliveryMethod, PricingSummary } from '../types/order';
import { getSavedCart, saveCart, clearCart } from '../lib/storage';
import { submitOrderRequest } from '../lib/supabase';
import {
  calculateOrderPricing,
  createBundleCartProduct,
  isSpecialBundleId,
  getSpecialBundleById,
  getBundleAvailability,
  expandItemsToComponentUnits,
  validateItemsAgainstInventory,
} from '../lib/pricing';
import {
  getProductStock as getStockFromInventory,
  getStockQuantityMap,
  syncInventoryWithSupabase,
  subscribeToInventory,
} from '../lib/inventory';
import { isYearEndSaleActive, YEAR_END_BUNDLES_BY_ID } from '../config/promotions';
import type { BundleAvailability } from '../../shared/pricingEngine.js';

interface OrderContextType {
  items: OrderItem[];
  totalItemCount: number;
  deliveryMethod: DeliveryMethod;
  setDeliveryMethod: (method: DeliveryMethod) => void;
  pricingSummary: PricingSummary;
  addToOrder: (product: Product, quantity?: number) => void;
  addBundleToOrder: (bundleId: string, quantity?: number) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  removeFromOrder: (productId: string) => void;
  clearOrder: () => void;
  isItemInOrder: (productId: string) => boolean;
  getItemQuantity: (productId: string) => number;
  getProductStock: (productId: string) => number;
  getRemainingStock: (productId: string) => number;
  isMaxStockReached: (productId: string) => boolean;
  getStockLimitMessage: (productId: string) => string | null;
  getStockMap: () => Record<string, number>;
  getBundleStatus: (bundleId: string) => BundleAvailability;
  refreshInventory: () => Promise<void>;
  inventoryVersion: number;
  lastAddedProduct: { product: Product; quantity: number } | null;
  showAddedToast: boolean;
  dismissToast: () => void;
  submitOrder: (submission: OrderSubmission) => Promise<OrderRecord>;
  lastSubmittedOrder: OrderRecord | null;
  setLastSubmittedOrder: (order: OrderRecord | null) => void;
  activeProductModal: Product | null;
  openProductModal: (product: Product) => void;
  closeProductModal: () => void;
  isCartDrawerOpen: boolean;
  openCartDrawer: () => void;
  closeCartDrawer: () => void;
}

const OrderContext = createContext<OrderContextType | undefined>(undefined);

/**
 * Computes maximum allowed quantity for a single line item (`targetId`)
 * given live `stockMap` and all OTHER items currently in the cart (shared component pool).
 */
function computeMaxAllowedQuantityForLine(
  targetId: string,
  allItems: OrderItem[],
  stockMap: Record<string, number>,
  now: Date = new Date()
): number {
  const otherItems = allItems.filter((i) => i.product.id !== targetId);
  const otherReserved = expandItemsToComponentUnits(otherItems);

  const bundle = YEAR_END_BUNDLES_BY_ID[targetId];
  if (bundle) {
    const availability = getBundleAvailability(targetId, stockMap, now);
    if (!availability.isActivated || !availability.isPurchasable) {
      return 0;
    }
    let maxSets = Infinity;
    for (const comp of bundle.components) {
      const compStock = Math.max(0, stockMap[comp.productId] ?? 0);
      const compReserved = otherReserved[comp.productId] || 0;
      const compRemaining = Math.max(0, compStock - compReserved);
      maxSets = Math.min(maxSets, Math.floor(compRemaining / comp.quantity));
    }
    return Number.isFinite(maxSets) ? Math.max(0, maxSets) : 0;
  }

  const stock = Math.max(0, stockMap[targetId] ?? getStockFromInventory(targetId));
  const reservedByOthers = otherReserved[targetId] || 0;
  return Math.max(0, stock - reservedByOthers);
}

export const OrderProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [items, setItems] = useState<OrderItem[]>(() => getSavedCart());
  const [deliveryMethod, setDeliveryMethod] = useState<DeliveryMethod>('standard');
  const [lastAddedProduct, setLastAddedProduct] = useState<{ product: Product; quantity: number } | null>(null);
  const [showAddedToast, setShowAddedToast] = useState(false);
  const [lastSubmittedOrder, setLastSubmittedOrder] = useState<OrderRecord | null>(null);
  const [activeProductModal, setActiveProductModal] = useState<Product | null>(null);
  const [isCartDrawerOpen, setIsCartDrawerOpen] = useState(false);
  const [inventoryVersion, setInventoryVersion] = useState<number>(0);

  const refreshInventory = useCallback(async () => {
    await syncInventoryWithSupabase();
    setInventoryVersion((v) => v + 1);
  }, []);

  // Sync inventory authoritatively with Supabase on mount and listen for real-time updates
  useEffect(() => {
    syncInventoryWithSupabase().then(() => {
      setInventoryVersion((v) => v + 1);
    });

    const unsubscribe = subscribeToInventory(() => {
      setInventoryVersion((v) => v + 1);
    });

    return () => unsubscribe();
  }, []);

  // Sync items to local storage
  useEffect(() => {
    saveCart(items);
  }, [items]);

  // Reconcile cart items if live inventory drops or Year-End campaign expires
  useEffect(() => {
    const stockMap = getStockQuantityMap();
    const now = new Date();
    const campaignLive = isYearEndSaleActive(now);

    setItems((prevItems) => {
      let changed = false;
      const runningReserved: Record<string, number> = {};
      const reconciled: OrderItem[] = [];

      for (const item of prevItems) {
        const id = item.product.id;
        const bundle = YEAR_END_BUNDLES_BY_ID[id];

        if (bundle) {
          if (!campaignLive) {
            changed = true;
            continue; // Remove expired Year-End bundle automatically
          }
          const avail = getBundleAvailability(id, stockMap, now);
          if (!avail.isActivated || !avail.isPurchasable) {
            changed = true;
            continue;
          }
          let maxSets = Infinity;
          for (const comp of bundle.components) {
            const compStock = Math.max(0, stockMap[comp.productId] ?? 0);
            const used = runningReserved[comp.productId] || 0;
            maxSets = Math.min(maxSets, Math.floor(Math.max(0, compStock - used) / comp.quantity));
          }
          const allowed = Math.min(item.quantity, Number.isFinite(maxSets) ? maxSets : 0);
          if (allowed !== item.quantity) changed = true;
          if (allowed > 0) {
            for (const comp of bundle.components) {
              runningReserved[comp.productId] = (runningReserved[comp.productId] || 0) + comp.quantity * allowed;
            }
            reconciled.push({ ...item, quantity: allowed });
          }
        } else {
          const stock = Math.max(0, stockMap[id] ?? getStockFromInventory(id));
          const used = runningReserved[id] || 0;
          const allowed = Math.min(item.quantity, Math.max(0, stock - used));
          if (allowed !== item.quantity) changed = true;
          if (allowed > 0) {
            runningReserved[id] = used + allowed;
            reconciled.push({ ...item, quantity: allowed });
          }
        }
      }

      return changed ? reconciled : prevItems;
    });
  }, [inventoryVersion]);

  const totalItemCount = useMemo(() => {
    return items.reduce((sum, item) => sum + item.quantity, 0);
  }, [items]);

  const pricingSummary = useMemo(() => {
    return calculateOrderPricing(items, deliveryMethod);
  }, [items, deliveryMethod]);

  const getStockMap = useCallback((): Record<string, number> => {
    return getStockQuantityMap();
  }, [inventoryVersion]);

  const getBundleStatus = useCallback(
    (bundleId: string): BundleAvailability => {
      return getBundleAvailability(bundleId, getStockQuantityMap());
    },
    [inventoryVersion]
  );

  const getProductStock = useCallback(
    (productId: string): number => {
      if (isSpecialBundleId(productId)) {
        const status = getBundleAvailability(productId, getStockQuantityMap());
        return status.isPurchasable ? status.availableQuantity : 0;
      }
      return getStockFromInventory(productId);
    },
    [inventoryVersion]
  );

  const getItemQuantity = useCallback(
    (productId: string): number => {
      const item = items.find((i) => i.product.id === productId);
      return item ? item.quantity : 0;
    },
    [items]
  );

  /**
   * Returns how many ADDITIONAL units of `productId` (or `bundleId`) can be added to the cart,
   * accounting for shared component consumption across ALL individual items & bundles in the cart.
   */
  const getRemainingStock = useCallback(
    (productId: string): number => {
      const stockMap = getStockQuantityMap();
      const maxAllowed = computeMaxAllowedQuantityForLine(productId, items, stockMap);
      const currentQty = getItemQuantity(productId);
      return Math.max(0, maxAllowed - currentQty);
    },
    [inventoryVersion, items, getItemQuantity]
  );

  const isMaxStockReached = useCallback(
    (productId: string): boolean => {
      return getRemainingStock(productId) <= 0;
    },
    [getRemainingStock]
  );

  const getStockLimitMessage = useCallback(
    (productId: string): string | null => {
      const stockMap = getStockQuantityMap();
      const remaining = getRemainingStock(productId);
      if (remaining > 0) return null;

      const bundle = YEAR_END_BUNDLES_BY_ID[productId];
      if (bundle) {
        const avail = getBundleAvailability(productId, stockMap);
        if (!avail.isPurchasable || avail.availableQuantity <= 0) {
          return 'Currently sold out.';
        }
        // Check if limited by shared cart items vs bundle stock
        const maxAllowed = computeMaxAllowedQuantityForLine(productId, items, stockMap);
        if (maxAllowed < avail.availableQuantity) {
          return `Stock limit reached (shared with items in your cart).`;
        }
        return `Only ${avail.availableQuantity} ${avail.availableQuantity === 1 ? 'set' : 'sets'} available in stock.`;
      }

      const totalStock = Math.max(0, stockMap[productId] ?? getStockFromInventory(productId));
      if (totalStock <= 0) return 'Currently sold out.';
      const inCartDirectly = getItemQuantity(productId);
      if (inCartDirectly < totalStock) {
        return `Only ${totalStock} available in stock (shared with bundle in cart).`;
      }
      return `Only ${totalStock} available in stock.`;
    },
    [inventoryVersion, items, getRemainingStock, getItemQuantity]
  );

  const addToOrder = (product: Product, quantity: number = 1) => {
    if (quantity <= 0 || !product.isAvailable || product.salesChannel === 'veterinary_only') return;

    const stockMap = getStockQuantityMap();
    const maxAllowed = computeMaxAllowedQuantityForLine(product.id, items, stockMap);
    const currentQty = getItemQuantity(product.id);
    const remainingAllowed = Math.max(0, maxAllowed - currentQty);

    if (remainingAllowed <= 0) {
      return;
    }

    const actualQuantityToAdd = Math.min(quantity, remainingAllowed);

    setItems((prevItems) => {
      const freshMax = computeMaxAllowedQuantityForLine(product.id, prevItems, stockMap);
      const existingIndex = prevItems.findIndex((item) => item.product.id === product.id);
      if (existingIndex > -1) {
        const updated = [...prevItems];
        const newQty = Math.min(freshMax, updated[existingIndex].quantity + actualQuantityToAdd);
        if (newQty <= 0) return prevItems;
        updated[existingIndex] = {
          ...updated[existingIndex],
          quantity: newQty,
        };
        return updated;
      } else {
        const newQty = Math.min(freshMax, actualQuantityToAdd);
        if (newQty <= 0) return prevItems;
        return [...prevItems, { product, quantity: newQty }];
      }
    });

    setLastAddedProduct({ product, quantity: actualQuantityToAdd });
    setShowAddedToast(true);
  };

  const addBundleToOrder = (bundleId: string, quantity: number = 1) => {
    const bundle = getSpecialBundleById(bundleId);
    if (!bundle) return;
    const availability = getBundleAvailability(bundleId, getStockQuantityMap());
    if (!availability.isActivated || !availability.isPurchasable) return;
    const bundleProduct = createBundleCartProduct(bundle);
    addToOrder(bundleProduct, quantity);
  };

  const updateQuantity = (productId: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromOrder(productId);
      return;
    }

    const stockMap = getStockQuantityMap();

    setItems((prevItems) => {
      const maxAllowed = computeMaxAllowedQuantityForLine(productId, prevItems, stockMap);
      const clampedQuantity = Math.min(quantity, maxAllowed);
      if (clampedQuantity <= 0) {
        return prevItems.filter((item) => item.product.id !== productId);
      }
      return prevItems.map((item) =>
        item.product.id === productId ? { ...item, quantity: clampedQuantity } : item
      );
    });
  };

  const removeFromOrder = (productId: string) => {
    setItems((prevItems) => prevItems.filter((item) => item.product.id !== productId));
  };

  const clearOrder = () => {
    setItems([]);
    clearCart();
  };

  const isItemInOrder = (productId: string) => {
    return items.some((item) => item.product.id === productId);
  };

  const dismissToast = () => {
    setShowAddedToast(false);
  };

  const openCartDrawer = () => {
    setIsCartDrawerOpen(true);
  };

  const closeCartDrawer = () => {
    setIsCartDrawerOpen(false);
  };

  const submitOrder = async (submission: OrderSubmission): Promise<OrderRecord> => {
    // 1. Validate shared component inventory locally before network round-trip
    const stockMap = getStockQuantityMap();
    const validation = validateItemsAgainstInventory(submission.items, stockMap);
    if (!validation.valid) {
      const err: any = new Error(validation.errors[0] || 'One or more items exceed available stock.');
      err.code = 'INSUFFICIENT_STOCK';
      throw err;
    }

    // 2. Recalculate exact pricing snapshot right at submission time
    const freshPricing = calculateOrderPricing(items, submission.delivery.deliveryMethod);

    const orderRecord = await submitOrderRequest({
      ...submission,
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
        lineItems: freshPricing.lineItems,
      },
    });
    setLastSubmittedOrder(orderRecord);
    clearOrder();
    return orderRecord;
  };

  const openProductModal = (product: Product) => {
    setActiveProductModal(product);
  };

  const closeProductModal = () => {
    setActiveProductModal(null);
  };

  return (
    <OrderContext.Provider
      value={{
        items,
        totalItemCount,
        deliveryMethod,
        setDeliveryMethod,
        pricingSummary,
        addToOrder,
        addBundleToOrder,
        updateQuantity,
        removeFromOrder,
        clearOrder,
        isItemInOrder,
        getItemQuantity,
        getProductStock,
        getRemainingStock,
        isMaxStockReached,
        getStockLimitMessage,
        getStockMap,
        getBundleStatus,
        refreshInventory,
        inventoryVersion,
        lastAddedProduct,
        showAddedToast,
        dismissToast,
        submitOrder,
        lastSubmittedOrder,
        setLastSubmittedOrder,
        activeProductModal,
        openProductModal,
        closeProductModal,
        isCartDrawerOpen,
        openCartDrawer,
        closeCartDrawer,
      }}
    >
      {children}
    </OrderContext.Provider>
  );
};

export const useOrder = () => {
  const context = useContext(OrderContext);
  if (!context) {
    throw new Error('useOrder must be used within an OrderProvider');
  }
  return context;
};

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { CartItem, Product } from '../types';

interface GuestOrderRef {
  orderId: string;
  orderNumber: string;
  accessToken: string;
  createdAt: string;
}

interface CartState {
  items: CartItem[];
  selectedOfferId: string | null;
  guestOrders: GuestOrderRef[];
  addItem: (product: Product, quantity?: number) => { ok: boolean; message?: string };
  updateQuantity: (productId: string, quantity: number) => { ok: boolean; message?: string };
  removeItem: (productId: string) => void;
  clearCart: () => void;
  syncCartItemMetadata: (products: Product[]) => void;
  setSelectedOfferId: (offerId: string | null) => void;
  saveGuestOrderRef: (ref: GuestOrderRef) => void;
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      selectedOfferId: null,
      guestOrders: [],

      addItem: (product, quantity = 1) => {
        if (!product.is_available || product.stock_quantity <= 0) {
          return { ok: false, message: `${product.name} is currently out of stock.` };
        }
        const existing = get().items.find((item) => item.productId === product.id);
        const nextQty = (existing ? existing.quantity : 0) + quantity;
        if (nextQty > product.stock_quantity) {
          return {
            ok: false,
            message: `Only ${product.stock_quantity} ${product.unit} available for ${product.name}.`,
          };
        }

        const primaryImage =
          product.images?.find((img) => img.is_primary)?.image_url ||
          product.images?.[0]?.image_url ||
          '';

        if (existing) {
          set({
            items: get().items.map((item) =>
              item.productId === product.id
                ? {
                    ...item,
                    name: product.name,
                    nameTa: product.name_ta,
                    categoryName: product.category?.name || item.categoryName,
                    categoryNameTa: product.category?.name_ta || item.categoryNameTa,
                    quantity: nextQty,
                    price: Number(product.price),
                    stockQuantity: Number(product.stock_quantity),
                    imageUrl: primaryImage || item.imageUrl,
                  }
                : item
            ),
          });
        } else {
          set({
            items: [
              ...get().items,
              {
                productId: product.id,
                name: product.name,
                nameTa: product.name_ta,
                slug: product.slug,
                categoryId: product.category_id,
                categoryName: product.category?.name || 'Grocery',
                categoryNameTa: product.category?.name_ta,
                price: Number(product.price),
                unit: product.unit,
                quantity,
                stockQuantity: Number(product.stock_quantity),
                imageUrl: primaryImage,
              },
            ],
          });
        }
        return { ok: true };
      },

      updateQuantity: (productId, quantity) => {
        if (quantity <= 0) {
          get().removeItem(productId);
          return { ok: true };
        }
        const target = get().items.find((item) => item.productId === productId);
        if (!target) return { ok: false, message: 'Item not found in cart.' };
        if (quantity > target.stockQuantity) {
          return {
            ok: false,
            message: `Only ${target.stockQuantity} ${target.unit} in stock for ${target.name}.`,
          };
        }
        set({
          items: get().items.map((item) =>
            item.productId === productId ? { ...item, quantity } : item
          ),
        });
        return { ok: true };
      },

      removeItem: (productId) => {
        set({ items: get().items.filter((item) => item.productId !== productId) });
      },

      clearCart: () => set({ items: [], selectedOfferId: null }),

      syncCartItemMetadata: (products) => {
        const byId = new Map(products.map((p) => [p.id, p]));
        set({
          items: get().items.map((item) => {
            const fresh = byId.get(item.productId);
            if (!fresh) return item;
            const primaryImg =
              fresh.images?.find((img) => img.is_primary)?.image_url ||
              fresh.images?.[0]?.image_url ||
              item.imageUrl;
            return {
              ...item,
              name: fresh.name,
              nameTa: fresh.name_ta,
              categoryName: fresh.category?.name || item.categoryName,
              categoryNameTa: fresh.category?.name_ta || item.categoryNameTa,
              price: Number(fresh.price),
              unit: fresh.unit,
              stockQuantity: Number(fresh.stock_quantity),
              imageUrl: primaryImg,
            };
          }),
        });
      },

      setSelectedOfferId: (offerId) => set({ selectedOfferId: offerId }),

      saveGuestOrderRef: (ref) => {
        const existing = get().guestOrders.filter((o) => o.orderId !== ref.orderId);
        set({ guestOrders: [ref, ...existing].slice(0, 20) });
      },
    }),
    {
      name: 'naina-store-cart-v1',
    }
  )
);

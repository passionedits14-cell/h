import React, { useState } from 'react';
import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatINR } from '../lib/format';
import { GarmentVisual } from './GarmentVisual';

export function CartDrawer() {
  const {
    cart,
    cartCount,
    cartSubtotal,
    cartDrawerOpen,
    setCartDrawerOpen,
    updateCartQty,
    removeFromCart,
    appliedCoupon,
    couponDiscount,
    applyCouponCode,
    removeCoupon,
    settings,
    navigate,
  } = useStore();
  const [couponInput, setCouponInput] = useState('');
  const [couponFeedback, setCouponFeedback] = useState<{ ok: boolean; message: string } | null>(
    null
  );

  if (!cartDrawerOpen) return null;

  const shipping =
    cartSubtotal === 0 || cartSubtotal >= settings.freeDeliveryThreshold
      ? 0
      : settings.deliveryFee;
  const finalTotal = Math.max(0, cartSubtotal - couponDiscount + shipping);

  const handleCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    const res = applyCouponCode(couponInput);
    setCouponFeedback(res);
    if (res.ok) setCouponInput('');
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="absolute inset-0 bg-black/45 backdrop-blur-[2px]"
        onClick={() => setCartDrawerOpen(false)}
      />

      <aside className="relative w-full max-w-md bg-[#FAF8F4] h-full flex flex-col border-l border-[#E6E0D6] shadow-2xl">
        <div className="px-6 h-16 border-b border-[#E6E0D6] flex items-center justify-between bg-white">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-4 h-4 text-[#111111]" />
            <h2 className="font-display text-2xl font-semibold text-[#111111]">
              Shopping Bag ({cartCount})
            </h2>
          </div>
          <button
            onClick={() => setCartDrawerOpen(false)}
            className="w-9 h-9 flex items-center justify-center text-[#5C564E] hover:text-[#111111] cursor-pointer"
            aria-label="Close bag"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <ShoppingBag className="w-10 h-10 text-[#C4BCB0] stroke-[1.25] mb-3" />
              <p className="font-display text-2xl text-[#111111] mb-1">Your bag is empty</p>
              <p className="text-sm text-[#5C564E] mb-6 max-w-xs">
                Browse shirts, tees, denim, and festive kurtas curated at our Anantapur store.
              </p>
              <button
                onClick={() => {
                  setCartDrawerOpen(false);
                  navigate('shop', { categoryId: 'all', subcategoryId: 'all' });
                }}
                className="px-6 py-3 bg-[#111111] text-white text-xs font-medium hover:bg-[#C86D1F] transition-colors cursor-pointer"
              >
                Start Shopping
              </button>
            </div>
          ) : (
            cart.map((item) => (
              <div
                key={item.key}
                className="flex gap-4 pb-5 border-b border-[#E6E0D6]"
              >
                <div className="w-20 h-24 shrink-0 bg-[#F4F0E8] overflow-hidden">
                  <GarmentVisual
                    src={item.imageUrl}
                    alt={item.name}
                    colorHex={item.colorHex}
                    className="w-full h-full"
                  />
                </div>
                <div className="flex-1 min-w-0 flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-medium text-[#111111] truncate">{item.name}</p>
                      <button
                        onClick={() => removeFromCart(item.key)}
                        className="text-[#8E867B] hover:text-red-600 transition-colors cursor-pointer"
                        aria-label={`Remove ${item.name}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <p className="text-xs text-[#5C564E] mt-0.5">
                      {item.color} · Size {item.size}
                    </p>
                  </div>

                  <div className="flex items-center justify-between mt-3">
                    <div className="inline-flex items-center border border-[#D8D1C5] bg-white">
                      <button
                        onClick={() => updateCartQty(item.key, item.quantity - 1)}
                        className="w-8 h-8 flex items-center justify-center text-[#111111] hover:bg-[#F4F0E8] cursor-pointer"
                        aria-label="Decrease quantity"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-8 text-center text-xs font-medium tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        onClick={() => updateCartQty(item.key, item.quantity + 1)}
                        className="w-8 h-8 flex items-center justify-center text-[#111111] hover:bg-[#F4F0E8] cursor-pointer"
                        aria-label="Increase quantity"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <span className="text-sm font-semibold tabular-nums">
                      {formatINR(item.unitPrice * item.quantity)}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {cart.length > 0 && (
          <div className="p-6 bg-white border-t border-[#E6E0D6] space-y-4">
            <form onSubmit={handleCoupon} className="flex gap-2">
              <input
                type="text"
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value)}
                placeholder="Coupon code (e.g. VASTRA10)"
                className="flex-1 px-3 py-2 text-xs border border-[#D8D1C5] bg-[#FAF8F4] outline-none focus:border-[#111111] uppercase"
              />
              <button
                type="submit"
                className="px-4 py-2 border border-[#111111] text-xs font-medium text-[#111111] hover:bg-[#111111] hover:text-white transition-colors cursor-pointer"
              >
                Apply
              </button>
            </form>

            {appliedCoupon && (
              <div className="flex items-center justify-between text-xs text-[#C86D1F]">
                <span>Coupon {appliedCoupon.code} applied (-{formatINR(couponDiscount)})</span>
                <button onClick={removeCoupon} className="underline cursor-pointer">
                  Remove
                </button>
              </div>
            )}

            {couponFeedback && !appliedCoupon && (
              <p className={`text-xs ${couponFeedback.ok ? 'text-emerald-700' : 'text-red-600'}`}>
                {couponFeedback.message}
              </p>
            )}

            <div className="space-y-1.5 text-sm border-t border-[#E6E0D6] pt-3">
              <div className="flex justify-between text-[#5C564E]">
                <span>Subtotal</span>
                <span className="tabular-nums">{formatINR(cartSubtotal)}</span>
              </div>
              {couponDiscount > 0 && (
                <div className="flex justify-between text-[#C86D1F]">
                  <span>Discount</span>
                  <span className="tabular-nums">-{formatINR(couponDiscount)}</span>
                </div>
              )}
              <div className="flex justify-between text-[#5C564E]">
                <span>Delivery</span>
                <span className="tabular-nums">{shipping === 0 ? 'Free' : formatINR(shipping)}</span>
              </div>
              <div className="flex justify-between font-semibold text-[#111111] text-base pt-2 border-t border-[#E6E0D6]">
                <span>Total</span>
                <span className="tabular-nums">{formatINR(finalTotal)}</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                onClick={() => {
                  setCartDrawerOpen(false);
                  navigate('cart');
                }}
                className="py-3 border border-[#111111] text-[#111111] text-xs font-medium hover:bg-[#F4F0E8] transition-colors cursor-pointer"
              >
                View Full Bag
              </button>
              <button
                onClick={() => {
                  setCartDrawerOpen(false);
                  navigate('checkout');
                }}
                className="py-3 bg-[#111111] text-white text-xs font-medium hover:bg-[#C86D1F] transition-colors cursor-pointer"
              >
                Order on WhatsApp
              </button>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}

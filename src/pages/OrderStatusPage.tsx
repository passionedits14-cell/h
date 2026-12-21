import React, { useState } from 'react';
import { doc, serverTimestamp, updateDoc } from 'firebase/firestore';
import { CheckCircle2, Copy, MessageCircle, Package, XCircle } from 'lucide-react';
import { GarmentVisual } from '../components/GarmentVisual';
import { useStore } from '../context/StoreContext';
import { db } from '../lib/firebase';
import { formatINR } from '../lib/format';
import type { OrderLineItem } from '../types';

export function OrderStatusPage() {
  const { user, settings, lastOrderId, navigate, refreshUserData, showToast } = useStore();
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  const storageKey = `vastra_order_result_${lastOrderId}`;
  let initialResult: {
    orderId: string;
    total: number;
    savedToAccount?: boolean;
    cancelled?: boolean;
    items: OrderLineItem[];
    message?: string;
    whatsappUrl?: string;
  } | null = null;

  try {
    const raw = sessionStorage.getItem(storageKey);
    if (raw) initialResult = JSON.parse(raw);
  } catch {
    initialResult = null;
  }

  const [cancelled, setCancelled] = useState(Boolean(initialResult?.cancelled));
  const result = initialResult;

  const storeWaDigits = (settings.whatsappNumber || '919000177713').replace(/\D/g, '');
  const activeOrderId = result?.orderId || lastOrderId || '';
  const cancelWhatsAppUrl = activeOrderId
    ? `https://wa.me/${storeWaDigits}?text=${encodeURIComponent(
        `Hello Vastra Cloth Store, please CANCEL my order ${activeOrderId}. Thank you.`
      )}`
    : '';

  const copyMessage = () => {
    if (!result?.message) return;
    void navigator.clipboard?.writeText(result.message);
    showToast('Order summary copied to clipboard.', 'success');
  };

  const handleCancelOrder = async () => {
    setCancelling(true);
    try {
      if (result?.savedToAccount && user && activeOrderId) {
        await updateDoc(doc(db, 'orders', activeOrderId), {
          orderStatus: 'Cancelled',
          updatedAt: serverTimestamp(),
        });
        await refreshUserData();
      }
      if (result) {
        sessionStorage.setItem(storageKey, JSON.stringify({ ...result, cancelled: true }));
      }
      setCancelled(true);
      setConfirmCancel(false);
      showToast(`Order ${activeOrderId || ''} cancelled.`, 'info');
    } catch {
      showToast('Could not cancel order right now. Please contact store on WhatsApp.', 'error');
    } finally {
      setCancelling(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-5 md:px-10 py-10 md:py-14">
      <div className="bg-white border border-[#E6E0D6] p-8 md:p-10">
        <div className="flex items-center gap-3 mb-5">
          {cancelled ? (
            <XCircle className="w-8 h-8 text-red-700 shrink-0" />
          ) : (
            <CheckCircle2 className="w-8 h-8 text-[#C86D1F] shrink-0" />
          )}
          <div>
            <p className={`text-xs font-medium ${cancelled ? 'text-red-700' : 'text-[#5C564E]'}`}>
              {cancelled ? 'Order Cancelled' : 'Order Ready'}
            </p>
            <h1 className="font-display text-3xl md:text-4xl font-semibold text-[#111111]">
              {activeOrderId || 'Order Confirmation'}
            </h1>
          </div>
        </div>

        {cancelled ? (
          <div className="mb-8 p-6 bg-red-50 border border-red-200 space-y-4">
            <p className="text-sm text-red-900 leading-relaxed">
              This order has been cancelled. If you already sent the message on WhatsApp, tap below
              to let Vastra Cloth Store know right away.
            </p>
            {cancelWhatsAppUrl && (
              <a
                href={cancelWhatsAppUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-3 bg-[#111111] text-white text-xs font-semibold hover:bg-[#C86D1F] transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                Notify Cancellation on WhatsApp
              </a>
            )}
          </div>
        ) : (
          <div className="mb-8 p-6 bg-[#FAF8F4] border border-[#E6E0D6] space-y-4">
            <p className="text-sm text-[#111111] leading-relaxed">
              Tap below to send your complete order — including sizes, colours, prices, delivery
              address, and product photo links — straight to Vastra Cloth Store on WhatsApp
              (+{storeWaDigits}).
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              {result?.whatsappUrl && (
                <a
                  href={result.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-6 py-3.5 bg-[#111111] text-white text-xs font-semibold hover:bg-[#C86D1F] transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  Send Order on WhatsApp
                </a>
              )}
              {result?.message && (
                <button
                  type="button"
                  onClick={copyMessage}
                  className="inline-flex items-center gap-2 px-5 py-3.5 border border-[#111111] text-[#111111] text-xs font-medium hover:bg-[#F4F0E8] transition-colors cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  Copy Order Message
                </button>
              )}
            </div>
          </div>
        )}

        {result?.items && (
          <div className="border-t border-[#E6E0D6] pt-6 mb-8 space-y-4">
            <h2 className="text-xs font-semibold text-[#111111] flex items-center gap-2">
              <Package className="w-4 h-4 text-[#C86D1F]" />
              Ordered Items
            </h2>
            {result.items.map((item, idx) => (
              <div key={`${item.productId}-${idx}`} className="flex items-center gap-4 text-xs">
                <div className="w-12 h-16 shrink-0 bg-[#F4F0E8] overflow-hidden">
                  <GarmentVisual src={item.imageUrl} alt={item.name} className="w-full h-full" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-[#111111] truncate">{item.name}</p>
                  <p className="text-[#5C564E]">
                    {item.color} · Size {item.size} · Qty {item.quantity}
                  </p>
                </div>
                <span className="font-semibold tabular-nums">
                  {formatINR(item.unitPrice * item.quantity)}
                </span>
              </div>
            ))}
            <div className="flex justify-between text-base font-semibold text-[#111111] pt-3 border-t border-[#E6E0D6]">
              <span>Total</span>
              <span className="tabular-nums">{formatINR(result.total)}</span>
            </div>
          </div>
        )}

        {!cancelled && confirmCancel && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <p className="text-red-900 font-medium">
              Are you sure you want to cancel order {activeOrderId}?
            </p>
            <div className="flex gap-2 shrink-0">
              <button
                type="button"
                disabled={cancelling}
                onClick={() => void handleCancelOrder()}
                className="px-4 py-2 bg-red-700 text-white font-semibold hover:bg-red-800 cursor-pointer disabled:opacity-50"
              >
                {cancelling ? 'Cancelling...' : 'Yes, Cancel Order'}
              </button>
              <button
                type="button"
                onClick={() => setConfirmCancel(false)}
                className="px-4 py-2 border border-[#D8D1C5] bg-white text-[#111111] hover:border-[#111111] cursor-pointer"
              >
                Keep Order
              </button>
            </div>
          </div>
        )}

        <div className="flex flex-wrap gap-3">
          {result?.savedToAccount && (
            <button
              onClick={() => navigate('orders')}
              className="px-6 py-3 border border-[#111111] text-xs font-medium text-[#111111] hover:bg-[#111111] hover:text-white transition-colors cursor-pointer"
            >
              Track in My Orders
            </button>
          )}
          <button
            onClick={() => navigate('home')}
            className="px-6 py-3 bg-[#111111] text-white text-xs font-medium hover:bg-[#C86D1F] transition-colors cursor-pointer"
          >
            Continue Shopping
          </button>
          {!cancelled && !confirmCancel && activeOrderId && (
            <button
              type="button"
              onClick={() => setConfirmCancel(true)}
              className="inline-flex items-center gap-1.5 px-5 py-3 border border-red-300 text-red-700 text-xs font-medium hover:bg-red-50 transition-colors cursor-pointer"
            >
              <XCircle className="w-3.5 h-3.5" />
              Cancel Order
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

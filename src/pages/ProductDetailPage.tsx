import React, { useMemo, useState } from 'react';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import {
  ChevronLeft,
  MessageCircle,
  Minus,
  Plus,
  ShoppingBag,
  Star,
  X,
  ZoomIn,
} from 'lucide-react';
import { GarmentVisual } from '../components/GarmentVisual';
import { ProductCard } from '../components/ProductCard';
import { useStore } from '../context/StoreContext';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { formatINR, getProductImageForColor, getStockFor } from '../lib/format';
import type { GarmentSize } from '../types';

export function ProductDetailPage() {
  const {
    products,
    categories,
    subcategories,
    selectedProductId,
    navigate,
    goBack,
    addToCart,
    openQuickWhatsAppOrder,
    reviews,
    user,
    setAuthModalOpen,
    refreshCatalog,
    showToast,
  } = useStore();

  const product = products.find((p) => p.id === selectedProductId) || products[0];
  const [selectedColor, setSelectedColor] = useState<string>(product.colors[0]?.name || '');
  const [selectedSize, setSelectedSize] = useState<GarmentSize>(product.sizes[1] || product.sizes[0]);
  const [activeImageIdx, setActiveImageIdx] = useState<number>(0);
  const [qty, setQty] = useState<number>(1);
  const [zoomOpen, setZoomOpen] = useState(false);

  const [revRating, setRevRating] = useState(5);
  const [revComment, setRevComment] = useState('');
  const [revBusy, setRevBusy] = useState(false);

  // Sync defaults when navigating between products
  const activeColorName = product.colors.some((c) => c.name === selectedColor)
    ? selectedColor
    : product.colors[0]?.name || '';
  const activeColor =
    product.colors.find((c) => c.name === activeColorName) || product.colors[0];

  const galleryImages = useMemo(() => {
    const imgs: string[] = [];
    const colorImg = getProductImageForColor(product, activeColorName);
    if (colorImg) imgs.push(colorImg);
    product.images.forEach((img) => {
      if (img && !imgs.includes(img)) imgs.push(img);
    });
    return imgs.length > 0 ? imgs : [''];
  }, [product, activeColorName]);

  const currentImg = galleryImages[Math.min(activeImageIdx, galleryImages.length - 1)];
  const stockForSelection = getStockFor(product, activeColorName, selectedSize);
  const category = categories.find((c) => c.id === product.categoryId);
  const subcategory = subcategories.find((s) => s.id === product.subcategoryId);

  const productReviews = useMemo(
    () => reviews.filter((r) => r.productId === product.id),
    [reviews, product.id]
  );

  const related = useMemo(
    () =>
      products
        .filter((p) => p.subcategoryId === product.subcategoryId && p.id !== product.id)
        .slice(0, 4),
    [products, product]
  );

  const handleAdd = (buyNow = false) => {
    const ok = addToCart(product, activeColorName, selectedSize, qty);
    if (ok && buyNow) {
      navigate('checkout');
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      setAuthModalOpen(true);
      return;
    }
    if (revComment.trim().length < 3) return;
    setRevBusy(true);
    try {
      await addDoc(collection(db, 'reviews'), {
        ownerId: user.uid,
        authorName: user.displayName || user.email?.split('@')[0] || 'Customer',
        productId: product.id,
        rating: revRating,
        comment: revComment.trim().slice(0, 600),
        verified: false,
        createdAt: serverTimestamp(),
      });
      setRevComment('');
      showToast('Review submitted. Thank you!', 'success');
      await refreshCatalog();
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'reviews');
    } finally {
      setRevBusy(false);
    }
  };

  const openDirectWhatsApp = () => {
    openQuickWhatsAppOrder({
      product,
      colorName: activeColorName,
      size: selectedSize,
      quantity: qty,
    });
  };

  return (
    <div className="max-w-[1440px] mx-auto px-5 md:px-10 py-8 md:py-12">
      <button
        type="button"
        onClick={goBack}
        className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#D8D1C5] bg-white text-xs font-medium text-[#111111] hover:border-[#111111] hover:bg-[#F4F0E8] transition-colors mb-6 cursor-pointer"
      >
        <ChevronLeft className="w-4 h-4" />
        Back to {subcategory?.name || category?.name || 'Shop'}
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
        {/* Left: Product Image Gallery */}
        <div className="lg:col-span-7 space-y-4">
          <div className="relative aspect-[3/4] max-h-[720px] w-full bg-[#F4F0E8] overflow-hidden group">
            <GarmentVisual
              src={currentImg}
              alt={product.name}
              colorHex={activeColor?.hex}
              className="w-full h-full"
              imgClassName="object-cover object-top group-hover:scale-[1.03] transition-transform duration-500"
            />
            <button
              onClick={() => setZoomOpen(true)}
              className="absolute bottom-4 left-4 inline-flex items-center gap-1.5 px-3 py-2 bg-white/90 backdrop-blur-sm text-xs font-medium text-[#111111] hover:bg-white transition-colors cursor-pointer"
              aria-label="Zoom product image"
            >
              <ZoomIn className="w-3.5 h-3.5" />
              Zoom
            </button>
          </div>

          <div className="flex gap-3 overflow-x-auto no-scrollbar">
            {galleryImages.map((img, i) => (
              <button
                key={`${img}-${i}`}
                onClick={() => setActiveImageIdx(i)}
                className={`w-20 h-24 shrink-0 overflow-hidden border transition-colors cursor-pointer ${
                  activeImageIdx === i ? 'border-[#111111]' : 'border-[#E6E0D6] opacity-75 hover:opacity-100'
                }`}
              >
                <GarmentVisual src={img} alt={`${product.name} view ${i + 1}`} className="w-full h-full" />
              </button>
            ))}
          </div>
        </div>

        {/* Right: Contiguous Purchase Module */}
        <div className="lg:col-span-5 lg:sticky lg:top-24 bg-white border border-[#E6E0D6] p-7 md:p-8">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#5C564E] mb-2">
            <span>{category?.name}</span>
            <span aria-hidden="true">·</span>
            <span>{subcategory?.name}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{product.id}</span>
          </div>

          <h1 className="font-display text-3xl md:text-4xl font-semibold text-[#111111] mb-3">
            {product.name}
          </h1>

          <div className="flex items-baseline gap-3 mb-4 tabular-nums">
            <span className="text-2xl font-semibold text-[#111111]">
              {formatINR(product.sellingPrice)}
            </span>
            {product.originalPrice > product.sellingPrice && (
              <span className="text-base text-[#8E867B] line-through">
                {formatINR(product.originalPrice)}
              </span>
            )}
            {product.discountPercent > 0 && (
              <span className="text-xs font-semibold text-[#C86D1F]">
                Save {product.discountPercent}%
              </span>
            )}
          </div>

          {product.isDemoInventory && (
            <p className="text-[11px] text-[#5C564E] bg-[#FAF8F4] border border-[#E6E0D6] px-3 py-2 mb-5">
              Demo inventory item — owner can replace photographs and verify final store stock inside
              the Owner Dashboard.
            </p>
          )}

          {/* Colour Selection */}
          <div className="mb-6">
            <p className="text-xs font-medium text-[#111111] mb-2.5">
              Colour: <span className="text-[#5C564E] font-normal">{activeColorName}</span>
            </p>
            <div className="flex flex-wrap gap-2.5">
              {product.colors.map((color) => (
                <button
                  key={color.name}
                  type="button"
                  onClick={() => {
                    setSelectedColor(color.name);
                    setActiveImageIdx(0);
                    setQty(1);
                  }}
                  className={`inline-flex items-center gap-2 px-3 py-2 border text-xs transition-colors cursor-pointer ${
                    activeColorName === color.name
                      ? 'border-[#111111] bg-[#FAF8F4] font-medium text-[#111111]'
                      : 'border-[#E6E0D6] text-[#5C564E] hover:border-[#111111]'
                  }`}
                >
                  <span
                    className="w-3.5 h-3.5 rounded-full border border-black/15"
                    style={{ backgroundColor: color.hex }}
                  />
                  {color.name}
                </button>
              ))}
            </div>
          </div>

          {/* Size Selection with Real-Time Per-Size Stock */}
          <div className="mb-6">
            <div className="flex items-center justify-between mb-2.5">
              <p className="text-xs font-medium text-[#111111]">
                Size: <span className="text-[#5C564E] font-normal">{selectedSize}</span>
              </p>
              <span
                className={`text-xs font-medium tabular-nums ${
                  stockForSelection === 0
                    ? 'text-red-700'
                    : stockForSelection <= 3
                    ? 'text-[#C86D1F]'
                    : 'text-emerald-700'
                }`}
              >
                {stockForSelection === 0
                  ? 'Out of stock'
                  : stockForSelection <= 3
                  ? `Only ${stockForSelection} left`
                  : `${stockForSelection} in stock`}
              </span>
            </div>

            <div className="grid grid-cols-5 gap-2">
              {product.sizes.map((size) => {
                const szStock = getStockFor(product, activeColorName, size);
                const disabled = szStock === 0 || product.isSoldOut;
                return (
                  <button
                    key={size}
                    type="button"
                    onClick={() => {
                      setSelectedSize(size);
                      setQty(1);
                    }}
                    className={`py-2.5 border text-xs font-medium transition-colors cursor-pointer flex flex-col items-center ${
                      selectedSize === size
                        ? 'bg-[#111111] text-white border-[#111111]'
                        : disabled
                        ? 'bg-[#F4F0E8] text-[#A8A095] border-[#E6E0D6] line-through'
                        : 'bg-white text-[#111111] border-[#D8D1C5] hover:border-[#111111]'
                    }`}
                  >
                    <span>{size}</span>
                    <span
                      className={`text-[10px] tabular-nums mt-0.5 ${
                        selectedSize === size ? 'text-white/75' : 'text-[#8E867B]'
                      }`}
                    >
                      {szStock}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quantity & Primary Actions */}
          <div className="flex items-center gap-3 mb-4">
            <div className="inline-flex items-center border border-[#D8D1C5] bg-[#FAF8F4]">
              <button
                type="button"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="w-10 h-11 flex items-center justify-center cursor-pointer hover:bg-[#EAE3D5]"
                aria-label="Decrease quantity"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span className="w-10 text-center text-sm font-medium tabular-nums">{qty}</span>
              <button
                type="button"
                onClick={() => setQty((q) => Math.min(Math.max(1, stockForSelection), q + 1))}
                className="w-10 h-11 flex items-center justify-center cursor-pointer hover:bg-[#EAE3D5]"
                aria-label="Increase quantity"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>

            <button
              type="button"
              disabled={stockForSelection === 0 || product.isSoldOut}
              onClick={() => handleAdd(false)}
              className="flex-1 h-11 bg-[#111111] text-white text-xs font-semibold hover:bg-[#C86D1F] transition-colors inline-flex items-center justify-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4" />
              {stockForSelection === 0 || product.isSoldOut ? 'Out of Stock' : 'Add to Bag'}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-6">
            <button
              type="button"
              disabled={stockForSelection === 0 || product.isSoldOut}
              onClick={openDirectWhatsApp}
              className="h-11 bg-[#C86D1F] text-white text-xs font-semibold hover:bg-[#111111] transition-colors inline-flex items-center justify-center gap-1.5 disabled:opacity-40 cursor-pointer"
            >
              <MessageCircle className="w-4 h-4" />
              Order on WhatsApp
            </button>
            <button
              type="button"
              disabled={stockForSelection === 0 || product.isSoldOut}
              onClick={() => handleAdd(true)}
              className="h-11 border border-[#111111] text-[#111111] text-xs font-semibold hover:bg-[#111111] hover:text-white transition-colors disabled:opacity-40 cursor-pointer"
            >
              Order Bag on WhatsApp
            </button>
          </div>

          {/* Product Details */}
          <div className="border-t border-[#E6E0D6] pt-5 space-y-3 text-xs text-[#5C564E] leading-relaxed">
            <p className="text-[#111111]">{product.description}</p>
            {product.fabric && (
              <p>
                <span className="font-semibold text-[#111111]">Fabric:</span> {product.fabric}
              </p>
            )}
            {product.fit && (
              <p>
                <span className="font-semibold text-[#111111]">Fit:</span> {product.fit}
              </p>
            )}
            {product.care && (
              <p>
                <span className="font-semibold text-[#111111]">Care:</span> {product.care}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Reviews Section */}
      <section className="mt-16 pt-12 border-t border-[#E6E0D6] grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-7">
          <h2 className="font-display text-3xl font-semibold text-[#111111] mb-6">
            Customer Reviews ({productReviews.length})
          </h2>
          {productReviews.length === 0 ? (
            <p className="text-sm text-[#5C564E]">Be the first to review this style.</p>
          ) : (
            <div className="space-y-4">
              {productReviews.map((rev) => (
                <div key={rev.id} className="bg-white border border-[#E6E0D6] p-5">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium text-[#111111]">{rev.authorName}</span>
                    <div className="flex gap-0.5">
                      {Array.from({ length: rev.rating }).map((_, i) => (
                        <Star key={i} className="w-3.5 h-3.5 fill-[#E3A018] text-[#E3A018]" />
                      ))}
                    </div>
                  </div>
                  <p className="text-xs text-[#5C564E] leading-relaxed">{rev.comment}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 bg-white border border-[#E6E0D6] p-6">
          <h3 className="font-display text-2xl font-semibold text-[#111111] mb-3">
            Write a Review
          </h3>
          <form onSubmit={handleReviewSubmit} className="space-y-3">
            <div className="flex items-center gap-1.5">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setRevRating(n)}
                  className="cursor-pointer"
                  aria-label={`Rate ${n} stars`}
                >
                  <Star
                    className={`w-5 h-5 ${
                      n <= revRating ? 'fill-[#E3A018] text-[#E3A018]' : 'text-[#D8D1C5]'
                    }`}
                  />
                </button>
              ))}
            </div>
            <textarea
              required
              rows={3}
              value={revComment}
              onChange={(e) => setRevComment(e.target.value)}
              placeholder="Share fit, fabric, and sizing feedback..."
              className="w-full p-3 text-xs border border-[#D8D1C5] bg-[#FAF8F4] outline-none focus:border-[#111111]"
            />
            <button
              type="submit"
              disabled={revBusy}
              className="px-5 py-2.5 bg-[#111111] text-white text-xs font-medium hover:bg-[#C86D1F] transition-colors cursor-pointer"
            >
              {user ? (revBusy ? 'Submitting...' : 'Post Review') : 'Sign in to Review'}
            </button>
          </form>
        </div>
      </section>

      {/* Related Products */}
      {related.length > 0 && (
        <section className="mt-16 pt-12 border-t border-[#E6E0D6]">
          <h2 className="font-display text-3xl font-semibold text-[#111111] mb-8">
            More from {subcategory?.name}
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-5 md:gap-7">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {/* Fullscreen Zoom Lightbox */}
      {zoomOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/88 flex items-center justify-center p-4"
          onClick={() => setZoomOpen(false)}
        >
          <button
            className="absolute top-5 right-5 w-10 h-10 bg-white/10 text-white flex items-center justify-center cursor-pointer"
            aria-label="Close zoom"
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={currentImg}
            alt={product.name}
            referrerPolicy="no-referrer"
            className="max-h-[90vh] max-w-[90vw] object-contain"
          />
        </div>
      )}
    </div>
  );
}

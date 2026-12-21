import React, { useState } from 'react';
import { MessageCircle } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatINR, getProductImageForColor, getTotalProductStock } from '../lib/format';
import type { ProductRecord } from '../types';
import { GarmentVisual } from './GarmentVisual';

interface ProductCardProps {
  product: ProductRecord;
}

export function ProductCard({ product }: ProductCardProps) {
  const { navigate, categories, openQuickWhatsAppOrder } = useStore();
  const [selectedColor, setSelectedColor] = useState(product.colors[0]?.name || '');
  const activeColor =
    product.colors.find((c) => c.name === selectedColor) || product.colors[0];
  const totalStock = getTotalProductStock(product);
  const categoryName = categories.find((c) => c.id === product.categoryId)?.name || 'Collection';

  const statusText = product.isSoldOut || totalStock === 0
    ? 'Out of stock'
    : product.isNewArrival
    ? 'New'
    : product.discountPercent >= 25
    ? `${product.discountPercent}% off`
    : null;

  return (
    <article className="group flex flex-col">
      <button
        onClick={() => navigate('product', { productId: product.id })}
        className="block w-full text-left cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C86D1F]"
      >
        <div className="relative aspect-[3/4] w-full overflow-hidden bg-[#F4F0E8] mb-3.5">
          <GarmentVisual
            src={getProductImageForColor(product, activeColor?.name)}
            alt={product.name}
            colorHex={activeColor?.hex}
            illustrationType={product.illustrationType}
            pattern={product.pattern}
            className="w-full h-full"
            imgClassName="object-cover object-top group-hover:scale-[1.03] transition-transform duration-500 ease-out"
          />
          {statusText && (
            <span className="absolute top-3 left-3 text-[11px] font-medium tracking-wide text-[#111111] bg-white/92 backdrop-blur-sm px-2.5 py-1">
              {statusText}
            </span>
          )}
        </div>
      </button>

      <div className="flex flex-col flex-1">
        <div className="flex items-center justify-between gap-2 text-[11px] text-[#5C564E] mb-1">
          <span className="truncate">{categoryName}</span>
          {product.isDemoInventory && (
            <span className="shrink-0 text-[#8E867B]">Demo</span>
          )}
        </div>

        <button
          onClick={() => navigate('product', { productId: product.id })}
          className="text-left text-[14px] md:text-[15px] font-medium text-[#111111] group-hover:text-[#C86D1F] transition-colors line-clamp-1 mb-1.5 cursor-pointer"
        >
          {product.name}
        </button>

        <div className="flex items-baseline gap-2 mb-2.5 tabular-nums">
          <span className="text-[14px] font-semibold text-[#111111]">
            {formatINR(product.sellingPrice)}
          </span>
          {product.originalPrice > product.sellingPrice && (
            <span className="text-[12px] text-[#8E867B] line-through">
              {formatINR(product.originalPrice)}
            </span>
          )}
          {product.discountPercent > 0 && (
            <span className="text-[11px] font-medium text-[#C86D1F]">
              {product.discountPercent}% off
            </span>
          )}
        </div>

        <div className="mt-auto flex items-center gap-1.5 mb-3">
          {product.colors.slice(0, 4).map((color) => (
            <button
              key={color.name}
              type="button"
              onClick={() => setSelectedColor(color.name)}
              title={color.name}
              aria-label={`Select colour ${color.name}`}
              className={`w-4 h-4 rounded-full transition-transform cursor-pointer border ${
                activeColor?.name === color.name
                  ? 'border-[#111111] scale-110 ring-1 ring-offset-1 ring-[#111111]'
                  : 'border-[#D1C9BC] hover:scale-105'
              }`}
              style={{ backgroundColor: color.hex }}
            />
          ))}
        </div>

        <button
          type="button"
          disabled={product.isSoldOut || totalStock === 0}
          onClick={() =>
            openQuickWhatsAppOrder({
              product,
              colorName: activeColor?.name,
            })
          }
          className="w-full py-2.5 bg-[#111111] text-white text-[11px] font-semibold tracking-wide hover:bg-[#C86D1F] transition-colors inline-flex items-center justify-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
        >
          <MessageCircle className="w-3.5 h-3.5 shrink-0" />
          {product.isSoldOut || totalStock === 0 ? 'Out of Stock' : 'Order on WhatsApp'}
        </button>
      </div>
    </article>
  );
}

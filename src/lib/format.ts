import type { CartItem, GarmentSize, ProductRecord } from '../types';

export function formatINR(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}

export function getStockFor(
  product: ProductRecord,
  colorName: string,
  size: GarmentSize
): number {
  if (product.isSoldOut) return 0;
  const colorMap = product.stockByColorSize?.[colorName];
  if (!colorMap) return 0;
  return Math.max(0, Number(colorMap[size] ?? 0));
}

export function getTotalProductStock(product: ProductRecord): number {
  if (product.isSoldOut) return 0;
  let total = 0;
  for (const color of product.colors) {
    const colorMap = product.stockByColorSize?.[color.name];
    if (!colorMap) continue;
    for (const sz of product.sizes) {
      total += Math.max(0, Number(colorMap[sz] ?? 0));
    }
  }
  return total;
}

export function getProductImageForColor(product: ProductRecord, colorName?: string): string {
  if (colorName) {
    const match = product.colors.find((c) => c.name === colorName);
    if (match?.imageUrl) return match.imageUrl;
  }
  return product.images?.[0] || '';
}

export function cartKey(productId: string, color: string, size: GarmentSize): string {
  return `${productId}::${color}::${size}`;
}

export function calculateCartSubtotal(items: CartItem[]): number {
  return items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
}

export function sanitizeImageUrl(url: string): string {
  const trimmed = (url || '').trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/')) return trimmed;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (/^data:image\/(jpeg|jpg|png|webp);base64,/i.test(trimmed)) return trimmed;
  return '';
}

export function formatDateShort(ts: unknown): string {
  if (!ts) return 'Just now';
  if (typeof ts === 'object' && ts !== null && 'toDate' in ts && typeof (ts as { toDate: () => Date }).toDate === 'function') {
    return (ts as { toDate: () => Date }).toDate().toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  }
  if (ts instanceof Date) {
    return ts.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  }
  return String(ts);
}

import React, { useMemo, useState } from 'react';
import { SlidersHorizontal, X } from 'lucide-react';
import { ProductCard } from '../components/ProductCard';
import { useStore } from '../context/StoreContext';
import { getTotalProductStock } from '../lib/format';

export function ShopPage() {
  const {
    categories,
    subcategories,
    products,
    selectedCategoryId,
    selectedSubcategoryId,
    searchQuery,
    setSearchQuery,
    navigate,
  } = useStore();

  const [sortBy, setSortBy] = useState<'featured' | 'price-asc' | 'price-desc' | 'discount'>('featured');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [visibleCount, setVisibleCount] = useState(24);

  const activeCategory = categories.find((c) => c.id === selectedCategoryId);
  const visibleSubcategories = useMemo(() => {
    if (selectedCategoryId === 'all' || selectedCategoryId === 'new-arrivals' || selectedCategoryId === 'offers') {
      return [];
    }
    return subcategories.filter((s) => s.categoryId === selectedCategoryId);
  }, [subcategories, selectedCategoryId]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    let list = products.filter((p) => {
      if (selectedCategoryId === 'new-arrivals' && !p.isNewArrival) return false;
      if (selectedCategoryId === 'offers' && p.discountPercent < 20) return false;
      if (
        selectedCategoryId !== 'all' &&
        selectedCategoryId !== 'new-arrivals' &&
        selectedCategoryId !== 'offers' &&
        p.categoryId !== selectedCategoryId
      ) {
        return false;
      }
      if (selectedSubcategoryId !== 'all' && p.subcategoryId !== selectedSubcategoryId) {
        return false;
      }
      if (inStockOnly && getTotalProductStock(p) === 0) return false;
      if (q) {
        const hay = `${p.name} ${p.sku} ${p.description} ${p.categoryId} ${p.subcategoryId}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === 'price-asc') list = [...list].sort((a, b) => a.sellingPrice - b.sellingPrice);
    if (sortBy === 'price-desc') list = [...list].sort((a, b) => b.sellingPrice - a.sellingPrice);
    if (sortBy === 'discount') list = [...list].sort((a, b) => b.discountPercent - a.discountPercent);
    return list;
  }, [products, selectedCategoryId, selectedSubcategoryId, inStockOnly, searchQuery, sortBy]);

  const displayed = filteredProducts.slice(0, visibleCount);

  return (
    <div className="max-w-[1440px] mx-auto px-5 md:px-10 py-10 md:py-14">
      {/* Page heading */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#E6E0D6] mb-6">
        <div>
          <p className="text-xs text-[#C86D1F] font-medium mb-1">
            Vastra Catalog · {filteredProducts.length} Styles
          </p>
          <h1 className="font-display text-4xl md:text-5xl font-semibold text-[#111111]">
            {activeCategory ? activeCategory.name : 'All Products'}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-[#F4F0E8] border border-[#E6E0D6] text-xs text-[#111111] cursor-pointer"
            >
              Search: “{searchQuery}” <X className="w-3.5 h-3.5" />
            </button>
          )}
          <label className="inline-flex items-center gap-2 text-xs text-[#5C564E] cursor-pointer">
            <input
              type="checkbox"
              checked={inStockOnly}
              onChange={(e) => setInStockOnly(e.target.checked)}
              className="accent-[#C86D1F]"
            />
            In Stock Only
          </label>
          <div className="inline-flex items-center gap-2 border border-[#D8D1C5] bg-white px-3 py-2">
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#5C564E]" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              className="text-xs bg-transparent outline-none text-[#111111] cursor-pointer"
              aria-label="Sort products"
            >
              <option value="featured">Sort: Featured</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="discount">Highest Discount</option>
            </select>
          </div>
        </div>
      </div>

      {/* Main Category Filter Strip */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-3 mb-3">
        <button
          onClick={() => {
            setVisibleCount(24);
            navigate('shop', { categoryId: 'all', subcategoryId: 'all' });
          }}
          className={`px-4 py-2 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer border ${
            selectedCategoryId === 'all'
              ? 'bg-[#111111] text-white border-[#111111]'
              : 'bg-white text-[#5C564E] border-[#E6E0D6] hover:border-[#111111] hover:text-[#111111]'
          }`}
        >
          All
        </button>
        {categories.map((cat) => (
          <button
            key={cat.id}
            onClick={() => {
              setVisibleCount(24);
              navigate('shop', { categoryId: cat.id, subcategoryId: 'all' });
            }}
            className={`px-4 py-2 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer border ${
              selectedCategoryId === cat.id
                ? 'bg-[#111111] text-white border-[#111111]'
                : 'bg-white text-[#5C564E] border-[#E6E0D6] hover:border-[#111111] hover:text-[#111111]'
            }`}
          >
            {cat.name}
          </button>
        ))}
      </div>

      {/* Automatic Subcategory Filter Strip */}
      {visibleSubcategories.length > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-4 mb-6 border-b border-[#E6E0D6]/70">
          <button
            onClick={() => {
              setVisibleCount(24);
              navigate('shop', { categoryId: selectedCategoryId, subcategoryId: 'all' });
            }}
            className={`px-3 py-1.5 text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              selectedSubcategoryId === 'all'
                ? 'text-[#C86D1F] underline underline-offset-4'
                : 'text-[#5C564E] hover:text-[#111111]'
            }`}
          >
            All {activeCategory?.name}
          </button>
          {visibleSubcategories.map((sub) => (
            <button
              key={sub.id}
              onClick={() => {
                setVisibleCount(24);
                navigate('shop', { categoryId: selectedCategoryId, subcategoryId: sub.id });
              }}
              className={`px-3 py-1.5 text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                selectedSubcategoryId === sub.id
                  ? 'text-[#C86D1F] underline underline-offset-4'
                  : 'text-[#5C564E] hover:text-[#111111]'
              }`}
            >
              {sub.name}
            </button>
          ))}
        </div>
      )}

      {/* Demo notice */}
      <p className="text-[11px] text-[#8E867B] mb-6">
        Sample demo catalog shown with studio placeholder photography until the store owner uploads
        actual store photographs.
      </p>

      {/* Grid */}
      {displayed.length === 0 ? (
        <div className="py-20 text-center bg-white border border-[#E6E0D6]">
          <p className="font-display text-3xl text-[#111111] mb-2">No matching items</p>
          <p className="text-sm text-[#5C564E] mb-6">Try clearing your search or selecting another category.</p>
          <button
            onClick={() => {
              setSearchQuery('');
              setInStockOnly(false);
              navigate('shop', { categoryId: 'all', subcategoryId: 'all' });
            }}
            className="px-6 py-3 bg-[#111111] text-white text-xs font-medium hover:bg-[#C86D1F] transition-colors cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5 md:gap-7">
          {displayed.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}

      {visibleCount < filteredProducts.length && (
        <div className="mt-12 flex flex-col items-center gap-3">
          <p className="text-xs text-[#5C564E] tabular-nums">
            Showing {displayed.length} of {filteredProducts.length} styles
          </p>
          <button
            onClick={() => setVisibleCount((prev) => prev + 24)}
            className="px-8 py-3 border border-[#111111] text-xs font-medium text-[#111111] hover:bg-[#111111] hover:text-white transition-colors cursor-pointer"
          >
            Load More Styles
          </button>
        </div>
      )}
    </div>
  );
}

import React, { useState } from 'react';
import { Menu, Search, ShoppingBag, User, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export function Header() {
  const {
    view,
    navigate,
    cartCount,
    setCartDrawerOpen,
    searchQuery,
    setSearchQuery,
    user,
    isAdmin,
    setAuthModalOpen,
  } = useStore();
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchOpen(false);
    navigate('shop', { categoryId: 'all', subcategoryId: 'all' });
  };

  const navItems: Array<{ label: string; active: boolean; onClick: () => void }> = [
    {
      label: 'Shop',
      active: view === 'shop' || view === 'product',
      onClick: () => navigate('shop', { categoryId: 'all', subcategoryId: 'all' }),
    },
    {
      label: 'Categories',
      active: view === 'categories',
      onClick: () => navigate('categories'),
    },
    {
      label: 'New Arrivals',
      active: false,
      onClick: () => navigate('shop', { categoryId: 'new-arrivals', subcategoryId: 'all' }),
    },
    {
      label: 'Offers',
      active: view === 'offers',
      onClick: () => navigate('offers'),
    },
    {
      label: 'Visit Store',
      active: view === 'contact' || view === 'about',
      onClick: () => navigate('contact'),
    },
  ];

  return (
    <header className="sticky top-0 z-40 bg-[#FAF8F4]/95 backdrop-blur-md border-b border-[#E6E0D6]">
      <div className="max-w-[1440px] mx-auto px-5 md:px-10 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-element display wordmark */}
        <button
          onClick={() => navigate('home')}
          className="font-display text-2xl md:text-[26px] font-semibold tracking-tight text-[#111111] whitespace-nowrap shrink-0 cursor-pointer"
          aria-label="Vastra Cloth Store home"
        >
          Vastra
        </button>

        {/* Zone 2: 5 concise single-line navigation links */}
        <nav className="hidden lg:flex items-center gap-7 text-[13px] font-medium text-[#5C564E]">
          {navItems.map((item) => (
            <button
              key={item.label}
              onClick={item.onClick}
              className={`relative py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer hover:text-[#111111] ${
                item.active
                  ? 'text-[#111111] after:content-[""] after:absolute after:left-0 after:right-0 after:bottom-0 after:h-[1.5px] after:bg-[#C86D1F]'
                  : ''
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>

        {/* Zone 3: Minimal utility & primary bag control */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <button
            onClick={() => setSearchOpen((prev) => !prev)}
            className="w-10 h-10 flex items-center justify-center text-[#111111] hover:text-[#C86D1F] transition-colors cursor-pointer"
            aria-label="Search products"
          >
            {searchOpen ? <X className="w-[18px] h-[18px]" /> : <Search className="w-[18px] h-[18px]" />}
          </button>

          <button
            onClick={() => {
              if (isAdmin) {
                navigate('admin');
              } else if (user) {
                navigate('account');
              } else {
                setAuthModalOpen(true);
              }
            }}
            className="w-10 h-10 flex items-center justify-center text-[#111111] hover:text-[#C86D1F] transition-colors cursor-pointer"
            aria-label={isAdmin ? 'Admin dashboard' : user ? 'My account' : 'Sign in'}
            title={isAdmin ? 'Owner Dashboard' : user ? 'My Account' : 'Sign In'}
          >
            <User className="w-[18px] h-[18px]" />
          </button>

          <button
            onClick={() => setCartDrawerOpen(true)}
            className="h-10 px-4 bg-[#111111] text-white text-[12px] font-medium flex items-center gap-2 hover:bg-[#C86D1F] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            aria-label="Open shopping bag"
          >
            <ShoppingBag className="w-4 h-4" />
            <span className="tabular-nums">Bag ({cartCount})</span>
          </button>

          <button
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="lg:hidden w-10 h-10 flex items-center justify-center text-[#111111] cursor-pointer"
            aria-label="Toggle menu"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Expandable Search Bar */}
      {searchOpen && (
        <div className="border-t border-[#E6E0D6] bg-white">
          <form onSubmit={submitSearch} className="max-w-[1440px] mx-auto px-5 md:px-10 py-3.5 flex items-center gap-3">
            <Search className="w-4 h-4 text-[#5C564E] shrink-0" />
            <input
              type="search"
              autoFocus
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search checks shirts, oversized tees, selvedge jeans, festive kurtas..."
              className="w-full text-sm bg-transparent outline-none text-[#111111] placeholder:text-[#8E867B]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="text-xs text-[#5C564E] hover:text-[#111111] whitespace-nowrap cursor-pointer"
              >
                Clear
              </button>
            )}
            <button
              type="submit"
              className="px-4 py-2 bg-[#111111] text-white text-xs font-medium hover:bg-[#C86D1F] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Search
            </button>
          </form>
        </div>
      )}

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-[#E6E0D6] bg-[#FAF8F4] px-5 py-4 space-y-1">
          {navItems.map((item) => (
            <button
              key={item.label}
              onClick={() => {
                item.onClick();
                setMobileMenuOpen(false);
              }}
              className="block w-full text-left py-2.5 text-sm font-medium text-[#111111] border-b border-[#E6E0D6]/60 cursor-pointer"
            >
              {item.label}
            </button>
          ))}
          <button
            onClick={() => {
              navigate('about');
              setMobileMenuOpen(false);
            }}
            className="block w-full text-left py-2.5 text-sm text-[#5C564E] border-b border-[#E6E0D6]/60 cursor-pointer"
          >
            About Vastra
          </button>
          <button
            onClick={() => {
              navigate('orders');
              setMobileMenuOpen(false);
            }}
            className="block w-full text-left py-2.5 text-sm text-[#5C564E] border-b border-[#E6E0D6]/60 cursor-pointer"
          >
            My Orders
          </button>
          <button
            onClick={() => {
              navigate('admin');
              setMobileMenuOpen(false);
            }}
            className="block w-full text-left py-2.5 text-sm text-[#C86D1F] font-medium cursor-pointer"
          >
            Owner Dashboard
          </button>
        </div>
      )}
    </header>
  );
}

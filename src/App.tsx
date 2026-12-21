import React, { useEffect, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { AuthModal } from './components/AuthModal';
import { CartDrawer } from './components/CartDrawer';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { LeadCaptureModal } from './components/LeadCaptureModal';
import { WhatsAppOrderModal } from './components/WhatsAppOrderModal';
import { StoreProvider, useStore } from './context/StoreContext';
import { AboutPage } from './pages/AboutPage';
import { AcceptOwnershipPage } from './pages/AcceptOwnershipPage';
import { AccountPage } from './pages/AccountPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { CartPage } from './pages/CartPage';
import { CategoriesPage } from './pages/CategoriesPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { ContactPage } from './pages/ContactPage';
import { HomePage } from './pages/HomePage';
import { OffersPage } from './pages/OffersPage';
import { OrderStatusPage } from './pages/OrderStatusPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { ShopPage } from './pages/ShopPage';

function StorefrontShell() {
  const { view, toast, goBack } = useStore();
  const [mapsQuotaHit, setMapsQuotaHit] = useState(false);

  useEffect(() => {
    const handler = () => setMapsQuotaHit(true);
    window.addEventListener('gmp-quota-exceeded', handler);
    return () => window.removeEventListener('gmp-quota-exceeded', handler);
  }, []);

  const isAdminView = view === 'admin' || view === 'accept-ownership';
  const showGlobalBackBar = !isAdminView && view !== 'home' && view !== 'product';

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F4] text-[#111111]">
      {mapsQuotaHit && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

      {!isAdminView && <Header />}

      {showGlobalBackBar && (
        <div className="max-w-[1440px] w-full mx-auto px-5 md:px-10 pt-5">
          <button
            type="button"
            onClick={goBack}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#D8D1C5] bg-white text-xs font-medium text-[#111111] hover:border-[#111111] hover:bg-[#F4F0E8] transition-colors cursor-pointer"
            aria-label="Go back"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back
          </button>
        </div>
      )}

      <main className="flex-1">
        {view === 'home' && <HomePage />}
        {view === 'shop' && <ShopPage />}
        {view === 'categories' && <CategoriesPage />}
        {view === 'product' && <ProductDetailPage />}
        {view === 'offers' && <OffersPage />}
        {view === 'cart' && <CartPage />}
        {view === 'checkout' && <CheckoutPage />}
        {view === 'order-status' && <OrderStatusPage />}
        {view === 'account' && <AccountPage defaultTab="profile" />}
        {view === 'orders' && <AccountPage defaultTab="orders" />}
        {view === 'about' && <AboutPage />}
        {view === 'contact' && <ContactPage />}
        {view === 'admin' && <AdminDashboardPage />}
        {view === 'accept-ownership' && <AcceptOwnershipPage />}
      </main>

      {!isAdminView && <Footer />}

      <CartDrawer />
      <WhatsAppOrderModal />
      <AuthModal />
      <LeadCaptureModal />

      {toast && (
        <div
          role="status"
          className={`fixed bottom-5 right-5 z-50 px-5 py-3 text-xs font-medium shadow-xl border ${
            toast.tone === 'error'
              ? 'bg-red-900 text-white border-red-800'
              : toast.tone === 'success'
              ? 'bg-[#111111] text-white border-[#C86D1F]'
              : 'bg-white text-[#111111] border-[#E6E0D6]'
          }`}
        >
          {toast.text}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <StoreProvider>
        <StorefrontShell />
      </StoreProvider>
    </ErrorBoundary>
  );
}

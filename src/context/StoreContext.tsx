import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import {
  DEFAULT_BANNERS,
  DEFAULT_COUPONS,
  DEFAULT_STORE_SETTINGS,
  SEED_CATEGORIES,
  SEED_PRODUCTS,
  SEED_REVIEWS,
  SEED_SUBCATEGORIES,
} from '../data/seedCatalog';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OWNER_ADMIN_EMAIL,
  OperationType,
  testConnection,
} from '../lib/firebase';
import { cartKey, getProductImageForColor, getStockFor } from '../lib/format';
import type {
  AppView,
  BannerRecord,
  CartItem,
  CategoryRecord,
  CouponRecord,
  GarmentSize,
  IntegrationStatus,
  LoyaltyAccountRecord,
  LoyaltyTransactionRecord,
  OrderRecord,
  ProductRecord,
  QuickWhatsAppOrderDraft,
  ReviewRecord,
  SavedAddress,
  StoreSettingsRecord,
  SubcategoryRecord,
  UserProfileRecord,
} from '../types';

const CART_STORAGE_KEY = 'vastra_cart_v1';

interface ToastMessage {
  id: number;
  text: string;
  tone: 'info' | 'success' | 'error';
}

interface StoreContextValue {
  // Navigation
  view: AppView;
  selectedCategoryId: string;
  selectedSubcategoryId: string;
  selectedProductId: string;
  searchQuery: string;
  lastOrderId: string;
  navigate: (
    nextView: AppView,
    opts?: { categoryId?: string; subcategoryId?: string; productId?: string; orderId?: string }
  ) => void;
  goBack: () => void;
  canGoBack: boolean;
  setSearchQuery: (q: string) => void;

  // Auth
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  isPrimaryOwner: boolean;
  primaryOwnerEmail: string;
  pendingInviteId: string;
  clearPendingInvite: () => void;
  userProfile: UserProfileRecord | null;
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (name: string, email: string, password: string) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  resendVerificationEmail: () => Promise<void>;
  logout: () => Promise<void>;
  refreshUserData: () => Promise<void>;

  // Catalog & Settings
  categories: CategoryRecord[];
  subcategories: SubcategoryRecord[];
  products: ProductRecord[];
  banners: BannerRecord[];
  coupons: CouponRecord[];
  reviews: ReviewRecord[];
  settings: StoreSettingsRecord;
  integrations: IntegrationStatus;
  catalogLoading: boolean;
  refreshCatalog: () => Promise<void>;

  // Private Customer State
  addresses: SavedAddress[];
  myOrders: OrderRecord[];
  loyaltyAccount: LoyaltyAccountRecord | null;
  loyaltyTransactions: LoyaltyTransactionRecord[];

  // Cart
  cart: CartItem[];
  cartCount: number;
  cartSubtotal: number;
  appliedCoupon: CouponRecord | null;
  couponDiscount: number;
  addToCart: (product: ProductRecord, colorName: string, size: GarmentSize, qty?: number) => boolean;
  updateCartQty: (key: string, qty: number) => void;
  removeFromCart: (key: string) => void;
  clearCart: () => void;
  applyCouponCode: (code: string) => { ok: boolean; message: string };
  removeCoupon: () => void;

  // Cart Drawer, Quick WhatsApp Order & Modals
  cartDrawerOpen: boolean;
  setCartDrawerOpen: (open: boolean) => void;
  quickOrderDraft: QuickWhatsAppOrderDraft | null;
  openQuickWhatsAppOrder: (draft: QuickWhatsAppOrderDraft) => void;
  closeQuickWhatsAppOrder: () => void;
  leadModalOpen: boolean;
  setLeadModalOpen: (open: boolean) => void;
  authModalOpen: boolean;
  setAuthModalOpen: (open: boolean) => void;

  // Toast
  toast: ToastMessage | null;
  showToast: (text: string, tone?: 'info' | 'success' | 'error') => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

function loadInitialCart(): CartItem[] {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function getInitialInviteId(): string {
  try {
    const params = new URLSearchParams(window.location.search);
    return (params.get('acceptOwnership') || '').trim();
  } catch {
    return '';
  }
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [pendingInviteId, setPendingInviteId] = useState<string>(getInitialInviteId);
  const [view, setView] = useState<AppView>(() => {
    if (getInitialInviteId()) return 'accept-ownership';
    if (window.location.pathname === '/admin') return 'admin';
    return 'home';
  });
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('all');
  const [selectedSubcategoryId, setSelectedSubcategoryId] = useState<string>('all');
  const [selectedProductId, setSelectedProductId] = useState<string>(SEED_PRODUCTS[0].id);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [lastOrderId, setLastOrderId] = useState<string>('');
  const [navHistory, setNavHistory] = useState<
    Array<{
      view: AppView;
      categoryId: string;
      subcategoryId: string;
      productId: string;
      orderId: string;
    }>
  >([]);

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [isAdmin, setIsAdmin] = useState<boolean>(false);
  const [isPrimaryOwner, setIsPrimaryOwner] = useState<boolean>(false);
  const [primaryOwnerEmail, setPrimaryOwnerEmail] = useState<string>('');
  const [userProfile, setUserProfile] = useState<UserProfileRecord | null>(null);

  const [categoryOverrides, setCategoryOverrides] = useState<CategoryRecord[]>([]);
  const [subcategoryOverrides, setSubcategoryOverrides] = useState<SubcategoryRecord[]>([]);
  const [productOverrides, setProductOverrides] = useState<ProductRecord[]>([]);
  const [banners, setBanners] = useState<BannerRecord[]>(DEFAULT_BANNERS);
  const [coupons, setCoupons] = useState<CouponRecord[]>(DEFAULT_COUPONS);
  const [reviews, setReviews] = useState<ReviewRecord[]>(SEED_REVIEWS);
  const [settings, setSettings] = useState<StoreSettingsRecord>(DEFAULT_STORE_SETTINGS);
  const [integrations, setIntegrations] = useState<IntegrationStatus>({
    whatsappApiConfigured: false,
    storeWhatsapp: '919000177713',
  });
  const [catalogLoading, setCatalogLoading] = useState<boolean>(true);

  const [addresses, setAddresses] = useState<SavedAddress[]>([]);
  const [myOrders, setMyOrders] = useState<OrderRecord[]>([]);
  const [loyaltyAccount, setLoyaltyAccount] = useState<LoyaltyAccountRecord | null>(null);
  const [loyaltyTransactions, setLoyaltyTransactions] = useState<LoyaltyTransactionRecord[]>([]);

  const [cart, setCart] = useState<CartItem[]>(loadInitialCart);
  const [appliedCoupon, setAppliedCoupon] = useState<CouponRecord | null>(null);
  const [cartDrawerOpen, setCartDrawerOpen] = useState<boolean>(false);
  const [quickOrderDraft, setQuickOrderDraft] = useState<QuickWhatsAppOrderDraft | null>(null);
  const [leadModalOpen, setLeadModalOpen] = useState<boolean>(false);
  const [authModalOpen, setAuthModalOpen] = useState<boolean>(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const openQuickWhatsAppOrder = useCallback((draft: QuickWhatsAppOrderDraft) => {
    setQuickOrderDraft(draft);
  }, []);

  const closeQuickWhatsAppOrder = useCallback(() => {
    setQuickOrderDraft(null);
  }, []);

  const showToast = useCallback((text: string, tone: 'info' | 'success' | 'error' = 'info') => {
    const id = Date.now();
    setToast({ id, text, tone });
    window.setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 3600);
  }, []);

  // Persist cart across page refresh and login
  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // Ignore storage quota errors
    }
  }, [cart]);

  // Startup connection ping + safe backend integration readiness check
  useEffect(() => {
    void testConnection();
    fetch('/api/health')
      .then((r) => r.json())
      .then((data) => {
        setIntegrations({
          whatsappApiConfigured: Boolean(data.whatsappApiConfigured),
          storeWhatsapp: String(data.storeWhatsapp || '919000177713'),
        });
      })
      .catch(() => {
        // Keep safe defaults
      });
  }, []);

  // Load public catalog overrides from Firestore once
  const refreshCatalog = useCallback(async () => {
    setCatalogLoading(true);
    try {
      const [catSnap, subSnap, prodSnap, bannerSnap, couponSnap, revSnap, setSnap] =
        await Promise.allSettled([
          getDocs(query(collection(db, 'categories'), limit(50))),
          getDocs(query(collection(db, 'subcategories'), limit(120))),
          getDocs(query(collection(db, 'products'), limit(350))),
          getDocs(query(collection(db, 'banners'), limit(12))),
          getDocs(query(collection(db, 'coupons'), limit(40))),
          getDocs(query(collection(db, 'reviews'), limit(60))),
          getDoc(doc(db, 'settings', 'store')),
        ]);

      if (catSnap.status === 'fulfilled' && !catSnap.value.empty) {
        setCategoryOverrides(
          catSnap.value.docs.map((d) => ({ ...(d.data() as CategoryRecord), id: d.id }))
        );
      }
      if (subSnap.status === 'fulfilled' && !subSnap.value.empty) {
        setSubcategoryOverrides(
          subSnap.value.docs.map((d) => ({ ...(d.data() as SubcategoryRecord), id: d.id }))
        );
      }
      if (prodSnap.status === 'fulfilled') {
        setProductOverrides(
          prodSnap.value.docs.map((d) => ({ ...(d.data() as ProductRecord), id: d.id }))
        );
      }
      if (bannerSnap.status === 'fulfilled' && !bannerSnap.value.empty) {
        const loaded = bannerSnap.value.docs
          .map((d) => ({ ...(d.data() as BannerRecord), id: d.id }))
          .sort((a, b) => a.sortOrder - b.sortOrder);
        setBanners(loaded);
      }
      if (couponSnap.status === 'fulfilled' && !couponSnap.value.empty) {
        setCoupons(
          couponSnap.value.docs.map((d) => ({ ...(d.data() as CouponRecord), id: d.id }))
        );
      }
      if (revSnap.status === 'fulfilled' && !revSnap.value.empty) {
        const dbReviews = revSnap.value.docs.map((d) => ({
          ...(d.data() as ReviewRecord),
          id: d.id,
        }));
        setReviews([...dbReviews, ...SEED_REVIEWS]);
      }
      if (setSnap.status === 'fulfilled' && setSnap.value.exists()) {
        setSettings({
          ...DEFAULT_STORE_SETTINGS,
          ...(setSnap.value.data() as Partial<StoreSettingsRecord>),
        });
      }
    } finally {
      setCatalogLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshCatalog();
  }, [refreshCatalog]);

  // Merge seed catalog with live Firestore overrides so edits immediately appear storefront-wide
  const categories = useMemo(() => {
    const map = new Map<string, CategoryRecord>();
    SEED_CATEGORIES.forEach((c) => map.set(c.id, c));
    categoryOverrides.forEach((c) => {
      if (c.active === false) {
        map.delete(c.id);
      } else {
        map.set(c.id, { ...map.get(c.id), ...c });
      }
    });
    return Array.from(map.values()).sort((a, b) => a.sortOrder - b.sortOrder);
  }, [categoryOverrides]);

  const subcategories = useMemo(() => {
    const map = new Map<string, SubcategoryRecord>();
    SEED_SUBCATEGORIES.forEach((s) => map.set(s.id, s));
    subcategoryOverrides.forEach((s) => {
      if (s.active === false) {
        map.delete(s.id);
      } else {
        map.set(s.id, { ...map.get(s.id), ...s });
      }
    });
    return Array.from(map.values());
  }, [subcategoryOverrides]);

  const products = useMemo(() => {
    const map = new Map<string, ProductRecord>();
    SEED_PRODUCTS.forEach((p) => map.set(p.id, p));
    productOverrides.forEach((p) => {
      if (p.deleted) {
        map.delete(p.id);
      } else {
        const base = map.get(p.id);
        map.set(p.id, {
          ...(base || {
            illustrationType: 'shirt' as const,
            pattern: 'plain' as const,
            colors: [{ name: 'Black', hex: '#181818' }],
            sizes: ['S', 'M', 'L', 'XL', 'XXL'] as GarmentSize[],
            stockByColorSize: {},
            images: [],
            isNewArrival: false,
            isBestSeller: false,
            isTrending: false,
            isOffer: false,
            isSoldOut: false,
            isDemoInventory: false,
            description: '',
            discountPercent: 0,
          }),
          ...p,
        });
      }
    });
    return Array.from(map.values());
  }, [productOverrides]);

  // Load authenticated user's profile, addresses, orders, loyalty account
  const refreshUserData = useCallback(async () => {
    const current = auth.currentUser;
    if (!current) {
      setUserProfile(null);
      setAddresses([]);
      setMyOrders([]);
      setLoyaltyAccount(null);
      setLoyaltyTransactions([]);
      setIsAdmin(false);
      setIsPrimaryOwner(false);
      setPrimaryOwnerEmail('');
      return;
    }

    let adminRegistryMatch = false;
    try {
      const adminSnap = await getDoc(doc(db, 'admins', current.uid));
      adminRegistryMatch = adminSnap.exists();
    } catch {
      adminRegistryMatch = false;
    }

    let resolvedPrimaryOwner = false;
    let resolvedOwnerEmail = '';
    if (current.emailVerified) {
      try {
        const ownershipSnap = await getDoc(doc(db, 'ownership', 'current'));
        if (ownershipSnap.exists()) {
          const data = ownershipSnap.data() as { ownerEmail?: string };
          resolvedOwnerEmail = (data.ownerEmail || '').toLowerCase();
          resolvedPrimaryOwner =
            Boolean(resolvedOwnerEmail) &&
            current.email?.toLowerCase() === resolvedOwnerEmail;
        } else {
          // Only bootstrap owner (or collaborator) can get a 404 here; regular users get permission-denied
          resolvedOwnerEmail = OWNER_ADMIN_EMAIL.toLowerCase();
          resolvedPrimaryOwner =
            current.email?.toLowerCase() === OWNER_ADMIN_EMAIL.toLowerCase();
        }
      } catch {
        // Non-admin user receives permission-denied on ownership/current
        resolvedPrimaryOwner = false;
        resolvedOwnerEmail = '';
      }
    }

    setPrimaryOwnerEmail(resolvedOwnerEmail);
    setIsPrimaryOwner(resolvedPrimaryOwner);
    setIsAdmin(Boolean(resolvedPrimaryOwner || (current.emailVerified && adminRegistryMatch)));

    // Ensure profile exists
    try {
      const profileRef = doc(db, 'users', current.uid);
      const profileSnap = await getDoc(profileRef);
      if (profileSnap.exists()) {
        setUserProfile(profileSnap.data() as UserProfileRecord);
      } else {
        const newProfile = {
          uid: current.uid,
          displayName: current.displayName || current.email?.split('@')[0] || 'Vastra Customer',
          email: current.email || '',
          phone: '',
          whatsapp: '',
          marketingConsent: false,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        await setDoc(profileRef, newProfile);
        setUserProfile(newProfile as unknown as UserProfileRecord);
      }
    } catch (err) {
      console.error('Profile sync skipped:', err);
    }

    // Ensure loyalty account exists
    try {
      const loyaltyRef = doc(db, 'loyaltyAccounts', current.uid);
      const loyaltySnap = await getDoc(loyaltyRef);
      if (loyaltySnap.exists()) {
        setLoyaltyAccount(loyaltySnap.data() as LoyaltyAccountRecord);
      } else {
        const initialLoyalty = {
          ownerId: current.uid,
          balance: 0,
          lifetimeEarned: 0,
          lifetimeRedeemed: 0,
          updatedAt: serverTimestamp(),
        };
        await setDoc(loyaltyRef, initialLoyalty);
        setLoyaltyAccount(initialLoyalty as unknown as LoyaltyAccountRecord);
      }
    } catch (err) {
      console.error('Loyalty init skipped:', err);
    }

    // Load addresses, orders, loyalty transactions
    try {
      const addrSnap = await getDocs(
        query(collection(db, 'users', current.uid, 'addresses'), limit(20))
      );
      setAddresses(addrSnap.docs.map((d) => ({ ...(d.data() as SavedAddress), id: d.id })));
    } catch (err) {
      console.error('Addresses load skipped:', err);
    }

    try {
      const ordSnap = await getDocs(
        query(collection(db, 'orders'), where('ownerId', '==', current.uid), limit(50))
      );
      const rows = ordSnap.docs.map((d) => d.data() as OrderRecord);
      rows.sort((a, b) => String(b.orderId).localeCompare(String(a.orderId)));
      setMyOrders(rows);
    } catch (err) {
      console.error('Orders load skipped:', err);
    }

    try {
      const txSnap = await getDocs(
        query(
          collection(db, 'loyaltyTransactions'),
          where('ownerId', '==', current.uid),
          limit(50)
        )
      );
      setLoyaltyTransactions(
        txSnap.docs.map((d) => ({ ...(d.data() as LoyaltyTransactionRecord), id: d.id }))
      );
    } catch (err) {
      console.error('Loyalty transactions load skipped:', err);
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      void refreshUserData();
    });
    return unsub;
  }, [refreshUserData]);

  // Listen to browser back/forward for /admin vs ?acceptOwnership= vs /
  useEffect(() => {
    const onPop = () => {
      const invite = getInitialInviteId();
      if (invite) {
        setPendingInviteId(invite);
        setView('accept-ownership');
      } else if (window.location.pathname === '/admin') {
        setView('admin');
      } else {
        setView('home');
      }
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const clearPendingInvite = useCallback(() => {
    setPendingInviteId('');
    const url = new URL(window.location.href);
    url.searchParams.delete('acceptOwnership');
    window.history.replaceState({}, '', url.pathname + url.search);
  }, []);

  const navigate = useCallback(
    (
      nextView: AppView,
      opts?: { categoryId?: string; subcategoryId?: string; productId?: string; orderId?: string }
    ) => {
      setNavHistory((prev) => [
        ...prev.slice(-24),
        {
          view,
          categoryId: selectedCategoryId,
          subcategoryId: selectedSubcategoryId,
          productId: selectedProductId,
          orderId: lastOrderId,
        },
      ]);

      if (opts?.categoryId !== undefined) setSelectedCategoryId(opts.categoryId);
      if (opts?.subcategoryId !== undefined) setSelectedSubcategoryId(opts.subcategoryId);
      if (opts?.productId !== undefined) setSelectedProductId(opts.productId);
      if (opts?.orderId !== undefined) setLastOrderId(opts.orderId);
      setView(nextView);

      if (nextView === 'admin' && window.location.pathname !== '/admin') {
        const url = new URL(window.location.href);
        url.searchParams.delete('acceptOwnership');
        window.history.pushState({}, '', '/admin');
      } else if (nextView !== 'admin' && nextView !== 'accept-ownership' && window.location.pathname === '/admin') {
        window.history.pushState({}, '', '/');
      }

      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [lastOrderId, selectedCategoryId, selectedProductId, selectedSubcategoryId, view]
  );

  const goBack = useCallback(() => {
    setNavHistory((prev) => {
      if (prev.length === 0) {
        setView('home');
        if (window.location.pathname === '/admin') {
          window.history.pushState({}, '', '/');
        }
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return prev;
      }
      const last = prev[prev.length - 1];
      setSelectedCategoryId(last.categoryId);
      setSelectedSubcategoryId(last.subcategoryId);
      setSelectedProductId(last.productId);
      setLastOrderId(last.orderId);
      setView(last.view);
      if (last.view === 'admin' && window.location.pathname !== '/admin') {
        window.history.pushState({}, '', '/admin');
      } else if (last.view !== 'admin' && window.location.pathname === '/admin') {
        window.history.pushState({}, '', '/');
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return prev.slice(0, -1);
    });
  }, []);

  const canGoBack = navHistory.length > 0 || view !== 'home';

  // Auth Actions
  const signInWithGoogle = useCallback(async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      setAuthModalOpen(false);
      showToast('Signed in to Vastra Cloth Store.', 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Google Sign-In cancelled.';
      showToast(msg, 'error');
      throw err;
    }
  }, [showToast]);

  const signInWithEmail = useCallback(
    async (email: string, password: string) => {
      try {
        await signInWithEmailAndPassword(auth, email, password);
        setAuthModalOpen(false);
        showToast('Welcome back to Vastra.', 'success');
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unable to sign in.';
        throw new Error(msg);
      }
    },
    [showToast]
  );

  const signUpWithEmail = useCallback(
    async (name: string, email: string, password: string) => {
      try {
        const cred = await createUserWithEmailAndPassword(auth, email, password);
        await updateProfile(cred.user, { displayName: name });
        await setDoc(doc(db, 'users', cred.user.uid), {
          uid: cred.user.uid,
          displayName: name,
          email,
          phone: '',
          whatsapp: '',
          marketingConsent: false,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        setAuthModalOpen(false);
        showToast('Account created successfully.', 'success');
      } catch (err) {
        if (err instanceof Error && err.message.includes('permission')) {
          handleFirestoreError(err, OperationType.CREATE, 'users');
        }
        throw err;
      }
    },
    [showToast]
  );

  const resetPassword = useCallback(async (email: string) => {
    await sendPasswordResetEmail(auth, email);
  }, []);

  const resendVerificationEmail = useCallback(async () => {
    if (!auth.currentUser) throw new Error('Sign in first.');
    await sendEmailVerification(auth.currentUser);
  }, []);

  const logout = useCallback(async () => {
    await signOut(auth);
    showToast('You have been signed out.', 'info');
    if (view === 'admin' || view === 'account' || view === 'orders') {
      navigate('home');
    }
  }, [navigate, showToast, view]);

  // Cart Actions with strict real-time stock checks
  const addToCart = useCallback(
    (product: ProductRecord, colorName: string, size: GarmentSize, qty = 1): boolean => {
      const available = getStockFor(product, colorName, size);
      if (available <= 0 || product.isSoldOut) {
        showToast(`${product.name} (${size}) is currently out of stock.`, 'error');
        return false;
      }
      const key = cartKey(product.id, colorName, size);
      const colorObj = product.colors.find((c) => c.name === colorName) || product.colors[0];

      let exceeded = false;
      setCart((prev) => {
        const existing = prev.find((item) => item.key === key);
        const targetQty = (existing?.quantity || 0) + qty;
        if (targetQty > available) {
          exceeded = true;
          return prev;
        }
        if (existing) {
          return prev.map((item) =>
            item.key === key ? { ...item, quantity: targetQty, maxStock: available } : item
          );
        }
        return [
          ...prev,
          {
            key,
            productId: product.id,
            sku: product.sku,
            name: product.name,
            color: colorName,
            colorHex: colorObj?.hex || '#181818',
            size,
            quantity: qty,
            unitPrice: product.sellingPrice,
            originalPrice: product.originalPrice,
            imageUrl: getProductImageForColor(product, colorName),
            maxStock: available,
          },
        ];
      });

      if (exceeded) {
        showToast(`Only ${available} available in ${colorName} / Size ${size}.`, 'error');
        return false;
      }
      showToast(`Added ${product.name} (${size}) to bag.`, 'success');
      setCartDrawerOpen(true);
      return true;
    },
    [showToast]
  );

  const updateCartQty = useCallback(
    (key: string, qty: number) => {
      if (qty <= 0) {
        setCart((prev) => prev.filter((item) => item.key !== key));
        return;
      }
      setCart((prev) =>
        prev.map((item) => {
          if (item.key !== key) return item;
          const clamped = Math.min(qty, item.maxStock);
          if (qty > item.maxStock) {
            showToast(`Maximum available stock is ${item.maxStock}.`, 'info');
          }
          return { ...item, quantity: clamped };
        })
      );
    },
    [showToast]
  );

  const removeFromCart = useCallback((key: string) => {
    setCart((prev) => prev.filter((item) => item.key !== key));
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
    setAppliedCoupon(null);
  }, []);

  const cartCount = useMemo(() => cart.reduce((sum, i) => sum + i.quantity, 0), [cart]);
  const cartSubtotal = useMemo(
    () => cart.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0),
    [cart]
  );

  const couponDiscount = useMemo(() => {
    if (!appliedCoupon || !appliedCoupon.active || cartSubtotal < appliedCoupon.minOrder) {
      return 0;
    }
    if (appliedCoupon.discountType === 'flat') {
      return Math.min(cartSubtotal, appliedCoupon.value);
    }
    const pct = (cartSubtotal * appliedCoupon.value) / 100;
    return appliedCoupon.maxDiscount ? Math.min(pct, appliedCoupon.maxDiscount) : pct;
  }, [appliedCoupon, cartSubtotal]);

  const applyCouponCode = useCallback(
    (code: string) => {
      const normalized = code.trim().toUpperCase();
      if (!normalized) return { ok: false, message: 'Enter a coupon code.' };
      const match = coupons.find((c) => c.code.toUpperCase() === normalized && c.active);
      if (!match) return { ok: false, message: 'Coupon code is invalid or expired.' };
      if (cartSubtotal < match.minOrder) {
        return {
          ok: false,
          message: `Minimum order ₹${match.minOrder.toLocaleString('en-IN')} required for ${match.code}.`,
        };
      }
      setAppliedCoupon(match);
      showToast(`Coupon ${match.code} applied.`, 'success');
      return { ok: true, message: `${match.code} applied successfully.` };
    },
    [coupons, cartSubtotal, showToast]
  );

  const removeCoupon = useCallback(() => {
    setAppliedCoupon(null);
  }, []);

  // Subtle delayed lead popup (respects >=10s dwell rule, max once per session)
  useEffect(() => {
    if (sessionStorage.getItem('vastra_lead_prompted')) return;
    if (view !== 'home') return;
    const timer = window.setTimeout(() => {
      if (!sessionStorage.getItem('vastra_lead_prompted') && !cartDrawerOpen && !authModalOpen) {
        sessionStorage.setItem('vastra_lead_prompted', '1');
        setLeadModalOpen(true);
      }
    }, 28000);
    return () => window.clearTimeout(timer);
  }, [view, cartDrawerOpen, authModalOpen]);

  const value: StoreContextValue = {
    view,
    selectedCategoryId,
    selectedSubcategoryId,
    selectedProductId,
    searchQuery,
    lastOrderId,
    navigate,
    goBack,
    canGoBack,
    setSearchQuery,
    user,
    authReady,
    isAdmin,
    isPrimaryOwner,
    primaryOwnerEmail,
    pendingInviteId,
    clearPendingInvite,
    userProfile,
    signInWithGoogle,
    signInWithEmail,
    signUpWithEmail,
    resetPassword,
    resendVerificationEmail,
    logout,
    refreshUserData,
    categories,
    subcategories,
    products,
    banners,
    coupons,
    reviews,
    settings,
    integrations,
    catalogLoading,
    refreshCatalog,
    addresses,
    myOrders,
    loyaltyAccount,
    loyaltyTransactions,
    cart,
    cartCount,
    cartSubtotal,
    appliedCoupon,
    couponDiscount,
    addToCart,
    updateCartQty,
    removeFromCart,
    clearCart,
    applyCouponCode,
    removeCoupon,
    cartDrawerOpen,
    setCartDrawerOpen,
    quickOrderDraft,
    openQuickWhatsAppOrder,
    closeQuickWhatsAppOrder,
    leadModalOpen,
    setLeadModalOpen,
    authModalOpen,
    setAuthModalOpen,
    toast,
    showToast,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}

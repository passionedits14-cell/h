import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowLeft,
  Check,
  Copy,
  Download,
  ExternalLink,
  Image as ImageIcon,
  KeyRound,
  Layers,
  LayoutDashboard,
  LogOut,
  Mail,
  MessageCircle,
  Package,
  Percent,
  Plus,
  Send,
  Settings,
  ShieldAlert,
  ShieldCheck,
  ShoppingCart,
  Star,
  Store,
  Tag,
  Trash2,
  Upload,
  UserPlus,
  Users,
  XCircle,
} from 'lucide-react';
import { GarmentVisual } from '../components/GarmentVisual';
import { useStore } from '../context/StoreContext';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { formatDateShort, formatINR, getTotalProductStock } from '../lib/format';
import {
  GARMENT_SIZES,
  type AdminCollaboratorRecord,
  type CustomerLeadRecord,
  type FestivalCampaignRecord,
  type GarmentSize,
  type InventoryHistoryRecord,
  type OrderRecord,
  type OrderStatus,
  type OwnershipInviteRecord,
  type ProductRecord,
} from '../types';

type AdminTab =
  | 'overview'
  | 'products'
  | 'categories'
  | 'subcategories'
  | 'stock'
  | 'orders'
  | 'leads'
  | 'reviews'
  | 'coupons'
  | 'offers'
  | 'banners'
  | 'festivals'
  | 'integrations'
  | 'ownership'
  | 'settings';

const FESTIVAL_PRESETS = [
  'Sankranti',
  'Ugadi',
  'Diwali',
  'Dasara',
  'New Year',
  'Christmas',
  'Custom Festival',
];

async function uploadStoreImage(
  file: File,
  label: string,
  getToken: () => Promise<string>
): Promise<{ url: string; publicUrl: string }> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });

  const token = await getToken();
  const resp = await fetch('/api/uploads', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ dataUrl, label }),
  });

  const data = (await resp.json()) as { url?: string; publicUrl?: string; error?: string };
  if (!resp.ok || !data.url) {
    throw new Error(data.error || 'Image upload failed.');
  }
  return { url: data.url, publicUrl: data.publicUrl || data.url };
}

export function AdminDashboardPage() {
  const {
    user,
    authReady,
    isAdmin,
    isPrimaryOwner,
    primaryOwnerEmail,
    signInWithGoogle,
    setAuthModalOpen,
    resetPassword,
    logout,
    categories,
    subcategories,
    products,
    banners,
    coupons,
    reviews,
    settings,
    refreshCatalog,
    navigate,
    goBack,
    showToast,
  } = useStore();

  const [tab, setTab] = useState<AdminTab>('overview');
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [leads, setLeads] = useState<CustomerLeadRecord[]>([]);
  const [campaigns, setCampaigns] = useState<FestivalCampaignRecord[]>([]);
  const [invHistory, setInvHistory] = useState<InventoryHistoryRecord[]>([]);
  const [ownershipInvites, setOwnershipInvites] = useState<OwnershipInviteRecord[]>([]);
  const [collaborators, setCollaborators] = useState<AdminCollaboratorRecord[]>([]);
  const [loadingAdminData, setLoadingAdminData] = useState(false);
  const [orderStatusFilter, setOrderStatusFilter] = useState<'All' | OrderStatus>('All');

  // Ownership transfer form state
  const [transferEmail, setTransferEmail] = useState('');
  const [transferConfirm, setTransferConfirm] = useState(false);
  const [transferBusy, setTransferBusy] = useState(false);
  const [copiedKey, setCopiedKey] = useState('');
  const [collabUid, setCollabUid] = useState('');
  const [collabEmail, setCollabEmail] = useState('');
  const [collabBusy, setCollabBusy] = useState(false);

  // Product editor state
  const [prodSearch, setProdSearch] = useState('');
  const [editingProd, setEditingProd] = useState<ProductRecord | null>(null);
  const [uploadingImg, setUploadingImg] = useState(false);

  // Category/Subcategory forms
  const [newCatName, setNewCatName] = useState('');
  const [newSubCatId, setNewSubCatId] = useState(categories[0]?.id || 'shirts');
  const [newSubName, setNewSubName] = useState('');

  // Stock editor
  const [stockProductId, setStockProductId] = useState(products[0]?.id || '');

  // Coupon form
  const [couponCode, setCouponCode] = useState('');
  const [couponType, setCouponType] = useState<'percent' | 'flat'>('percent');
  const [couponVal, setCouponVal] = useState(10);
  const [couponMin, setCouponMin] = useState(999);

  // Banner editor
  const [bannerDraft, setBannerDraft] = useState(banners[0]);

  // Festival campaign composer
  const [festName, setFestName] = useState('Sankranti');
  const [festTitle, setFestTitle] = useState('Warm Sankranti Wishes from Vastra Cloth Store');
  const [festMsg, setFestMsg] = useState(
    'Celebrate Sankranti in fresh festive styles. Enjoy special store savings at Kamalanagar, Anantapur.'
  );
  const [festImg, setFestImg] = useState('');
  const [festBusy, setFestBusy] = useState(false);

  // Settings draft
  const [settingsDraft, setSettingsDraft] = useState(settings);
  useEffect(() => setSettingsDraft(settings), [settings]);
  useEffect(() => {
    if (banners[0] && !bannerDraft) setBannerDraft(banners[0]);
  }, [banners, bannerDraft]);

  const loadAdminRecords = useCallback(async () => {
    if (!isAdmin) return;
    setLoadingAdminData(true);
    try {
      const [ordSnap, leadSnap, campSnap, histSnap, adminsSnap] = await Promise.allSettled([
        getDocs(query(collection(db, 'orders'), limit(100))),
        getDocs(query(collection(db, 'leads'), limit(200))),
        getDocs(query(collection(db, 'festivalCampaigns'), limit(50))),
        getDocs(query(collection(db, 'inventoryHistory'), limit(50))),
        getDocs(query(collection(db, 'admins'), limit(50))),
      ]);

      if (ordSnap.status === 'fulfilled') {
        const list = ordSnap.value.docs.map((d) => d.data() as OrderRecord);
        list.sort((a, b) => String(b.orderId).localeCompare(String(a.orderId)));
        setOrders(list);
      }
      if (leadSnap.status === 'fulfilled') {
        setLeads(
          leadSnap.value.docs.map((d) => ({ ...(d.data() as CustomerLeadRecord), id: d.id }))
        );
      }
      if (campSnap.status === 'fulfilled') {
        setCampaigns(
          campSnap.value.docs.map((d) => ({ ...(d.data() as FestivalCampaignRecord), id: d.id }))
        );
      }
      if (histSnap.status === 'fulfilled') {
        setInvHistory(
          histSnap.value.docs.map((d) => ({ ...(d.data() as InventoryHistoryRecord), id: d.id }))
        );
      }
      if (adminsSnap.status === 'fulfilled') {
        setCollaborators(
          adminsSnap.value.docs.map((d) => d.data() as AdminCollaboratorRecord)
        );
      }

      if (isPrimaryOwner) {
        try {
          const invSnap = await getDocs(query(collection(db, 'ownershipInvites'), limit(30)));
          const invRows = invSnap.docs.map((d) => d.data() as OwnershipInviteRecord);
          invRows.sort((a, b) => Number(b.expiresAtMs || 0) - Number(a.expiresAtMs || 0));
          setOwnershipInvites(invRows);
        } catch {
          setOwnershipInvites([]);
        }
      }
    } finally {
      setLoadingAdminData(false);
    }
  }, [isAdmin, isPrimaryOwner]);

  useEffect(() => {
    void loadAdminRecords();
  }, [loadAdminRecords]);

  const revenueStats = useMemo(() => {
    const totalRevenue = orders
      .filter((o) => o.orderStatus !== 'Cancelled')
      .reduce((sum, o) => sum + Number(o.total || 0), 0);
    const pendingOrders = orders.filter((o) => o.orderStatus === 'Pending').length;
    const optedInLeads = leads.filter((l) => l.marketingConsent).length;
    const verifiedProducts = products.filter((p) => !p.isDemoInventory).length;

    const categoryBreakdown = categories
      .filter((c) => !c.isVirtual)
      .map((c) => ({
        name: c.name.length > 9 ? c.name.slice(0, 9) : c.name,
        styles: products.filter((p) => p.categoryId === c.id).length,
      }));

    return { totalRevenue, pendingOrders, optedInLeads, verifiedProducts, categoryBreakdown };
  }, [orders, leads, products, categories]);

  const filteredAdminProducts = useMemo(() => {
    const q = prodSearch.trim().toLowerCase();
    return products
      .filter((p) =>
        !q ? true : `${p.name} ${p.id} ${p.sku} ${p.categoryId}`.toLowerCase().includes(q)
      )
      .slice(0, 60);
  }, [products, prodSearch]);

  // Strict RBAC gate: unauthenticated or non-owner blocked
  if (!authReady) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center text-sm text-[#5C564E]">
        Checking admin session...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-[75vh] flex items-center justify-center p-6 bg-[#FAF8F4]">
        <div className="max-w-md w-full bg-white border border-[#E6E0D6] p-8 text-center">
          <Store className="w-8 h-8 text-[#C86D1F] mx-auto mb-3" />
          <h1 className="font-display text-3xl font-semibold text-[#111111] mb-2">
            Owner Admin Login
          </h1>
          <p className="text-xs text-[#5C564E] mb-6 leading-relaxed">
            Sign in with the authorized Vastra Cloth Store owner account to manage inventory,
            orders, banners, coupons, and WhatsApp settings.
          </p>
          <div className="space-y-2.5">
            <button
              onClick={() => void signInWithGoogle()}
              className="w-full py-3 bg-[#111111] text-white text-xs font-semibold hover:bg-[#C86D1F] transition-colors cursor-pointer"
            >
              Sign in with Google
            </button>
            <button
              onClick={() => setAuthModalOpen(true)}
              className="w-full py-3 border border-[#111111] text-xs font-medium hover:bg-[#F4F0E8] transition-colors cursor-pointer"
            >
              Sign in with Email &amp; Password
            </button>
          </div>
          <button
            onClick={() => navigate('home')}
            className="mt-4 text-xs text-[#5C564E] underline cursor-pointer"
          >
            Return to Storefront
          </button>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-[75vh] flex items-center justify-center p-6 bg-[#FAF8F4]">
        <div className="max-w-md w-full bg-white border border-[#E6E0D6] p-8 text-center">
          <ShieldAlert className="w-9 h-9 text-red-600 mx-auto mb-3" />
          <h1 className="font-display text-3xl font-semibold text-[#111111] mb-2">
            Access Denied
          </h1>
          <p className="text-xs text-[#5C564E] mb-6 leading-relaxed">
            Your account ({user.email}) does not have owner privileges for the Vastra Admin
            Dashboard.
          </p>
          <div className="flex gap-3 justify-center">
            <button
              onClick={() => navigate('home')}
              className="px-5 py-2.5 bg-[#111111] text-white text-xs font-medium cursor-pointer"
            >
              Back to Store
            </button>
            <button
              onClick={() => void logout()}
              className="px-5 py-2.5 border border-[#111111] text-xs font-medium cursor-pointer"
            >
              Sign Out
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Save product create/update
  const saveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProd) return;
    try {
      const discountPercent =
        editingProd.originalPrice > editingProd.sellingPrice
          ? Math.round(
              ((editingProd.originalPrice - editingProd.sellingPrice) /
                editingProd.originalPrice) *
                100
            )
          : 0;
      await setDoc(doc(db, 'products', editingProd.id), {
        id: editingProd.id,
        sku: editingProd.sku,
        name: editingProd.name.slice(0, 160),
        description: (editingProd.description || '').slice(0, 1200),
        categoryId: editingProd.categoryId,
        subcategoryId: editingProd.subcategoryId,
        sellingPrice: Number(editingProd.sellingPrice),
        originalPrice: Number(editingProd.originalPrice),
        discountPercent,
        colors: editingProd.colors.slice(0, 12),
        sizes: editingProd.sizes.slice(0, 10),
        stockByColorSize: editingProd.stockByColorSize,
        images: editingProd.images.slice(0, 12),
        isNewArrival: Boolean(editingProd.isNewArrival),
        isBestSeller: Boolean(editingProd.isBestSeller),
        isTrending: Boolean(editingProd.isTrending),
        isOffer: discountPercent >= 20,
        isSoldOut: Boolean(editingProd.isSoldOut),
        isDemoInventory: Boolean(editingProd.isDemoInventory),
        deleted: false,
        updatedAt: serverTimestamp(),
      });
      showToast('Product saved and synced to storefront.', 'success');
      setEditingProd(null);
      await refreshCatalog();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `products/${editingProd.id}`);
    }
  };

  const deleteProduct = async (prod: ProductRecord) => {
    try {
      await setDoc(doc(db, 'products', prod.id), {
        id: prod.id,
        sku: prod.sku,
        name: prod.name,
        categoryId: prod.categoryId,
        subcategoryId: prod.subcategoryId,
        sellingPrice: prod.sellingPrice,
        originalPrice: prod.originalPrice,
        deleted: true,
        updatedAt: serverTimestamp(),
      });
      showToast('Product removed from storefront.', 'info');
      await refreshCatalog();
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `products/${prod.id}`);
    }
  };

  const handleProductPhotoUpload = async (file: File) => {
    if (!editingProd) return;
    setUploadingImg(true);
    try {
      const uploaded = await uploadStoreImage(file, editingProd.sku, () => user.getIdToken());
      setEditingProd({
        ...editingProd,
        images: [uploaded.url, ...editingProd.images.filter((u) => u !== uploaded.url)],
        isDemoInventory: false,
      });
      showToast('Photograph uploaded to permanent storage.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Upload failed.', 'error');
    } finally {
      setUploadingImg(false);
    }
  };

  const handleOrderStatusUpdate = async (order: OrderRecord, nextStatus: OrderStatus) => {
    try {
      await updateDoc(doc(db, 'orders', order.orderId), {
        orderStatus: nextStatus,
        updatedAt: serverTimestamp(),
      });
      showToast(`Order ${order.orderId} marked ${nextStatus}.`, 'success');
      await loadAdminRecords();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `orders/${order.orderId}`);
    }
  };

  const handleConfirmOrderAndCreditLoyalty = async (order: OrderRecord) => {
    try {
      await updateDoc(doc(db, 'orders', order.orderId), {
        orderStatus: order.orderStatus === 'Pending' ? 'Confirmed' : order.orderStatus,
        updatedAt: serverTimestamp(),
      });

      if (!order.loyaltyPointsCredited) {
        const earned = Math.floor((order.total / 100) * settings.loyaltyPointsPerHundred);
        if (earned > 0) {
          const acctRef = doc(db, 'loyaltyAccounts', order.ownerId);
          const snap = await getDoc(acctRef);
          const prev = snap.exists()
            ? (snap.data() as { balance: number; lifetimeEarned: number; lifetimeRedeemed: number })
            : { balance: 0, lifetimeEarned: 0, lifetimeRedeemed: 0 };

          await setDoc(acctRef, {
            ownerId: order.ownerId,
            balance: prev.balance + earned,
            lifetimeEarned: prev.lifetimeEarned + earned,
            lifetimeRedeemed: prev.lifetimeRedeemed,
            updatedAt: serverTimestamp(),
          });

          await addDoc(collection(db, 'loyaltyTransactions'), {
            ownerId: order.ownerId,
            orderId: order.orderId,
            type: 'earn',
            points: earned,
            description: `Earned on verified order ${order.orderId}`,
            createdAt: serverTimestamp(),
          });

          await updateDoc(doc(db, 'orders', order.orderId), {
            loyaltyPointsCredited: true,
            updatedAt: serverTimestamp(),
          });
        }
      }
      showToast('Order confirmed & loyalty points credited.', 'success');
      await loadAdminRecords();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `orders/${order.orderId}`);
    }
  };

  const exportLeadsCsv = () => {
    const header = 'Name,Phone,WhatsApp Opt-In,Source\n';
    const rows = leads
      .map(
        (l) =>
          `"${l.name.replace(/"/g, '""')}","${l.phone}",${l.marketingConsent ? 'Yes' : 'No'},"${l.source}"`
      )
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `vastra_leads_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const stockProd = products.find((p) => p.id === stockProductId) || products[0];

  const updateStockCell = async (colorName: string, size: GarmentSize, nextVal: number) => {
    if (!stockProd) return;
    const clamped = Math.max(0, Math.floor(nextVal));
    const oldVal = stockProd.stockByColorSize?.[colorName]?.[size] ?? 0;
    const updatedMatrix = {
      ...stockProd.stockByColorSize,
      [colorName]: {
        ...(stockProd.stockByColorSize?.[colorName] || { S: 0, M: 0, L: 0, XL: 0, XXL: 0 }),
        [size]: clamped,
      },
    };
    try {
      await setDoc(doc(db, 'products', stockProd.id), {
        id: stockProd.id,
        sku: stockProd.sku,
        name: stockProd.name,
        description: stockProd.description || '',
        categoryId: stockProd.categoryId,
        subcategoryId: stockProd.subcategoryId,
        sellingPrice: stockProd.sellingPrice,
        originalPrice: stockProd.originalPrice,
        discountPercent: stockProd.discountPercent,
        colors: stockProd.colors,
        sizes: stockProd.sizes,
        stockByColorSize: updatedMatrix,
        images: stockProd.images,
        isNewArrival: Boolean(stockProd.isNewArrival),
        isBestSeller: Boolean(stockProd.isBestSeller),
        isTrending: Boolean(stockProd.isTrending),
        isOffer: Boolean(stockProd.isOffer),
        isSoldOut: Boolean(stockProd.isSoldOut),
        isDemoInventory: Boolean(stockProd.isDemoInventory),
        deleted: false,
        updatedAt: serverTimestamp(),
      });
      await addDoc(collection(db, 'inventoryHistory'), {
        productId: stockProd.id,
        productName: stockProd.name,
        color: colorName,
        size,
        delta: clamped - oldVal,
        newStock: clamped,
        reason: 'Manual owner update',
        actorId: user.uid,
        createdAt: serverTimestamp(),
      });
      showToast(`Updated ${colorName} / ${size} stock to ${clamped}.`, 'success');
      await refreshCatalog();
      await loadAdminRecords();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `products/${stockProd.id}`);
    }
  };

  const handleSendFestivalCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    const optedIn = leads.filter((l) => l.marketingConsent);

    setFestBusy(true);
    try {
      await addDoc(collection(db, 'festivalCampaigns'), {
        festival: festName,
        title: festTitle,
        message: festMsg,
        imageUrl: festImg || '',
        status: 'Ready for Manual Send',
        recipientCount: optedIn.length,
        createdAt: serverTimestamp(),
      });

      showToast(
        `Campaign saved! Use the WhatsApp links below to send to ${optedIn.length} opted-in customer(s).`,
        'success'
      );
      await loadAdminRecords();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to save campaign.', 'error');
    } finally {
      setFestBusy(false);
    }
  };

  const sidebarItems: Array<{ id: AdminTab; label: string; icon: React.ReactNode }> = [
    { id: 'overview', label: 'Overview', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'products', label: 'Products', icon: <Package className="w-4 h-4" /> },
    { id: 'categories', label: 'Categories', icon: <Layers className="w-4 h-4" /> },
    { id: 'subcategories', label: 'Subcategories', icon: <Layers className="w-4 h-4" /> },
    { id: 'stock', label: 'Stock Management', icon: <Package className="w-4 h-4" /> },
    { id: 'orders', label: 'Orders', icon: <ShoppingCart className="w-4 h-4" /> },
    { id: 'leads', label: 'Customers', icon: <Users className="w-4 h-4" /> },
    { id: 'reviews', label: 'Reviews', icon: <Star className="w-4 h-4" /> },
    { id: 'coupons', label: 'Coupons', icon: <Tag className="w-4 h-4" /> },
    { id: 'offers', label: 'Offers', icon: <Percent className="w-4 h-4" /> },
    { id: 'banners', label: 'Website Banners', icon: <ImageIcon className="w-4 h-4" /> },
    { id: 'festivals', label: 'Festival Greetings', icon: <Send className="w-4 h-4" /> },
    { id: 'integrations', label: 'WhatsApp Settings', icon: <MessageCircle className="w-4 h-4" /> },
    { id: 'ownership', label: 'Ownership & Team', icon: <ShieldCheck className="w-4 h-4" /> },
    { id: 'settings', label: 'Store Information', icon: <Settings className="w-4 h-4" /> },
  ];

  return (
    <div className="min-h-screen bg-[#FAF8F4] flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="lg:w-64 shrink-0 bg-[#111111] text-[#FAF8F4] flex flex-col justify-between">
        <div>
          <div className="px-6 h-16 flex items-center justify-between border-b border-[#262626]">
            <span className="font-display text-2xl font-semibold">Vastra Admin</span>
          </div>
          <nav className="p-3 space-y-0.5 flex lg:flex-col overflow-x-auto no-scrollbar">
            {sidebarItems.map((item) => (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                className={`flex items-center gap-2.5 px-3.5 py-2.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  tab === item.id
                    ? 'bg-[#C86D1F] text-white'
                    : 'text-[#BDB7AC] hover:text-white hover:bg-[#1E1E1E]'
                }`}
              >
                {item.icon}
                {item.label}
              </button>
            ))}
          </nav>
        </div>

        <div className="hidden lg:block p-4 border-t border-[#262626] space-y-2">
          <button
            onClick={() => navigate('home')}
            className="w-full py-2 border border-[#3A3A3A] text-xs text-[#FAF8F4] hover:border-white cursor-pointer"
          >
            View Live Store
          </button>
          <button
            onClick={() => void logout()}
            className="w-full py-2 text-xs text-[#BDB7AC] hover:text-white inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" /> Logout
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-5 md:p-10 min-w-0">
        <div className="mb-5 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              if (tab !== 'overview') {
                setTab('overview');
              } else {
                goBack();
              }
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#D8D1C5] bg-white text-xs font-medium text-[#111111] hover:border-[#111111] hover:bg-[#F4F0E8] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            {tab !== 'overview' ? 'Back to Overview' : 'Back to Store'}
          </button>
          <button
            type="button"
            onClick={() => void logout()}
            className="lg:hidden inline-flex items-center gap-1.5 px-3 py-2 border border-[#D8D1C5] bg-white text-xs text-[#5C564E] cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Logout
          </button>
        </div>
        {tab === 'overview' && (
          <div className="space-y-8">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-xs text-[#C86D1F] font-medium">Store Operations</p>
                <h1 className="font-display text-4xl font-semibold text-[#111111]">Overview</h1>
              </div>
              {loadingAdminData && <span className="text-xs text-[#8E867B]">Refreshing...</span>}
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                ['Total Revenue', formatINR(revenueStats.totalRevenue)],
                ['Total Orders', String(orders.length)],
                ['Pending Orders', String(revenueStats.pendingOrders)],
                ['Opted-In Leads', String(revenueStats.optedInLeads)],
              ].map(([label, val]) => (
                <div key={label} className="bg-white border border-[#E6E0D6] p-6">
                  <p className="text-xs text-[#5C564E] mb-2">{label}</p>
                  <p className="font-display text-3xl font-semibold text-[#111111] tabular-nums">
                    {val}
                  </p>
                </div>
              ))}
            </div>

            <div className="bg-white border border-[#E6E0D6] p-6">
              <h2 className="font-display text-2xl font-semibold text-[#111111] mb-4">
                Styles per Category ({products.length} total)
              </h2>
              <div className="h-[280px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={revenueStats.categoryBreakdown}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E6E0D6" />
                    <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#5C564E' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#5C564E' }} />
                    <Tooltip />
                    <Bar dataKey="styles" fill="#C86D1F" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        )}

        {tab === 'products' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <h1 className="font-display text-4xl font-semibold text-[#111111]">Products</h1>
              <button
                onClick={() =>
                  setEditingProd({
                    id: `VCS-NEW-${Date.now().toString(36).toUpperCase()}`,
                    sku: `NEW${Math.floor(1000 + Math.random() * 9000)}`,
                    name: 'New Vastra Product',
                    description: 'Tailored cotton apparel from Vastra Cloth Store.',
                    categoryId: categories[0]?.id || 'shirts',
                    subcategoryId: subcategories[0]?.id || 'shirts--checks-shirts',
                    sellingPrice: 1299,
                    originalPrice: 1599,
                    discountPercent: 19,
                    colors: [{ name: 'Black', hex: '#181818' }, { name: 'Ivory', hex: '#F3EFE6' }],
                    sizes: [...GARMENT_SIZES],
                    stockByColorSize: {
                      Black: { S: 10, M: 15, L: 20, XL: 12, XXL: 8 },
                      Ivory: { S: 8, M: 12, L: 15, XL: 10, XXL: 6 },
                    },
                    images: [],
                    illustrationType: 'shirt',
                    isNewArrival: true,
                    isBestSeller: false,
                    isTrending: false,
                    isOffer: false,
                    isSoldOut: false,
                    isDemoInventory: false,
                  })
                }
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#111111] text-white text-xs font-semibold hover:bg-[#C86D1F] cursor-pointer"
              >
                <Plus className="w-4 h-4" /> Add Product
              </button>
            </div>

            {editingProd && (
              <form onSubmit={saveProduct} className="bg-white border border-[#E6E0D6] p-6 space-y-4">
                <div className="flex justify-between items-center border-b border-[#E6E0D6] pb-3">
                  <h2 className="font-display text-2xl font-semibold">Edit: {editingProd.name}</h2>
                  <button
                    type="button"
                    onClick={() => setEditingProd(null)}
                    className="text-xs underline cursor-pointer"
                  >
                    Close
                  </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                  <input
                    required
                    value={editingProd.name}
                    onChange={(e) => setEditingProd({ ...editingProd, name: e.target.value })}
                    placeholder="Product Name"
                    className="px-3 py-2 border border-[#D8D1C5] bg-[#FAF8F4]"
                  />
                  <input
                    required
                    value={editingProd.sku}
                    onChange={(e) => setEditingProd({ ...editingProd, sku: e.target.value })}
                    placeholder="SKU"
                    className="px-3 py-2 border border-[#D8D1C5] bg-[#FAF8F4]"
                  />
                  <select
                    value={editingProd.categoryId}
                    onChange={(e) => setEditingProd({ ...editingProd, categoryId: e.target.value })}
                    className="px-3 py-2 border border-[#D8D1C5] bg-[#FAF8F4]"
                  >
                    {categories
                      .filter((c) => !c.isVirtual)
                      .map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                  </select>
                  <input
                    type="number"
                    required
                    value={editingProd.sellingPrice}
                    onChange={(e) =>
                      setEditingProd({ ...editingProd, sellingPrice: Number(e.target.value) })
                    }
                    placeholder="Selling Price ₹"
                    className="px-3 py-2 border border-[#D8D1C5] bg-[#FAF8F4] tabular-nums"
                  />
                  <input
                    type="number"
                    required
                    value={editingProd.originalPrice}
                    onChange={(e) =>
                      setEditingProd({ ...editingProd, originalPrice: Number(e.target.value) })
                    }
                    placeholder="Original Price ₹"
                    className="px-3 py-2 border border-[#D8D1C5] bg-[#FAF8F4] tabular-nums"
                  />
                  <select
                    value={editingProd.subcategoryId}
                    onChange={(e) =>
                      setEditingProd({ ...editingProd, subcategoryId: e.target.value })
                    }
                    className="px-3 py-2 border border-[#D8D1C5] bg-[#FAF8F4]"
                  >
                    {subcategories
                      .filter((s) => s.categoryId === editingProd.categoryId)
                      .map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                  </select>
                </div>

                <textarea
                  rows={2}
                  value={editingProd.description}
                  onChange={(e) => setEditingProd({ ...editingProd, description: e.target.value })}
                  placeholder="Product description..."
                  className="w-full px-3 py-2 text-xs border border-[#D8D1C5] bg-[#FAF8F4]"
                />

                <div className="flex flex-wrap items-center gap-4 text-xs">
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editingProd.isNewArrival}
                      onChange={(e) =>
                        setEditingProd({ ...editingProd, isNewArrival: e.target.checked })
                      }
                    />
                    New Arrival
                  </label>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editingProd.isSoldOut}
                      onChange={(e) =>
                        setEditingProd({ ...editingProd, isSoldOut: e.target.checked })
                      }
                    />
                    Sold Out
                  </label>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={!editingProd.isDemoInventory}
                      onChange={(e) =>
                        setEditingProd({ ...editingProd, isDemoInventory: !e.target.checked })
                      }
                    />
                    Verified Real Inventory
                  </label>
                </div>

                <div className="flex flex-wrap items-center gap-4 pt-2">
                  <label className="inline-flex items-center gap-2 px-4 py-2 border border-[#111111] text-xs font-medium cursor-pointer hover:bg-[#F4F0E8]">
                    <Upload className="w-3.5 h-3.5" />
                    {uploadingImg ? 'Uploading...' : 'Upload Store Photo (JPEG/PNG/WebP)'}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) void handleProductPhotoUpload(f);
                      }}
                    />
                  </label>
                  <button
                    type="submit"
                    className="px-6 py-2 bg-[#111111] text-white text-xs font-semibold hover:bg-[#C86D1F] cursor-pointer"
                  >
                    Save Product
                  </button>
                </div>
              </form>
            )}

            <input
              type="search"
              value={prodSearch}
              onChange={(e) => setProdSearch(e.target.value)}
              placeholder="Search products by name, ID, SKU, or category..."
              className="w-full max-w-md px-4 py-2.5 text-xs bg-white border border-[#D8D1C5] outline-none"
            />

            <div className="bg-white border border-[#E6E0D6] overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="border-b border-[#E6E0D6] text-[#5C564E] bg-[#FAF8F4]">
                  <tr>
                    <th className="py-3 px-4">Product</th>
                    <th className="py-3 px-4">ID / SKU</th>
                    <th className="py-3 px-4">Price</th>
                    <th className="py-3 px-4">Total Stock</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E6E0D6]">
                  {filteredAdminProducts.map((p) => (
                    <tr key={p.id}>
                      <td className="py-3 px-4 flex items-center gap-3 min-w-[200px]">
                        <div className="w-10 h-12 shrink-0 bg-[#F4F0E8]">
                          <GarmentVisual src={p.images[0]} alt={p.name} className="w-full h-full" />
                        </div>
                        <span className="font-medium text-[#111111] truncate max-w-[220px]">
                          {p.name}
                        </span>
                      </td>
                      <td className="py-3 px-4 tabular-nums text-[#5C564E]">{p.sku}</td>
                      <td className="py-3 px-4 tabular-nums font-medium">
                        {formatINR(p.sellingPrice)}
                      </td>
                      <td className="py-3 px-4 tabular-nums">{getTotalProductStock(p)}</td>
                      <td className="py-3 px-4 text-[#5C564E]">
                        {p.isSoldOut ? 'Sold Out' : p.isDemoInventory ? 'Demo' : 'Verified'}
                      </td>
                      <td className="py-3 px-4 text-right space-x-3 whitespace-nowrap">
                        <button
                          onClick={() => setEditingProd(p)}
                          className="text-[#C86D1F] hover:underline cursor-pointer"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => void deleteProduct(p)}
                          className="text-red-600 hover:underline cursor-pointer"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'categories' && (
          <div className="space-y-6 max-w-3xl">
            <h1 className="font-display text-4xl font-semibold">Categories</h1>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!newCatName.trim()) return;
                const id = newCatName.toLowerCase().replace(/[^a-z0-9]+/g, '-');
                await setDoc(doc(db, 'categories', id), {
                  id,
                  name: newCatName.trim(),
                  slug: id,
                  description: `${newCatName.trim()} collection at Vastra Cloth Store.`,
                  imageUrl: banners[0]?.imageUrl || '',
                  sortOrder: categories.length + 1,
                  active: true,
                  updatedAt: serverTimestamp(),
                });
                setNewCatName('');
                showToast('Category added.', 'success');
                await refreshCatalog();
              }}
              className="flex gap-3 bg-white border border-[#E6E0D6] p-5"
            >
              <input
                required
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                placeholder="New category name"
                className="flex-1 px-3 py-2 text-xs border border-[#D8D1C5] bg-[#FAF8F4]"
              />
              <button type="submit" className="px-5 py-2 bg-[#111111] text-white text-xs cursor-pointer">
                Add Category
              </button>
            </form>
            <div className="bg-white border border-[#E6E0D6] divide-y divide-[#E6E0D6]">
              {categories.map((c) => (
                <div key={c.id} className="px-5 py-3.5 flex items-center justify-between text-xs">
                  <span className="font-medium text-[#111111]">{c.name}</span>
                  <span className="text-[#8E867B]">{c.id}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'subcategories' && (
          <div className="space-y-6 max-w-3xl">
            <h1 className="font-display text-4xl font-semibold">Subcategories</h1>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!newSubName.trim()) return;
                const slug = newSubName.toLowerCase().replace(/[^a-z0-9]+/g, '-');
                const id = `${newSubCatId}--${slug}`;
                await setDoc(doc(db, 'subcategories', id), {
                  id,
                  categoryId: newSubCatId,
                  name: newSubName.trim(),
                  slug,
                  active: true,
                  updatedAt: serverTimestamp(),
                });
                setNewSubName('');
                showToast('Subcategory added.', 'success');
                await refreshCatalog();
              }}
              className="flex flex-wrap gap-3 bg-white border border-[#E6E0D6] p-5"
            >
              <select
                value={newSubCatId}
                onChange={(e) => setNewSubCatId(e.target.value)}
                className="px-3 py-2 text-xs border border-[#D8D1C5] bg-[#FAF8F4]"
              >
                {categories
                  .filter((c) => !c.isVirtual)
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
              </select>
              <input
                required
                value={newSubName}
                onChange={(e) => setNewSubName(e.target.value)}
                placeholder="Subcategory name"
                className="flex-1 min-w-[180px] px-3 py-2 text-xs border border-[#D8D1C5] bg-[#FAF8F4]"
              />
              <button type="submit" className="px-5 py-2 bg-[#111111] text-white text-xs cursor-pointer">
                Add Subcategory
              </button>
            </form>
            <div className="bg-white border border-[#E6E0D6] divide-y divide-[#E6E0D6] max-h-[480px] overflow-y-auto">
              {subcategories.map((s) => (
                <div key={s.id} className="px-5 py-3 flex items-center justify-between text-xs">
                  <span className="font-medium text-[#111111]">{s.name}</span>
                  <span className="text-[#8E867B]">{s.categoryId}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'stock' && (
          <div className="space-y-6">
            <h1 className="font-display text-4xl font-semibold">Stock Management</h1>
            <select
              value={stockProductId}
              onChange={(e) => setStockProductId(e.target.value)}
              className="w-full max-w-lg px-4 py-2.5 text-xs bg-white border border-[#D8D1C5]"
            >
              {products.slice(0, 120).map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.sku})
                </option>
              ))}
            </select>

            {stockProd && (
              <div className="bg-white border border-[#E6E0D6] p-6 overflow-x-auto">
                <p className="text-sm font-semibold mb-4">{stockProd.name}</p>
                <table className="w-full text-xs text-left">
                  <thead className="border-b border-[#E6E0D6] text-[#5C564E]">
                    <tr>
                      <th className="py-2 pr-4">Colour</th>
                      {GARMENT_SIZES.map((sz) => (
                        <th key={sz} className="py-2 px-2">
                          {sz}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E6E0D6]">
                    {stockProd.colors.map((c) => (
                      <tr key={c.name}>
                        <td className="py-3 pr-4 font-medium">{c.name}</td>
                        {GARMENT_SIZES.map((sz) => {
                          const val = stockProd.stockByColorSize?.[c.name]?.[sz] ?? 0;
                          return (
                            <td key={sz} className="py-2 px-2">
                              <input
                                type="number"
                                min={0}
                                defaultValue={val}
                                onBlur={(e) => {
                                  const next = Number(e.target.value);
                                  if (next !== val) void updateStockCell(c.name, sz, next);
                                }}
                                className="w-16 px-2 py-1 border border-[#D8D1C5] tabular-nums"
                              />
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div className="bg-white border border-[#E6E0D6] p-6">
              <h2 className="font-display text-2xl font-semibold mb-3">Inventory History</h2>
              {invHistory.length === 0 ? (
                <p className="text-xs text-[#5C564E]">No stock adjustments logged yet.</p>
              ) : (
                <div className="divide-y divide-[#E6E0D6] text-xs">
                  {invHistory.map((h) => (
                    <div key={h.id} className="py-2.5 flex justify-between">
                      <span>
                        {h.productName} · {h.color} / {h.size} ({h.reason})
                      </span>
                      <span className="tabular-nums font-medium">
                        {h.delta >= 0 ? `+${h.delta}` : h.delta} → {h.newStock}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {tab === 'orders' && (() => {
          const statusTabs: Array<'All' | OrderStatus> = [
            'All',
            'Pending',
            'Confirmed',
            'Processing',
            'Shipped',
            'Delivered',
            'Cancelled',
          ];
          const filteredOrders =
            orderStatusFilter === 'All'
              ? orders
              : orders.filter((o) => o.orderStatus === orderStatusFilter);
          const countForStatus = (st: 'All' | OrderStatus) =>
            st === 'All' ? orders.length : orders.filter((o) => o.orderStatus === st).length;

          const statusBadgeClass = (st: OrderStatus) => {
            if (st === 'Delivered') return 'bg-emerald-50 text-emerald-800 border-emerald-200';
            if (st === 'Shipped') return 'bg-sky-50 text-sky-800 border-sky-200';
            if (st === 'Processing') return 'bg-indigo-50 text-indigo-800 border-indigo-200';
            if (st === 'Confirmed') return 'bg-amber-50 text-amber-800 border-amber-200';
            if (st === 'Cancelled') return 'bg-red-50 text-red-700 border-red-200';
            return 'bg-[#F4F0E8] text-[#5C564E] border-[#E6E0D6]';
          };

          return (
            <div className="space-y-6">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h1 className="font-display text-4xl font-semibold">Orders ({orders.length})</h1>
                  <p className="text-xs text-[#5C564E] mt-1">
                    Manage WhatsApp customer orders, view product photos, and update delivery status.
                  </p>
                </div>
              </div>

              {/* Status Filter Tabs */}
              <div className="flex flex-wrap gap-2">
                {statusTabs.map((st) => {
                  const active = orderStatusFilter === st;
                  return (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setOrderStatusFilter(st)}
                      className={`px-3.5 py-2 text-xs font-medium border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#111111] text-white border-[#111111]'
                          : 'bg-white text-[#5C564E] border-[#E6E0D6] hover:border-[#111111]'
                      }`}
                    >
                      {st}{' '}
                      <span className={active ? 'text-[#FAF8F4]/75' : 'text-[#8E867B]'}>
                        ({countForStatus(st)})
                      </span>
                    </button>
                  );
                })}
              </div>

              {filteredOrders.length === 0 ? (
                <p className="text-sm text-[#5C564E] bg-white border border-[#E6E0D6] p-8">
                  No {orderStatusFilter === 'All' ? '' : `${orderStatusFilter.toLowerCase()} `}
                  orders found.
                </p>
              ) : (
                <div className="space-y-4">
                  {filteredOrders.map((ord) => {
                    const custWaDigits = (ord.whatsapp || ord.phone || '').replace(/\D/g, '');
                    const waDigitsFull =
                      custWaDigits.length === 10 ? `91${custWaDigits}` : custWaDigits;
                    const customerChatUrl = waDigitsFull
                      ? `https://wa.me/${waDigitsFull}?text=${encodeURIComponent(
                          `Hello ${ord.customerName}, regarding your Vastra Cloth Store order ${ord.orderId} (Status: ${ord.orderStatus}).`
                        )}`
                      : '';
                    return (
                      <div key={ord.orderId} className="bg-white border border-[#E6E0D6] p-6 space-y-4">
                        <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-[#E6E0D6] text-xs">
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="font-semibold text-sm text-[#111111] tabular-nums">
                                {ord.orderId}
                              </p>
                              <span
                                className={`px-2 py-0.5 text-[11px] font-medium border ${statusBadgeClass(
                                  ord.orderStatus
                                )}`}
                              >
                                {ord.orderStatus}
                              </span>
                            </div>
                            <p className="font-semibold text-[#111111]">{ord.customerName}</p>
                            <p className="text-[#5C564E] tabular-nums">
                              Mobile: {ord.phone}
                              {ord.whatsapp && ord.whatsapp !== ord.phone
                                ? ` · WhatsApp: ${ord.whatsapp}`
                                : ''}
                            </p>
                            <p className="text-[#5C564E]">
                              {ord.address}, {ord.city}
                              {ord.state ? `, ${ord.state}` : ''} - {ord.pincode}
                            </p>
                            <p className="text-[11px] text-[#8E867B]">
                              Placed on {formatDateShort(ord.createdAt)} · {ord.whatsappStatus}
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-2.5">
                            <span className="font-semibold text-base text-[#111111] tabular-nums mr-1">
                              {formatINR(ord.total)}
                            </span>
                            <select
                              value={ord.orderStatus}
                              onChange={(e) =>
                                void handleOrderStatusUpdate(ord, e.target.value as OrderStatus)
                              }
                              className="px-2.5 py-1.5 border border-[#D8D1C5] bg-[#FAF8F4]"
                            >
                              {[
                                'Pending',
                                'Confirmed',
                                'Processing',
                                'Shipped',
                                'Delivered',
                                'Cancelled',
                              ].map((st) => (
                                <option key={st} value={st}>
                                  {st}
                                </option>
                              ))}
                            </select>
                            {ord.orderStatus === 'Pending' && (
                              <button
                                onClick={() => void handleConfirmOrderAndCreditLoyalty(ord)}
                                className="px-3 py-1.5 bg-[#111111] text-white hover:bg-[#C86D1F] transition-colors cursor-pointer"
                              >
                                Confirm Order
                              </button>
                            )}
                            {ord.orderStatus !== 'Cancelled' && ord.orderStatus !== 'Delivered' && (
                              <button
                                type="button"
                                onClick={() => void handleOrderStatusUpdate(ord, 'Cancelled')}
                                className="inline-flex items-center gap-1 px-3 py-1.5 border border-red-300 text-red-700 hover:bg-red-50 cursor-pointer"
                              >
                                <XCircle className="w-3.5 h-3.5" />
                                Cancel Order
                              </button>
                            )}
                            {customerChatUrl && (
                              <a
                                href={customerChatUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 px-3 py-1.5 border border-[#111111] text-[#111111] hover:bg-[#F4F0E8]"
                              >
                                <MessageCircle className="w-3.5 h-3.5" />
                                WhatsApp
                              </a>
                            )}
                          </div>
                        </div>

                        {/* Ordered Items with Product Images */}
                        {ord.items && ord.items.length > 0 && (
                          <div className="space-y-2.5">
                            <p className="text-[11px] font-semibold text-[#5C564E] uppercase tracking-wider">
                              Ordered Products ({ord.items.length})
                            </p>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                              {ord.items.map((item, idx) => (
                                <div
                                  key={`${ord.orderId}-${item.productId}-${idx}`}
                                  className="flex items-center gap-3 p-2.5 bg-[#FAF8F4] border border-[#E6E0D6] text-xs"
                                >
                                  <div className="w-12 h-16 shrink-0 bg-[#F4F0E8] overflow-hidden border border-[#E6E0D6]">
                                    <GarmentVisual
                                      src={item.imageUrl}
                                      alt={item.name}
                                      className="w-full h-full"
                                    />
                                  </div>
                                  <div className="flex-1 min-w-0">
                                    <p className="font-medium text-[#111111] truncate">
                                      {item.name}
                                    </p>
                                    <p className="text-[#5C564E]">
                                      {item.color} · Size {item.size} · Qty {item.quantity}
                                    </p>
                                    <div className="flex items-center gap-2 mt-0.5 tabular-nums">
                                      <span className="font-semibold text-[#111111]">
                                        {formatINR(item.unitPrice * item.quantity)}
                                      </span>
                                      <span className="text-[11px] text-[#8E867B]">
                                        ({formatINR(item.unitPrice)} each)
                                      </span>
                                      {item.imageUrl && (
                                        <a
                                          href={item.imageUrl}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          className="inline-flex items-center gap-0.5 text-[11px] text-[#C86D1F] hover:underline ml-auto"
                                        >
                                          Photo <ExternalLink className="w-3 h-3" />
                                        </a>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })()}

        {tab === 'leads' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between gap-4">
              <h1 className="font-display text-4xl font-semibold">Customers</h1>
              <button
                onClick={exportLeadsCsv}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#111111] text-white text-xs font-medium cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" /> Export CSV
              </button>
            </div>
            <div className="bg-white border border-[#E6E0D6] overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-[#FAF8F4] border-b border-[#E6E0D6] text-[#5C564E]">
                  <tr>
                    <th className="py-3 px-4">Name</th>
                    <th className="py-3 px-4">Mobile</th>
                    <th className="py-3 px-4">WhatsApp Consent</th>
                    <th className="py-3 px-4">Source</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E6E0D6]">
                  {leads.map((l) => (
                    <tr key={l.id}>
                      <td className="py-3 px-4 font-medium">{l.name}</td>
                      <td className="py-3 px-4 tabular-nums">{l.phone}</td>
                      <td className="py-3 px-4">{l.marketingConsent ? 'Opted In' : 'No'}</td>
                      <td className="py-3 px-4 text-[#5C564E]">{l.source}</td>
                    </tr>
                  ))}
                  {leads.length === 0 && (
                    <tr>
                      <td colSpan={4} className="py-8 text-center text-[#5C564E]">
                        No customer leads captured yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'reviews' && (
          <div className="space-y-6 max-w-3xl">
            <h1 className="font-display text-4xl font-semibold">Reviews</h1>
            <div className="space-y-3">
              {reviews.map((r) => (
                <div key={r.id} className="bg-white border border-[#E6E0D6] p-5 flex justify-between gap-4">
                  <div className="text-xs">
                    <p className="font-semibold text-[#111111]">
                      {r.authorName} · {r.rating}/5
                    </p>
                    <p className="text-[#5C564E] mt-1">{r.comment}</p>
                  </div>
                  {!r.id.startsWith('sample-') && (
                    <button
                      onClick={async () => {
                        await deleteDoc(doc(db, 'reviews', r.id));
                        await refreshCatalog();
                      }}
                      className="text-red-600 cursor-pointer"
                      aria-label="Delete review"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'coupons' && (
          <div className="space-y-6 max-w-3xl">
            <h1 className="font-display text-4xl font-semibold">Coupons</h1>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const code = couponCode.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
                if (!code) return;
                await setDoc(doc(db, 'coupons', code), {
                  code,
                  discountType: couponType,
                  value: Number(couponVal),
                  minOrder: Number(couponMin),
                  active: true,
                  updatedAt: serverTimestamp(),
                });
                setCouponCode('');
                showToast(`Coupon ${code} saved.`, 'success');
                await refreshCatalog();
              }}
              className="grid grid-cols-2 md:grid-cols-5 gap-3 bg-white border border-[#E6E0D6] p-5 text-xs"
            >
              <input
                required
                value={couponCode}
                onChange={(e) => setCouponCode(e.target.value)}
                placeholder="CODE"
                className="px-3 py-2 border border-[#D8D1C5] uppercase"
              />
              <select
                value={couponType}
                onChange={(e) => setCouponType(e.target.value as 'percent' | 'flat')}
                className="px-3 py-2 border border-[#D8D1C5]"
              >
                <option value="percent">% Off</option>
                <option value="flat">Flat ₹</option>
              </select>
              <input
                type="number"
                value={couponVal}
                onChange={(e) => setCouponVal(Number(e.target.value))}
                placeholder="Value"
                className="px-3 py-2 border border-[#D8D1C5] tabular-nums"
              />
              <input
                type="number"
                value={couponMin}
                onChange={(e) => setCouponMin(Number(e.target.value))}
                placeholder="Min ₹"
                className="px-3 py-2 border border-[#D8D1C5] tabular-nums"
              />
              <button type="submit" className="bg-[#111111] text-white font-medium cursor-pointer">
                Save
              </button>
            </form>

            <div className="bg-white border border-[#E6E0D6] divide-y divide-[#E6E0D6]">
              {coupons.map((c) => (
                <div key={c.id} className="px-5 py-3.5 flex items-center justify-between text-xs">
                  <div>
                    <span className="font-semibold text-[#111111]">{c.code}</span> ·{' '}
                    {c.discountType === 'percent' ? `${c.value}%` : formatINR(c.value)} off above{' '}
                    {formatINR(c.minOrder)}
                  </div>
                  <button
                    onClick={async () => {
                      await deleteDoc(doc(db, 'coupons', c.id));
                      await refreshCatalog();
                    }}
                    className="text-red-600 cursor-pointer"
                  >
                    Delete
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'banners' && bannerDraft && (
          <div className="space-y-6 max-w-2xl">
            <h1 className="font-display text-4xl font-semibold">Website Banners</h1>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await setDoc(doc(db, 'banners', bannerDraft.id), {
                  ...bannerDraft,
                  updatedAt: serverTimestamp(),
                });
                showToast('Homepage banner updated.', 'success');
                await refreshCatalog();
              }}
              className="bg-white border border-[#E6E0D6] p-6 space-y-4 text-xs"
            >
              <input
                value={bannerDraft.title}
                onChange={(e) => setBannerDraft({ ...bannerDraft, title: e.target.value })}
                className="w-full px-3 py-2 border border-[#D8D1C5]"
                placeholder="Headline"
              />
              <textarea
                rows={2}
                value={bannerDraft.subtitle}
                onChange={(e) => setBannerDraft({ ...bannerDraft, subtitle: e.target.value })}
                className="w-full px-3 py-2 border border-[#D8D1C5]"
                placeholder="Subtitle"
              />
              <input
                value={bannerDraft.ctaLabel}
                onChange={(e) => setBannerDraft({ ...bannerDraft, ctaLabel: e.target.value })}
                className="w-full px-3 py-2 border border-[#D8D1C5]"
                placeholder="Button label"
              />
              <label className="inline-flex items-center gap-2 px-4 py-2 border border-[#111111] cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                Upload Banner Image
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    const up = await uploadStoreImage(f, 'banner', () => user.getIdToken());
                    setBannerDraft({ ...bannerDraft, imageUrl: up.url });
                  }}
                />
              </label>
              <div>
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-[#111111] text-white font-semibold cursor-pointer"
                >
                  Publish Banner
                </button>
              </div>
            </form>
          </div>
        )}

        {tab === 'festivals' && (
          <div className="space-y-6 max-w-3xl">
            <h1 className="font-display text-4xl font-semibold">Festival WhatsApp Greetings</h1>
            <p className="text-xs text-[#5C564E]">
              Eligible opted-in recipients: <strong className="text-[#111111]">{revenueStats.optedInLeads}</strong>.
              Messages are sent strictly to customers who gave explicit WhatsApp consent.
            </p>
            <form
              onSubmit={handleSendFestivalCampaign}
              className="bg-white border border-[#E6E0D6] p-6 space-y-4 text-xs"
            >
              <select
                value={festName}
                onChange={(e) => setFestName(e.target.value)}
                className="w-full px-3 py-2 border border-[#D8D1C5]"
              >
                {FESTIVAL_PRESETS.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
              <input
                required
                value={festTitle}
                onChange={(e) => setFestTitle(e.target.value)}
                className="w-full px-3 py-2 border border-[#D8D1C5]"
                placeholder="Greeting Headline"
              />
              <textarea
                required
                rows={3}
                value={festMsg}
                onChange={(e) => setFestMsg(e.target.value)}
                className="w-full px-3 py-2 border border-[#D8D1C5]"
                placeholder="Festival message..."
              />
              <label className="inline-flex items-center gap-2 px-4 py-2 border border-[#111111] cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                Upload Festival Poster
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    const up = await uploadStoreImage(f, 'festival', () => user.getIdToken());
                    setFestImg(up.url);
                    showToast('Festival poster uploaded.', 'success');
                  }}
                />
              </label>
              <div>
                <button
                  type="submit"
                  disabled={festBusy}
                  className="px-6 py-2.5 bg-[#111111] text-white font-semibold hover:bg-[#C86D1F] cursor-pointer"
                >
                  {festBusy ? 'Saving...' : 'Save Greeting Campaign'}
                </button>
              </div>
            </form>

            {leads.filter((l) => l.marketingConsent).length > 0 && (
              <div className="bg-white border border-[#E6E0D6] p-6 space-y-3">
                <h2 className="font-display text-xl font-semibold text-[#111111]">
                  Send Directly to Opted-In Customers
                </h2>
                <div className="divide-y divide-[#E6E0D6] text-xs">
                  {leads
                    .filter((l) => l.marketingConsent)
                    .map((l) => {
                      const cleanPhone = l.phone.replace(/\D/g, '');
                      const phoneWithCode = cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone;
                      const fullImg = festImg
                        ? festImg.startsWith('/')
                          ? `${window.location.origin}${festImg}`
                          : festImg
                        : '';
                      const text = `${festTitle}\n\n${festMsg}${fullImg ? `\n\nPoster: ${fullImg}` : ''}\n\n— Vastra Cloth Store, Kamalanagar`;
                      return (
                        <div key={l.id} className="py-2.5 flex items-center justify-between gap-3">
                          <div>
                            <p className="font-medium text-[#111111]">{l.name}</p>
                            <p className="text-[#5C564E] tabular-nums">{l.phone}</p>
                          </div>
                          <a
                            href={`https://wa.me/${phoneWithCode}?text=${encodeURIComponent(text)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#111111] text-white hover:bg-[#C86D1F] transition-colors"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            Send
                          </a>
                        </div>
                      );
                    })}
                </div>
              </div>
            )}

            <div className="bg-white border border-[#E6E0D6] divide-y divide-[#E6E0D6]">
              {campaigns.map((c) => (
                <div key={c.id} className="p-4 flex justify-between text-xs">
                  <div>
                    <p className="font-semibold">{c.festival} — {c.title}</p>
                    <p className="text-[#5C564E]">{c.status} · {c.recipientCount} opted-in</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'offers' && (() => {
          const offerProducts = products.filter((p) => p.isOffer || p.discountPercent > 0);
          return (
            <div className="space-y-6">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h1 className="font-display text-4xl font-semibold">
                    Offers ({offerProducts.length})
                  </h1>
                  <p className="text-xs text-[#5C564E] mt-1">
                    Discounted styles currently featured on your storefront Offers page.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setTab('products')}
                  className="px-4 py-2 bg-[#111111] text-white text-xs font-medium hover:bg-[#C86D1F] transition-colors cursor-pointer"
                >
                  Manage in Products
                </button>
              </div>
              {offerProducts.length === 0 ? (
                <p className="text-sm text-[#5C564E] bg-white border border-[#E6E0D6] p-8">
                  No active product offers yet. Edit any product to set a discount or mark it as an
                  offer.
                </p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {offerProducts.slice(0, 60).map((p) => (
                    <div
                      key={p.id}
                      className="bg-white border border-[#E6E0D6] p-4 flex items-center gap-3 text-xs"
                    >
                      <div className="w-14 h-18 shrink-0 bg-[#F4F0E8] overflow-hidden">
                        <GarmentVisual src={p.images[0] || ''} alt={p.name} className="w-full h-full" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-[#111111] truncate">{p.name}</p>
                        <p className="text-[#C86D1F] font-semibold mt-0.5 tabular-nums">
                          {p.discountPercent}% OFF · {formatINR(p.sellingPrice)}
                        </p>
                        <p className="text-[11px] text-[#8E867B] line-through tabular-nums">
                          {formatINR(p.originalPrice)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingProd(p);
                          setTab('products');
                        }}
                        className="px-3 py-1.5 border border-[#D8D1C5] hover:border-[#111111] cursor-pointer shrink-0"
                      >
                        Edit
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })()}

        {tab === 'integrations' && (
          <div className="space-y-6 max-w-2xl">
            <h1 className="font-display text-4xl font-semibold">WhatsApp Settings</h1>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await setDoc(doc(db, 'settings', 'store'), {
                  ...settingsDraft,
                  updatedAt: serverTimestamp(),
                });
                showToast('WhatsApp settings saved.', 'success');
                await refreshCatalog();
              }}
              className="bg-white border border-[#E6E0D6] p-6 space-y-4 text-xs leading-relaxed"
            >
              <div className="flex justify-between items-center pb-3 border-b border-[#E6E0D6]">
                <span className="font-semibold text-sm">Direct WhatsApp Orders</span>
                <span className="text-emerald-700 font-semibold">Active</span>
              </div>
              <p className="text-[#5C564E]">
                All storefront orders open directly in WhatsApp with order ID, customer details,
                sizes, colours, quantities, prices, and accessible product image links.
              </p>
              <div>
                <label className="block text-[#5C564E] font-medium mb-1">
                  Store WhatsApp Number (with country code, e.g. 919000177713)
                </label>
                <input
                  required
                  value={settingsDraft.whatsappNumber}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, whatsappNumber: e.target.value })
                  }
                  placeholder="919000177713"
                  className="w-full px-3 py-2 border border-[#D8D1C5] tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[#5C564E] font-medium mb-1">
                  WhatsApp Message Header Prefix
                </label>
                <input
                  value={settingsDraft.whatsappTemplatePrefix}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, whatsappTemplatePrefix: e.target.value })
                  }
                  placeholder="Vastra Cloth Store Order"
                  className="w-full px-3 py-2 border border-[#D8D1C5]"
                />
              </div>
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-[#111111] text-white font-semibold hover:bg-[#C86D1F] transition-colors cursor-pointer"
                >
                  Save WhatsApp Settings
                </button>
                <a
                  href={`https://wa.me/${(settingsDraft.whatsappNumber || '919000177713').replace(/\D/g, '')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 border border-[#111111] text-[#111111] hover:bg-[#F4F0E8]"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  Test Store WhatsApp Link
                </a>
              </div>
            </form>
          </div>
        )}

        {tab === 'ownership' && (() => {
          const copyText = async (text: string, key: string, msg: string) => {
            try {
              await navigator.clipboard.writeText(text);
              setCopiedKey(key);
              showToast(msg, 'success');
              window.setTimeout(() => setCopiedKey((prev) => (prev === key ? '' : prev)), 2500);
            } catch {
              showToast('Could not copy automatically. Please select and copy manually.', 'error');
            }
          };

          const handleCreateTransferInvite = async (e: React.FormEvent) => {
            e.preventDefault();
            if (!isPrimaryOwner || !user?.email) return;
            const targetEmail = transferEmail.trim().toLowerCase();
            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(targetEmail)) {
              showToast('Enter a valid email address for the new owner.', 'error');
              return;
            }
            if (targetEmail === user.email.toLowerCase()) {
              showToast('You are already the primary owner of this store.', 'error');
              return;
            }
            if (!transferConfirm) {
              showToast('Confirm the transfer checkbox before creating an invite.', 'error');
              return;
            }

            setTransferBusy(true);
            try {
              const inviteId = crypto.randomUUID().replace(/-/g, '');
              const expiresAtMs = Date.now() + 7 * 24 * 60 * 60 * 1000;
              await setDoc(doc(db, 'ownershipInvites', inviteId), {
                inviteId,
                fromOwnerUid: user.uid,
                fromOwnerEmail: user.email.toLowerCase(),
                targetEmail,
                status: 'pending',
                expiresAtMs,
                createdAt: serverTimestamp(),
              });
              setTransferEmail('');
              setTransferConfirm(false);
              showToast('Ownership invitation created. Share the link with the new owner.', 'success');
              await loadAdminRecords();
            } catch (err) {
              handleFirestoreError(err, OperationType.CREATE, 'ownershipInvites');
            } finally {
              setTransferBusy(false);
            }
          };

          const handleCancelInvite = async (inviteId: string) => {
            try {
              await updateDoc(doc(db, 'ownershipInvites', inviteId), {
                status: 'cancelled',
              });
              showToast('Invitation cancelled.', 'info');
              await loadAdminRecords();
            } catch (err) {
              handleFirestoreError(err, OperationType.UPDATE, `ownershipInvites/${inviteId}`);
            }
          };

          const handleAddCollaborator = async (e: React.FormEvent) => {
            e.preventDefault();
            if (!isPrimaryOwner) return;
            const uid = collabUid.trim();
            const email = collabEmail.trim().toLowerCase();
            if (!/^[a-zA-Z0-9_-]{4,128}$/.test(uid)) {
              showToast('Enter a valid Account UID for the collaborator.', 'error');
              return;
            }
            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
              showToast('Enter a valid email address.', 'error');
              return;
            }
            setCollabBusy(true);
            try {
              await setDoc(doc(db, 'admins', uid), {
                uid,
                email,
                role: 'manager',
                createdAt: serverTimestamp(),
              });
              setCollabUid('');
              setCollabEmail('');
              showToast('Collaborator access granted.', 'success');
              await loadAdminRecords();
            } catch (err) {
              handleFirestoreError(err, OperationType.CREATE, `admins/${uid}`);
            } finally {
              setCollabBusy(false);
            }
          };

          const handleRemoveCollaborator = async (uid: string) => {
            try {
              await deleteDoc(doc(db, 'admins', uid));
              showToast('Collaborator access revoked.', 'info');
              await loadAdminRecords();
            } catch (err) {
              handleFirestoreError(err, OperationType.DELETE, `admins/${uid}`);
            }
          };

          return (
            <div className="space-y-8 max-w-3xl">
              <div>
                <p className="text-xs text-[#C86D1F] font-medium">Security &amp; Access</p>
                <h1 className="font-display text-4xl font-semibold text-[#111111]">
                  Ownership &amp; Team Access
                </h1>
              </div>

              {/* Current Owner & Account Security */}
              <div className="bg-white border border-[#E6E0D6] p-6 space-y-4 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E6E0D6] pb-3">
                  <div>
                    <p className="text-[#5C564E]">Primary Owner</p>
                    <p className="text-sm font-semibold text-[#111111]">
                      {primaryOwnerEmail || user.email}
                    </p>
                  </div>
                  <span className="px-2.5 py-1 bg-[#FAF8F4] border border-[#E6E0D6] font-medium text-[#111111]">
                    Your Role: {isPrimaryOwner ? 'Primary Owner' : 'Collaborator'}
                  </span>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[#5C564E]">Your Account UID</p>
                    <p className="font-mono text-[11px] text-[#111111] break-all">{user.uid}</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => void copyText(user.uid, 'my-uid', 'Account UID copied.')}
                      className="inline-flex items-center gap-1.5 px-3 py-2 border border-[#D8D1C5] hover:border-[#111111] cursor-pointer"
                    >
                      {copiedKey === 'my-uid' ? (
                        <Check className="w-3.5 h-3.5 text-emerald-700" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      Copy UID
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        if (!user.email) return;
                        try {
                          await resetPassword(user.email);
                          showToast(`Password reset email sent to ${user.email}.`, 'success');
                        } catch {
                          showToast('Unable to send password reset email right now.', 'error');
                        }
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-2 border border-[#111111] hover:bg-[#F4F0E8] cursor-pointer"
                    >
                      <KeyRound className="w-3.5 h-3.5" />
                      Change / Reset Password
                    </button>
                  </div>
                </div>
              </div>

              {/* Transfer Website Ownership (Email Only) */}
              {isPrimaryOwner ? (
                <form
                  onSubmit={handleCreateTransferInvite}
                  className="bg-white border border-[#E6E0D6] p-6 space-y-4 text-xs"
                >
                  <div className="flex items-center gap-2 border-b border-[#E6E0D6] pb-3">
                    <ShieldCheck className="w-4 h-4 text-[#C86D1F]" />
                    <h2 className="font-display text-2xl font-semibold text-[#111111]">
                      Transfer Website Ownership
                    </h2>
                  </div>
                  <p className="text-[#5C564E] leading-relaxed">
                    Enter only the new owner&apos;s email address — no passwords or database keys
                    are shared. A secure invitation link will be generated so they can verify their
                    email and accept full control. All products, orders, customers, and settings
                    stay intact. Your admin access is removed automatically once they accept.
                  </p>
                  <div>
                    <label className="block text-[#5C564E] mb-1">New Owner Email Address</label>
                    <input
                      type="email"
                      required
                      value={transferEmail}
                      onChange={(e) => setTransferEmail(e.target.value)}
                      placeholder="newowner@example.com"
                      className="w-full px-3.5 py-2.5 border border-[#D8D1C5] bg-[#FAF8F4] outline-none focus:border-[#111111]"
                    />
                  </div>
                  <label className="flex items-start gap-2.5 cursor-pointer text-[#111111]">
                    <input
                      type="checkbox"
                      checked={transferConfirm}
                      onChange={(e) => setTransferConfirm(e.target.checked)}
                      className="mt-0.5"
                    />
                    <span>
                      I confirm transferring full primary ownership to this email and understand my
                      admin access will be removed once the transfer is accepted.
                    </span>
                  </label>
                  <button
                    type="submit"
                    disabled={transferBusy}
                    className="px-6 py-2.5 bg-[#111111] text-white font-semibold hover:bg-[#C86D1F] transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {transferBusy ? 'Creating Invitation...' : 'Send Ownership Invitation'}
                  </button>
                </form>
              ) : (
                <div className="bg-white border border-[#E6E0D6] p-6 text-xs text-[#5C564E]">
                  Only the current Primary Owner ({primaryOwnerEmail || 'store owner'}) can initiate
                  an ownership transfer or manage collaborator permissions.
                </div>
              )}

              {/* Ownership Invitations */}
              {isPrimaryOwner && ownershipInvites.length > 0 && (
                <div className="bg-white border border-[#E6E0D6] p-6 space-y-4">
                  <h2 className="font-display text-2xl font-semibold text-[#111111]">
                    Ownership Invitations
                  </h2>
                  <p className="text-[11px] text-[#5C564E]">
                    No email server is required — deliver the verification link directly using Email
                    Draft, WhatsApp, or Copy Link.
                  </p>
                  <div className="divide-y divide-[#E6E0D6] text-xs">
                    {ownershipInvites.map((inv) => {
                      const inviteUrl = `${window.location.origin}/?acceptOwnership=${inv.inviteId}`;
                      const isExpired =
                        inv.status === 'pending' &&
                        typeof inv.expiresAtMs === 'number' &&
                        inv.expiresAtMs <= Date.now();
                      const statusLabel = isExpired ? 'expired' : inv.status;
                      const mailSubject = 'Ownership Transfer Invitation — Vastra Cloth Store';
                      const mailBody = `Hello,\n\nYou have been invited to become the primary owner of Vastra Cloth Store.\n\nOpen the link below, sign in with ${inv.targetEmail}, verify your email, and confirm to accept ownership:\n\n${inviteUrl}\n\nThis link expires on ${new Date(
                        inv.expiresAtMs
                      ).toLocaleDateString('en-IN')}.`;

                      return (
                        <div key={inv.inviteId} className="py-4 space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <p className="font-semibold text-[#111111]">{inv.targetEmail}</p>
                              <p className="text-[11px] text-[#5C564E]">
                                Status: <strong className="capitalize">{statusLabel}</strong> ·
                                Expires{' '}
                                {new Date(inv.expiresAtMs).toLocaleDateString('en-IN', {
                                  day: 'numeric',
                                  month: 'short',
                                  year: 'numeric',
                                })}
                              </p>
                            </div>
                            {inv.status === 'pending' && !isExpired && (
                              <button
                                type="button"
                                onClick={() => void handleCancelInvite(inv.inviteId)}
                                className="text-red-600 hover:underline cursor-pointer"
                              >
                                Cancel Invite
                              </button>
                            )}
                          </div>
                          {inv.status === 'pending' && !isExpired && (
                            <div className="flex flex-wrap gap-2">
                              <button
                                type="button"
                                onClick={() =>
                                  void copyText(inviteUrl, inv.inviteId, 'Invite link copied.')
                                }
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#111111] text-white hover:bg-[#C86D1F] cursor-pointer"
                              >
                                {copiedKey === inv.inviteId ? (
                                  <Check className="w-3.5 h-3.5" />
                                ) : (
                                  <Copy className="w-3.5 h-3.5" />
                                )}
                                Copy Invite Link
                              </button>
                              <a
                                href={`mailto:${encodeURIComponent(inv.targetEmail)}?subject=${encodeURIComponent(
                                  mailSubject
                                )}&body=${encodeURIComponent(mailBody)}`}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#111111] hover:bg-[#F4F0E8]"
                              >
                                <Mail className="w-3.5 h-3.5" />
                                Open Email Draft
                              </a>
                              <a
                                href={`https://wa.me/?text=${encodeURIComponent(mailBody)}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#D8D1C5] hover:border-[#111111]"
                              >
                                <MessageCircle className="w-3.5 h-3.5" />
                                Share on WhatsApp
                              </a>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Optional Collaborator Access */}
              <div className="bg-white border border-[#E6E0D6] p-6 space-y-4 text-xs">
                <div className="flex items-center gap-2 border-b border-[#E6E0D6] pb-3">
                  <UserPlus className="w-4 h-4 text-[#C86D1F]" />
                  <h2 className="font-display text-2xl font-semibold text-[#111111]">
                    Collaborator Access
                  </h2>
                </div>
                <p className="text-[#5C564E] leading-relaxed">
                  Previous owners are removed automatically upon transfer. If the new owner wants to
                  grant someone limited manager access to help run the store, enter their email and
                  Account UID below.
                </p>

                {isPrimaryOwner && (
                  <form onSubmit={handleAddCollaborator} className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <input
                      type="email"
                      required
                      value={collabEmail}
                      onChange={(e) => setCollabEmail(e.target.value)}
                      placeholder="Collaborator email"
                      className="px-3 py-2 border border-[#D8D1C5] bg-[#FAF8F4]"
                    />
                    <input
                      type="text"
                      required
                      value={collabUid}
                      onChange={(e) => setCollabUid(e.target.value)}
                      placeholder="Collaborator Account UID"
                      className="px-3 py-2 border border-[#D8D1C5] bg-[#FAF8F4]"
                    />
                    <button
                      type="submit"
                      disabled={collabBusy}
                      className="px-4 py-2 bg-[#111111] text-white font-medium hover:bg-[#C86D1F] cursor-pointer disabled:opacity-50"
                    >
                      Grant Manager Access
                    </button>
                  </form>
                )}

                <div className="divide-y divide-[#E6E0D6]">
                  {collaborators.length === 0 ? (
                    <p className="py-3 text-[#8E867B]">No additional collaborators added.</p>
                  ) : (
                    collaborators.map((c) => (
                      <div key={c.uid} className="py-3 flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="font-medium text-[#111111]">
                            {c.email}{' '}
                            <span className="text-[#8E867B] font-normal capitalize">({c.role})</span>
                          </p>
                          <p className="font-mono text-[10px] text-[#8E867B]">{c.uid}</p>
                        </div>
                        {isPrimaryOwner && c.uid !== user.uid && (
                          <button
                            type="button"
                            onClick={() => void handleRemoveCollaborator(c.uid)}
                            className="text-red-600 hover:underline cursor-pointer"
                          >
                            Revoke
                          </button>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          );
        })()}

        {tab === 'settings' && (
          <div className="space-y-6 max-w-2xl">
            <h1 className="font-display text-4xl font-semibold">Store Information</h1>
            <div className="bg-white border border-[#E6E0D6] p-5 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div>
                <p className="font-semibold text-[#111111]">Transfer Website Ownership</p>
                <p className="text-[#5C564E]">
                  Hand over full store ownership using only the new owner&apos;s email address.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setTab('ownership')}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#111111] text-white font-medium hover:bg-[#C86D1F] transition-colors cursor-pointer"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                Manage Ownership
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await setDoc(doc(db, 'settings', 'store'), {
                  ...settingsDraft,
                  updatedAt: serverTimestamp(),
                });
                showToast('Store settings saved.', 'success');
                await refreshCatalog();
              }}
              className="bg-white border border-[#E6E0D6] p-6 space-y-4 text-xs"
            >
              <div>
                <label className="block text-[#5C564E] mb-1">Store Name</label>
                <input
                  value={settingsDraft.storeName}
                  onChange={(e) => setSettingsDraft({ ...settingsDraft, storeName: e.target.value })}
                  className="w-full px-3 py-2 border border-[#D8D1C5]"
                />
              </div>
              <div>
                <label className="block text-[#5C564E] mb-1">Address</label>
                <textarea
                  rows={2}
                  value={settingsDraft.address}
                  onChange={(e) => setSettingsDraft({ ...settingsDraft, address: e.target.value })}
                  className="w-full px-3 py-2 border border-[#D8D1C5]"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[#5C564E] mb-1">WhatsApp Number</label>
                  <input
                    value={settingsDraft.whatsappNumber}
                    onChange={(e) =>
                      setSettingsDraft({ ...settingsDraft, whatsappNumber: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-[#D8D1C5]"
                  />
                </div>
                <div>
                  <label className="block text-[#5C564E] mb-1">Opening Hours</label>
                  <input
                    value={settingsDraft.openingHours}
                    onChange={(e) =>
                      setSettingsDraft({ ...settingsDraft, openingHours: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-[#D8D1C5]"
                  />
                </div>
                <div>
                  <label className="block text-[#5C564E] mb-1">Loyalty Points per ₹100</label>
                  <input
                    type="number"
                    value={settingsDraft.loyaltyPointsPerHundred}
                    onChange={(e) =>
                      setSettingsDraft({
                        ...settingsDraft,
                        loyaltyPointsPerHundred: Number(e.target.value),
                      })
                    }
                    className="w-full px-3 py-2 border border-[#D8D1C5] tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[#5C564E] mb-1">Free Delivery Threshold (₹)</label>
                  <input
                    type="number"
                    value={settingsDraft.freeDeliveryThreshold}
                    onChange={(e) =>
                      setSettingsDraft({
                        ...settingsDraft,
                        freeDeliveryThreshold: Number(e.target.value),
                      })
                    }
                    className="w-full px-3 py-2 border border-[#D8D1C5] tabular-nums"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="px-6 py-2.5 bg-[#111111] text-white font-semibold hover:bg-[#C86D1F] cursor-pointer"
              >
                Save Store Settings
              </button>
            </form>
          </div>
        )}
      </main>
    </div>
  );
}

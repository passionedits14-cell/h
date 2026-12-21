import React, { useState } from 'react';
import { addDoc, collection, deleteDoc, doc, serverTimestamp, updateDoc } from 'firebase/firestore';
import { Award, LogOut, MapPin, Package, Plus, Trash2, XCircle } from 'lucide-react';
import { GarmentVisual } from '../components/GarmentVisual';
import { useStore } from '../context/StoreContext';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { formatDateShort, formatINR } from '../lib/format';

export function AccountPage({ defaultTab = 'profile' }: { defaultTab?: 'profile' | 'orders' | 'rewards' }) {
  const {
    user,
    userProfile,
    isAdmin,
    setAuthModalOpen,
    logout,
    myOrders,
    addresses,
    loyaltyAccount,
    loyaltyTransactions,
    refreshUserData,
    navigate,
    showToast,
  } = useStore();

  const [tab, setTab] = useState<'profile' | 'orders' | 'rewards'>(defaultTab);
  const [addrForm, setAddrForm] = useState({
    fullName: '',
    phone: '',
    addressLine: '',
    city: 'Anantapur',
    state: 'Andhra Pradesh',
    pincode: '515001',
    label: 'Home' as 'Home' | 'Work' | 'Other',
  });
  const [addingAddr, setAddingAddr] = useState(false);
  const [confirmCancelOrderId, setConfirmCancelOrderId] = useState('');
  const [cancellingOrderId, setCancellingOrderId] = useState('');

  if (!user) {
    return (
      <div className="max-w-lg mx-auto px-5 py-20 text-center">
        <h1 className="font-display text-4xl font-semibold text-[#111111] mb-3">
          My Account
        </h1>
        <p className="text-sm text-[#5C564E] mb-7">
          Sign in to view your orders, track deliveries, manage saved addresses, and check loyalty
          rewards.
        </p>
        <button
          onClick={() => setAuthModalOpen(true)}
          className="px-7 py-3 bg-[#111111] text-white text-xs font-semibold hover:bg-[#C86D1F] transition-colors cursor-pointer"
        >
          Sign In / Create Account
        </button>
      </div>
    );
  }

  const handleSaveAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await addDoc(collection(db, 'users', user.uid, 'addresses'), {
        ownerId: user.uid,
        fullName: addrForm.fullName.trim(),
        phone: addrForm.phone.trim(),
        whatsapp: addrForm.phone.trim(),
        addressLine: addrForm.addressLine.trim(),
        city: addrForm.city.trim(),
        state: addrForm.state.trim(),
        pincode: addrForm.pincode.trim(),
        label: addrForm.label,
        isDefault: addresses.length === 0,
        createdAt: serverTimestamp(),
      });
      setAddingAddr(false);
      setAddrForm({ ...addrForm, fullName: '', phone: '', addressLine: '' });
      showToast('Address saved.', 'success');
      await refreshUserData();
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `users/${user.uid}/addresses`);
    }
  };

  const handleDeleteAddress = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'users', user.uid, 'addresses', id));
      showToast('Address removed.', 'info');
      await refreshUserData();
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `users/${user.uid}/addresses/${id}`);
    }
  };

  const handleCancelMyOrder = async (orderId: string) => {
    setCancellingOrderId(orderId);
    try {
      await updateDoc(doc(db, 'orders', orderId), {
        orderStatus: 'Cancelled',
        updatedAt: serverTimestamp(),
      });
      setConfirmCancelOrderId('');
      showToast(`Order ${orderId} has been cancelled.`, 'info');
      await refreshUserData();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `orders/${orderId}`);
    } finally {
      setCancellingOrderId('');
    }
  };

  return (
    <div className="max-w-[1440px] mx-auto px-5 md:px-10 py-12">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E6E0D6] mb-8">
        <div>
          <p className="text-xs text-[#C86D1F] font-medium mb-1">Customer Dashboard</p>
          <h1 className="font-display text-4xl font-semibold text-[#111111]">
            {userProfile?.displayName || user.displayName || 'Welcome'}
          </h1>
          <p className="text-xs text-[#5C564E] mt-1">{user.email}</p>
        </div>

        <div className="flex items-center gap-3">
          {isAdmin && (
            <button
              onClick={() => navigate('admin')}
              className="px-4 py-2.5 bg-[#C86D1F] text-white text-xs font-medium hover:bg-[#111111] transition-colors cursor-pointer"
            >
              Owner Dashboard
            </button>
          )}
          <button
            onClick={() => void logout()}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 border border-[#111111] text-xs font-medium hover:bg-[#111111] hover:text-white transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Logout
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-[#E6E0D6] mb-8 overflow-x-auto no-scrollbar">
        {(
          [
            ['profile', 'Profile & Addresses'],
            ['orders', `My Orders (${myOrders.length})`],
            ['rewards', `Loyalty Rewards (${loyaltyAccount?.balance ?? 0} pts)`],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`px-4 py-3 text-xs font-medium border-b-2 whitespace-nowrap cursor-pointer transition-colors ${
              tab === id
                ? 'border-[#C86D1F] text-[#111111]'
                : 'border-transparent text-[#5C564E] hover:text-[#111111]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'profile' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-5 bg-white border border-[#E6E0D6] p-7">
            <h2 className="font-display text-2xl font-semibold text-[#111111] mb-4">
              Account Summary
            </h2>
            <dl className="space-y-3 text-sm">
              <div className="flex justify-between">
                <dt className="text-[#5C564E]">Name</dt>
                <dd className="font-medium text-[#111111]">
                  {userProfile?.displayName || user.displayName || '—'}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#5C564E]">Email</dt>
                <dd className="font-medium text-[#111111]">{user.email}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#5C564E]">Orders Placed</dt>
                <dd className="font-medium tabular-nums">{myOrders.length}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#5C564E]">Loyalty Balance</dt>
                <dd className="font-medium text-[#C86D1F] tabular-nums">
                  {loyaltyAccount?.balance ?? 0} points
                </dd>
              </div>
            </dl>
          </div>

          <div className="lg:col-span-7 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl font-semibold text-[#111111] flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[#C86D1F]" /> Saved Addresses
              </h2>
              <button
                onClick={() => setAddingAddr((v) => !v)}
                className="inline-flex items-center gap-1.5 px-4 py-2 border border-[#111111] text-xs font-medium hover:bg-[#111111] hover:text-white transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Address
              </button>
            </div>

            {addingAddr && (
              <form onSubmit={handleSaveAddress} className="bg-white border border-[#E6E0D6] p-6 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    required
                    placeholder="Full name"
                    value={addrForm.fullName}
                    onChange={(e) => setAddrForm({ ...addrForm, fullName: e.target.value })}
                    className="px-3 py-2 text-xs border border-[#D8D1C5] bg-[#FAF8F4]"
                  />
                  <input
                    required
                    placeholder="Mobile number"
                    value={addrForm.phone}
                    onChange={(e) => setAddrForm({ ...addrForm, phone: e.target.value })}
                    className="px-3 py-2 text-xs border border-[#D8D1C5] bg-[#FAF8F4]"
                  />
                </div>
                <input
                  required
                  placeholder="House/street address"
                  value={addrForm.addressLine}
                  onChange={(e) => setAddrForm({ ...addrForm, addressLine: e.target.value })}
                  className="w-full px-3 py-2 text-xs border border-[#D8D1C5] bg-[#FAF8F4]"
                />
                <div className="grid grid-cols-3 gap-3">
                  <input
                    required
                    value={addrForm.city}
                    onChange={(e) => setAddrForm({ ...addrForm, city: e.target.value })}
                    className="px-3 py-2 text-xs border border-[#D8D1C5] bg-[#FAF8F4]"
                  />
                  <input
                    required
                    value={addrForm.pincode}
                    onChange={(e) => setAddrForm({ ...addrForm, pincode: e.target.value })}
                    className="px-3 py-2 text-xs border border-[#D8D1C5] bg-[#FAF8F4]"
                  />
                  <select
                    value={addrForm.label}
                    onChange={(e) =>
                      setAddrForm({ ...addrForm, label: e.target.value as 'Home' | 'Work' | 'Other' })
                    }
                    className="px-3 py-2 text-xs border border-[#D8D1C5] bg-[#FAF8F4]"
                  >
                    <option value="Home">Home</option>
                    <option value="Work">Work</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#111111] text-white text-xs font-medium cursor-pointer"
                >
                  Save Address
                </button>
              </form>
            )}

            {addresses.length === 0 ? (
              <p className="text-xs text-[#5C564E] bg-white border border-[#E6E0D6] p-6">
                No saved addresses yet.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {addresses.map((addr) => (
                  <div key={addr.id} className="bg-white border border-[#E6E0D6] p-5 relative">
                    <button
                      onClick={() => void handleDeleteAddress(addr.id)}
                      className="absolute top-4 right-4 text-[#8E867B] hover:text-red-600 cursor-pointer"
                      aria-label="Delete address"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                    <p className="text-[11px] font-semibold text-[#C86D1F] mb-1">{addr.label}</p>
                    <p className="text-sm font-medium text-[#111111]">{addr.fullName}</p>
                    <p className="text-xs text-[#5C564E] mt-1 leading-relaxed">
                      {addr.addressLine}, {addr.city}, {addr.state} - {addr.pincode}
                    </p>
                    <p className="text-xs text-[#5C564E] mt-1 tabular-nums">{addr.phone}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'orders' && (
        <div className="space-y-5">
          {myOrders.length === 0 ? (
            <div className="bg-white border border-[#E6E0D6] py-16 text-center px-6">
              <Package className="w-9 h-9 text-[#C4BCB0] mx-auto mb-3 stroke-[1.25]" />
              <p className="font-display text-2xl text-[#111111] mb-2">No orders yet</p>
              <button
                onClick={() => navigate('shop', { categoryId: 'all', subcategoryId: 'all' })}
                className="px-6 py-2.5 bg-[#111111] text-white text-xs font-medium cursor-pointer"
              >
                Start Shopping
              </button>
            </div>
          ) : (
            myOrders.map((ord) => (
              <div key={ord.orderId} className="bg-white border border-[#E6E0D6] p-6">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E6E0D6] mb-4">
                  <div>
                    <p className="text-sm font-semibold text-[#111111] tabular-nums">{ord.orderId}</p>
                    <p className="text-xs text-[#5C564E]">
                      {formatDateShort(ord.createdAt)} · WhatsApp Order ({ord.whatsappStatus})
                    </p>
                  </div>
                  <div className="text-right">
                    <span
                      className={`text-xs font-semibold block ${
                        ord.orderStatus === 'Cancelled' ? 'text-red-700' : 'text-[#C86D1F]'
                      }`}
                    >
                      {ord.orderStatus}
                    </span>
                    <span className="text-sm font-semibold tabular-nums">{formatINR(ord.total)}</span>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {ord.items.map((item, i) => (
                    <div key={`${item.productId}-${i}`} className="flex items-center gap-3 text-xs">
                      <div className="w-12 h-16 shrink-0 bg-[#F4F0E8]">
                        <GarmentVisual src={item.imageUrl} alt={item.name} className="w-full h-full" />
                      </div>
                      <div className="min-w-0">
                        <p className="font-medium text-[#111111] truncate">{item.name}</p>
                        <p className="text-[#5C564E]">
                          {item.color} · {item.size} × {item.quantity}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
                {(ord.orderStatus === 'Pending' || ord.orderStatus === 'Confirmed') && (
                  <div className="mt-4 pt-4 border-t border-[#E6E0D6] flex flex-wrap items-center justify-end gap-2">
                    {confirmCancelOrderId === ord.orderId ? (
                      <>
                        <span className="text-xs text-red-800 mr-1">Cancel this order?</span>
                        <button
                          type="button"
                          disabled={cancellingOrderId === ord.orderId}
                          onClick={() => void handleCancelMyOrder(ord.orderId)}
                          className="px-3.5 py-1.5 bg-red-700 text-white text-xs font-semibold hover:bg-red-800 cursor-pointer disabled:opacity-50"
                        >
                          {cancellingOrderId === ord.orderId ? 'Cancelling...' : 'Yes, Cancel'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmCancelOrderId('')}
                          className="px-3.5 py-1.5 border border-[#D8D1C5] text-xs hover:border-[#111111] cursor-pointer"
                        >
                          Keep Order
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmCancelOrderId(ord.orderId)}
                        className="inline-flex items-center gap-1.5 px-4 py-1.5 border border-red-300 text-red-700 text-xs font-medium hover:bg-red-50 transition-colors cursor-pointer"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        Cancel Order
                      </button>
                    )}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'rewards' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-4 bg-white border border-[#E6E0D6] p-7">
            <Award className="w-8 h-8 text-[#C86D1F] mb-3" />
            <p className="text-xs text-[#5C564E]">Current Balance</p>
            <p className="font-display text-5xl font-semibold text-[#111111] my-2 tabular-nums">
              {loyaltyAccount?.balance ?? 0}
            </p>
            <p className="text-xs text-[#5C564E] leading-relaxed">
              Earn 5 loyalty points for every ₹100 spent on verified paid orders (configurable by
              the store owner).
            </p>
            <div className="mt-5 pt-4 border-t border-[#E6E0D6] flex justify-between text-xs text-[#5C564E] tabular-nums">
              <span>Earned: {loyaltyAccount?.lifetimeEarned ?? 0}</span>
              <span>Redeemed: {loyaltyAccount?.lifetimeRedeemed ?? 0}</span>
            </div>
          </div>

          <div className="lg:col-span-8 bg-white border border-[#E6E0D6] p-7">
            <h2 className="font-display text-2xl font-semibold text-[#111111] mb-4">
              Points History
            </h2>
            {loyaltyTransactions.length === 0 ? (
              <p className="text-xs text-[#5C564E]">No loyalty transactions recorded yet.</p>
            ) : (
              <div className="divide-y divide-[#E6E0D6]">
                {loyaltyTransactions.map((tx) => (
                  <div key={tx.id} className="py-3 flex items-center justify-between text-xs">
                    <div>
                      <p className="font-medium text-[#111111]">{tx.description}</p>
                      <p className="text-[#8E867B]">{formatDateShort(tx.createdAt)}</p>
                    </div>
                    <span
                      className={`font-semibold tabular-nums ${
                        tx.type === 'redeem' ? 'text-red-700' : 'text-emerald-700'
                      }`}
                    >
                      {tx.type === 'redeem' ? '-' : '+'}
                      {tx.points} pts
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

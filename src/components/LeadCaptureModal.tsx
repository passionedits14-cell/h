import React, { useState } from 'react';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';

export function LeadCaptureModal() {
  const { leadModalOpen, setLeadModalOpen, showToast } = useStore();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);

  if (!leadModalOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || phone.trim().length < 6) {
      showToast('Please enter your name and valid mobile number.', 'error');
      return;
    }
    setBusy(true);
    try {
      await addDoc(collection(db, 'leads'), {
        name: name.trim().slice(0, 120),
        phone: phone.trim().slice(0, 20),
        marketingConsent: consent,
        source: 'storefront-popup',
        createdAt: serverTimestamp(),
      });
      showToast('Thank you! Your preferences are saved.', 'success');
      setLeadModalOpen(false);
      setName('');
      setPhone('');
      setConsent(false);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'leads');
      showToast('Unable to save right now. Please try again.', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/45 backdrop-blur-[2px]"
        onClick={() => setLeadModalOpen(false)}
      />
      <div className="relative w-full max-w-md bg-[#FAF8F4] border border-[#E6E0D6] p-8 shadow-2xl">
        <button
          onClick={() => setLeadModalOpen(false)}
          className="absolute top-4 right-4 w-9 h-9 flex items-center justify-center text-[#5C564E] hover:text-[#111111] cursor-pointer"
          aria-label="Close"
        >
          <X className="w-5 h-5" />
        </button>

        <p className="text-xs text-[#C86D1F] font-medium mb-1">Vastra Anantapur</p>
        <h2 className="font-display text-3xl font-semibold text-[#111111] mb-2">
          Festival Edits &amp; Early Access
        </h2>
        <p className="text-xs text-[#5C564E] leading-relaxed mb-6">
          Receive seasonal arrivals and Sankranti, Ugadi, Dasara, and Diwali offers directly from
          our Kamalanagar store. Use code <span className="font-semibold text-[#111111]">WELCOME100</span> on
          your first order.
        </p>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your full name"
            className="w-full px-3.5 py-2.5 text-sm border border-[#D8D1C5] bg-white outline-none focus:border-[#111111]"
          />
          <input
            type="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="Mobile number (+91 ...)"
            className="w-full px-3.5 py-2.5 text-sm border border-[#D8D1C5] bg-white outline-none focus:border-[#111111]"
          />
          <label className="flex items-start gap-2.5 text-xs text-[#5C564E] leading-relaxed cursor-pointer">
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
              className="mt-0.5 accent-[#C86D1F]"
            />
            <span>
              I agree to receive optional festival greetings and store updates from Vastra Cloth
              Store on WhatsApp.
            </span>
          </label>
          <button
            type="submit"
            disabled={busy}
            className="w-full py-3 bg-[#111111] text-white text-xs font-medium hover:bg-[#C86D1F] transition-colors disabled:opacity-50 cursor-pointer"
          >
            {busy ? 'Saving...' : 'Save Preferences'}
          </button>
        </form>
      </div>
    </div>
  );
}

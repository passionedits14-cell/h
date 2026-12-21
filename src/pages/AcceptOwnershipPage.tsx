import React, { useCallback, useEffect, useState } from 'react';
import {
  doc,
  getDoc,
  serverTimestamp,
  writeBatch,
} from 'firebase/firestore';
import {
  AlertCircle,
  CheckCircle2,
  KeyRound,
  LogOut,
  MailCheck,
  ShieldCheck,
  Store,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { db } from '../lib/firebase';
import type { OwnershipInviteRecord } from '../types';

type InviteLoadState =
  | 'loading'
  | 'ready'
  | 'not-found'
  | 'mismatch'
  | 'expired'
  | 'cancelled'
  | 'already-accepted'
  | 'error';

export function AcceptOwnershipPage() {
  const {
    user,
    authReady,
    pendingInviteId,
    clearPendingInvite,
    signInWithGoogle,
    setAuthModalOpen,
    resendVerificationEmail,
    resetPassword,
    logout,
    refreshUserData,
    navigate,
    showToast,
  } = useStore();

  const [loadState, setLoadState] = useState<InviteLoadState>('loading');
  const [invite, setInvite] = useState<OwnershipInviteRecord | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [errorText, setErrorText] = useState('');
  const [verifyBusy, setVerifyBusy] = useState(false);

  const loadInvite = useCallback(async () => {
    if (!pendingInviteId) {
      setLoadState('not-found');
      return;
    }
    if (!user || !user.emailVerified) {
      setLoadState('loading');
      return;
    }

    setLoadState('loading');
    setErrorText('');
    try {
      const snap = await getDoc(doc(db, 'ownershipInvites', pendingInviteId));
      if (!snap.exists()) {
        setLoadState('not-found');
        return;
      }
      const data = snap.data() as OwnershipInviteRecord;
      setInvite(data);

      const userEmail = (user.email || '').toLowerCase();
      if (data.status === 'accepted') {
        setLoadState('already-accepted');
        return;
      }
      if (data.status === 'cancelled') {
        setLoadState('cancelled');
        return;
      }
      if (data.targetEmail.toLowerCase() !== userEmail) {
        setLoadState('mismatch');
        return;
      }
      if (typeof data.expiresAtMs === 'number' && data.expiresAtMs <= Date.now()) {
        setLoadState('expired');
        return;
      }
      setLoadState('ready');
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.toLowerCase().includes('permission') || msg.toLowerCase().includes('insufficient')) {
        setLoadState('mismatch');
      } else {
        setErrorText('Could not load this ownership invitation. Please try again.');
        setLoadState('error');
      }
    }
  }, [pendingInviteId, user]);

  useEffect(() => {
    if (completed) return;
    if (authReady && user && user.emailVerified) {
      void loadInvite();
    }
  }, [authReady, completed, loadInvite, user]);

  const handleCheckVerification = async () => {
    if (!user) return;
    setVerifyBusy(true);
    try {
      await user.reload();
      await user.getIdToken(true);
      await refreshUserData();
      if (user.emailVerified) {
        showToast('Email verified. Checking invitation...', 'success');
        await loadInvite();
      } else {
        showToast('Your email is still not verified. Please click the link in your inbox.', 'info');
      }
    } catch {
      showToast('Could not refresh verification status.', 'error');
    } finally {
      setVerifyBusy(false);
    }
  };

  const handleAcceptOwnership = async () => {
    if (!user || !invite || !confirmed) return;
    setSubmitting(true);
    setErrorText('');

    try {
      const userEmail = (user.email || '').toLowerCase();
      const existingAdminSnap = await getDoc(doc(db, 'admins', user.uid));

      const batch = writeBatch(db);

      // 1. Set authoritative ownership document to new owner
      batch.set(doc(db, 'ownership', 'current'), {
        ownerEmail: userEmail,
        ownerUid: user.uid,
        previousOwnerEmail: invite.fromOwnerEmail.toLowerCase(),
        lastInviteId: invite.inviteId,
        transferredAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      // 2. Grant full owner admin entry for new owner
      if (existingAdminSnap.exists()) {
        batch.update(doc(db, 'admins', user.uid), {
          email: userEmail,
          role: 'owner',
        });
      } else {
        batch.set(doc(db, 'admins', user.uid), {
          uid: user.uid,
          email: userEmail,
          role: 'owner',
          createdAt: serverTimestamp(),
        });
      }

      // 3. Remove previous owner's admin registry entry automatically
      if (invite.fromOwnerUid && invite.fromOwnerUid !== user.uid) {
        batch.delete(doc(db, 'admins', invite.fromOwnerUid));
      }

      // 4. Mark invitation accepted atomically
      batch.update(doc(db, 'ownershipInvites', invite.inviteId), {
        status: 'accepted',
        acceptedByUid: user.uid,
        acceptedAt: serverTimestamp(),
      });

      await batch.commit();
      await user.getIdToken(true);
      await refreshUserData();

      setCompleted(true);
      showToast('Ownership transfer complete! You are now the primary owner.', 'success');
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Transfer could not be completed. Verify the invitation is still active.';
      setErrorText(msg);
      showToast('Ownership transfer failed.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoToAdmin = () => {
    clearPendingInvite();
    navigate('admin');
  };

  const handleGoHome = () => {
    clearPendingInvite();
    navigate('home');
  };

  if (!pendingInviteId && !completed) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center p-6 bg-[#FAF8F4]">
        <div className="max-w-md w-full bg-white border border-[#E6E0D6] p-8 text-center">
          <AlertCircle className="w-8 h-8 text-[#C86D1F] mx-auto mb-3" />
          <h1 className="font-display text-3xl font-semibold text-[#111111] mb-2">
            No Invitation Found
          </h1>
          <p className="text-xs text-[#5C564E] mb-6 leading-relaxed">
            This link does not contain a valid Vastra Cloth Store ownership transfer invitation.
          </p>
          <button
            onClick={handleGoHome}
            className="px-6 py-2.5 bg-[#111111] text-white text-xs font-semibold hover:bg-[#C86D1F] transition-colors cursor-pointer"
          >
            Return to Storefront
          </button>
        </div>
      </div>
    );
  }

  if (!authReady) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center text-sm text-[#5C564E]">
        Checking authentication...
      </div>
    );
  }

  if (completed) {
    return (
      <div className="min-h-[75vh] flex items-center justify-center p-6 bg-[#FAF8F4]">
        <div className="max-w-lg w-full bg-white border border-[#E6E0D6] p-8 md:p-10 text-center space-y-5">
          <CheckCircle2 className="w-11 h-11 text-emerald-700 mx-auto" />
          <div>
            <p className="text-xs text-emerald-700 font-semibold mb-1">Transfer Confirmed</p>
            <h1 className="font-display text-3xl md:text-4xl font-semibold text-[#111111]">
              You Now Own Vastra Cloth Store
            </h1>
          </div>
          <p className="text-xs text-[#5C564E] leading-relaxed">
            Primary administrator access has been transferred to{' '}
            <strong className="text-[#111111]">{user?.email}</strong>. All products, categories,
            orders, customer records, and store settings are preserved, and the previous owner&apos;s
            admin access has been removed.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
            <button
              onClick={handleGoToAdmin}
              className="px-6 py-3 bg-[#111111] text-white text-xs font-semibold hover:bg-[#C86D1F] transition-colors cursor-pointer"
            >
              Open Admin Dashboard
            </button>
            <button
              onClick={async () => {
                if (!user?.email) return;
                try {
                  await resetPassword(user.email);
                  showToast(`Password reset email sent to ${user.email}.`, 'success');
                } catch {
                  showToast('Unable to send reset email right now.', 'error');
                }
              }}
              className="inline-flex items-center justify-center gap-1.5 px-5 py-3 border border-[#111111] text-xs font-medium hover:bg-[#F4F0E8] transition-colors cursor-pointer"
            >
              <KeyRound className="w-3.5 h-3.5" />
              Set / Reset Password
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-[75vh] flex items-center justify-center p-6 bg-[#FAF8F4]">
        <div className="max-w-md w-full bg-white border border-[#E6E0D6] p-8 text-center space-y-5">
          <Store className="w-9 h-9 text-[#C86D1F] mx-auto" />
          <div>
            <p className="text-xs text-[#C86D1F] font-medium mb-1">Ownership Transfer</p>
            <h1 className="font-display text-3xl font-semibold text-[#111111]">
              Sign In to Accept
            </h1>
          </div>
          <p className="text-xs text-[#5C564E] leading-relaxed">
            You have been invited to become the primary owner of Vastra Cloth Store. Sign in with
            the exact invited email address to verify your identity — no shared passwords required.
          </p>
          <div className="space-y-3">
            <button
              onClick={() => void signInWithGoogle()}
              className="w-full py-3 bg-[#111111] text-white text-xs font-semibold hover:bg-[#C86D1F] transition-colors cursor-pointer"
            >
              Continue with Google
            </button>
            <button
              onClick={() => setAuthModalOpen(true)}
              className="w-full py-3 border border-[#111111] text-xs font-medium hover:bg-[#F4F0E8] transition-colors cursor-pointer"
            >
              Sign In / Create Account with Email
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!user.emailVerified) {
    return (
      <div className="min-h-[75vh] flex items-center justify-center p-6 bg-[#FAF8F4]">
        <div className="max-w-md w-full bg-white border border-[#E6E0D6] p-8 text-center space-y-5">
          <MailCheck className="w-9 h-9 text-[#C86D1F] mx-auto" />
          <h1 className="font-display text-3xl font-semibold text-[#111111]">
            Verify Your Email First
          </h1>
          <p className="text-xs text-[#5C564E] leading-relaxed">
            Before ownership can be transferred, please verify your email address (
            <strong className="text-[#111111]">{user.email}</strong>).
          </p>
          <div className="space-y-2.5">
            <button
              onClick={async () => {
                setVerifyBusy(true);
                try {
                  await resendVerificationEmail();
                  showToast('Verification email sent. Check your inbox.', 'success');
                } catch {
                  showToast('Could not send verification email right now.', 'error');
                } finally {
                  setVerifyBusy(false);
                }
              }}
              disabled={verifyBusy}
              className="w-full py-3 bg-[#111111] text-white text-xs font-semibold hover:bg-[#C86D1F] transition-colors cursor-pointer disabled:opacity-60"
            >
              Send Verification Email
            </button>
            <button
              onClick={() => void handleCheckVerification()}
              disabled={verifyBusy}
              className="w-full py-3 border border-[#111111] text-xs font-medium hover:bg-[#F4F0E8] transition-colors cursor-pointer disabled:opacity-60"
            >
              I&apos;ve Verified — Check Again
            </button>
            <button
              onClick={() => void logout()}
              className="inline-flex items-center gap-1.5 text-xs text-[#5C564E] underline cursor-pointer pt-2"
            >
              <LogOut className="w-3.5 h-3.5" /> Switch Account
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[75vh] flex items-center justify-center p-6 bg-[#FAF8F4]">
      <div className="max-w-xl w-full bg-white border border-[#E6E0D6] p-8 md:p-10 space-y-6">
        {loadState === 'loading' && (
          <p className="text-center text-sm text-[#5C564E] py-8">
            Verifying your ownership invitation...
          </p>
        )}

        {(loadState === 'not-found' ||
          loadState === 'mismatch' ||
          loadState === 'expired' ||
          loadState === 'cancelled' ||
          loadState === 'already-accepted' ||
          loadState === 'error') && (
          <div className="text-center space-y-4">
            <AlertCircle className="w-9 h-9 text-red-600 mx-auto" />
            <h1 className="font-display text-3xl font-semibold text-[#111111]">
              {loadState === 'mismatch' && 'Signed In with Different Email'}
              {loadState === 'expired' && 'Invitation Expired'}
              {loadState === 'cancelled' && 'Invitation Cancelled'}
              {loadState === 'already-accepted' && 'Invitation Already Accepted'}
              {loadState === 'not-found' && 'Invitation Unavailable'}
              {loadState === 'error' && 'Unable to Load Invitation'}
            </h1>
            <p className="text-xs text-[#5C564E] leading-relaxed">
              {loadState === 'mismatch' &&
                `You are currently signed in as ${user.email}, which does not match the invited owner email for this transfer link.`}
              {loadState === 'expired' &&
                'This ownership transfer invitation has expired. Ask the current owner to generate a new invitation link.'}
              {loadState === 'cancelled' &&
                'The current owner cancelled this ownership transfer invitation.'}
              {loadState === 'already-accepted' &&
                'This ownership transfer has already been completed.'}
              {loadState === 'not-found' &&
                'We could not find this invitation. Check that you opened the full link sent to you.'}
              {loadState === 'error' && errorText}
            </p>
            <div className="flex flex-wrap gap-3 justify-center pt-2">
              {loadState === 'already-accepted' && (
                <button
                  onClick={handleGoToAdmin}
                  className="px-5 py-2.5 bg-[#111111] text-white text-xs font-semibold hover:bg-[#C86D1F] cursor-pointer"
                >
                  Open Admin Dashboard
                </button>
              )}
              <button
                onClick={() => void logout()}
                className="px-5 py-2.5 border border-[#111111] text-xs font-medium hover:bg-[#F4F0E8] cursor-pointer"
              >
                Switch Account
              </button>
              <button
                onClick={handleGoHome}
                className="px-5 py-2.5 text-xs text-[#5C564E] underline cursor-pointer"
              >
                Return to Storefront
              </button>
            </div>
          </div>
        )}

        {loadState === 'ready' && invite && (
          <>
            <div className="border-b border-[#E6E0D6] pb-4">
              <div className="flex items-center gap-2 text-[#C86D1F] text-xs font-semibold mb-1">
                <ShieldCheck className="w-4 h-4" />
                Verified Email Invitation
              </div>
              <h1 className="font-display text-3xl md:text-4xl font-semibold text-[#111111]">
                Accept Website Ownership
              </h1>
              <p className="text-xs text-[#5C564E] mt-1">
                Vastra Cloth Store · Kamalanagar, Anantapur
              </p>
            </div>

            <div className="bg-[#FAF8F4] border border-[#E6E0D6] p-4 space-y-2 text-xs">
              <div className="flex justify-between gap-4">
                <span className="text-[#5C564E]">Current Owner</span>
                <span className="font-medium text-[#111111]">{invite.fromOwnerEmail}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-[#5C564E]">New Primary Owner</span>
                <span className="font-semibold text-[#111111]">{user.email}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-[#5C564E]">Link Expires</span>
                <span className="text-[#111111] tabular-nums">
                  {new Date(invite.expiresAtMs).toLocaleDateString('en-IN', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  })}
                </span>
              </div>
            </div>

            <div className="space-y-2 text-xs text-[#5C564E] leading-relaxed">
              <p className="font-semibold text-[#111111]">What happens when you accept:</p>
              <ul className="list-disc pl-5 space-y-1">
                <li>
                  You receive full admin control over products, categories, subcategories, images,
                  stock, customer orders, customer leads, store settings, and WhatsApp settings.
                </li>
                <li>
                  All existing store data, products, orders, and customer records stay intact.
                </li>
                <li>
                  The previous owner&apos;s administrative access is removed immediately (you can
                  explicitly grant collaborator access later if needed).
                </li>
              </ul>
            </div>

            {errorText && (
              <div className="bg-red-50 border border-red-200 text-red-800 px-4 py-3 text-xs">
                {errorText}
              </div>
            )}

            <label className="flex items-start gap-2.5 text-xs text-[#111111] cursor-pointer">
              <input
                type="checkbox"
                checked={confirmed}
                onChange={(e) => setConfirmed(e.target.checked)}
                className="mt-0.5"
              />
              <span>
                I confirm that I am accepting primary ownership of Vastra Cloth Store under{' '}
                <strong>{user.email}</strong>.
              </span>
            </label>

            <div className="flex flex-wrap gap-3 pt-1">
              <button
                onClick={() => void handleAcceptOwnership()}
                disabled={!confirmed || submitting}
                className="flex-1 min-w-[200px] py-3 px-6 bg-[#111111] text-white text-xs font-semibold hover:bg-[#C86D1F] transition-colors cursor-pointer disabled:opacity-50"
              >
                {submitting ? 'Completing Transfer...' : 'Accept Ownership & Activate Admin'}
              </button>
              <button
                onClick={handleGoHome}
                className="px-5 py-3 border border-[#D8D1C5] text-xs text-[#5C564E] hover:border-[#111111] cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

import React, { useState } from 'react';
import { X } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export function AuthModal() {
  const {
    authModalOpen,
    setAuthModalOpen,
    signInWithGoogle,
    signInWithEmail,
    signUpWithEmail,
    resetPassword,
  } = useStore();
  const [mode, setMode] = useState<'login' | 'signup' | 'reset'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [busy, setBusy] = useState(false);

  if (!authModalOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setBusy(true);
    try {
      if (mode === 'login') {
        await signInWithEmail(email, password);
      } else if (mode === 'signup') {
        await signUpWithEmail(name, email, password);
      } else {
        await resetPassword(email);
        setInfo('Password reset link sent to your email address.');
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Authentication failed.';
      if (msg.includes('operation-not-allowed')) {
        setError(
          'Email/Password sign-in is not enabled yet in Firebase Console. Use Continue with Google below, or enable Email/Password under Authentication → Sign-in method.'
        );
      } else {
        setError(msg.replace('Firebase: ', ''));
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-[2px]"
        onClick={() => setAuthModalOpen(false)}
      />
      <div className="relative w-full max-w-md bg-white border border-[#E6E0D6] p-8 shadow-2xl">
        <button
          onClick={() => setAuthModalOpen(false)}
          className="absolute top-4 right-4 w-9 h-9 flex items-center justify-center text-[#5C564E] hover:text-[#111111] cursor-pointer"
          aria-label="Close sign in"
        >
          <X className="w-5 h-5" />
        </button>

        <p className="text-xs text-[#C86D1F] font-medium mb-1">Customer Account</p>
        <h2 className="font-display text-3xl font-semibold text-[#111111] mb-2">
          {mode === 'login' ? 'Sign in to Vastra' : mode === 'signup' ? 'Create Account' : 'Reset Password'}
        </h2>
        <p className="text-xs text-[#5C564E] mb-6 leading-relaxed">
          Track orders, save delivery addresses, and earn loyalty points on eligible purchases.
        </p>

        <button
          type="button"
          onClick={() => void signInWithGoogle()}
          className="w-full py-3 border border-[#111111] text-xs font-medium text-[#111111] hover:bg-[#111111] hover:text-white transition-colors mb-5 cursor-pointer"
        >
          Continue with Google
        </button>

        <div className="relative flex items-center gap-3 mb-5">
          <div className="h-px flex-1 bg-[#E6E0D6]" />
          <span className="text-[11px] text-[#8E867B]">or use email</span>
          <div className="h-px flex-1 bg-[#E6E0D6]" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {mode === 'signup' && (
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Full name"
              className="w-full px-3.5 py-2.5 text-sm border border-[#D8D1C5] bg-[#FAF8F4] outline-none focus:border-[#111111]"
            />
          )}
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email address"
            className="w-full px-3.5 py-2.5 text-sm border border-[#D8D1C5] bg-[#FAF8F4] outline-none focus:border-[#111111]"
          />
          {mode !== 'reset' && (
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password"
              className="w-full px-3.5 py-2.5 text-sm border border-[#D8D1C5] bg-[#FAF8F4] outline-none focus:border-[#111111]"
            />
          )}

          {error && <p className="text-xs text-red-700 leading-relaxed">{error}</p>}
          {info && <p className="text-xs text-emerald-700 leading-relaxed">{info}</p>}

          <button
            type="submit"
            disabled={busy}
            className="w-full py-3 bg-[#111111] text-white text-xs font-medium hover:bg-[#C86D1F] transition-colors disabled:opacity-50 cursor-pointer"
          >
            {busy
              ? 'Please wait...'
              : mode === 'login'
              ? 'Sign In'
              : mode === 'signup'
              ? 'Create Account'
              : 'Send Reset Link'}
          </button>
        </form>

        <div className="mt-5 flex items-center justify-between text-xs text-[#5C564E]">
          {mode === 'login' ? (
            <>
              <button onClick={() => setMode('signup')} className="underline hover:text-[#111111] cursor-pointer">
                New customer? Sign up
              </button>
              <button onClick={() => setMode('reset')} className="underline hover:text-[#111111] cursor-pointer">
                Forgot password?
              </button>
            </>
          ) : (
            <button onClick={() => setMode('login')} className="underline hover:text-[#111111] cursor-pointer">
              Back to sign in
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

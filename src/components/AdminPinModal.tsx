import { useState, useEffect, type FormEvent } from 'react';
import { Lock, X } from 'lucide-react';
import { verifyAdminPin } from '../services/storeService';

interface AdminPinModalProps {
  isOpen: boolean;
  isCloudAdmin: boolean;
  onUnlock: () => void;
  onClose: () => void;
}

export function AdminPinModal({
  isOpen,
  isCloudAdmin,
  onUnlock,
  onClose,
}: AdminPinModalProps) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [isChecking, setIsChecking] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setPin('');
      setError('');
      return;
    }

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!pin.trim()) {
      setError('Enter your Admin PIN.');
      return;
    }
    setIsChecking(true);
    setError('');

    try {
      const ok = await verifyAdminPin(pin, isCloudAdmin);
      if (ok) {
        setPin('');
        onUnlock();
      } else {
        setError('Incorrect PIN. Please try again.');
      }
    } finally {
      setIsChecking(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-pin-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-sm bg-white border border-slate-200 rounded-xl shadow-xl p-6 space-y-5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-slate-900">
            <Lock className="w-4 h-4 text-blue-800 shrink-0" aria-hidden="true" />
            <h2 id="admin-pin-title" className="font-display text-base font-bold">
              Admin Access
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close PIN prompt"
            className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="admin-pin-input"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Enter PIN
            </label>
            <input
              id="admin-pin-input"
              type="password"
              inputMode="numeric"
              autoFocus
              maxLength={16}
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              placeholder="••••"
              className="w-full px-3.5 py-2.5 text-base font-mono tracking-widest text-slate-900 bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:border-blue-800 focus:outline-none"
            />
          </div>

          {error && (
            <p role="alert" className="text-xs font-medium text-red-700">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={isChecking}
            className="w-full px-4 py-2.5 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
          >
            {isChecking ? 'Verifying...' : 'Unlock Admin Panel'}
          </button>
        </form>
      </div>
    </div>
  );
}

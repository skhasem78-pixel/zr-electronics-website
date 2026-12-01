import { useState, useEffect } from 'react';
import { Phone, MessageSquare, ExternalLink, Lock } from 'lucide-react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { BUSINESS_INFO, DEFAULT_SECTIONS, type LegalDocType } from './data/businessData';
import { auth, testFirestoreConnection } from './lib/firebase';
import {
  subscribePublishedProducts,
  subscribePublishedSections,
} from './services/storeService';
import type { BusinessSection, CatalogProduct } from './types/catalog';
import { PublicCatalog } from './components/PublicCatalog';
import { CustomerInquiryForm } from './components/CustomerInquiryForm';
import { LegalModal } from './components/LegalModal';
import { AdminPinModal } from './components/AdminPinModal';
import { AdminPanel } from './components/AdminPanel';

const AUTHORIZED_ADMIN_EMAILS = new Set([
  'ranitelecom78@gmail.com',
  'skhasem78@gmail.com',
]);

export default function App() {
  const [sections, setSections] = useState<BusinessSection[]>(DEFAULT_SECTIONS);
  const [products, setProducts] = useState<CatalogProduct[]>([]);
  const [inquirySectionId, setInquirySectionId] = useState<string>(
    DEFAULT_SECTIONS[0].id
  );
  const [prefillNote, setPrefillNote] = useState<string>('');
  const [activeLegalDoc, setActiveLegalDoc] = useState<LegalDocType | null>(null);

  // Strict PIN gate state (Admin data is never mounted until unlocked)
  const [showPinModal, setShowPinModal] = useState(false);
  const [isAdminUnlocked, setIsAdminUnlocked] = useState(false);
  const [currentUser, setCurrentUser] = useState<User | null>(null);

  const isCloudAdmin = Boolean(
    currentUser &&
      currentUser.emailVerified &&
      currentUser.email &&
      AUTHORIZED_ADMIN_EMAILS.has(currentUser.email)
  );

  useEffect(() => {
    void testFirestoreConnection();

    const unsubAuth = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
    });

    const unsubSections = subscribePublishedSections((list) => {
      setSections(list);
      setInquirySectionId((prev) =>
        list.some((s) => s.id === prev) ? prev : list[0]?.id ?? ''
      );
    });

    const unsubProducts = subscribePublishedProducts((list) => {
      setProducts(list);
    });

    const syncFromHash = () => {
      const hash = window.location.hash;
      if (hash === '#privacy-policy') {
        setActiveLegalDoc('privacy');
      } else if (hash === '#terms-of-service') {
        setActiveLegalDoc('terms');
      } else if (hash === '#data-deletion') {
        setActiveLegalDoc('deletion');
      }
    };

    syncFromHash();
    window.addEventListener('hashchange', syncFromHash);

    return () => {
      unsubAuth();
      unsubSections();
      unsubProducts();
      window.removeEventListener('hashchange', syncFromHash);
    };
  }, []);

  const handleSelectForInquiry = (sectionId: string, productName?: string) => {
    setInquirySectionId(sectionId);
    if (productName) {
      setPrefillNote(productName);
    }
    const formEl = document.getElementById('inquiry-form');
    formEl?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-900">
      {/* 1. Clean Top Header */}
      <header className="w-full border-b border-slate-200 bg-white">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <a
            href="#top"
            onClick={() => setIsAdminUnlocked(false)}
            className="font-display text-lg sm:text-xl font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            {BUSINESS_INFO.fullName}
          </a>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <a
              href={BUSINESS_INFO.fleetLedgerUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold text-blue-900 bg-blue-50 border border-blue-200 hover:bg-blue-100 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <span>Open Fleet Ledger App</span>
              <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            </a>

            <a
              href={BUSINESS_INFO.phoneHref}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold text-white bg-blue-800 hover:bg-blue-900 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Phone className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="font-mono tabular-nums">Call {BUSINESS_INFO.phoneDisplay}</span>
            </a>

            <a
              href={BUSINESS_INFO.whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold text-slate-900 bg-white border border-slate-300 hover:border-slate-900 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <MessageSquare className="w-3.5 h-3.5 text-emerald-700 shrink-0" aria-hidden="true" />
              <span>WhatsApp</span>
            </a>
          </div>
        </div>
      </header>

      {/* Main Content: Either PIN-Unlocked Admin Panel OR Clean Public Customer View */}
      <main id="top" className="flex-1 bg-slate-50/40">
        {isAdminUnlocked ? (
          <AdminPanel
            currentUser={currentUser}
            isCloudAdmin={isCloudAdmin}
            onLockExit={() => setIsAdminUnlocked(false)}
          />
        ) : (
          <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-10">
            <PublicCatalog
              sections={sections}
              products={products}
              onSelectForInquiry={handleSelectForInquiry}
            />

            <CustomerInquiryForm
              sections={sections}
              selectedSectionId={inquirySectionId}
              prefillNote={prefillNote}
              onSectionChange={setInquirySectionId}
            />
          </div>
        )}
      </main>

      {/* 3. Official Footer (Meta Business & Google Play Verification) */}
      <footer className="border-t border-slate-200 bg-white">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-4">
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
            <div className="space-y-1.5 text-xs sm:text-sm text-slate-700">
              <p className="font-display font-bold text-slate-900 text-sm sm:text-base">
                {BUSINESS_INFO.fullName}
              </p>
              <address className="not-italic text-slate-600 leading-relaxed">
                Address: {BUSINESS_INFO.address}
              </address>
              <p className="text-slate-700">
                Phone / WhatsApp:{' '}
                <a
                  href={BUSINESS_INFO.phoneHref}
                  className="font-mono tabular-nums text-blue-800 hover:underline"
                >
                  {BUSINESS_INFO.phoneDisplay}
                </a>
                <span aria-hidden="true" className="mx-2 text-slate-300">|</span>
                Email:{' '}
                <a
                  href={BUSINESS_INFO.emailHref}
                  className="font-mono text-blue-800 hover:underline break-all"
                >
                  {BUSINESS_INFO.email}
                </a>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm text-slate-600 shrink-0">
              <button
                type="button"
                onClick={() => setActiveLegalDoc('privacy')}
                className="hover:text-slate-900 underline-offset-4 hover:underline cursor-pointer"
              >
                Privacy Policy
              </button>
              <button
                type="button"
                onClick={() => setActiveLegalDoc('terms')}
                className="hover:text-slate-900 underline-offset-4 hover:underline cursor-pointer"
              >
                Terms of Service
              </button>
              <button
                type="button"
                onClick={() => setActiveLegalDoc('deletion')}
                className="hover:text-slate-900 underline-offset-4 hover:underline cursor-pointer"
              >
                Fleet Ledger Account Deletion
              </button>
              <button
                type="button"
                onClick={() => {
                  if (isAdminUnlocked) {
                    setIsAdminUnlocked(false);
                  } else {
                    setShowPinModal(true);
                  }
                }}
                aria-label="Admin"
                title="Admin"
                className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
              >
                <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Admin</span>
              </button>
            </div>
          </div>
        </div>
      </footer>

      <LegalModal
        activeDoc={activeLegalDoc}
        onSelectDoc={setActiveLegalDoc}
        onClose={() => setActiveLegalDoc(null)}
      />

      <AdminPinModal
        isOpen={showPinModal}
        isCloudAdmin={isCloudAdmin}
        onUnlock={() => {
          setShowPinModal(false);
          setIsAdminUnlocked(true);
        }}
        onClose={() => setShowPinModal(false)}
      />
    </div>
  );
}

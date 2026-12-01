import { useEffect } from 'react';
import { X, Shield, FileText, Trash2 } from 'lucide-react';
import {
  BUSINESS_INFO,
  PRIVACY_POLICY_SECTIONS,
  TERMS_OF_SERVICE_SECTIONS,
  DATA_DELETION_SECTIONS,
  type LegalDocType,
} from '../data/businessData';

interface LegalModalProps {
  activeDoc: LegalDocType | null;
  onSelectDoc: (doc: LegalDocType) => void;
  onClose: () => void;
}

export function LegalModal({ activeDoc, onSelectDoc, onClose }: LegalModalProps) {
  useEffect(() => {
    if (!activeDoc) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [activeDoc, onClose]);

  if (!activeDoc) return null;

  const sections =
    activeDoc === 'privacy'
      ? PRIVACY_POLICY_SECTIONS
      : activeDoc === 'terms'
      ? TERMS_OF_SERVICE_SECTIONS
      : DATA_DELETION_SECTIONS;

  const title =
    activeDoc === 'privacy'
      ? 'Privacy Policy — ZR Electronics & Fleet Ledger'
      : activeDoc === 'terms'
      ? 'Terms of Service — ZR Electronics & Fleet Ledger'
      : 'Account & Data Deletion Policy';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="legal-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-slate-950/70"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="w-full max-w-3xl max-h-[88vh] bg-white border border-slate-200 rounded-xl shadow-xl flex flex-col overflow-hidden">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-start justify-between gap-4 bg-slate-50">
          <div>
            <p className="text-xs font-medium text-slate-500">
              {BUSINESS_INFO.fullName}
              <span aria-hidden="true" className="mx-2 text-slate-300">·</span>
              Effective {BUSINESS_INFO.lastUpdated}
            </p>
            <h2
              id="legal-modal-title"
              className="mt-1 font-display text-lg sm:text-xl font-bold text-slate-900"
            >
              {title}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close legal document"
            className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-200 rounded-lg transition-colors shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Document Switcher Tabs */}
        <div className="px-6 py-2.5 border-b border-slate-200 bg-white flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onSelectDoc('privacy')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeDoc === 'privacy'
                ? 'bg-blue-800 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <Shield className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Privacy Policy</span>
          </button>

          <button
            type="button"
            onClick={() => onSelectDoc('terms')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeDoc === 'terms'
                ? 'bg-blue-800 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <FileText className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Terms of Service</span>
          </button>

          <button
            type="button"
            onClick={() => onSelectDoc('deletion')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeDoc === 'deletion'
                ? 'bg-blue-800 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Account Deletion</span>
          </button>
        </div>

        {/* Scrollable Legal Text */}
        <div className="px-6 py-6 overflow-y-auto space-y-6 text-sm text-slate-700 leading-relaxed">
          {sections.map((section) => (
            <div key={section.heading}>
              <h3 className="font-display text-base font-semibold text-slate-900">
                {section.heading}
              </h3>
              <div className="mt-2 space-y-2.5">
                {section.body.map((paragraph, index) => (
                  <p key={index}>{paragraph}</p>
                ))}
              </div>
            </div>
          ))}

          {/* Official Verification Block Inside Every Policy Document */}
          <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700 space-y-1">
            <p className="font-semibold text-slate-900">
              Official Business &amp; Developer Entity
            </p>
            <p>{BUSINESS_INFO.fullName}</p>
            <p>{BUSINESS_INFO.address}</p>
            <p className="font-mono tabular-nums">
              Phone / WhatsApp: {BUSINESS_INFO.phoneDisplay} · Email: {BUSINESS_INFO.email}
            </p>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between gap-4">
          <a
            href={BUSINESS_INFO.emailHref}
            className="text-xs font-medium text-blue-800 hover:underline"
          >
            Email Compliance Support ({BUSINESS_INFO.email})
          </a>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
          >
            Close Document
          </button>
        </div>
      </div>
    </div>
  );
}

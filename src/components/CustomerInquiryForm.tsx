import { useState, useEffect, type FormEvent } from 'react';
import { CheckCircle2, Send } from 'lucide-react';
import { submitCustomerInquiry } from '../services/storeService';
import type { BusinessSection } from '../types/catalog';

interface CustomerInquiryFormProps {
  sections: BusinessSection[];
  selectedSectionId: string;
  prefillNote: string;
  onSectionChange: (sectionId: string) => void;
}

export function CustomerInquiryForm({
  sections,
  selectedSectionId,
  prefillNote,
  onSectionChange,
}: CustomerInquiryFormProps) {
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [requirement, setRequirement] = useState('');
  const [errorText, setErrorText] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);

  useEffect(() => {
    if (prefillNote) {
      setRequirement((prev) =>
        prev.includes(prefillNote)
          ? prev
          : `Interested in: ${prefillNote}${prev ? `\n${prev}` : ''}`
      );
      setIsSubmitted(false);
    }
  }, [prefillNote]);

  const activeSection =
    sections.find((s) => s.id === selectedSectionId) ?? sections[0];

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!activeSection) {
      setErrorText('Please select a business section.');
      return;
    }

    const cleanName = customerName.trim();
    const cleanPhone = phone.trim();
    const cleanReq = requirement.trim();

    if (cleanName.length < 2) {
      setErrorText('Please enter your name (at least 2 characters).');
      return;
    }
    if (!/^[+0-9\s()-]{7,25}$/.test(cleanPhone)) {
      setErrorText('Please enter a valid phone or WhatsApp number.');
      return;
    }
    if (cleanReq.length < 3) {
      setErrorText('Please describe your requirement.');
      return;
    }

    setErrorText('');
    setIsSubmitting(true);

    try {
      await submitCustomerInquiry({
        sectionId: activeSection.id,
        sectionName: activeSection.name,
        customerName: cleanName,
        phone: cleanPhone,
        requirement: cleanReq,
      });
      setCustomerName('');
      setPhone('');
      setRequirement('');
      setIsSubmitted(true);
    } catch (err) {
      setErrorText(
        err instanceof Error ? err.message : 'Could not send request. Please try again.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section
      id="inquiry-form"
      aria-labelledby="inquiry-heading"
      className="p-6 sm:p-8 rounded-xl border border-slate-200 bg-slate-50/60"
    >
      <h2
        id="inquiry-heading"
        className="font-display text-lg sm:text-xl font-bold text-slate-900"
      >
        Submit Your Requirement
      </h2>
      <p className="mt-1 text-sm text-slate-600">
        Select a business section and share your contact details. Our team will respond directly.
      </p>

      {isSubmitted ? (
        <div
          role="status"
          className="mt-6 p-6 rounded-lg border border-emerald-200 bg-white space-y-3"
        >
          <div className="flex items-center gap-2.5 text-emerald-800">
            <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
            <p className="font-display text-base font-bold">
              Thank You — Request Sent
            </p>
          </div>
          <p className="text-sm text-slate-600">
            Your requirement has been received by জেড আর ইলেকট্রনিক্স (ZR Electronics). We will contact you shortly on your phone or WhatsApp number.
          </p>
          <button
            type="button"
            onClick={() => setIsSubmitted(false)}
            className="px-4 py-2 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
          >
            Submit Another Request
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
          <div>
            <label
              htmlFor="req-section"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Business Section
            </label>
            <select
              id="req-section"
              value={activeSection?.id ?? ''}
              onChange={(e) => onSectionChange(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:border-blue-800 focus:outline-none"
            >
              {sections.map((section) => (
                <option key={section.id} value={section.id}>
                  {section.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="req-name"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Your Name
              </label>
              <input
                id="req-name"
                type="text"
                required
                maxLength={100}
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Enter your name"
                className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:border-blue-800 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="req-phone"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Phone / WhatsApp Number
              </label>
              <input
                id="req-phone"
                type="tel"
                required
                maxLength={25}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98XXXXXXXX"
                className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums text-slate-900 bg-white border border-slate-300 rounded-lg focus:border-blue-800 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="req-details"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Requirement Details
            </label>
            <textarea
              id="req-details"
              rows={3}
              required
              maxLength={1500}
              value={requirement}
              onChange={(e) => setRequirement(e.target.value)}
              placeholder="Describe the item, repair issue, or app requirement..."
              className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:border-blue-800 focus:outline-none resize-y"
            />
          </div>

          {errorText && (
            <p
              role="alert"
              className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5"
            >
              {errorText}
            </p>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-800 hover:bg-blue-900 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Send className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{isSubmitting ? 'Sending...' : 'Submit Request'}</span>
          </button>
        </form>
      )}
    </section>
  );
}

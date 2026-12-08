import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, ArrowUpRight, CheckCircle2, Loader2 } from 'lucide-react';
import { validateDemoForm } from '../lib/validation';
import { apiUrl } from '../lib/api';

interface DemoModalProps {
  isOpen: boolean;
  initialFocus?: string;
  authToken?: string | null;
  signedInUser?: {
    fullName: string;
    companyName: string;
    email: string;
  } | null;
  onClose: () => void;
}

export const DemoModal: React.FC<DemoModalProps> = ({
  isOpen,
  initialFocus,
  authToken,
  signedInUser,
  onClose,
}) => {
  const [name, setName] = useState('');
  const [company, setCompany] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [erp, setErp] = useState('Tally');
  const [teamSize, setTeamSize] = useState('15–50 Distributors');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [referenceId, setReferenceId] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const nameInputRef = useRef<HTMLInputElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      previousFocusRef.current = document.activeElement as HTMLElement | null;
      const prevOverflow = document.documentElement.style.overflow;
      document.documentElement.style.overflow = 'hidden';

      setSubmitted(false);
      setError('');
      setReferenceId('');
      if (signedInUser) {
        setName((prev) => prev || signedInUser.fullName);
        setCompany((prev) => prev || signedInUser.companyName);
        setEmail((prev) => prev || signedInUser.email);
      }
      const timer = window.setTimeout(() => {
        nameInputRef.current?.focus();
      }, 60);
      return () => {
        window.clearTimeout(timer);
        document.documentElement.style.overflow = prevOverflow;
        if (previousFocusRef.current && typeof previousFocusRef.current.focus === 'function') {
          previousFocusRef.current.focus();
        }
      };
    }
  }, [isOpen, initialFocus, signedInUser]);

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    const validationError = validateDemoForm({ name, company, email, phone });
    if (validationError) {
      setError(validationError);
      return;
    }

    setError('');
    setIsSubmitting(true);
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (authToken) {
        headers.Authorization = `Bearer ${authToken}`;
      }
      const res = await fetch(apiUrl('/api/demo'), {
        method: 'POST',
        headers,
        body: JSON.stringify({
          name: name.trim(),
          company: company.trim(),
          email: email.trim(),
          phone: phone.trim(),
          erp,
          teamSize,
          focus: initialFocus,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        referenceId?: string;
      };
      if (!res.ok || !data.ok || !data.referenceId) {
        const hasApiError = typeof data.error === 'string' && data.error.trim().length > 0;
        setError(
          hasApiError
            ? data.error!
            : res.status === 404 || res.status >= 500
              ? 'Demo booking service is temporarily unavailable. Please refresh the page and try again.'
              : 'Could not submit demo request. Please try again.'
        );
        return;
      }
      setReferenceId(data.referenceId);
      setSubmitted(true);
    } catch {
      setError('Network error while submitting demo request. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start sm:items-center justify-center overflow-y-auto safe-p-modal"
          role="dialog"
          aria-modal="true"
          aria-labelledby="demo-modal-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#091B46]/65 backdrop-blur-xs"
          />

          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.97 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="relative my-auto w-full max-w-[520px] max-h-[calc(100dvh-2rem)] dvh-modal-panel overflow-y-auto overscroll-contain bg-white rounded-3xl border border-[#C2D4F6] shadow-[0_28px_64px_-16px_rgba(9,27,70,0.3)] p-5 sm:p-8 z-10"
          >
            {!submitted ? (
              <>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <h3
                      id="demo-modal-title"
                      className="font-display font-semibold text-[clamp(1.375rem,3vw,1.75rem)] leading-tight text-[#091B46]"
                    >
                      See Elymento Insights on Your Data
                    </h3>
                    {initialFocus && (
                      <div className="mt-2 inline-block text-[12.5px] font-semibold text-[#2865B0] break-words max-w-full">
                        {initialFocus}
                      </div>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={onClose}
                    aria-label="Close modal"
                    className="w-11 h-11 rounded-full border border-[#DCE7FA] bg-white flex items-center justify-center text-[#4E5E7A] hover:text-[#091B46] hover:bg-[#F2F6FE] transition-colors cursor-pointer shrink-0"
                  >
                    <X aria-hidden="true" className="w-4 h-4 shrink-0" />
                  </button>
                </div>

                <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div className="min-w-0">
                      <label htmlFor="demo-name" className="block text-[12px] font-semibold text-[#091B46] mb-1">
                        Full Name
                      </label>
                      <input
                        ref={nameInputRef}
                        id="demo-name"
                        type="text"
                        autoComplete="name"
                        enterKeyHint="next"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Aarav Mehta"
                        className="w-full min-h-[44px] px-3.5 py-2.5 text-base sm:text-[14px] rounded-xl border border-[#C2D4F6] focus:border-[#2865B0] focus:outline-none focus:ring-2 focus:ring-[#2865B0]/15 transition"
                      />
                    </div>
                    <div className="min-w-0">
                      <label htmlFor="demo-company" className="block text-[12px] font-semibold text-[#091B46] mb-1">
                        Company Name
                      </label>
                      <input
                        id="demo-company"
                        type="text"
                        autoComplete="organization"
                        enterKeyHint="next"
                        value={company}
                        onChange={(e) => setCompany(e.target.value)}
                        placeholder="Meridian Distributors"
                        className="w-full min-h-[44px] px-3.5 py-2.5 text-base sm:text-[14px] rounded-xl border border-[#C2D4F6] focus:border-[#2865B0] focus:outline-none focus:ring-2 focus:ring-[#2865B0]/15 transition"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div className="min-w-0">
                      <label htmlFor="demo-email" className="block text-[12px] font-semibold text-[#091B46] mb-1">
                        Work Email
                      </label>
                      <input
                        id="demo-email"
                        type="email"
                        autoComplete="email"
                        autoCapitalize="none"
                        autoCorrect="off"
                        spellCheck={false}
                        enterKeyHint="next"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="aarav@company.com"
                        className="w-full min-h-[44px] px-3.5 py-2.5 text-base sm:text-[14px] rounded-xl border border-[#C2D4F6] focus:border-[#2865B0] focus:outline-none focus:ring-2 focus:ring-[#2865B0]/15 transition"
                      />
                    </div>
                    <div className="min-w-0">
                      <label htmlFor="demo-phone" className="block text-[12px] font-semibold text-[#091B46] mb-1">
                        Phone Number
                      </label>
                      <input
                        id="demo-phone"
                        type="tel"
                        autoComplete="tel"
                        enterKeyHint="done"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+91 98200 11223"
                        className="w-full min-h-[44px] px-3.5 py-2.5 text-base sm:text-[14px] rounded-xl border border-[#C2D4F6] focus:border-[#2865B0] focus:outline-none focus:ring-2 focus:ring-[#2865B0]/15 transition"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div className="min-w-0">
                      <label htmlFor="demo-erp" className="block text-[12px] font-semibold text-[#091B46] mb-1">
                        Primary ERP / Accounting
                      </label>
                      <select
                        id="demo-erp"
                        value={erp}
                        onChange={(e) => setErp(e.target.value)}
                        className="w-full min-h-[44px] pl-3.5 pr-8 py-2.5 text-base sm:text-[14px] rounded-xl border border-[#C2D4F6] bg-white text-[#091B46] focus:border-[#2865B0] focus:outline-none focus:ring-2 focus:ring-[#2865B0]/15 transition"
                      >
                        <option className="bg-white text-[#091B46]" value="Tally">Tally Prime / ERP 9</option>
                        <option className="bg-white text-[#091B46]" value="Busy">Busy Accounting</option>
                        <option className="bg-white text-[#091B46]" value="SAP">SAP Business One / S4</option>
                        <option className="bg-white text-[#091B46]" value="Zoho">Zoho Books / Inventory</option>
                        <option className="bg-white text-[#091B46]" value="Other">Other ERP (Marg / NetSuite / SQL)</option>
                      </select>
                    </div>
                    <div className="min-w-0">
                      <label htmlFor="demo-scale" className="block text-[12px] font-semibold text-[#091B46] mb-1">
                        Distribution Scale
                      </label>
                      <select
                        id="demo-scale"
                        value={teamSize}
                        onChange={(e) => setTeamSize(e.target.value)}
                        className="w-full min-h-[44px] pl-3.5 pr-8 py-2.5 text-base sm:text-[14px] rounded-xl border border-[#C2D4F6] bg-white text-[#091B46] focus:border-[#2865B0] focus:outline-none focus:ring-2 focus:ring-[#2865B0]/15 transition"
                      >
                        <option className="bg-white text-[#091B46]" value="15–50 Distributors">15–50 Distributors</option>
                        <option className="bg-white text-[#091B46]" value="50–250 Distributors">50–250 Distributors</option>
                        <option className="bg-white text-[#091B46]" value="250+ Distributors">250+ Distributors</option>
                      </select>
                    </div>
                  </div>

                  {error && (
                    <p
                      role="alert"
                      className="text-[13px] font-medium text-rose-600 bg-rose-50 px-3.5 py-2 rounded-xl border border-rose-100 break-words"
                    >
                      {error}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="min-h-[44px] w-full flex items-center justify-center gap-3 py-3 px-6 rounded-full bg-[#091B46] hover:bg-[#12346A] disabled:opacity-70 disabled:cursor-not-allowed text-white text-[15px] font-semibold transition-all shadow-[0_10px_24px_-6px_rgba(9,27,70,0.4)] cursor-pointer"
                  >
                    {isSubmitting && <Loader2 aria-hidden="true" className="w-4 h-4 animate-spin shrink-0" />}
                    <span>{isSubmitting ? 'Submitting...' : 'Confirm Demo Request'}</span>
                    <span className="w-7 h-7 rounded-full bg-white text-[#091B46] flex items-center justify-center shrink-0">
                      <ArrowUpRight aria-hidden="true" className="w-4 h-4 stroke-[2.2]" />
                    </span>
                  </button>
                </form>
              </>
            ) : (
              <div>
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={onClose}
                    aria-label="Close modal"
                    className="w-11 h-11 rounded-full border border-[#DCE7FA] bg-white flex items-center justify-center text-[#4E5E7A] hover:text-[#091B46] hover:bg-[#F2F6FE] transition-colors cursor-pointer shrink-0"
                  >
                    <X aria-hidden="true" className="w-4 h-4 shrink-0" />
                  </button>
                </div>
                <div className="pb-6 pt-1 text-center">
                  <div className="w-14 h-14 rounded-full bg-[#E2F6E7] text-[#15803D] flex items-center justify-center mx-auto mb-4">
                    <CheckCircle2 aria-hidden="true" className="w-8 h-8 shrink-0" />
                  </div>
                  <h3 className="font-display font-semibold text-[clamp(1.375rem,3vw,1.625rem)] text-[#091B46]">
                    Demo Request Confirmed
                  </h3>
                  <p className="text-[14px] text-[#5C6B84] mt-2 max-w-[380px] mx-auto leading-relaxed break-words">
                    Thank you, <span className="font-semibold text-[#091B46]">{name}</span>. Our solutions team has prepared a{' '}
                    <span className="font-semibold text-[#091B46]">{erp}</span> integration preview for{' '}
                    <span className="font-semibold text-[#091B46]">{company}</span> and will reach out at{' '}
                    <span className="font-medium text-[#091B46] break-all">{email}</span>.
                  </p>
                  {referenceId && (
                    <div className="mt-3 text-[12px] font-semibold text-[#2865B0] tabular-nums">
                      Saved to database · Reference: {referenceId}
                    </div>
                  )}
                  <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-2.5">
                    <button
                      type="button"
                      onClick={onClose}
                      className="min-h-[44px] w-full sm:w-auto px-6 py-2.5 rounded-full bg-[#091B46] text-white text-[14px] font-semibold hover:bg-[#12346A] transition-colors cursor-pointer"
                    >
                      Back to Elymento Insights
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSubmitted(false);
                        setError('');
                        setReferenceId('');
                      }}
                      className="min-h-[44px] w-full sm:w-auto px-5 py-2.5 rounded-full border border-[#C2D4F6] text-[#091B46] text-[13.5px] font-semibold hover:bg-[#F2F6FE] transition-colors cursor-pointer"
                    >
                      Submit another
                    </button>
                  </div>
                </div>
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

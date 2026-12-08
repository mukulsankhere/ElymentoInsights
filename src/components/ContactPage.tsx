import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowUpRight,
  PhoneCall,
  Mail,
  MapPin,
  CheckCircle2,
  Copy,
  Check,
  Loader2,
} from 'lucide-react';
import { validateContactForm } from '../lib/validation';
import { apiUrl } from '../lib/api';

type ContactDetailTab = 'phone' | 'email' | 'location';

const SUPPORT_PHONE = '+918962750260';
const SUPPORT_EMAIL = 'info@elymento.ai';

export const ContactPage: React.FC = () => {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [referenceId, setReferenceId] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [copiedPhone, setCopiedPhone] = useState(false);
  const [activeDetail, setActiveDetail] = useState<ContactDetailTab>('location');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    const validationError = validateContactForm({ fullName, email, phone });
    if (validationError) {
      setError(validationError);
      return;
    }

    setError('');
    setIsSubmitting(true);
    try {
      const res = await fetch(apiUrl('/api/contact'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: fullName.trim(),
          email: email.trim(),
          phone: phone.trim(),
          message: message.trim(),
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        referenceId?: string;
      };
      if (!res.ok) {
        const hasApiError = typeof data.error === 'string' && data.error.trim().length > 0;
        setError(
          hasApiError
            ? data.error!
            : res.status === 404 || res.status >= 500
              ? 'Contact service is temporarily unavailable. Please refresh the page and try again.'
              : 'Could not submit inquiry. Please try again.'
        );
        return;
      }
      setReferenceId(data.referenceId || '');
      setSubmitted(true);
    } catch {
      setError('Network error while sending message. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopyPhone = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(SUPPORT_PHONE);
      }
    } catch {
      // ignore clipboard permissions error
    }
    setCopiedPhone(true);
    setTimeout(() => setCopiedPhone(false), 2000);
  };

  const handleReset = () => {
    setFullName('');
    setEmail('');
    setPhone('');
    setMessage('');
    setError('');
    setReferenceId('');
    setSubmitted(false);
  };

  const contactCards: {
    id: ContactDetailTab;
    icon: typeof PhoneCall;
    title: string;
    primary: React.ReactNode;
    secondary: string;
  }[] = [
    {
      id: 'phone',
      icon: PhoneCall,
      title: 'Phone number',
      primary: (
        <a
          href={`tel:${SUPPORT_PHONE}`}
          onClick={(e) => e.stopPropagation()}
          className="inline-block mt-1.5 text-[14.5px] text-[#5C6B84] hover:text-[#2865B0] transition-colors tabular-nums"
        >
          {SUPPORT_PHONE}
        </a>
      ),
      secondary: 'Mon–Sat · Direct Support',
    },
    {
      id: 'email',
      icon: Mail,
      title: 'Send us an email',
      primary: (
        <a
          href={`mailto:${SUPPORT_EMAIL}`}
          onClick={(e) => e.stopPropagation()}
          className="inline-block mt-1.5 text-[14.5px] text-[#5C6B84] hover:text-[#2865B0] transition-colors break-all"
        >
          {SUPPORT_EMAIL}
        </a>
      ),
      secondary: 'Replies within 4 business hours',
    },
    {
      id: 'location',
      icon: MapPin,
      title: 'Location',
      primary: <div className="mt-1 text-[14.5px] font-medium text-[#091B46]">Global</div>,
      secondary: 'Remote & On-site Services',
    },
  ];

  return (
    <div className="bg-white">
      <section className="scroll-mt-[76px] relative pt-8 pb-12 lg:pt-10 lg:pb-14 overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[440px] bg-gradient-to-b from-[#DCE7FA] via-[#CDDCF8] to-white"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 -translate-x-1/2 top-[130px] w-[960px] max-w-full h-[240px] rounded-full bg-[#2865B0]/15 blur-3xl"
        />

        <div className="relative max-w-[1160px] mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="text-center max-w-[820px] mx-auto"
          >
            <h1 className="font-display font-semibold text-[clamp(1.625rem,3.6vw,2.75rem)] leading-[1.12] tracking-[-0.025em] text-[#091B46] text-balance">
              Let&apos;s Talk how Elymento Insights can bring control and clarity
              to your business.
            </h1>
            <p className="text-[14.5px] sm:text-[15.5px] leading-[1.55] text-[#24395E] mt-3 max-w-[680px] mx-auto">
              Connect with our team to streamline your ERP reporting and distribution operations.
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
            className="mt-7 sm:mt-8 rounded-[24px] sm:rounded-[26px] bg-white border border-[#DCE7FA] shadow-[0_24px_70px_-20px_rgba(9,27,70,0.16)] p-5 sm:p-9 lg:p-10"
          >
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 sm:gap-10 lg:gap-12">
              <div className="lg:col-span-5 min-w-0 flex flex-col justify-between gap-8 sm:gap-10">
                <div>
                  <h2 className="font-display font-semibold text-[24px] sm:text-[32px] leading-tight text-[#091B46]">
                    Let&apos;s Connect!
                  </h2>
                </div>

                <div>
                  <div className="text-[14px] text-[#5C6B84]">Connect with us for support</div>
                  <div className="mt-1.5 flex flex-wrap items-center gap-3">
                    <a
                      href={`tel:${SUPPORT_PHONE}`}
                      className="font-display font-semibold text-[clamp(1.25rem,4.5vw,1.625rem)] text-[#091B46] hover:text-[#2865B0] transition-colors tabular-nums break-words"
                    >
                      {SUPPORT_PHONE}
                    </a>
                    <button
                      type="button"
                      onClick={handleCopyPhone}
                      aria-label="Copy support phone number"
                      title="Copy number"
                      className="w-11 h-11 rounded-full border border-[#DCE7FA] flex items-center justify-center shrink-0 text-[#5C6B84] hover:text-[#091B46] hover:border-[#2865B0] transition-colors cursor-pointer"
                    >
                      {copiedPhone ? (
                        <Check aria-hidden="true" className="w-3.5 h-3.5 text-[#15803D] shrink-0" />
                      ) : (
                        <Copy aria-hidden="true" className="w-3.5 h-3.5 shrink-0" />
                      )}
                    </button>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-7 min-w-0">
                {!submitted ? (
                  <form onSubmit={handleSubmit} noValidate className="space-y-6">
                    <div>
                      <label htmlFor="contact-name" className="sr-only">
                        Full name
                      </label>
                      <input
                        id="contact-name"
                        type="text"
                        autoComplete="name"
                        enterKeyHint="next"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Full name*"
                        className="w-full min-h-[44px] py-3 bg-transparent border-b border-[#DCE7FA] focus:border-[#2865B0] text-base sm:text-[14.5px] text-[#091B46] placeholder:text-[#4E5E7A] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2865B0]/25 focus-visible:rounded-sm transition-colors"
                      />
                    </div>

                    <div>
                      <label htmlFor="contact-email" className="sr-only">
                        Email address
                      </label>
                      <input
                        id="contact-email"
                        type="email"
                        autoComplete="email"
                        autoCapitalize="none"
                        autoCorrect="off"
                        spellCheck={false}
                        enterKeyHint="next"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="Email address*"
                        className="w-full min-h-[44px] py-3 bg-transparent border-b border-[#DCE7FA] focus:border-[#2865B0] text-base sm:text-[14.5px] text-[#091B46] placeholder:text-[#4E5E7A] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2865B0]/25 focus-visible:rounded-sm transition-colors"
                      />
                    </div>

                    <div>
                      <label htmlFor="contact-phone" className="sr-only">
                        Phone number
                      </label>
                      <input
                        id="contact-phone"
                        type="tel"
                        autoComplete="tel"
                        enterKeyHint="next"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="Phone number*"
                        className="w-full min-h-[44px] py-3 bg-transparent border-b border-[#DCE7FA] focus:border-[#2865B0] text-base sm:text-[14.5px] text-[#091B46] placeholder:text-[#4E5E7A] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2865B0]/25 focus-visible:rounded-sm transition-colors"
                      />
                    </div>

                    <div>
                      <label htmlFor="contact-message" className="sr-only">
                        Message
                      </label>
                      <textarea
                        id="contact-message"
                        rows={3}
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        placeholder="Message"
                        className="w-full min-h-[44px] py-3 bg-transparent border-b border-[#DCE7FA] focus:border-[#2865B0] text-base sm:text-[14.5px] text-[#091B46] placeholder:text-[#4E5E7A] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2865B0]/25 focus-visible:rounded-sm transition-colors resize-y"
                      />
                    </div>

                    {error && (
                      <p
                        role="alert"
                        className="text-[13px] font-medium text-rose-600 bg-rose-50 px-3.5 py-2 rounded-xl border border-rose-100 break-words"
                      >
                        {error}
                      </p>
                    )}

                    <div className="pt-2">
                      <button
                        type="submit"
                        disabled={isSubmitting}
                        className="group min-h-[44px] inline-flex items-center gap-3.5 pl-6 pr-2 py-2 rounded-full bg-[#091B46] hover:bg-[#12346A] disabled:opacity-70 disabled:cursor-not-allowed text-white text-[14.5px] font-semibold transition-all duration-200 shadow-[0_10px_24px_-6px_rgba(9,27,70,0.4)] active:scale-[0.98] cursor-pointer"
                      >
                        {isSubmitting && <Loader2 aria-hidden="true" className="w-4 h-4 animate-spin shrink-0" />}
                        <span>{isSubmitting ? 'Submitting...' : 'Submit now'}</span>
                        <span className="w-8 h-8 rounded-full bg-white text-[#091B46] flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                          <ArrowUpRight aria-hidden="true" className="w-4 h-4 stroke-[2.2]" />
                        </span>
                      </button>
                    </div>
                  </form>
                ) : (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="py-8 space-y-4"
                  >
                    <div className="w-12 h-12 rounded-full bg-[#E2F6E7] text-[#15803D] flex items-center justify-center">
                      <CheckCircle2 aria-hidden="true" className="w-7 h-7 shrink-0" />
                    </div>
                    <h3 className="font-display font-semibold text-[26px] text-[#091B46]">
                      Message Received
                    </h3>
                    <p className="text-[15px] leading-relaxed text-[#5C6B84] max-w-[440px] break-words">
                      Thank you, <span className="font-semibold text-[#091B46]">{fullName}</span>. Our team will contact you shortly at{' '}
                      <span className="font-medium text-[#091B46] break-all">{email}</span> or{' '}
                      <span className="font-medium text-[#091B46]">{phone}</span>.
                    </p>
                    {referenceId && (
                      <div className="text-[12.5px] font-semibold text-[#2865B0] tabular-nums">
                        Reference: {referenceId}
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={handleReset}
                      className="min-h-[44px] px-5 py-2.5 rounded-full border border-[#091B46] text-[#091B46] hover:bg-[#091B46] hover:text-white text-[13.5px] font-semibold transition-colors cursor-pointer"
                    >
                      Send another message
                    </button>
                  </motion.div>
                )}
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Contact Details Section */}
      <section className="py-12 lg:py-16 bg-white">
        <div className="max-w-[1160px] mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.01 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="text-center"
          >
            <h2 className="font-display font-semibold text-[clamp(1.625rem,3.6vw,2.75rem)] leading-[1.12] tracking-[-0.02em] text-[#091B46]">
              Speak With The Elymento Team
            </h2>
          </motion.div>

          <div className="mt-8 sm:mt-14 border-t border-[#DCE7FA] grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[#DCE7FA] max-w-[1040px] mx-auto">
            {contactCards.map((card) => {
              const Icon = card.icon;
              const isSelected = activeDetail === card.id;
              return (
                <motion.div
                  key={card.id}
                  role="button"
                  tabIndex={0}
                  aria-pressed={isSelected}
                  whileTap={{ scale: 0.985 }}
                  onClick={() => setActiveDetail(card.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setActiveDetail(card.id);
                    }
                  }}
                  className={`group text-left py-7 sm:py-9 px-5 sm:px-6 md:px-8 flex items-start gap-4 transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#2865B0] ${
                    isSelected
                      ? 'bg-[#EBF1FD] ring-1 ring-inset ring-[#2865B0]/35'
                      : 'hover:bg-[#F2F6FE]'
                  }`}
                >
                  <div
                    className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 mt-0.5 transition-all duration-200 ${
                      isSelected ? 'bg-[#091B46] text-white' : 'bg-[#F2F6FE] text-[#091B46]'
                    }`}
                  >
                    <Icon aria-hidden="true" className="w-5 h-5 stroke-[1.8] shrink-0" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="font-display font-semibold text-[20px] sm:text-[21px] leading-snug text-[#091B46]">
                      {card.title}
                    </h3>
                    {card.primary}
                    <div
                      className={
                        card.id === 'location'
                          ? 'mt-0.5 text-[14px] text-[#5C6B84]'
                          : 'text-[12px] text-[#2865B0] font-medium mt-1'
                      }
                    >
                      {card.secondary}
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>

          <motion.div
            key={activeDetail}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
            className="max-w-[1040px] mx-auto mt-5 sm:mt-6 rounded-2xl bg-[#DCE7FA]/55 border border-[#B9CEF4] px-4 sm:px-6 py-3.5 sm:py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-[13.5px] text-[#091B46]"
          >
            {activeDetail === 'location' ? (
              <>
                <span>
                  <strong>Global Coverage:</strong> Remote ERP onboarding worldwide and dedicated
                  on-site rollout workshops for enterprise distribution networks.
                </span>
                <span className="text-[12px] font-semibold text-[#2865B0] whitespace-nowrap">
                  Remote &amp; On-site Ready
                </span>
              </>
            ) : activeDetail === 'phone' ? (
              <>
                <span>
                  <strong>Direct Line:</strong> Speak with our implementation team on{' '}
                  <span className="font-semibold tabular-nums">{SUPPORT_PHONE}</span>.
                </span>
                <button
                  type="button"
                  onClick={handleCopyPhone}
                  className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#091B46] text-white text-[12px] font-semibold hover:bg-[#12346A] transition-colors cursor-pointer self-start sm:self-auto shrink-0"
                >
                  {copiedPhone ? 'Copied!' : 'Copy Number'}
                </button>
              </>
            ) : (
              <>
                <span className="min-w-0 break-words">
                  <strong>Email Desk:</strong> Send ERP integration requirements or RFPs to{' '}
                  <span className="font-semibold">{SUPPORT_EMAIL}</span>.
                </span>
                <a
                  href={`mailto:${SUPPORT_EMAIL}`}
                  className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#091B46] text-white text-[12px] font-semibold hover:bg-[#12346A] transition-colors self-start sm:self-auto shrink-0"
                >
                  Compose Email
                </a>
              </>
            )}
          </motion.div>
        </div>
      </section>
    </div>
  );
};

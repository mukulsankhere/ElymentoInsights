import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Zap,
  Users,
  BarChart3,
  ShieldCheck,
  ArrowLeft,
  CheckCircle2,
  ArrowRight,
  LogOut,
  Building2,
  Mail,
  UserCheck,
  ExternalLink,
  Loader2,
} from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import {
  cleanOtpDigits,
  isSafePreviewUrl,
  validateAuthForm,
} from '../lib/validation';
import { apiUrl } from '../lib/api';

export type AuthMode = 'signin' | 'signup';

export interface SignedInUser {
  fullName: string;
  companyName: string;
  email: string;
  signedInAt: string;
}

interface SavedDemoRequest {
  id: string;
  company: string;
  erp: string;
  teamSize: string;
  focus?: string;
  status: string;
  createdAt: string;
}

interface AuthPageProps {
  mode: AuthMode;
  signedInUser: SignedInUser | null;
  authToken?: string | null;
  justSignedOut?: boolean;
  onChangeMode: (mode: AuthMode) => void;
  onAuthSuccess: (user: SignedInUser, token: string) => void;
  onSignOut: () => void;
  onBackHome: () => void;
  onGoContact: () => void;
}

type AuthStep = 'form' | 'otp';

const AUTH_VALUE_PILLARS = [
  {
    icon: Zap,
    title: 'Easy to Launch',
    subtitle: 'Connect Tally, Busy, SAP, or Zoho in minutes',
  },
  {
    icon: Users,
    title: 'Connected Execution',
    subtitle: 'Keep leaders, sales reps, and dealers aligned live',
  },
  {
    icon: BarChart3,
    title: 'Real Results',
    subtitle: 'Track profitability, inventory aging, and growth',
  },
] as const;

export const AuthPage: React.FC<AuthPageProps> = ({
  mode,
  signedInUser,
  authToken,
  justSignedOut = false,
  onChangeMode,
  onAuthSuccess,
  onSignOut,
  onBackHome,
  onGoContact,
}) => {
  const [step, setStep] = useState<AuthStep>('form');
  const [fullName, setFullName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [email, setEmail] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [formError, setFormError] = useState('');
  const [suggestedMode, setSuggestedMode] = useState<AuthMode | null>(null);
  const [resendMessage, setResendMessage] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [deliveryType, setDeliveryType] = useState<'email' | 'test-inbox' | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [savedDemoRequests, setSavedDemoRequests] = useState<SavedDemoRequest[]>([]);

  const isSignUp = mode === 'signup';

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = window.setInterval(() => {
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [resendCooldown]);

  useEffect(() => {
    if (justSignedOut) {
      setFullName('');
      setCompanyName('');
      setEmail('');
      setOtpCode('');
      setFormError('');
      setStep('form');
      setSavedDemoRequests([]);
    }
  }, [justSignedOut]);

  useEffect(() => {
    if (!signedInUser || !authToken) {
      setSavedDemoRequests([]);
      return;
    }

    let cancelled = false;
    fetch(apiUrl('/api/demo'), {
      method: 'GET',
      headers: { Authorization: `Bearer ${authToken}` },
    })
      .then(async (res) => {
        if (!res.ok) return null;
        return (await res.json().catch(() => null)) as {
          ok?: boolean;
          demoRequests?: SavedDemoRequest[];
        } | null;
      })
      .then((data) => {
        if (!cancelled && data?.ok && Array.isArray(data.demoRequests)) {
          setSavedDemoRequests(data.demoRequests);
        }
      })
      .catch(() => {
        // Ignore optional demo history lookup errors
      });

    return () => {
      cancelled = true;
    };
  }, [signedInUser, authToken]);

  const switchMode = (nextMode: AuthMode) => {
    onChangeMode(nextMode);
    setStep('form');
    setFormError('');
    setSuggestedMode(null);
    setOtpCode('');
    setResendMessage(false);
    setDeliveryType(null);
    setPreviewUrl(null);
  };

  const requestOtpFromServer = async (): Promise<boolean> => {
    const res = await fetch(apiUrl('/api/auth/send-otp'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: email.trim(),
        mode,
        fullName: fullName.trim(),
        companyName: companyName.trim(),
      }),
    });

    const data = (await res.json().catch(() => ({}))) as {
      error?: string;
      delivery?: 'email' | 'test-inbox';
      previewUrl?: string;
      cooldownSeconds?: number;
      retryAfterSeconds?: number;
    };

    if (!res.ok) {
      if (typeof data.retryAfterSeconds === 'number') {
        setResendCooldown(data.retryAfterSeconds);
      }
      const hasApiError = typeof data.error === 'string' && data.error.trim().length > 0;
      if (res.status === 404 && mode === 'signin' && hasApiError) {
        setSuggestedMode('signup');
      } else if (res.status === 409 && mode === 'signup' && hasApiError) {
        setSuggestedMode('signin');
      } else {
        setSuggestedMode(null);
      }
      setFormError(
        hasApiError
          ? data.error!
          : res.status === 404 || res.status >= 500
            ? 'Verification service is temporarily unavailable. Please refresh the page and try again.'
            : 'Could not send verification email. Please try again.'
      );
      return false;
    }

    setSuggestedMode(null);
    setDeliveryType(data.delivery || 'email');
    setPreviewUrl(isSafePreviewUrl(data.previewUrl) ? data.previewUrl : null);
    setResendCooldown(data.cooldownSeconds || 30);
    return true;
  };

  const handleSendCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    const validationError = validateAuthForm({ mode, fullName, companyName, email });
    if (validationError) {
      setSuggestedMode(null);
      setFormError(validationError);
      return;
    }

    setFormError('');
    setSuggestedMode(null);
    setResendMessage(false);
    setIsSubmitting(true);
    try {
      const sent = await requestOtpFromServer();
      if (sent) {
        setOtpCode('');
        setStep('otp');
      }
    } catch {
      setFormError('Network error while sending verification email.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    const cleaned = cleanOtpDigits(otpCode);
    if (cleaned.length !== 6) {
      setFormError('Please enter the 6-digit verification code sent to your email.');
      return;
    }

    setFormError('');
    setIsSubmitting(true);
    try {
      const res = await fetch(apiUrl('/api/auth/verify-otp'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), otp: cleaned }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        token?: string;
        user?: SignedInUser;
        error?: string;
      };

      if (!res.ok || !data.user || !data.token) {
        const hasApiError = typeof data.error === 'string' && data.error.trim().length > 0;
        setFormError(
          hasApiError
            ? data.error!
            : res.status === 404 || res.status >= 500
              ? 'Verification service is temporarily unavailable. Please refresh the page and try again.'
              : 'Verification failed. Please check the code.'
        );
        return;
      }

      onAuthSuccess(data.user, data.token);
      setStep('form');
      setOtpCode('');
      setDeliveryType(null);
      setPreviewUrl(null);
    } catch {
      setFormError('Network error while verifying code. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResend = async () => {
    if (isResending || resendCooldown > 0) return;
    setFormError('');
    setResendMessage(false);
    setIsResending(true);
    try {
      if (await requestOtpFromServer()) {
        setResendMessage(true);
      }
    } catch {
      setFormError('Network error while resending verification email.');
    } finally {
      setIsResending(false);
    }
  };

  return (
    <div className="min-h-dvh dvh-screen grid grid-cols-1 lg:grid-cols-2 bg-white overflow-x-clip">
      {/* Left Split Pane */}
      <div
        className="order-2 lg:order-1 relative min-w-0 overflow-hidden flex flex-col justify-between px-5 sm:px-10 lg:px-10 xl:px-12 py-6 sm:py-8 lg:py-7 safe-pt text-white"
        style={{
          background:
            'radial-gradient(circle at 82% 28%, rgba(40, 101, 176, 0.45) 0%, rgba(18, 52, 106, 0.85) 38%, #091B46 88%)',
        }}
      >
        <div className="relative z-10 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={onBackHome}
            className="min-h-[44px] flex items-center text-left cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#AEC7F3] rounded-lg"
          >
            <BrandLogo size="sm" variant="inverted" />
          </button>
        </div>

        <div className="relative z-10 my-5 sm:my-8 lg:my-auto max-w-[440px]">
          <h1 className="font-display text-[clamp(1.875rem,3.6vw,2.75rem)] leading-[1.08] tracking-[-0.02em] font-semibold">
            <span className="block text-white">Track. Decide.</span>
            <span className="block text-[#8FB3EA]">Make It Happen.</span>
          </h1>

          <div className="mt-5 lg:mt-6 space-y-3.5">
            {AUTH_VALUE_PILLARS.map((pillar) => {
              const Icon = pillar.icon;
              return (
                <div key={pillar.title} className="flex items-start gap-3.5">
                  <div className="w-10 h-10 rounded-full bg-[#12346A] border border-[#2865B0]/70 text-[#DCE7FA] flex items-center justify-center shrink-0">
                    <Icon aria-hidden="true" className="w-4 h-4 shrink-0" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[14.5px] font-semibold text-white">{pillar.title}</div>
                    <div className="text-[13px] text-[#DCE7FA]/75">{pillar.subtitle}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Bottom Preview Card Illustration */}
        <div className="relative z-10 hidden sm:flex justify-center pt-2 px-6">
          <div className="relative max-w-full flex items-center justify-center">
            <div
              aria-hidden="true"
              className="w-[152px] h-[152px] xl:w-[180px] xl:h-[180px] max-w-full rounded-full border border-dashed border-[#8FB3EA]/35 flex items-center justify-center"
            />
            <div className="absolute w-[100px] h-[144px] xl:w-[112px] xl:h-[164px] rounded-[22px] bg-gradient-to-b from-[#12346A] to-[#091B46] p-2 shadow-[0_24px_50px_-10px_rgba(0,0,0,0.65)] border border-[#2865B0]/65">
              <div className="w-full h-full rounded-[15px] bg-white p-2.5 flex flex-col justify-between text-[#091B46]">
                <div className="flex items-center justify-between">
                  <span className="w-6 h-1.5 rounded-full bg-[#091B46]/20" />
                  <span className="w-2 h-2 rounded-full bg-[#22C55E]" />
                </div>
                <div className="grid grid-cols-4 items-end gap-1.5 h-12 xl:h-14 px-1">
                  <div className="h-5 xl:h-6 rounded-sm bg-[#DCE7FA]" />
                  <div className="h-8 xl:h-9 rounded-sm bg-[#6896D8]" />
                  <div className="h-6 xl:h-7 rounded-sm bg-[#2865B0]" />
                  <div className="h-10 xl:h-12 rounded-sm bg-[#091B46]" />
                </div>
                <div className="text-center">
                  <div className="text-[9px] xl:text-[9.5px] font-bold tracking-wider text-[#091B46] uppercase">
                    ELYMENTO LIVE
                  </div>
                  <div className="text-[7px] xl:text-[7.5px] text-slate-500 mt-0.5">Real-time ERP sync</div>
                </div>
              </div>
            </div>
            <div
              aria-hidden="true"
              className="absolute -right-4 sm:-right-7 bottom-3 w-11 h-11 xl:w-12 xl:h-12 rounded-2xl bg-gradient-to-br from-[#2865B0] to-[#12346A] border border-[#AEC7F3]/40 shadow-xl flex items-center justify-center text-white"
            >
              <ShieldCheck aria-hidden="true" className="w-5 h-5 shrink-0" />
            </div>
          </div>
        </div>
      </div>

      {/* Right Split Pane */}
      <div
        className="order-1 lg:order-2 relative min-w-0 flex flex-col justify-between px-5 sm:px-10 lg:px-10 xl:px-12 py-5 sm:py-8 lg:py-7 safe-pt lg:safe-pb"
        style={{
          background: 'radial-gradient(circle at 90% 10%, rgba(220, 231, 250, 0.9) 0%, #FFFFFF 48%)',
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBackHome}
            className="min-h-[44px] inline-flex items-center gap-1.5 text-[13.5px] font-medium text-[#091B46] hover:text-[#2865B0] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <ArrowLeft aria-hidden="true" className="w-4 h-4 shrink-0" />
            <span>Back to Home</span>
          </button>

          <div className="flex items-center gap-3 text-[13px]">
            {signedInUser ? (
              <button
                type="button"
                onClick={onSignOut}
                className="min-h-[44px] inline-flex items-center gap-1.5 font-semibold text-[#091B46] hover:text-[#2865B0] hover:underline cursor-pointer whitespace-nowrap shrink-0"
              >
                <LogOut aria-hidden="true" className="w-3.5 h-3.5 shrink-0" />
                <span>Sign out</span>
              </button>
            ) : (
              <>
                <span className="hidden sm:inline text-[#4E5E7A]">
                  {isSignUp ? 'Already registered?' : "Don't have an account?"}
                </span>
                <button
                  type="button"
                  onClick={onGoContact}
                  className="min-h-[44px] inline-flex items-center font-semibold text-[#2865B0] hover:underline cursor-pointer whitespace-nowrap shrink-0"
                >
                  Contact Support
                </button>
              </>
            )}
          </div>
        </div>

        <div className="w-full max-w-[400px] mx-auto my-5 sm:my-8 lg:my-auto min-w-0">
          <AnimatePresence mode="wait">
            {signedInUser ? (
              <motion.div
                key="auth-signed-in"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2 }}
                className="space-y-6"
              >
                <div>
                  <div className="w-12 h-12 rounded-full bg-[#DCE7FA] text-[#091B46] flex items-center justify-center mb-4">
                    <CheckCircle2 aria-hidden="true" className="w-6 h-6 shrink-0" />
                  </div>
                  <h2 className="font-display text-[clamp(1.5rem,3vw,1.875rem)] font-semibold text-[#091B46] leading-tight">
                    Signed In Successfully
                  </h2>
                  <p className="text-[14.5px] text-[#5C6B84] mt-1.5 leading-relaxed break-words">
                    Welcome, <span className="font-semibold text-[#091B46]">{signedInUser.fullName}</span>. Your Elymento Insights session is active.
                  </p>
                </div>

                <div className="rounded-xl border border-[#C2D4F6] bg-[#F2F6FE] divide-y divide-[#DCE7FA]">
                  {[
                    { icon: UserCheck, label: 'Account Holder', value: signedInUser.fullName },
                    { icon: Building2, label: 'Workspace', value: signedInUser.companyName },
                    { icon: Mail, label: 'Verified Email', value: signedInUser.email },
                  ].map((item) => {
                    const Icon = item.icon;
                    return (
                      <div key={item.label} className="px-4 py-3 flex items-center gap-3">
                        <Icon aria-hidden="true" className="w-4 h-4 text-[#2865B0] shrink-0" />
                        <div className="min-w-0">
                          <div className="text-[11.5px] text-[#5C6B84]">{item.label}</div>
                          <div className="text-[14px] font-semibold text-[#091B46] truncate">
                            {item.value}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {savedDemoRequests.length > 0 && (
                  <div className="rounded-xl border border-[#C2D4F6] bg-white p-4 space-y-2.5">
                    <div className="text-[12px] font-semibold uppercase tracking-wider text-[#2865B0]">
                      Saved Demo Requests ({savedDemoRequests.length})
                    </div>
                    <div className="divide-y divide-[#EBF1FD]">
                      {savedDemoRequests.slice(0, 3).map((reqItem) => (
                        <div key={reqItem.id} className="py-2 first:pt-0 last:pb-0 text-[12.5px] min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-[#091B46] truncate">
                              {reqItem.company} · {reqItem.erp}
                            </span>
                            <span className="font-mono text-[11px] font-semibold text-[#2865B0] shrink-0">
                              {reqItem.id}
                            </span>
                          </div>
                          <div className="text-[11.5px] text-[#5C6B84] mt-0.5 truncate">
                            {reqItem.teamSize}
                            {reqItem.focus ? ` · ${reqItem.focus}` : ''}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="space-y-3 pt-1">
                  <button
                    type="button"
                    onClick={onBackHome}
                    className="min-h-[44px] w-full inline-flex items-center justify-center gap-2 py-3 rounded-lg bg-[#091B46] hover:bg-[#12346A] text-white text-[14.5px] font-semibold transition-colors shadow-[0_10px_24px_-8px_rgba(9,27,70,0.4)] cursor-pointer whitespace-nowrap"
                  >
                    <span>Go to Home</span>
                    <ArrowRight aria-hidden="true" className="w-4 h-4 shrink-0" />
                  </button>

                  <button
                    type="button"
                    onClick={onSignOut}
                    className="min-h-[44px] w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-lg border border-[#091B46] text-[#091B46] hover:bg-[#091B46] hover:text-white text-[14px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <LogOut aria-hidden="true" className="w-4 h-4 shrink-0" />
                    <span>Sign out</span>
                  </button>
                </div>

                <p className="text-center text-[12.5px] text-[#5C6B84]">
                  Signed in on {signedInUser.signedInAt}
                </p>
              </motion.div>
            ) : step === 'form' ? (
              <motion.div
                key="auth-form"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2 }}
              >
                {justSignedOut && (
                  <div
                    role="status"
                    className="mb-4 rounded-lg border border-[#AEC7F3] bg-[#DCE7FA] px-3.5 py-2.5 text-[13px] font-medium text-[#091B46]"
                  >
                    You have signed out safely. Sign in or create a new account below.
                  </div>
                )}

                <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-[#DCE7FA] border border-[#C2D4F6] mb-6">
                  {(['signup', 'signin'] as const).map((tab) => {
                    const active = mode === tab;
                    return (
                      <button
                        key={tab}
                        type="button"
                        onClick={() => switchMode(tab)}
                        className={`min-h-[44px] py-2 text-[13.5px] font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                          active
                            ? 'bg-[#091B46] text-white shadow-xs'
                            : 'text-[#24395E] hover:text-[#091B46]'
                        }`}
                      >
                        {tab === 'signup' ? 'Sign up' : 'Sign in'}
                      </button>
                    );
                  })}
                </div>

                <h2 className="font-display text-[clamp(1.5rem,3vw,2rem)] font-semibold text-[#091B46] leading-tight">
                  {isSignUp ? 'Sign up' : 'Sign in'}
                </h2>

                <form onSubmit={handleSendCode} noValidate className="mt-6 space-y-4">
                  {isSignUp && (
                    <>
                      <div>
                        <label
                          htmlFor="auth-fullname"
                          className="block text-[13px] font-semibold text-[#091B46] mb-1.5"
                        >
                          Full name
                        </label>
                        <input
                          id="auth-fullname"
                          type="text"
                          autoComplete="name"
                          enterKeyHint="next"
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          placeholder="Aarav Mehta"
                          className="w-full min-h-[44px] px-4 py-2.5 rounded-lg border border-[#C2D4F6] bg-white text-base sm:text-[14.5px] text-[#091B46] placeholder:text-slate-400 focus:outline-none focus:border-[#2865B0] focus:ring-2 focus:ring-[#2865B0]/15 transition-all"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="auth-company"
                          className="block text-[13px] font-semibold text-[#091B46] mb-1.5"
                        >
                          Company name
                        </label>
                        <input
                          id="auth-company"
                          type="text"
                          autoComplete="organization"
                          enterKeyHint="next"
                          value={companyName}
                          onChange={(e) => setCompanyName(e.target.value)}
                          placeholder="Apex Distribution Pvt. Ltd."
                          className="w-full min-h-[44px] px-4 py-2.5 rounded-lg border border-[#C2D4F6] bg-white text-base sm:text-[14.5px] text-[#091B46] placeholder:text-slate-400 focus:outline-none focus:border-[#2865B0] focus:ring-2 focus:ring-[#2865B0]/15 transition-all"
                        />
                      </div>
                    </>
                  )}

                  <div>
                    <label
                      htmlFor="auth-email"
                      className="block text-[13px] font-semibold text-[#091B46] mb-1.5"
                    >
                      Email
                    </label>
                    <input
                      id="auth-email"
                      type="email"
                      autoComplete="email"
                      autoCapitalize="none"
                      autoCorrect="off"
                      spellCheck={false}
                      enterKeyHint="send"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@company.com"
                      className="w-full min-h-[44px] px-4 py-2.5 rounded-lg border border-[#C2D4F6] bg-white text-base sm:text-[14.5px] text-[#091B46] placeholder:text-slate-400 focus:outline-none focus:border-[#2865B0] focus:ring-2 focus:ring-[#2865B0]/15 transition-all"
                    />
                  </div>

                  {formError && (
                    <div
                      role="alert"
                      className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-[12.5px] font-medium text-rose-700 space-y-1 break-words"
                    >
                      <p>{formError}</p>
                      {suggestedMode && (
                        <button
                          type="button"
                          onClick={() => switchMode(suggestedMode)}
                          className="min-h-[44px] inline-flex items-center font-semibold text-[#091B46] underline underline-offset-2 hover:text-[#2865B0] cursor-pointer text-left"
                        >
                          {suggestedMode === 'signup'
                            ? 'Create an account with this email →'
                            : 'Sign in with this email →'}
                        </button>
                      )}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="min-h-[44px] w-full inline-flex items-center justify-center gap-2 py-3 rounded-lg bg-[#091B46] hover:bg-[#12346A] disabled:opacity-70 disabled:cursor-not-allowed text-white text-[14.5px] font-semibold transition-colors shadow-[0_10px_24px_-8px_rgba(9,27,70,0.4)] active:scale-[0.99] cursor-pointer"
                  >
                    {isSubmitting && <Loader2 aria-hidden="true" className="w-4 h-4 animate-spin shrink-0" />}
                    <span>
                      {isSubmitting
                        ? 'Sending code...'
                        : isSignUp
                          ? 'Create account'
                          : 'Send code'}
                    </span>
                  </button>
                </form>

                <div className="mt-4 text-center text-[13.5px] text-[#24395E]">
                  {isSignUp ? (
                    <>
                      Already have an account?{' '}
                      <button
                        type="button"
                        onClick={() => switchMode('signin')}
                        className="min-h-[44px] inline-flex items-center px-1 py-2 font-semibold text-[#2865B0] underline underline-offset-2 cursor-pointer"
                      >
                        Sign in
                      </button>
                    </>
                  ) : (
                    <>
                      Don&apos;t have an account?{' '}
                      <button
                        type="button"
                        onClick={() => switchMode('signup')}
                        className="min-h-[44px] inline-flex items-center px-1 py-2 font-semibold text-[#2865B0] underline underline-offset-2 cursor-pointer"
                      >
                        Create one
                      </button>
                    </>
                  )}
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="auth-otp"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2 }}
              >
                <h2 className="font-display text-[clamp(1.5rem,3vw,1.875rem)] font-semibold text-[#091B46] leading-tight">
                  Check your email
                </h2>
                <p className="text-[14.5px] text-[#5C6B84] mt-1.5 break-words">
                  We sent a 6-digit one-time verification code to{' '}
                  <strong className="font-semibold text-[#091B46] break-all">{email}</strong>. It expires in 5 minutes.
                </p>

                {deliveryType === 'test-inbox' && (
                  <div className="mt-4 rounded-xl border border-[#AEC7F3] bg-[#F2F6FE] px-3.5 py-3 text-[12.5px] text-[#12346A] space-y-1.5 break-words">
                    <div className="font-semibold text-[#091B46]">
                      Preview Mailbox Active (SMTP not configured yet)
                    </div>
                    <p className="text-[#4E5E7A] leading-snug">
                      Add <code className="font-mono text-[#091B46]">SMTP_USER</code> and{' '}
                      <code className="font-mono text-[#091B46]">SMTP_PASS</code> (or{' '}
                      <code className="font-mono text-[#091B46]">RESEND_API_KEY</code>) in Secrets to deliver directly to real inboxes.
                    </p>
                    {previewUrl && (
                      <a
                        href={previewUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-[44px] inline-flex items-center gap-1.5 font-semibold text-[#2865B0] hover:underline"
                      >
                        <span>Open sent email to read OTP</span>
                        <ExternalLink aria-hidden="true" className="w-3.5 h-3.5 shrink-0" />
                      </a>
                    )}
                  </div>
                )}

                <form onSubmit={handleVerifyOtp} noValidate className="mt-6 space-y-4">
                  <div>
                    <label
                      htmlFor="auth-otp-input"
                      className="block text-[13px] font-semibold text-[#091B46] mb-1.5"
                    >
                      Verification code
                    </label>
                    <input
                      id="auth-otp-input"
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      autoComplete="one-time-code"
                      enterKeyHint="done"
                      maxLength={6}
                      value={otpCode}
                      onChange={(e) => setOtpCode(cleanOtpDigits(e.target.value))}
                      placeholder="Enter 6-digit code"
                      className="w-full min-h-[44px] px-4 py-2.5 rounded-lg border border-[#C2D4F6] bg-white text-base sm:text-[15px] tracking-[0.22em] text-[#091B46] placeholder:tracking-normal placeholder:text-slate-400 focus:outline-none focus:border-[#2865B0] focus:ring-2 focus:ring-[#2865B0]/15 transition-all"
                    />
                  </div>

                  {formError && (
                    <p role="alert" className="text-[12.5px] font-medium text-rose-600 break-words">
                      {formError}
                    </p>
                  )}

                  {resendMessage && (
                    <p role="status" className="text-[12.5px] font-medium text-emerald-700 break-words">
                      A fresh verification code has been sent to <span className="break-all">{email}</span>.
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="min-h-[44px] w-full inline-flex items-center justify-center gap-2 py-3 rounded-lg bg-[#091B46] hover:bg-[#12346A] disabled:opacity-70 disabled:cursor-not-allowed text-white text-[14.5px] font-semibold transition-colors shadow-[0_10px_24px_-8px_rgba(9,27,70,0.4)] cursor-pointer"
                  >
                    {isSubmitting && <Loader2 aria-hidden="true" className="w-4 h-4 animate-spin shrink-0" />}
                    <span>
                      {isSubmitting
                        ? 'Verifying...'
                        : isSignUp
                          ? 'Verify & Create account'
                          : 'Verify & Sign in'}
                    </span>
                  </button>
                </form>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-[13px] text-[#091B46]">
                  <button
                    type="button"
                    onClick={() => {
                      setStep('form');
                      setOtpCode('');
                      setFormError('');
                      setResendMessage(false);
                    }}
                    className="min-h-[44px] inline-flex items-center py-2 hover:underline cursor-pointer"
                  >
                    Change email
                  </button>
                  <button
                    type="button"
                    disabled={isResending || resendCooldown > 0}
                    onClick={handleResend}
                    className="min-h-[44px] inline-flex items-center py-2 font-semibold text-[#2865B0] hover:underline disabled:text-slate-400 disabled:no-underline disabled:cursor-not-allowed cursor-pointer"
                  >
                    {isResending
                      ? 'Sending...'
                      : resendCooldown > 0
                        ? `Resend in ${resendCooldown}s`
                        : 'Resend code'}
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="flex items-center justify-center gap-2 text-[12.5px] text-[#2865B0]">
          <ShieldCheck aria-hidden="true" className="w-4 h-4 shrink-0" />
          <span>Your data is safe and secure with us.</span>
        </div>
      </div>
    </div>
  );
};

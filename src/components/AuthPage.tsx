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

export type AuthMode = 'signin' | 'signup';

export interface SignedInUser {
  fullName: string;
  companyName: string;
  email: string;
  signedInAt: string;
}

interface AuthPageProps {
  mode: AuthMode;
  signedInUser: SignedInUser | null;
  justSignedOut?: boolean;
  onChangeMode: (mode: AuthMode) => void;
  onAuthSuccess: (user: SignedInUser, token: string) => void;
  onSignOut: () => void;
  onBackHome: () => void;
  onGoContact: () => void;
}

type AuthStep = 'form' | 'otp';

export const AuthPage: React.FC<AuthPageProps> = ({
  mode,
  signedInUser,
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
  const [resendMessage, setResendMessage] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [deliveryType, setDeliveryType] = useState<'email' | 'test-inbox' | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const isSignUp = mode === 'signup';

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = window.setInterval(() => {
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [resendCooldown]);

  const switchMode = (nextMode: AuthMode) => {
    onChangeMode(nextMode);
    setStep('form');
    setFormError('');
    setOtpCode('');
    setResendMessage(false);
    setDeliveryType(null);
    setPreviewUrl(null);
  };

  const requestOtpFromServer = async (): Promise<boolean> => {
    const res = await fetch('/api/auth/send-otp', {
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
      ok?: boolean;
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
      setFormError(
        data.error || 'Could not send verification email. Please try again.'
      );
      return false;
    }

    setDeliveryType(data.delivery || 'email');
    const safeUrl =
      typeof data.previewUrl === 'string' &&
      data.previewUrl.startsWith('https://ethereal.email/message/')
        ? data.previewUrl
        : null;
    setPreviewUrl(safeUrl);
    setResendCooldown(data.cooldownSeconds || 30);
    return true;
  };

  const handleSendCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    if (isSignUp) {
      if (!fullName.trim()) {
        setFormError('Please enter your full name.');
        return;
      }
      if (!companyName.trim()) {
        setFormError('Please enter your company name.');
        return;
      }
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setFormError('Please enter a valid work email address.');
      return;
    }

    setFormError('');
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

    const cleaned = otpCode.replace(/\D/g, '');
    if (cleaned.length !== 6) {
      setFormError('Please enter the 6-digit verification code sent to your email.');
      return;
    }

    setFormError('');
    setIsSubmitting(true);
    try {
      const res = await fetch('/api/auth/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim(),
          otp: cleaned,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        token?: string;
        user?: SignedInUser;
        error?: string;
      };

      if (!res.ok || !data.user || !data.token) {
        setFormError(data.error || 'Verification failed. Please check the code.');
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
      const sent = await requestOtpFromServer();
      if (sent) {
        setResendMessage(true);
      }
    } catch {
      setFormError('Network error while resending verification email.');
    } finally {
      setIsResending(false);
    }
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-2 bg-white">
      {/* Left Split Pane: Deep Midnight Ocean Branding */}
      <div
        className="relative overflow-hidden flex flex-col justify-between px-7 sm:px-12 py-8 sm:py-10 text-white"
        style={{
          background:
            'radial-gradient(circle at 82% 28%, rgba(40, 101, 176, 0.45) 0%, rgba(18, 52, 106, 0.85) 38%, #091B46 88%)',
        }}
      >
        {/* Top Brand Row */}
        <div className="relative z-10 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={onBackHome}
            className="text-left cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#AEC7F3] rounded-lg"
          >
            <BrandLogo size="sm" variant="inverted" />
          </button>
          <span className="hidden sm:inline-block text-[12.5px] font-medium text-[#DCE7FA]/80 tracking-wide">
            Smarter Insights. Bigger Impact.
          </span>
        </div>

        {/* Headline + 3 Value Pillars */}
        <div className="relative z-10 my-10 lg:my-auto max-w-[440px]">
          <h1 className="font-display text-[36px] sm:text-[44px] leading-[1.08] tracking-[-0.02em] font-semibold">
            <span className="block text-white">Track. Decide.</span>
            <span className="block text-[#8FB3EA]">Make It Happen.</span>
          </h1>

          <p className="text-[15px] leading-[1.65] text-[#DCE7FA]/85 mt-4">
            Unify your ERP ledgers, field sales activity, and distributor network
            into one workspace. Build clarity, protect margins, and scale growth
            — all in one place.
          </p>

          <div className="mt-8 space-y-4">
            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-full bg-[#12346A] border border-[#2865B0]/70 text-[#DCE7FA] flex items-center justify-center shrink-0">
                <Zap className="w-4 h-4" />
              </div>
              <div>
                <div className="text-[14.5px] font-semibold text-white">
                  Easy to Launch
                </div>
                <div className="text-[13px] text-[#DCE7FA]/75">
                  Connect Tally, Busy, SAP, or Zoho in minutes
                </div>
              </div>
            </div>

            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-full bg-[#12346A] border border-[#2865B0]/70 text-[#DCE7FA] flex items-center justify-center shrink-0">
                <Users className="w-4 h-4" />
              </div>
              <div>
                <div className="text-[14.5px] font-semibold text-white">
                  Connected Execution
                </div>
                <div className="text-[13px] text-[#DCE7FA]/75">
                  Keep leaders, sales reps, and dealers aligned live
                </div>
              </div>
            </div>

            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-full bg-[#12346A] border border-[#2865B0]/70 text-[#DCE7FA] flex items-center justify-center shrink-0">
                <BarChart3 className="w-4 h-4" />
              </div>
              <div>
                <div className="text-[14.5px] font-semibold text-white">
                  Real Results
                </div>
                <div className="text-[13px] text-[#DCE7FA]/75">
                  Track profitability, inventory aging, and growth
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Preview Card Illustration */}
        <div className="relative z-10 flex justify-center pt-2">
          <div className="relative flex items-center justify-center">
            <div
              aria-hidden="true"
              className="w-[180px] h-[180px] rounded-full border border-dashed border-[#8FB3EA]/35 flex items-center justify-center"
            />

            <div className="absolute w-[112px] h-[164px] rounded-[22px] bg-gradient-to-b from-[#12346A] to-[#091B46] p-2 shadow-[0_24px_50px_-10px_rgba(0,0,0,0.65)] border border-[#2865B0]/65">
              <div className="w-full h-full rounded-[15px] bg-white p-2.5 flex flex-col justify-between text-[#091B46]">
                <div className="flex items-center justify-between">
                  <span className="w-6 h-1.5 rounded-full bg-[#091B46]/20" />
                  <span className="w-2 h-2 rounded-full bg-[#22C55E]" />
                </div>

                <div className="grid grid-cols-4 items-end gap-1.5 h-14 px-1">
                  <div className="h-6 rounded-sm bg-[#DCE7FA]" />
                  <div className="h-9 rounded-sm bg-[#6896D8]" />
                  <div className="h-7 rounded-sm bg-[#2865B0]" />
                  <div className="h-12 rounded-sm bg-[#091B46]" />
                </div>

                <div className="text-center">
                  <div className="text-[9.5px] font-bold tracking-wider text-[#091B46] uppercase">
                    ELYMENTO LIVE
                  </div>
                  <div className="text-[7.5px] text-slate-500 mt-0.5">
                    Real-time ERP sync
                  </div>
                </div>
              </div>
            </div>

            <div className="absolute -right-8 bottom-4 w-12 h-12 rounded-2xl bg-gradient-to-br from-[#2865B0] to-[#12346A] border border-[#AEC7F3]/40 shadow-xl flex items-center justify-center text-white">
              <ShieldCheck className="w-5 h-5" />
            </div>
          </div>
        </div>
      </div>

      {/* Right Split Pane: Ice-Blue & Crisp White Sign In / Sign Up Form */}
      <div
        className="relative flex flex-col justify-between px-6 sm:px-12 py-8 sm:py-10"
        style={{
          background:
            'radial-gradient(circle at 90% 10%, rgba(220, 231, 250, 0.9) 0%, #FFFFFF 48%)',
        }}
      >
        {/* Top Utility Row */}
        <div className="flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-1.5 text-[13.5px] font-medium text-[#091B46] hover:text-[#2865B0] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Home</span>
          </button>

          <div className="flex items-center gap-3 text-[13px]">
            {signedInUser ? (
              <button
                type="button"
                onClick={onSignOut}
                className="inline-flex items-center gap-1.5 font-semibold text-[#091B46] hover:text-[#2865B0] hover:underline cursor-pointer whitespace-nowrap shrink-0"
              >
                <LogOut className="w-3.5 h-3.5" />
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
                  className="font-semibold text-[#2865B0] hover:underline cursor-pointer whitespace-nowrap shrink-0"
                >
                  Contact Support
                </button>
              </>
            )}
          </div>
        </div>

        {/* Centered Form Card / After-Sign-In Account Page */}
        <div className="w-full max-w-[400px] mx-auto my-12">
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
                    <CheckCircle2 className="w-6 h-6" />
                  </div>
                  <h2 className="font-display text-[30px] font-semibold text-[#091B46] leading-tight">
                    Signed In Successfully
                  </h2>
                  <p className="text-[14.5px] text-[#5C6B84] mt-1.5 leading-relaxed">
                    Welcome,{' '}
                    <span className="font-semibold text-[#091B46]">
                      {signedInUser.fullName}
                    </span>
                    . Your Elymento Insights session is active.
                  </p>
                </div>

                {/* Account Summary Details */}
                <div className="rounded-xl border border-[#C2D4F6] bg-[#F2F6FE] divide-y divide-[#DCE7FA]">
                  <div className="px-4 py-3 flex items-center gap-3">
                    <UserCheck className="w-4 h-4 text-[#2865B0] shrink-0" />
                    <div className="min-w-0">
                      <div className="text-[11.5px] text-[#5C6B84]">
                        Account Holder
                      </div>
                      <div className="text-[14px] font-semibold text-[#091B46] truncate">
                        {signedInUser.fullName}
                      </div>
                    </div>
                  </div>
                  <div className="px-4 py-3 flex items-center gap-3">
                    <Building2 className="w-4 h-4 text-[#2865B0] shrink-0" />
                    <div className="min-w-0">
                      <div className="text-[11.5px] text-[#5C6B84]">Workspace</div>
                      <div className="text-[14px] font-semibold text-[#091B46] truncate">
                        {signedInUser.companyName}
                      </div>
                    </div>
                  </div>
                  <div className="px-4 py-3 flex items-center gap-3">
                    <Mail className="w-4 h-4 text-[#2865B0] shrink-0" />
                    <div className="min-w-0">
                      <div className="text-[11.5px] text-[#5C6B84]">
                        Verified Email
                      </div>
                      <div className="text-[14px] font-medium text-[#091B46] truncate">
                        {signedInUser.email}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="space-y-3 pt-1">
                  <button
                    type="button"
                    onClick={onBackHome}
                    className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-lg bg-[#091B46] hover:bg-[#12346A] text-white text-[14.5px] font-semibold transition-colors shadow-[0_10px_24px_-8px_rgba(9,27,70,0.4)] cursor-pointer whitespace-nowrap"
                  >
                    <span>Go to Home</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={onSignOut}
                    className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-lg border border-[#091B46] text-[#091B46] hover:bg-[#091B46] hover:text-white text-[14px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Sign out</span>
                  </button>
                </div>

                <p className="text-center text-[12.5px] text-[#5C6B84]">
                  Signed in on {signedInUser.signedInAt}
                </p>
              </motion.div>
            ) : step === 'form' ? (
              <motion.div
                key={`auth-form-${mode}`}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2 }}
              >
                {justSignedOut && (
                  <div className="mb-4 rounded-lg border border-[#AEC7F3] bg-[#DCE7FA] px-3.5 py-2.5 text-[13px] font-medium text-[#091B46]">
                    You have signed out safely. Sign in or create a new account below.
                  </div>
                )}

                {/* Segmented Mode Switcher: Sign up / Sign in */}
                <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-[#DCE7FA] border border-[#C2D4F6] mb-6">
                  <button
                    type="button"
                    onClick={() => switchMode('signup')}
                    className={`py-2 text-[13.5px] font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                      isSignUp
                        ? 'bg-[#091B46] text-white shadow-xs'
                        : 'text-[#24395E] hover:text-[#091B46]'
                    }`}
                  >
                    Sign up
                  </button>
                  <button
                    type="button"
                    onClick={() => switchMode('signin')}
                    className={`py-2 text-[13.5px] font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                      !isSignUp
                        ? 'bg-[#091B46] text-white shadow-xs'
                        : 'text-[#24395E] hover:text-[#091B46]'
                    }`}
                  >
                    Sign in
                  </button>
                </div>

                <h2 className="font-display text-[32px] font-semibold text-[#091B46] leading-tight">
                  {isSignUp ? 'Sign up' : 'Sign in'}
                </h2>
                <p className="text-[14.5px] text-[#5C6B84] mt-1.5">
                  {isSignUp
                    ? 'Create your workspace and we’ll send you a verification code.'
                    : "Enter your email and we'll send you a one-time code."}
                </p>

                <form
                  onSubmit={handleSendCode}
                  noValidate
                  className="mt-6 space-y-4"
                >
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
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          placeholder="Aarav Mehta"
                          className="w-full px-4 py-2.5 rounded-lg border border-[#C2D4F6] bg-white text-[14.5px] text-[#091B46] placeholder:text-slate-400 focus:outline-none focus:border-[#2865B0] focus:ring-2 focus:ring-[#2865B0]/15 transition-all"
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
                          value={companyName}
                          onChange={(e) => setCompanyName(e.target.value)}
                          placeholder="Apex Distribution Pvt. Ltd."
                          className="w-full px-4 py-2.5 rounded-lg border border-[#C2D4F6] bg-white text-[14.5px] text-[#091B46] placeholder:text-slate-400 focus:outline-none focus:border-[#2865B0] focus:ring-2 focus:ring-[#2865B0]/15 transition-all"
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
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@company.com"
                      className="w-full px-4 py-2.5 rounded-lg border border-[#C2D4F6] bg-white text-[14.5px] text-[#091B46] placeholder:text-slate-400 focus:outline-none focus:border-[#2865B0] focus:ring-2 focus:ring-[#2865B0]/15 transition-all"
                    />
                  </div>

                  {formError && (
                    <p className="text-[12.5px] font-medium text-rose-600">
                      {formError}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-lg bg-[#091B46] hover:bg-[#12346A] disabled:opacity-70 disabled:cursor-not-allowed text-white text-[14.5px] font-semibold transition-colors shadow-[0_10px_24px_-8px_rgba(9,27,70,0.4)] active:scale-[0.99] cursor-pointer"
                  >
                    {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
                    <span>
                      {isSubmitting
                        ? 'Sending code...'
                        : isSignUp
                          ? 'Create account'
                          : 'Send code'}
                    </span>
                  </button>
                </form>

                <div className="mt-5 text-center text-[13.5px] text-[#24395E]">
                  {isSignUp ? (
                    <>
                      Already have an account?{' '}
                      <button
                        type="button"
                        onClick={() => switchMode('signin')}
                        className="font-semibold text-[#2865B0] underline underline-offset-2 cursor-pointer"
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
                        className="font-semibold text-[#2865B0] underline underline-offset-2 cursor-pointer"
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
                <h2 className="font-display text-[30px] font-semibold text-[#091B46] leading-tight">
                  Check your email
                </h2>
                <p className="text-[14.5px] text-[#5C6B84] mt-1.5">
                  We sent a 6-digit one-time verification code to{' '}
                  <strong className="font-semibold text-[#091B46]">
                    {email}
                  </strong>
                  . It expires in 5 minutes.
                </p>

                {deliveryType === 'test-inbox' && (
                  <div className="mt-4 rounded-xl border border-[#AEC7F3] bg-[#F2F6FE] px-3.5 py-3 text-[12.5px] text-[#12346A] space-y-1.5">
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
                        className="inline-flex items-center gap-1.5 font-semibold text-[#2865B0] hover:underline"
                      >
                        <span>Open sent email to read OTP</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>
                )}

                <form
                  onSubmit={handleVerifyOtp}
                  noValidate
                  className="mt-6 space-y-4"
                >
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
                      autoComplete="one-time-code"
                      maxLength={6}
                      value={otpCode}
                      onChange={(e) =>
                        setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))
                      }
                      placeholder="Enter 6-digit code"
                      className="w-full px-4 py-2.5 rounded-lg border border-[#C2D4F6] bg-white text-[15px] tracking-[0.22em] text-[#091B46] placeholder:tracking-normal placeholder:text-slate-400 focus:outline-none focus:border-[#2865B0] focus:ring-2 focus:ring-[#2865B0]/15 transition-all"
                    />
                  </div>

                  {formError && (
                    <p className="text-[12.5px] font-medium text-rose-600">
                      {formError}
                    </p>
                  )}

                  {resendMessage && (
                    <p className="text-[12.5px] font-medium text-emerald-700">
                      A fresh verification code has been sent to {email}.
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-lg bg-[#091B46] hover:bg-[#12346A] disabled:opacity-70 disabled:cursor-not-allowed text-white text-[14.5px] font-semibold transition-colors shadow-[0_10px_24px_-8px_rgba(9,27,70,0.4)] cursor-pointer"
                  >
                    {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
                    <span>
                      {isSubmitting
                        ? 'Verifying...'
                        : isSignUp
                          ? 'Verify & Create account'
                          : 'Verify & Sign in'}
                    </span>
                  </button>
                </form>

                <div className="mt-5 flex items-center justify-between text-[13px] text-[#091B46]">
                  <button
                    type="button"
                    onClick={() => {
                      setStep('form');
                      setOtpCode('');
                      setFormError('');
                      setResendMessage(false);
                    }}
                    className="hover:underline cursor-pointer"
                  >
                    Change email
                  </button>
                  <button
                    type="button"
                    disabled={isResending || resendCooldown > 0}
                    onClick={handleResend}
                    className="font-semibold text-[#2865B0] hover:underline disabled:text-slate-400 disabled:no-underline disabled:cursor-not-allowed cursor-pointer"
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

        {/* Bottom Centered Trust Indicator */}
        <div className="flex items-center justify-center gap-2 text-[12.5px] text-[#2865B0]">
          <ShieldCheck className="w-4 h-4 shrink-0" />
          <span>Your data is safe and secure with us.</span>
        </div>
      </div>
    </div>
  );
};

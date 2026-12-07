import React from 'react';
import { ArrowUp, MapPin } from 'lucide-react';
import { PageView } from './Header';
import { FooterDocKey } from './InfoPage';
import { BrandLogo } from './BrandLogo';

interface ContactFooterProps {
  onNavigate: (page: PageView) => void;
  onOpenInfoDoc: (doc: FooterDocKey) => void;
}

export const ContactFooter: React.FC<ContactFooterProps> = ({
  onNavigate,
  onOpenInfoDoc,
}) => {
  const scrollToTop = () => {
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({
      top: 0,
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
    });
  };

  const handleDocClick = (doc: FooterDocKey) => {
    onOpenInfoDoc(doc);
    scrollToTop();
  };

  return (
    <footer className="relative overflow-hidden bg-[#DCE7FA] border-t border-[#B9CEF4]/80 text-[#091B46] safe-pb">
      {/* Subtle centered circular grid accent */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[260px] h-[260px] rounded-full opacity-45"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(40,101,176,0.16) 1px, transparent 1px), linear-gradient(to bottom, rgba(40,101,176,0.16) 1px, transparent 1px)',
          backgroundSize: '20px 20px',
          maskImage: 'radial-gradient(circle, black 35%, transparent 72%)',
          WebkitMaskImage: 'radial-gradient(circle, black 35%, transparent 72%)',
        }}
      />

      <div className="relative max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 pt-10 sm:pt-14 pb-8 sm:pb-10">
        {/* Top Row: Brand Blurb */}
        <div className="max-w-[540px]">
          <button
            type="button"
            onClick={() => {
              onNavigate('home');
              scrollToTop();
            }}
            className="min-h-[44px] flex items-center cursor-pointer"
          >
            <BrandLogo />
          </button>

          <p className="font-serif text-[16.5px] leading-[1.6] text-[#1A2D54] mt-4">
            Discover how Elymento Insights can connect your ERP data, teams
            and distribution operations to create greater clarity, control and
            execution.
          </p>
        </div>

        {/* Middle Links Grid */}
        <div className="mt-8 sm:mt-14 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-8 sm:gap-10 items-start">
          {/* Email, Location + Scroll to top button */}
          <div className="lg:col-span-5 min-w-0 space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div className="min-w-0">
                <h3 className="font-display font-semibold text-[19px] text-[#091B46]">
                  Email
                </h3>
                <a
                  href="mailto:info@elymento.ai"
                  className="inline-flex items-center min-h-[44px] py-1.5 mt-0.5 text-[14px] text-[#2865B0] hover:underline break-words"
                >
                  info@elymento.ai
                </a>
              </div>

              <div className="min-w-0 flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-white/85 border border-[#B9CEF4] text-[#091B46] flex items-center justify-center shrink-0 mt-0.5">
                  <MapPin aria-hidden="true" className="w-4 h-4 stroke-[1.9] shrink-0" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-sans text-[15px] font-semibold text-[#091B46] leading-tight">
                    Location
                  </h3>
                  <div className="text-[13px] font-medium text-[#2865B0] mt-0.5">
                    Global
                  </div>
                  <div className="text-[12.5px] text-[#4E5E7A]">
                    Remote &amp; On-site Services
                  </div>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={scrollToTop}
              aria-label="Scroll back to top"
              className="w-11 h-11 rounded-full bg-[#091B46] hover:bg-[#12346A] text-white flex items-center justify-center shadow-[0_8px_18px_-4px_rgba(9,27,70,0.4)] transition-transform hover:-translate-y-0.5 active:scale-95 cursor-pointer"
            >
              <ArrowUp aria-hidden="true" className="w-4 h-4 stroke-[2.2] shrink-0" />
            </button>
          </div>

          {/* Company Links */}
          <div className="lg:col-span-4 min-w-0 space-y-1 text-[14px] text-[#1A2D54]">
            {(
              [
                'About Us',
                "We're Hiring",
                'Our Story',
                'Security Statement',
              ] as FooterDocKey[]
            ).map((label) => (
              <div key={label}>
                <button
                  type="button"
                  onClick={() => handleDocClick(label)}
                  className="min-h-[44px] py-1.5 inline-flex items-center hover:text-[#2865B0] hover:underline cursor-pointer transition-colors"
                >
                  {label}
                </button>
              </div>
            ))}
          </div>

          {/* Legal & Content Links */}
          <div className="lg:col-span-3 min-w-0 space-y-1 text-[14px] text-[#1A2D54]">
            {(
              ['ToS', 'Privacy Policy', 'Blogs', 'Newsletter'] as FooterDocKey[]
            ).map((label) => (
              <div key={label}>
                <button
                  type="button"
                  onClick={() => handleDocClick(label)}
                  className="min-h-[44px] py-1.5 inline-flex items-center hover:text-[#2865B0] hover:underline cursor-pointer transition-colors"
                >
                  {label}
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom Copyright */}
        <div className="mt-8 sm:mt-12 pt-6 border-t border-[#B9CEF4]/70 text-center text-[13px] text-[#4E5E7A]">
          © {new Date().getFullYear()} Elymento Insights Pvt. Ltd. Built with
          clarity and precision.
        </div>
      </div>
    </footer>
  );
};

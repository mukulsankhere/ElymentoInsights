import React from 'react';
import { motion } from 'motion/react';
import { ArrowUpRight, Database, ShieldCheck, Users } from 'lucide-react';
import { AboutSection } from './AboutSection';

interface AboutPageProps {
  isSignedIn?: boolean;
  onOpenDemo: (preselectedProduct?: string) => void;
  onGoPricing: () => void;
  onGoContact: () => void;
}

const OPERATING_PRINCIPLES = [
  {
    icon: Database,
    title: 'Zero Disruption to Billing',
    copy: 'Your accounts and warehouse teams keep billing in Tally, Busy, SAP, or Zoho while Elymento syncs cleanly in the background.',
  },
  {
    icon: Users,
    title: 'One Source Across Teams',
    copy: 'Founders, regional managers, field reps, and MIS operators review the exact same live numbers every morning.',
  },
  {
    icon: ShieldCheck,
    title: 'Verified Security & Ownership',
    copy: 'Your ERP ledgers remain encrypted, access-controlled, and strictly under your company workspace.',
  },
] as const;

export const AboutPage: React.FC<AboutPageProps> = ({
  isSignedIn = false,
  onOpenDemo,
  onGoPricing,
  onGoContact,
}) => {
  return (
    <div className="bg-white">
      {/* Page Hero */}
      <section className="relative overflow-hidden bg-gradient-to-b from-[#DCE7FA] via-[#EBF1FD] to-white pt-10 pb-12 lg:pt-14 lg:pb-16">
        <div className="max-w-[1160px] mx-auto px-5 sm:px-8 text-center">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
            className="max-w-[780px] mx-auto"
          >
            <span className="inline-block text-[12px] font-semibold tracking-[0.16em] uppercase text-[#2865B0] mb-2">
              ABOUT ELYMENTO INSIGHTS
            </span>
            <h1 className="font-display font-semibold text-[34px] sm:text-[44px] lg:text-[48px] leading-[1.1] tracking-[-0.02em] text-[#091B46] text-balance">
              Built to Turn Raw ERP Ledgers Into Daily Control
            </h1>
            <p className="text-[15.5px] leading-[1.65] text-[#4E5E7A] mt-4">
              We help distribution-led businesses eliminate weekly spreadsheet
              merges and run sales, working capital, and channel execution from
              one connected workspace.
            </p>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              {!isSignedIn && (
                <button
                  type="button"
                  onClick={() => onOpenDemo('About Elymento Overview')}
                  className="group inline-flex items-center gap-3 pl-5 pr-2 py-2 rounded-full bg-[#091B46] hover:bg-[#12346A] text-white text-[14px] font-semibold transition-all shadow-[0_10px_24px_-8px_rgba(9,27,70,0.45)] cursor-pointer"
                >
                  <span>Book a Demo</span>
                  <span className="w-7 h-7 rounded-full bg-white text-[#091B46] flex items-center justify-center transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                    <ArrowUpRight className="w-4 h-4 stroke-[2.2]" />
                  </span>
                </button>
              )}
              <button
                type="button"
                onClick={onGoContact}
                className="px-5 py-2.5 rounded-full border border-[#091B46] text-[#091B46] hover:bg-[#091B46] hover:text-white text-[14px] font-semibold transition-colors cursor-pointer"
              >
                Contact Our Team
              </button>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Core About Story & Interactive Pillars */}
      <AboutSection onOpenDemo={onOpenDemo} onViewPricing={onGoPricing} />

      {/* Operating Principles */}
      <section className="py-14 lg:py-16 bg-white">
        <div className="max-w-[1160px] mx-auto px-5 sm:px-8">
          <div className="text-center max-w-[680px] mx-auto">
            <span className="inline-block text-[12px] font-semibold tracking-[0.16em] uppercase text-[#2865B0] mb-2">
              HOW WE OPERATE
            </span>
            <h2 className="font-display font-semibold text-[30px] sm:text-[38px] leading-[1.15] text-[#091B46] text-balance">
              Practical Software Designed Around Real Teams
            </h2>
          </div>

          <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-6">
            {OPERATING_PRINCIPLES.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-2xl border border-[#DCE7FA] bg-[#F2F6FE] p-6 space-y-3"
                >
                  <div className="w-11 h-11 rounded-xl bg-white border border-[#C2D4F6] text-[#091B46] flex items-center justify-center">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-display font-semibold text-[20px] text-[#091B46]">
                    {item.title}
                  </h3>
                  <p className="text-[14px] leading-[1.6] text-[#4E5E7A]">
                    {item.copy}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
};

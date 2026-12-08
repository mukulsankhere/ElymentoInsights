import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Check, ChevronDown, Minus } from 'lucide-react';
import { PricingSection } from './PricingSection';

interface PricingPageProps {
  onOpenDemo: (preselectedProduct?: string) => void;
  onGoContact: () => void;
}

const PLAN_COMPARISON_ROWS = [
  { feature: 'Accounting Companies Included', starter: '1 Company', pro: '1 Company', enterprise: 'Multi-Branch' },
  { feature: 'ERP Synchronization Cadence', starter: 'Daily', pro: 'Hourly', enterprise: 'Near Real-Time' },
  { feature: 'Product & Customer Margin Analysis', starter: false, pro: true, enterprise: true },
  { feature: 'AI Business Reports & Alerts', starter: false, pro: true, enterprise: true },
  { feature: 'Sales Forecasting & Churn Radar', starter: false, pro: false, enterprise: true },
] as const;

const PRICING_FAQS = [
  {
    q: 'How fast can we connect Tally, Busy, SAP, or Zoho?',
    a: 'Most teams connect their ERP ledger and view initial sales, stock, and receivables dashboards within 20 minutes without changing existing billing workflows.',
  },
  {
    q: 'Is pricing charged per user or per accounting company?',
    a: 'All plans are priced transparently per accounting company per month (excluding GST), so your leaders and MIS reviewers stay aligned.',
  },
  {
    q: 'Can we upgrade from Starter to Professional or Enterprise anytime?',
    a: 'Yes. You can switch sync cadence or unlock AI forecasting and churn intelligence immediately with zero data migration.',
  },
] as const;

export const PricingPage: React.FC<PricingPageProps> = ({
  onOpenDemo,
  onGoContact,
}) => {
  const [openFaqIdx, setOpenFaqIdx] = useState<number>(0);

  const renderCell = (value: string | boolean) => {
    if (typeof value === 'string') {
      return <span className="text-[13px] font-semibold text-[#091B46]">{value}</span>;
    }
    return value ? (
      <Check className="w-4 h-4 text-[#15803D] mx-auto" aria-label="Included" />
    ) : (
      <Minus className="w-4 h-4 text-slate-300 mx-auto" aria-label="Not included" />
    );
  };

  return (
    <div className="bg-white">
      {/* Page Hero */}
      <section className="relative overflow-hidden bg-gradient-to-b from-[#DCE7FA] via-[#EBF1FD] to-white pt-8 pb-4 lg:pt-12">
        <div className="max-w-[1160px] mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.38, ease: [0.16, 1, 0.3, 1] }}
            className="max-w-[760px] mx-auto"
          >
            <h1 className="font-display font-semibold text-[clamp(1.75rem,3.8vw,2.75rem)] leading-[1.1] tracking-[-0.02em] text-[#091B46] text-balance">
              Start With Daily Sync or Scale to Real-Time Intelligence
            </h1>
            <p className="text-[15px] sm:text-[15.5px] leading-[1.55] text-[#4E5E7A] mt-3 max-w-[680px] mx-auto">
              Transparent per-company plans with automatic ERP sync and zero migration friction.
            </p>
          </motion.div>
        </div>
      </section>

      {/* Interactive 3 Pricing Tiers */}
      <PricingSection onOpenDemo={onOpenDemo} />

      {/* Plan Comparison Matrix */}
      <section className="py-12 lg:py-16 bg-[#F2F6FE] border-y border-[#DCE7FA]">
        <div className="max-w-[1040px] mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="font-display font-semibold text-[clamp(1.5rem,3vw,2.125rem)] text-[#091B46] text-center mb-6 sm:mb-8">
            Compare Plans at a Glance
          </h2>

          <div
            tabIndex={0}
            aria-label="Compare plans at a glance table"
            className="max-w-full rounded-2xl bg-white border border-[#DCE7FA] overflow-x-auto overscroll-x-contain shadow-[0_12px_32px_-16px_rgba(9,27,70,0.12)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2865B0]"
          >
            <table className="w-full text-left border-collapse min-w-[480px] sm:min-w-[560px]">
              <thead>
                <tr className="border-b border-[#DCE7FA] bg-[#F8FAFE]">
                  <th className="py-3.5 px-4 sm:py-4 sm:px-5 text-[12.5px] sm:text-[13px] font-semibold text-[#091B46]">Capability</th>
                  <th className="py-3.5 px-3 sm:py-4 sm:px-4 text-[12.5px] sm:text-[13px] font-semibold text-[#091B46] text-center whitespace-nowrap">Starter</th>
                  <th className="py-3.5 px-3 sm:py-4 sm:px-4 text-[12.5px] sm:text-[13px] font-semibold text-[#2865B0] text-center whitespace-nowrap">Professional</th>
                  <th className="py-3.5 px-3 sm:py-4 sm:px-4 text-[12.5px] sm:text-[13px] font-semibold text-[#091B46] text-center whitespace-nowrap">Enterprise</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EBF1FD]">
                {PLAN_COMPARISON_ROWS.map((row) => (
                  <tr key={row.feature}>
                    <td className="py-3 px-4 sm:py-3.5 sm:px-5 text-[13px] sm:text-[13.5px] font-medium text-[#24395E]">
                      {row.feature}
                    </td>
                    <td className="py-3 px-3 sm:py-3.5 sm:px-4 text-center">{renderCell(row.starter)}</td>
                    <td className="py-3 px-3 sm:py-3.5 sm:px-4 text-center bg-[#F2F6FE]/50">{renderCell(row.pro)}</td>
                    <td className="py-3 px-3 sm:py-3.5 sm:px-4 text-center">{renderCell(row.enterprise)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Pricing FAQs */}
      <section className="py-12 lg:py-16 bg-white">
        <div className="max-w-[820px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-6 sm:mb-8">
            <h2 className="font-display font-semibold text-[clamp(1.5rem,3vw,2rem)] text-[#091B46]">
              Frequently Asked Questions
            </h2>
          </div>

          <div className="divide-y divide-[#DCE7FA] border-y border-[#DCE7FA]">
            {PRICING_FAQS.map((faq, idx) => {
              const isOpen = openFaqIdx === idx;
              return (
                <div key={faq.q} className="py-3">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaqIdx(isOpen ? -1 : idx)}
                    className="min-h-[44px] py-1.5 w-full text-left flex items-center justify-between gap-4 font-display font-semibold text-[16px] sm:text-[18px] text-[#091B46] cursor-pointer"
                  >
                    <span className="min-w-0">{faq.q}</span>
                    <ChevronDown
                      aria-hidden="true"
                      className={`w-4 h-4 text-[#2865B0] shrink-0 transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <p className="mt-2 pb-1 text-[14.5px] leading-[1.6] text-[#4E5E7A] pr-6">
                      {faq.a}
                    </p>
                  )}
                </div>
              );
            })}
          </div>

          <div className="mt-8 text-center">
            <button
              type="button"
              onClick={onGoContact}
              className="min-h-[44px] px-6 py-2.5 rounded-full border border-[#091B46] text-[#091B46] hover:bg-[#091B46] hover:text-white text-[13.5px] font-semibold transition-colors cursor-pointer"
            >
              Need custom multi-entity pricing? Contact Us
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};

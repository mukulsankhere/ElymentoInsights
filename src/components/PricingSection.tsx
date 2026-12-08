import React, { useState } from 'react';
import { motion } from 'motion/react';
import { ArrowUpRight, Check, Sparkles, Clock } from 'lucide-react';

interface PricingSectionProps {
  onOpenDemo: (preselectedProduct?: string) => void;
}

interface PricingTier {
  id: 'starter' | 'professional' | 'enterprise';
  name: string;
  price: string;
  cadence: string;
  syncLabel: string;
  subtitle: string;
  popular?: boolean;
  features: string[];
  ctaLabel: string;
}

const PRICING_TIERS: PricingTier[] = [
  {
    id: 'starter',
    name: 'Starter',
    price: '₹499',
    cadence: '/ month',
    syncLabel: 'Daily Sync',
    subtitle: 'For small distributors.',
    features: [
      '1 accounting company',
      'Daily automatic synchronization',
      'Sales and purchase reports',
      'Customer-wise sales analysis',
      'Supplier-wise purchase analysis',
      'Outstanding reports',
      'Basic business dashboard',
    ],
    ctaLabel: 'Start with Starter',
  },
  {
    id: 'professional',
    name: 'Professional',
    price: '₹999',
    cadence: '/ month',
    syncLabel: 'Hourly Sync',
    subtitle: 'For growing distributors.',
    popular: true,
    features: [
      'Everything in Starter',
      'Hourly automatic synchronization',
      'Product-wise sales analysis',
      'Product profitability',
      'Customer buying behaviour',
      'Inventory intelligence',
      'Supplier price comparison',
      'Weekly AI business reports',
      'Customer purchase decline alerts',
    ],
    ctaLabel: 'Choose Professional',
  },
  {
    id: 'enterprise',
    name: 'Enterprise',
    price: '₹1,999',
    cadence: '/ month',
    syncLabel: 'Near Real-Time Sync',
    subtitle: 'For established distributors.',
    features: [
      'Everything in Professional',
      'Near real-time synchronization',
      'AI business assistant',
      'Ask questions about business data',
      'Sales forecasting',
      'Customer churn intelligence',
      'Advanced profitability analysis',
      'Automated business alerts',
      'Daily AI-generated insights',
    ],
    ctaLabel: 'Choose Enterprise',
  },
];

export const PricingSection: React.FC<PricingSectionProps> = ({
  onOpenDemo,
}) => {
  const [selectedTierId, setSelectedTierId] =
    useState<PricingTier['id']>('professional');

  return (
    <section
      id="pricing"
      className="scroll-mt-[76px] py-10 lg:py-14 bg-white"
    >
      <div className="w-full max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
        {/* Heading */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.01 }}
          transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          className="text-center max-w-[860px] mx-auto"
        >
          <h2 className="font-display font-semibold text-[clamp(1.5rem,2.8vw,2rem)] leading-[1.12] tracking-[-0.02em] text-[#091B46] text-balance">
            Transparent Pricing Built to Scale With Your Network
          </h2>
        </motion.div>

        {/* 3 Pricing Cards */}
        <div className="mt-9 grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-5 items-stretch">
          {PRICING_TIERS.map((tier, idx) => {
            const isSelected = selectedTierId === tier.id;
            const isPopular = Boolean(tier.popular);

            return (
              <motion.div
                key={tier.id}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.01 }}
                transition={{
                  duration: 0.34,
                  delay: idx * 0.04,
                  ease: [0.16, 1, 0.3, 1],
                }}
                whileHover={{ y: -3 }}
                whileTap={{ scale: 0.99 }}
                onClick={() => setSelectedTierId(tier.id)}
                className={`relative w-full max-w-[500px] mx-auto lg:max-w-none rounded-[20px] p-5 pt-7 sm:p-6 sm:pt-7 flex flex-col justify-between transition-all duration-300 cursor-pointer min-w-0 ${
                  isSelected
                    ? 'bg-[#F2F6FE] border-2 border-[#091B46] ring-2 ring-[#091B46]/15 shadow-[0_20px_48px_-18px_rgba(9,27,70,0.26)]'
                    : isPopular
                      ? 'bg-white border border-[#091B46]/40 shadow-[0_14px_36px_-16px_rgba(9,27,70,0.16)]'
                      : 'bg-white border border-slate-200/90 hover:border-[#091B46]/45 shadow-[0_10px_28px_-16px_rgba(9,27,70,0.08)]'
                }`}
              >
                {/* Popular Badge */}
                {isPopular && (
                  <div className="absolute -top-3 right-5 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#091B46] text-white text-[10.5px] font-semibold tracking-wide shadow-sm whitespace-nowrap">
                    <Sparkles aria-hidden="true" className="w-2.5 h-2.5 shrink-0" />
                    <span>Popular</span>
                  </div>
                )}

                <div className="min-w-0">
                  {/* Plan Header + Sync Tag */}
                  <div className="min-h-[30px] flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-display font-semibold text-[20px] leading-snug text-[#091B46]">
                      {tier.name}
                    </h3>
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10.5px] font-semibold whitespace-nowrap shrink-0 ${
                        isSelected
                          ? 'bg-[#C2D4F6] text-[#091B46]'
                          : 'bg-[#DCE7FA] text-[#12346A]'
                      }`}
                    >
                      <Clock aria-hidden="true" className="w-2.5 h-2.5 shrink-0" />
                      <span>{tier.syncLabel}</span>
                    </span>
                  </div>

                  {/* Price */}
                  <div className="mt-3 flex flex-wrap items-baseline gap-x-2 gap-y-1">
                    <span className="font-display text-[30px] sm:text-[32px] font-bold tracking-tight text-[#091B46] tabular-nums leading-[1.15] whitespace-nowrap">
                      {tier.price}
                    </span>
                    <span className="text-[12.5px] font-medium text-slate-500 leading-normal whitespace-nowrap">
                      {tier.cadence}
                    </span>
                  </div>

                  <p className="text-[12.5px] leading-[1.45] text-slate-600 mt-2">
                    {tier.subtitle}
                  </p>

                  <div className="my-3 h-px bg-slate-200/80" />

                  {/* Feature List */}
                  <ul className="space-y-1.5">
                    {tier.features.map((feat) => (
                      <li
                        key={feat}
                        className="flex items-start gap-2 text-[12.5px] text-[#24395E] leading-[1.45]"
                      >
                        <span
                          className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                            isSelected
                              ? 'bg-[#091B46] text-white'
                              : 'bg-[#DCE7FA] text-[#091B46]'
                          }`}
                        >
                          <Check aria-hidden="true" className="w-2.5 h-2.5 stroke-[2.5] shrink-0" />
                        </span>
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* CTA Button */}
                <div className="mt-4 pt-0.5">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedTierId(tier.id);
                      onOpenDemo(`${tier.name} Plan (${tier.price} / month)`);
                    }}
                    className={`group min-h-[44px] w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-full text-[13px] font-semibold transition-all duration-200 active:scale-[0.98] cursor-pointer ${
                      isSelected
                        ? 'bg-[#091B46] hover:bg-[#12346A] text-white shadow-[0_10px_24px_-6px_rgba(9,27,70,0.45)]'
                        : 'border border-[#091B46] text-[#091B46] hover:bg-[#091B46] hover:text-white'
                    }`}
                  >
                    <span>{tier.ctaLabel}</span>
                    <span
                      className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 ${
                        isSelected
                          ? 'bg-white text-[#091B46]'
                          : 'bg-[#091B46] text-white group-hover:bg-white group-hover:text-[#091B46]'
                      }`}
                    >
                      <ArrowUpRight aria-hidden="true" className="w-3.5 h-3.5 stroke-[2.2] shrink-0" />
                    </span>
                  </button>
                </div>
              </motion.div>
            );
          })}
        </div>

        {/* Bottom Pricing Disclaimer */}
        <p className="mt-3.5 text-center text-[12.5px] font-medium text-slate-500">
          All prices are per accounting company per month, excluding GST.
        </p>
      </div>
    </section>
  );
};

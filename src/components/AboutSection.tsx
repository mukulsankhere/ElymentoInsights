import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowUpRight,
  Layers,
  ShieldCheck,
  Globe2,
  CheckCircle2,
} from 'lucide-react';

interface AboutSectionProps {
  onOpenDemo: (preselectedProduct?: string) => void;
  onViewPricing: () => void;
}

const ABOUT_PILLARS = [
  {
    id: 'sync',
    icon: Layers,
    title: 'Built on Existing ERPs',
    copy: 'Connect Tally, Busy, SAP, Zoho, and 17+ accounting systems in minutes without changing how your accounts team bills.',
  },
  {
    id: 'clarity',
    icon: ShieldCheck,
    title: 'Zero-Spreadsheet Discipline',
    copy: 'Replace manual weekly Excel merges with verified morning dashboards, aging alerts, and clear branch accountability.',
  },
  {
    id: 'global',
    icon: Globe2,
    title: 'Global · Remote & On-site',
    copy: 'Fast remote deployment worldwide with dedicated on-site onboarding workshops for multi-depot distribution enterprises.',
  },
];

export const AboutSection: React.FC<AboutSectionProps> = ({
  onOpenDemo,
  onViewPricing,
}) => {
  const [selectedPillarId, setSelectedPillarId] = useState<string>('sync');

  return (
    <section
      id="about"
      className="scroll-mt-[76px] py-12 lg:py-16 bg-[#DCE7FA] border-y border-[#AEC7F3]"
    >
      <div className="w-full max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          {/* LEFT: Story & Mission */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.01 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-6 min-w-0 space-y-4"
          >
            <div>
              <h2 className="font-display font-semibold text-[clamp(1.625rem,3.2vw,2.25rem)] leading-[1.12] tracking-[-0.02em] text-[#091B46] text-balance">
                Engineering Operational Clarity for Distribution Businesses
              </h2>
            </div>

            <div className="grid grid-cols-1 min-[420px]:grid-cols-3 gap-2.5 sm:gap-3 pt-0.5">
              {[
                { val: '25+', label: 'Industries Served' },
                { val: '21+', label: 'ERP Connectors' },
                { val: '99.4%', label: 'Sync Reliability' },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="min-w-0 rounded-2xl bg-white border border-[#AEC7F3]/80 px-3.5 py-3 shadow-[0_6px_18px_-10px_rgba(9,27,70,0.14)]"
                >
                  <div className="font-display font-semibold text-[22px] sm:text-[24px] text-[#091B46] leading-[1.15] tabular-nums">
                    {stat.val}
                  </div>
                  <div className="text-[11.5px] font-medium text-slate-600 mt-1">
                    {stat.label}
                  </div>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={onViewPricing}
                className="group min-h-[44px] inline-flex items-center gap-3 pl-5 pr-2 py-2 rounded-full bg-[#091B46] hover:bg-[#12346A] text-white text-[13.5px] font-semibold transition-all shadow-[0_10px_24px_-8px_rgba(9,27,70,0.45)] active:scale-[0.97] cursor-pointer"
              >
                <span>View Pricing Plans</span>
                <span className="w-7 h-7 rounded-full bg-white text-[#091B46] flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                  <ArrowUpRight aria-hidden="true" className="w-4 h-4 stroke-[2.2] shrink-0" />
                </span>
              </button>

              <button
                type="button"
                onClick={() => onOpenDemo('About Elymento Overview')}
                className="min-h-[44px] px-5 py-2 rounded-full border border-[#091B46] text-[#091B46] hover:bg-[#C2D4F6] text-[13.5px] font-semibold transition-colors active:scale-[0.97] cursor-pointer"
              >
                Talk to Our Team
              </button>
            </div>
          </motion.div>

          {/* RIGHT: Interactive 3-Pillar Architecture Cards */}
          <div className="lg:col-span-6 min-w-0 space-y-2.5">
            {ABOUT_PILLARS.map((pillar, idx) => {
              const Icon = pillar.icon;
              const isSelected = selectedPillarId === pillar.id;
              return (
                <motion.button
                  key={pillar.id}
                  type="button"
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.985 }}
                  initial={{ opacity: 0, y: 10 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.01 }}
                  transition={{ duration: 0.32, delay: idx * 0.04 }}
                  onClick={() => setSelectedPillarId(pillar.id)}
                  className={`w-full min-h-[44px] text-left rounded-2xl border p-4 transition-all flex items-start gap-3.5 cursor-pointer ${
                    isSelected
                      ? 'bg-white border-[#091B46]/50 ring-1 ring-[#091B46]/20 shadow-[0_18px_40px_-14px_rgba(9,27,70,0.2)]'
                      : 'bg-white/80 border-slate-200/80 hover:border-[#091B46]/35'
                  }`}
                >
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                      isSelected
                        ? 'bg-[#091B46] text-white'
                        : 'bg-[#DCE7FA] text-[#091B46]'
                    }`}
                  >
                    <Icon aria-hidden="true" className="w-5 h-5 shrink-0" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-display font-semibold text-[18.5px] leading-snug text-[#091B46]">
                        {pillar.title}
                      </h3>
                      {isSelected && (
                        <CheckCircle2 aria-hidden="true" className="w-4 h-4 text-[#091B46] shrink-0" />
                      )}
                    </div>
                    <p className="text-[13.5px] leading-[1.55] text-slate-600 mt-1">
                      {pillar.copy}
                    </p>
                  </div>
                </motion.button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};

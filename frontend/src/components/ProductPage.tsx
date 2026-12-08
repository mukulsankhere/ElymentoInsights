import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowRight,
  ArrowUpRight,
  Bell,
  Clock,
  Tv,
  Mic,
  LayoutGrid,
  FileText,
} from 'lucide-react';
import { PRODUCT_PAGE_SPECS, ProductPageId } from '../data/productPagesData';
import { DASHBOARD_TABS, DashboardTabId } from '../data/elymentoData';
import { getInitialMobileTasks, getProductTabKpis } from '../lib/dashboardMetrics';
import { ProductBentoShowcase } from './ProductBentoShowcase';

interface ProductPageProps {
  productId: ProductPageId;
  onOpenDemo: (preselectedProduct?: string) => void;
  isSignedIn?: boolean;
}

const ERP_PREVIEW_LIST = [
  { name: 'Tally', sub: 'POWER OF SIMPLICITY', color: '#B91C1C' },
  { name: 'Busy', sub: 'BUSINESS ACCOUNTING', color: '#12346A' },
  { name: 'Zoho', sub: 'BOOKS & INVENTORY', color: '#DC2626' },
  { name: 'SAP', sub: 'BUSINESS ONE / S4', color: '#0284C7' },
] as const;

const SNAP_VIEW_TILES = [
  { k: 'Yesterday', v: '8.88 L' },
  { k: 'Current Sales', v: '34.24 L' },
  { k: 'Projection', v: '6.33 Cr' },
  { k: 'Overdue O/S', v: '55.88 L' },
] as const;

const SNAP_VIEW_CHARTS = [
  { title: 'Segment wise Sales', pcts: [42, 33, 25] },
  { title: 'Brand wise Sales', pcts: [48, 30, 22] },
] as const;

const PROBLEM_ICONS = [Mic, FileText, LayoutGrid] as const;
const WINNING_ICONS = [Bell, Clock, Tv, Tv, Tv] as const;

export const ProductPage: React.FC<ProductPageProps> = ({
  productId,
  onOpenDemo,
  isSignedIn = false,
}) => {
  const spec = PRODUCT_PAGE_SPECS[productId];
  const [activeTab, setActiveTab] = useState<DashboardTabId>(spec.defaultTab);
  const [mobileTasks, setMobileTasks] = useState(() => getInitialMobileTasks(productId));
  const [activeSignalIdx, setActiveSignalIdx] = useState<number>(0);

  useEffect(() => {
    setActiveTab(spec.defaultTab);
    setActiveSignalIdx(0);
    setMobileTasks(getInitialMobileTasks(productId));
  }, [productId, spec.defaultTab]);

  const toggleMobileTask = (id: string) => {
    setMobileTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, done: !t.done } : t))
    );
  };

  const tabKpis = getProductTabKpis(spec, activeTab);

  return (
    <div className="bg-white">
      {/* SECTION 1: Product Hero */}
      <section className="scroll-mt-[76px] relative overflow-hidden bg-gradient-to-b from-[#DCE7FA] via-[#EBF1FD] to-white hero-grid-bg pt-8 pb-10 lg:pt-10 lg:pb-12">
        <div className="max-w-[1160px] mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            key={`hero-${spec.id}`}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="text-center max-w-[780px] mx-auto"
          >
            <h1 className="font-display font-semibold text-[clamp(1.625rem,4vw,3rem)] leading-[1.1] tracking-[-0.02em] text-[#091B46] text-balance">
              {spec.headline}
            </h1>
            <p className="text-[14.5px] sm:text-[15.5px] leading-[1.55] text-[#4E5E7A] mt-3 max-w-[680px] mx-auto">
              {spec.subtitle}
            </p>

            {!isSignedIn && (
              <div className="mt-5">
                <button
                  type="button"
                  onClick={() => onOpenDemo(spec.name)}
                  className="group min-h-[44px] inline-flex items-center gap-3.5 pl-6 pr-2.5 py-2 rounded-full bg-[#091B46] hover:bg-[#12346A] text-white text-[14.5px] font-semibold transition-all shadow-[0_12px_28px_-8px_rgba(9,27,70,0.45)] active:scale-[0.98] cursor-pointer"
                >
                  <span>Book a Demo</span>
                  <span className="w-8 h-8 rounded-full bg-white text-[#091B46] flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                    <ArrowUpRight aria-hidden="true" className="w-4 h-4 stroke-[2.2] shrink-0" />
                  </span>
                </button>
              </div>
            )}
          </motion.div>

          {/* Hero Visual Showcase */}
          {spec.heroVariant === 'erp-snap' ? (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
              className="mt-6 sm:mt-8 grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 items-center max-w-[980px] mx-auto"
            >
              <div className="lg:col-span-4 min-w-0 bg-white rounded-2xl border border-[#DCE7FA] shadow-[0_18px_48px_-16px_rgba(9,27,70,0.14)] p-4 sm:p-6 space-y-3 sm:space-y-4">
                {ERP_PREVIEW_LIST.map((erp, i) => (
                  <motion.div
                    key={erp.name}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.15 + i * 0.08 }}
                    className="rounded-xl border border-[#EBF1FD] bg-[#F8FAFE] px-4 py-3 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div
                        className="text-[18px] font-extrabold tracking-tight leading-none"
                        style={{ color: erp.color }}
                      >
                        {erp.name}
                      </div>
                      <div className="text-[9px] font-semibold tracking-wider text-slate-400 mt-1 break-words">
                        {erp.sub}
                      </div>
                    </div>
                    <span className="text-[11px] font-semibold text-[#2865B0] shrink-0">Synced</span>
                  </motion.div>
                ))}
              </div>

              <div className="hidden lg:flex lg:col-span-1 items-center justify-center">
                <motion.div
                  animate={{ x: [0, 6, 0] }}
                  transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
                  className="w-10 h-10 rounded-full bg-[#DCE7FA] border border-[#AEC7F3] text-[#091B46] flex items-center justify-center"
                >
                  <ArrowRight aria-hidden="true" className="w-5 h-5 shrink-0" />
                </motion.div>
              </div>

              <div className="lg:col-span-7 min-w-0 bg-[#091B46] rounded-[20px] sm:rounded-[22px] p-3 sm:p-4 shadow-[0_24px_60px_-18px_rgba(9,27,70,0.35)]">
                <div className="bg-[#F8FAFC] rounded-2xl p-3.5 sm:p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-[13px] font-bold text-[#091B46]">Snap View</div>
                    <div className="text-[10.5px] font-medium text-[#2865B0]">Live ERP Sync</div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {SNAP_VIEW_TILES.map((tile) => (
                      <div
                        key={tile.k}
                        className="bg-white rounded-lg border border-slate-200/80 p-2 min-w-0"
                      >
                        <div className="text-[9px] text-slate-500 truncate">{tile.k}</div>
                        <div className="text-[13px] font-bold text-[#091B46] mt-0.5 tabular-nums">
                          {tile.v}
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {SNAP_VIEW_CHARTS.map((chart) => (
                      <div
                        key={chart.title}
                        className="min-w-0 bg-white rounded-xl border border-slate-200/80 p-3 flex items-center gap-3"
                      >
                        <svg viewBox="0 0 64 64" className="w-14 h-14 -rotate-90 shrink-0" aria-hidden="true">
                          <circle cx="32" cy="32" r="22" fill="none" stroke="#F59E0B" strokeWidth="12" strokeDasharray="60 138" />
                          <circle cx="32" cy="32" r="22" fill="none" stroke="#091B46" strokeWidth="12" strokeDasharray="48 138" strokeDashoffset="-60" />
                          <circle cx="32" cy="32" r="22" fill="none" stroke="#94A3B8" strokeWidth="12" strokeDasharray="30 138" strokeDashoffset="-108" />
                        </svg>
                        <div className="min-w-0">
                          <div className="text-[11px] font-semibold text-[#091B46]">{chart.title}</div>
                          <div className="text-[10px] text-slate-500 mt-1 tabular-nums">
                            Top 3 · {chart.pcts.join('% / ')}%
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
          ) : (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
              className="mt-6 sm:mt-7 max-w-[780px] mx-auto bg-white rounded-[22px] sm:rounded-[26px] border border-[#DCE7FA] shadow-[0_24px_60px_-20px_rgba(9,27,70,0.16)] p-4 sm:p-6"
            >
              <div className="flex items-center justify-center flex-wrap gap-1.5 mb-5">
                {DASHBOARD_TABS.map((tab) => {
                  const isCurrent = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      className={`relative min-h-[44px] px-3 sm:px-3.5 py-2 rounded-full text-[12px] font-medium transition-colors cursor-pointer ${
                        isCurrent ? 'text-white' : 'text-[#091B46]/80 hover:bg-[#F2F6FE]'
                      }`}
                    >
                      {isCurrent && (
                        <motion.span
                          layoutId={`product-tab-pill-${spec.id}`}
                          className="absolute inset-0 rounded-full bg-[#091B46]"
                        />
                      )}
                      <span className="relative z-10">{tab.label}</span>
                    </button>
                  );
                })}
              </div>

              <AnimatePresence mode="wait">
                <motion.div
                  key={`${spec.id}-${activeTab}`}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.2 }}
                  className="grid grid-cols-1 sm:grid-cols-3 gap-3.5"
                >
                  {tabKpis.map((kpi) => (
                    <div
                      key={kpi.label}
                      className="min-w-0 rounded-2xl bg-[#F2F6FE] border border-[#DCE7FA] p-4"
                    >
                      <div className="text-[11.5px] font-medium text-[#5C6B84]">{kpi.label}</div>
                      <div className="text-[21px] font-bold text-[#091B46] mt-1 tabular-nums">
                        {kpi.value}
                      </div>
                    </div>
                  ))}
                </motion.div>
              </AnimatePresence>
            </motion.div>
          )}
        </div>
      </section>

      {/* SECTION 2: Problem Statement */}
      <section className="py-12 sm:py-16 lg:py-20 bg-white">
        <div className="max-w-[1160px] mx-auto px-4 sm:px-6 lg:px-8">
            <motion.div
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.01 }}
            transition={{ duration: 0.45 }}
            className="text-center max-w-[740px] mx-auto"
          >
            <h2 className="font-display font-semibold text-[clamp(1.5rem,3.4vw,2.625rem)] leading-[1.15] text-[#091B46] text-balance">
              {spec.problemTitle}
            </h2>
          </motion.div>

          <div className="mt-8 sm:mt-12 grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
            {spec.problemCards.map((card, idx) => {
              const Icon = PROBLEM_ICONS[idx] ?? LayoutGrid;
              return (
                <motion.div
                  key={card.title}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.01 }}
                  transition={{ duration: 0.4, delay: idx * 0.08 }}
                  whileHover={{ y: -3 }}
                  className="min-w-0 rounded-2xl border border-[#DCE7FA] bg-white p-5 sm:p-7 text-center shadow-[0_10px_28px_-14px_rgba(9,27,70,0.08)]"
                >
                  <div
                    className={`w-12 h-12 rounded-xl mx-auto flex items-center justify-center ${
                      card.variant === 'navy'
                        ? 'bg-[#091B46] text-white'
                        : 'bg-[#F2F6FE] text-[#091B46]'
                    }`}
                  >
                    <Icon aria-hidden="true" className="w-5 h-5 shrink-0" />
                  </div>
                  <h3 className="font-display font-semibold text-[21px] text-[#091B46] mt-6">
                    {card.title}
                  </h3>
                  <p className="text-[14px] leading-[1.6] text-[#5C6B84] mt-2.5">{card.copy}</p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION 3: Product-Specific Bento Grid */}
      <ProductBentoShowcase
        spec={spec}
        activeSignalIdx={activeSignalIdx}
        onSelectSignal={setActiveSignalIdx}
        mobileTasks={mobileTasks}
        onToggleTask={toggleMobileTask}
        onInspect={() => onOpenDemo(spec.name)}
      />

      {/* SECTION 4: Dark Navy Winning Cards */}
      <section className="py-12 sm:py-16 lg:py-20 bg-[#091B46] text-white relative overflow-hidden">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.01 }}
            transition={{ duration: 0.45 }}
            className="text-center max-w-[780px] mx-auto"
          >
            <h2 className="font-display font-semibold text-[clamp(1.5rem,3.4vw,2.625rem)] leading-[1.15] text-white text-balance">
              {spec.winningTitle}
            </h2>
          </motion.div>

          <div className="mt-8 sm:mt-14 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3.5 xl:gap-4">
            {spec.winningCards.map((item, idx) => {
              const Icon = WINNING_ICONS[idx] ?? Tv;
              return (
                <motion.div
                  key={item.title}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.01 }}
                  transition={{ duration: 0.4, delay: idx * 0.06 }}
                  whileHover={{ y: -4 }}
                  className="min-w-0 last:sm:col-span-2 last:lg:col-span-1 rounded-2xl border border-[#2865B0]/35 bg-[#12346A]/65 hover:border-[#AEC7F3]/60 p-5 lg:p-5 xl:p-6 flex flex-col justify-between min-h-0 lg:min-h-[240px] transition-colors"
                >
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                      item.highlight ? 'bg-[#2865B0] text-white' : 'bg-[#DCE7FA] text-[#091B46]'
                    }`}
                  >
                    <Icon aria-hidden="true" className="w-4 h-4 shrink-0" />
                  </div>

                  <div className="mt-6 sm:mt-8 min-w-0">
                    <h3 className="font-display font-semibold text-[18px] lg:text-[16.5px] xl:text-[19px] leading-snug text-white break-words">
                      {item.title}
                    </h3>
                    <p className="text-[13.5px] leading-[1.6] text-[#DCE7FA]/85 mt-2">
                      {item.copy}
                    </p>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
};

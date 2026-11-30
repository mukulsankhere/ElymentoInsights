import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowUpRight,
  Zap,
  Target,
  Check,
  MapPin,
  Clock,
  SlidersHorizontal,
  Plus,
} from 'lucide-react';
import {
  DASHBOARD_TABS,
  DashboardTabId,
  INDIA_ZONES,
  ERP_CONNECTORS,
  MapZone,
} from '../data/elymentoData';

interface HeroSectionProps {
  activeTab: DashboardTabId;
  onChangeTab: (tab: DashboardTabId) => void;
  onOpenDemo: (preselectedProduct?: string) => void;
  isSignedIn?: boolean;
}

type TimeframeKey = '7d' | '30d' | 'qtd';
type ErpFilterKey = 'all' | 'tally' | 'sap';

const TIMEFRAME_SNAPSHOT: Record<
  TimeframeKey,
  {
    sales: string;
    growth: string;
    lyHeight: number;
    cyHeight: number;
    leakage: string;
    plan: { sales: number; visits: number; collections: number };
    dealerFactor: number;
  }
> = {
  '7d': {
    sales: '₹58.4 L',
    growth: '+14% vs last week',
    lyHeight: 62,
    cyHeight: 84,
    leakage: '₹1.8L',
    plan: { sales: 79, visits: 94, collections: 71 },
    dealerFactor: 0.7,
  },
  '30d': {
    sales: '₹2.4 Cr.',
    growth: '+18% vs last year',
    lyHeight: 74,
    cyHeight: 96,
    leakage: '₹6.2L',
    plan: { sales: 83, visits: 91, collections: 64 },
    dealerFactor: 1,
  },
  qtd: {
    sales: '₹6.8 Cr.',
    growth: '+22% vs last Qtr',
    lyHeight: 68,
    cyHeight: 98,
    leakage: '₹14.9L',
    plan: { sales: 88, visits: 89, collections: 76 },
    dealerFactor: 1.5,
  },
};

const ERP_MULTIPLIER: Record<ErpFilterKey, { revScale: string; offset: number }> = {
  all: { revScale: '', offset: 0 },
  tally: { revScale: ' (Tally)', offset: -3 },
  sap: { revScale: ' (SAP B1)', offset: 4 },
};

export const HeroSection: React.FC<HeroSectionProps> = ({
  activeTab,
  onChangeTab,
  onOpenDemo,
  isSignedIn = false,
}) => {
  const [selectedZone, setSelectedZone] = useState<MapZone | null>(null);
  const [hoveredLeakIndex, setHoveredLeakIndex] = useState<number | null>(null);
  const [timeframe, setTimeframe] = useState<TimeframeKey>('30d');
  const [erpFilter, setErpFilter] = useState<ErpFilterKey>('all');
  const [insightsFilter, setInsightsFilter] = useState<'all' | 'inventory' | 'dealers'>('all');
  const [heroStatDetail, setHeroStatDetail] = useState<'industries' | 'erps' | null>(null);

  const [approvedWorkflowIds, setApprovedWorkflowIds] = useState<string[]>([]);
  const [automationRules, setAutomationRules] = useState([
    {
      id: 'rule-1',
      name: 'Auto-remind 30d overdue invoices',
      channel: 'WhatsApp + Email',
      enabled: true,
    },
    {
      id: 'rule-2',
      name: 'Flag 45d inactive distributors',
      channel: 'ASM Alert',
      enabled: true,
    },
    {
      id: 'rule-3',
      name: 'Hold dispatch on credit limit breach',
      channel: 'ERP Sync',
      enabled: false,
    },
  ]);

  const [tasks, setTasks] = useState([
    {
      id: 't1',
      title: 'Follow up with Metro Traders (₹1.8L overdue)',
      owner: 'R. Sharma',
      done: false,
    },
    {
      id: 't2',
      title: 'Rebalance 120 units slow stock from Jaipur Depot',
      owner: 'M. Verma',
      done: true,
    },
    {
      id: 't3',
      title: 'Onboard 4 new retail outlets in Pune East',
      owner: 'S. Kulkarni',
      done: false,
    },
  ]);
  const [newTaskTitle, setNewTaskTitle] = useState('');

  const toggleRule = (id: string) => {
    setAutomationRules((prev) =>
      prev.map((r) => (r.id === id ? { ...r, enabled: !r.enabled } : r))
    );
  };

  const toggleTask = (id: string) => {
    setTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, done: !t.done } : t))
    );
  };

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;
    setTasks((prev) => [
      {
        id: `t-${Date.now()}`,
        title: newTaskTitle.trim(),
        owner: 'You',
        done: false,
      },
      ...prev,
    ]);
    setNewTaskTitle('');
  };

  const [hoveredPlanIdx, setHoveredPlanIdx] = useState<number | null>(null);
  const [actionedInsightIds, setActionedInsightIds] = useState<string[]>([]);

  const handleQueueInsightTask = (id: string, title: string) => {
    if (actionedInsightIds.includes(id)) return;
    setActionedInsightIds((prev) => [...prev, id]);
    setTasks((prev) => [
      {
        id: `t-insight-${Date.now()}`,
        title,
        owner: 'Auto-Queued',
        done: false,
      },
      ...prev,
    ]);
  };

  const snap = TIMEFRAME_SNAPSHOT[timeframe];
  const erpMod = ERP_MULTIPLIER[erpFilter];

  const baseInactive = selectedZone ? selectedZone.inactiveDealers : 14;
  const baseLost = selectedZone ? selectedZone.lostDealers : 5;
  const totalInactive = Math.max(1, Math.round(baseInactive * snap.dealerFactor));
  const totalLost = Math.max(1, Math.round(baseLost * (timeframe === '7d' ? 0.6 : 1)));

  const leakageNum = parseFloat(snap.leakage.replace(/[^0-9.]/g, '')) || 6.2;
  const leakageItems = [
    { label: 'Late Payments', pct: 45, color: '#6896D8' },
    { label: 'Non Moving Stock', pct: 32, color: '#12346A' },
    { label: 'Lost opportunity', pct: 23, color: '#091B46' },
  ];
  const activeLeakItem =
    hoveredLeakIndex !== null ? leakageItems[hoveredLeakIndex] : null;
  const centerLeakValue = activeLeakItem
    ? `₹${((leakageNum * activeLeakItem.pct) / 100).toFixed(1)}L`
    : snap.leakage;
  const centerLeakSub = activeLeakItem
    ? `${activeLeakItem.pct}% share`
    : 'leaking';

  const radius = 30;
  const circumference = 2 * Math.PI * radius;
  let cumulativePct = 0;

  return (
    <section
      id="home"
      className="scroll-mt-[76px] relative overflow-hidden bg-gradient-to-br from-[#EBF1FD] via-[#DCE7FA] to-[#CDDCF8] hero-grid-bg pt-6 pb-9 lg:pt-8 lg:pb-11"
    >
      {/* Architectural Circuit Traces */}
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 w-full h-full opacity-60"
        viewBox="0 0 1440 760"
        fill="none"
      >
        <path
          d="M0 390 H42 C58 390 68 380 68 364 V320"
          stroke="#CBD5E1"
          strokeWidth="1"
        />
        <motion.path
          d="M0 390 H42 C58 390 68 380 68 364 V320"
          stroke="#2865B0"
          strokeWidth="1.5"
          strokeDasharray="18 140"
          animate={{ strokeDashoffset: [158, 0] }}
          transition={{ duration: 4.5, repeat: Infinity, ease: 'linear' }}
        />
        <path
          d="M145 80 V200"
          stroke="#CBD5E1"
          strokeWidth="1"
          strokeDasharray="3 4"
        />
        <circle cx="145" cy="200" r="3" fill="#2865B0" fillOpacity="0.4" />
        <path
          d="M1440 165 H1300 C1280 165 1270 175 1270 195 V210"
          stroke="#CBD5E1"
          strokeWidth="1"
        />
        <motion.path
          d="M1440 165 H1300 C1280 165 1270 175 1270 195 V210"
          stroke="#2865B0"
          strokeWidth="1.5"
          strokeDasharray="24 180"
          animate={{ strokeDashoffset: [204, 0] }}
          transition={{ duration: 5.2, repeat: Infinity, ease: 'linear' }}
        />
      </svg>

      <div className="relative max-w-[1280px] mx-auto px-5 sm:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
          {/* LEFT COLUMN: Proposition & CTA */}
          <div className="lg:col-span-6 space-y-6">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            >
              <span className="inline-block text-[12.5px] font-semibold tracking-[0.16em] uppercase text-[#2865B0] mb-3">
                BUSINESS CONTROL
              </span>
              <h1 className="font-display font-semibold text-[40px] sm:text-[50px] xl:text-[58px] leading-[1.06] tracking-[-0.025em] text-[#091B46] text-balance">
                The Intelligence Layer for Your Distribution Business
              </h1>
            </motion.div>

            <motion.p
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
              className="text-[16px] leading-[1.65] text-[#24395E] max-w-[485px]"
            >
              Connect your ERP, field teams, workflows and distributor network,
              turning scattered business data into clear priorities and
              measurable execution.
            </motion.p>

            {!isSignedIn && (
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, delay: 0.14, ease: [0.16, 1, 0.3, 1] }}
                className="pt-1"
              >
                <button
                  type="button"
                  onClick={() => onOpenDemo()}
                  className="group inline-flex items-center gap-3.5 pl-6 pr-2.5 py-2.5 rounded-full bg-[#091B46] hover:bg-[#12346A] text-white text-[15px] font-semibold transition-all duration-200 shadow-[0_12px_28px_-8px_rgba(9,27,70,0.45)] active:scale-[0.98] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#091B46]"
                >
                  <span>Book a Demo</span>
                  <span className="w-8 h-8 rounded-full bg-white text-[#091B46] flex items-center justify-center transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                    <ArrowUpRight className="w-4 h-4 stroke-[2.2]" />
                  </span>
                </button>
              </motion.div>
            )}

            {/* Interactive Capability Stat Cards */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="pt-4 space-y-3"
            >
              <div className="flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() =>
                    setHeroStatDetail((prev) =>
                      prev === 'industries' ? null : 'industries'
                    )
                  }
                  className={`flex items-center gap-3 px-5 py-3.5 rounded-2xl backdrop-blur-xs border transition-all cursor-pointer ${
                    heroStatDetail === 'industries'
                      ? 'bg-[#091B46] text-white border-[#091B46] shadow-[0_10px_24px_-8px_rgba(9,27,70,0.35)]'
                      : 'bg-white/75 text-[#091B46] border-[#B9CEF4] hover:border-[#2865B0] shadow-[0_6px_20px_-10px_rgba(9,27,70,0.12)]'
                  }`}
                >
                  <Zap
                    className={`w-5 h-5 ${
                      heroStatDetail === 'industries'
                        ? 'text-white fill-white'
                        : 'text-[#091B46] fill-[#091B46]'
                    }`}
                  />
                  <span className="text-[15px] font-medium tabular-nums">
                    25+ Industries
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setHeroStatDetail((prev) =>
                      prev === 'erps' ? null : 'erps'
                    )
                  }
                  className={`flex items-center gap-3 px-5 py-3.5 rounded-2xl backdrop-blur-xs border transition-all cursor-pointer ${
                    heroStatDetail === 'erps'
                      ? 'bg-[#091B46] text-white border-[#091B46] shadow-[0_10px_24px_-8px_rgba(9,27,70,0.35)]'
                      : 'bg-white/75 text-[#091B46] border-[#B9CEF4] hover:border-[#2865B0] shadow-[0_6px_20px_-10px_rgba(9,27,70,0.12)]'
                  }`}
                >
                  <Target
                    className={`w-5 h-5 ${
                      heroStatDetail === 'erps'
                        ? 'text-white'
                        : 'text-[#091B46]'
                    }`}
                  />
                  <span className="text-[15px] font-medium tabular-nums">
                    21+ ERPs
                  </span>
                </button>
              </div>

              <AnimatePresence>
                {heroStatDetail && (
                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 4 }}
                    transition={{ duration: 0.16 }}
                    className="max-w-[475px] rounded-2xl bg-white/95 border border-[#B9CEF4] px-4 py-3 text-[12.5px] text-[#24395E] shadow-sm flex items-start justify-between gap-3"
                  >
                    <span>
                      {heroStatDetail === 'industries'
                        ? 'Pre-built templates for FMCG, Packaged Foods, Electricals, Hardware, Building Materials, Pharma, Lubricants, and 18+ distribution verticals.'
                        : 'Native connectors for Tally Prime, Busy, SAP B1 & S/4HANA, Zoho Books, Marg ERP, Microsoft Dynamics, Oracle NetSuite, and custom SQL.'}
                    </span>
                    <button
                      type="button"
                      onClick={() => setHeroStatDetail(null)}
                      className="text-[11px] font-semibold text-[#2865B0] hover:underline shrink-0 cursor-pointer"
                    >
                      Close
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          </div>

          {/* RIGHT COLUMN: Crisp Ice-Blue & Royal-Navy Interactive Console */}
          <div className="lg:col-span-6">
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
              className="relative bg-white rounded-[28px] border border-[#DCE7FA] shadow-[0_24px_64px_-20px_rgba(9,27,70,0.16)] p-4 sm:p-5 text-[#091B46]"
            >
              {/* Console Control Bar: Segmented View Tabs + Timeframe/ERP Filters */}
              <div className="space-y-2.5 mb-3.5">
                <div className="flex items-center justify-center flex-wrap gap-1 pt-0.5">
                  {DASHBOARD_TABS.map((tab) => {
                    const isActive = activeTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => onChangeTab(tab.id)}
                        className={`relative px-3.5 py-1.5 rounded-full text-[11.5px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          isActive
                            ? 'text-white font-semibold'
                            : 'text-[#091B46]/80 hover:text-[#091B46] hover:bg-[#F2F6FE]'
                        }`}
                      >
                        {isActive && (
                          <motion.span
                            layoutId="hero-tab-pill"
                            transition={{
                              type: 'spring',
                              stiffness: 420,
                              damping: 32,
                            }}
                            className="absolute inset-0 rounded-full bg-[#091B46] -z-0"
                          />
                        )}
                        <span className="relative z-10">{tab.label}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Live Data Slice Controls */}
                <div className="flex flex-wrap items-center justify-between gap-2 px-1 pt-2 border-t border-[#EBF1FD]">
                  <div className="flex items-center gap-1 bg-[#F2F6FE] p-0.5 rounded-lg border border-[#DCE7FA]">
                    {(['7d', '30d', 'qtd'] as TimeframeKey[]).map((tf) => (
                      <button
                        key={tf}
                        type="button"
                        onClick={() => setTimeframe(tf)}
                        className={`px-2.5 py-0.5 rounded-md text-[10.5px] font-semibold uppercase transition-colors cursor-pointer whitespace-nowrap ${
                          timeframe === tf
                            ? 'bg-[#091B46] text-white shadow-xs'
                            : 'text-[#4E5E7A] hover:text-[#091B46]'
                        }`}
                      >
                        {tf}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-1 bg-[#F2F6FE] p-0.5 rounded-lg border border-[#DCE7FA]">
                    {(
                      [
                        { id: 'all', label: 'All ERPs' },
                        { id: 'tally', label: 'Tally' },
                        { id: 'sap', label: 'SAP B1' },
                      ] as { id: ErpFilterKey; label: string }[]
                    ).map((erp) => (
                      <button
                        key={erp.id}
                        type="button"
                        onClick={() => setErpFilter(erp.id)}
                        className={`px-2.5 py-0.5 rounded-md text-[10.5px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                          erpFilter === erp.id
                            ? 'bg-white text-[#091B46] shadow-xs border border-[#C2D4F6]'
                            : 'text-[#4E5E7A] hover:text-[#091B46]'
                        }`}
                      >
                        {erp.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Dynamic Console Bento Grid */}
              <div className="min-h-[348px]">
                <AnimatePresence mode="wait">
                  {activeTab === 'overview' && (
                    <motion.div
                      key="overview"
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.2 }}
                      className="grid grid-cols-1 sm:grid-cols-12 gap-3"
                    >
                      {/* Card 1: Where can I Grow? (Real India Map incl. PoK & Aksai Chin) */}
                      <div className="sm:col-span-7 bg-[#F2F6FE] rounded-2xl border border-[#E5EEFD] p-3.5 flex flex-col justify-between">
                        <div className="flex items-start justify-between gap-2 mb-1">
                          <div>
                            <h2 className="font-sans text-[14px] font-semibold text-[#091B46] leading-snug">
                              Where can
                              <br />I Grow?
                            </h2>
                          </div>
                          {selectedZone && (
                            <button
                              type="button"
                              onClick={() => setSelectedZone(null)}
                              className="text-[10.5px] font-semibold text-[#2865B0] hover:underline cursor-pointer"
                            >
                              All India
                            </button>
                          )}
                        </div>

                        <div className="relative flex items-center justify-between gap-2">
                          {/* Interactive Real India Zones SVG (Includes PoK & Aksai Chin) */}
                          <div className="w-[166px] h-[178px] shrink-0">
                            <svg
                              viewBox="0 0 252 276"
                              className="w-full h-full drop-shadow-xs"
                              role="img"
                              aria-label="Regional dealer growth map of India"
                            >
                              {INDIA_ZONES.map((zone) => {
                                const isSelected =
                                  selectedZone?.id === zone.id;
                                return (
                                  <motion.path
                                    key={zone.id}
                                    d={zone.d}
                                    fill={zone.color}
                                    stroke={isSelected ? '#091B46' : '#FFFFFF'}
                                    strokeWidth={isSelected ? 2.2 : 1.35}
                                    strokeLinejoin="round"
                                    whileHover={{ scale: 1.03 }}
                                    onClick={() =>
                                      setSelectedZone(
                                        isSelected ? null : zone
                                      )
                                    }
                                    className="cursor-pointer transition-opacity"
                                    style={{
                                      transformOrigin: 'center',
                                      transformBox: 'fill-box',
                                      opacity:
                                        selectedZone && !isSelected ? 0.42 : 1,
                                    }}
                                  >
                                    <title>
                                      {`${zone.name}: ${zone.growthPotential} (${zone.inactiveDealers} inactive)`}
                                    </title>
                                  </motion.path>
                                );
                              })}

                              {/* Lakshadweep & Andaman and Nicobar island groups */}
                              <g aria-hidden="true" opacity={selectedZone ? 0.55 : 0.92}>
                                <circle cx="43" cy="233" r="1.4" fill="#E8832A" />
                                <circle cx="46" cy="240" r="1.3" fill="#E8832A" />
                                <circle cx="42" cy="247" r="1.2" fill="#E8832A" />
                                <ellipse cx="207" cy="218" rx="2.0" ry="4.4" fill="#D9381E" />
                                <ellipse cx="207.5" cy="229" rx="2.1" ry="4.8" fill="#D9381E" />
                                <circle cx="209" cy="241" r="1.8" fill="#D9381E" />
                                <ellipse cx="212" cy="253" rx="1.8" ry="3.8" fill="#D9381E" />
                                <circle cx="215" cy="264" r="1.6" fill="#D9381E" />
                              </g>
                            </svg>
                          </div>

                          {/* Right Stat Tiles (Clean Surface Contrast, Zero Pulsing Dots) */}
                          <div className="flex-1 space-y-2">
                            <div className="bg-white rounded-xl border border-[#DCE7FA] shadow-[0_4px_12px_-4px_rgba(9,27,70,0.08)] px-3 py-2 flex items-center justify-between gap-2">
                              <div>
                                <span className="block text-[14.5px] font-bold text-[#091B46] tabular-nums leading-none">
                                  {String(totalInactive).padStart(2, '0')}
                                </span>
                                <span className="block text-[10px] text-[#5C6B84] mt-0.5 leading-tight">
                                  Inactive dealers
                                </span>
                              </div>
                              <span className="text-[9.5px] font-semibold text-[#D97706] tabular-nums">
                                Watch
                              </span>
                            </div>

                            <div className="bg-white rounded-xl border border-[#DCE7FA] shadow-[0_4px_12px_-4px_rgba(9,27,70,0.08)] px-3 py-2 flex items-center justify-between gap-2">
                              <div>
                                <span className="block text-[14.5px] font-bold text-[#091B46] tabular-nums leading-none">
                                  {String(totalLost).padStart(2, '0')}
                                </span>
                                <span className="block text-[10px] text-[#5C6B84] mt-0.5 leading-tight">
                                  Lost dealers
                                </span>
                              </div>
                              <span className="text-[9.5px] font-semibold text-[#DC2626] tabular-nums">
                                Churn
                              </span>
                            </div>

                            {selectedZone && (
                              <div className="px-2.5 py-1.5 rounded-lg bg-white border border-[#B9CEF4] text-[10px] font-medium text-[#091B46] shadow-xs">
                                <div className="font-semibold">
                                  {selectedZone.name}: {selectedZone.growthPotential}
                                </div>
                                <div className="text-[#5C6B84] truncate">
                                  Top: {selectedZone.topCategory}
                                </div>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Legend */}
                        <div className="mt-1 flex items-center justify-between gap-2 text-[9.5px] text-[#5C6B84]">
                          <div className="flex items-center gap-1.5">
                            <span>High</span>
                            <span className="w-2.5 h-1 rounded-full bg-[#8CC63F]" />
                            <span className="w-2.5 h-1 rounded-full bg-[#D5D836]" />
                            <span className="w-2.5 h-1 rounded-full bg-[#E8832A]" />
                            <span className="w-2.5 h-1 rounded-full bg-[#D9381E]" />
                            <span>Low</span>
                          </div>
                          <span className="text-[9px] font-medium text-[#2865B0]">
                            Click zone to filter
                          </span>
                        </div>
                      </div>

                      {/* Card 2: Compare Sales with Last Year */}
                      <div className="sm:col-span-5 bg-[#F2F6FE] rounded-2xl border border-[#E5EEFD] p-3.5 flex flex-col justify-between">
                        <div>
                          <h2 className="font-sans text-[14px] font-semibold text-[#091B46] leading-snug">
                            Compare Sales
                            <br />
                            with Last Year
                          </h2>
                          {erpFilter !== 'all' && (
                            <div className="text-[10px] font-semibold text-[#2865B0] mt-0.5">
                              Filtered:{erpMod.revScale}
                            </div>
                          )}
                        </div>

                        <div className="flex items-end justify-between gap-2 mt-3">
                          <div className="pb-1">
                            <motion.div
                              key={`${timeframe}-${erpFilter}`}
                              initial={{ opacity: 0, y: 6 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                              className="text-[21px] font-bold text-[#091B46] tracking-tight tabular-nums"
                            >
                              {snap.sales}
                            </motion.div>
                            <div className="mt-1 inline-block rounded-full bg-[#E2F6E7] px-2 py-0.5 text-[10px] font-semibold text-[#15803D] tabular-nums">
                              {snap.growth}
                            </div>
                          </div>

                          {/* Animated LY vs CY Bars */}
                          <div className="flex items-end gap-2.5 h-[112px] pr-1">
                            <div className="flex flex-col items-center gap-1">
                              <motion.div
                                initial={{ height: 0 }}
                                animate={{ height: snap.lyHeight }}
                                transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
                                className="w-7 rounded-t-lg bg-[#6896D8]"
                              />
                              <span className="text-[9.5px] font-semibold text-[#5C6B84]">
                                LY
                              </span>
                            </div>
                            <div className="flex flex-col items-center gap-1">
                              <motion.div
                                initial={{ height: 0 }}
                                animate={{ height: snap.cyHeight }}
                                transition={{
                                  duration: 0.65,
                                  delay: 0.08,
                                  ease: [0.16, 1, 0.3, 1],
                                }}
                                className="w-7 rounded-t-lg bg-[#091B46]"
                              />
                              <span className="text-[9.5px] font-semibold text-[#091B46]">
                                CY
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Card 3: Where am I Losing Money? */}
                      <div className="sm:col-span-6 bg-[#F2F6FE] rounded-2xl border border-[#E5EEFD] p-3.5">
                        <h2 className="font-sans text-[13.5px] font-semibold text-[#091B46] mb-2.5">
                          Where am I Losing Money?
                        </h2>
                        <div className="flex items-center gap-3">
                          {/* Animated Donut Ring with Interactive Center Readout */}
                          <div className="relative w-[84px] h-[84px] shrink-0">
                            <svg
                              viewBox="0 0 80 80"
                              className="w-full h-full -rotate-90"
                            >
                              {leakageItems.map((item, idx) => {
                                const dashLength =
                                  (item.pct / 100) * circumference;
                                const dashOffset =
                                  -(cumulativePct / 100) * circumference;
                                cumulativePct += item.pct;
                                const isDimmed =
                                  hoveredLeakIndex !== null &&
                                  hoveredLeakIndex !== idx;
                                return (
                                  <motion.circle
                                    key={item.label}
                                    cx="40"
                                    cy="40"
                                    r={radius}
                                    fill="none"
                                    stroke={item.color}
                                    strokeWidth="12"
                                    strokeDashoffset={dashOffset}
                                    initial={{
                                      strokeDasharray: `0 ${circumference}`,
                                      opacity: 0.4,
                                    }}
                                    animate={{
                                      strokeDasharray: `${dashLength} ${circumference}`,
                                      opacity: isDimmed ? 0.3 : 1,
                                    }}
                                    transition={{
                                      strokeDasharray: {
                                        duration: 0.75,
                                        delay: idx * 0.1,
                                        ease: [0.16, 1, 0.3, 1],
                                      },
                                      opacity: { duration: 0.2 },
                                    }}
                                  />
                                );
                              })}
                            </svg>
                            <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
                              <span className="text-[12.5px] font-bold text-[#091B46] leading-none tabular-nums">
                                {centerLeakValue}
                              </span>
                              <span className="text-[8.5px] text-[#5C6B84] mt-0.5 tabular-nums">
                                {centerLeakSub}
                              </span>
                            </div>
                          </div>

                          {/* Interactive Breakdown list */}
                          <div className="flex-1 space-y-1">
                            {leakageItems.map((item, idx) => {
                              const isFocused = hoveredLeakIndex === idx;
                              return (
                                <button
                                  key={item.label}
                                  type="button"
                                  onMouseEnter={() => setHoveredLeakIndex(idx)}
                                  onMouseLeave={() => setHoveredLeakIndex(null)}
                                  onClick={() =>
                                    setHoveredLeakIndex((prev) =>
                                      prev === idx ? null : idx
                                    )
                                  }
                                  className={`w-full flex items-center justify-between gap-2 text-[11px] cursor-pointer rounded-md px-1.5 py-0.5 transition-colors ${
                                    isFocused
                                      ? 'bg-white shadow-xs'
                                      : 'hover:bg-white/70'
                                  }`}
                                >
                                  <div className="flex items-center gap-1.5 text-[#24395E] truncate">
                                    <span
                                      className="w-2 h-2 rounded-xs shrink-0"
                                      style={{ backgroundColor: item.color }}
                                    />
                                    <span className="truncate">{item.label}</span>
                                  </div>
                                  <span className="font-semibold text-[#091B46] tabular-nums">
                                    {item.pct}%
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </div>

                      {/* Card 4: Plan vs Achievement */}
                      <div className="sm:col-span-6 bg-[#F2F6FE] rounded-2xl border border-[#E5EEFD] p-3.5">
                        <div className="flex items-center justify-between mb-2">
                          <h2 className="font-sans text-[13.5px] font-semibold text-[#091B46]">
                            Plan vs Achievement
                          </h2>
                          <span className="text-[9.5px] font-medium text-[#2865B0] tabular-nums">
                            {hoveredPlanIdx === 0
                              ? '₹1.99 / 2.40 Cr'
                              : hoveredPlanIdx === 1
                                ? '142 / 156 visits'
                                : hoveredPlanIdx === 2
                                  ? '₹48 / 75 L'
                                  : 'Live pacing'}
                          </span>
                        </div>
                        <div className="space-y-2.5">
                          {[
                            {
                              label: 'Sales',
                              pct: Math.min(99, snap.plan.sales + erpMod.offset),
                              color: '#091B46',
                            },
                            {
                              label: 'Beat Visits',
                              pct: Math.min(99, snap.plan.visits),
                              color: '#12346A',
                            },
                            {
                              label: 'Collections',
                              pct: Math.min(99, snap.plan.collections + erpMod.offset),
                              color: '#2865B0',
                            },
                          ].map((row, idx) => (
                            <div
                              key={row.label}
                              onMouseEnter={() => setHoveredPlanIdx(idx)}
                              onMouseLeave={() => setHoveredPlanIdx(null)}
                              className="cursor-default"
                            >
                              <div className="flex items-center justify-between text-[11px] mb-1">
                                <span className="font-medium text-[#24395E]">
                                  {row.label}
                                </span>
                                <span className="font-semibold text-[#091B46] tabular-nums">
                                  {row.pct}%
                                </span>
                              </div>
                              <div className="h-2 w-full rounded-full bg-[#C6D8FA] overflow-hidden">
                                <motion.div
                                  initial={{ width: 0 }}
                                  animate={{ width: `${row.pct}%` }}
                                  transition={{
                                    duration: 0.65,
                                    delay: 0.08 + idx * 0.08,
                                    ease: [0.16, 1, 0.3, 1],
                                  }}
                                  className="h-full rounded-full"
                                  style={{ backgroundColor: row.color }}
                                />
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </motion.div>
                  )}

                  {activeTab === 'insights' && (
                    <motion.div
                      key="insights"
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.2 }}
                      className="space-y-3"
                    >
                      <div className="flex items-center justify-between px-1">
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-[#2865B0]">
                          Live Signal Stream
                        </span>
                        <div className="flex items-center gap-1 bg-[#F2F6FE] p-0.5 rounded-lg border border-[#DCE7FA]">
                          {(
                            [
                              { id: 'all', label: 'All' },
                              { id: 'inventory', label: 'Inventory' },
                              { id: 'dealers', label: 'Dealers' },
                            ] as const
                          ).map((f) => (
                            <button
                              key={f.id}
                              type="button"
                              onClick={() => setInsightsFilter(f.id)}
                              className={`px-2 py-0.5 rounded-md text-[10.5px] font-medium cursor-pointer transition-colors ${
                                insightsFilter === f.id
                                  ? 'bg-[#091B46] text-white'
                                  : 'text-[#4E5E7A] hover:text-[#091B46]'
                              }`}
                            >
                              {f.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {insightsFilter !== 'dealers' && (
                          <div
                            className={`bg-[#F2F6FE] rounded-2xl border border-[#E5EEFD] p-4 ${
                              insightsFilter === 'inventory' ? 'sm:col-span-2' : ''
                            }`}
                          >
                            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#2865B0]">
                              Margin & SKU Intelligence
                            </div>
                            <div className="text-[22px] font-bold text-[#091B46] mt-1 tabular-nums">
                              ₹14.6L
                            </div>
                            <p className="text-[12px] text-[#5C6B84] mt-0.5">
                              Recoverable gross margin across 11 slow-moving SKUs
                            </p>
                            <div className="mt-3.5 space-y-2">
                              {[
                                { sku: 'Prime Gasket Kit 400', days: '74d aging', val: '₹2.4L' },
                                { sku: 'Apex Control Valve B2', days: '68d aging', val: '₹1.9L' },
                                { sku: 'ProPack Sealant 1L', days: '61d aging', val: '₹1.4L' },
                              ].map((item) => (
                                <div
                                  key={item.sku}
                                  className="flex items-center justify-between text-[12px] py-1.5 border-b border-[#DCE7FA] last:border-0"
                                >
                                  <div>
                                    <div className="font-semibold text-[#091B46]">
                                      {item.sku}
                                    </div>
                                    <div className="text-[11px] text-[#5C6B84]">
                                      {item.days}
                                    </div>
                                  </div>
                                  <span className="font-semibold text-[#D9381E] tabular-nums">
                                    {item.val}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {insightsFilter !== 'inventory' && (
                          <div
                            className={`bg-[#F2F6FE] rounded-2xl border border-[#E5EEFD] p-4 flex flex-col justify-between ${
                              insightsFilter === 'dealers' ? 'sm:col-span-2' : ''
                            }`}
                          >
                            <div>
                              <div className="text-[11px] font-semibold uppercase tracking-wider text-[#12346A]">
                                Dealer Cohort Shift
                              </div>
                              <div className="text-[14px] font-semibold text-[#091B46] mt-1">
                                Top Reactivation Priorities
                              </div>
                              <div className="mt-3 space-y-2">
                                {[
                                  { id: 'd1', name: 'Shree Ganesh Agencies', city: 'Pune', gap: '42d silent', potential: '₹4.2L/mo' },
                                  { id: 'd2', name: 'Kaveri Hardware Mart', city: 'Bengaluru', gap: '38d silent', potential: '₹3.6L/mo' },
                                  { id: 'd3', name: 'National Distributors', city: 'Jaipur', gap: '35d silent', potential: '₹2.9L/mo' },
                                ].map((d) => {
                                  const isQueued = actionedInsightIds.includes(d.id);
                                  return (
                                    <div
                                      key={d.name}
                                      className="p-2.5 rounded-xl bg-white border border-[#DCE7FA] flex items-center justify-between gap-2"
                                    >
                                      <div className="min-w-0">
                                        <div className="text-[12px] font-semibold text-[#091B46] truncate">
                                          {d.name}
                                        </div>
                                        <div className="text-[10.5px] text-[#5C6B84]">
                                          {d.city} · {d.gap} ({d.potential})
                                        </div>
                                      </div>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          handleQueueInsightTask(
                                            d.id,
                                            `Reactivate ${d.name} (${d.city})`
                                          )
                                        }
                                        className={`px-2 py-1 rounded-md text-[10px] font-semibold shrink-0 transition-colors cursor-pointer ${
                                          isQueued
                                            ? 'bg-[#E2F6E7] text-[#15803D]'
                                            : 'bg-[#DCE7FA] text-[#091B46] hover:bg-[#091B46] hover:text-white'
                                        }`}
                                      >
                                        {isQueued ? 'Queued ✓' : '+ Task'}
                                      </button>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    </motion.div>
                  )}

                  {activeTab === 'onfield' && (
                    <motion.div
                      key="onfield"
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.2 }}
                      className="space-y-3"
                    >
                      <div className="grid grid-cols-3 gap-2.5">
                        {[
                          { label: 'Active Reps', val: '38 / 42' },
                          { label: 'Outlet Check-ins', val: '142' },
                          { label: 'Beat Adherence', val: '91%' },
                        ].map((stat) => (
                          <div
                            key={stat.label}
                            className="bg-[#F2F6FE] rounded-2xl border border-[#E5EEFD] p-3 text-center"
                          >
                            <div className="text-[18px] font-bold text-[#091B46] tabular-nums">
                              {stat.val}
                            </div>
                            <div className="text-[11px] text-[#5C6B84]">
                              {stat.label}
                            </div>
                          </div>
                        ))}
                      </div>

                      <div className="bg-[#F2F6FE] rounded-2xl border border-[#E5EEFD] p-3.5 space-y-2.5">
                        <div className="text-[12.5px] font-semibold text-[#091B46]">
                          Live Field Activity Stream
                        </div>
                        {[
                          {
                            rep: 'Vikram Joshi',
                            outlet: 'Mahalaxmi Superstore · South Beat',
                            order: '₹48,500 order booked',
                            time: '4m ago',
                          },
                          {
                            rep: 'Ananya Nair',
                            outlet: 'City Central Traders · Kochi Zone',
                            order: 'Payment collected ₹1.1L',
                            time: '12m ago',
                          },
                          {
                            rep: 'Deepak Patel',
                            outlet: 'Navrang Distributors · Ahmedabad',
                            order: 'Stock audit completed',
                            time: '19m ago',
                          },
                        ].map((visit) => (
                          <div
                            key={visit.rep}
                            className="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-white border border-[#DCE7FA]"
                          >
                            <div className="flex items-start gap-2.5">
                              <div className="w-7 h-7 rounded-full bg-[#DCE7FA] text-[#091B46] flex items-center justify-center shrink-0 mt-0.5">
                                <MapPin className="w-3.5 h-3.5" />
                              </div>
                              <div>
                                <div className="text-[12px] font-semibold text-[#091B46]">
                                  {visit.rep}
                                </div>
                                <div className="text-[11px] text-[#5C6B84]">
                                  {visit.outlet}
                                </div>
                              </div>
                            </div>
                            <div className="text-right">
                              <div className="text-[11px] font-semibold text-[#15803D]">
                                {visit.order}
                              </div>
                              <div className="text-[10px] text-[#5C6B84]">
                                {visit.time}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </motion.div>
                  )}

                  {activeTab === 'workflow' && (
                    <motion.div
                      key="workflow"
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.2 }}
                      className="bg-[#F2F6FE] rounded-2xl border border-[#E5EEFD] p-4 space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="text-[13.5px] font-semibold text-[#091B46]">
                            Approval Queue
                          </div>
                          <div className="text-[11.5px] text-[#5C6B84]">
                            Clear distributor bottlenecks with audit logging
                          </div>
                        </div>
                        <span className="text-[11px] font-semibold text-[#2865B0] tabular-nums">
                          {3 - approvedWorkflowIds.length} Pending
                        </span>
                      </div>

                      <div className="space-y-2.5">
                        {[
                          {
                            id: 'wf-1',
                            title: 'Credit Limit Extension · ₹2.5L',
                            detail: 'Balaji Enterprises · 98% historical on-time pay',
                          },
                          {
                            id: 'wf-2',
                            title: 'Festival Scheme Slab Override · 2.5%',
                            detail: 'North Zone Super Stockist · Volume > 400 cases',
                          },
                          {
                            id: 'wf-3',
                            title: 'Expired Stock Credit Note · ₹34,200',
                            detail: 'Verified by ASM with batch photo proof',
                          },
                        ].map((wf) => {
                          const isApproved = approvedWorkflowIds.includes(wf.id);
                          return (
                            <div
                              key={wf.id}
                              className="p-3 rounded-xl bg-white border border-[#DCE7FA] flex items-center justify-between gap-3"
                            >
                              <div>
                                <div className="text-[12.5px] font-semibold text-[#091B46]">
                                  {wf.title}
                                </div>
                                <div className="text-[11px] text-[#5C6B84] mt-0.5">
                                  {wf.detail}
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() =>
                                  setApprovedWorkflowIds((prev) =>
                                    isApproved
                                      ? prev.filter((x) => x !== wf.id)
                                      : [...prev, wf.id]
                                  )
                                }
                                className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold transition-colors shrink-0 cursor-pointer ${
                                  isApproved
                                    ? 'bg-[#E2F6E7] text-[#15803D]'
                                    : 'bg-[#091B46] text-white hover:bg-[#12346A]'
                                }`}
                              >
                                {isApproved ? 'Approved ✓' : 'Approve'}
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </motion.div>
                  )}

                  {activeTab === 'automation' && (
                    <motion.div
                      key="automation"
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.2 }}
                      className="bg-[#F2F6FE] rounded-2xl border border-[#E5EEFD] p-4 space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="text-[13.5px] font-semibold text-[#091B46]">
                            Active Business Rules
                          </div>
                          <div className="text-[11.5px] text-[#5C6B84]">
                            Toggle automated triggers across ERP & WhatsApp
                          </div>
                        </div>
                        <SlidersHorizontal className="w-4 h-4 text-[#2865B0]" />
                      </div>

                      <div className="space-y-2.5">
                        {automationRules.map((rule) => (
                          <div
                            key={rule.id}
                            className="p-3 rounded-xl bg-white border border-[#DCE7FA] flex items-center justify-between gap-3"
                          >
                            <div>
                              <div className="text-[12.5px] font-semibold text-[#091B46]">
                                {rule.name}
                              </div>
                              <div className="text-[11px] text-[#5C6B84] mt-0.5">
                                Trigger channel: {rule.channel}
                              </div>
                            </div>
                            <button
                              type="button"
                              role="switch"
                              aria-checked={rule.enabled}
                              onClick={() => toggleRule(rule.id)}
                              className={`w-11 h-6 rounded-full p-0.5 transition-colors cursor-pointer shrink-0 ${
                                rule.enabled ? 'bg-[#091B46]' : 'bg-[#C6D8FA]'
                              }`}
                            >
                              <span
                                className={`block w-5 h-5 rounded-full bg-white shadow-xs transition-transform ${
                                  rule.enabled ? 'translate-x-5' : 'translate-x-0'
                                }`}
                              />
                            </button>
                          </div>
                        ))}
                      </div>
                    </motion.div>
                  )}

                  {activeTab === 'task' && (
                    <motion.div
                      key="task"
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.2 }}
                      className="bg-[#F2F6FE] rounded-2xl border border-[#E5EEFD] p-4 space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="text-[13.5px] font-semibold text-[#091B46]">
                            Daily Execution Checklist
                          </div>
                          <div className="text-[11.5px] text-[#5C6B84]">
                            Assigned automatically from ERP exceptions
                          </div>
                        </div>
                        <span className="text-[11px] font-semibold text-[#2865B0] tabular-nums">
                          {tasks.filter((t) => t.done).length}/{tasks.length} Done
                        </span>
                      </div>

                      <form onSubmit={handleAddTask} className="flex gap-2">
                        <input
                          type="text"
                          value={newTaskTitle}
                          onChange={(e) => setNewTaskTitle(e.target.value)}
                          placeholder="Assign a new dealer follow-up..."
                          className="flex-1 px-3 py-1.5 rounded-lg bg-white border border-[#C2D4F6] text-[12px] text-[#091B46] placeholder:text-slate-400 focus:outline-none focus:border-[#2865B0]"
                        />
                        <button
                          type="submit"
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#091B46] hover:bg-[#12346A] text-white text-[11.5px] font-semibold transition-colors cursor-pointer shrink-0"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Add</span>
                        </button>
                      </form>

                      <div className="space-y-2 max-h-[210px] overflow-y-auto pr-0.5">
                        {tasks.map((task) => (
                          <button
                            key={task.id}
                            type="button"
                            onClick={() => toggleTask(task.id)}
                            className="w-full text-left p-2.5 rounded-xl bg-white border border-[#DCE7FA] flex items-center justify-between gap-3 hover:border-[#2865B0] transition-colors cursor-pointer"
                          >
                            <div className="flex items-center gap-3">
                              <span
                                className={`w-5 h-5 rounded-md flex items-center justify-center border transition-colors shrink-0 ${
                                  task.done
                                    ? 'bg-[#091B46] border-[#091B46] text-white'
                                    : 'border-[#B9CEF4] bg-white'
                                }`}
                              >
                                {task.done && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
                              </span>
                              <div>
                                <div
                                  className={`text-[12.5px] font-medium ${
                                    task.done
                                      ? 'line-through text-slate-400'
                                      : 'text-[#091B46]'
                                  }`}
                                >
                                  {task.title}
                                </div>
                                <div className="text-[10.5px] text-[#5C6B84] flex items-center gap-1 mt-0.5">
                                  <Clock className="w-3 h-3" />
                                  <span>Owner: {task.owner}</span>
                                </div>
                              </div>
                            </div>
                          </button>
                        ))}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Bottom Interactive ERP Connector Tree */}
              <div className="relative pt-3">
                <div className="relative h-10 w-full flex items-start justify-center">
                  <svg
                    viewBox="0 0 460 44"
                    fill="none"
                    className="w-full max-w-[440px] h-10 overflow-visible"
                    aria-hidden="true"
                  >
                    <path
                      d="M48 40 C48 16, 230 24, 230 8"
                      stroke="#B9CEF4"
                      strokeWidth="1.2"
                      strokeDasharray="2 2"
                    />
                    <path
                      d="M138 40 C138 18, 230 24, 230 8"
                      stroke="#B9CEF4"
                      strokeWidth="1.2"
                      strokeDasharray="2 2"
                    />
                    <path
                      d="M230 40 V8"
                      stroke="#B9CEF4"
                      strokeWidth="1.2"
                      strokeDasharray="2 2"
                    />
                    <path
                      d="M322 40 C322 18, 230 24, 230 8"
                      stroke="#B9CEF4"
                      strokeWidth="1.2"
                      strokeDasharray="2 2"
                    />
                    <path
                      d="M412 40 C412 16, 230 24, 230 8"
                      stroke="#B9CEF4"
                      strokeWidth="1.2"
                      strokeDasharray="2 2"
                    />

                    {[
                      { d: 'M48 40 C48 16, 230 24, 230 8', delay: 0 },
                      { d: 'M138 40 C138 18, 230 24, 230 8', delay: 0.45 },
                      { d: 'M230 40 V8', delay: 0.9 },
                      { d: 'M322 40 C322 18, 230 24, 230 8', delay: 1.35 },
                      { d: 'M412 40 C412 16, 230 24, 230 8', delay: 1.8 },
                    ].map((branch, idx) => (
                      <motion.path
                        key={idx}
                        d={branch.d}
                        stroke="#091B46"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeDasharray="16 200"
                        animate={{ strokeDashoffset: [216, 0] }}
                        transition={{
                          duration: 2.6,
                          delay: branch.delay,
                          repeat: Infinity,
                          ease: 'linear',
                        }}
                      />
                    ))}

                    <motion.circle
                      cx="230"
                      cy="4"
                      r="7"
                      fill="#091B46"
                      fillOpacity="0.22"
                      animate={{ scale: [0.85, 1.35, 0.85], opacity: [0.35, 0.08, 0.35] }}
                      transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
                    />
                    <circle cx="230" cy="4" r="4" fill="#091B46" />
                  </svg>
                </div>

                {/* 5 ERP Nodes (Tally / SAP / & 15 more interactive filter shortcuts) */}
                <div className="grid grid-cols-5 gap-2 max-w-[460px] mx-auto">
                  {ERP_CONNECTORS.map((erp) => {
                    const isMore = erp.id === 'more';
                    const isFilteredHere =
                      (erp.id === 'tally' && erpFilter === 'tally') ||
                      (erp.id === 'sap' && erpFilter === 'sap');
                    const canToggleErp =
                      erp.id === 'tally' || erp.id === 'sap' || erp.id === 'more';
                    return (
                      <button
                        key={erp.id}
                        type="button"
                        onClick={() => {
                          if (erp.id === 'tally') {
                            setErpFilter((prev) =>
                              prev === 'tally' ? 'all' : 'tally'
                            );
                          } else if (erp.id === 'sap') {
                            setErpFilter((prev) =>
                              prev === 'sap' ? 'all' : 'sap'
                            );
                          } else if (erp.id === 'more') {
                            setErpFilter('all');
                          }
                        }}
                        className={`px-2 py-2 rounded-full border text-center flex flex-col items-center justify-center transition-all ${
                          canToggleErp ? 'cursor-pointer' : 'cursor-default'
                        } ${
                          isMore
                            ? 'bg-[#091B46] text-white border-[#091B46] shadow-sm hover:bg-[#12346A]'
                            : isFilteredHere
                              ? 'bg-[#DCE7FA] text-[#091B46] border-[#2865B0] shadow-xs'
                              : 'bg-white text-[#091B46] border-[#DCE7FA] hover:border-[#2865B0]'
                        }`}
                      >
                        <div className="text-[11px] font-bold leading-tight truncate max-w-full">
                          {erp.name}
                        </div>
                        {!isMore && (
                          <div className="text-[8px] text-[#5C6B84] truncate max-w-full mt-0.5">
                            {erp.subtitle}
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
};

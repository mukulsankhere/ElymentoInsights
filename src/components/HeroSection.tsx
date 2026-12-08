import React, { useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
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
import {
  CONNECTOR_BRANCHES,
  ERP_MULTIPLIER,
  ErpFilterKey,
  TIMEFRAME_SNAPSHOT,
  TimeframeKey,
  computeLeakageMetrics,
  computePlanRows,
  computeZoneDealerStats,
} from '../lib/dashboardMetrics';
import { ErpDirectoryModal } from './ErpDirectoryModal';

interface HeroSectionProps {
  activeTab: DashboardTabId;
  onChangeTab: (tab: DashboardTabId) => void;
  onOpenDemo: (preselectedProduct?: string) => void;
  isSignedIn?: boolean;
}

const INITIAL_RULES = [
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
];

const INITIAL_TASKS = [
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
];

const SLOW_SKUS = [
  { sku: 'Prime Gasket Kit 400', days: '74d aging', val: '₹2.4L' },
  { sku: 'Apex Control Valve B2', days: '68d aging', val: '₹1.9L' },
  { sku: 'ProPack Sealant 1L', days: '61d aging', val: '₹1.4L' },
] as const;

const REACTIVATION_DEALERS = [
  { id: 'd1', name: 'Shree Ganesh Agencies', city: 'Pune', gap: '42d silent', potential: '₹4.2L/mo' },
  { id: 'd2', name: 'Kaveri Hardware Mart', city: 'Bengaluru', gap: '38d silent', potential: '₹3.6L/mo' },
  { id: 'd3', name: 'National Distributors', city: 'Jaipur', gap: '35d silent', potential: '₹2.9L/mo' },
] as const;

const FIELD_VISITS = [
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
] as const;

const WORKFLOW_ITEMS = [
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
] as const;

const CIRCUIT_TRACES = [
  { d: 'M0 390 H42 C58 390 68 380 68 364 V320', dashArray: '18 140', offset: 158, duration: 4.5 },
  { d: 'M1440 165 H1300 C1280 165 1270 175 1270 195 V210', dashArray: '24 180', offset: 204, duration: 5.2 },
] as const;

const ERP_FILTER_OPTIONS: { id: ErpFilterKey; label: string }[] = [
  { id: 'all', label: 'All ERPs' },
  { id: 'tally', label: 'Tally' },
  { id: 'sap', label: 'SAP B1' },
];

export const HeroSection: React.FC<HeroSectionProps> = ({
  activeTab,
  onChangeTab,
  onOpenDemo,
  isSignedIn = false,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const [selectedZone, setSelectedZone] = useState<MapZone | null>(null);
  const [hoveredLeakIndex, setHoveredLeakIndex] = useState<number | null>(null);
  const [timeframe, setTimeframe] = useState<TimeframeKey>('30d');
  const [erpFilter, setErpFilter] = useState<ErpFilterKey>('all');
  const [insightsFilter, setInsightsFilter] = useState<'all' | 'inventory' | 'dealers'>('all');
  const [heroStatDetail, setHeroStatDetail] = useState<'industries' | 'erps' | null>(null);
  const [approvedWorkflowIds, setApprovedWorkflowIds] = useState<string[]>([]);
  const [automationRules, setAutomationRules] = useState(INITIAL_RULES);
  const [tasks, setTasks] = useState(INITIAL_TASKS);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [hoveredPlanIdx, setHoveredPlanIdx] = useState<number | null>(null);
  const [actionedInsightIds, setActionedInsightIds] = useState<string[]>([]);
  const [showAllErps, setShowAllErps] = useState(false);

  const handleTabKeyDown = (e: React.KeyboardEvent, currentIndex: number) => {
    let nextIndex: number | null = null;
    if (e.key === 'ArrowRight') nextIndex = (currentIndex + 1) % DASHBOARD_TABS.length;
    else if (e.key === 'ArrowLeft') nextIndex = (currentIndex - 1 + DASHBOARD_TABS.length) % DASHBOARD_TABS.length;
    else if (e.key === 'Home') nextIndex = 0;
    else if (e.key === 'End') nextIndex = DASHBOARD_TABS.length - 1;

    if (nextIndex !== null) {
      e.preventDefault();
      const nextTab = DASHBOARD_TABS[nextIndex];
      onChangeTab(nextTab.id);
      const tablist = (e.currentTarget as HTMLElement).parentElement;
      const buttons = tablist?.querySelectorAll<HTMLButtonElement>('[role="tab"]');
      buttons?.[nextIndex]?.focus();
    }
  };

  const toggleRule = (id: string) => {
    setAutomationRules((prev) =>
      prev.map((r) => (r.id === id ? { ...r, enabled: !r.enabled } : r))
    );
  };

  const toggleTask = (id: string) => {
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, done: !t.done } : t)));
  };

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;
    setTasks((prev) => [
      { id: `t-${Date.now()}`, title: newTaskTitle.trim(), owner: 'You', done: false },
      ...prev,
    ]);
    setNewTaskTitle('');
  };

  const handleQueueInsightTask = (id: string, title: string) => {
    if (actionedInsightIds.includes(id)) return;
    setActionedInsightIds((prev) => [...prev, id]);
    setTasks((prev) => [
      { id: `t-insight-${Date.now()}`, title, owner: 'Auto-Queued', done: false },
      ...prev,
    ]);
  };

  const snap = TIMEFRAME_SNAPSHOT[timeframe];
  const erpMod = ERP_MULTIPLIER[erpFilter];
  const { inactiveDealers, lostDealers } = computeZoneDealerStats(selectedZone, timeframe);
  const { circumference, centerLeakValue, centerLeakSub, segments } = computeLeakageMetrics(
    snap.leakage,
    hoveredLeakIndex
  );
  const planRows = computePlanRows(snap, erpMod.offset);

  return (
    <section
      id="home"
      className="scroll-mt-[64px] relative overflow-hidden bg-gradient-to-br from-[#EBF1FD] via-[#DCE7FA] to-[#CDDCF8] hero-grid-bg pt-4 pb-6 lg:py-2 xl:py-3 lg:min-h-[calc(100dvh-64px)] dvh-hero-section lg:flex lg:items-center"
    >
      {/* Architectural Circuit Traces */}
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 w-full h-full opacity-60"
        viewBox="0 0 1440 760"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
      >
        {CIRCUIT_TRACES.map((trace) => (
          <React.Fragment key={trace.d}>
            <path d={trace.d} stroke="#CBD5E1" strokeWidth="1" />
            {!prefersReducedMotion && (
              <motion.path
                d={trace.d}
                stroke="#2865B0"
                strokeWidth="1.5"
                strokeDasharray={trace.dashArray}
                animate={{ strokeDashoffset: [trace.offset, 0] }}
                transition={{ duration: trace.duration, repeat: Infinity, ease: 'linear' }}
              />
            )}
          </React.Fragment>
        ))}
        <path d="M145 80 V200" stroke="#CBD5E1" strokeWidth="1" strokeDasharray="3 4" />
        <circle cx="145" cy="200" r="3" fill="#2865B0" fillOpacity="0.4" />
      </svg>

      <div className="relative w-full max-w-[1680px] mx-auto px-4 sm:px-6 lg:px-10 xl:px-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-7 xl:gap-12 items-center">
          {/* LEFT COLUMN */}
          <div className="lg:col-span-5 xl:col-span-6 min-w-0 space-y-3.5 sm:space-y-4 xl:space-y-5">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            >
              <h1 className="font-display font-semibold text-[clamp(1.75rem,3.4vw,3.6rem)] leading-[1.07] tracking-[-0.025em] text-[#091B46] text-balance">
                The Intelligence Layer for Your Distribution Business
              </h1>
            </motion.div>

            <motion.p
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
              className="text-[15.5px] sm:text-[16.5px] xl:text-[17px] leading-[1.5] text-[#24395E] max-w-[620px]"
            >
              Turn scattered ERP and field data into clear priorities and execution.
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
                  className="group min-h-[44px] inline-flex items-center gap-3.5 pl-6 pr-2.5 py-2.5 rounded-full bg-[#091B46] hover:bg-[#12346A] text-white text-[15px] font-semibold transition-all duration-200 shadow-[0_12px_28px_-8px_rgba(9,27,70,0.45)] active:scale-[0.98] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#091B46]"
                >
                  <span>Book a Demo</span>
                  <span className="w-8 h-8 rounded-full bg-white text-[#091B46] flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                    <ArrowUpRight aria-hidden="true" className="w-4 h-4 stroke-[2.2]" />
                  </span>
                </button>
              </motion.div>
            )}

            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="pt-2 sm:pt-3 space-y-2.5"
            >
              <div className="flex flex-wrap items-center gap-3 sm:gap-4">
                {(
                  [
                    { id: 'industries', label: '25+ Industries', icon: Zap, fillActive: true },
                    { id: 'erps', label: '21+ ERPs', icon: Target, fillActive: false },
                  ] as const
                ).map((item) => {
                  const isActive = heroStatDetail === item.id;
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() =>
                        setHeroStatDetail((prev) => (prev === item.id ? null : item.id))
                      }
                      className={`min-h-[44px] flex items-center gap-2.5 sm:gap-3 px-4 sm:px-5 py-3 sm:py-3.5 rounded-2xl backdrop-blur-xs border transition-all cursor-pointer ${
                        isActive
                          ? 'bg-[#091B46] text-white border-[#091B46] shadow-[0_10px_24px_-8px_rgba(9,27,70,0.35)]'
                          : 'bg-white/75 text-[#091B46] border-[#B9CEF4] hover:border-[#2865B0] shadow-[0_6px_20px_-10px_rgba(9,27,70,0.12)]'
                      }`}
                    >
                      <Icon
                        aria-hidden="true"
                        className={`w-5 h-5 shrink-0 ${
                          isActive
                            ? item.fillActive
                              ? 'text-white fill-white'
                              : 'text-white'
                            : item.fillActive
                              ? 'text-[#091B46] fill-[#091B46]'
                              : 'text-[#091B46]'
                        }`}
                      />
                      <span className="text-[15px] font-medium tabular-nums">{item.label}</span>
                    </button>
                  );
                })}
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
                      className="min-h-[44px] inline-flex items-center px-2 -my-1.5 text-[11px] font-semibold text-[#2865B0] hover:underline shrink-0 cursor-pointer"
                    >
                      Close
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          </div>

          {/* RIGHT COLUMN: Interactive Console */}
          <div className="lg:col-span-7 xl:col-span-6 min-w-0">
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
              className="relative w-full bg-white rounded-[24px] sm:rounded-[28px] border border-[#DCE7FA] shadow-[0_24px_64px_-20px_rgba(9,27,70,0.16)] p-2.5 sm:p-3.5 xl:p-4 text-[#091B46] lg:min-h-[clamp(480px,calc(100dvh-96px),660px)] dvh-hero-console lg:flex lg:flex-col lg:justify-between"
            >
              <div className="space-y-1.5 mb-2 shrink-0">
                <div
                  role="tablist"
                  aria-label="Elymento workspace modules"
                  className="flex items-center justify-center flex-wrap gap-0.5 sm:gap-1 pt-0.5"
                >
                  {DASHBOARD_TABS.map((tab, idx) => {
                    const isActive = activeTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        tabIndex={isActive ? 0 : -1}
                        onKeyDown={(e) => handleTabKeyDown(e, idx)}
                        onClick={() => onChangeTab(tab.id)}
                        className={`relative min-h-[34px] px-2.5 sm:px-3 py-1 rounded-full text-[11px] xl:text-[11.5px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2865B0] ${
                          isActive
                            ? 'text-white font-semibold'
                            : 'text-[#091B46]/80 hover:text-[#091B46] hover:bg-[#F2F6FE]'
                        }`}
                      >
                        {isActive && (
                          <motion.span
                            layoutId="hero-tab-pill"
                            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                            className="absolute inset-0 rounded-full bg-[#091B46] -z-0"
                          />
                        )}
                        <span className="relative z-10">{tab.label}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 px-1 pt-1 border-t border-[#EBF1FD]">
                  <div className="flex items-center gap-1 bg-[#F2F6FE] p-0.5 rounded-lg border border-[#DCE7FA]">
                    {(['7d', '30d', 'qtd'] as TimeframeKey[]).map((tf) => (
                      <button
                        key={tf}
                        type="button"
                        onClick={() => setTimeframe(tf)}
                        className={`min-h-[30px] px-2.5 py-0.5 rounded-md text-[10.5px] font-semibold uppercase transition-colors cursor-pointer whitespace-nowrap ${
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
                    {ERP_FILTER_OPTIONS.map((erp) => (
                      <button
                        key={erp.id}
                        type="button"
                        onClick={() => setErpFilter(erp.id)}
                        className={`min-h-[30px] px-2.5 py-0.5 rounded-md text-[10.5px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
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

              <div className="lg:flex-1 lg:min-h-0 flex flex-col">
                <AnimatePresence mode="wait">
                  {activeTab === 'overview' && (
                    <motion.div
                      key="overview"
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.2 }}
                      className="grid grid-cols-1 sm:grid-cols-12 gap-2 xl:gap-2.5 lg:h-full lg:grid-rows-[minmax(max-content,1.15fr)_minmax(max-content,1fr)]"
                    >
                      {/* India Map Card */}
                      <div className="sm:col-span-7 min-w-0 min-h-0 bg-[#F2F6FE] rounded-2xl border border-[#E5EEFD] p-2.5 sm:p-3 2xl:p-4 flex flex-col justify-between">
                        <div className="flex items-center justify-between gap-2 mb-1.5 shrink-0">
                          <h2 className="font-sans text-[13px] 2xl:text-[14.5px] font-semibold text-[#091B46] leading-tight">
                            Where can I Grow?
                          </h2>
                          {selectedZone && (
                            <button
                              type="button"
                              onClick={() => setSelectedZone(null)}
                              className="text-[10.5px] font-semibold text-[#2865B0] hover:underline cursor-pointer shrink-0"
                            >
                              All India
                            </button>
                          )}
                        </div>

                        <div className="relative flex-1 min-h-0 flex flex-col min-[420px]:flex-row items-center justify-between gap-2.5">
                          <div className="w-[120px] min-[420px]:w-[40%] max-w-[156px] xl:max-w-[172px] aspect-[252/276] flex items-center justify-center shrink-0">
                            <svg
                              viewBox="0 0 252 276"
                              preserveAspectRatio="xMidYMid meet"
                              className="w-full h-full max-w-full max-h-full drop-shadow-xs"
                              role="img"
                              aria-label="Regional dealer growth map of India"
                            >
                              {INDIA_ZONES.map((zone) => {
                                const isSelected = selectedZone?.id === zone.id;
                                return (
                                  <motion.path
                                    key={zone.id}
                                    d={zone.d}
                                    fill={zone.color}
                                    stroke={isSelected ? '#091B46' : '#FFFFFF'}
                                    strokeWidth={isSelected ? 2.2 : 1.35}
                                    strokeLinejoin="round"
                                    role="button"
                                    tabIndex={0}
                                    aria-pressed={isSelected}
                                    aria-label={`${zone.name}: ${zone.growthPotential}, ${zone.inactiveDealers} inactive dealers`}
                                    whileHover={{ scale: 1.03 }}
                                    onClick={() => setSelectedZone(isSelected ? null : zone)}
                                    onKeyDown={(e) => {
                                      if (e.key === 'Enter' || e.key === ' ') {
                                        e.preventDefault();
                                        setSelectedZone(isSelected ? null : zone);
                                      }
                                    }}
                                    className="cursor-pointer transition-opacity focus:outline-none focus-visible:stroke-[#091B46] focus-visible:stroke-[2.4]"
                                    style={{
                                      transformOrigin: 'center',
                                      transformBox: 'fill-box',
                                      opacity: selectedZone && !isSelected ? 0.42 : 1,
                                    }}
                                  >
                                    <title>
                                      {`${zone.name}: ${zone.growthPotential} (${zone.inactiveDealers} inactive)`}
                                    </title>
                                  </motion.path>
                                );
                              })}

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

                          <div className="w-full min-w-0 flex-1 space-y-1.5">
                            <div className="bg-white rounded-xl border border-[#DCE7FA] shadow-[0_4px_12px_-4px_rgba(9,27,70,0.08)] px-2.5 py-1.5 flex items-center justify-between gap-2">
                              <div>
                                <span className="block text-[13.5px] font-bold text-[#091B46] tabular-nums leading-none">
                                  {String(inactiveDealers).padStart(2, '0')}
                                </span>
                                <span className="block text-[9.5px] text-[#5C6B84] mt-0.5 leading-tight">
                                  Inactive dealers
                                </span>
                              </div>
                              <span className="text-[9.5px] font-semibold text-[#D97706] tabular-nums">
                                Watch
                              </span>
                            </div>

                            <div className="bg-white rounded-xl border border-[#DCE7FA] shadow-[0_4px_12px_-4px_rgba(9,27,70,0.08)] px-2.5 py-1.5 flex items-center justify-between gap-2">
                              <div>
                                <span className="block text-[13.5px] font-bold text-[#091B46] tabular-nums leading-none">
                                  {String(lostDealers).padStart(2, '0')}
                                </span>
                                <span className="block text-[9.5px] text-[#5C6B84] mt-0.5 leading-tight">
                                  Lost dealers
                                </span>
                              </div>
                              <span className="text-[9.5px] font-semibold text-[#DC2626] tabular-nums">
                                Churn
                              </span>
                            </div>

                            {selectedZone && (
                              <div className="px-2 py-1 rounded-lg bg-white border border-[#B9CEF4] text-[9.5px] font-medium text-[#091B46] shadow-xs">
                                <div className="font-semibold leading-tight">
                                  {selectedZone.name}: {selectedZone.growthPotential}
                                </div>
                                <div className="text-[#5C6B84] truncate">
                                  Top: {selectedZone.topCategory}
                                </div>
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="mt-1.5 shrink-0 flex items-center justify-between gap-2 text-[9px] text-[#5C6B84]">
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

                      {/* Sales Comparison Card */}
                      <div className="sm:col-span-5 min-w-0 min-h-0 bg-[#F2F6FE] rounded-2xl border border-[#E5EEFD] p-2.5 sm:p-3 2xl:p-4 flex flex-col justify-between">
                        <div>
                          <h2 className="font-sans text-[13px] 2xl:text-[14.5px] font-semibold text-[#091B46] leading-snug">
                            Compare Sales
                            <br />
                            with Last Year
                          </h2>
                          {erpFilter !== 'all' && (
                            <div className="text-[10px] font-semibold text-[#2865B0] mt-0.5 leading-snug">
                              Filtered:{erpMod.revScale}
                            </div>
                          )}
                        </div>

                        <div className="flex flex-wrap items-end justify-between gap-x-2 gap-y-2 mt-2">
                          <div className="pb-0.5 min-w-0">
                            <motion.div
                              key={`${timeframe}-${erpFilter}`}
                              initial={{ opacity: 0, y: 6 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                              className="text-[17px] xl:text-[20px] 2xl:text-[23px] font-bold text-[#091B46] tracking-tight tabular-nums leading-tight whitespace-nowrap"
                            >
                              {snap.sales}
                            </motion.div>
                            <div className="mt-1 inline-block rounded-full bg-[#E2F6E7] px-2 py-0.5 text-[9.5px] 2xl:text-[10.5px] font-semibold text-[#15803D] tabular-nums whitespace-nowrap">
                              {snap.growth}
                            </div>
                          </div>

                          <div className="flex items-end gap-2 xl:gap-2.5 h-[76px] lg:h-[clamp(72px,10.5dvh,116px)] pr-0.5 shrink-0">
                            <div className="h-full flex flex-col justify-end items-center gap-1">
                              <div className="w-full flex-1 min-h-0 flex items-end justify-center">
                                <motion.div
                                  initial={{ height: 0 }}
                                  animate={{ height: `${snap.lyHeight}%` }}
                                  transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
                                  className="w-5 xl:w-6 2xl:w-7 rounded-t-lg bg-[#6896D8]"
                                />
                              </div>
                              <span className="text-[9.5px] font-semibold text-[#5C6B84] leading-none shrink-0">LY</span>
                            </div>
                            <div className="h-full flex flex-col justify-end items-center gap-1">
                              <div className="w-full flex-1 min-h-0 flex items-end justify-center">
                                <motion.div
                                  initial={{ height: 0 }}
                                  animate={{ height: `${snap.cyHeight}%` }}
                                  transition={{ duration: 0.65, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
                                  className="w-5 xl:w-6 2xl:w-7 rounded-t-lg bg-[#091B46]"
                                />
                              </div>
                              <span className="text-[9.5px] font-semibold text-[#091B46] leading-none shrink-0">CY</span>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Leakage Donut Card */}
                      <div className="sm:col-span-6 min-w-0 min-h-0 bg-[#F2F6FE] rounded-2xl border border-[#E5EEFD] p-2.5 sm:p-3 2xl:p-4 flex flex-col justify-between">
                        <h2 className="font-sans text-[13px] 2xl:text-[14px] font-semibold text-[#091B46] mb-1.5">
                          Where am I Losing Money?
                        </h2>
                        <div className="flex-1 flex flex-col min-[380px]:flex-row items-center gap-2 xl:gap-2.5 2xl:gap-3.5">
                          <div className="relative w-[70px] h-[70px] lg:w-[66px] lg:h-[66px] xl:w-[82px] xl:h-[82px] 2xl:w-[96px] 2xl:h-[96px] shrink-0">
                            <svg viewBox="0 0 80 80" className="w-full h-full -rotate-90">
                              {segments.map((seg, idx) => (
                                <motion.circle
                                  key={seg.label}
                                  cx="40"
                                  cy="40"
                                  r={30}
                                  fill="none"
                                  stroke={seg.color}
                                  strokeWidth="10"
                                  strokeDashoffset={seg.dashOffset}
                                  initial={{ strokeDasharray: `0 ${circumference}`, opacity: 0.4 }}
                                  animate={{
                                    strokeDasharray: `${seg.dashLength} ${circumference}`,
                                    opacity: seg.isDimmed ? 0.3 : 1,
                                  }}
                                  transition={{
                                    strokeDasharray: { duration: 0.75, delay: idx * 0.1, ease: [0.16, 1, 0.3, 1] },
                                    opacity: { duration: 0.2 },
                                  }}
                                />
                              ))}
                            </svg>
                            <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-2">
                              <span className="text-[11px] xl:text-[12.5px] 2xl:text-[14px] font-bold text-[#091B46] leading-none tabular-nums">
                                {centerLeakValue}
                              </span>
                              <span className="text-[8px] xl:text-[8.5px] 2xl:text-[9.5px] text-[#5C6B84] mt-0.5 tabular-nums leading-none">
                                {centerLeakSub}
                              </span>
                            </div>
                          </div>

                          <div className="w-full min-w-0 flex-1 space-y-1">
                            {segments.map((item, idx) => {
                              const isFocused = hoveredLeakIndex === idx;
                              return (
                                <button
                                  key={item.label}
                                  type="button"
                                  onMouseEnter={() => setHoveredLeakIndex(idx)}
                                  onMouseLeave={() => setHoveredLeakIndex(null)}
                                  onClick={() =>
                                    setHoveredLeakIndex((prev) => (prev === idx ? null : idx))
                                  }
                                  className={`w-full flex items-center justify-between gap-2 text-[11px] cursor-pointer rounded-md px-1.5 py-0.5 transition-colors ${
                                    isFocused ? 'bg-white shadow-xs' : 'hover:bg-white/70'
                                  }`}
                                >
                                  <div className="flex items-center gap-1.5 text-[#24395E] truncate">
                                    <span
                                      className="w-2 h-2 rounded-xs shrink-0"
                                      style={{ backgroundColor: item.color }}
                                    />
                                    <span className="truncate">{item.label}</span>
                                  </div>
                                  <span className="font-semibold text-[#091B46] tabular-nums shrink-0">
                                    {item.pct}%
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </div>

                      {/* Plan vs Achievement Card */}
                      <div className="sm:col-span-6 min-w-0 min-h-0 bg-[#F2F6FE] rounded-2xl border border-[#E5EEFD] p-2.5 sm:p-3 2xl:p-4 flex flex-col justify-between">
                        <div className="flex flex-wrap items-center justify-between gap-1.5 mb-1.5">
                          <h2 className="font-sans text-[13px] 2xl:text-[14px] font-semibold text-[#091B46]">
                            Plan vs Achievement
                          </h2>
                          <span className="text-[9.5px] font-medium text-[#2865B0] tabular-nums shrink-0">
                            {hoveredPlanIdx !== null ? planRows[hoveredPlanIdx]?.detail : 'Live pacing'}
                          </span>
                        </div>
                        <div className="flex-1 flex flex-col justify-center space-y-2 2xl:space-y-3.5">
                          {planRows.map((row, idx) => (
                            <div
                              key={row.label}
                              onMouseEnter={() => setHoveredPlanIdx(idx)}
                              onMouseLeave={() => setHoveredPlanIdx(null)}
                              className="cursor-default"
                            >
                              <div className="flex items-center justify-between text-[11px] 2xl:text-[12px] mb-1">
                                <span className="font-medium text-[#24395E]">{row.label}</span>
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
                      className="lg:h-full flex flex-col gap-2.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 px-1 shrink-0">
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

                      <div className="lg:flex-1 lg:min-h-0 grid grid-cols-1 sm:grid-cols-2 gap-2.5 2xl:gap-3">
                        {insightsFilter !== 'dealers' && (
                          <div
                            className={`bg-[#F2F6FE] rounded-2xl border border-[#E5EEFD] p-3 2xl:p-4 flex flex-col justify-between ${
                              insightsFilter === 'inventory' ? 'sm:col-span-2' : ''
                            }`}
                          >
                            <div>
                              <div className="text-[10.5px] font-semibold uppercase tracking-wider text-[#2865B0]">
                                Margin &amp; SKU Intelligence
                              </div>
                              <div className="text-[20px] 2xl:text-[24px] font-bold text-[#091B46] mt-1 tabular-nums leading-tight">
                                ₹14.6L
                              </div>
                              <p className="text-[11.5px] 2xl:text-[12.5px] text-[#5C6B84] mt-0.5 leading-snug">
                                Recoverable margin across 11 slow-moving SKUs
                              </p>
                            </div>
                            <div className="mt-2 2xl:mt-4 space-y-1.5 2xl:space-y-3">
                              {SLOW_SKUS.map((item) => (
                                <div
                                  key={item.sku}
                                  className="flex items-center justify-between gap-2 text-[11.5px] 2xl:text-[12.5px] py-1.5 border-b border-[#DCE7FA] last:border-0"
                                >
                                  <div className="min-w-0">
                                    <div className="font-semibold text-[#091B46] truncate">{item.sku}</div>
                                    <div className="text-[10.5px] text-[#5C6B84]">{item.days}</div>
                                  </div>
                                  <span className="font-semibold text-[#D9381E] tabular-nums shrink-0">
                                    {item.val}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {insightsFilter !== 'inventory' && (
                          <div
                            className={`bg-[#F2F6FE] rounded-2xl border border-[#E5EEFD] p-3 2xl:p-4 flex flex-col justify-between ${
                              insightsFilter === 'dealers' ? 'sm:col-span-2' : ''
                            }`}
                          >
                            <div>
                              <div className="text-[10.5px] font-semibold uppercase tracking-wider text-[#12346A]">
                                Dealer Cohort Shift
                              </div>
                              <div className="text-[13.5px] 2xl:text-[15px] font-semibold text-[#091B46] mt-0.5">
                                Top Reactivation Priorities
                              </div>
                            </div>
                            <div className="mt-2 2xl:mt-4 space-y-2 2xl:space-y-3">
                              {REACTIVATION_DEALERS.map((d) => {
                                const isQueued = actionedInsightIds.includes(d.id);
                                return (
                                  <div
                                    key={d.name}
                                    className="p-2 2xl:p-3 rounded-xl bg-white border border-[#DCE7FA] flex items-center justify-between gap-2"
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
                                        handleQueueInsightTask(d.id, `Reactivate ${d.name} (${d.city})`)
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
                      className="lg:h-full flex flex-col gap-2.5 2xl:gap-3"
                    >
                      <div className="grid grid-cols-1 min-[380px]:grid-cols-3 gap-2 2xl:gap-3 shrink-0">
                        {[
                          { label: 'Active Reps', val: '38 / 42' },
                          { label: 'Outlet Check-ins', val: '142' },
                          { label: 'Beat Adherence', val: '91%' },
                        ].map((stat) => (
                          <div
                            key={stat.label}
                            className="bg-[#F2F6FE] rounded-2xl border border-[#E5EEFD] p-2.5 2xl:p-3.5 text-center min-w-0"
                          >
                            <div className="text-[16px] 2xl:text-[20px] font-bold text-[#091B46] tabular-nums">
                              {stat.val}
                            </div>
                            <div className="text-[10.5px] 2xl:text-[11.5px] text-[#5C6B84] truncate">{stat.label}</div>
                          </div>
                        ))}
                      </div>

                      <div className="lg:flex-1 lg:min-h-0 bg-[#F2F6FE] rounded-2xl border border-[#E5EEFD] p-3 2xl:p-4 flex flex-col justify-between">
                        <div className="text-[13px] 2xl:text-[14px] font-semibold text-[#091B46] shrink-0">
                          Live Field Activity Stream
                        </div>
                        <div className="flex-1 flex flex-col justify-evenly gap-2 mt-2">
                          {FIELD_VISITS.map((visit) => (
                            <div
                              key={visit.rep}
                              className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 p-2.5 2xl:p-3.5 rounded-xl bg-white border border-[#DCE7FA]"
                            >
                              <div className="flex items-start gap-2.5 min-w-0 flex-1">
                                <div className="w-7 h-7 rounded-full bg-[#DCE7FA] text-[#091B46] flex items-center justify-center shrink-0 mt-0.5">
                                  <MapPin aria-hidden="true" className="w-3.5 h-3.5 shrink-0" />
                                </div>
                                <div className="min-w-0 flex-1">
                                  <div className="text-[12px] 2xl:text-[13px] font-semibold text-[#091B46] truncate">
                                    {visit.rep}
                                  </div>
                                  <div className="text-[11px] text-[#5C6B84] truncate">{visit.outlet}</div>
                                </div>
                              </div>
                              <div className="text-left sm:text-right shrink-0">
                                <div className="text-[11px] 2xl:text-[12px] font-semibold text-[#15803D]">
                                  {visit.order}
                                </div>
                                <div className="text-[10px] text-[#5C6B84]">{visit.time}</div>
                              </div>
                            </div>
                          ))}
                        </div>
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
                      className="lg:h-full bg-[#F2F6FE] rounded-2xl border border-[#E5EEFD] p-3.5 2xl:p-5 flex flex-col justify-between"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 shrink-0">
                        <div className="min-w-0">
                          <div className="text-[13.5px] 2xl:text-[15px] font-semibold text-[#091B46]">
                            Approval Queue
                          </div>
                          <div className="text-[11.5px] 2xl:text-[12.5px] text-[#5C6B84]">
                            Clear distributor bottlenecks with audit logging
                          </div>
                        </div>
                        <span className="text-[11px] 2xl:text-[12px] font-semibold text-[#2865B0] tabular-nums shrink-0">
                          {WORKFLOW_ITEMS.length - approvedWorkflowIds.length} Pending
                        </span>
                      </div>

                      <div className="flex-1 flex flex-col justify-evenly gap-2.5 mt-3">
                        {WORKFLOW_ITEMS.map((wf) => {
                          const isApproved = approvedWorkflowIds.includes(wf.id);
                          return (
                            <div
                              key={wf.id}
                              className="p-3 2xl:p-4 rounded-xl bg-white border border-[#DCE7FA] flex flex-wrap min-[380px]:flex-nowrap items-center justify-between gap-2.5 sm:gap-3"
                            >
                              <div className="min-w-0 flex-1">
                                <div className="text-[12.5px] 2xl:text-[13.5px] font-semibold text-[#091B46] break-words">
                                  {wf.title}
                                </div>
                                <div className="text-[11px] 2xl:text-[12px] text-[#5C6B84] mt-0.5 break-words">{wf.detail}</div>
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
                      className="lg:h-full bg-[#F2F6FE] rounded-2xl border border-[#E5EEFD] p-3.5 2xl:p-5 flex flex-col justify-between"
                    >
                      <div className="flex items-center justify-between shrink-0">
                        <div>
                          <div className="text-[13.5px] 2xl:text-[15px] font-semibold text-[#091B46]">
                            Active Business Rules
                          </div>
                          <div className="text-[11.5px] 2xl:text-[12.5px] text-[#5C6B84]">
                            Toggle automated triggers across ERP &amp; WhatsApp
                          </div>
                        </div>
                        <SlidersHorizontal aria-hidden="true" className="w-4 h-4 text-[#2865B0] shrink-0" />
                      </div>

                      <div className="flex-1 flex flex-col justify-evenly gap-2.5 mt-3">
                        {automationRules.map((rule) => (
                          <div
                            key={rule.id}
                            className="p-3 2xl:p-4 rounded-xl bg-white border border-[#DCE7FA] flex flex-wrap min-[380px]:flex-nowrap items-center justify-between gap-2.5 sm:gap-3"
                          >
                            <div className="min-w-0 flex-1">
                              <div className="text-[12.5px] 2xl:text-[13.5px] font-semibold text-[#091B46] break-words">
                                {rule.name}
                              </div>
                              <div className="text-[11px] 2xl:text-[12px] text-[#5C6B84] mt-0.5 break-words">
                                Trigger channel: {rule.channel}
                              </div>
                            </div>
                            <button
                              type="button"
                              role="switch"
                              aria-checked={rule.enabled}
                              aria-label={rule.name}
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
                      className="lg:h-full bg-[#F2F6FE] rounded-2xl border border-[#E5EEFD] p-3.5 2xl:p-5 flex flex-col gap-2.5 2xl:gap-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 shrink-0">
                        <div className="min-w-0">
                          <div className="text-[13.5px] 2xl:text-[15px] font-semibold text-[#091B46]">
                            Daily Execution Checklist
                          </div>
                          <div className="text-[11.5px] 2xl:text-[12.5px] text-[#5C6B84]">
                            Assigned automatically from ERP exceptions
                          </div>
                        </div>
                        <span className="text-[11px] 2xl:text-[12px] font-semibold text-[#2865B0] tabular-nums shrink-0">
                          {tasks.filter((t) => t.done).length}/{tasks.length} Done
                        </span>
                      </div>

                      <form onSubmit={handleAddTask} className="flex flex-col min-[360px]:flex-row gap-2 shrink-0">
                        <input
                          type="text"
                          aria-label="New dealer follow-up task"
                          enterKeyHint="done"
                          value={newTaskTitle}
                          onChange={(e) => setNewTaskTitle(e.target.value)}
                          placeholder="Assign a new dealer follow-up..."
                          className="flex-1 min-w-0 min-h-[44px] lg:min-h-[36px] px-3 py-2 lg:py-1.5 rounded-lg bg-white border border-[#C2D4F6] text-base sm:text-[12px] text-[#091B46] placeholder:text-slate-400 focus:outline-none focus:border-[#2865B0]"
                        />
                        <button
                          type="submit"
                          className="min-h-[44px] lg:min-h-[36px] inline-flex items-center justify-center gap-1 px-3 py-2 lg:py-1.5 rounded-lg bg-[#091B46] hover:bg-[#12346A] text-white text-[11.5px] font-semibold transition-colors cursor-pointer shrink-0"
                        >
                          <Plus aria-hidden="true" className="w-3.5 h-3.5 shrink-0" />
                          <span>Add</span>
                        </button>
                      </form>

                      <div className="lg:flex-1 lg:min-h-0 max-h-[210px] lg:max-h-[240px] overflow-y-auto overscroll-contain space-y-2 2xl:space-y-2.5 pr-0.5">
                        {tasks.map((task) => (
                          <button
                            key={task.id}
                            type="button"
                            role="checkbox"
                            aria-checked={task.done}
                            onClick={() => toggleTask(task.id)}
                            className="w-full text-left p-2.5 2xl:p-3.5 rounded-xl bg-white border border-[#DCE7FA] flex items-center justify-between gap-3 hover:border-[#2865B0] transition-colors cursor-pointer"
                          >
                            <div className="flex items-center gap-3 min-w-0 flex-1">
                              <span
                                className={`w-5 h-5 rounded-md flex items-center justify-center border transition-colors shrink-0 ${
                                  task.done
                                    ? 'bg-[#091B46] border-[#091B46] text-white'
                                    : 'border-[#B9CEF4] bg-white'
                                }`}
                              >
                                {task.done && <Check aria-hidden="true" className="w-3.5 h-3.5 stroke-[2.5]" />}
                              </span>
                              <div className="min-w-0 flex-1">
                                <div
                                  className={`text-[12.5px] 2xl:text-[13.5px] font-medium break-words ${
                                    task.done ? 'line-through text-slate-400' : 'text-[#091B46]'
                                  }`}
                                >
                                  {task.title}
                                </div>
                                <div className="text-[10.5px] text-[#5C6B84] flex items-center gap-1 mt-0.5">
                                  <Clock aria-hidden="true" className="w-3 h-3 shrink-0" />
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
              <div className="relative pt-1 shrink-0">
                <div className="relative hidden sm:flex h-7 w-full max-w-[540px] mx-auto items-center justify-center mb-1">
                  <svg
                    viewBox="0 0 540 32"
                    preserveAspectRatio="none"
                    fill="none"
                    className="w-full h-7 overflow-hidden"
                    aria-hidden="true"
                  >
                    {CONNECTOR_BRANCHES.map((branch, idx) => (
                      <React.Fragment key={idx}>
                        <path
                          d={branch.d}
                          stroke="#B9CEF4"
                          strokeWidth="1.2"
                          strokeDasharray="2 2"
                        />
                        {!prefersReducedMotion && (
                          <motion.path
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
                        )}
                      </React.Fragment>
                    ))}
                    {!prefersReducedMotion && (
                      <motion.circle
                        cx="270"
                        cy="6"
                        r="7"
                        fill="#091B46"
                        fillOpacity="0.22"
                        animate={{ scale: [0.85, 1.35, 0.85], opacity: [0.35, 0.08, 0.35] }}
                        transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
                      />
                    )}
                    <circle cx="270" cy="6" r="4" fill="#091B46" />
                  </svg>
                </div>

                <div className="grid grid-cols-2 min-[400px]:grid-cols-3 sm:grid-cols-5 gap-2 max-w-[540px] mx-auto">
                  {ERP_CONNECTORS.map((erp) => {
                    const isMore = erp.id === 'more';
                    const isFilteredHere =
                      (erp.id === 'tally' && erpFilter === 'tally') ||
                      (erp.id === 'sap' && erpFilter === 'sap');
                    const canToggleErp = erp.id === 'tally' || erp.id === 'sap' || isMore;
                    return (
                      <button
                        key={erp.id}
                        type="button"
                        onClick={() => {
                          if (erp.id === 'tally' || erp.id === 'sap') {
                            const key = erp.id as ErpFilterKey;
                            setErpFilter((prev) => (prev === key ? 'all' : key));
                          } else if (isMore) {
                            setShowAllErps(true);
                          }
                        }}
                        aria-haspopup={isMore ? 'dialog' : undefined}
                        aria-expanded={isMore ? showAllErps : undefined}
                        aria-label={isMore ? 'View all 21+ supported ERPs (& 15 more)' : undefined}
                        className={`min-w-0 px-2.5 py-2 min-h-[44px] rounded-full border text-center flex flex-col items-center justify-center transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2865B0] ${
                          canToggleErp ? 'cursor-pointer' : 'cursor-default'
                        } ${isMore ? 'col-span-2 sm:col-span-1' : ''} ${
                          isMore
                            ? 'bg-[#091B46] text-white border-[#091B46] shadow-sm hover:bg-[#12346A]'
                            : isFilteredHere
                              ? 'bg-[#DCE7FA] text-[#091B46] border-[#2865B0] shadow-xs'
                              : 'bg-white text-[#091B46] border-[#DCE7FA] hover:border-[#2865B0]'
                        }`}
                      >
                        <div className={`text-[11px] font-bold leading-tight max-w-full ${isMore ? 'whitespace-nowrap' : 'truncate'}`}>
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

      <ErpDirectoryModal
        isOpen={showAllErps}
        activeErpFilter={erpFilter}
        isSignedIn={isSignedIn}
        onClose={() => setShowAllErps(false)}
        onSelectPreviewFilter={(filter) => setErpFilter(filter)}
        onRequestConnector={() => onOpenDemo('Custom ERP Connector')}
      />
    </section>
  );
};

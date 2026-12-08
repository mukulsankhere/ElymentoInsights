import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  MapPin,
  ShieldCheck,
  Store,
  TrendingUp,
} from 'lucide-react';
import { ProductPageSpec } from '../data/productPagesData';

export interface MobileTaskItem {
  id: string;
  label: string;
  done: boolean;
}

interface ProductBentoShowcaseProps {
  spec: ProductPageSpec;
  activeSignalIdx: number;
  onSelectSignal: (idx: number) => void;
  mobileTasks: MobileTaskItem[];
  onToggleTask: (id: string) => void;
  onInspect: () => void;
}

const INSIGHTS_QUARTER_BARS = {
  MTD: [
    { label: 'W1', target: 58, actual: 66 },
    { label: 'W2', target: 64, actual: 74 },
    { label: 'W3', target: 70, actual: 82 },
    { label: 'W4', target: 76, actual: 91 },
  ],
  QTD: [
    { label: 'Apr', target: 68, actual: 72 },
    { label: 'May', target: 74, actual: 84 },
    { label: 'Jun', target: 78, actual: 89 },
    { label: 'Jul', target: 82, actual: 95 },
  ],
} as const;

const ONFIELD_BEATS = [
  { route: 'South Metro Beat', completed: 18, total: 20, pct: 90 },
  { route: 'West Highway Route', completed: 14, total: 16, pct: 88 },
  { route: 'Central Market Loop', completed: 11, total: 14, pct: 79 },
] as const;

const WORKFLOW_PIPELINE = [
  { stage: 'Trigger', metric: 'ERP Exception', value: '42 Detected' },
  { stage: 'Rule Check', metric: 'Credit & SLA', value: '14m Avg' },
  { stage: 'Sign-off', metric: 'Auto Cleared', value: '96.4% SLA' },
] as const;

const DMS_CHANNEL_TIERS = [
  { tier: 'Tier 1 Stockists', primary: 92, secondary: 86 },
  { tier: 'Tier 2 Sub-Dealers', primary: 84, secondary: 78 },
] as const;

const DMS_DEPOT_HEALTH = [
  { depot: 'Jaipur Depot', fillRate: 92 },
  { depot: 'Surat Hub', fillRate: 84 },
  { depot: 'Nagpur Stockist', fillRate: 61 },
] as const;

export const ProductBentoShowcase: React.FC<ProductBentoShowcaseProps> = ({
  spec,
  activeSignalIdx,
  onSelectSignal,
  mobileTasks,
  onToggleTask,
  onInspect,
}) => {
  const [insightsPeriod, setInsightsPeriod] = useState<'MTD' | 'QTD'>('QTD');
  const completedCount = mobileTasks.filter((t) => t.done).length;

  const renderTopLeftCard = () => {
    switch (spec.id) {
      case 'insights': {
        const bars = INSIGHTS_QUARTER_BARS[insightsPeriod];
        return (
          <div className="@container rounded-[24px] bg-[#EBF1FD] border border-[#DCE7FA] p-5 sm:p-8 flex-1 flex flex-col justify-between min-w-0">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <h3 className="font-display font-semibold text-[21px] sm:text-[24px] leading-tight text-[#091B46]">
                  {spec.bento.visibilityTitle}
                </h3>
                <p className="text-[14px] sm:text-[14.5px] text-[#4E5E7A] mt-1.5">{spec.bento.visibilityCopy}</p>
              </div>
              <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-white border border-[#DCE7FA] shrink-0">
                {(['MTD', 'QTD'] as const).map((period) => (
                  <button
                    key={period}
                    type="button"
                    aria-pressed={insightsPeriod === period}
                    onClick={() => setInsightsPeriod(period)}
                    className={`min-h-[44px] sm:min-h-[36px] px-3 py-2 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                      insightsPeriod === period
                        ? 'bg-[#091B46] text-white'
                        : 'text-[#4E5E7A] hover:text-[#091B46]'
                    }`}
                  >
                    {period}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-6 bg-white rounded-2xl border border-[#DCE7FA] p-4 space-y-4">
              <div className="grid grid-cols-1 min-[390px]:grid-cols-3 gap-2.5 sm:gap-3 pb-3 border-b border-[#EBF1FD]">
                {spec.bento.kpis.map((kpi) => (
                  <div key={kpi.label} className="min-w-0">
                    <div className="text-[10px] text-[#5C6B84] truncate">{kpi.label}</div>
                    <div className="text-[13px] font-bold text-[#091B46] mt-0.5 tabular-nums">
                      {kpi.value}
                    </div>
                  </div>
                ))}
              </div>

              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-[10.5px] text-[#5C6B84] mb-2">
                  <span>ERP Billing vs Target ({insightsPeriod})</span>
                  <span className="font-semibold text-[#15803D] inline-flex items-center gap-1">
                    <TrendingUp aria-hidden="true" className="w-3 h-3 shrink-0" />
                    +18.4%
                  </span>
                </div>
                <div className="grid grid-cols-4 gap-3 items-end h-16">
                  {bars.map((bar) => (
                    <div key={bar.label} className="flex flex-col items-center gap-1">
                      <div className="flex items-end gap-1 h-11">
                        <div
                          className="w-2.5 rounded-t-sm bg-[#AEC7F3]"
                          style={{ height: `${bar.target}%` }}
                        />
                        <div
                          className="w-2.5 rounded-t-sm bg-[#091B46] transition-all duration-300"
                          style={{ height: `${bar.actual}%` }}
                        />
                      </div>
                      <span className="text-[9.5px] font-medium text-[#5C6B84]">{bar.label}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        );
      }

      case 'onfield':
        return (
          <div className="rounded-[24px] bg-[#F2F6FE] border border-[#DCE7FA] p-5 sm:p-8 flex-1 flex flex-col justify-between min-w-0">
            <div className="min-w-0">
              <h3 className="font-display font-semibold text-[21px] sm:text-[24px] leading-tight text-[#091B46]">
                {spec.bento.visibilityTitle}
              </h3>
              <p className="text-[14px] sm:text-[14.5px] text-[#4E5E7A] mt-1.5">{spec.bento.visibilityCopy}</p>
            </div>

            <div className="mt-6 bg-white rounded-2xl border border-[#DCE7FA] p-4 space-y-3.5">
              <div className="grid grid-cols-1 min-[390px]:grid-cols-3 gap-2.5 sm:gap-3 pb-3 border-b border-[#EBF1FD]">
                {spec.bento.kpis.map((kpi) => (
                  <div key={kpi.label} className="min-w-0">
                    <div className="text-[10px] text-[#5C6B84] truncate">{kpi.label}</div>
                    <div className="text-[13px] font-bold text-[#091B46] mt-0.5 tabular-nums">
                      {kpi.value}
                    </div>
                  </div>
                ))}
              </div>

              <div className="space-y-2.5">
                {ONFIELD_BEATS.map((beat) => (
                  <div key={beat.route}>
                    <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-[11px] mb-1">
                      <span className="font-medium text-[#091B46]">{beat.route}</span>
                      <span className="text-[#5C6B84] tabular-nums whitespace-nowrap">
                        {beat.completed}/{beat.total} outlets ({beat.pct}%)
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-[#EBF1FD] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#2865B0]"
                        style={{ width: `${beat.pct}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        );

      case 'workflow':
        return (
          <div className="rounded-[24px] bg-[#EBF1FD] border border-[#DCE7FA] p-5 sm:p-8 flex-1 flex flex-col justify-between min-w-0">
            <div className="min-w-0">
              <h3 className="font-display font-semibold text-[21px] sm:text-[24px] leading-tight text-[#091B46]">
                {spec.bento.visibilityTitle}
              </h3>
              <p className="text-[14px] sm:text-[14.5px] text-[#4E5E7A] mt-1.5">{spec.bento.visibilityCopy}</p>
            </div>

            <div className="mt-6 bg-white rounded-2xl border border-[#DCE7FA] p-4 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 items-center">
                {WORKFLOW_PIPELINE.map((step, idx) => (
                  <div key={step.stage} className="min-w-0 flex flex-col sm:flex-row sm:items-center gap-1.5">
                    <div className="w-full min-w-0 flex-1 rounded-xl bg-[#F2F6FE] border border-[#DCE7FA] p-2.5">
                      <div className="text-[9.5px] font-semibold text-[#2865B0]">{step.stage}</div>
                      <div className="text-[11.5px] font-bold text-[#091B46] mt-0.5 truncate tabular-nums">
                        {step.value}
                      </div>
                      <div className="text-[9.5px] text-[#5C6B84] truncate">{step.metric}</div>
                    </div>
                    {idx < WORKFLOW_PIPELINE.length - 1 && (
                      <ArrowRight className="w-3.5 h-3.5 text-[#8FB3EA] shrink-0 rotate-90 sm:rotate-0 mx-auto sm:mx-0" aria-hidden="true" />
                    )}
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 min-[390px]:grid-cols-3 gap-2.5 sm:gap-3 pt-2 border-t border-[#EBF1FD]">
                {spec.bento.kpis.map((kpi) => (
                  <div key={kpi.label} className="min-w-0">
                    <div className="text-[10px] text-[#5C6B84] truncate">{kpi.label}</div>
                    <div className="text-[13px] font-bold text-[#091B46] mt-0.5 tabular-nums">
                      {kpi.value}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        );

      case 'dms':
        return (
          <div className="rounded-[24px] bg-[#EBF1FD] border border-[#DCE7FA] p-5 sm:p-8 flex-1 flex flex-col justify-between min-w-0">
            <div className="min-w-0">
              <h3 className="font-display font-semibold text-[21px] sm:text-[24px] leading-tight text-[#091B46]">
                {spec.bento.visibilityTitle}
              </h3>
              <p className="text-[14px] sm:text-[14.5px] text-[#4E5E7A] mt-1.5">{spec.bento.visibilityCopy}</p>
            </div>

            <div className="mt-6 bg-white rounded-2xl border border-[#DCE7FA] p-4 space-y-4">
              <div className="grid grid-cols-1 min-[390px]:grid-cols-3 gap-2.5 sm:gap-3 pb-3 border-b border-[#EBF1FD]">
                {spec.bento.kpis.map((kpi) => (
                  <div key={kpi.label} className="min-w-0">
                    <div className="text-[10px] text-[#5C6B84] truncate">{kpi.label}</div>
                    <div className="text-[13px] font-bold text-[#091B46] mt-0.5 tabular-nums">
                      {kpi.value}
                    </div>
                  </div>
                ))}
              </div>

              <div className="space-y-2.5">
                {DMS_CHANNEL_TIERS.map((row) => (
                  <div key={row.tier}>
                    <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-[10.5px] text-[#4E5E7A] mb-1">
                      <span className="font-semibold text-[#091B46]">{row.tier}</span>
                      <span className="tabular-nums whitespace-nowrap">
                        Primary {row.primary}% · Secondary {row.secondary}%
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      <div className="h-1.5 rounded-full bg-[#EBF1FD] overflow-hidden">
                        <div className="h-full bg-[#091B46] rounded-full" style={{ width: `${row.primary}%` }} />
                      </div>
                      <div className="h-1.5 rounded-full bg-[#EBF1FD] overflow-hidden">
                        <div className="h-full bg-[#22C55E] rounded-full" style={{ width: `${row.secondary}%` }} />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        );
    }
  };

  const renderBottomLeftCard = () => {
    const renderVisualGraphic = () => {
      switch (spec.id) {
        case 'insights': {
          const shares = [45, 32, 23];
          const colors = ['#93C5FD', '#38BDF8', '#F59E0B'];
          const radius = 26;
          const circ = 2 * Math.PI * radius;
          let offset = 0;
          return (
            <svg viewBox="0 0 72 72" className="w-20 h-20 -rotate-90" aria-hidden="true">
              {shares.map((pct, i) => {
                const len = (pct / 100) * circ;
                const dashOffset = -(offset / 100) * circ;
                offset += pct;
                return (
                  <circle
                    key={pct}
                    cx="36"
                    cy="36"
                    r={radius}
                    fill="none"
                    stroke={colors[i]}
                    strokeWidth={activeSignalIdx === i ? '10' : '7'}
                    strokeDasharray={`${len} ${circ}`}
                    strokeDashoffset={dashOffset}
                    opacity={activeSignalIdx === i ? 1 : 0.45}
                  />
                );
              })}
            </svg>
          );
        }
        case 'onfield':
          return (
            <div className="relative w-20 h-20 rounded-full border border-white/25 flex items-center justify-center">
              <div className="w-12 h-12 rounded-full border border-white/35 flex items-center justify-center">
                <MapPin aria-hidden="true" className="w-6 h-6 text-[#93C5FD] shrink-0" />
              </div>
            </div>
          );
        case 'workflow':
          return (
            <div className="w-20 h-20 rounded-2xl border border-white/25 bg-white/10 flex flex-col items-center justify-center">
              <ShieldCheck aria-hidden="true" className="w-7 h-7 text-[#86EFAC] shrink-0" />
              <span className="text-[11px] font-bold text-white mt-1 tabular-nums">96.4%</span>
            </div>
          );
        case 'dms':
          return (
            <div className="w-20 h-20 rounded-2xl border border-white/20 bg-[#B91C1C]/20 flex items-center justify-center">
              <AlertTriangle aria-hidden="true" className="w-9 h-9 fill-[#B91C1C] stroke-white shrink-0" />
            </div>
          );
      }
    };

    const gradientMap: Record<ProductPageSpec['id'], string> = {
      insights: 'from-[#091B46] via-[#12346A] to-[#1D4E89]',
      onfield: 'from-[#0B2545] via-[#134074] to-[#2865B0]',
      workflow: 'from-[#091B46] via-[#1E3A8A] to-[#2563EB]',
      dms: 'from-[#091B46] via-[#12346A] to-[#2865B0]',
    };

    return (
      <div
        className={`relative overflow-hidden rounded-[24px] bg-gradient-to-br ${gradientMap[spec.id]} text-white p-5 sm:p-8 flex-1 flex flex-col justify-between min-h-[240px] sm:min-h-[250px]`}
      >
        <div className="relative z-10 flex items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            <h3 className="font-display font-semibold text-[22px] sm:text-[24px] text-white">
              {spec.bento.signalsTitle}
            </h3>
            <p className="text-[14px] text-[#DCE7FA] mt-2 leading-relaxed">
              {spec.bento.signalsCopy}
            </p>
          </div>

          <div
            aria-hidden="true"
            className="pointer-events-none hidden sm:flex shrink-0 items-center justify-center pt-0.5"
          >
            {renderVisualGraphic()}
          </div>
        </div>

        <div className="relative z-10 mt-6 space-y-3">
          <div className="flex flex-wrap gap-2">
            {spec.bento.signalBadges.map((badge, i) => (
              <button
                key={badge}
                type="button"
                aria-pressed={activeSignalIdx === i}
                onClick={() => onSelectSignal(i)}
                className={`min-h-[44px] px-3.5 py-2 rounded-lg text-[11px] font-medium border transition-colors cursor-pointer ${
                  activeSignalIdx === i
                    ? 'bg-white text-[#091B46] border-white font-semibold'
                    : 'bg-white/10 border-white/20 text-[#DCE7FA] hover:bg-white/20'
                }`}
              >
                {badge}
              </button>
            ))}
          </div>
          <div className="rounded-xl bg-white/12 border border-white/15 px-3.5 py-2 text-[11.5px] text-white flex flex-wrap items-center justify-between gap-2">
            <span className="min-w-0 truncate">
              Active signal: <strong>{spec.bento.signalBadges[activeSignalIdx]}</strong>
            </span>
            <button
              type="button"
              onClick={onInspect}
              className="min-h-[44px] inline-flex items-center px-1.5 -my-1 text-[11px] font-semibold text-[#AEC7F3] hover:text-white underline shrink-0 cursor-pointer"
            >
              Inspect
            </button>
          </div>
        </div>
      </div>
    );
  };

  const renderRightShowcase = () => {
    switch (spec.id) {
      case 'insights':
        return (
          <motion.div
            whileHover={{ scale: 1.01 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="w-full max-w-[290px] sm:max-w-[320px] sm:-rotate-2 rounded-[36px] bg-[#091B46] p-2.5 shadow-[0_28px_64px_-16px_rgba(9,27,70,0.35)]"
          >
            <div className="rounded-[28px] bg-white p-4 space-y-3.5">
              <div className="flex items-center justify-between text-[10px] font-semibold text-slate-700">
                <span>9:41</span>
                <div className="w-16 h-3.5 rounded-full bg-[#091B46]" />
                <span>5G</span>
              </div>

              <div className="flex items-center justify-between">
                <div className="font-display font-semibold text-[16px] text-[#091B46]">
                  Good Morning!
                </div>
                <span className="w-7 h-7 rounded-full bg-[#2865B0] text-white text-[10px] font-bold flex items-center justify-center">
                  EI
                </span>
              </div>

              <div className="flex items-center justify-between text-[11px] text-[#5C6B84]">
                <span>Today</span>
                <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="rounded-xl border border-[#DCE7FA] p-2.5">
                  <div className="text-[10px] text-[#5C6B84]">Sales</div>
                  <div className="text-[12px] font-bold text-[#091B46] mt-1 tabular-nums truncate">
                    {spec.bento.mobileSales}
                  </div>
                </div>
                <div className="rounded-xl border border-[#DCE7FA] p-2.5">
                  <div className="text-[10px] text-[#5C6B84]">Orders</div>
                  <div className="text-[12px] font-bold text-[#091B46] mt-1 tabular-nums truncate">
                    {spec.bento.mobileOrders}
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-[#DCE7FA] p-3 space-y-2">
                <div className="flex items-center justify-between text-[11px] font-semibold text-[#091B46]">
                  <span>Tasks</span>
                  <span className="tabular-nums">
                    {completedCount}/{mobileTasks.length}
                  </span>
                </div>
                {mobileTasks.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    role="checkbox"
                    aria-checked={t.done}
                    onClick={() => onToggleTask(t.id)}
                    className="w-full text-left flex items-center gap-2 text-[10.5px] text-[#24395E] cursor-pointer"
                  >
                    <span
                      className={`w-3.5 h-3.5 rounded flex items-center justify-center border shrink-0 ${
                        t.done
                          ? 'bg-[#2865B0] border-[#2865B0] text-white'
                          : 'border-slate-300'
                      }`}
                    >
                      {t.done && <Check aria-hidden="true" className="w-2.5 h-2.5 shrink-0" />}
                    </span>
                    <span className={`truncate ${t.done ? 'line-through text-slate-400' : ''}`}>
                      {t.label}
                    </span>
                  </button>
                ))}
              </div>

              <div className="relative rounded-xl bg-[#EBF1FD] h-24 overflow-hidden p-2.5 flex items-end justify-between">
                <svg
                  viewBox="0 0 200 80"
                  className="absolute inset-0 w-full h-full opacity-55"
                  aria-hidden="true"
                >
                  <path d="M0 40 Q60 10, 120 45 T200 30" stroke="#2865B0" strokeWidth="2" fill="none" />
                  <circle cx="65" cy="30" r="4" fill="#091B46" />
                  <circle cx="115" cy="45" r="5" fill="#091B46" />
                  <circle cx="155" cy="24" r="4" fill="#091B46" />
                </svg>
                <div className="relative z-10 rounded-lg bg-[#091B46] text-white px-2.5 py-1.5">
                  <div className="text-[9px] text-[#AEC7F3]">{spec.bento.mobileOutletLabel}</div>
                  <div className="text-[14px] font-bold leading-none mt-0.5 tabular-nums">
                    {spec.bento.mobileOutletCount}
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        );

      case 'onfield':
        return (
          <div className="w-full max-w-[440px] rounded-[24px] bg-white border border-[#C2D4F6] shadow-[0_22px_54px_-18px_rgba(9,27,70,0.2)] p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#EBF1FD]">
              <div className="min-w-0">
                <div className="text-[11px] font-semibold text-[#2865B0]">LIVE ROUTE TRACKER</div>
                <div className="font-display font-semibold text-[18px] text-[#091B46]">
                  Pune South Territory Beat
                </div>
              </div>
              <div className="text-left sm:text-right shrink-0">
                <div className="text-[10px] text-[#5C6B84]">{spec.bento.mobileOutletLabel}</div>
                <div className="text-[18px] font-bold text-[#091B46] tabular-nums">
                  {spec.bento.mobileOutletCount}
                </div>
              </div>
            </div>

            <div className="rounded-xl bg-[#F2F6FE] border border-[#DCE7FA] p-3.5">
              <svg viewBox="0 0 360 72" className="w-full h-16" aria-hidden="true">
                <path
                  d="M24 52 C88 14, 152 60, 218 24 C264 10, 304 36, 336 22"
                  fill="none"
                  stroke="#2865B0"
                  strokeWidth="2.5"
                  strokeDasharray="5 4"
                />
                <circle cx="24" cy="52" r="7" fill="#15803D" />
                <circle cx="122" cy="36" r="7" fill="#15803D" />
                <circle cx="218" cy="24" r="8" fill="#091B46" />
                <circle cx="336" cy="22" r="7" fill="#FFFFFF" stroke="#2865B0" strokeWidth="2.5" />
              </svg>
              <div className="grid grid-cols-1 min-[400px]:grid-cols-2 gap-2.5 mt-1 text-[11px]">
                <div className="rounded-lg bg-white border border-[#DCE7FA] px-2.5 py-1.5">
                  <span className="text-[#5C6B84]">Route Sales · </span>
                  <strong className="text-[#091B46] tabular-nums">{spec.bento.mobileSales}</strong>
                </div>
                <div className="rounded-lg bg-white border border-[#DCE7FA] px-2.5 py-1.5">
                  <span className="text-[#5C6B84]">Orders Synced · </span>
                  <strong className="text-[#091B46] tabular-nums">{spec.bento.mobileOrders}</strong>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-[11.5px] font-semibold text-[#091B46]">
                <span>Field Visit Execution Log</span>
                <span className="tabular-nums text-[#2865B0]">
                  {completedCount}/{mobileTasks.length} verified
                </span>
              </div>
              {mobileTasks.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="checkbox"
                  aria-checked={t.done}
                  onClick={() => onToggleTask(t.id)}
                  className="w-full min-h-[44px] text-left rounded-xl border border-[#DCE7FA] bg-[#F8FAFE] hover:border-[#2865B0] px-3 py-2.5 flex items-center justify-between gap-2 transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`w-4 h-4 rounded-full flex items-center justify-center border shrink-0 ${
                        t.done
                          ? 'bg-[#15803D] border-[#15803D] text-white'
                          : 'border-[#2865B0] bg-white'
                      }`}
                    >
                      {t.done && <Check aria-hidden="true" className="w-2.5 h-2.5 shrink-0" />}
                    </span>
                    <span className={`text-[12px] truncate ${t.done ? 'text-[#5C6B84] line-through' : 'font-medium text-[#091B46]'}`}>
                      {t.label}
                    </span>
                  </div>
                  <span className="text-[10.5px] font-semibold text-[#2865B0] shrink-0">
                    {t.done ? 'Checked In' : 'Pending'}
                  </span>
                </button>
              ))}
            </div>
          </div>
        );

      case 'workflow':
        return (
          <div className="w-full max-w-[440px] rounded-[24px] bg-white border border-[#C2D4F6] shadow-[0_22px_54px_-18px_rgba(9,27,70,0.2)] p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#EBF1FD]">
              <div className="min-w-0">
                <div className="text-[11px] font-semibold text-[#2865B0]">APPROVAL QUEUE</div>
                <div className="font-display font-semibold text-[18px] text-[#091B46]">
                  Automated Exception Sign-Offs
                </div>
              </div>
              <div className="rounded-xl bg-[#091B46] text-white px-3 py-1.5 text-right shrink-0">
                <div className="text-[9.5px] text-[#AEC7F3]">{spec.bento.mobileOutletLabel}</div>
                <div className="text-[15px] font-bold leading-none mt-0.5 tabular-nums">
                  {spec.bento.mobileOutletCount}
                </div>
              </div>
            </div>

            <div className="space-y-2.5">
              {mobileTasks.map((t, idx) => (
                <div
                  key={t.id}
                  className="rounded-xl border border-[#DCE7FA] bg-[#F8FAFE] px-3.5 py-3 flex flex-wrap min-[380px]:flex-nowrap items-center justify-between gap-2.5 sm:gap-3"
                >
                  <div className="min-w-0 flex-1">
                    <div className="text-[12.5px] font-semibold text-[#091B46] truncate">
                      {t.label}
                    </div>
                    <div className="text-[10.5px] text-[#5C6B84] flex items-center gap-1.5 mt-0.5">
                      <Clock aria-hidden="true" className="w-3 h-3 text-[#2865B0] shrink-0" />
                      <span>SLA Window: {idx === 0 ? '8 mins' : idx === 1 ? '14 mins' : '22 mins'}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={t.done}
                    onClick={() => onToggleTask(t.id)}
                    className={`min-h-[44px] px-3.5 py-2 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer shrink-0 ${
                      t.done
                        ? 'bg-[#E2F6E7] text-[#15803D]'
                        : 'bg-[#091B46] hover:bg-[#12346A] text-white'
                    }`}
                  >
                    {t.done ? 'Approved ✓' : 'Approve'}
                  </button>
                </div>
              ))}
            </div>

            <div className="rounded-xl bg-[#F2F6FE] border border-[#DCE7FA] p-3.5 space-y-2">
              <div className="flex items-center justify-between text-[11px] text-[#091B46] font-semibold">
                <span>Workflow Throughput</span>
                <span className="tabular-nums text-[#2865B0]">
                  {completedCount}/{mobileTasks.length} Cleared
                </span>
              </div>
              <div className="grid grid-cols-1 min-[400px]:grid-cols-2 gap-2 text-[11px]">
                <div className="bg-white rounded-lg border border-[#DCE7FA] px-2.5 py-1.5">
                  <span className="text-[#5C6B84]">Processed Volume · </span>
                  <strong className="text-[#091B46] tabular-nums">{spec.bento.mobileSales}</strong>
                </div>
                <div className="bg-white rounded-lg border border-[#DCE7FA] px-2.5 py-1.5">
                  <span className="text-[#5C6B84]">Tasks Routed · </span>
                  <strong className="text-[#091B46] tabular-nums">{spec.bento.mobileOrders}</strong>
                </div>
              </div>
            </div>
          </div>
        );

      case 'dms':
        return (
          <div className="w-full max-w-[440px] rounded-[24px] bg-white border border-[#C2D4F6] shadow-[0_22px_54px_-18px_rgba(9,27,70,0.2)] overflow-hidden">
            <div className="bg-[#091B46] text-white px-4 py-3 flex flex-wrap items-center justify-between gap-1.5">
              <div className="flex items-center gap-2">
                <Store className="w-4 h-4 text-[#8FB3EA]" aria-hidden="true" />
                <span className="text-[12.5px] font-semibold">Distributor Portal · Live Ledger</span>
              </div>
              <span className="text-[11px] text-[#AEC7F3] tabular-nums">
                {spec.bento.mobileOutletLabel}: {spec.bento.mobileOutletCount}
              </span>
            </div>

            <div className="p-4 sm:p-4.5 space-y-4">
              <div className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-2.5 sm:gap-3">
                <div className="rounded-xl bg-[#F2F6FE] border border-[#DCE7FA] p-3">
                  <div className="text-[10.5px] text-[#5C6B84]">Channel Sales</div>
                  <div className="text-[15px] font-bold text-[#091B46] mt-0.5 tabular-nums truncate">
                    {spec.bento.mobileSales}
                  </div>
                </div>
                <div className="rounded-xl bg-[#F2F6FE] border border-[#DCE7FA] p-3">
                  <div className="text-[10.5px] text-[#5C6B84]">Portal Orders</div>
                  <div className="text-[15px] font-bold text-[#091B46] mt-0.5 tabular-nums truncate">
                    {spec.bento.mobileOrders}
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-[#DCE7FA] p-3 space-y-2">
                <div className="flex items-center justify-between text-[11px] font-semibold text-[#091B46]">
                  <span>Depot Stock Fill-Rate</span>
                  <span className="text-[#2865B0] shrink-0">Live Sync</span>
                </div>
                {DMS_DEPOT_HEALTH.map((item) => (
                  <div key={item.depot} className="flex items-center gap-2 sm:gap-2.5 text-[11px]">
                    <span className="w-24 sm:w-28 shrink-0 text-[#4E5E7A] truncate">{item.depot}</span>
                    <div className="flex-1 min-w-0 h-1.5 rounded-full bg-[#EBF1FD] overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          item.fillRate >= 80 ? 'bg-[#2865B0]' : 'bg-[#D97706]'
                        }`}
                        style={{ width: `${item.fillRate}%` }}
                      />
                    </div>
                    <span className="w-8 shrink-0 text-right font-semibold text-[#091B46] tabular-nums">
                      {item.fillRate}%
                    </span>
                  </div>
                ))}
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-[11.5px] font-semibold text-[#091B46]">
                  <span>Claims &amp; Dispatch Ledger</span>
                  <span className="tabular-nums text-[#15803D]">
                    {completedCount}/{mobileTasks.length} settled
                  </span>
                </div>
                {mobileTasks.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    role="checkbox"
                    aria-checked={t.done}
                    onClick={() => onToggleTask(t.id)}
                    className="w-full min-h-[44px] text-left flex items-center gap-2.5 rounded-xl border border-[#DCE7FA] px-3 py-2 text-[11.5px] hover:border-[#2865B0] transition-colors cursor-pointer"
                  >
                    <CheckCircle2
                      aria-hidden="true"
                      className={`w-4 h-4 shrink-0 ${
                        t.done ? 'text-[#15803D]' : 'text-[#8FB3EA]'
                      }`}
                    />
                    <span className={`truncate ${t.done ? 'line-through text-slate-400' : 'text-[#091B46] font-medium'}`}>
                      {t.label}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        );
    }
  };

  return (
    <section className="py-10 sm:py-16 lg:py-20 bg-white">
      <div className="max-w-[1160px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 items-stretch">
          <div className="lg:col-span-6 min-w-0 flex flex-col gap-4 sm:gap-6">
            <motion.div
              key={`top-${spec.id}`}
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.01 }}
              transition={{ duration: 0.45 }}
              className="flex-1 flex flex-col"
            >
              {renderTopLeftCard()}
            </motion.div>

            <motion.div
              key={`bottom-${spec.id}`}
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.01 }}
              transition={{ duration: 0.45, delay: 0.08 }}
              className="flex-1 flex flex-col"
            >
              {renderBottomLeftCard()}
            </motion.div>
          </div>

          <motion.div
            key={`right-${spec.id}`}
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.01 }}
            transition={{ duration: 0.5 }}
            className="lg:col-span-6 min-w-0 rounded-[24px] bg-[#DCE7FA]/75 border border-[#C2D4F6] p-4 sm:p-8 flex items-center justify-center overflow-hidden"
          >
            {renderRightShowcase()}
          </motion.div>
        </div>
      </div>
    </section>
  );
};

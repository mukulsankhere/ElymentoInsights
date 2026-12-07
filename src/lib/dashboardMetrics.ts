import { DashboardTabId, MapZone } from '../data/elymentoData';
import { ProductPageId, ProductPageSpec } from '../data/productPagesData';

export type TimeframeKey = '7d' | '30d' | 'qtd';
export type ErpFilterKey = 'all' | 'tally' | 'sap';

export interface TimeframeSnapshot {
  sales: string;
  growth: string;
  lyHeight: number;
  cyHeight: number;
  leakage: string;
  plan: { sales: number; visits: number; collections: number };
  dealerFactor: number;
}

export const TIMEFRAME_SNAPSHOT: Record<TimeframeKey, TimeframeSnapshot> = {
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

export const ERP_MULTIPLIER: Record<ErpFilterKey, { revScale: string; offset: number }> = {
  all: { revScale: '', offset: 0 },
  tally: { revScale: ' (Tally)', offset: -3 },
  sap: { revScale: ' (SAP B1)', offset: 4 },
};

export const LEAKAGE_ITEMS = [
  { label: 'Late Payments', pct: 45, color: '#6896D8' },
  { label: 'Non Moving Stock', pct: 32, color: '#12346A' },
  { label: 'Lost opportunity', pct: 23, color: '#091B46' },
] as const;

export const CONNECTOR_BRANCHES = [
  { d: 'M54 28 C54 12, 270 18, 270 6', delay: 0 },
  { d: 'M162 28 C162 14, 270 18, 270 6', delay: 0.45 },
  { d: 'M270 28 V6', delay: 0.9 },
  { d: 'M378 28 C378 14, 270 18, 270 6', delay: 1.35 },
  { d: 'M486 28 C486 12, 270 18, 270 6', delay: 1.8 },
] as const;

export function computeZoneDealerStats(
  selectedZone: MapZone | null,
  timeframe: TimeframeKey
): { inactiveDealers: number; lostDealers: number } {
  const snap = TIMEFRAME_SNAPSHOT[timeframe];
  const baseInactive = selectedZone ? selectedZone.inactiveDealers : 14;
  const baseLost = selectedZone ? selectedZone.lostDealers : 5;
  return {
    inactiveDealers: Math.max(1, Math.round(baseInactive * snap.dealerFactor)),
    lostDealers: Math.max(1, Math.round(baseLost * (timeframe === '7d' ? 0.6 : 1))),
  };
}

export function computeLeakageMetrics(
  leakageLabel: string,
  hoveredIndex: number | null,
  radius = 30
) {
  const leakageNum = parseFloat(leakageLabel.replace(/[^0-9.]/g, '')) || 6.2;
  const circumference = 2 * Math.PI * radius;
  const activeItem = hoveredIndex !== null ? LEAKAGE_ITEMS[hoveredIndex] ?? null : null;

  let cumulativePct = 0;
  const segments = LEAKAGE_ITEMS.map((item, idx) => {
    const dashLength = (item.pct / 100) * circumference;
    const dashOffset = -(cumulativePct / 100) * circumference;
    cumulativePct += item.pct;
    return {
      ...item,
      dashLength,
      dashOffset,
      isDimmed: hoveredIndex !== null && hoveredIndex !== idx,
    };
  });

  return {
    circumference,
    centerLeakValue: activeItem
      ? `₹${((leakageNum * activeItem.pct) / 100).toFixed(1)}L`
      : leakageLabel,
    centerLeakSub: activeItem ? `${activeItem.pct}% share` : 'leaking',
    segments,
  };
}

export function computePlanRows(snap: TimeframeSnapshot, erpOffset: number) {
  return [
    {
      label: 'Sales',
      pct: Math.min(99, snap.plan.sales + erpOffset),
      color: '#091B46',
      detail: '₹1.99 / 2.40 Cr',
    },
    {
      label: 'Beat Visits',
      pct: Math.min(99, snap.plan.visits),
      color: '#12346A',
      detail: '142 / 156 visits',
    },
    {
      label: 'Collections',
      pct: Math.min(99, snap.plan.collections + erpOffset),
      color: '#2865B0',
      detail: '₹48 / 75 L',
    },
  ];
}

export const PRODUCT_TAB_KPIS: Record<
  DashboardTabId,
  { label: string; value: string }[]
> = {
  overview: [
    { label: 'Active Revenue', value: '₹2.4 Cr.' },
    { label: 'Plan vs Actual', value: '83%' },
    { label: 'Healthy Accounts', value: '91.2%' },
  ],
  insights: [
    { label: 'At-Risk Accounts', value: '14 Dealers' },
    { label: 'Stock Aging >60d', value: '₹6.2 L' },
    { label: 'Margin Capture', value: '+4.8%' },
  ],
  onfield: [
    { label: 'Visits Logged', value: '142 / 156' },
    { label: 'Productive Calls', value: '78.4%' },
    { label: 'Beat Compliance', value: '91%' },
  ],
  workflow: [
    { label: 'Approvals Cleared', value: '38 Today' },
    { label: 'Avg Turnaround', value: '14 Mins' },
    { label: 'SLA Met', value: '96.4%' },
  ],
  automation: [
    { label: 'Reminders Sent', value: '124 Auto' },
    { label: 'ERP Sync Latency', value: '< 15 sec' },
    { label: 'Manual Work Saved', value: '11.4 hrs' },
  ],
  task: [
    { label: 'Open Follow-ups', value: '9 Tasks' },
    { label: 'Assigned Today', value: '24 Reps' },
    { label: 'Closure Rate', value: '89%' },
  ],
};

export function getProductTabKpis(
  spec: ProductPageSpec,
  activeTab: DashboardTabId
): { label: string; value: string }[] {
  return activeTab === spec.defaultTab
    ? spec.bento.kpis
    : PRODUCT_TAB_KPIS[activeTab];
}

const MOBILE_TASK_TEMPLATES: Record<ProductPageId, [string, string, string]> = {
  onfield: [
    'Verify 14 beat check-ins in South Zone',
    'Follow up with dormant outlets on Route B',
    'Sync secondary orders to Tally ERP',
  ],
  workflow: [
    'Approve 3 pending credit limit overrides',
    'Clear dispatch holds before 5 PM cutoff',
    'Audit SLA compliance log for West region',
  ],
  dms: [
    'Reconcile 8 distributor scheme claims',
    'Notify 11 low-stock channel partners',
    'Confirm primary stock dispatch for Jaipur',
  ],
  insights: [
    'Review top 10 overdue dealers',
    'Approve West Zone scheme slab',
    'Assign follow-up for 14 inactive accounts',
  ],
};

export function getInitialMobileTasks(productId: ProductPageId) {
  const labels = MOBILE_TASK_TEMPLATES[productId];
  return [
    { id: `${productId}-1`, label: labels[0], done: true },
    { id: `${productId}-2`, label: labels[1], done: true },
    { id: `${productId}-3`, label: labels[2], done: false },
  ];
}

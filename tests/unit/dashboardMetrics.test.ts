import { describe, expect, it } from 'vitest';
import {
  ALL_SUPPORTED_ERPS,
  DASHBOARD_TABS,
  ECOSYSTEM_PRODUCTS,
  ERP_CONNECTORS,
  FUNDAMENTAL_PILLARS,
  INDIA_ZONES,
  ROLE_ITEMS,
} from '../../src/data/elymentoData';
import { PRODUCT_PAGE_SPECS } from '../../src/data/productPagesData';
import {
  CONNECTOR_BRANCHES,
  ERP_MULTIPLIER,
  LEAKAGE_ITEMS,
  TIMEFRAME_SNAPSHOT,
  computeLeakageMetrics,
  computePlanRows,
  computeZoneDealerStats,
  getInitialMobileTasks,
  getProductTabKpis,
} from '../../src/lib/dashboardMetrics';

describe('dashboard metrics & domain data integrity (unit)', () => {
  it('computes dealer counts for all-India and selected zones across timeframes', () => {
    const north = INDIA_ZONES.find((z) => z.id === 'north')!;
    expect(computeZoneDealerStats(null, '30d')).toEqual({
      inactiveDealers: 14,
      lostDealers: 5,
    });
    expect(computeZoneDealerStats(null, 'qtd')).toEqual({
      inactiveDealers: 21,
      lostDealers: 5,
    });
    expect(computeZoneDealerStats(north, '7d')).toEqual({
      inactiveDealers: 1,
      lostDealers: 1,
    });
  });

  it('computes SVG leakage donut segments summing to 100% and updates readout on focus', () => {
    const idle = computeLeakageMetrics('₹6.2L', null);
    expect(idle.centerLeakValue).toBe('₹6.2L');
    expect(idle.centerLeakSub).toBe('leaking');
    expect(idle.segments).toHaveLength(LEAKAGE_ITEMS.length);
    expect(idle.segments.every((s) => !s.isDimmed)).toBe(true);

    const focused = computeLeakageMetrics('₹6.2L', 0);
    expect(focused.centerLeakValue).toBe('₹2.8L');
    expect(focused.centerLeakSub).toBe('45% share');
    expect(focused.segments[0].isDimmed).toBe(false);
    expect(focused.segments[1].isDimmed).toBe(true);
  });

  it('computes plan vs achievement rows with ERP offset clamped to 99%', () => {
    const rows = computePlanRows(TIMEFRAME_SNAPSHOT.qtd, ERP_MULTIPLIER.sap.offset);
    expect(rows.map((r) => r.pct)).toEqual([92, 89, 80]);

    const extreme = computePlanRows(
      { ...TIMEFRAME_SNAPSHOT.qtd, plan: { sales: 98, visits: 99, collections: 97 } },
      10
    );
    expect(extreme.map((r) => r.pct)).toEqual([99, 99, 99]);
  });

  it('returns product-specific KPIs on default tab and generic KPIs on other tabs', () => {
    const onfieldSpec = PRODUCT_PAGE_SPECS.onfield;
    expect(getProductTabKpis(onfieldSpec, 'onfield')).toEqual(onfieldSpec.bento.kpis);
    expect(getProductTabKpis(onfieldSpec, 'workflow')).toEqual([
      { label: 'Approvals Cleared', value: '38 Today' },
      { label: 'Avg Turnaround', value: '14 Mins' },
      { label: 'SLA Met', value: '96.4%' },
    ]);
  });

  it('builds 3 initial mobile tasks per product id', () => {
    for (const id of ['insights', 'onfield', 'workflow', 'dms'] as const) {
      const tasks = getInitialMobileTasks(id);
      expect(tasks).toHaveLength(3);
      expect(tasks.filter((t) => t.done)).toHaveLength(2);
    }
  });

  it('maintains valid India map SVG zones (including North PoK/Aksai Chin crown) and dataset alignment', () => {
    expect(INDIA_ZONES).toHaveLength(5);
    const north = INDIA_ZONES.find((z) => z.id === 'north')!;
    // North zone path includes northernmost PoK / Gilgit-Baltistan / Aksai Chin crown coordinates
    expect(north.d).toContain('M64.8,48.8');
    expect(north.d).toContain('59,6.4');

    expect(DASHBOARD_TABS).toHaveLength(6);
    expect(ERP_CONNECTORS).toHaveLength(5);
    expect(ALL_SUPPORTED_ERPS).toHaveLength(21);
    expect(new Set(ALL_SUPPORTED_ERPS.map((e) => e.id)).size).toBe(21);
    expect(CONNECTOR_BRANCHES).toHaveLength(5);
    expect(ECOSYSTEM_PRODUCTS).toHaveLength(4);
    expect(ROLE_ITEMS).toHaveLength(3);
    expect(FUNDAMENTAL_PILLARS).toHaveLength(3);
  });
});

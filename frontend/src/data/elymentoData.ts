export type DashboardTabId =
  | 'overview'
  | 'insights'
  | 'onfield'
  | 'workflow'
  | 'automation'
  | 'task';

export type ErpCategory =
  | 'Accounting & GST'
  | 'Enterprise ERP'
  | 'Distribution & Billing'
  | 'Cloud & D2C';

export interface DashboardTab {
  id: DashboardTabId;
  label: string;
}

export interface MapZone {
  id: 'north' | 'west' | 'central' | 'east' | 'south';
  name: string;
  color: string;
  inactiveDealers: number;
  lostDealers: number;
  growthPotential: string;
  topCategory: string;
  d: string;
}

export interface ErpConnector {
  id: string;
  name: string;
  subtitle?: string;
}

export interface SupportedErp {
  id: string;
  name: string;
  category: ErpCategory;
  syncMode: string;
  previewFilter?: 'tally' | 'sap';
}

export interface EcosystemProduct {
  id: 'insights' | 'onfield' | 'workflow' | 'dms';
  title: string;
  description: string;
  iconType: 'insights' | 'onfield' | 'workflow' | 'dms';
  metricValue: string;
}

export interface RoleItem {
  id: string;
  title: string;
  description: string;
  headerBg: string;
  iconType: 'leaders' | 'sales' | 'operations';
  outcomes: string[];
  recommendedTab: DashboardTabId;
}

export interface FundamentalCardSignal {
  title: string;
  subtitle: string;
  iconType: 'eye' | 'chart' | 'gear' | 'bell';
}

export interface FundamentalPillar {
  id: 'growth' | 'capital' | 'control';
  title: string;
  description: string;
  panelTitle: string;
  cards: FundamentalCardSignal[];
}

export interface TestimonialItem {
  id: string;
  quote: string;
  author: string;
  initials: string;
  role: string;
  company: string;
  productTag: 'insights' | 'onfield' | 'workflow' | 'dms';
  outcome: string;
}

export const DASHBOARD_TABS: DashboardTab[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'insights', label: 'Insights' },
  { id: 'onfield', label: 'OnField' },
  { id: 'workflow', label: 'Workflow' },
  { id: 'automation', label: 'Automation' },
  { id: 'task', label: 'Task' },
];

export const INDIA_ZONES: MapZone[] = [
  {
    id: 'north',
    name: 'North Zone',
    color: '#8CC63F',
    inactiveDealers: 2,
    lostDealers: 1,
    growthPotential: '+24% YoY',
    topCategory: 'Consumer Hardware',
    d: 'M64.8,48.8 L59,45.3 L54.1,42.2 L51.2,40.8 L50.4,36.4 L49.2,32.9 L49,29.7 L50.8,26.8 L46.5,23.1 L42.5,18.8 L43.4,12.2 L46.6,8.6 L53.7,7.8 L59,6.4 L64.4,7.5 L68.5,10.7 L74.6,14.2 L76.6,18.9 L84.6,20.3 L93.5,17.3 L101.3,20 L105.1,26.2 L99.6,32.9 L93.9,36.9 L98,44.8 L92.2,53.1 L93.9,57.3 L98.8,61.7 L105.4,64.4 L110.9,67.3 L103.7,78.1 L106.6,81.7 L117.3,88.8 L132.8,91.5 L136.9,95 L138.6,108.3 L130,121.2 L121.4,115.4 L109.9,113.7 L101.7,111.9 L94.3,116.3 L89.4,119 L89.8,110.1 L94.3,100.3 L84.9,98.6 L82.4,94.1 L77.1,87.9 L68.1,83.5 L58.2,72.8 L52.1,67.9 L57,62.2 L57.8,58.6 L58.2,53.3 Z',
  },
  {
    id: 'west',
    name: 'West Zone',
    color: '#D5D836',
    inactiveDealers: 4,
    lostDealers: 1,
    growthPotential: '+19% YoY',
    topCategory: 'FMCG & Retail',
    d: 'M52.1,67.9 L58.2,72.8 L68.1,83.5 L77.1,87.9 L82.4,94.1 L84.9,98.6 L76.3,108.3 L74.6,121.7 L63.1,119 L56.6,130.5 L55.8,142.5 L70.5,147 L82.8,146.1 L96.8,144.7 L107,146.1 L109.1,155.4 L105.4,165.6 L98.4,161.6 L84.5,167.8 L79.5,177.6 L66.4,185.6 L56.6,195.4 L54,203.4 L51.7,198.2 L49.2,193.6 L47.4,184.7 L44.4,173.2 L43.6,167.7 L42.9,162.9 L43.7,154.4 L42.5,148.1 L41.4,143 L42,137.8 L38.4,142.5 L35.7,148.7 L29.1,151.8 L23.6,150.2 L17.2,143.5 L13.4,136.5 L20.9,135.7 L22.5,131.6 L15.6,132.8 L9.8,129.4 L7.5,126.2 L8.8,124.0 L12.0,122.5 L19.5,120.8 L29.5,119.9 L28.7,115.4 L23.8,107.4 L16.8,97.7 L23.4,93.2 L37.7,86.1 L45.9,76.4 Z',
  },
  {
    id: 'central',
    name: 'Central Zone',
    color: '#8CC63F',
    inactiveDealers: 3,
    lostDealers: 1,
    growthPotential: '+22% YoY',
    topCategory: 'Building Materials',
    d: 'M84.9,98.6 L94.3,100.3 L89.8,110.1 L89.4,119 L94.3,116.3 L101.7,111.9 L109.9,113.7 L121.4,115.4 L130,121.2 L136.5,128.8 L133.3,139.4 L124.6,147.4 L120.5,165.2 L114,177.6 L105.4,165.6 L109.1,155.4 L107,146.1 L96.8,144.7 L82.8,146.1 L70.5,147 L55.8,142.5 L56.6,130.5 L63.1,119 L74.6,121.7 L76.3,108.3 Z',
  },
  {
    id: 'east',
    name: 'East & NE Zone',
    color: '#D9381E',
    inactiveDealers: 3,
    lostDealers: 2,
    growthPotential: 'Needs Coverage',
    topCategory: 'Packaged Foods',
    d: 'M132.8,91.5 L158.3,99.9 L169.3,100.8 L168.5,95 L169.1,86.3 L175.3,86.6 L175.6,94.6 L182.9,98.1 L200.5,97.2 L198,89.2 L205.4,87.5 L221,77.7 L234.5,75 L245.2,86.9 L236.6,95.5 L226.7,99.9 L222.6,113.2 L219.3,123.9 L212,131.9 L208.7,140.7 L204.2,133.2 L202.0,121.8 L198.6,130.6 L195.8,129.8 L195.4,121.6 L202.8,116.4 L204,112.1 L196.8,112.3 L183.5,110.6 L183.3,104.3 L180.8,103.5 L173.2,102.6 L173.8,111.4 L170.5,115 L174.2,120.8 L175.1,133.2 L176.7,143.4 L166.5,143.4 L160.3,148.7 L157.2,155.8 L152.5,159.1 L148,160.7 L141.7,166.1 L123.8,174 L114,177.6 L120.5,165.2 L124.6,147.4 L133.3,139.4 L136.5,128.8 L130,121.2 L138.6,108.3 L136.9,95 Z',
  },
  {
    id: 'south',
    name: 'South Zone',
    color: '#E8832A',
    inactiveDealers: 2,
    lostDealers: 0,
    growthPotential: '+14% YoY',
    topCategory: 'Electricals & Grooming',
    d: 'M54,203.4 L56.6,195.4 L66.4,185.6 L79.5,177.6 L84.5,167.8 L98.4,161.6 L105.4,165.6 L114,177.6 L123.8,174 L141.7,166.1 L129.6,178.7 L120.9,185.1 L111.9,194 L103.5,207.3 L104.8,219.5 L101.1,229.7 L101.3,240.1 L101.4,244.4 L95.5,253.1 L87.3,257.5 L82.4,264 L77.2,260.4 L72.4,251.5 L71.5,247.2 L67.8,235.8 L61.5,224.8 L60.1,221 L54.3,204.4 Z',
  },
];

export const ERP_CONNECTORS: ErpConnector[] = [
  { id: 'tally', name: 'Tally', subtitle: 'Power of Simplicity' },
  { id: 'busy', name: 'Busy', subtitle: 'Business Accounting' },
  { id: 'sap', name: 'SAP', subtitle: 'B1 & S/4HANA' },
  { id: 'zoho', name: 'Zoho', subtitle: 'Books & Inventory' },
  { id: 'more', name: '& 15 more' },
];

export const ALL_SUPPORTED_ERPS: SupportedErp[] = [
  {
    id: 'tally-prime',
    name: 'Tally Prime / ERP 9',
    category: 'Accounting & GST',
    syncMode: 'Real-time agent sync',
    previewFilter: 'tally',
  },
  {
    id: 'busy-accounting',
    name: 'Busy Accounting',
    category: 'Accounting & GST',
    syncMode: 'Bi-directional ledger & stock',
  },
  {
    id: 'sap-b1',
    name: 'SAP Business One',
    category: 'Enterprise ERP',
    syncMode: 'HANA & SQL service layer',
    previewFilter: 'sap',
  },
  {
    id: 'sap-s4',
    name: 'SAP S/4HANA',
    category: 'Enterprise ERP',
    syncMode: 'OData & RFC bridge',
    previewFilter: 'sap',
  },
  {
    id: 'zoho-books',
    name: 'Zoho Books & Inventory',
    category: 'Cloud & D2C',
    syncMode: 'Live REST webhook sync',
  },
  {
    id: 'marg-erp',
    name: 'Marg ERP 9+',
    category: 'Distribution & Billing',
    syncMode: 'Batch & GST invoice sync',
  },
  {
    id: 'ms-dynamics',
    name: 'Microsoft Dynamics 365',
    category: 'Enterprise ERP',
    syncMode: 'Dataverse & OData connector',
  },
  {
    id: 'oracle-netsuite',
    name: 'Oracle NetSuite',
    category: 'Enterprise ERP',
    syncMode: 'SuiteTalk API sync',
  },
  {
    id: 'odoo-erp',
    name: 'Odoo ERP',
    category: 'Cloud & D2C',
    syncMode: 'JSON-RPC bi-directional',
  },
  {
    id: 'quickbooks',
    name: 'QuickBooks Online',
    category: 'Accounting & GST',
    syncMode: 'OAuth 2.0 ledger sync',
  },
  {
    id: 'logic-erp',
    name: 'Logic ERP',
    category: 'Distribution & Billing',
    syncMode: 'FMCG & wholesale SQL agent',
  },
  {
    id: 'gofrugal',
    name: 'Gofrugal POS & DMS',
    category: 'Distribution & Billing',
    syncMode: 'Outlet & depot inventory sync',
  },
  {
    id: 'focus-erp',
    name: 'Focus ERP',
    category: 'Enterprise ERP',
    syncMode: 'Multi-branch stock & finance',
  },
  {
    id: 'vyapar',
    name: 'Vyapar',
    category: 'Accounting & GST',
    syncMode: 'GST bill & receivable feed',
  },
  {
    id: 'alignbooks',
    name: 'AlignBooks',
    category: 'Cloud & D2C',
    syncMode: 'Cloud API voucher sync',
  },
  {
    id: 'ramco-erp',
    name: 'Ramco ERP',
    category: 'Enterprise ERP',
    syncMode: 'Enterprise ledger & supply',
  },
  {
    id: 'infor-m3',
    name: 'Infor M3 / CloudSuite',
    category: 'Enterprise ERP',
    syncMode: 'ION API dispatch & orders',
  },
  {
    id: 'swilerp',
    name: 'SwilERP (Softworld)',
    category: 'Distribution & Billing',
    syncMode: 'Pharma & FMCG batch sync',
  },
  {
    id: 'unisolve',
    name: 'Unisolve (WonderSoft)',
    category: 'Distribution & Billing',
    syncMode: 'Distributor claim & billing',
  },
  {
    id: 'profitbooks',
    name: 'ProfitBooks',
    category: 'Accounting & GST',
    syncMode: 'Automated invoice & tax sync',
  },
  {
    id: 'custom-sql',
    name: 'Custom SQL / REST ERP',
    category: 'Cloud & D2C',
    syncMode: 'Scheduled DB view or webhook',
  },
];

export const ECOSYSTEM_PRODUCTS: EcosystemProduct[] = [
  {
    id: 'insights',
    title: 'Elymento Insights',
    description:
      'Business reporting that turns scattered data into clear, actionable priorities.',
    iconType: 'insights',
    metricValue: '14 hrs / week',
  },
  {
    id: 'onfield',
    title: 'Elymento OnField',
    description:
      'Sales visit tracking that keeps field activity, coverage and follow-ups visible.',
    iconType: 'onfield',
    metricValue: '+31% in 60 days',
  },
  {
    id: 'workflow',
    title: 'Elymento Workflow',
    description:
      'Workflow automation that moves tasks, approvals and responsibilities forward.',
    iconType: 'workflow',
    metricValue: '4x faster',
  },
  {
    id: 'dms',
    title: 'Elymento DMS',
    description:
      'Distributor management that connects inventory, orders, payments and channel performance.',
    iconType: 'dms',
    metricValue: '99.4% synced',
  },
];

export const ROLE_ITEMS: RoleItem[] = [
  {
    id: 'leaders',
    title: 'Business Leaders',
    description:
      'Know what is happening across the business and where you need to step in.',
    headerBg: '#2865B0',
    iconType: 'leaders',
    outcomes: [
      'Spot inactive territories before quarter-end dips',
      'Monitor working capital locked in overdue receivables',
      'Compare branch growth YoY in a single morning view',
    ],
    recommendedTab: 'overview',
  },
  {
    id: 'sales',
    title: 'Sales and Field Teams',
    description:
      'See what is selling, where opportunities are growing and which follow-ups need attention.',
    headerBg: '#12346A',
    iconType: 'sales',
    outcomes: [
      'Prioritize high-margin SKUs on every dealer beat',
      'Track pending follow-ups and lost-account winbacks',
      'Log verified outlet visits with instant ERP stock check',
    ],
    recommendedTab: 'onfield',
  },
  {
    id: 'operations',
    title: 'Accounts, MIS and Operations Teams',
    description:
      'Prepare reports faster, track daily operations and spend less time working through Excel files.',
    headerBg: '#091B46',
    iconType: 'operations',
    outcomes: [
      'Eliminate manual CSV merges across Tally, Busy & SAP',
      'Automate overdue collection reminders & credit holds',
      'Publish daily MIS packs with zero spreadsheet errors',
    ],
    recommendedTab: 'workflow',
  },
];

export const FUNDAMENTAL_PILLARS: FundamentalPillar[] = [
  {
    id: 'growth',
    title: 'Growth',
    description:
      'Identify high-potential districts, revive dormant dealers, and track SKU adoption across every distributor tier before market share slips.',
    panelTitle: 'Business Growth',
    cards: [
      {
        title: 'Territory Expansion Signals',
        subtitle: 'Pinpoint under-penetrated districts with high demand',
        iconType: 'chart',
      },
      {
        title: 'Dealer Reactivation Radar',
        subtitle: 'Flag 30-day & 60-day silent accounts automatically',
        iconType: 'eye',
      },
      {
        title: 'Smart Cross-Sell Prompts',
        subtitle: 'Recommend fast-moving SKUs per outlet history',
        iconType: 'gear',
      },
      {
        title: 'Beat Conversion Alerts',
        subtitle: 'Know which field routes convert visits to orders',
        iconType: 'bell',
      },
    ],
  },
  {
    id: 'capital',
    title: 'Working Capital',
    description:
      'Release cash trapped in aging receivables and slow-moving depot inventory with automated credit discipline and stock rebalancing alerts.',
    panelTitle: 'Working Capital Health',
    cards: [
      {
        title: 'Receivable Aging Watch',
        subtitle: 'Surface 45+ day overdue invoices before bad debt',
        iconType: 'eye',
      },
      {
        title: 'Dead Stock Rebalancing',
        subtitle: 'Move non-moving inventory to high-velocity depots',
        iconType: 'chart',
      },
      {
        title: 'Automated Credit Guardrails',
        subtitle: 'Pause dispatch when distributor limits breach',
        iconType: 'gear',
      },
      {
        title: 'Collection Priority Queue',
        subtitle: 'Rank daily follow-ups by cash recovery impact',
        iconType: 'bell',
      },
    ],
  },
  {
    id: 'control',
    title: 'Control',
    description:
      'Track field activities, approvals, workflows and distributor performance without constant follow-ups.',
    panelTitle: 'Business Visibility',
    cards: [
      {
        title: 'Real-Time Visibility',
        subtitle: 'See what is happening as it happens',
        iconType: 'eye',
      },
      {
        title: 'Actionable Insights',
        subtitle: 'Turn scattered data into clear priorities',
        iconType: 'chart',
      },
      {
        title: 'Automation that works',
        subtitle: 'Reduce manual work and follow-ups',
        iconType: 'gear',
      },
      {
        title: 'Clear Business Signals',
        subtitle: 'Know what needs attention first',
        iconType: 'bell',
      },
    ],
  },
];

export const TESTIMONIALS: TestimonialItem[] = [
  {
    id: 'velqor',
    quote: 'Branch margin leaks and overdue dealers surface at 8 AM automatically.',
    author: 'Rajeshwari Kulkarni',
    initials: 'RK',
    role: 'Director of Operations',
    company: 'Velqor Supply',
    productTag: 'insights',
    outcome: '14 hrs/week saved',
  },
  {
    id: 'drayton',
    quote: 'Geo-verified check-ins lifted dormant dealer coverage in six weeks.',
    author: 'Siddharth Bansal',
    initials: 'SB',
    role: 'VP Sales & Distribution',
    company: 'Drayton Pipes',
    productTag: 'onfield',
    outcome: '+31% beat coverage',
  },
  {
    id: 'solvera',
    quote: 'Credit overrides and scheme approvals moved from email threads to minutes.',
    author: 'Meenakshi Iyer',
    initials: 'MI',
    role: 'Head of Finance & Credit',
    company: 'Solvera Pure Dairy',
    productTag: 'workflow',
    outcome: '4x faster approvals',
  },
  {
    id: 'krovia',
    quote: 'Live closing stock across 380 distributors cut claim disputes overnight.',
    author: 'Harshvardhan Joshi',
    initials: 'HJ',
    role: 'National Channel Lead',
    company: 'Krovia Consumer',
    productTag: 'dms',
    outcome: '99.4% channel sync',
  },
];

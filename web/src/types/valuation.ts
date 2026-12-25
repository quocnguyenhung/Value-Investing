import type { CompanyType, Exchange } from '@/types/bctc';

export type ValuationSectorArchetype =
  | 'consumer_tech_retail'
  | 'industrial_materials'
  | 'utilities_infra'
  | 'financial'
  | 'real_estate_holding';

export type ValuationMethodId =
  | 'dcf'
  | 'ddm'
  | 'pe'
  | 'pb_roe'
  | 'ev_ebitda'
  | 'ev_ebit'
  | 'fcf_yield'
  | 'rnav'
  | 'ncav';

export interface ValuationBSRaw {
  p: string;              // Kỳ BCTC (VD: "2026-Q3" hoặc "2025")
  tt99: boolean;          // Áp dụng Thông tư 99/2025/TT-BTC
  c: number | null;       // Mã 110: Tiền & tương đương tiền (triệu VNĐ)
  htm: number | null;     // Mã 123 ròng: ĐT nắm giữ đến ngày đáo hạn NH (đã trừ 11457)
  htmProv: number | null; // 11457 (TT99): Dự phòng HTM NH (nếu có, số âm)
  ca: number | null;      // Mã 100: Tài sản ngắn hạn
  inv: number | null;     // Mã 140: Hàng tồn kho
  ip: number | null;      // Mã 230: Bất động sản đầu tư
  cip: number | null;     // Mã 242: Chi phí XDCB dở dang
  assoc: number | null;   // Mã 252: Đầu tư công ty liên kết, liên doanh
  ta: number | null;      // Mã 270: Tổng tài sản
  tl: number | null;      // Mã 300: Tổng nợ phải trả
  sd: number | null;      // Mã 321 (TT99) / 320 (TT200): Vay ngắn hạn
  ld: number | null;      // Mã 339 (TT99) / 338 (TT200): Vay dài hạn
  eq: number | null;      // Mã 400: Vốn chủ sở hữu
  pref: number | null;    // Mã 411b: Cổ phiếu ưu đãi
  treas: number | null;   // Mã 415: Cổ phiếu quỹ
  nci: number | null;     // Mã 429: Lợi ích cổ đông không kiểm soát
  gw: number | null;      // Mã 269: Lợi thế thương mại
  gwNote: boolean;        // True nếu Goodwill 2026 được nội suy từ 12680 (TSDH khác)
}

export interface ValuationTTMRaw {
  isLbl: string;        // VD: "TTM (2025-Q4–2026-Q3)" hoặc "Năm 2025"
  cfLbl: string;
  isQ: boolean;         // True nếu KQKD cộng dồn 4 quý
  cfQ: boolean;         // True nếu LCTT cộng dồn 4 quý
  rev: number | null;   // Mã 10: Doanh thu thuần (triệu VNĐ)
  gp: number | null;    // Mã 20: Lợi nhuận gộp
  fin?: number | null;  // Mã 21: Doanh thu hoạt động tài chính (lãi tiền gửi / cổ tức...)
  int: number | null;   // Mã 24 (TT99) / 23 (TT200): Chi phí đi vay / lãi vay
  oth: number | null;   // Mã 40 (+ 24000 TT99): Lợi nhuận khác / bất thường
  ebt: number | null;   // Mã 50: Lợi nhuận trước thuế
  tax: number | null;   // Mã 51+52: Chi phí thuế TNDN
  np: number | null;    // Mã 60: LNST
  npm: number | null;   // Mã 61: LNST cổ đông công ty mẹ
  dep: number | null;   // Mã 02 LCTT: Khấu hao TSCĐ & BĐSĐT
  wc: number | null;    // ΔVốn lưu động trên LCTT (âm = tăng VLĐ / chi tiền)
  cfo: number | null;   // Mã 20 LCTT: CFO
  cap: number | null;   // |Mã 21 LCTT|: CapEx (dương)
  div: number | null;   // |Mã 36 LCTT|: Cổ tức tiền mặt đã trả (dương)
}

export interface ValuationHistoryRaw {
  div3y: number | null;       // TB cổ tức tiền mặt 3 năm gần nhất (triệu VNĐ)
  divLY: number | null;       // Cổ tức tiền mặt năm tài chính gần nhất
  roe5y: number | null;       // ROE công ty mẹ TB 5 năm (%)
  gYrs?: number;              // Số năm thực tế tính CAGR (VD: 5 hoặc 3 nếu DN mới lên sàn)
  revG5: number | null;       // CAGR Doanh thu (theo gYrs năm) (%)
  npmG5: number | null;       // CAGR LNST mẹ 5 năm (%)
  peMed: number | null;       // Trung vị P/E lịch sử 5-8 năm
  pbMed: number | null;       // Trung vị P/B lịch sử 5-8 năm
  evEbitdaMed: number | null; // Trung vị EV/EBITDA lịch sử
  evEbitMed: number | null;   // Trung vị EV/EBIT lịch sử
  loss3: number;              // Số năm lỗ trong 3 năm gần nhất
}

export interface ValuationTickerRaw {
  t: string;
  n: string;
  fn: string;
  ex: Exchange;
  ind: string;
  indd: string;
  icb: string;
  ct: CompanyType;
  p: number | null;  // Thị giá đóng cửa mới nhất (VNĐ)
  sh: number | null; // Số cổ phiếu đang lưu hành (N)
  mc: number | null; // Vốn hóa (triệu VNĐ)
  bs: ValuationBSRaw;
  ttm: ValuationTTMRaw;
  h: ValuationHistoryRaw;
}

export interface IndustryBenchmark {
  count: number;
  pe: number | null;
  pb: number | null;
  evEbitda: number | null;
  evEbit: number | null;
  roe: number | null;
}

export interface ValuationDataset {
  generated_at: string;
  price_date: string | null;
  unit: 'million_vnd';
  price_unit: 'vnd';
  total_tickers: number;
  priced_count: number;
  tt99_count: number;
  indBenchmarks: Record<string, IndustryBenchmark>;
  items: ValuationTickerRaw[];
}

export type DcfCashFlowMode = 'fcf' | 'owner_earnings' | 'fcff';
export type DdmBaseMode = 'avg3y' | 'ttm' | 'last_year' | 'custom';

export interface RnavAdjustmentItem {
  id: string;
  label: string;
  code: string;
  bookValueB: number;   // Tỷ VNĐ
  marketValueB: number; // Tỷ VNĐ
}

export interface ValuationAssumptions {
  // Thị trường (có thể sửa tay để mô phỏng)
  priceVnd: number;
  shares: number;
  // 1. DCF
  dcfMode: DcfCashFlowMode;
  dcfGrowth5Y: number;     // %/năm (VD: 10)
  dcfTerminalG: number;    // %/năm (VD: 3.5)
  dcfDiscountR: number;    // %/năm (VD: 13 cho FCFE, 11 cho WACC FCFF)
  dcfCustomCf0B: number | null; // Tỷ VNĐ nếu muốn tự nhập dòng tiền gốc
  // 2. DDM
  ddmMode: DdmBaseMode;
  ddmCustomD0: number;     // VNĐ/cp
  ddmGrowth: number;       // %/năm (VD: 4)
  ddmDiscountR: number;    // %/năm (VD: 12)
  // 3. P/E & PEG
  peStripExtraordinary: boolean;
  peBonusFundPct: number;  // % trích quỹ khen thưởng phúc lợi (0..15)
  peExpectedGrowth: number; // % tăng trưởng EPS kỳ vọng
  peTargetMultiple: number;
  // 4. P/B gắn với ROE
  pbSustainableRoe: number; // %
  pbGrowth: number;         // %
  pbCostOfEquity: number;   // %
  // 5. EV/EBITDA & EV/EBIT
  targetEvEbitda: number;
  targetEvEbit: number;
  evExcludeFinIncome: boolean; // Loại DTTC (Mã 21) khỏi EBIT tránh đếm trùng tiền gửi đã trừ khỏi EV
  // 6. FCF Yield
  depositRatePct: number;     // Lãi suất tiết kiệm 12T tham chiếu (%)
  targetFcfYieldPct: number;  // FCF Yield mục tiêu (%)
  fcfYieldUseOwnerEarnings: boolean;
  // 7. RNAV
  rnavItems: RnavAdjustmentItem[];
  rnavTaxPct: number;          // 20%
  rnavDelayDiscountPct: number; // 0..35% chiết khấu tiến độ
  // Reverse DCF, Expected Return & Margin of Safety
  reverseDcfYears: 5 | 10;
  expectedReturnHorizon: 3 | 5; // Khung nắm giữ quy đổi lợi nhuận kỳ vọng %/năm cho bội số & RNAV
  marginOfSafetyPct: number;   // 20..50%
  selectedMethods: ValuationMethodId[];
}

export interface SectorArchetypeProfile {
  id: ValuationSectorArchetype;
  title: string;
  examples: string;
  primaryMethods: ValuationMethodId[];
  crossCheckMethods: ValuationMethodId[];
  primaryLabel: string;
  crossCheckLabel: string;
  whyPrimary: string;
  whyCrossCheck: string;
  whyNotOthers: string;
  checklist: string[];
  trapNote: string;
  defaultMosPct: number;
  badgeClass: string;
}

export interface ValuationBaseMetrics {
  priceVnd: number;
  shares: number;
  marketCapB: number;
  totalDebtB: number;
  cashAndHtmB: number;
  netDebtB: number;
  nciB: number;
  parentEquityB: number;
  evB: number;
  bvps: number | null;
  effectiveTaxRate: number;
  ebitB: number | null;
  ebitdaB: number | null;
  fcfB: number | null;
  ownerEarningsB: number | null;
  fcffB: number | null;
  epsTtm: number | null;
  currentPE: number | null;
  currentPB: number | null;
  currentEvEbitda: number | null;
  currentEvEbit: number | null;
  roeTtmPct: number | null;
  fcfYieldMcPct: number | null;
  fcfYieldEvPct: number | null;
  oeYieldMcPct: number | null;
  dividendYieldPct: number | null;
  ncavB: number | null;
  ncavPerShare: number | null;
  grahamBuyPrice: number | null;
  priceToNcav: number | null;
}

export interface DcfResult {
  valid: boolean;
  reason?: string;
  cf0B: number | null;
  projections: Array<{ year: number; cfB: number; pvB: number }>;
  pvExplicitB: number;
  terminalValueB: number;
  pvTerminalB: number;
  tvSharePct: number;
  enterpriseOrTotalB: number;
  equityValueB: number;
  fairPrice: number | null;
  sensitivity: {
    gValues: number[];
    rValues: number[];
    matrix: Array<Array<number | null>>;
  };
}

export interface ReverseDcfResult {
  valid: boolean;
  reason?: string;
  cf0B: number | null;
  targetValueB: number;
  impliedGrowthPct: number | null;
  status: 'attractive' | 'reasonable' | 'demanding' | 'extreme' | 'na';
  verdict: string;
}

export interface ValuationMethodSummary {
  id: ValuationMethodId;
  group: 'intrinsic' | 'relative' | 'asset';
  label: string;
  shortLabel: string;
  fairPrice: number | null;
  upsidePct: number | null;
  /** Lợi nhuận kỳ vọng quy đổi %/năm nếu mua ở thị giá hiện tại */
  expectedAnnualReturnPct: number | null;
  expectedReturnNote?: string;
  applicable: boolean;
  isPrimary: boolean;
  isCrossCheck: boolean;
  detail: string;
}

export interface FullValuationResult {
  base: ValuationBaseMetrics;
  archetype: SectorArchetypeProfile;
  dcf: DcfResult & {
    impliedIrrPct: number | null;
  };
  ddm: {
    valid: boolean;
    reason?: string;
    d0: number;
    fairPrice: number | null;
    currentYieldPct: number | null;
  };
  pePeg: {
    adjustedEps: number | null;
    forwardEps: number | null;
    currentPE: number | null;
    peg: number | null;
    pegZone: 'attractive' | 'fair' | 'expensive' | 'na';
    fairPrice: number | null;
  };
  pbRoe: {
    bvps: number | null;
    currentPB: number | null;
    fairPB: number | null;
    fairPrice: number | null;
    reason?: string;
    warning?: string;
  };
  evMultiples: {
    evB: number;
    finIncomeB: number;
    ebitdaB: number | null;
    ebitB: number | null;
    currentEvEbitda: number | null;
    currentEvEbit: number | null;
    targetEvFromEbitdaB: number | null;
    targetEvFromEbitB: number | null;
    fairPriceEbitda: number | null;
    fairPriceEbit: number | null;
  };
  fcfYield: {
    activeCfB: number | null;
    yieldMcPct: number | null;
    yieldEvPct: number | null;
    pToFcf: number | null;
    spreadVsDepositPp: number | null;
    fairPrice: number | null;
    zone: 'attractive' | 'fair' | 'low' | 'na';
  };
  rnav: {
    parentEquityB: number;
    totalBookSelectedB: number;
    totalMarketSelectedB: number;
    surplusB: number;
    citTaxB: number;
    rnavGrossB: number;
    rnavNetB: number;
    fairPrice: number | null;
    discountToNavPct: number | null;
  };
  ncav: {
    ncavB: number | null;
    ncavPerShare: number | null;
    grahamBuyPrice: number | null;
    priceToNcav: number | null;
    isCigarButt: boolean;
    qualityWarning: string | null;
  };
  reverseDcf: ReverseDcfResult;
  methods: ValuationMethodSummary[];
  composite: {
    count: number;
    minPrice: number | null;
    medianPrice: number | null;
    maxPrice: number | null;
    buyZoneLow: number | null;
    buyZoneMid: number | null;
    buyZoneHigh: number | null;
    upsideMidPct: number | null;
    currentMosPct: number | null;
    /** Trung vị lợi nhuận kỳ vọng %/năm từ các phương pháp đang chọn */
    expectedAnnualReturnPct: number | null;
    verdict: 'undervalued' | 'fair' | 'overvalued' | 'na';
    verdictLabel: string;
  };
}

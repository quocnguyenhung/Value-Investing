import type { CompanyType, Exchange } from '@/types/bctc';

export type HorizonYears = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;

export type MetricRating = 'excellent' | 'pass' | 'watch' | 'red_flag' | 'na';

export type IndustryExceptionType = 'none' | 'financial' | 'real_estate_construction' | 'retail_distribution';

export type CriterionGroupId = 'balance_sheet' | 'income_statement' | 'cash_flow' | 'composite';

export type CriterionId =
  | 'net_debt_years'
  | 'ar_inv_vs_rev'
  | 'goodwill_pct'
  | 'gross_margin'
  | 'sga_to_gp'
  | 'interest_to_ebit'
  | 'net_margin'
  | 'cfo_to_ni'
  | 'capex_to_ni'
  | 'fcf_to_ni'
  | 'roic'
  | 'roe_safe'
  | 'one_dollar';

export interface ScreenerFieldArrays {
  c: Array<number | null>;     // Mã 110: Tiền & TĐT
  htm: Array<number | null>;   // Mã 123: ĐT nắm giữ đến ngày đáo hạn ngắn hạn
  ca?: Array<number | null>;   // Mã 100: Tài sản ngắn hạn (NCAV)
  ar: Array<number | null>;    // Mã 131: Phải thu KH ngắn hạn
  inv: Array<number | null>;   // Mã 140: Hàng tồn kho
  ap?: Array<number | null>;   // Mã 311: Phải trả người bán (CCC = DSO + DIO - DPO)
  intg: Array<number | null>;  // Mã 227: TSCĐ vô hình
  gw: Array<number | null>;    // Mã 269: Lợi thế thương mại
  ltf?: Array<number | null>;  // Mã 250 - 252: ĐTTC dài hạn phi liên kết ròng
  tl?: Array<number | null>;   // Mã 300: Tổng nợ phải trả (NCAV & NNWC)
  sd: Array<number | null>;    // Mã 321 (TT99) / 320 (TT200): Vay ngắn hạn
  ld: Array<number | null>;    // Mã 339 (TT99) / 338 (TT200): Vay dài hạn
  adv: Array<number | null>;   // Mã 312: Người mua trả tiền trước ngắn hạn
  eq: Array<number | null>;    // Mã 400: Vốn chủ sở hữu
  cc?: Array<number | null>;   // Mã 411a: Vốn góp chủ sở hữu (đo pha loãng CP)
  pref?: Array<number | null>; // Mã 411b: Cổ phiếu ưu đãi
  nci?: Array<number | null>;  // Mã 429: Lợi ích cổ đông không kiểm soát
  ta: Array<number | null>;    // Mã 270: Tổng tài sản
  rev: Array<number | null>;   // Mã 10: Doanh thu thuần
  cogs: Array<number | null>;  // Mã 11: Giá vốn hàng bán
  gp: Array<number | null>;    // Mã 20: Lợi nhuận gộp
  fin: Array<number | null>;   // Mã 21: Doanh thu tài chính
  int: Array<number | null>;   // Mã 24 (TT99) / 23 (TT200): Chi phí lãi vay
  sga: Array<number | null>;   // Mã 25+26: CP bán hàng + QLDN
  assInc?: Array<number | null>; // Mã 24/24b: Lãi/lỗ trong công ty liên doanh, liên kết
  oth: Array<number | null>;   // Mã 40: Lợi nhuận khác
  ebt: Array<number | null>;   // Mã 50: LNTT
  tax: Array<number | null>;   // Mã 51+52: Chi phí thuế TNDN
  np: Array<number | null>;    // Mã 60: LNST
  npm: Array<number | null>;   // Mã 61: LNST cổ đông công ty mẹ
  dep: Array<number | null>;   // Mã 02 LCTT: Khấu hao TSCĐ
  wc: Array<number | null>;    // Thay đổi vốn lưu động trên LCTT
  cfo: Array<number | null>;   // Mã 20 LCTT: CFO
  cap: Array<number | null>;   // |Mã 21 LCTT|: CapEx (dương)
  iss?: Array<number | null>;  // Mã 31 LCTT: Tiền thu phát hành CP / tăng vốn
  buy?: Array<number | null>;  // |Mã 32 LCTT|: Mua lại CP quỹ / trả vốn góp
  div: Array<number | null>;   // |Mã 36 LCTT|: Cổ tức tiền mặt (dương)
}

export interface ScreenerQuickValuation {
  pe: number | null;
  pb: number | null;
  evEbit: number | null;
  fcfY: number | null;
  divY: number | null;
  pNcav: number | null;
  pNnwc: number | null;
  evNeg: boolean;
}

export interface BankMetricsRaw {
  nim: number | null;
  cir: number | null;
  npl: number | null;
  llr: number | null;
  overdue: number | null;
  ldr: number | null;
  eqToTa: number | null;
  roa: number | null;
  roe: number | null;
  creditCost: number | null;
  loanGrowth: number | null;
  niiShare: number | null;
  pe?: number | null;
  pb?: number | null;
}

export interface ScreenerTickerRaw {
  t: string;            // ticker
  n: string;            // short_name
  fn: string;           // full name
  ex: Exchange;
  ind: string;          // industry
  indd: string;         // industry_detail
  icb: string;          // icb_code
  ct: CompanyType;      // company_type
  y: number[];          // descending fiscal years e.g. [2025, 2024, ..., 2018]
  f: ScreenerFieldArrays;
  mc: Record<string, number>; // year -> market cap in million VND, plus "latest"
  p?: number | null;          // Thị giá đóng cửa mới nhất (VNĐ)
  sh?: number | null;         // Số CP đang lưu hành
  adtv?: number | null;       // Thanh khoản khớp lệnh TB 20 phiên (triệu VNĐ/phiên)
  qv?: ScreenerQuickValuation;
  bk?: BankMetricsRaw;
}

export interface ScreenerDataset {
  generated_at: string;
  market_cap_date: string | null;
  unit: 'million_vnd';
  total_tickers: number;
  corp_count: number;
  max_years_available: number;
  items: ScreenerTickerRaw[];
}

export interface CriterionEvaluation {
  id: CriterionId;
  horizonRequested: HorizonYears;
  yearsUsed: number;
  yearRangeLabel: string;
  value: number | null;
  displayValue: string;
  subLabel?: string;
  rating: MetricRating;
  note?: string;
  redFlagReason?: string;
  exceptionApplied?: boolean;
  /** Chuỗi giá trị theo từng năm (cũ -> mới) cho sparkline & bảng chi tiết */
  series: Array<{ year: number; value: number | null }>;
}

export interface ExtraDetails {
  latestYear: number | null;
  latestMarketCapB: number | null; // Tỷ VNĐ
  latestRevenueB: number | null;
  latestNetProfitB: number | null;
  latestEquityB: number | null;
  latestNetDebtB: number | null;
  isNetCash: boolean;
  // Chi tiết mở rộng cho từng tiêu chí
  arToRevLatest: number | null;
  invToRevLatest: number | null;
  arInvRatioChangePp: number | null;
  arInvRedFlagStreak: number;
  goodwillLatestPct: number | null;
  goodwillDeltaPp: number | null;
  grossMarginSpreadPp: number | null;
  grossMarginDeclineStreak: number;
  icr: number | null; // EBIT / Interest
  coreProfitRatio: number | null;
  finIncomeToEbt: number | null;
  ownerEarningsToNi: number | null;
  ownerEarningsSumB: number | null;
  fcfSumB: number | null;
  fcfNegYears: number;
  fcfNegStreak: number;
  roicNegativeIC: boolean;
  debtToEquityLatest: number | null;
  debtToEquityAvg: number | null;
  rontaAvg: number | null;
  oneDollarRetainedB: number | null;
  oneDollarDeltaMcB: number | null;
  oneDollarFullPayout: boolean;
  oneDollarStartYear: number | null;
  oneDollarEndYear: number | null;
  oneDollarEquityIssuedB: number | null; // Tổng tiền thu phát hành CP (Mã 31) đã trừ khỏi ΔVốn hóa
  // Tăng trưởng, Pha loãng, Cổ tức & Định giá nhanh (nối /screener <-> /valuation)
  revCagrPct: number | null;             // CAGR Doanh thu 5N (hoặc max sẵn có)
  npmCagrPct: number | null;             // CAGR LNST mẹ 5N
  shareDilutionCagrPct: number | null;   // CAGR Vốn góp (14110) 5N - phát hiện in giấy/ESOP
  profitableYearsCount: number;          // Số năm LNST mẹ > 0 trong khung 5N gần nhất
  profitableYearsTotal: number;
  divConsecutiveYears: number;           // Số năm trả cổ tức tiền mặt liên tục gần nhất
  divPayoutToFcfPct: number | null;      // ΣCổ tức / ΣFCF (5N) - kiểm tra cổ tức bền vững
  adtv20B: number | null;                // Thanh khoản khớp lệnh TB 20 phiên (tỷ VNĐ/phiên)
  peTtm: number | null;
  pbLatest: number | null;
  evEbitTtm: number | null;
  fcfYieldPct: number | null;
  divYieldPct: number | null;
  priceToNcav: number | null;
  priceToNnwc: number | null;            // Klarman NNWC (Tiền + HTM + 75% PT + 50% HTK - Tổng nợ)
  isEvNegative: boolean;                 // EV <= 0 (Tiền mặt ròng > Vốn hóa)
  // Ngoại lệ ngành
  buyerPrepaymentB: number | null;       // Mã 312 (BĐS & Xây dựng)
  buyerPrepaymentToRev: number | null;   // Mã 312 / Doanh thu
  shortDebtToCash: number | null;        // Nợ vay ngắn hạn / Tiền mặt (BĐS)
  inventoryTurnover: number | null;      // Vòng quay HTK (Bán lẻ & Phân phối)
  cccDays: number | null;                // Chu kỳ chuyển đổi tiền mặt DSO + DIO - DPO (ngày)
}

export interface EvaluatedStock {
  raw: ScreenerTickerRaw;
  exceptionType: IndustryExceptionType;
  availableYears: number;
  metrics: Record<CriterionId, CriterionEvaluation>;
  extra: ExtraDetails;
  excellentCount: number;
  passCount: number;
  watchCount: number;
  redFlagCount: number;
  naCount: number;
  moatScore: number; // 0..100
}

export interface CriterionFilterRule {
  enabled: boolean;
  horizon: HorizonYears;
  /** Ngưỡng chính (min cho higher_better, max cho lower_better) */
  threshold: number;
  /** Có loại trừ mã thiếu dữ liệu (N/A) cho tiêu chí này hay không */
  excludeNA: boolean;
  /** Tuỳ chọn phụ theo từng tiêu chí */
  maxSpreadPp?: number | null;       // cho gross_margin (độ ổn định biên gộp)
  minCoreProfitPct?: number | null;  // cho net_margin (% lợi nhuận lõi)
  maxDebtToEquity?: number | null;   // cho roe_safe (Nợ vay / VCSH)
  minRontaPct?: number | null;       // cho roe_safe (RONTA %)
  blockRedFlagTrend?: boolean;       // chặn cờ đỏ xu hướng (tồn kho/phải thu 2+ năm, biên gộp giảm 3+ năm, FCF âm nhiều năm)
}

export interface ScreenerFilterState {
  search: string;
  exchange: 'ALL' | 'HOSE' | 'HNX' | 'UPCOM';
  industry: string;
  /** 'standard' = chuẩn riêng từng chỉ tiêu; 1..10 = đồng bộ tất cả về N năm */
  globalHorizonMode: 'standard' | HorizonYears;
  minYearsRequired: number; // 1..10 (mặc định 5)
  minMarketCapB: number | null; // Tỷ VNĐ tối thiểu
  minRevenueB: number | null;   // Doanh thu năm gần nhất tối thiểu (Tỷ VNĐ)
  excludeFinancials: boolean;   // Mặc định true (NH, CK, BH)
  excludeRealEstate: boolean;   // Mặc định false (có badge ngoại lệ)
  applyRetailGrossMarginException: boolean; // Mặc định true (không loại bán lẻ vì biên gộp < 20%)
  maxRedFlagsAllowed: number | null; // VD: 0 = loại mọi mã có cờ đỏ
  minExcellentCount: number | null;
  // Bộ lọc nâng cao: Con hào x Định giá, Thanh khoản, Tăng trưởng, Cổ tức, Klarman Special Situations & Watchlist
  onlyWatchlist: boolean;
  minAdtv20B: number | null;         // Thanh khoản tối thiểu (tỷ VNĐ/phiên)
  maxPE: number | null;
  maxPB: number | null;
  maxEvEbit: number | null;
  minFcfYieldPct: number | null;
  minDivYieldPct: number | null;
  maxPriceToNnwc: number | null;     // VD: 1.0 hoặc 0.8 (Net-Net Klarman)
  onlyEvNegative: boolean;           // Tiền ròng > Vốn hóa (EV <= 0)
  minRevCagrPct: number | null;
  minNpmCagrPct: number | null;
  maxShareDilutionPct: number | null; // Chặn pha loãng quá X%/năm
  onlyProfitable5Y: boolean;          // Không lỗ năm nào trong 5 năm gần nhất
  minDivConsecutiveYears: number | null;
  maxDivPayoutToFcfPct: number | null; // Cổ tức <= X% FCF
  minBuyerPrepaymentToRev: number | null; // Ngoại lệ BĐS: Mã 312 / DT >= X%
  maxCccDays: number | null;              // Ngoại lệ Bán lẻ: CCC <= X ngày
  rules: Record<CriterionId, CriterionFilterRule>;
}

export interface CriterionMeta {
  id: CriterionId;
  order: number;
  group: CriterionGroupId;
  shortName: string;
  name: string;
  tt200Formula: string;
  direction: 'higher_better' | 'lower_better';
  unit: string;
  defaultHorizon: HorizonYears;
  recommendedHorizonLabel: string;
  excellentLabel: string;
  passLabel: string;
  redFlagLabel: string;
  excellentThreshold: number;
  passThreshold: number;
  redFlagThreshold: number;
  step: number;
}

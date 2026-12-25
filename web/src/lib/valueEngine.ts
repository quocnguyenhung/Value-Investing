import type {
  CriterionEvaluation,
  CriterionFilterRule,
  CriterionGroupId,
  CriterionId,
  CriterionMeta,
  EvaluatedStock,
  ExtraDetails,
  HorizonYears,
  IndustryExceptionType,
  MetricRating,
  ScreenerFilterState,
  ScreenerTickerRaw,
} from '@/types/screener';

export const CRITERION_GROUPS: Array<{
  id: CriterionGroupId;
  badge: string;
  title: string;
  subtitle: string;
}> = [
  {
    id: 'balance_sheet',
    badge: 'Nhóm 1',
    title: 'Báo cáo Tình hình Tài chính (CĐKT)',
    subtitle: 'Kiểm tra độ an toàn tài chính và chất lượng tài sản (TT99/2025 & TT200)',
  },
  {
    id: 'income_statement',
    badge: 'Nhóm 2',
    title: 'Báo cáo Kết quả Kinh doanh',
    subtitle: 'Kiểm tra quyền lực định giá và kỷ luật chi phí',
  },
  {
    id: 'cash_flow',
    badge: 'Nhóm 3',
    title: 'Báo cáo Lưu chuyển Tiền tệ',
    subtitle: 'Kiểm tra tiền thật, độ nhẹ vốn và dòng tiền tự do',
  },
  {
    id: 'composite',
    badge: 'Nhóm 4',
    title: 'Chỉ số Tổng hợp',
    subtitle: 'Đo sức mạnh cỗ máy sinh lời & năng lực phân bổ vốn',
  },
];

export const CRITERIA_META: CriterionMeta[] = [
  // Nhóm 1
  {
    id: 'net_debt_years',
    order: 1,
    group: 'balance_sheet',
    shortName: 'Nợ ròng / LN',
    name: 'Số năm trả hết nợ vay ròng',
    tt200Formula: '((Mã 321+339 TT99 / 320+338 TT200) - (110+123)) / TB Mã 61',
    direction: 'lower_better',
    unit: 'năm',
    defaultHorizon: 5,
    recommendedHorizonLabel: '5-10 năm',
    excellentLabel: '< 0 (Net Cash)',
    passLabel: '≤ 4 năm',
    redFlagLabel: '> 5 năm',
    excellentThreshold: 0,
    passThreshold: 4,
    redFlagThreshold: 5,
    step: 0.5,
  },
  {
    id: 'ar_inv_vs_rev',
    order: 2,
    group: 'balance_sheet',
    shortName: 'Phải thu & HTK',
    name: 'Tốc độ tăng Phải thu & HTK vs. Doanh thu',
    tt200Formula: 'Tỷ số phình to (Mã 131, 140 / Mã 10) qua N năm',
    direction: 'lower_better',
    unit: '×',
    defaultHorizon: 5,
    recommendedHorizonLabel: '3-5 năm',
    excellentLabel: '≤ 1,0× (Giảm tỷ trọng)',
    passLabel: '≤ 1,15×',
    redFlagLabel: '≥ 1,5× (2-3N liên tiếp)',
    excellentThreshold: 1.0,
    passThreshold: 1.15,
    redFlagThreshold: 1.5,
    step: 0.05,
  },
  {
    id: 'goodwill_pct',
    order: 3,
    group: 'balance_sheet',
    shortName: 'Goodwill / VCSH',
    name: 'Tỷ trọng Lợi thế thương mại',
    tt200Formula: 'Mã 269 / Mã 400 × 100%',
    direction: 'lower_better',
    unit: '%',
    defaultHorizon: 5,
    recommendedHorizonLabel: '5 năm',
    excellentLabel: '0%',
    passLabel: '≤ 15%',
    redFlagLabel: '> 30%',
    excellentThreshold: 0.5,
    passThreshold: 15,
    redFlagThreshold: 30,
    step: 1,
  },
  // Nhóm 2
  {
    id: 'gross_margin',
    order: 4,
    group: 'income_statement',
    shortName: 'Biên LN gộp',
    name: 'Biên lợi nhuận gộp',
    tt200Formula: 'Mã 20 / Mã 10 × 100%',
    direction: 'higher_better',
    unit: '%',
    defaultHorizon: 7,
    recommendedHorizonLabel: '7-10 năm',
    excellentLabel: '≥ 40% (ổn định)',
    passLabel: '25% - 40%',
    redFlagLabel: '< 20% hoặc giảm đều',
    excellentThreshold: 40,
    passThreshold: 25,
    redFlagThreshold: 20,
    step: 1,
  },
  {
    id: 'sga_to_gp',
    order: 5,
    group: 'income_statement',
    shortName: 'SG&A / LN gộp',
    name: 'Chi phí BH & QLDN trên Lợi nhuận gộp',
    tt200Formula: 'Σ(Mã 25 + 26) / ΣMã 20 × 100%',
    direction: 'lower_better',
    unit: '%',
    defaultHorizon: 5,
    recommendedHorizonLabel: '5-10 năm',
    excellentLabel: '< 30%',
    passLabel: '30% - 60%',
    redFlagLabel: '> 80% hoặc tăng dần',
    excellentThreshold: 30,
    passThreshold: 60,
    redFlagThreshold: 80,
    step: 5,
  },
  {
    id: 'interest_to_ebit',
    order: 6,
    group: 'income_statement',
    shortName: 'Lãi vay / EBIT',
    name: 'Chi phí Lãi vay trên Lợi nhuận hoạt động',
    tt200Formula: 'ΣMã 24 (TT99) / 23 (TT200) ÷ Σ(Mã 50 + Lãi vay) × 100%',
    direction: 'lower_better',
    unit: '%',
    defaultHorizon: 5,
    recommendedHorizonLabel: '5-10 năm',
    excellentLabel: '< 10% (ICR > 10×)',
    passLabel: '< 15% (ICR > 6,7×)',
    redFlagLabel: '> 30%',
    excellentThreshold: 10,
    passThreshold: 15,
    redFlagThreshold: 30,
    step: 1,
  },
  {
    id: 'net_margin',
    order: 7,
    group: 'income_statement',
    shortName: 'Biên LN ròng',
    name: 'Biên lợi nhuận ròng & Tỷ trọng LN lõi',
    tt200Formula: 'ΣMã 60 / ΣMã 10 & Lõi = (Mã 50 - 40) / Mã 50',
    direction: 'higher_better',
    unit: '%',
    defaultHorizon: 7,
    recommendedHorizonLabel: '7-10 năm',
    excellentLabel: '≥ 20% (Lõi ≥ 85%)',
    passLabel: '10% - 20%',
    redFlagLabel: '< 7% hoặc nhờ lãi khác',
    excellentThreshold: 20,
    passThreshold: 10,
    redFlagThreshold: 7,
    step: 1,
  },
  // Nhóm 3
  {
    id: 'cfo_to_ni',
    order: 8,
    group: 'cash_flow',
    shortName: 'CFO / LNST',
    name: 'Chuyển đổi lợi nhuận thành tiền mặt',
    tt200Formula: 'ΣMã 20 (LCTT) / ΣMã 60 (KQKD)',
    direction: 'higher_better',
    unit: '×',
    defaultHorizon: 5,
    recommendedHorizonLabel: 'Cộng dồn 3-5 năm',
    excellentLabel: '≥ 1,1×',
    passLabel: '≥ 1,0×',
    redFlagLabel: '< 0,8×',
    excellentThreshold: 1.1,
    passThreshold: 1.0,
    redFlagThreshold: 0.8,
    step: 0.05,
  },
  {
    id: 'capex_to_ni',
    order: 9,
    group: 'cash_flow',
    shortName: 'CapEx / LNST',
    name: 'Tỷ lệ Tái đầu tư Tài sản cố định',
    tt200Formula: 'Σ|Mã 21 (LCTT)| / ΣMã 60 × 100%',
    direction: 'lower_better',
    unit: '%',
    defaultHorizon: 5,
    recommendedHorizonLabel: 'Cộng dồn 5-10 năm',
    excellentLabel: '< 25%',
    passLabel: '< 50%',
    redFlagLabel: '> 80%',
    excellentThreshold: 25,
    passThreshold: 50,
    redFlagThreshold: 80,
    step: 5,
  },
  {
    id: 'fcf_to_ni',
    order: 10,
    group: 'cash_flow',
    shortName: 'FCF / LNST',
    name: 'Dòng tiền tự do & Owner Earnings',
    tt200Formula: 'Σ(CFO - |CapEx|) / ΣLNST × 100%',
    direction: 'higher_better',
    unit: '%',
    defaultHorizon: 5,
    recommendedHorizonLabel: '5-10 năm',
    excellentLabel: '≥ 90%',
    passLabel: '≥ 70%',
    redFlagLabel: 'FCF âm nhiều năm',
    excellentThreshold: 90,
    passThreshold: 70,
    redFlagThreshold: 30,
    step: 5,
  },
  // Nhóm 4
  {
    id: 'roic',
    order: 11,
    group: 'composite',
    shortName: 'ROIC',
    name: 'Tỷ suất sinh lời trên vốn đầu tư',
    tt200Formula: 'NOPAT / IC bình quân (VCSH + Nợ - Tiền dư)',
    direction: 'higher_better',
    unit: '%',
    defaultHorizon: 7,
    recommendedHorizonLabel: '7-10 năm',
    excellentLabel: '≥ 20%',
    passLabel: '≥ 15%',
    redFlagLabel: '< 10% hoặc giảm dần',
    excellentThreshold: 20,
    passThreshold: 15,
    redFlagThreshold: 10,
    step: 1,
  },
  {
    id: 'roe_safe',
    order: 12,
    group: 'composite',
    shortName: 'ROE (Nợ thấp)',
    name: 'ROE (kèm điều kiện nợ) & RONTA',
    tt200Formula: 'Mã 61 / (Mã 400 - 429) BQ (Nợ/VCSH ≤ 0,8×) & RONTA',
    direction: 'higher_better',
    unit: '%',
    defaultHorizon: 7,
    recommendedHorizonLabel: '7-10 năm',
    excellentLabel: '≥ 20% (Nợ/VCSH ≤ 0,5×)',
    passLabel: '≥ 15% (Nợ/VCSH ≤ 0,8×)',
    redFlagLabel: '< 10% hoặc nợ quá cao',
    excellentThreshold: 20,
    passThreshold: 15,
    redFlagThreshold: 10,
    step: 1,
  },
  {
    id: 'one_dollar',
    order: 13,
    group: 'composite',
    shortName: 'Quy tắc 1$',
    name: 'Quy tắc 1 đô la (The One-Dollar Premise)',
    tt200Formula: 'ΔVốn hóa / Σ(Mã 61 - |Mã 36 LCTT|)',
    direction: 'higher_better',
    unit: '×',
    defaultHorizon: 5,
    recommendedHorizonLabel: '5-10 năm',
    excellentLabel: '≥ 1,5×',
    passLabel: '≥ 1,0×',
    redFlagLabel: '< 1,0×',
    excellentThreshold: 1.5,
    passThreshold: 1.0,
    redFlagThreshold: 1.0,
    step: 0.1,
  },
];

export const CRITERIA_BY_ID: Record<CriterionId, CriterionMeta> = Object.fromEntries(
  CRITERIA_META.map((m) => [m.id, m])
) as Record<CriterionId, CriterionMeta>;

/** Nhận diện 3 ngoại lệ ngành chuẩn theo ICB & loại hình BCTC */
export function detectIndustryException(raw: ScreenerTickerRaw): IndustryExceptionType {
  if (raw.ct !== 'corp') return 'financial';
  const icb = (raw.icb || '').trim();
  const indLow = `${raw.ind} ${raw.indd}`.toLowerCase();
  if (
    icb.startsWith('86') ||
    icb === '2357' ||
    icb === '3728' ||
    indLow.includes('bất động sản') ||
    indLow.includes('xây dựng công trình')
  ) {
    return 'real_estate_construction';
  }
  if (
    icb.startsWith('53') ||
    icb === '2797' ||
    indLow.includes('dịch vụ bán lẻ') ||
    indLow.includes('bán lẻ')
  ) {
    return 'retail_distribution';
  }
  return 'none';
}

export const EXCEPTION_LABELS: Record<
  IndustryExceptionType,
  { short: string; label: string; badgeClass: string; guidance: string }
> = {
  none: {
    short: 'Chuẩn TT200',
    label: 'Doanh nghiệp phi tài chính chuẩn',
    badgeClass: '',
    guidance: 'Áp dụng trọn vẹn bộ 13 tiêu chí TT200.',
  },
  financial: {
    short: 'Tài chính',
    label: 'Ngoại lệ: Ngân hàng / Chứng khoán / Bảo hiểm',
    badgeClass: 'bg-purple-500/12 text-purple-700 dark:text-purple-300 border-purple-500/30',
    guidance:
      'Cấu trúc BCTC đặc thù (không có giá vốn, tiền gửi là nguyên liệu kinh doanh). Không áp dụng máy móc bộ TT200 - cần soi NIM, CIR, NPL, LLR, CAR và ROE.',
  },
  real_estate_construction: {
    short: 'BĐS / XD',
    label: 'Ngoại lệ: Bất động sản & Xây dựng dự án',
    badgeClass: 'bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/30',
    guidance:
      'Doanh thu ghi nhận cục bộ theo tiến độ bàn giao. Nên cộng dồn 5 năm và soi thêm Người mua trả tiền trước ngắn hạn (Mã 312), cơ cấu nợ trái phiếu & pháp lý quỹ đất.',
  },
  retail_distribution: {
    short: 'Bán lẻ / PP',
    label: 'Ngoại lệ: Bán lẻ quy mô lớn & Phân phối',
    badgeClass: 'bg-cyan-500/12 text-cyan-700 dark:text-cyan-300 border-cyan-500/30',
    guidance:
      'Biên lợi nhuận gộp tự nhiên thấp (10%-20%), không nên vội loại vì ngưỡng 20%-40%. Ưu tiên soi Vòng quay hàng tồn kho nhanh, chiếm dụng vốn nhà cung cấp, ROIC và CFO.',
  },
};

// ---------------- Numeric formatting helpers ----------------

function fmtNum(val: number | null, decimals = 1): string {
  if (val === null || !Number.isFinite(val)) return '-';
  return new Intl.NumberFormat('vi-VN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(val);
}

function fmtPct(val: number | null, decimals = 1): string {
  if (val === null || !Number.isFinite(val)) return '-';
  return `${fmtNum(val, decimals)}%`;
}

function fmtX(val: number | null, decimals = 2): string {
  if (val === null || !Number.isFinite(val)) return '-';
  return `${fmtNum(val, decimals)}×`;
}

function numAt(arr: Array<number | null> | undefined, idx: number): number | null {
  if (!arr || idx < 0 || idx >= arr.length) return null;
  const v = arr[idx];
  return typeof v === 'number' && Number.isFinite(v) ? v : null;
}

function nz(val: number | null): number {
  return val ?? 0;
}

function yearRangeLabel(years: number[], count: number): string {
  if (count <= 0 || years.length === 0) return '-';
  const slice = years.slice(0, Math.min(count, years.length));
  const newest = slice[0];
  const oldest = slice[slice.length - 1];
  return newest === oldest ? `${newest}` : `${oldest}-${newest}`;
}

function countRecentConsecutiveDeclines(chronologicalValues: Array<number | null>): number {
  const valid = chronologicalValues.filter((v): v is number => v !== null);
  let streak = 0;
  for (let i = valid.length - 1; i >= 1; i--) {
    if (valid[i] < valid[i - 1] - 0.15) streak++;
    else break;
  }
  return streak;
}

function countRecentConsecutiveIncreases(chronologicalValues: Array<number | null>): number {
  const valid = chronologicalValues.filter((v): v is number => v !== null);
  let streak = 0;
  for (let i = valid.length - 1; i >= 1; i--) {
    if (valid[i] > valid[i - 1] + 0.5) streak++;
    else break;
  }
  return streak;
}

function maxConsecutive(flags: boolean[]): number {
  let best = 0;
  let cur = 0;
  for (const f of flags) {
    if (f) {
      cur++;
      if (cur > best) best = cur;
    } else {
      cur = 0;
    }
  }
  return best;
}

/** Tính toán đầy đủ 13 tiêu chí đầu tư giá trị cho 1 doanh nghiệp với kỳ hạn tuỳ chỉnh từng tiêu chí */
export function evaluateStock(
  raw: ScreenerTickerRaw,
  horizons: Record<CriterionId, HorizonYears>,
  applyRetailGrossMarginException = true
): EvaluatedStock {
  const exceptionType = detectIndustryException(raw);
  const years = raw.y;
  const f = raw.f;
  const nTotal = years.length;

  // Helpers cho mảng theo năm (index 0 là năm mới nhất)
  const totalDebtAt = (i: number): number | null => {
    const sd = numAt(f.sd, i);
    const ld = numAt(f.ld, i);
    if (sd === null && ld === null) return null;
    return nz(sd) + nz(ld);
  };
  const cashPlusHtmAt = (i: number): number | null => {
    const c = numAt(f.c, i);
    const h = numAt(f.htm, i);
    if (c === null && h === null) return null;
    return nz(c) + nz(h);
  };
  const netDebtAt = (i: number): number | null => {
    const td = totalDebtAt(i);
    const ch = cashPlusHtmAt(i);
    if (td === null && ch === null) return null;
    return nz(td) - nz(ch);
  };
  const ebitAt = (i: number): number | null => {
    const ebt = numAt(f.ebt, i);
    if (ebt === null) return null;
    const intr = nz(numAt(f.int, i));
    return ebt + intr;
  };
  const coreEbitAt = (i: number): number | null => {
    const gp = numAt(f.gp, i);
    const sga = numAt(f.sga, i);
    if (gp !== null && sga !== null) {
      return gp - sga + nz(numAt(f.assInc, i));
    }
    const ebt = numAt(f.ebt, i);
    if (ebt === null) return null;
    return ebt + Math.max(0, nz(numAt(f.int, i))) - Math.max(0, nz(numAt(f.fin, i))) - nz(numAt(f.oth, i));
  };
  const icAt = (i: number): number | null => {
    const eq = numAt(f.eq, i);
    if (eq === null) return null;
    const td = nz(totalDebtAt(i));
    const c110 = nz(numAt(f.c, i));
    const htm123 = nz(numAt(f.htm, i));
    const nonAssocLtf = Math.max(0, nz(numAt(f.ltf, i)));
    const rev = Math.max(0, nz(numAt(f.rev, i)));
    // Tiền mặt vận hành thận trọng: 3% doanh thu; loại cả Tiền gửi HTM & ĐTTC dài hạn phi liên kết để khớp tử số Core NOPAT
    const opCash = Math.min(c110, 0.03 * rev);
    const excessCashAndLtf = htm123 + Math.max(0, c110 - opCash) + nonAssocLtf;
    return eq + td - excessCashAndLtf;
  };
  const ntaAt = (i: number): number | null => {
    const eq = numAt(f.eq, i);
    if (eq === null) return null;
    const intg = nz(numAt(f.intg, i));
    const gw = nz(numAt(f.gw, i));
    return eq - intg - gw;
  };
  const nopatAt = (i: number): number | null => {
    const coreEbit = coreEbitAt(i);
    const ebt = numAt(f.ebt, i);
    const tax = numAt(f.tax, i);
    if (coreEbit === null) return null;
    let t = 0.2;
    if (ebt !== null && ebt > 0 && tax !== null) {
      t = Math.min(0.5, Math.max(0, tax / ebt));
    }
    return coreEbit * (1 - t);
  };

  // Latest snapshot metrics (tỷ VNĐ; dữ liệu lưu theo triệu VNĐ -> chia 1000)
  const latestYear = years[0] ?? null;
  const latestMcRaw = raw.mc?.latest ?? (latestYear ? raw.mc?.[String(latestYear)] : undefined) ?? null;
  const latestMarketCapB = latestMcRaw !== null ? latestMcRaw / 1000 : null;
  const latestRevenueB = numAt(f.rev, 0) !== null ? numAt(f.rev, 0)! / 1000 : null;
  const latestNetProfitB = numAt(f.npm, 0) !== null ? numAt(f.npm, 0)! / 1000 : null;
  const latestEquityB = numAt(f.eq, 0) !== null ? numAt(f.eq, 0)! / 1000 : null;
  const latestNetDebtM = netDebtAt(0);
  const latestNetDebtB = latestNetDebtM !== null ? latestNetDebtM / 1000 : null;
  const isNetCash = latestNetDebtM !== null && latestNetDebtM <= 0;

  // =========================================================================
  // 1. Số năm trả hết nợ vay ròng (Net Debt / Avg Net Income)
  // =========================================================================
  const h1 = horizons.net_debt_years;
  const k1 = Math.min(h1, nTotal);
  const npmVals1 = Array.from({ length: k1 }, (_, i) => numAt(f.npm, i)).filter(
    (v): v is number => v !== null
  );
  const avgNpm1 = npmVals1.length > 0 ? npmVals1.reduce((a, b) => a + b, 0) / npmVals1.length : null;
  const series1: Array<{ year: number; value: number | null }> = [];
  for (let i = k1 - 1; i >= 0; i--) {
    const nd = netDebtAt(i);
    const ni = numAt(f.npm, i);
    let yrVal: number | null = null;
    if (nd !== null && ni !== null && ni > 0) {
      yrVal = nd / ni;
    } else if (nd !== null && nd <= 0) {
      yrVal = 0;
    }
    series1.push({ year: years[i], value: yrVal !== null ? Number(yrVal.toFixed(2)) : null });
  }

  let val1: number | null = null;
  let disp1 = '-';
  let rating1: MetricRating = 'na';
  let sub1: string | undefined;
  let red1: string | undefined;
  if (latestNetDebtM !== null && avgNpm1 !== null) {
    if (avgNpm1 > 0) {
      val1 = latestNetDebtM / avgNpm1;
      disp1 = val1 <= 0 ? `${fmtNum(val1, 1)}N` : `${fmtNum(val1, 1)}N`;
      sub1 = val1 <= 0 ? 'Net Cash' : undefined;
      if (val1 < 0) rating1 = 'excellent';
      else if (val1 <= 4) rating1 = 'pass';
      else if (val1 <= 5) rating1 = 'watch';
      else {
        rating1 = 'red_flag';
        red1 = `Nợ ròng cần ${fmtNum(val1, 1)} năm LN ròng (> 5 năm)`;
      }
    } else {
      if (latestNetDebtM <= 0) {
        val1 = 0;
        disp1 = 'Net Cash';
        sub1 = 'LN TB âm';
        rating1 = 'watch';
      } else {
        val1 = 99;
        disp1 = 'LN âm';
        sub1 = 'Có nợ ròng';
        rating1 = 'red_flag';
        red1 = 'Có nợ vay ròng nhưng LN ròng trung bình âm';
      }
    }
  }
  const eval1: CriterionEvaluation = {
    id: 'net_debt_years',
    horizonRequested: h1,
    yearsUsed: k1,
    yearRangeLabel: yearRangeLabel(years, k1),
    value: val1,
    displayValue: disp1,
    subLabel: sub1,
    rating: rating1,
    redFlagReason: red1,
    series: series1,
  };

  // =========================================================================
  // 2. Tốc độ tăng Khoản phải thu & Hàng tồn kho so với Doanh thu
  // =========================================================================
  const h2 = horizons.ar_inv_vs_rev;
  const k2 = Math.min(h2, nTotal);
  const arRevRatio = (i: number): number | null => {
    const rev = numAt(f.rev, i);
    const ar = numAt(f.ar, i);
    if (rev === null || rev <= 0 || ar === null) return null;
    return (ar / rev) * 100;
  };
  const invRevRatio = (i: number): number | null => {
    const rev = numAt(f.rev, i);
    const inv = numAt(f.inv, i);
    if (rev === null || rev <= 0 || inv === null) return null;
    return (inv / rev) * 100;
  };
  const combRatio = (i: number): number | null => {
    const rev = numAt(f.rev, i);
    if (rev === null || rev <= 0) return null;
    const ar = numAt(f.ar, i);
    const inv = numAt(f.inv, i);
    if (ar === null && inv === null) return null;
    return ((nz(ar) + nz(inv)) / rev) * 100;
  };

  const series2: Array<{ year: number; value: number | null }> = [];
  const yoyRedFlags: boolean[] = [];
  for (let i = k2 - 1; i >= 0; i--) {
    const cr = combRatio(i);
    series2.push({ year: years[i], value: cr !== null ? Number(cr.toFixed(1)) : null });
    // So sánh YoY với năm liền trước (i + 1)
    if (i + 1 < nTotal) {
      const revCur = numAt(f.rev, i);
      const revPrev = numAt(f.rev, i + 1);
      const arCur = numAt(f.ar, i);
      const arPrev = numAt(f.ar, i + 1);
      const invCur = numAt(f.inv, i);
      const invPrev = numAt(f.inv, i + 1);
      let badYear = false;
      if (revCur !== null && revPrev !== null && revPrev > 0 && revCur > 0) {
        const gRev = (revCur - revPrev) / revPrev;
        if (arCur !== null && arPrev !== null && arPrev > 0 && arCur / revCur >= 0.05) {
          const gAr = (arCur - arPrev) / arPrev;
          if ((gRev > 0.03 && gAr >= gRev * 1.5 && gAr > 0.12) || (gRev <= 0.03 && gAr > 0.2)) {
            badYear = true;
          }
        }
        if (invCur !== null && invPrev !== null && invPrev > 0 && invCur / revCur >= 0.05) {
          const gInv = (invCur - invPrev) / invPrev;
          if ((gRev > 0.03 && gInv >= gRev * 1.5 && gInv > 0.12) || (gRev <= 0.03 && gInv > 0.2)) {
            badYear = true;
          }
        }
      }
      yoyRedFlags.push(badYear);
    }
  }

  const arInvRedFlagStreak = maxConsecutive(yoyRedFlags);
  const baseIdx2 = Math.min(k2, nTotal - 1); // năm gốc đầu khung N năm (nếu N=1 -> so với năm trước i=1)
  const arToRevLatest = arRevRatio(0);
  const invToRevLatest = invRevRatio(0);
  const combEnd = combRatio(0);
  const combStart = baseIdx2 > 0 ? combRatio(baseIdx2) : null;
  const arInvRatioChangePp =
    combEnd !== null && combStart !== null ? combEnd - combStart : null;

  let val2: number | null = null;
  let disp2 = '-';
  let rating2: MetricRating = 'na';
  let sub2: string | undefined;
  let red2: string | undefined;

  if (baseIdx2 > 0 && combEnd !== null && combStart !== null) {
    // Tính hệ số phình to tương đối trên khoản có tỷ trọng đáng kể (>= 3% DT)
    const revEnd = numAt(f.rev, 0);
    const revStart = numAt(f.rev, baseIdx2);
    const ratios: number[] = [];
    if (revEnd && revStart && revEnd > 0 && revStart > 0) {
      const arE = numAt(f.ar, 0);
      const arS = numAt(f.ar, baseIdx2);
      if (arE !== null && arS !== null && arS > 0 && arE / revEnd >= 0.03 && arS / revStart >= 0.03) {
        ratios.push((arE / arS) / (revEnd / revStart));
      }
      const invE = numAt(f.inv, 0);
      const invS = numAt(f.inv, baseIdx2);
      if (invE !== null && invS !== null && invS > 0 && invE / revEnd >= 0.03 && invS / revStart >= 0.03) {
        ratios.push((invE / invS) / (revEnd / revStart));
      }
    }
    if (ratios.length > 0) {
      val2 = Math.max(...ratios);
    } else if (combStart > 1) {
      val2 = combEnd / combStart;
    } else {
      val2 = 1.0; // Phải thu và tồn kho đều rất nhỏ (<3% DT)
    }

    disp2 = fmtX(val2, 2);
    sub2 =
      arInvRatioChangePp !== null
        ? `${arInvRatioChangePp >= 0 ? '+' : ''}${fmtNum(arInvRatioChangePp, 1)} đ%`
        : undefined;

    if (arInvRedFlagStreak >= 2 || (val2 >= 1.5 && (arInvRatioChangePp ?? 0) > 5)) {
      rating2 = 'red_flag';
      red2 =
        arInvRedFlagStreak >= 2
          ? `Phải thu/HTK tăng ≥1,5× doanh thu ${arInvRedFlagStreak} năm liên tiếp`
          : `Tỷ trọng Phải thu/HTK phình to ${fmtX(val2, 2)} so với đầu kỳ`;
    } else if (val2 <= 1.0 && (arInvRatioChangePp ?? 0) <= 0.5) {
      rating2 = 'excellent';
    } else if (val2 <= 1.15 || (arInvRatioChangePp ?? 0) <= 4) {
      rating2 = 'pass';
    } else {
      rating2 = 'watch';
    }
  } else if (combEnd !== null) {
    val2 = 1.0;
    disp2 = `${fmtNum(combEnd, 1)}% DT`;
    rating2 = 'watch';
  }

  const eval2: CriterionEvaluation = {
    id: 'ar_inv_vs_rev',
    horizonRequested: h2,
    yearsUsed: k2,
    yearRangeLabel: yearRangeLabel(years, k2),
    value: val2,
    displayValue: disp2,
    subLabel: sub2,
    rating: rating2,
    redFlagReason: red2,
    series: series2,
  };

  // =========================================================================
  // 3. Tỷ trọng Lợi thế thương mại (Goodwill / Equity)
  // =========================================================================
  const h3 = horizons.goodwill_pct;
  const k3 = Math.min(h3, nTotal);
  const series3: Array<{ year: number; value: number | null }> = [];
  const gwVals3: number[] = [];
  for (let i = k3 - 1; i >= 0; i--) {
    const eq = numAt(f.eq, i);
    const gw = numAt(f.gw, i);
    let pct: number | null = null;
    if (eq !== null && eq > 0) {
      pct = (Math.max(0, nz(gw)) / eq) * 100;
      gwVals3.push(pct);
    }
    series3.push({ year: years[i], value: pct !== null ? Number(pct.toFixed(2)) : null });
  }
  const goodwillLatestPct = series3.length > 0 ? series3[series3.length - 1].value : null;
  const goodwillOldestPct = series3.length > 0 ? series3[0].value : null;
  const goodwillDeltaPp =
    goodwillLatestPct !== null && goodwillOldestPct !== null
      ? goodwillLatestPct - goodwillOldestPct
      : null;

  let val3: number | null = null;
  let disp3 = '-';
  let rating3: MetricRating = 'na';
  let sub3: string | undefined;
  let red3: string | undefined;
  if (gwVals3.length > 0) {
    const avg3 = gwVals3.reduce((a, b) => a + b, 0) / gwVals3.length;
    // Dùng giá trị lớn hơn giữa mới nhất và TB N năm để vừa phản ánh kỳ N năm vừa không bỏ sót M&A mới
    val3 = h3 === 1 && goodwillLatestPct !== null ? goodwillLatestPct : avg3;
    disp3 = fmtPct(val3, 1);
    if (goodwillLatestPct !== null && Math.abs(goodwillLatestPct - val3) >= 1) {
      sub3 = `Nay ${fmtPct(goodwillLatestPct, 1)}`;
    }
    const worst = Math.max(val3, goodwillLatestPct ?? 0);
    if (worst > 30) {
      rating3 = 'red_flag';
      red3 = `Goodwill chiếm ${fmtPct(worst, 1)} VCSH (> 30%)`;
    } else if (worst <= 0.5) {
      rating3 = 'excellent';
    } else if (worst <= 15) {
      rating3 = 'pass';
    } else {
      rating3 = 'watch';
    }
  }
  const eval3: CriterionEvaluation = {
    id: 'goodwill_pct',
    horizonRequested: h3,
    yearsUsed: k3,
    yearRangeLabel: yearRangeLabel(years, k3),
    value: val3,
    displayValue: disp3,
    subLabel: sub3,
    rating: rating3,
    redFlagReason: red3,
    series: series3,
  };

  // =========================================================================
  // 4. Biên lợi nhuận gộp (Gross Profit Margin)
  // =========================================================================
  const h4 = horizons.gross_margin;
  const k4 = Math.min(h4, nTotal);
  const series4: Array<{ year: number; value: number | null }> = [];
  const gmVals: number[] = [];
  for (let i = k4 - 1; i >= 0; i--) {
    const rev = numAt(f.rev, i);
    const gp = numAt(f.gp, i);
    const gm = rev !== null && rev > 0 && gp !== null ? (gp / rev) * 100 : null;
    if (gm !== null) gmVals.push(gm);
    series4.push({ year: years[i], value: gm !== null ? Number(gm.toFixed(2)) : null });
  }
  const grossMarginSpreadPp =
    gmVals.length >= 2 ? Math.max(...gmVals) - Math.min(...gmVals) : gmVals.length === 1 ? 0 : null;
  const grossMarginDeclineStreak = countRecentConsecutiveDeclines(series4.map((s) => s.value));

  let val4: number | null = null;
  let disp4 = '-';
  let rating4: MetricRating = 'na';
  let sub4: string | undefined;
  let red4: string | undefined;
  let exc4 = false;

  if (gmVals.length > 0) {
    val4 = gmVals.reduce((a, b) => a + b, 0) / gmVals.length;
    disp4 = fmtPct(val4, 1);
    if (grossMarginSpreadPp !== null && gmVals.length >= 2) {
      sub4 = `±${fmtNum(grossMarginSpreadPp, 1)} đ%`;
    }
    const isRetailExempt = exceptionType === 'retail_distribution' && applyRetailGrossMarginException;
    if (grossMarginDeclineStreak >= 3) {
      rating4 = 'red_flag';
      red4 = `Biên gộp giảm liên tiếp ${grossMarginDeclineStreak + 1} năm`;
    } else if (val4 >= 40) {
      rating4 = (grossMarginSpreadPp ?? 0) <= 6 ? 'excellent' : 'pass';
    } else if (val4 >= 25) {
      rating4 = 'pass';
    } else if (val4 < 20) {
      if (isRetailExempt && val4 >= 8) {
        rating4 = 'pass';
        exc4 = true;
        sub4 = 'Ngoại lệ Bán lẻ';
      } else {
        rating4 = 'red_flag';
        red4 = `Biên gộp TB ${fmtPct(val4, 1)} (< 20%)`;
      }
    } else {
      rating4 = 'watch';
    }
  }
  const eval4: CriterionEvaluation = {
    id: 'gross_margin',
    horizonRequested: h4,
    yearsUsed: k4,
    yearRangeLabel: yearRangeLabel(years, k4),
    value: val4,
    displayValue: disp4,
    subLabel: sub4,
    rating: rating4,
    redFlagReason: red4,
    exceptionApplied: exc4,
    series: series4,
  };

  // =========================================================================
  // 5. SG&A / Lợi nhuận gộp
  // =========================================================================
  const h5 = horizons.sga_to_gp;
  const k5 = Math.min(h5, nTotal);
  const series5: Array<{ year: number; value: number | null }> = [];
  let sumSga5 = 0;
  let sumGp5 = 0;
  let cnt5 = 0;
  for (let i = k5 - 1; i >= 0; i--) {
    const sga = numAt(f.sga, i);
    const gp = numAt(f.gp, i);
    if (sga !== null && gp !== null) {
      sumSga5 += sga;
      sumGp5 += gp;
      cnt5++;
    }
    const yrRatio = sga !== null && gp !== null && gp > 0 ? (sga / gp) * 100 : null;
    series5.push({ year: years[i], value: yrRatio !== null ? Number(yrRatio.toFixed(1)) : null });
  }
  const sgaIncreaseStreak = countRecentConsecutiveIncreases(series5.map((s) => s.value));
  const sgaLatestVal = series5.length > 0 ? series5[series5.length - 1].value : null;
  let val5: number | null = null;
  let disp5 = '-';
  let sub5: string | undefined;
  let rating5: MetricRating = 'na';
  let red5: string | undefined;
  if (cnt5 > 0) {
    if (sumGp5 > 0) {
      val5 = (sumSga5 / sumGp5) * 100;
      disp5 = fmtPct(val5, 1);
      if (val5 < 0) {
        // Hoàn nhập dự phòng lớn hơn chi phí BH+QLDN - không được xếp hạng Xuất sắc ảo
        rating5 = 'watch';
        sub5 = 'Hoàn nhập DP';
      } else if (val5 > 80 || (sgaIncreaseStreak >= 3 && (sgaLatestVal ?? val5) > 45)) {
        rating5 = 'red_flag';
        red5 =
          val5 > 80
            ? `SG&A chiếm ${fmtPct(val5, 1)} LN gộp (> 80%)`
            : `Tỷ lệ SG&A/LN gộp tăng liên tiếp ${sgaIncreaseStreak + 1} năm`;
      } else if (val5 < 30) {
        rating5 = 'excellent';
      } else if (val5 <= 60) {
        rating5 = 'pass';
      } else {
        rating5 = 'watch';
      }
    } else {
      val5 = 999;
      disp5 = 'LN gộp ≤0';
      rating5 = 'red_flag';
      red5 = 'Tổng lợi nhuận gộp âm/bằng 0';
    }
  }
  const eval5: CriterionEvaluation = {
    id: 'sga_to_gp',
    horizonRequested: h5,
    yearsUsed: k5,
    yearRangeLabel: yearRangeLabel(years, k5),
    value: val5,
    displayValue: disp5,
    subLabel: sub5,
    rating: rating5,
    redFlagReason: red5,
    series: series5,
  };

  // =========================================================================
  // 6. Chi phí lãi vay / EBIT
  // =========================================================================
  const h6 = horizons.interest_to_ebit;
  const k6 = Math.min(h6, nTotal);
  const series6: Array<{ year: number; value: number | null }> = [];
  let sumInt6 = 0;
  let sumEbit6 = 0;
  let cnt6 = 0;
  for (let i = k6 - 1; i >= 0; i--) {
    const intr = numAt(f.int, i);
    const ebit = ebitAt(i);
    if (ebit !== null) {
      sumInt6 += Math.max(0, nz(intr));
      sumEbit6 += ebit;
      cnt6++;
    }
    const yrRatio = ebit !== null && ebit > 0 ? (Math.max(0, nz(intr)) / ebit) * 100 : null;
    series6.push({ year: years[i], value: yrRatio !== null ? Number(yrRatio.toFixed(1)) : null });
  }
  let val6: number | null = null;
  let disp6 = '-';
  let sub6: string | undefined;
  let rating6: MetricRating = 'na';
  let red6: string | undefined;
  let icr: number | null = null;

  if (cnt6 > 0) {
    if (sumEbit6 > 0) {
      val6 = (sumInt6 / sumEbit6) * 100;
      disp6 = fmtPct(val6, 1);
      if (sumInt6 > 0) {
        icr = sumEbit6 / sumInt6;
        sub6 = `ICR ${icr >= 100 ? '>99' : fmtNum(icr, 1)}×`;
      } else {
        icr = null;
        sub6 = 'Không lãi vay';
      }
      if (val6 < 10) rating6 = 'excellent';
      else if (val6 <= 15) rating6 = 'pass';
      else if (val6 <= 30) rating6 = 'watch';
      else {
        rating6 = 'red_flag';
        red6 = `Lãi vay ăn mòn ${fmtPct(val6, 1)} EBIT (> 30%)`;
      }
    } else if (sumInt6 <= 0) {
      val6 = 0;
      disp6 = '0,0%';
      sub6 = 'EBIT ≤0';
      rating6 = 'watch';
    } else {
      val6 = 999;
      disp6 = 'EBIT âm';
      rating6 = 'red_flag';
      red6 = 'EBIT âm nhưng vẫn phát sinh chi phí lãi vay';
    }
  }
  const eval6: CriterionEvaluation = {
    id: 'interest_to_ebit',
    horizonRequested: h6,
    yearsUsed: k6,
    yearRangeLabel: yearRangeLabel(years, k6),
    value: val6,
    displayValue: disp6,
    subLabel: sub6,
    rating: rating6,
    redFlagReason: red6,
    series: series6,
  };

  // =========================================================================
  // 7. Biên lợi nhuận ròng & Tỷ trọng Lợi nhuận lõi
  // =========================================================================
  const h7 = horizons.net_margin;
  const k7 = Math.min(h7, nTotal);
  const series7: Array<{ year: number; value: number | null }> = [];
  let sumNp7 = 0;
  let sumRev7 = 0;
  let sumEbt7 = 0;
  let sumOth7 = 0;
  let sumFin7 = 0;
  let cnt7 = 0;
  for (let i = k7 - 1; i >= 0; i--) {
    const np = numAt(f.np, i);
    const rev = numAt(f.rev, i);
    const ebt = numAt(f.ebt, i);
    const oth = numAt(f.oth, i);
    const fin = numAt(f.fin, i);
    if (np !== null && rev !== null && rev > 0) {
      sumNp7 += np;
      sumRev7 += rev;
      cnt7++;
    }
    if (ebt !== null) {
      sumEbt7 += ebt;
      sumOth7 += nz(oth);
      sumFin7 += nz(fin);
    }
    const yrNm = np !== null && rev !== null && rev > 0 ? (np / rev) * 100 : null;
    series7.push({ year: years[i], value: yrNm !== null ? Number(yrNm.toFixed(1)) : null });
  }
  const coreProfitRatio =
    sumEbt7 > 0 ? Math.min(120, Math.max(-50, ((sumEbt7 - sumOth7) / sumEbt7) * 100)) : null;
  const finIncomeToEbt = sumEbt7 > 0 ? (sumFin7 / sumEbt7) * 100 : null;

  let val7: number | null = null;
  let disp7 = '-';
  let sub7: string | undefined;
  let rating7: MetricRating = 'na';
  let red7: string | undefined;
  if (cnt7 > 0 && sumRev7 > 0) {
    val7 = (sumNp7 / sumRev7) * 100;
    disp7 = fmtPct(val7, 1);
    if (coreProfitRatio !== null) {
      sub7 = `Lõi ${fmtPct(Math.min(100, Math.max(0, coreProfitRatio)), 0)}`;
    }
    const lowCore = coreProfitRatio !== null && coreProfitRatio < 75;
    if (val7 < 7 || lowCore) {
      rating7 = 'red_flag';
      red7 = lowCore
        ? `LN lõi chỉ chiếm ${fmtPct(coreProfitRatio, 0)} LNTT (phụ thuộc LN khác)`
        : `Biên ròng mỏng ${fmtPct(val7, 1)} (< 7%)`;
    } else if (val7 >= 20 && (coreProfitRatio === null || coreProfitRatio >= 85)) {
      rating7 = 'excellent';
    } else if (val7 >= 10) {
      rating7 = 'pass';
    } else {
      rating7 = 'watch';
    }
  }
  const eval7: CriterionEvaluation = {
    id: 'net_margin',
    horizonRequested: h7,
    yearsUsed: k7,
    yearRangeLabel: yearRangeLabel(years, k7),
    value: val7,
    displayValue: disp7,
    subLabel: sub7,
    rating: rating7,
    redFlagReason: red7,
    series: series7,
  };

  // =========================================================================
  // 8. CFO / Lợi nhuận sau thuế (Cộng dồn N năm)
  // =========================================================================
  const h8 = horizons.cfo_to_ni;
  const k8 = Math.min(h8, nTotal);
  const series8: Array<{ year: number; value: number | null }> = [];
  let sumCfo8 = 0;
  let sumNp8 = 0;
  let cnt8 = 0;
  for (let i = k8 - 1; i >= 0; i--) {
    const cfo = numAt(f.cfo, i);
    const np = numAt(f.np, i);
    if (cfo !== null && np !== null) {
      sumCfo8 += cfo;
      sumNp8 += np;
      cnt8++;
    }
    const yrR = cfo !== null && np !== null && np > 0 ? cfo / np : null;
    series8.push({ year: years[i], value: yrR !== null ? Number(yrR.toFixed(2)) : null });
  }
  let val8: number | null = null;
  let disp8 = '-';
  let rating8: MetricRating = 'na';
  let red8: string | undefined;
  if (cnt8 > 0) {
    if (sumNp8 > 0) {
      val8 = sumCfo8 / sumNp8;
      disp8 = fmtX(val8, 2);
      if (val8 >= 1.1) rating8 = 'excellent';
      else if (val8 >= 1.0) rating8 = 'pass';
      else if (val8 >= 0.8) rating8 = 'watch';
      else {
        rating8 = 'red_flag';
        red8 = `ΣCFO / ΣLNST chỉ đạt ${fmtX(val8, 2)} (< 0,8×)`;
      }
    } else {
      val8 = null;
      disp8 = 'LN âm';
      rating8 = 'red_flag';
      red8 = 'Tổng LNST cộng dồn âm';
    }
  }
  const eval8: CriterionEvaluation = {
    id: 'cfo_to_ni',
    horizonRequested: h8,
    yearsUsed: k8,
    yearRangeLabel: yearRangeLabel(years, k8),
    value: val8,
    displayValue: disp8,
    rating: rating8,
    redFlagReason: red8,
    series: series8,
  };

  // =========================================================================
  // 9. CapEx / Lợi nhuận sau thuế (Cộng dồn N năm)
  // =========================================================================
  const h9 = horizons.capex_to_ni;
  const k9 = Math.min(h9, nTotal);
  const series9: Array<{ year: number; value: number | null }> = [];
  let sumCap9 = 0;
  let sumNp9 = 0;
  let cnt9 = 0;
  for (let i = k9 - 1; i >= 0; i--) {
    const cap = numAt(f.cap, i);
    const np = numAt(f.np, i);
    if (cap !== null && np !== null) {
      sumCap9 += Math.max(0, cap);
      sumNp9 += np;
      cnt9++;
    }
    const yrR = cap !== null && np !== null && np > 0 ? (Math.max(0, cap) / np) * 100 : null;
    series9.push({ year: years[i], value: yrR !== null ? Number(yrR.toFixed(1)) : null });
  }
  let val9: number | null = null;
  let disp9 = '-';
  let rating9: MetricRating = 'na';
  let red9: string | undefined;
  if (cnt9 > 0) {
    if (sumNp9 > 0) {
      val9 = (sumCap9 / sumNp9) * 100;
      disp9 = fmtPct(val9, 1);
      if (val9 < 25) rating9 = 'excellent';
      else if (val9 < 50) rating9 = 'pass';
      else if (val9 <= 80) rating9 = 'watch';
      else {
        rating9 = 'red_flag';
        red9 = `CapEx ngốn ${fmtPct(val9, 0)} LNST (> 80%)`;
      }
    } else {
      val9 = null;
      disp9 = 'LN âm';
      rating9 = 'red_flag';
      red9 = 'Tổng LNST cộng dồn âm';
    }
  }
  const eval9: CriterionEvaluation = {
    id: 'capex_to_ni',
    horizonRequested: h9,
    yearsUsed: k9,
    yearRangeLabel: yearRangeLabel(years, k9),
    value: val9,
    displayValue: disp9,
    rating: rating9,
    redFlagReason: red9,
    series: series9,
  };

  // =========================================================================
  // 10. Dòng tiền tự do (FCF / LNST) & Owner Earnings (Chuẩn Buffett)
  // =========================================================================
  const h10 = horizons.fcf_to_ni;
  const k10 = Math.min(h10, nTotal);
  const series10: Array<{ year: number; value: number | null }> = [];
  let sumFcf10 = 0;
  let sumOe10 = 0;
  let sumNp10 = 0;
  let cnt10 = 0;
  let oeCnt10 = 0;
  const fcfNegFlags: boolean[] = [];

  for (let i = k10 - 1; i >= 0; i--) {
    const cfo = numAt(f.cfo, i);
    const cap = numAt(f.cap, i);
    const np = numAt(f.np, i);
    const dep = numAt(f.dep, i);
    const wc = numAt(f.wc, i);
    let fcf: number | null = null;
    if (cfo !== null && np !== null) {
      fcf = cfo - Math.max(0, nz(cap));
      sumFcf10 += fcf;
      sumNp10 += np;
      cnt10++;
      fcfNegFlags.push(fcf < 0);
    }
    if (cfo !== null) {
      // Owner Earnings chuẩn Buffett: dùng Khấu hao làm Maintenance CapEx; nếu LCTT trực tiếp thiếu khấu hao thì dự phòng bảo thủ bằng CapEx
      const maintCap = dep !== null && dep > 0 ? dep : Math.max(0, nz(cap));
      sumOe10 += cfo - maintCap;
      oeCnt10++;
    } else if (np !== null && wc !== null) {
      sumOe10 += np + wc;
      oeCnt10++;
    }
    const yrPct = fcf !== null && np !== null && np > 0 ? (fcf / np) * 100 : null;
    series10.push({ year: years[i], value: yrPct !== null ? Number(yrPct.toFixed(1)) : null });
  }
  const fcfNegYears = fcfNegFlags.filter(Boolean).length;
  const fcfNegStreak = maxConsecutive(fcfNegFlags);
  const fcfSumB = cnt10 > 0 ? sumFcf10 / 1000 : null;
  const ownerEarningsSumB = oeCnt10 > 0 ? sumOe10 / 1000 : null;
  const ownerEarningsToNi =
    oeCnt10 > 0 && sumNp10 > 0 ? (sumOe10 / sumNp10) * 100 : null;

  let val10: number | null = null;
  let disp10 = '-';
  let sub10: string | undefined;
  let rating10: MetricRating = 'na';
  let red10: string | undefined;
  if (cnt10 > 0) {
    if (sumNp10 > 0) {
      val10 = (sumFcf10 / sumNp10) * 100;
      disp10 = fmtPct(val10, 0);
      sub10 = `${cnt10 - fcfNegYears}/${cnt10}N dương`;
      if (fcfNegStreak >= 4 || (cnt10 >= 3 && val10 < 0)) {
        rating10 = 'red_flag';
        red10 =
          fcfNegStreak >= 4
            ? `FCF âm ${fcfNegStreak} năm liên tiếp`
            : `Tổng FCF ${cnt10} năm âm (${fmtPct(val10, 0)} LNST)`;
      } else if (val10 >= 90 && fcfNegStreak <= 1) {
        rating10 = 'excellent';
      } else if (val10 >= 70) {
        rating10 = 'pass';
      } else if (val10 >= 30) {
        rating10 = 'watch';
      } else {
        rating10 = 'red_flag';
        red10 = `FCF / LNST chỉ đạt ${fmtPct(val10, 0)} (< 30%)`;
      }
    } else {
      val10 = null;
      disp10 = 'LN âm';
      rating10 = 'red_flag';
      red10 = 'Tổng LNST cộng dồn âm';
    }
  }
  const eval10: CriterionEvaluation = {
    id: 'fcf_to_ni',
    horizonRequested: h10,
    yearsUsed: k10,
    yearRangeLabel: yearRangeLabel(years, k10),
    value: val10,
    displayValue: disp10,
    subLabel: sub10,
    rating: rating10,
    redFlagReason: red10,
    series: series10,
  };

  // =========================================================================
  // 11. ROIC (NOPAT / IC bình quân)
  // =========================================================================
  const h11 = horizons.roic;
  const k11 = Math.min(h11, nTotal);
  const series11: Array<{ year: number; value: number | null }> = [];
  let sumNopat11 = 0;
  let sumIcAvg11 = 0;
  let sumTotalCap11 = 0;
  let cnt11 = 0;

  for (let i = k11 - 1; i >= 0; i--) {
    const nopat = nopatAt(i);
    const icCur = icAt(i);
    const icPrev = i + 1 < nTotal ? icAt(i + 1) : icCur;
    const eqCur = numAt(f.eq, i);
    const eqPrev = i + 1 < nTotal ? numAt(f.eq, i + 1) : eqCur;
    const tdCur = nz(totalDebtAt(i));
    const tdPrev = i + 1 < nTotal ? nz(totalDebtAt(i + 1)) : tdCur;

    let yrRoic: number | null = null;
    if (nopat !== null && icCur !== null && icPrev !== null) {
      const icAvg = (icCur + icPrev) / 2;
      sumNopat11 += nopat;
      sumIcAvg11 += icAvg;
      if (eqCur !== null && eqPrev !== null) {
        sumTotalCap11 += (eqCur + tdCur + eqPrev + tdPrev) / 2;
      }
      cnt11++;
      if (icAvg > 0) {
        yrRoic = Math.min(250, Math.max(-150, (nopat / icAvg) * 100));
      } else if (nopat > 0) {
        yrRoic = 100; // Vốn đầu tư ròng âm mà vẫn sinh lãi dương (siêu hiệu quả)
      }
    }
    series11.push({ year: years[i], value: yrRoic !== null ? Number(yrRoic.toFixed(1)) : null });
  }

  let val11: number | null = null;
  let disp11 = '-';
  let sub11: string | undefined;
  let rating11: MetricRating = 'na';
  let red11: string | undefined;
  let roicNegativeIC = false;
  const roicDeclineStreak = countRecentConsecutiveDeclines(series11.map((s) => s.value));

  if (cnt11 > 0) {
    if (sumIcAvg11 > 0) {
      val11 = (sumNopat11 / sumIcAvg11) * 100;
      disp11 = val11 > 200 ? '>200%' : fmtPct(val11, 1);
      if (val11 < 10) {
        rating11 = 'red_flag';
        red11 = `ROIC chỉ đạt ${fmtPct(val11, 1)} (< 10%)`;
      } else if (val11 >= 20) {
        rating11 = roicDeclineStreak >= 4 ? 'pass' : 'excellent';
      } else if (val11 >= 15) {
        rating11 = 'pass';
      } else {
        rating11 = 'watch';
      }
    } else if (sumNopat11 > 0) {
      // Vốn đầu tư ròng âm nhờ tiền mặt dư thừa & chiếm dụng vốn cực tốt
      roicNegativeIC = true;
      const fallbackCapRoic = sumTotalCap11 > 0 ? (sumNopat11 / sumTotalCap11) * 100 : 100;
      val11 = Math.max(100, fallbackCapRoic);
      disp11 = 'IC âm';
      sub11 = `NOPAT/Vốn ${fmtPct(fallbackCapRoic, 1)}`;
      rating11 = fallbackCapRoic >= 12 ? 'excellent' : 'pass';
    } else {
      val11 = -10;
      disp11 = 'Lỗ';
      rating11 = 'red_flag';
      red11 = 'NOPAT âm kéo dài';
    }
  }
  const eval11: CriterionEvaluation = {
    id: 'roic',
    horizonRequested: h11,
    yearsUsed: k11,
    yearRangeLabel: yearRangeLabel(years, k11),
    value: val11,
    displayValue: disp11,
    subLabel: sub11,
    rating: rating11,
    redFlagReason: red11,
    series: series11,
  };

  // =========================================================================
  // 12. ROE (kèm điều kiện nợ) & RONTA
  // =========================================================================
  const h12 = horizons.roe_safe;
  const k12 = Math.min(h12, nTotal);
  const series12: Array<{ year: number; value: number | null }> = [];
  let sumNpm12 = 0;
  let sumEqAvg12 = 0;
  let sumNopatOrNp12 = 0;
  let sumNtaAvg12 = 0;
  let cnt12 = 0;
  let cntNta12 = 0;
  const deVals12: number[] = [];

  for (let i = k12 - 1; i >= 0; i--) {
    const npm = numAt(f.npm, i);
    const eqCur = numAt(f.eq, i);
    const eqPrev = i + 1 < nTotal ? numAt(f.eq, i + 1) : eqCur;
    const nciCur = nz(numAt(f.nci, i));
    const nciPrev = i + 1 < nTotal ? nz(numAt(f.nci, i + 1)) : nciCur;
    // Dùng VCSH cổ đông công ty mẹ (Mã 400 - Mã 429) để khớp tử số LNST công ty mẹ (Mã 61)
    const eqParentCur = eqCur !== null ? eqCur - nciCur : null;
    const eqParentPrev = eqPrev !== null ? eqPrev - nciPrev : null;
    const td = totalDebtAt(i);
    if (eqCur !== null && eqCur > 0 && td !== null) {
      deVals12.push(td / eqCur);
    }

    let yrRoe: number | null = null;
    if (npm !== null && eqParentCur !== null && eqParentPrev !== null) {
      const eqAvg = (eqParentCur + eqParentPrev) / 2;
      if (eqAvg > 0) {
        sumNpm12 += npm;
        sumEqAvg12 += eqAvg;
        cnt12++;
        yrRoe = (npm / eqAvg) * 100;
      }
    }
    const ntaCur = ntaAt(i);
    const ntaPrev = i + 1 < nTotal ? ntaAt(i + 1) : ntaCur;
    const np = numAt(f.np, i);
    if (np !== null && ntaCur !== null && ntaPrev !== null) {
      const ntaAvg = (ntaCur + ntaPrev) / 2;
      if (ntaAvg > 0) {
        sumNopatOrNp12 += np;
        sumNtaAvg12 += ntaAvg;
        cntNta12++;
      }
    }
    series12.push({ year: years[i], value: yrRoe !== null ? Number(yrRoe.toFixed(1)) : null });
  }

  const debtToEquityLatest =
    numAt(f.eq, 0) !== null && numAt(f.eq, 0)! > 0 && totalDebtAt(0) !== null
      ? totalDebtAt(0)! / numAt(f.eq, 0)!
      : null;
  const debtToEquityAvg =
    deVals12.length > 0 ? deVals12.reduce((a, b) => a + b, 0) / deVals12.length : null;
  const rontaAvg = cntNta12 > 0 && sumNtaAvg12 > 0 ? (sumNopatOrNp12 / sumNtaAvg12) * 100 : null;

  let val12: number | null = null;
  let disp12 = '-';
  let sub12: string | undefined;
  let rating12: MetricRating = 'na';
  let red12: string | undefined;
  if (cnt12 > 0 && sumEqAvg12 > 0) {
    val12 = (sumNpm12 / sumEqAvg12) * 100;
    disp12 = fmtPct(val12, 1);
    const deCheck = debtToEquityLatest ?? debtToEquityAvg;
    sub12 = deCheck !== null ? `Nợ/VCSH ${fmtX(deCheck, 2)}` : undefined;
    if (val12 < 10) {
      rating12 = 'red_flag';
      red12 = `ROE TB chỉ đạt ${fmtPct(val12, 1)} (< 10%)`;
    } else if (deCheck !== null && deCheck > 1.5) {
      rating12 = 'red_flag';
      red12 = `ROE ${fmtPct(val12, 1)} nhưng Nợ vay/VCSH cao (${fmtX(deCheck, 2)})`;
    } else if (val12 >= 20 && (deCheck === null || deCheck <= 0.5)) {
      rating12 = 'excellent';
    } else if (val12 >= 15 && (deCheck === null || deCheck <= 0.8)) {
      rating12 = 'pass';
    } else {
      rating12 = 'watch';
    }
  }
  const eval12: CriterionEvaluation = {
    id: 'roe_safe',
    horizonRequested: h12,
    yearsUsed: k12,
    yearRangeLabel: yearRangeLabel(years, k12),
    value: val12,
    displayValue: disp12,
    subLabel: sub12,
    rating: rating12,
    redFlagReason: red12,
    series: series12,
  };

  // =========================================================================
  // 13. Quy tắc 1 đô la (The One-Dollar Premise)
  // =========================================================================
  const h13 = horizons.one_dollar;
  const k13 = Math.min(h13, nTotal);
  const endYr13 = years[0] ?? null;
  const startYr13 = k13 > 0 ? years[k13 - 1] : null;
  const series13: Array<{ year: number; value: number | null }> = [];
  for (let i = k13 - 1; i >= 0; i--) {
    const yr = years[i];
    const mcVal = raw.mc?.[String(yr)] ?? null;
    series13.push({ year: yr, value: mcVal !== null ? Number((mcVal / 1000).toFixed(0)) : null });
  }

  let val13: number | null = null;
  let disp13 = '-';
  let sub13: string | undefined;
  let rating13: MetricRating = 'na';
  let red13: string | undefined;
  let oneDollarRetainedB: number | null = null;
  let oneDollarDeltaMcB: number | null = null;
  let oneDollarEquityIssuedB: number | null = null;
  let oneDollarFullPayout = false;
  let oneDollarStartYear: number | null = null;
  let oneDollarEndYear: number | null = null;

  if (k13 > 0 && endYr13 !== null && startYr13 !== null && raw.mc) {
    // Vốn hóa đầu kỳ lý tưởng = cuối năm (startYr13 - 1); nếu chưa có, dịch dần sang năm sớm nhất có vốn hóa trong khung
    const mcEnd = raw.mc[String(endYr13)] ?? raw.mc.latest ?? null;
    let mcStart: number | null = null;
    let actualStartIdx = k13 - 1;

    if (raw.mc[String(startYr13 - 1)] !== undefined) {
      mcStart = raw.mc[String(startYr13 - 1)];
      oneDollarStartYear = startYr13 - 1;
    } else {
      // Tìm năm cũ nhất trong khung có vốn hóa
      for (let idx = k13 - 1; idx >= 0; idx--) {
        const yStr = String(years[idx]);
        if (raw.mc[yStr] !== undefined) {
          mcStart = raw.mc[yStr];
          oneDollarStartYear = years[idx];
          actualStartIdx = Math.max(0, idx - 1);
          break;
        }
      }
    }
    oneDollarEndYear = endYr13;

    if (mcEnd !== null && mcStart !== null && oneDollarStartYear !== null && oneDollarStartYear < endYr13) {
      let sumNi13 = 0;
      let sumDiv13 = 0;
      let sumIss13 = 0;
      let sumBuy13 = 0;
      let niCount13 = 0;
      for (let i = 0; i <= actualStartIdx; i++) {
        const ni = numAt(f.npm, i);
        const div = numAt(f.div, i);
        const iss = numAt(f.iss, i);
        const buy = numAt(f.buy, i);
        if (ni !== null) {
          sumNi13 += ni;
          sumDiv13 += Math.max(0, nz(div));
          sumIss13 += Math.max(0, nz(iss));
          sumBuy13 += Math.max(0, nz(buy));
          niCount13++;
        }
      }
      if (niCount13 > 0) {
        const retained = sumNi13 - sumDiv13;
        // Trừ tiền thu phát hành CP mới (Mã 31) và cộng lại tiền mua CP quỹ (Mã 32) để chống ảo giác tạo giá trị nhờ in giấy
        const deltaMcAdj = mcEnd - mcStart - sumIss13 + sumBuy13;
        oneDollarRetainedB = retained / 1000;
        oneDollarDeltaMcB = deltaMcAdj / 1000;
        oneDollarEquityIssuedB = sumIss13 > 0 ? sumIss13 / 1000 : null;

        if (retained > 0) {
          val13 = deltaMcAdj / retained;
          disp13 = fmtX(val13, 2);
          sub13 = `${oneDollarStartYear}→${endYr13}`;
          if (val13 >= 1.5) rating13 = 'excellent';
          else if (val13 >= 1.0) rating13 = 'pass';
          else {
            rating13 = k13 >= 5 ? 'red_flag' : 'watch';
            if (k13 >= 5) {
              red13 = `1đ giữ lại chỉ tạo ${fmtNum(val13, 2)}đ vốn hóa sau trừ phát hành (< 1,0×)`;
            }
          }
        } else if (sumNi13 > 0 && sumDiv13 >= sumNi13) {
          // Công ty chia gần hết/hơn 100% lợi nhuận bằng cổ tức tiền mặt
          oneDollarFullPayout = true;
          val13 = deltaMcAdj >= 0 ? 1.5 : 0.8;
          disp13 = 'Cổ tức ≥100%';
          sub13 = `${oneDollarStartYear}→${endYr13}`;
          rating13 = deltaMcAdj >= 0 ? 'excellent' : 'pass';
        } else {
          val13 = null;
          disp13 = 'LN giữ ≤0';
          rating13 = 'red_flag';
          red13 = 'Lợi nhuận cộng dồn âm';
        }
      }
    }
  }
  const eval13: CriterionEvaluation = {
    id: 'one_dollar',
    horizonRequested: h13,
    yearsUsed: k13,
    yearRangeLabel: yearRangeLabel(years, k13),
    value: val13,
    displayValue: disp13,
    subLabel: sub13,
    rating: rating13,
    redFlagReason: red13,
    note: h13 < 5 ? 'Khung < 5 năm dễ nhiễu biến động giá thị trường' : undefined,
    series: series13,
  };

  // =========================================================================
  // Tăng trưởng, Pha loãng CP, Cổ tức bền vững, Định giá nối chéo & Ngoại lệ ngành
  // =========================================================================
  const cagrSpan = Math.min(5, Math.max(0, nTotal - 1));
  const calcCagr = (endV: number | null, startV: number | null, yrs: number): number | null => {
    if (yrs <= 0 || endV === null || startV === null || endV <= 0 || startV <= 0) return null;
    const rate = (Math.pow(endV / startV, 1 / yrs) - 1) * 100;
    return Number.isFinite(rate) ? Number(Math.max(-80, Math.min(150, rate)).toFixed(1)) : null;
  };
  const revCagrPct = cagrSpan > 0 ? calcCagr(numAt(f.rev, 0), numAt(f.rev, cagrSpan), cagrSpan) : null;
  const npmCagrPct = cagrSpan > 0 ? calcCagr(numAt(f.npm, 0), numAt(f.npm, cagrSpan), cagrSpan) : null;
  const shareDilutionCagrPct =
    cagrSpan > 0 ? calcCagr(numAt(f.cc, 0), numAt(f.cc, cagrSpan), cagrSpan) : null;

  // Chuỗi năm có lãi liên tiếp trong 5 năm gần nhất
  const kProf = Math.min(5, nTotal);
  let profitableYearsCount = 0;
  let profitableYearsTotal = 0;
  for (let i = 0; i < kProf; i++) {
    const npmY = numAt(f.npm, i);
    if (npmY !== null) {
      profitableYearsTotal++;
      if (npmY > 0) profitableYearsCount++;
    }
  }

  // Cổ tức tiền mặt bền vững: số năm chia liên tiếp gần nhất & ΣCổ tức / ΣFCF (5N)
  let divConsecutiveYears = 0;
  for (let i = 0; i < nTotal; i++) {
    const d = numAt(f.div, i);
    if (d !== null && d > 0) divConsecutiveYears++;
    else break;
  }
  const kDiv = Math.min(5, nTotal);
  let sumDiv5 = 0;
  let sumFcf5 = 0;
  let cntFcf5 = 0;
  for (let i = 0; i < kDiv; i++) {
    const d = numAt(f.div, i);
    if (d !== null) sumDiv5 += Math.max(0, d);
    const cfoY = numAt(f.cfo, i);
    const capY = numAt(f.cap, i);
    if (cfoY !== null) {
      sumFcf5 += cfoY - Math.max(0, nz(capY));
      cntFcf5++;
    }
  }
  const divPayoutToFcfPct =
    cntFcf5 > 0 && sumDiv5 > 0
      ? sumFcf5 > 0
        ? Number(((sumDiv5 / sumFcf5) * 100).toFixed(1))
        : 999
      : null;

  const adtv20B = raw.adtv !== undefined && raw.adtv !== null ? Number((raw.adtv / 1000).toFixed(2)) : null;
  const qv = raw.qv;
  const peTtm = qv?.pe ?? null;
  const pbLatest = qv?.pb ?? null;
  const evEbitTtm = qv?.evEbit ?? null;
  const fcfYieldPct = qv?.fcfY ?? null;
  const divYieldPct = qv?.divY ?? null;
  const priceToNcav = qv?.pNcav ?? null;
  const priceToNnwc = qv?.pNnwc ?? null;
  const isEvNegative = Boolean(qv?.evNeg);

  // Ngoại lệ ngành phụ trợ (BĐS: Mã 312 & Nợ NH/Tiền | Bán lẻ: VQ HTK & CCC)
  const adv0 = numAt(f.adv, 0);
  const rev0 = numAt(f.rev, 0);
  const buyerPrepaymentB = adv0 !== null ? adv0 / 1000 : null;
  const buyerPrepaymentToRev =
    adv0 !== null && rev0 !== null && rev0 > 0 ? (adv0 / rev0) * 100 : null;

  const sd0 = numAt(f.sd, 0);
  const cashTotal0 = cashPlusHtmAt(0);
  const shortDebtToCash =
    sd0 !== null && sd0 > 0
      ? cashTotal0 !== null && cashTotal0 > 0
        ? Number((sd0 / cashTotal0).toFixed(2))
        : 99
      : sd0 === 0
        ? 0
        : null;

  const cogs0 = numAt(f.cogs, 0);
  const inv0 = numAt(f.inv, 0);
  const inv1 = nTotal > 1 ? numAt(f.inv, 1) : inv0;
  const avgInv = inv0 !== null && inv1 !== null ? (inv0 + inv1) / 2 : inv0;
  const inventoryTurnover =
    cogs0 !== null && cogs0 > 0 && avgInv !== null && avgInv > 0 ? cogs0 / avgInv : null;

  const ar0 = numAt(f.ar, 0);
  const ap0 = numAt(f.ap, 0);
  let cccDays: number | null = null;
  if (rev0 !== null && rev0 > 0 && cogs0 !== null && cogs0 > 0) {
    const dso = ar0 !== null ? (ar0 / rev0) * 365 : 0;
    const dio = inv0 !== null ? (inv0 / cogs0) * 365 : 0;
    const dpo = ap0 !== null ? (ap0 / cogs0) * 365 : 0;
    if (ar0 !== null || inv0 !== null || ap0 !== null) {
      cccDays = Math.round(dso + dio - dpo);
    }
  }

  const metrics: Record<CriterionId, CriterionEvaluation> = {
    net_debt_years: eval1,
    ar_inv_vs_rev: eval2,
    goodwill_pct: eval3,
    gross_margin: eval4,
    sga_to_gp: eval5,
    interest_to_ebit: eval6,
    net_margin: eval7,
    cfo_to_ni: eval8,
    capex_to_ni: eval9,
    fcf_to_ni: eval10,
    roic: eval11,
    roe_safe: eval12,
    one_dollar: eval13,
  };

  // Tổng hợp điểm Con Hào (Moat Score 0..100)
  let excellentCount = 0;
  let passCount = 0;
  let watchCount = 0;
  let redFlagCount = 0;
  let naCount = 0;
  let points = 0;
  let maxPoints = 0;

  for (const m of Object.values(metrics)) {
    if (m.rating === 'na') {
      naCount++;
      continue;
    }
    maxPoints += 3;
    if (m.rating === 'excellent') {
      excellentCount++;
      points += 3;
    } else if (m.rating === 'pass') {
      passCount++;
      points += 2.2;
    } else if (m.rating === 'watch') {
      watchCount++;
      points += 1;
    } else {
      redFlagCount++;
      points += 0;
    }
  }
  const moatScore = maxPoints > 0 ? Math.round((points / maxPoints) * 100) : 0;

  const extra: ExtraDetails = {
    latestYear,
    latestMarketCapB,
    latestRevenueB,
    latestNetProfitB,
    latestEquityB,
    latestNetDebtB,
    isNetCash,
    arToRevLatest,
    invToRevLatest,
    arInvRatioChangePp,
    arInvRedFlagStreak,
    goodwillLatestPct,
    goodwillDeltaPp,
    grossMarginSpreadPp,
    grossMarginDeclineStreak,
    icr,
    coreProfitRatio,
    finIncomeToEbt,
    ownerEarningsToNi,
    ownerEarningsSumB,
    fcfSumB,
    fcfNegYears,
    fcfNegStreak,
    roicNegativeIC,
    debtToEquityLatest,
    debtToEquityAvg,
    rontaAvg,
    oneDollarRetainedB,
    oneDollarDeltaMcB,
    oneDollarFullPayout,
    oneDollarStartYear,
    oneDollarEndYear,
    oneDollarEquityIssuedB,
    revCagrPct,
    npmCagrPct,
    shareDilutionCagrPct,
    profitableYearsCount,
    profitableYearsTotal,
    divConsecutiveYears,
    divPayoutToFcfPct,
    adtv20B,
    peTtm,
    pbLatest,
    evEbitTtm,
    fcfYieldPct,
    divYieldPct,
    priceToNcav,
    priceToNnwc,
    isEvNegative,
    buyerPrepaymentB,
    buyerPrepaymentToRev,
    shortDebtToCash,
    inventoryTurnover,
    cccDays,
  };

  return {
    raw,
    exceptionType,
    availableYears: nTotal,
    metrics,
    extra,
    excellentCount,
    passCount,
    watchCount,
    redFlagCount,
    naCount,
    moatScore,
  };
}

// =========================================================================
// Filter builders & Presets
// =========================================================================

export function createDefaultRules(
  overrideHorizon?: HorizonYears,
  enableAll = false
): Record<CriterionId, CriterionFilterRule> {
  const rules = {} as Record<CriterionId, CriterionFilterRule>;
  for (const meta of CRITERIA_META) {
    rules[meta.id] = {
      enabled: enableAll,
      horizon: overrideHorizon ?? meta.defaultHorizon,
      threshold: meta.passThreshold,
      excludeNA: true,
      maxSpreadPp: null,
      minCoreProfitPct: meta.id === 'net_margin' ? 75 : null,
      maxDebtToEquity: meta.id === 'roe_safe' ? 0.8 : null,
      minRontaPct: null,
      blockRedFlagTrend: false,
    };
  }
  return rules;
}

export function createInitialFilterState(): ScreenerFilterState {
  return {
    search: '',
    exchange: 'ALL',
    industry: 'ALL',
    globalHorizonMode: 'standard',
    minYearsRequired: 5,
    minMarketCapB: null,
    minRevenueB: null,
    excludeFinancials: true,
    excludeRealEstate: false,
    applyRetailGrossMarginException: true,
    maxRedFlagsAllowed: null,
    minExcellentCount: null,
    onlyWatchlist: false,
    minAdtv20B: null,
    maxPE: null,
    maxPB: null,
    maxEvEbit: null,
    minFcfYieldPct: null,
    minDivYieldPct: null,
    maxPriceToNnwc: null,
    onlyEvNegative: false,
    minRevCagrPct: null,
    minNpmCagrPct: null,
    maxShareDilutionPct: null,
    onlyProfitable5Y: false,
    minDivConsecutiveYears: null,
    maxDivPayoutToFcfPct: null,
    minBuyerPrepaymentToRev: null,
    maxCccDays: null,
    rules: createDefaultRules(undefined, false),
  };
}

export type PresetKey =
  | 'moat_x_cheap'
  | 'buffett_elite'
  | 'standard_moat'
  | 'growth_5y'
  | 'cash_cow'
  | 'klarman_net_net'
  | 'div_sustainable'
  | 'all';

export type PresetCategory = 'moat_ladder' | 'style' | 'broad';

export interface ScreenerPreset {
  key: PresetKey;
  category: PresetCategory;
  tierBadge: string;
  label: string;
  shortHint: string;
  description: string;
  build: (current: ScreenerFilterState) => ScreenerFilterState;
}

/** Sắp xếp chuẩn từ KHẮT KHE NHẤT -> MỞ RỘNG DẦN để dễ hình dung cấp độ lọc */
export const SCREENER_PRESETS: ScreenerPreset[] = [
  // === NHÓM 1: THANG CON HÀO (TỪ KHÓ NHẤT -> DỄ DẦN) ===
  {
    key: 'moat_x_cheap',
    category: 'moat_ladder',
    tierBadge: '1. Khó nhất',
    label: 'Con hào × Giá rẻ',
    shortHint: 'Vừa mạnh + vừa rẻ',
    description:
      '[Cấp 1 - Khắt khe nhất] Vừa có Con hào (ROIC >= 15%, ROE >= 15%, CFO/LN >= 1x, Nợ <= 4N, <= 1 cờ đỏ, không lỗ 5N) VỪA đang rẻ (P/E <= 14x, FCF Yield >= 6%) và có thanh khoản (>= 0,5 tỷ/phiên).',
    build: (curr) => {
      const rules = createDefaultRules(
        curr.globalHorizonMode === 'standard' ? undefined : curr.globalHorizonMode,
        false
      );
      rules.net_debt_years = { ...rules.net_debt_years, enabled: true, threshold: 4 };
      rules.cfo_to_ni = { ...rules.cfo_to_ni, enabled: true, threshold: 1.0 };
      rules.roic = { ...rules.roic, enabled: true, threshold: 15 };
      rules.roe_safe = { ...rules.roe_safe, enabled: true, threshold: 15, maxDebtToEquity: 0.8 };
      return {
        ...createInitialFilterState(),
        globalHorizonMode: curr.globalHorizonMode,
        minYearsRequired: 5,
        excludeFinancials: true,
        maxRedFlagsAllowed: 1,
        maxPE: 14,
        minFcfYieldPct: 6,
        minAdtv20B: 0.5,
        onlyProfitable5Y: true,
        rules,
      };
    },
  },
  {
    key: 'buffett_elite',
    category: 'moat_ladder',
    tierBadge: '2. Rất khó',
    label: 'Siêu phẩm Buffett',
    shortHint: 'Xuất sắc, 0 cờ đỏ',
    description:
      '[Cấp 2 - Rất khắt khe về chất lượng] Chỉ chọn tinh hoa: Nợ <= 2N, Biên gộp >= 35%, Biên ròng >= 15%, ROIC >= 20%, ROE >= 20% (D/E <= 0,5x), RONTA >= 20%, CapEx <= 40%, FCF >= 80%, 0 Cờ đỏ (chưa giới hạn P/E).',
    build: (curr) => {
      const rules = createDefaultRules(
        curr.globalHorizonMode === 'standard' ? undefined : curr.globalHorizonMode,
        false
      );
      rules.net_debt_years = { ...rules.net_debt_years, enabled: true, threshold: 2 };
      rules.goodwill_pct = { ...rules.goodwill_pct, enabled: true, threshold: 10 };
      rules.gross_margin = { ...rules.gross_margin, enabled: true, threshold: 35 };
      rules.interest_to_ebit = { ...rules.interest_to_ebit, enabled: true, threshold: 10 };
      rules.net_margin = { ...rules.net_margin, enabled: true, threshold: 15, minCoreProfitPct: 85 };
      rules.cfo_to_ni = { ...rules.cfo_to_ni, enabled: true, threshold: 1.0 };
      rules.capex_to_ni = { ...rules.capex_to_ni, enabled: true, threshold: 40 };
      rules.fcf_to_ni = { ...rules.fcf_to_ni, enabled: true, threshold: 80 };
      rules.roic = { ...rules.roic, enabled: true, threshold: 20 };
      rules.roe_safe = { ...rules.roe_safe, enabled: true, threshold: 20, maxDebtToEquity: 0.5, minRontaPct: 20 };
      rules.one_dollar = { ...rules.one_dollar, enabled: true, threshold: 1.0, excludeNA: false };
      return {
        ...createInitialFilterState(),
        globalHorizonMode: curr.globalHorizonMode,
        minYearsRequired: 5,
        excludeFinancials: true,
        excludeRealEstate: true,
        maxRedFlagsAllowed: 0,
        rules,
      };
    },
  },
  {
    key: 'standard_moat',
    category: 'moat_ladder',
    tierBadge: '3. Chuẩn',
    label: 'Đạt chuẩn Con Hào',
    shortHint: 'Đủ 10 chỉ tiêu chuẩn',
    description:
      '[Cấp 3 - Chuẩn cơ bản] Nới hơn Siêu phẩm Buffett: Nợ <= 4N, Goodwill <= 15%, Biên gộp >= 25%, SG&A <= 60%, Lãi vay <= 15%, Biên ròng >= 10%, CFO/LN >= 1x, FCF >= 70%, ROIC >= 15%, ROE >= 15% (D/E <= 0,8x).',
    build: (curr) => {
      const rules = createDefaultRules(
        curr.globalHorizonMode === 'standard' ? undefined : curr.globalHorizonMode,
        false
      );
      rules.net_debt_years = { ...rules.net_debt_years, enabled: true, threshold: 4 };
      rules.goodwill_pct = { ...rules.goodwill_pct, enabled: true, threshold: 15 };
      rules.gross_margin = { ...rules.gross_margin, enabled: true, threshold: 25 };
      rules.sga_to_gp = { ...rules.sga_to_gp, enabled: true, threshold: 60 };
      rules.interest_to_ebit = { ...rules.interest_to_ebit, enabled: true, threshold: 15 };
      rules.net_margin = { ...rules.net_margin, enabled: true, threshold: 10, minCoreProfitPct: 75 };
      rules.cfo_to_ni = { ...rules.cfo_to_ni, enabled: true, threshold: 1.0 };
      rules.fcf_to_ni = { ...rules.fcf_to_ni, enabled: true, threshold: 70 };
      rules.roic = { ...rules.roic, enabled: true, threshold: 15 };
      rules.roe_safe = { ...rules.roe_safe, enabled: true, threshold: 15, maxDebtToEquity: 0.8 };
      return {
        ...createInitialFilterState(),
        globalHorizonMode: curr.globalHorizonMode,
        minYearsRequired: 5,
        excludeFinancials: true,
        maxRedFlagsAllowed: null,
        rules,
      };
    },
  },
  {
    key: 'growth_5y',
    category: 'moat_ladder',
    tierBadge: '4. Mở rộng',
    label: 'Chất lượng 5 năm',
    shortHint: 'Nới biên gộp / DN mới',
    description:
      '[Cấp 4 - Mở rộng cho DN mới niêm yết hoặc bán lẻ/SX] Khung 5 năm đồng bộ: Nợ <= 3N, Phải thu/HTK kiểm soát, CFO/LN >= 0,9x, ROIC >= 15%, ROE >= 15% (không ép cứng Biên gộp >= 25%).',
    build: () => {
      const rules = createDefaultRules(5, false);
      rules.net_debt_years = { ...rules.net_debt_years, enabled: true, threshold: 3 };
      rules.ar_inv_vs_rev = { ...rules.ar_inv_vs_rev, enabled: true, threshold: 1.15 };
      rules.cfo_to_ni = { ...rules.cfo_to_ni, enabled: true, threshold: 0.9 };
      rules.roic = { ...rules.roic, enabled: true, threshold: 15 };
      rules.roe_safe = { ...rules.roe_safe, enabled: true, threshold: 15, maxDebtToEquity: 0.8 };
      rules.one_dollar = { ...rules.one_dollar, enabled: true, threshold: 1.0, excludeNA: false };
      return {
        ...createInitialFilterState(),
        globalHorizonMode: 5,
        minYearsRequired: 5,
        excludeFinancials: true,
        maxRedFlagsAllowed: null,
        rules,
      };
    },
  },

  // === NHÓM 2: PHONG CÁCH ĐẦU TƯ RIÊNG (TỪ HẸP -> RỘNG) ===
  {
    key: 'cash_cow',
    category: 'style',
    tierBadge: 'Nội lực tiền',
    label: 'Cỗ máy Tiền mặt (Net Cash)',
    shortHint: 'Tiền > Nợ, FCF cao',
    description:
      '[Khác Cổ tức bền vững!] Đo nội lực tự tạo & giữ tiền mặt: Net Cash (Tiền > Tổng nợ), CapEx <= 35%, CFO/LN >= 1x, FCF/LN >= 80%, ROIC >= 15%. Công ty có thể giữ tiền tái đầu tư mà KHÔNG cần chia cổ tức.',
    build: (curr) => {
      const rules = createDefaultRules(
        curr.globalHorizonMode === 'standard' ? undefined : curr.globalHorizonMode,
        false
      );
      rules.net_debt_years = { ...rules.net_debt_years, enabled: true, threshold: 0 };
      rules.interest_to_ebit = { ...rules.interest_to_ebit, enabled: true, threshold: 10 };
      rules.cfo_to_ni = { ...rules.cfo_to_ni, enabled: true, threshold: 1.0 };
      rules.capex_to_ni = { ...rules.capex_to_ni, enabled: true, threshold: 35 };
      rules.fcf_to_ni = { ...rules.fcf_to_ni, enabled: true, threshold: 80 };
      rules.roic = { ...rules.roic, enabled: true, threshold: 15 };
      return {
        ...createInitialFilterState(),
        globalHorizonMode: curr.globalHorizonMode,
        minYearsRequired: 5,
        excludeFinancials: true,
        maxRedFlagsAllowed: null,
        rules,
      };
    },
  },
  {
    key: 'klarman_net_net',
    category: 'style',
    tierBadge: 'Săn rẻ tài sản',
    label: 'Klarman Net-Net (NNWC)',
    shortHint: 'Giá <= 1x thanh lý',
    description:
      '[Tình huống đặc biệt Seth Klarman] Thị giá <= 1,0x NNWC (100% Tiền + 75% Phải thu + 50% HTK - Tổng nợ). Tập trung mua tài sản chiết khấu sâu, không yêu cầu ROIC hay tăng trưởng cao.',
    build: () => {
      const base = createInitialFilterState();
      return {
        ...base,
        minYearsRequired: 3,
        excludeFinancials: true,
        maxPriceToNnwc: 1.0,
        onlyProfitable5Y: false,
      };
    },
  },
  {
    key: 'div_sustainable',
    category: 'style',
    tierBadge: 'Tiền về túi',
    label: 'Cổ tức Bền vững (Income)',
    shortHint: 'Chia đều >= 5,5%/N',
    description:
      '[Khác Cỗ máy Tiền mặt!] Tập trung tiền chảy thực sự về tài khoản cổ đông: Cổ tức tiền mặt >= 5,5%/năm, chia liên tiếp >= 3 năm, tổng cổ tức <= 95% FCF (không vay để chia), không lỗ 5N. Cho phép nợ nhẹ <= 3N (như điện/nước/cảng).',
    build: (curr) => {
      const rules = createDefaultRules(
        curr.globalHorizonMode === 'standard' ? undefined : curr.globalHorizonMode,
        false
      );
      rules.net_debt_years = { ...rules.net_debt_years, enabled: true, threshold: 3 };
      rules.cfo_to_ni = { ...rules.cfo_to_ni, enabled: true, threshold: 0.9 };
      return {
        ...createInitialFilterState(),
        globalHorizonMode: curr.globalHorizonMode,
        minYearsRequired: 5,
        excludeFinancials: true,
        minDivYieldPct: 5.5,
        minDivConsecutiveYears: 3,
        maxDivPayoutToFcfPct: 95,
        onlyProfitable5Y: true,
        rules,
      };
    },
  },

  // === NHÓM 3: TOÀN THỊ TRƯỜNG ===
  {
    key: 'all',
    category: 'broad',
    tierBadge: 'Mở hết',
    label: 'Toàn thị trường',
    shortHint: 'Không lọc cứng',
    description: 'Tắt hết điều kiện lọc cứng - xếp hạng toàn bộ DN phi tài chính theo Điểm Con Hào.',
    build: () => createInitialFilterState(),
  },
];

export function matchesScreenerFilters(
  stock: EvaluatedStock,
  state: ScreenerFilterState,
  watchlistSet?: Set<string>
): boolean {
  const { raw, exceptionType, metrics, extra } = stock;

  if (state.onlyWatchlist && (!watchlistSet || !watchlistSet.has(raw.t))) return false;
  if (state.excludeFinancials && exceptionType === 'financial') return false;
  if (state.excludeRealEstate && exceptionType === 'real_estate_construction') return false;
  if (state.exchange !== 'ALL' && raw.ex !== state.exchange) return false;
  if (state.industry !== 'ALL' && raw.ind !== state.industry) return false;
  if (stock.availableYears < state.minYearsRequired) return false;

  if (state.minMarketCapB !== null && state.minMarketCapB > 0) {
    if (extra.latestMarketCapB === null || extra.latestMarketCapB < state.minMarketCapB) {
      return false;
    }
  }
  if (state.minRevenueB !== null && state.minRevenueB > 0) {
    if (extra.latestRevenueB === null || extra.latestRevenueB < state.minRevenueB) {
      return false;
    }
  }
  if (state.minAdtv20B !== null && state.minAdtv20B > 0) {
    if (extra.adtv20B === null || extra.adtv20B < state.minAdtv20B) return false;
  }
  if (state.maxPE !== null && state.maxPE > 0) {
    if (extra.peTtm === null || extra.peTtm <= 0 || extra.peTtm > state.maxPE) return false;
  }
  if (state.maxPB !== null && state.maxPB > 0) {
    if (extra.pbLatest === null || extra.pbLatest <= 0 || extra.pbLatest > state.maxPB) return false;
  }
  if (state.maxEvEbit !== null && state.maxEvEbit > 0) {
    if (extra.evEbitTtm === null || extra.evEbitTtm <= 0 || extra.evEbitTtm > state.maxEvEbit) {
      return false;
    }
  }
  if (state.minFcfYieldPct !== null) {
    if (extra.fcfYieldPct === null || extra.fcfYieldPct < state.minFcfYieldPct) return false;
  }
  if (state.minDivYieldPct !== null && state.minDivYieldPct > 0) {
    if (extra.divYieldPct === null || extra.divYieldPct < state.minDivYieldPct) return false;
  }
  if (state.maxPriceToNnwc !== null && state.maxPriceToNnwc > 0) {
    if (extra.priceToNnwc === null || extra.priceToNnwc <= 0 || extra.priceToNnwc > state.maxPriceToNnwc) {
      return false;
    }
  }
  if (state.onlyEvNegative && !extra.isEvNegative) return false;
  if (state.minRevCagrPct !== null) {
    if (extra.revCagrPct === null || extra.revCagrPct < state.minRevCagrPct) return false;
  }
  if (state.minNpmCagrPct !== null) {
    if (extra.npmCagrPct === null || extra.npmCagrPct < state.minNpmCagrPct) return false;
  }
  if (state.maxShareDilutionPct !== null) {
    if (extra.shareDilutionCagrPct !== null && extra.shareDilutionCagrPct > state.maxShareDilutionPct) {
      return false;
    }
  }
  if (state.onlyProfitable5Y) {
    if (extra.profitableYearsTotal === 0 || extra.profitableYearsCount < extra.profitableYearsTotal) {
      return false;
    }
  }
  if (state.minDivConsecutiveYears !== null && state.minDivConsecutiveYears > 0) {
    if (extra.divConsecutiveYears < state.minDivConsecutiveYears) return false;
  }
  if (state.maxDivPayoutToFcfPct !== null && state.maxDivPayoutToFcfPct > 0) {
    if (extra.divPayoutToFcfPct === null || extra.divPayoutToFcfPct > state.maxDivPayoutToFcfPct) {
      return false;
    }
  }
  if (state.minBuyerPrepaymentToRev !== null && state.minBuyerPrepaymentToRev > 0) {
    if (extra.buyerPrepaymentToRev === null || extra.buyerPrepaymentToRev < state.minBuyerPrepaymentToRev) {
      return false;
    }
  }
  if (state.maxCccDays !== null) {
    if (extra.cccDays === null || extra.cccDays > state.maxCccDays) return false;
  }
  if (state.maxRedFlagsAllowed !== null && stock.redFlagCount > state.maxRedFlagsAllowed) {
    return false;
  }
  if (state.minExcellentCount !== null && stock.excellentCount < state.minExcellentCount) {
    return false;
  }

  for (const meta of CRITERIA_META) {
    const rule = state.rules[meta.id];
    if (!rule.enabled) continue;

    const evalItem = metrics[meta.id];

    // Ngoại lệ Bán lẻ cho Biên lợi nhuận gộp
    if (
      meta.id === 'gross_margin' &&
      state.applyRetailGrossMarginException &&
      exceptionType === 'retail_distribution' &&
      evalItem.value !== null &&
      evalItem.value >= 8
    ) {
      if (rule.blockRedFlagTrend && extra.grossMarginDeclineStreak >= 3) return false;
      continue;
    }

    if (evalItem.value === null) {
      if (rule.excludeNA) return false;
      continue;
    }

    if (meta.id === 'sga_to_gp' && evalItem.value < 0) return false;

    if (meta.direction === 'higher_better') {
      if (evalItem.value < rule.threshold) return false;
    } else {
      if (evalItem.value > rule.threshold) return false;
    }

    // Điều kiện phụ cho từng tiêu chí
    if (meta.id === 'gross_margin') {
      if (rule.maxSpreadPp !== null && rule.maxSpreadPp !== undefined) {
        if (extra.grossMarginSpreadPp === null || extra.grossMarginSpreadPp > rule.maxSpreadPp) {
          return false;
        }
      }
      if (rule.blockRedFlagTrend && extra.grossMarginDeclineStreak >= 3) return false;
    }

    if (meta.id === 'ar_inv_vs_rev' && rule.blockRedFlagTrend && extra.arInvRedFlagStreak >= 2) {
      return false;
    }

    if (meta.id === 'net_margin' && rule.minCoreProfitPct !== null && rule.minCoreProfitPct !== undefined) {
      if (extra.coreProfitRatio === null || extra.coreProfitRatio < rule.minCoreProfitPct) {
        return false;
      }
    }

    if (meta.id === 'fcf_to_ni' && rule.blockRedFlagTrend && extra.fcfNegStreak >= 3) {
      return false;
    }

    if (meta.id === 'roe_safe') {
      if (rule.maxDebtToEquity !== null && rule.maxDebtToEquity !== undefined) {
        const de = extra.debtToEquityLatest ?? extra.debtToEquityAvg;
        if (de === null || de > rule.maxDebtToEquity) return false;
      }
      if (rule.minRontaPct !== null && rule.minRontaPct !== undefined) {
        if (extra.rontaAvg === null || extra.rontaAvg < rule.minRontaPct) return false;
      }
    }
  }

  return true;
}

export function getHorizonsMap(state: ScreenerFilterState): Record<CriterionId, HorizonYears> {
  const map = {} as Record<CriterionId, HorizonYears>;
  for (const meta of CRITERIA_META) {
    map[meta.id] = state.rules[meta.id].horizon;
  }
  return map;
}

export function countActiveRules(state: ScreenerFilterState): number {
  let count = 0;
  for (const meta of CRITERIA_META) {
    if (state.rules[meta.id].enabled) count++;
  }
  if (state.exchange !== 'ALL') count++;
  if (state.industry !== 'ALL') count++;
  if (state.minMarketCapB !== null && state.minMarketCapB > 0) count++;
  if (state.minRevenueB !== null && state.minRevenueB > 0) count++;
  if (state.maxRedFlagsAllowed !== null) count++;
  if (state.minExcellentCount !== null) count++;
  if (state.excludeRealEstate) count++;
  if (state.onlyWatchlist) count++;
  if (state.minAdtv20B !== null && state.minAdtv20B > 0) count++;
  if (state.maxPE !== null && state.maxPE > 0) count++;
  if (state.maxPB !== null && state.maxPB > 0) count++;
  if (state.maxEvEbit !== null && state.maxEvEbit > 0) count++;
  if (state.minFcfYieldPct !== null) count++;
  if (state.minDivYieldPct !== null && state.minDivYieldPct > 0) count++;
  if (state.maxPriceToNnwc !== null && state.maxPriceToNnwc > 0) count++;
  if (state.onlyEvNegative) count++;
  if (state.minRevCagrPct !== null) count++;
  if (state.minNpmCagrPct !== null) count++;
  if (state.maxShareDilutionPct !== null) count++;
  if (state.onlyProfitable5Y) count++;
  if (state.minDivConsecutiveYears !== null && state.minDivConsecutiveYears > 0) count++;
  if (state.maxDivPayoutToFcfPct !== null && state.maxDivPayoutToFcfPct > 0) count++;
  if (state.minBuyerPrepaymentToRev !== null && state.minBuyerPrepaymentToRev > 0) count++;
  if (state.maxCccDays !== null) count++;
  return count;
}

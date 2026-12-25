import type { ScreenerTickerRaw } from '@/types/screener';
import type { ValuationTickerRaw } from '@/types/valuation';

export type HistoricalMethodId =
  | 'dcf'
  | 'pe'
  | 'pb_roe'
  | 'ev_ebit'
  | 'ev_ebitda'
  | 'ddm'
  | 'nnwc';

export interface HistoricalValuationConfig {
  dcfMode: 'fcf' | 'owner_earnings' | 'fcff';
  dcfGrowth5Y: number;
  dcfTerminalG: number;
  dcfDiscountR: number;
  targetPE: number;
  pbGrowth: number;
  pbCostOfEquity: number;
  targetEvEbit: number;
  targetEvEbitda: number;
  ddmGrowth: number;
  ddmDiscountR: number;
  marginOfSafetyPct: number;
}

export interface YearlyCorePoint {
  year: number;
  label: string;
  revB: number | null;
  gpB: number | null;
  npmB: number | null;
  cfoB: number | null;
  capexB: number | null;
  fcfB: number | null;
  oeB: number | null;
  equityB: number | null;
  netDebtB: number | null;
  marketCapB: number | null;
  divB: number | null;
}

export interface YearlyValuationPoint {
  year: number;
  label: string;
  isCurrent?: boolean;
  /** Vốn hóa thực tế cuối năm (hoặc hiện tại) - Tỷ VNĐ */
  marketCapB: number | null;
  /** Giá trị nội tại / Vốn chủ sở hữu ước tính theo từng phương pháp - Tỷ VNĐ */
  valuesB: Record<HistoricalMethodId, number | null>;
  /** Trung vị của các phương pháp đang tích chọn - Tỷ VNĐ */
  compositeMedianB: number | null;
  /** Ngưỡng mua theo Biên an toàn - Tỷ VNĐ */
  buyZoneB: number | null;
  /** % Rẻ (+) / Đắt (-) so với trung vị năm đó */
  upsidePct: number | null;
  /** Thực tế vốn hóa thay đổi sau 1 năm (%) để kiểm chứng backtest */
  fwdReturn1YPct: number | null;
  /** Thực tế vốn hóa thay đổi sau 2 năm (%) để kiểm chứng backtest */
  fwdReturn2YPct: number | null;
}

export interface HistoricalAnalysisBundle {
  coreSeries: YearlyCorePoint[];
  valuationSeries: YearlyValuationPoint[];
  sharesCurrent: number | null;
  isFinancial: boolean;
}

export const HISTORICAL_METHOD_META: Array<{
  id: HistoricalMethodId;
  label: string;
  shortLabel: string;
  colorClass: string;
  strokeHex: string;
  corpOnly: boolean;
}> = [
  {
    id: 'dcf',
    label: 'DCF (Dòng tiền 2 giai đoạn)',
    shortLabel: 'DCF',
    colorClass: 'text-emerald-600 dark:text-emerald-400',
    strokeHex: '#10b981',
    corpOnly: true,
  },
  {
    id: 'pe',
    label: 'P/E mục tiêu',
    shortLabel: 'P/E',
    colorClass: 'text-sky-600 dark:text-sky-400',
    strokeHex: '#0ea5e9',
    corpOnly: false,
  },
  {
    id: 'pb_roe',
    label: 'P/B gắn ROE năm đó',
    shortLabel: 'P/B-ROE',
    colorClass: 'text-violet-600 dark:text-violet-400',
    strokeHex: '#8b5cf6',
    corpOnly: false,
  },
  {
    id: 'ev_ebit',
    label: 'EV/EBIT (Buffett)',
    shortLabel: 'EV/EBIT',
    colorClass: 'text-amber-600 dark:text-amber-400',
    strokeHex: '#f59e0b',
    corpOnly: true,
  },
  {
    id: 'ev_ebitda',
    label: 'EV/EBITDA',
    shortLabel: 'EV/EBITDA',
    colorClass: 'text-cyan-600 dark:text-cyan-400',
    strokeHex: '#06b6d4',
    corpOnly: true,
  },
  {
    id: 'ddm',
    label: 'DDM (Chiết khấu Cổ tức)',
    shortLabel: 'DDM',
    colorClass: 'text-pink-600 dark:text-pink-400',
    strokeHex: '#ec4899',
    corpOnly: false,
  },
  {
    id: 'nnwc',
    label: 'NNWC Klarman (Thanh lý)',
    shortLabel: 'NNWC',
    colorClass: 'text-purple-600 dark:text-purple-400',
    strokeHex: '#a855f7',
    corpOnly: true,
  },
];

function numAt(arr: Array<number | null> | undefined, idx: number): number | null {
  if (!arr || idx < 0 || idx >= arr.length) return null;
  const v = arr[idx];
  return typeof v === 'number' && Number.isFinite(v) ? v : null;
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function twoStageDcfB(cf0B: number, g5Pct: number, gTermPct: number, rPct: number): number | null {
  if (!Number.isFinite(cf0B) || cf0B <= 0) return null;
  const g = g5Pct / 100;
  const gt = gTermPct / 100;
  const r = rPct / 100;
  if (r <= gt + 0.005) return null;
  let pv = 0;
  let cf = cf0B;
  for (let t = 1; t <= 5; t++) {
    cf *= 1 + g;
    pv += cf / Math.pow(1 + r, t);
  }
  const tv = (cf * (1 + gt)) / (r - gt);
  return pv + tv / Math.pow(1 + r, 5);
}

export function createDefaultHistoricalConfig(
  scrRaw: ScreenerTickerRaw,
  valRaw?: ValuationTickerRaw | null
): HistoricalValuationConfig {
  const isBank = scrRaw.ct === 'bank';
  const histG = valRaw?.h.npmG5 ?? valRaw?.h.revG5 ?? 10;
  const g5 = Math.round(clamp(histG * 0.8, 6, 15) * 2) / 2;
  const peMed = valRaw?.h.peMed ?? (isBank ? 9.5 : 13);
  const evEbitMed = valRaw?.h.evEbitMed ?? 11;
  const evEbitdaMed = valRaw?.h.evEbitdaMed ?? 8.5;

  return {
    dcfMode: 'fcff',
    dcfGrowth5Y: g5,
    dcfTerminalG: 3.5,
    dcfDiscountR: 12.0,
    targetPE: Math.round(clamp(peMed, 6, 22) * 2) / 2,
    pbGrowth: 4.5,
    pbCostOfEquity: 13.0,
    targetEvEbit: Math.round(clamp(evEbitMed, 5, 22) * 2) / 2,
    targetEvEbitda: Math.round(clamp(evEbitdaMed, 4, 18) * 2) / 2,
    ddmGrowth: 4.0,
    ddmDiscountR: 12.0,
    marginOfSafetyPct: 25,
  };
}

/** Tính toàn bộ chuỗi nền tảng + định giá từng phương pháp qua từng năm BCTC (cũ -> mới -> Nay) */
export function buildHistoricalAnalysis(
  scrRaw: ScreenerTickerRaw,
  valRaw: ValuationTickerRaw | null | undefined,
  config: HistoricalValuationConfig,
  selectedMethods: HistoricalMethodId[]
): HistoricalAnalysisBundle {
  const isFinancial = scrRaw.ct !== 'corp';
  const yearsDesc = scrRaw.y;
  const f = scrRaw.f;
  const coreSeries: YearlyCorePoint[] = [];
  const valPointsRaw: Array<Omit<YearlyValuationPoint, 'fwdReturn1YPct' | 'fwdReturn2YPct'>> = [];
  const ktplFactor = 1 - clamp(valRaw?.h.ktpl ?? 0, 0, 30) / 100;

  const medianOf = (arr: number[]): number | null => {
    if (arr.length === 0) return null;
    const s = [...arr].sort((a, b) => a - b);
    const mid = Math.floor(s.length / 2);
    return s.length % 2 === 1 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
  };

  // Duyệt theo thứ tự thời gian: cũ nhất -> mới nhất
  for (let i = yearsDesc.length - 1; i >= 0; i--) {
    const yr = yearsDesc[i];
    const revM = numAt(f.rev, i);
    const gpM = numAt(f.gp, i);
    const npmM = numAt(f.npm, i);
    const cfoM = numAt(f.cfo, i);
    const capM = numAt(f.cap, i);
    const depM = numAt(f.dep, i);
    const eqM = numAt(f.eq, i);
    const nciM = numAt(f.nci, i) ?? 0;
    const cM = numAt(f.c, i) ?? 0;
    const htmM = numAt(f.htm, i) ?? 0;
    const sdM = numAt(f.sd, i) ?? 0;
    const ldM = numAt(f.ld, i) ?? 0;
    const arM = numAt(f.ar, i) ?? 0;
    const invM = numAt(f.inv, i) ?? 0;
    const tlM = numAt(f.tl, i);
    const prefM = numAt(f.pref, i) ?? 0;
    const ebtM = numAt(f.ebt, i);
    const intM = Math.max(0, numAt(f.int, i) ?? 0);
    const taxM = numAt(f.tax, i);
    const divM = numAt(f.div, i);

    const fcfM = cfoM !== null ? cfoM - Math.max(0, capM ?? 0) : null;
    const maintCapM = depM !== null && depM > 0 ? depM : Math.max(0, capM ?? 0);
    const oeM = cfoM !== null ? cfoM - maintCapM : null;
    const netDebtM = sdM + ldM - (cM + htmM);
    const mcM = scrRaw.mc?.[String(yr)] ?? null;
    const ltfM = !isFinancial ? Math.max(0, numAt(f.ltf, i) ?? 0) : 0;
    const sgaM = numAt(f.sga, i);
    const assIncM = numAt(f.assInc, i) ?? 0;
    const finM = Math.max(0, numAt(f.fin, i) ?? 0);
    const othM = numAt(f.oth, i) ?? 0;

    coreSeries.push({
      year: yr,
      label: String(yr),
      revB: revM !== null ? revM / 1000 : null,
      gpB: gpM !== null ? gpM / 1000 : null,
      npmB: npmM !== null ? npmM / 1000 : null,
      cfoB: cfoM !== null ? cfoM / 1000 : null,
      capexB: capM !== null ? Math.max(0, capM) / 1000 : null,
      fcfB: fcfM !== null ? fcfM / 1000 : null,
      oeB: oeM !== null ? oeM / 1000 : null,
      equityB: eqM !== null ? (eqM - nciM) / 1000 : null,
      netDebtB: !isFinancial ? netDebtM / 1000 : null,
      marketCapB: mcM !== null ? mcM / 1000 : null,
      divB: divM !== null ? Math.max(0, divM) / 1000 : null,
    });

    // Tính giá trị nội tại theo từng phương pháp cho năm yr (đơn vị: Tỷ VNĐ vốn chủ sở hữu)
    const eqParentB = eqM !== null ? (eqM - nciM) / 1000 : null;
    const cashB = (cM + htmM) / 1000;
    const ltfB = ltfM / 1000;
    const debtB = (sdM + ldM) / 1000;
    const nciB = nciM / 1000;
    const tRate =
      ebtM !== null && ebtM > 0 && taxM !== null ? clamp(taxM / ebtM, 0, 0.5) : 0.2;

    // 1. DCF
    let dcfB: number | null = null;
    if (!isFinancial) {
      const cf0B =
        config.dcfMode === 'fcf'
          ? fcfM !== null
            ? fcfM / 1000
            : null
          : config.dcfMode === 'owner_earnings'
            ? oeM !== null
              ? oeM / 1000
              : null
            : cfoM !== null
              ? (cfoM + intM * (1 - tRate) - Math.max(0, capM ?? 0)) / 1000
              : null;
      if (cf0B !== null && cf0B > 0) {
        const total = twoStageDcfB(cf0B, config.dcfGrowth5Y, config.dcfTerminalG, config.dcfDiscountR);
        if (total !== null) {
          const eqVal = config.dcfMode === 'fcff' ? total + cashB + ltfB - debtB - nciB : total;
          if (eqVal > 0) dcfB = eqVal;
        }
      }
    }

    // 2. P/E (đã trừ tỷ lệ trích Quỹ KTPL)
    const npmNetB = npmM !== null ? (npmM / 1000) * ktplFactor : null;
    const peB = npmNetB !== null && npmNetB > 0 ? npmNetB * config.targetPE : null;

    // 3. P/B-ROE (dùng ROE sau KTPL bình quân năm đó, kẹp bảo thủ trong [4%, 35%])
    let pbRoeB: number | null = null;
    if (eqParentB !== null && eqParentB > 0 && npmNetB !== null && npmNetB > 0) {
      const prevEqM = i + 1 < yearsDesc.length ? numAt(f.eq, i + 1) : eqM;
      const prevNciM = i + 1 < yearsDesc.length ? numAt(f.nci, i + 1) ?? 0 : nciM;
      const prevEqParentB = prevEqM !== null ? (prevEqM - prevNciM) / 1000 : eqParentB;
      const avgEqB = (eqParentB + prevEqParentB) / 2;
      if (avgEqB > 0) {
        const roePct = clamp((npmNetB / avgEqB) * 100, 4, 35);
        const rDec = config.pbCostOfEquity / 100;
        const gDec = config.pbGrowth / 100;
        if (rDec > gDec + 0.005 && roePct / 100 > gDec) {
          const fairPb = (roePct / 100 - gDec) / (rDec - gDec);
          pbRoeB = eqParentB * fairPb;
        }
      }
    }

    // 4. EV/EBIT & 5. EV/EBITDA (dùng Core Operating EBIT không đếm trùng tiền gửi)
    let evEbitB: number | null = null;
    let evEbitdaB: number | null = null;
    if (!isFinancial) {
      const coreEbitM =
        gpM !== null && sgaM !== null
          ? gpM - sgaM + assIncM
          : ebtM !== null
            ? ebtM + intM - finM - othM
            : null;
      if (coreEbitM !== null) {
        const ebitB = coreEbitM / 1000;
        const ebitdaB = ebitB + Math.max(0, depM ?? 0) / 1000;
        if (ebitB > 0) {
          const eq = ebitB * config.targetEvEbit + cashB + ltfB - debtB - nciB;
          if (eq > 0) evEbitB = eq;
        }
        if (ebitdaB > 0) {
          const eq = ebitdaB * config.targetEvEbitda + cashB + ltfB - debtB - nciB;
          if (eq > 0) evEbitdaB = eq;
        }
      }
    }

    // 6. DDM
    let ddmB: number | null = null;
    if (divM !== null && divM > 0 && config.ddmDiscountR > config.ddmGrowth + 0.5) {
      const d0B = divM / 1000;
      const gD = config.ddmGrowth / 100;
      const rD = config.ddmDiscountR / 100;
      ddmB = (d0B * (1 + gD)) / (rD - gD);
    }

    // 7. NNWC Klarman
    let nnwcB: number | null = null;
    if (!isFinancial && tlM !== null) {
      const rawNnwc = (cM + htmM + 0.75 * Math.max(0, arM) + 0.5 * Math.max(0, invM) - tlM - Math.max(0, prefM) - Math.max(0, nciM)) / 1000;
      if (rawNnwc > 0) nnwcB = rawNnwc;
    }

    const valuesB: Record<HistoricalMethodId, number | null> = {
      dcf: dcfB,
      pe: peB,
      pb_roe: pbRoeB,
      ev_ebit: evEbitB,
      ev_ebitda: evEbitdaB,
      ddm: ddmB,
      nnwc: nnwcB,
    };

    const chosenVals = selectedMethods
      .map((m) => valuesB[m])
      .filter((v): v is number => v !== null && Number.isFinite(v) && v > 0);
    const compositeMedianB = medianOf(chosenVals);
    const mosFactor = 1 - clamp(config.marginOfSafetyPct, 0, 70) / 100;
    const buyZoneB = compositeMedianB !== null ? compositeMedianB * mosFactor : null;
    const mcB = mcM !== null ? mcM / 1000 : null;
    const upsidePct =
      mcB !== null && mcB > 0 && compositeMedianB !== null
        ? Math.round(((compositeMedianB - mcB) / mcB) * 1000) / 10
        : null;

    valPointsRaw.push({
      year: yr,
      label: String(yr),
      marketCapB: mcB,
      valuesB,
      compositeMedianB,
      buyZoneB,
      upsidePct,
    });
  }

  // Bổ sung điểm "Nay (TTM)" từ valuation_data nếu có
  if (valRaw && valRaw.mc && valRaw.mc > 0) {
    const bs = valRaw.bs;
    const ttm = valRaw.ttm;
    const mcNowB = valRaw.mc / 1000;
    const cashB = ((bs.c ?? 0) + (bs.htm ?? 0)) / 1000;
    const ltfB = !isFinancial ? Math.max(0, (bs.ltf ?? 0) / 1000) : 0;
    const debtB = ((bs.sd ?? 0) + (bs.ld ?? 0)) / 1000;
    const nciB = (bs.nci ?? 0) / 1000;
    const eqParentB = bs.eq !== null ? (bs.eq - (bs.nci ?? 0)) / 1000 : null;
    const tRate =
      ttm.ebt !== null && ttm.ebt > 0 && ttm.tax !== null ? clamp(ttm.tax / ttm.ebt, 0, 0.5) : 0.2;
    const intB = Math.max(0, (ttm.int ?? 0) / 1000);
    const cfoB = ttm.cfo !== null ? ttm.cfo / 1000 : null;
    const capB = Math.max(0, (ttm.cap ?? 0) / 1000);
    const depB = Math.max(0, (ttm.dep ?? 0) / 1000);
    const maintCapNowB = depB > 0 ? depB : capB;

    let dcfB: number | null = null;
    if (!isFinancial && cfoB !== null) {
      const cf0B =
        config.dcfMode === 'fcf'
          ? cfoB - capB
          : config.dcfMode === 'owner_earnings'
            ? cfoB - maintCapNowB
            : cfoB + intB * (1 - tRate) - capB;
      if (cf0B > 0) {
        const total = twoStageDcfB(cf0B, config.dcfGrowth5Y, config.dcfTerminalG, config.dcfDiscountR);
        if (total !== null) {
          const eqVal = config.dcfMode === 'fcff' ? total + cashB + ltfB - debtB - nciB : total;
          if (eqVal > 0) dcfB = eqVal;
        }
      }
    }

    const npmNowNetB = ttm.npm !== null ? (ttm.npm / 1000) * ktplFactor : null;
    const peB = npmNowNetB !== null && npmNowNetB > 0 ? npmNowNetB * config.targetPE : null;
    let pbRoeB: number | null = null;
    if (eqParentB !== null && eqParentB > 0 && npmNowNetB !== null && npmNowNetB > 0) {
      const roePct = clamp((npmNowNetB / eqParentB) * 100, 4, 35);
      const rDec = config.pbCostOfEquity / 100;
      const gDec = config.pbGrowth / 100;
      if (rDec > gDec + 0.005 && roePct / 100 > gDec) {
        pbRoeB = eqParentB * ((roePct / 100 - gDec) / (rDec - gDec));
      }
    }

    let evEbitB: number | null = null;
    let evEbitdaB: number | null = null;
    if (!isFinancial) {
      const coreEbitB =
        ttm.coreEbit !== undefined && ttm.coreEbit !== null
          ? ttm.coreEbit / 1000
          : ttm.ebt !== null
            ? ttm.ebt / 1000 + intB - Math.max(0, (ttm.fin ?? 0) / 1000) - (ttm.oth ?? 0) / 1000
            : null;
      if (coreEbitB !== null) {
        const ebitdaB = coreEbitB + depB;
        if (coreEbitB > 0) {
          const eq = coreEbitB * config.targetEvEbit + cashB + ltfB - debtB - nciB;
          if (eq > 0) evEbitB = eq;
        }
        if (ebitdaB > 0) {
          const eq = ebitdaB * config.targetEvEbitda + cashB + ltfB - debtB - nciB;
          if (eq > 0) evEbitdaB = eq;
        }
      }
    }

    const divRefM = valRaw.h.div3y ?? ttm.div ?? valRaw.h.divLY;
    let ddmB: number | null = null;
    if (divRefM && divRefM > 0 && config.ddmDiscountR > config.ddmGrowth + 0.5) {
      ddmB = ((divRefM / 1000) * (1 + config.ddmGrowth / 100)) / ((config.ddmDiscountR - config.ddmGrowth) / 100);
    }

    let nnwcB: number | null = null;
    if (!isFinancial && bs.tl !== null) {
      const rawNnwc =
        ((bs.c ?? 0) +
          (bs.htm ?? 0) +
          0.75 * Math.max(0, bs.ar ?? 0) +
          0.5 * Math.max(0, bs.inv ?? 0) -
          bs.tl -
          Math.max(0, bs.pref ?? 0) -
          Math.max(0, bs.nci ?? 0)) /
        1000;
      if (rawNnwc > 0) nnwcB = rawNnwc;
    }

    const valuesB: Record<HistoricalMethodId, number | null> = {
      dcf: dcfB,
      pe: peB,
      pb_roe: pbRoeB,
      ev_ebit: evEbitB,
      ev_ebitda: evEbitdaB,
      ddm: ddmB,
      nnwc: nnwcB,
    };
    const chosenVals = selectedMethods
      .map((m) => valuesB[m])
      .filter((v): v is number => v !== null && Number.isFinite(v) && v > 0);
    const compositeMedianB = medianOf(chosenVals);
    const mosFactor = 1 - clamp(config.marginOfSafetyPct, 0, 70) / 100;
    const buyZoneB = compositeMedianB !== null ? compositeMedianB * mosFactor : null;
    const upsidePct =
      compositeMedianB !== null
        ? Math.round(((compositeMedianB - mcNowB) / mcNowB) * 1000) / 10
        : null;

    valPointsRaw.push({
      year: (yearsDesc[0] ?? 2025) + 1,
      label: 'Nay (TTM)',
      isCurrent: true,
      marketCapB: mcNowB,
      valuesB,
      compositeMedianB,
      buyZoneB,
      upsidePct,
    });
  }

  // Tính hiệu suất thực tế sau 1 năm & 2 năm để kiểm chứng tín hiệu Rẻ/Đắt trong quá khứ
  const valuationSeries: YearlyValuationPoint[] = valPointsRaw.map((pt, idx) => {
    const mc0 = pt.marketCapB;
    const mc1 = idx + 1 < valPointsRaw.length ? valPointsRaw[idx + 1].marketCapB : null;
    const mc2 = idx + 2 < valPointsRaw.length ? valPointsRaw[idx + 2].marketCapB : null;
    const fwd1 =
      mc0 !== null && mc0 > 0 && mc1 !== null && mc1 > 0
        ? Math.round(((mc1 - mc0) / mc0) * 1000) / 10
        : null;
    const fwd2 =
      mc0 !== null && mc0 > 0 && mc2 !== null && mc2 > 0
        ? Math.round(((mc2 - mc0) / mc0) * 1000) / 10
        : null;
    return {
      ...pt,
      fwdReturn1YPct: fwd1,
      fwdReturn2YPct: fwd2,
    };
  });

  return {
    coreSeries,
    valuationSeries,
    sharesCurrent: valRaw?.sh ?? scrRaw.sh ?? null,
    isFinancial,
  };
}

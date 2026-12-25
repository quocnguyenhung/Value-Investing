import * as XLSX from 'xlsx';
import type { PeriodType, StatementRow, StatementType, TickerBCTC, UnitMode } from '@/types/bctc';
import type { EvaluatedStock, ScreenerFilterState } from '@/types/screener';
import type { FullValuationResult, ValuationAssumptions, ValuationTickerRaw } from '@/types/valuation';
import { CRITERIA_META, EXCEPTION_LABELS } from '@/lib/valueEngine';
import { formatPeriodLong, sortPeriodsAscending, STATEMENT_TAB_LABELS, UNIT_META } from '@/lib/utils';

function scaleVal(value: number | null | undefined, unit: UnitMode): number | null {
  if (value === null || value === undefined || !Number.isFinite(value)) return null;
  const divisor = UNIT_META[unit].divisor;
  const scaled = value / divisor;
  if (unit === 'vnd') return Math.round(scaled);
  if (unit === 'million') return Math.round(scaled * 100) / 100;
  return Math.round(scaled * 1000) / 1000;
}

function buildSheetMatrix(
  data: TickerBCTC,
  periodType: PeriodType,
  statementType: StatementType,
  unit: UnitMode
): (string | number | null)[][] {
  const periods = sortPeriodsAscending(data.periods[periodType] || []);
  const rows: StatementRow[] = data.statements[periodType]?.[statementType] || [];
  const unitLabel = UNIT_META[unit].label;
  const periodLabel = periodType === 'quarterly' ? 'Theo Quý' : 'Theo Năm';

  const matrix: (string | number | null)[][] = [
    [`${data.meta.ticker} - ${data.meta.name}`],
    [
      `${STATEMENT_TAB_LABELS[statementType].full} (${periodLabel}) | Đơn vị: ${unitLabel} | Sàn: ${data.meta.exchange} | Chuẩn: ${data.meta.accounting_standard || 'VAS'}`,
    ],
    [],
    ['Mã CT', 'Chỉ tiêu', ...periods.map((p) => formatPeriodLong(p))],
  ];

  for (const row of rows) {
    const indent = '  '.repeat(Math.max(0, Math.min(row.level, 5)));
    matrix.push([
      row.key,
      `${indent}${row.label}`,
      ...periods.map((p) => scaleVal(row.values[p], unit)),
    ]);
  }

  return matrix;
}

export function exportTickerToExcel(
  data: TickerBCTC,
  periodType: PeriodType,
  unit: UnitMode
): void {
  const wb = XLSX.utils.book_new();
  const sheets: Array<{ type: StatementType; name: string }> = [
    { type: 'income_statement', name: 'KQKD' },
    { type: 'balance_sheet', name: 'CĐKT' },
    { type: 'cash_flow', name: 'LCTT' },
  ];

  for (const s of sheets) {
    const matrix = buildSheetMatrix(data, periodType, s.type, unit);
    const ws = XLSX.utils.aoa_to_sheet(matrix);
    const periodCount = (data.periods[periodType] || []).length;
    ws['!cols'] = [
      { wch: 10 },
      { wch: 48 },
      ...Array.from({ length: periodCount }, () => ({ wch: 16 })),
    ];
    XLSX.utils.book_append_sheet(wb, ws, s.name);
  }

  const tag = periodType === 'quarterly' ? 'Quy' : 'Nam';
  const unitTag = unit === 'billion' ? 'Ty' : unit === 'million' ? 'Trieu' : 'VND';
  XLSX.writeFile(wb, `${data.meta.ticker}_BCTC_${tag}_${unitTag}.xlsx`);
}

function escapeCsvCell(val: string | number | null): string {
  if (val === null || val === undefined) return '';
  const s = String(val);
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function exportStatementToCSV(
  data: TickerBCTC,
  periodType: PeriodType,
  statementType: StatementType,
  unit: UnitMode
): void {
  const matrix = buildSheetMatrix(data, periodType, statementType, unit);
  const csv = '\uFEFF' + matrix.map((row) => row.map(escapeCsvCell).join(',')).join('\r\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const tag = periodType === 'quarterly' ? 'Quy' : 'Nam';
  const tab = STATEMENT_TAB_LABELS[statementType].short;
  link.href = url;
  link.download = `${data.meta.ticker}_${tab}_${tag}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function buildScreenerMatrix(
  stocks: EvaluatedStock[],
  filterState: ScreenerFilterState
): (string | number | null)[][] {
  const headers = [
    'Mã CK',
    'Tên công ty',
    'Sàn',
    'Ngành ICB',
    'Phân nhóm ngoại lệ',
    'Số năm DL',
    'Điểm Con Hào',
    'Xuất sắc',
    'Đạt chuẩn',
    'Cờ đỏ',
    'Vốn hóa (Tỷ)',
    'Doanh thu gần nhất (Tỷ)',
    ...CRITERIA_META.map((m) => `${m.order}. ${m.shortName} (${filterState.rules[m.id].horizon}N)`),
    'RONTA (%)',
    'Nợ vay / VCSH (×)',
    'Owner Earnings / LNST (%)',
    'LN lõi / LNTT (%)',
    'Người mua trả trước Mã 312 (Tỷ)',
    'Vòng quay HTK (×)',
  ];

  const rows: (string | number | null)[][] = [headers];
  const r2 = (v: number | null) => (v !== null && Number.isFinite(v) ? Math.round(v * 100) / 100 : null);

  for (const s of stocks) {
    rows.push([
      s.raw.t,
      s.raw.fn,
      s.raw.ex,
      s.raw.ind,
      EXCEPTION_LABELS[s.exceptionType].short,
      s.availableYears,
      s.moatScore,
      s.excellentCount,
      s.passCount,
      s.redFlagCount,
      r2(s.extra.latestMarketCapB),
      r2(s.extra.latestRevenueB),
      ...CRITERIA_META.map((m) => r2(s.metrics[m.id].value)),
      r2(s.extra.rontaAvg),
      r2(s.extra.debtToEquityLatest),
      r2(s.extra.ownerEarningsToNi),
      r2(s.extra.coreProfitRatio),
      r2(s.extra.buyerPrepaymentB),
      r2(s.extra.inventoryTurnover),
    ]);
  }
  return rows;
}

export function exportScreenerToExcel(
  stocks: EvaluatedStock[],
  filterState: ScreenerFilterState
): void {
  const wb = XLSX.utils.book_new();
  const matrix = buildScreenerMatrix(stocks, filterState);
  const ws = XLSX.utils.aoa_to_sheet(matrix);
  ws['!cols'] = [
    { wch: 9 },
    { wch: 36 },
    { wch: 8 },
    { wch: 24 },
    { wch: 16 },
    { wch: 10 },
    { wch: 13 },
    { wch: 9 },
    { wch: 10 },
    { wch: 8 },
    { wch: 14 },
    { wch: 16 },
    ...CRITERIA_META.map(() => ({ wch: 16 })),
    { wch: 12 },
    { wch: 14 },
    { wch: 16 },
    { wch: 14 },
    { wch: 18 },
    { wch: 14 },
  ];
  XLSX.utils.book_append_sheet(wb, ws, 'Loc_Dau_Tu_Gia_Tri');
  const tag =
    filterState.globalHorizonMode === 'standard'
      ? 'Chuan'
      : `${filterState.globalHorizonMode}Nam`;
  XLSX.writeFile(wb, `VN_BCTC_Loc_Gia_Tri_${tag}.xlsx`);
}

export function exportScreenerToCSV(
  stocks: EvaluatedStock[],
  filterState: ScreenerFilterState
): void {
  const matrix = buildScreenerMatrix(stocks, filterState);
  const csv = '\uFEFF' + matrix.map((row) => row.map(escapeCsvCell).join(',')).join('\r\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const tag =
    filterState.globalHorizonMode === 'standard'
      ? 'Chuan'
      : `${filterState.globalHorizonMode}Nam`;
  link.href = url;
  link.download = `VN_BCTC_Loc_Gia_Tri_${tag}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportValuationToExcel(
  raw: ValuationTickerRaw,
  assumptions: ValuationAssumptions,
  result: FullValuationResult
): void {
  const wb = XLSX.utils.book_new();
  const r2 = (v: number | null | undefined) =>
    v !== null && v !== undefined && Number.isFinite(v) ? Math.round(v * 100) / 100 : null;

  const summaryRows: (string | number | null)[][] = [
    [`ĐỊNH GIÁ CỔ PHIẾU: ${raw.t} - ${raw.fn}`],
    [
      `Sàn: ${raw.ex} | Ngành: ${raw.ind} | Nhóm định giá: ${result.archetype.title} | Kỳ THTC: ${raw.bs.p} (${raw.bs.tt99 ? 'TT99/2025' : 'TT200'}) | KQKD: ${raw.ttm.isLbl}`,
    ],
    [],
    ['Thông số thị trường', 'Giá trị'],
    ['Thị giá hiện tại (VNĐ/cp)', result.base.priceVnd],
    ['Số cổ phiếu lưu hành (N)', result.base.shares],
    ['Vốn hóa (Tỷ VNĐ)', r2(result.base.marketCapB)],
    ['Enterprise Value - EV (Tỷ VNĐ)', r2(result.base.evB)],
    ['Biên an toàn áp dụng (%)', assumptions.marginOfSafetyPct],
    ['Giá trị hợp lý (Trung vị, VNĐ/cp)', result.composite.medianPrice],
    ['Vùng giá giải ngân (Sau Biên an toàn, VNĐ/cp)', result.composite.buyZoneMid],
    [
      `Lợi nhuận kỳ vọng TB (${assumptions.expectedReturnHorizon}N, %/năm)`,
      result.composite.expectedAnnualReturnPct,
    ],
    ['Reverse DCF - Tăng trưởng ngầm định (%/năm)', result.reverseDcf.impliedGrowthPct],
    [],
    [
      'Phương pháp định giá',
      'Nhóm',
      'Giá hợp lý (VNĐ)',
      'Upside (%)',
      'Lợi nhuận kỳ vọng (%/năm)',
      'Ghi chú giả định',
    ],
    ...result.methods.map((m) => [
      m.label,
      m.group === 'intrinsic' ? 'Nội tại' : m.group === 'relative' ? 'So sánh' : 'Tài sản',
      m.fairPrice,
      m.upsidePct,
      m.expectedAnnualReturnPct,
      m.expectedReturnNote ? `${m.detail} | ${m.expectedReturnNote}` : m.detail,
    ]),
  ];
  const wsSummary = XLSX.utils.aoa_to_sheet(summaryRows);
  wsSummary['!cols'] = [
    { wch: 40 },
    { wch: 16 },
    { wch: 18 },
    { wch: 14 },
    { wch: 22 },
    { wch: 52 },
  ];
  XLSX.utils.book_append_sheet(wb, wsSummary, 'Tong_Hop_Dinh_Gia');

  if (result.dcf.valid) {
    const dcfRows: (string | number | null)[][] = [
      [`DỰ PHÓNG DCF (${assumptions.dcfMode.toUpperCase()}) - ${raw.t}`],
      [`CF0 = ${r2(result.dcf.cf0B)} tỷ | g5Y = ${assumptions.dcfGrowth5Y}% | g∞ = ${assumptions.dcfTerminalG}% | r = ${assumptions.dcfDiscountR}%`],
      [],
      ['Năm', 'Dòng tiền dự phóng (Tỷ VNĐ)', 'Hiện giá PV (Tỷ VNĐ)'],
      ...result.dcf.projections.map((p) => [`Năm +${p.year}`, r2(p.cfB), r2(p.pvB)]),
      ['Giá trị kết thúc (Terminal Value)', r2(result.dcf.terminalValueB), r2(result.dcf.pvTerminalB)],
      ['Tổng giá trị Vốn chủ sở hữu (Tỷ VNĐ)', null, r2(result.dcf.equityValueB)],
      ['Giá hợp lý / cổ phiếu (VNĐ)', null, result.dcf.fairPrice],
    ];
    const wsDcf = XLSX.utils.aoa_to_sheet(dcfRows);
    wsDcf['!cols'] = [{ wch: 34 }, { wch: 24 }, { wch: 22 }];
    XLSX.utils.book_append_sheet(wb, wsDcf, 'DCF_Du_Phong');
  }

  XLSX.writeFile(wb, `${raw.t}_Dinh_Gia_VN_BCTC.xlsx`);
}

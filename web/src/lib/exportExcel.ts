import * as XLSX from 'xlsx';
import type { PeriodType, StatementRow, StatementType, TickerBCTC, UnitMode } from '@/types/bctc';
import { formatPeriodLong, STATEMENT_TAB_LABELS, UNIT_META } from '@/lib/utils';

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
  const periods = data.periods[periodType] || [];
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

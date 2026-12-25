import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import type { CompanyType, StatementType, UnitMode } from '@/types/bctc';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function stripAccents(input: string): string {
  if (!input) return '';
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

export const UNIT_META: Record<UnitMode, { label: string; shortLabel: string; divisor: number; decimals: number }> = {
  billion: { label: 'Tỷ VNĐ', shortLabel: 'Tỷ', divisor: 1e9, decimals: 1 },
  million: { label: 'Triệu VNĐ', shortLabel: 'Triệu', divisor: 1e6, decimals: 0 },
  vnd: { label: 'VNĐ', shortLabel: 'VNĐ', divisor: 1, decimals: 0 },
};

export function formatFinancialValue(value: number | null | undefined, unit: UnitMode): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '-';
  if (value === 0) return '0';

  const cfg = UNIT_META[unit];
  const scaled = value / cfg.divisor;

  // Khi quy đổi sang Tỷ, nếu số tuyệt đối rất nhỏ (< 0.05 tỷ) nhưng khác 0, hiển thị 2 chữ số thập phân
  let maxFrac = cfg.decimals;
  let minFrac = cfg.decimals;
  if (unit === 'billion') {
    const abs = Math.abs(scaled);
    if (abs >= 1000) {
      maxFrac = 1;
      minFrac = 1;
    } else if (abs >= 1) {
      maxFrac = 1;
      minFrac = 1;
    } else if (abs >= 0.01) {
      maxFrac = 2;
      minFrac = 2;
    } else {
      maxFrac = 3;
      minFrac = 0;
    }
  }

  return new Intl.NumberFormat('vi-VN', {
    minimumFractionDigits: minFrac,
    maximumFractionDigits: maxFrac,
  }).format(scaled);
}

export function formatSummaryValue(value: number | null | undefined, unit: UnitMode): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '-';
  const cfg = UNIT_META[unit];
  const scaled = value / cfg.divisor;
  const maxFrac = unit === 'billion' ? (Math.abs(scaled) >= 100 ? 1 : 2) : 0;
  return new Intl.NumberFormat('vi-VN', {
    minimumFractionDigits: unit === 'billion' ? 1 : 0,
    maximumFractionDigits: maxFrac,
  }).format(scaled);
}

export function formatPeriodShort(period: string): string {
  const m = period.match(/^(\d{4})-Q([1-4])$/);
  if (m) return `Q${m[2]}/${m[1].slice(2)}`;
  return period;
}

export function formatPeriodLong(period: string): string {
  const m = period.match(/^(\d{4})-Q([1-4])$/);
  if (m) return `Q${m[2]} ${m[1]}`;
  return `Năm ${period}`;
}

function periodSortKey(period: string): number {
  const q = period.match(/^(\d{4})-Q([1-4])$/);
  if (q) return Number(q[1]) * 10 + Number(q[2]);
  const y = period.match(/^(\d{4})$/);
  if (y) return Number(y[1]) * 10;
  return 0;
}

/** Sắp xếp danh sách năm/quý theo thứ tự thời gian cũ -> mới (trái -> phải). */
export function sortPeriodsAscending(periods: string[]): string[] {
  return [...periods].sort((a, b) => {
    const ka = periodSortKey(a);
    const kb = periodSortKey(b);
    if (ka !== kb) return ka - kb;
    return a.localeCompare(b);
  });
}

export function formatUpdatedDate(iso: string | null | undefined): string {
  if (!iso) return '-';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(d);
}

export function formatBytes(bytes: number | undefined): string {
  if (!bytes || bytes <= 0) return '-';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export const COMPANY_TYPE_META: Record<
  CompanyType,
  { label: string; badgeClass: string }
> = {
  corp: {
    label: 'Doanh nghiệp',
    badgeClass: 'bg-sky-500/12 text-sky-700 dark:text-sky-300 border-sky-500/25',
  },
  bank: {
    label: 'Ngân hàng',
    badgeClass: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/25',
  },
  sec: {
    label: 'Chứng khoán',
    badgeClass: 'bg-violet-500/12 text-violet-700 dark:text-violet-300 border-violet-500/25',
  },
  ins: {
    label: 'Bảo hiểm',
    badgeClass: 'bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/25',
  },
};

export const EXCHANGE_BADGE_CLASS: Record<string, string> = {
  HOSE: 'bg-blue-500/12 text-blue-700 dark:text-blue-300 border-blue-500/25',
  HNX: 'bg-orange-500/12 text-orange-700 dark:text-orange-300 border-orange-500/25',
  UPCOM: 'bg-slate-500/12 text-slate-700 dark:text-slate-300 border-slate-500/25',
};

export const STATEMENT_TAB_LABELS: Record<StatementType, { short: string; full: string }> = {
  income_statement: { short: 'KQKD', full: 'Kết quả kinh doanh' },
  balance_sheet: { short: 'THTC / CĐKT', full: 'Tình hình tài chính (CĐKT)' },
  cash_flow: { short: 'LCTT', full: 'Lưu chuyển tiền tệ' },
};

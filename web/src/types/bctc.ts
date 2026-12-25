export type Exchange = 'HOSE' | 'HNX' | 'UPCOM' | string;
export type CompanyType = 'corp' | 'bank' | 'sec' | 'ins';
export type PeriodType = 'quarterly' | 'yearly';
export type StatementType = 'income_statement' | 'balance_sheet' | 'cash_flow';
export type UnitMode = 'billion' | 'million' | 'vnd';

export interface CompanyItem {
  ticker: string;
  name: string;
  short_name?: string;
  exchange: Exchange;
  industry: string;
  industry_detail?: string;
  icb_code?: string;
  company_type: CompanyType;
}

export interface StatementRow {
  key: string;
  label: string;
  level: number;
  values: Record<string, number | null>;
}

export interface SummaryItem {
  key: string;
  label: string;
  source_label?: string;
  item_code: string;
  value: number | null;
  prev_value: number | null;
  yoy_pct: number | null;
  is_turnaround?: boolean;
}

export interface SummaryBlock {
  period: string | null;
  compare_period: string | null;
  period_type: PeriodType;
  items: SummaryItem[];
}

export interface TickerMeta {
  ticker: string;
  name: string;
  short_name?: string;
  exchange: Exchange;
  industry: string;
  industry_detail?: string;
  icb_code?: string;
  company_type: CompanyType;
  accounting_standard?: string;
  currency: string;
  unit_scale: number;
  source?: string;
  source_modified_at?: string | null;
  updated_at: string;
}

export interface TickerBCTC {
  meta: TickerMeta;
  periods: {
    quarterly: string[];
    yearly: string[];
  };
  statements: {
    quarterly: Record<StatementType, StatementRow[]>;
    yearly: Record<StatementType, StatementRow[]>;
  };
  summary: SummaryBlock & {
    by_period_type?: {
      quarterly?: SummaryBlock;
      yearly?: SummaryBlock;
    };
  };
  raw_preserved?: Record<string, unknown>;
}

export interface RepoMeta {
  last_updated: string;
  total_tickers: number;
  success_count: number;
  failed_count: number;
  failed_tickers: string[];
  validation_warning_count?: number;
  stats_by_type?: Record<string, number>;
  stats_by_exchange?: Record<string, number>;
  parquet_rows?: number;
  parquet_size_bytes?: number;
}

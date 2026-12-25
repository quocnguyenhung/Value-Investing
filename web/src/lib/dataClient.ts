import type { CompanyItem, RepoMeta, TickerBCTC } from '@/types/bctc';

const RAW_BASE = (import.meta.env.VITE_DATA_BASE_URL as string | undefined)?.trim() || '/data';
export const DATA_BASE_URL = RAW_BASE.replace(/\/+$/, '');

const COMPANIES_CACHE_KEY = 'vn-bctc-companies-v1';
const COMPANIES_CACHE_TS_KEY = 'vn-bctc-companies-ts-v1';
const RECENT_KEY = 'vn-bctc-recent-tickers-v1';
const MAX_CACHE_AGE_MS = 1000 * 60 * 60 * 6; // 6 hours

let companiesMemory: CompanyItem[] | null = null;
let metaMemory: RepoMeta | null = null;
const tickerMemory = new Map<string, TickerBCTC>();

export async function fetchCompanies(forceRefresh = false): Promise<CompanyItem[]> {
  if (!forceRefresh && companiesMemory) return companiesMemory;

  if (!forceRefresh) {
    try {
      const ts = Number(sessionStorage.getItem(COMPANIES_CACHE_TS_KEY) || 0);
      const raw = sessionStorage.getItem(COMPANIES_CACHE_KEY);
      if (raw && Date.now() - ts < MAX_CACHE_AGE_MS) {
        const parsed = JSON.parse(raw) as CompanyItem[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          companiesMemory = parsed;
          return parsed;
        }
      }
    } catch {
      // ignore storage errors
    }
  }

  const res = await fetch(`${DATA_BASE_URL}/companies.json`, {
    cache: forceRefresh ? 'reload' : 'default',
  });
  if (!res.ok) {
    throw new Error(`Không tải được danh sách doanh nghiệp (HTTP ${res.status})`);
  }
  const data = (await res.json()) as CompanyItem[];
  companiesMemory = data;
  try {
    sessionStorage.setItem(COMPANIES_CACHE_KEY, JSON.stringify(data));
    sessionStorage.setItem(COMPANIES_CACHE_TS_KEY, String(Date.now()));
  } catch {
    // ignore quota errors
  }
  return data;
}

export async function fetchRepoMeta(): Promise<RepoMeta | null> {
  if (metaMemory) return metaMemory;
  try {
    const res = await fetch(`${DATA_BASE_URL}/meta.json`);
    if (!res.ok) return null;
    const data = (await res.json()) as RepoMeta;
    metaMemory = data;
    return data;
  } catch {
    return null;
  }
}

export async function fetchTickerBCTC(symbol: string): Promise<TickerBCTC> {
  const ticker = symbol.toUpperCase().trim();
  const cached = tickerMemory.get(ticker);
  if (cached) return cached;

  const res = await fetch(`${DATA_BASE_URL}/tickers/${encodeURIComponent(ticker)}.json`);
  if (!res.ok) {
    if (res.status === 404) {
      throw new Error(`NOT_FOUND:${ticker}`);
    }
    throw new Error(`Không tải được dữ liệu ${ticker} (HTTP ${res.status})`);
  }
  const text = await res.text();
  // Defensive check in case SPA fallback served index.html instead of 404 JSON
  if (text.trimStart().startsWith('<!doctype') || text.trimStart().startsWith('<html')) {
    throw new Error(`NOT_FOUND:${ticker}`);
  }
  const data = JSON.parse(text) as TickerBCTC;
  tickerMemory.set(ticker, data);
  return data;
}

export function getRecentTickers(): string[] {
  try {
    const raw = localStorage.getItem(RECENT_KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr.filter((x) => typeof x === 'string').slice(0, 10) : [];
  } catch {
    return [];
  }
}

export function pushRecentTicker(symbol: string): string[] {
  const ticker = symbol.toUpperCase().trim();
  const next = [ticker, ...getRecentTickers().filter((s) => s !== ticker)].slice(0, 10);
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export function getParquetDownloadUrl(): string {
  return `${DATA_BASE_URL}/all_bctc.parquet`;
}

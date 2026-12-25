import type { ScreenerFilterState } from '@/types/screener';
import type { ValuationAssumptions } from '@/types/valuation';

const WATCHLIST_KEY = 'vn-bctc-watchlist-v1';
const SAVED_PRESETS_KEY = 'vn-bctc-screener-presets-v1';
const VAL_ASSUMPTIONS_PREFIX = 'vn-bctc-val-assump-v2:';
const SCREENER_SESSION_KEY = 'vn-bctc-screener-session-v1';
const ACTIVE_QUEUE_KEY = 'vn-bctc-filtered-queue-v1';
const LAST_SYMBOL_KEY = 'vn-bctc-last-symbol-v1';

export interface ScreenerSessionSnapshot {
  filterState: ScreenerFilterState;
  activePreset: string | null;
  screenerMode: 'corp' | 'bank';
  columnView: string;
}

export interface FilteredQueueState {
  sourceLabel: string;
  tickers: string[];
}

export function saveScreenerSession(snap: ScreenerSessionSnapshot): void {
  try {
    sessionStorage.setItem(SCREENER_SESSION_KEY, JSON.stringify(snap));
  } catch {
    // ignore
  }
}

export function loadScreenerSession(): ScreenerSessionSnapshot | null {
  try {
    const raw = sessionStorage.getItem(SCREENER_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' && parsed.filterState ? parsed : null;
  } catch {
    return null;
  }
}

export function saveFilteredQueue(sourceLabel: string, tickers: string[]): void {
  try {
    const payload: FilteredQueueState = {
      sourceLabel,
      tickers: tickers.slice(0, 200),
    };
    sessionStorage.setItem(ACTIVE_QUEUE_KEY, JSON.stringify(payload));
  } catch {
    // ignore
  }
}

export function loadFilteredQueue(): FilteredQueueState | null {
  try {
    const raw = sessionStorage.getItem(ACTIVE_QUEUE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.tickers) || parsed.tickers.length === 0) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveLastActiveSymbol(symbol: string): void {
  const clean = symbol.toUpperCase().trim();
  if (!clean) return;
  try {
    sessionStorage.setItem(LAST_SYMBOL_KEY, clean);
  } catch {
    // ignore
  }
}

export function loadLastActiveSymbol(fallback = 'BMP'): string {
  try {
    return sessionStorage.getItem(LAST_SYMBOL_KEY) || fallback;
  } catch {
    return fallback;
  }
}

export interface SavedScreenerPreset {
  id: string;
  name: string;
  createdAt: string;
  state: ScreenerFilterState;
}

// =========================================================================
// Shared Watchlist (đồng bộ giữa /screener và /valuation)
// =========================================================================

export function loadWatchlist(): string[] {
  try {
    const raw = localStorage.getItem(WATCHLIST_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return [...new Set(parsed.filter((x) => typeof x === 'string').map((x) => x.toUpperCase()))];
  } catch {
    return [];
  }
}

export function saveWatchlist(tickers: string[]): string[] {
  const clean = [...new Set(tickers.map((t) => t.toUpperCase().trim()).filter(Boolean))];
  try {
    localStorage.setItem(WATCHLIST_KEY, JSON.stringify(clean));
  } catch {
    // ignore storage quota errors
  }
  return clean;
}

export function toggleWatchlistTicker(current: string[], ticker: string): string[] {
  const sym = ticker.toUpperCase().trim();
  const next = current.includes(sym) ? current.filter((x) => x !== sym) : [sym, ...current];
  return saveWatchlist(next);
}

// =========================================================================
// Saved Custom Screener Presets
// =========================================================================

export function loadSavedScreenerPresets(): SavedScreenerPreset[] {
  try {
    const raw = localStorage.getItem(SAVED_PRESETS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((x) => x && typeof x.id === 'string' && typeof x.name === 'string' && x.state);
  } catch {
    return [];
  }
}

export function saveCustomScreenerPreset(
  name: string,
  state: ScreenerFilterState
): SavedScreenerPreset[] {
  const trimmed = name.trim();
  if (!trimmed) return loadSavedScreenerPresets();
  const existing = loadSavedScreenerPresets();
  const entry: SavedScreenerPreset = {
    id: `custom_${Date.now()}`,
    name: trimmed,
    createdAt: new Date().toISOString(),
    state,
  };
  const next = [entry, ...existing.filter((p) => p.name.toLowerCase() !== trimmed.toLowerCase())].slice(0, 15);
  try {
    localStorage.setItem(SAVED_PRESETS_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export function deleteCustomScreenerPreset(id: string): SavedScreenerPreset[] {
  const next = loadSavedScreenerPresets().filter((p) => p.id !== id);
  try {
    localStorage.setItem(SAVED_PRESETS_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

// =========================================================================
// Per-ticker Valuation Assumptions Persistence + URL Share Encoding
// =========================================================================

export function loadSavedValuationAssumptions(
  ticker: string,
  defaults: ValuationAssumptions
): { assumptions: ValuationAssumptions; isSaved: boolean } {
  try {
    const raw = localStorage.getItem(`${VAL_ASSUMPTIONS_PREFIX}${ticker.toUpperCase()}`);
    if (!raw) return { assumptions: defaults, isSaved: false };
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return { assumptions: defaults, isSaved: false };
    // Gộp với defaults để đảm bảo không thiếu trường mới khi nâng cấp app
    return {
      assumptions: {
        ...defaults,
        ...parsed,
        // Luôn giữ thị giá & số CP mới nhất từ thị trường trừ khi người dùng chủ động sửa khác đi
        rnavItems: Array.isArray(parsed.rnavItems) && parsed.rnavItems.length > 0 ? parsed.rnavItems : defaults.rnavItems,
        selectedMethods: Array.isArray(parsed.selectedMethods) ? parsed.selectedMethods : defaults.selectedMethods,
      },
      isSaved: true,
    };
  } catch {
    return { assumptions: defaults, isSaved: false };
  }
}

export function saveValuationAssumptions(ticker: string, assumptions: ValuationAssumptions): void {
  try {
    localStorage.setItem(`${VAL_ASSUMPTIONS_PREFIX}${ticker.toUpperCase()}`, JSON.stringify(assumptions));
  } catch {
    // ignore
  }
}

export function clearSavedValuationAssumptions(ticker: string): void {
  try {
    localStorage.removeItem(`${VAL_ASSUMPTIONS_PREFIX}${ticker.toUpperCase()}`);
  } catch {
    // ignore
  }
}

export function buildShareableValuationUrl(
  ticker: string,
  assumptions: ValuationAssumptions
): string {
  const url = new URL(`${window.location.origin}/valuation/${ticker.toUpperCase()}`);
  const compact = {
    p: assumptions.priceVnd,
    nm: assumptions.useNormalizedMidCycle ? 1 : 0,
    dm: assumptions.dcfMode,
    tm: assumptions.dcfTerminalMode,
    em: assumptions.dcfExitMultiple,
    g: assumptions.dcfGrowth5Y,
    gt: assumptions.dcfTerminalG,
    r: assumptions.dcfDiscountR,
    pe: assumptions.peTargetMultiple,
    peg: assumptions.peExpectedGrowth,
    roe: assumptions.pbSustainableRoe,
    ev: assumptions.targetEvEbit,
    mos: assumptions.marginOfSafetyPct,
  };
  url.searchParams.set('cfg', btoa(JSON.stringify(compact)));
  return url.toString();
}

export function parseValuationUrlOverrides(
  defaults: ValuationAssumptions
): Partial<ValuationAssumptions> | null {
  try {
    const params = new URLSearchParams(window.location.search);
    const cfg = params.get('cfg');
    if (!cfg) return null;
    const raw = JSON.parse(atob(cfg));
    if (!raw || typeof raw !== 'object') return null;
    const out: Partial<ValuationAssumptions> = {};
    if (typeof raw.p === 'number' && raw.p > 0) out.priceVnd = raw.p;
    if (raw.nm === 1 || raw.nm === 0) out.useNormalizedMidCycle = raw.nm === 1;
    if (raw.dm === 'fcf' || raw.dm === 'owner_earnings' || raw.dm === 'fcff') out.dcfMode = raw.dm;
    if (raw.tm === 'gordon' || raw.tm === 'exit_multiple') out.dcfTerminalMode = raw.tm;
    if (typeof raw.em === 'number') out.dcfExitMultiple = raw.em;
    if (typeof raw.g === 'number') out.dcfGrowth5Y = raw.g;
    if (typeof raw.gt === 'number') out.dcfTerminalG = raw.gt;
    if (typeof raw.r === 'number') out.dcfDiscountR = raw.r;
    if (typeof raw.pe === 'number') out.peTargetMultiple = raw.pe;
    if (typeof raw.peg === 'number') out.peExpectedGrowth = raw.peg;
    if (typeof raw.roe === 'number') out.pbSustainableRoe = raw.roe;
    if (typeof raw.ev === 'number') out.targetEvEbit = raw.ev;
    if (typeof raw.mos === 'number') out.marginOfSafetyPct = raw.mos;
    return Object.keys(out).length > 0 ? { ...defaults, ...out } : null;
  } catch {
    return null;
  }
}

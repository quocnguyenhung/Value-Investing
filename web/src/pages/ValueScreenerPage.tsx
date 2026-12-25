import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  BarChart3,
  Bookmark,
  BookOpen,
  Calculator,
  CalendarRange,
  Check,
  ChevronDown,
  ChevronUp,
  Download,
  FileSpreadsheet,
  FileText,
  Filter,
  Gem,
  GraduationCap,
  Info,
  Landmark,
  LineChart,
  RotateCcw,
  Save,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { BankScreenerPanel } from '@/components/BankScreenerPanel';
import { ScreenerFilterPanel } from '@/components/ScreenerFilterPanel';
import {
  ReferenceCheatSheetModal,
  ScreenerTickerDrawer,
} from '@/components/ScreenerTickerDrawer';
import { ThemeToggle } from '@/components/ThemeToggle';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { NativeSelect } from '@/components/ui/select';
import { fetchValueScreener } from '@/lib/dataClient';
import { exportScreenerToCSV, exportScreenerToExcel } from '@/lib/exportExcel';
import {
  deleteCustomScreenerPreset,
  loadSavedScreenerPresets,
  loadScreenerSession,
  loadWatchlist,
  saveCustomScreenerPreset,
  saveFilteredQueue,
  saveScreenerSession,
  toggleWatchlistTicker,
  type SavedScreenerPreset,
} from '@/lib/storage';
import {
  countActiveRules,
  createDefaultRules,
  createInitialFilterState,
  CRITERIA_BY_ID,
  CRITERIA_META,
  evaluateStock,
  EXCEPTION_LABELS,
  getHorizonsMap,
  matchesScreenerFilters,
  SCREENER_PRESETS,
  type PresetKey,
} from '@/lib/valueEngine';
import { cn, EXCHANGE_BADGE_CLASS, formatUpdatedDate, stripAccents } from '@/lib/utils';
import type {
  CriterionFilterRule,
  CriterionGroupId,
  CriterionId,
  EvaluatedStock,
  HorizonYears,
  MetricRating,
  ScreenerDataset,
  ScreenerFilterState,
} from '@/types/screener';

interface ValueScreenerPageProps {
  onNavigateHome: () => void;
  onNavigateValuation: (symbol?: string) => void;
  onNavigateCharts: (symbol?: string) => void;
  onNavigateLearn: () => void;
  onSelectTicker: (ticker: string) => void;
  onOpenCommandSearch: () => void;
}

type ColumnView = 'overview' | 'valuation' | CriterionGroupId | 'all';
type SortKey =
  | 'moatScore'
  | 'ticker'
  | 'marketCap'
  | 'revenue'
  | 'adtv20B'
  | 'peTtm'
  | 'pbLatest'
  | 'evEbitTtm'
  | 'fcfYieldPct'
  | 'divYieldPct'
  | 'priceToNnwc'
  | 'revCagrPct'
  | 'npmCagrPct'
  | 'shareDilutionCagrPct'
  | 'ronta'
  | 'debtToEquity'
  | 'ownerEarnings'
  | 'buyerPrepayment'
  | 'inventoryTurnover'
  | 'cccDays'
  | CriterionId;

const HORIZONS: HorizonYears[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const EXCHANGES = ['ALL', 'HOSE', 'HNX', 'UPCOM'] as const;
const PAGE_STEP = 50;

const COLUMN_VIEWS: Array<{ id: ColumnView; label: string }> = [
  { id: 'overview', label: 'Tổng quan' },
  { id: 'valuation', label: 'Định giá & Thanh khoản' },
  { id: 'balance_sheet', label: 'Nhóm 1: CĐKT' },
  { id: 'income_statement', label: 'Nhóm 2: KQKD' },
  { id: 'cash_flow', label: 'Nhóm 3: LCTT' },
  { id: 'composite', label: 'Nhóm 4: Tổng hợp' },
  { id: 'all', label: 'Tất cả 13 tiêu chí' },
];

const OVERVIEW_CRITERIA: CriterionId[] = [
  'net_debt_years',
  'gross_margin',
  'net_margin',
  'cfo_to_ni',
  'fcf_to_ni',
  'roic',
  'roe_safe',
  'one_dollar',
];

const RATING_CELL_CLASS: Record<MetricRating, string> = {
  excellent: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 font-semibold',
  pass: 'text-foreground font-medium',
  watch: 'bg-amber-500/10 text-amber-700 dark:text-amber-300',
  red_flag: 'bg-rose-500/12 text-rose-700 dark:text-rose-300 font-semibold',
  na: 'text-muted-foreground/50',
};

function fmtBillionShort(val: number | null): string {
  if (val === null || !Number.isFinite(val)) return '-';
  if (Math.abs(val) >= 1000) {
    return `${new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 1 }).format(val / 1000)}N tỷ`;
  }
  return `${new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 0 }).format(val)} tỷ`;
}

function fmtNum(val: number | null, dec = 1): string {
  if (val === null || !Number.isFinite(val)) return '-';
  return new Intl.NumberFormat('vi-VN', {
    minimumFractionDigits: dec,
    maximumFractionDigits: dec,
  }).format(val);
}

export function ValueScreenerPage({
  onNavigateHome,
  onNavigateValuation,
  onNavigateCharts,
  onNavigateLearn,
  onSelectTicker,
  onOpenCommandSearch,
}: ValueScreenerPageProps) {
  const [dataset, setDataset] = useState<ScreenerDataset | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const initialSession = useMemo(() => loadScreenerSession(), []);
  const [filterState, setFilterState] = useState<ScreenerFilterState>(() =>
    initialSession?.filterState
      ? { ...createInitialFilterState(), ...initialSession.filterState }
      : createInitialFilterState()
  );
  const [screenerMode, setScreenerMode] = useState<'corp' | 'bank'>(
    () => initialSession?.screenerMode ?? 'corp'
  );
  const [activePreset, setActivePreset] = useState<PresetKey | null>(
    () => (initialSession ? (initialSession.activePreset as PresetKey | null) : 'all')
  );
  const [showCriteriaPanel, setShowCriteriaPanel] = useState(true);
  const [showValuationStrip, setShowValuationStrip] = useState(true);
  const [showCheatSheet, setShowCheatSheet] = useState(false);
  const [columnView, setColumnView] = useState<ColumnView>(
    () => (initialSession?.columnView as ColumnView) || 'overview'
  );
  const [sortKey, setSortKey] = useState<SortKey>('moatScore');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [limit, setLimit] = useState(PAGE_STEP);
  const [selectedTicker, setSelectedTicker] = useState<string | null>(null);
  const [watchlist, setWatchlist] = useState<string[]>(() => loadWatchlist());
  const [savedPresets, setSavedPresets] = useState<SavedScreenerPreset[]>(() =>
    loadSavedScreenerPresets()
  );
  const [presetNameInput, setPresetNameInput] = useState('');
  const [showSavePreset, setShowSavePreset] = useState(false);

  // Tự động lưu trạng thái bộ lọc vào sessionStorage để nhảy qua Định giá/BCTC/Biểu đồ rồi quay lại không mất lọc!
  useEffect(() => {
    saveScreenerSession({
      filterState,
      activePreset,
      screenerMode,
      columnView,
    });
  }, [filterState, activePreset, screenerMode, columnView]);

  const watchlistSet = useMemo(() => new Set(watchlist), [watchlist]);
  const handleToggleWatchlist = (ticker: string) => {
    setWatchlist((prev) => toggleWatchlistTicker(prev, ticker));
  };

  const bankItems = useMemo(
    () => (dataset ? dataset.items.filter((it) => it.ct === 'bank') : []),
    [dataset]
  );

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    fetchValueScreener()
      .then((res) => {
        if (!active) return;
        setDataset(res);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Lỗi tải dữ liệu lọc cổ phiếu.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const horizonsKey = useMemo(
    () => CRITERIA_META.map((m) => filterState.rules[m.id].horizon).join(','),
    [filterState.rules]
  );

  // Tính toán 13 tiêu chí cho toàn bộ mã khi thay đổi dataset, kỳ hạn, hoặc ngoại lệ bán lẻ
  const evaluatedAll = useMemo<EvaluatedStock[]>(() => {
    if (!dataset) return [];
    const horizons = getHorizonsMap(filterState);
    return dataset.items.map((item) =>
      evaluateStock(item, horizons, filterState.applyRetailGrossMarginException)
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dataset, horizonsKey, filterState.applyRetailGrossMarginException]);

  const evaluatedByTicker = useMemo(
    () => new Map(evaluatedAll.map((s) => [s.raw.t, s])),
    [evaluatedAll]
  );

  const selectedStock = selectedTicker ? evaluatedByTicker.get(selectedTicker) ?? null : null;

  const industries = useMemo(() => {
    if (!dataset) return [];
    const map = new Map<string, number>();
    for (const item of dataset.items) {
      if (filterState.excludeFinancials && item.ct !== 'corp') continue;
      if (item.ind) map.set(item.ind, (map.get(item.ind) || 0) + 1);
    }
    return [...map.entries()].sort((a, b) => b[1] - a[1]);
  }, [dataset, filterState.excludeFinancials]);

  // Tổng số doanh nghiệp trong tập nguồn đang xét (sau khi xét loại tài chính)
  const baseUniverseCount = useMemo(
    () =>
      evaluatedAll.filter((s) =>
        filterState.excludeFinancials ? s.exceptionType !== 'financial' : true
      ).length,
    [evaluatedAll, filterState.excludeFinancials]
  );

  // Lọc + tìm kiếm
  const filteredStocks = useMemo(() => {
    const q = stripAccents(filterState.search);
    return evaluatedAll.filter((s) => {
      if (!matchesScreenerFilters(s, filterState, watchlistSet)) return false;
      if (!q) return true;
      const hay = stripAccents(`${s.raw.t} ${s.raw.n} ${s.raw.fn} ${s.raw.ind} ${s.raw.indd}`);
      return hay.includes(q);
    });
  }, [evaluatedAll, filterState, watchlistSet]);

  // Sắp xếp kết quả
  const sortedStocks = useMemo(() => {
    const getSortVal = (s: EvaluatedStock): number | string | null => {
      if (sortKey === 'ticker') return s.raw.t;
      if (sortKey === 'moatScore') return s.moatScore;
      if (sortKey === 'marketCap') return s.extra.latestMarketCapB;
      if (sortKey === 'revenue') return s.extra.latestRevenueB;
      if (sortKey === 'adtv20B') return s.extra.adtv20B;
      if (sortKey === 'peTtm') return s.extra.peTtm;
      if (sortKey === 'pbLatest') return s.extra.pbLatest;
      if (sortKey === 'evEbitTtm') return s.extra.evEbitTtm;
      if (sortKey === 'fcfYieldPct') return s.extra.fcfYieldPct;
      if (sortKey === 'divYieldPct') return s.extra.divYieldPct;
      if (sortKey === 'priceToNnwc') return s.extra.priceToNnwc;
      if (sortKey === 'revCagrPct') return s.extra.revCagrPct;
      if (sortKey === 'npmCagrPct') return s.extra.npmCagrPct;
      if (sortKey === 'shareDilutionCagrPct') return s.extra.shareDilutionCagrPct;
      if (sortKey === 'ronta') return s.extra.rontaAvg;
      if (sortKey === 'debtToEquity') return s.extra.debtToEquityLatest;
      if (sortKey === 'ownerEarnings') return s.extra.ownerEarningsToNi;
      if (sortKey === 'buyerPrepayment') return s.extra.buyerPrepaymentB;
      if (sortKey === 'inventoryTurnover') return s.extra.inventoryTurnover;
      if (sortKey === 'cccDays') return s.extra.cccDays;
      return s.metrics[sortKey].value;
    };

    const arr = [...filteredStocks];
    arr.sort((a, b) => {
      const va = getSortVal(a);
      const vb = getSortVal(b);

      if (typeof va === 'string' && typeof vb === 'string') {
        return sortDir === 'asc' ? va.localeCompare(vb) : vb.localeCompare(va);
      }

      const na = typeof va === 'number' && Number.isFinite(va) ? va : null;
      const nb = typeof vb === 'number' && Number.isFinite(vb) ? vb : null;
      if (na === null && nb === null) return b.moatScore - a.moatScore;
      if (na === null) return 1;
      if (nb === null) return -1;
      if (na !== nb) return sortDir === 'asc' ? na - nb : nb - na;

      // Tie-breaker: Điểm Con Hào -> số tiêu chí Xuất sắc -> ít cờ đỏ
      if (b.moatScore !== a.moatScore) return b.moatScore - a.moatScore;
      if (b.excellentCount !== a.excellentCount) return b.excellentCount - a.excellentCount;
      return a.redFlagCount - b.redFlagCount;
    });
    return arr;
  }, [filteredStocks, sortKey, sortDir]);

  const stats = useMemo(() => {
    if (filteredStocks.length === 0) {
      return { avgScore: 0, cleanCount: 0, netCashCount: 0 };
    }
    let scoreSum = 0;
    let cleanCount = 0;
    let netCashCount = 0;
    for (const s of filteredStocks) {
      scoreSum += s.moatScore;
      if (s.redFlagCount === 0) cleanCount++;
      if (s.extra.isNetCash) netCashCount++;
    }
    return {
      avgScore: Math.round(scoreSum / filteredStocks.length),
      cleanCount,
      netCashCount,
    };
  }, [filteredStocks]);

  // Đếm live số mã khớp của từng Preset mẫu để hiển thị cấp độ khó -> dễ trực quan
  const presetCounts = useMemo(() => {
    const out = {} as Record<PresetKey, number>;
    if (evaluatedAll.length === 0) return out;
    const baseState = createInitialFilterState();
    for (const preset of SCREENER_PRESETS) {
      const built = preset.build(baseState);
      let cnt = 0;
      for (const s of evaluatedAll) {
        if (matchesScreenerFilters(s, built, watchlistSet)) cnt++;
      }
      out[preset.key] = cnt;
    }
    return out;
  }, [evaluatedAll, watchlistSet]);

  const activeQueueLabel = useMemo(() => {
    if (activePreset) {
      const found = SCREENER_PRESETS.find((p) => p.key === activePreset);
      if (found) return `Lọc: ${found.label}`;
    }
    return 'Danh sách lọc';
  }, [activePreset]);

  const jumpToTickerView = (target: 'valuation' | 'bctc' | 'charts', ticker: string) => {
    const list =
      screenerMode === 'bank'
        ? bankItems.map((b) => b.t)
        : sortedStocks.map((s) => s.raw.t);
    saveFilteredQueue(screenerMode === 'bank' ? 'Lọc Ngân hàng' : activeQueueLabel, list);
    if (target === 'valuation') onNavigateValuation(ticker);
    else if (target === 'charts') onNavigateCharts(ticker);
    else onSelectTicker(ticker);
  };

  const activeRuleCount = useMemo(() => countActiveRules(filterState), [filterState]);
  const maxYearsAvailable = dataset?.max_years_available ?? 8;
  const requestedMaxHorizon = useMemo(
    () => Math.max(...CRITERIA_META.map((m) => filterState.rules[m.id].horizon)),
    [filterState.rules]
  );

  // Handlers
  const handleGlobalHorizonChange = (mode: 'standard' | HorizonYears) => {
    setFilterState((prev) => {
      const nextRules = { ...prev.rules };
      for (const meta of CRITERIA_META) {
        nextRules[meta.id] = {
          ...nextRules[meta.id],
          horizon: mode === 'standard' ? meta.defaultHorizon : mode,
        };
      }
      return { ...prev, globalHorizonMode: mode, rules: nextRules };
    });
    setLimit(PAGE_STEP);
  };

  const handleUpdateRule = (id: CriterionId, patch: Partial<CriterionFilterRule>) => {
    setActivePreset(null);
    setFilterState((prev) => ({
      ...prev,
      rules: {
        ...prev.rules,
        [id]: { ...prev.rules[id], ...patch },
      },
    }));
    setLimit(PAGE_STEP);
  };

  const handleEnableGroupPass = (groupId: CriterionGroupId) => {
    setActivePreset(null);
    setFilterState((prev) => {
      const nextRules = { ...prev.rules };
      for (const meta of CRITERIA_META) {
        if (meta.group === groupId) {
          nextRules[meta.id] = {
            ...nextRules[meta.id],
            enabled: true,
            threshold: meta.passThreshold,
          };
        }
      }
      return { ...prev, rules: nextRules };
    });
    setLimit(PAGE_STEP);
  };

  const handleClearGroup = (groupId: CriterionGroupId) => {
    setActivePreset(null);
    setFilterState((prev) => {
      const nextRules = { ...prev.rules };
      for (const meta of CRITERIA_META) {
        if (meta.group === groupId) {
          nextRules[meta.id] = { ...nextRules[meta.id], enabled: false };
        }
      }
      return { ...prev, rules: nextRules };
    });
    setLimit(PAGE_STEP);
  };

  const handleResetAllCriteria = () => {
    setActivePreset('all');
    setFilterState((prev) => ({
      ...prev,
      rules: createDefaultRules(
        prev.globalHorizonMode === 'standard' ? undefined : prev.globalHorizonMode,
        false
      ),
    }));
    setLimit(PAGE_STEP);
  };

  const handleApplyPreset = (presetKey: PresetKey) => {
    const preset = SCREENER_PRESETS.find((p) => p.key === presetKey);
    if (!preset) return;
    setActivePreset(presetKey);
    setFilterState((prev) => preset.build(prev));
    setLimit(PAGE_STEP);
  };

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'desc' ? 'asc' : 'desc'));
    } else {
      setSortKey(key);
      if (key === 'ticker') {
        setSortDir('asc');
      } else if (key in CRITERIA_BY_ID) {
        const dir = CRITERIA_BY_ID[key as CriterionId].direction;
        setSortDir(dir === 'lower_better' ? 'asc' : 'desc');
      } else if (
        key === 'debtToEquity' ||
        key === 'peTtm' ||
        key === 'pbLatest' ||
        key === 'evEbitTtm' ||
        key === 'priceToNnwc' ||
        key === 'shareDilutionCagrPct' ||
        key === 'cccDays'
      ) {
        setSortDir('asc');
      } else {
        setSortDir('desc');
      }
    }
  };

  const visibleCriteriaCols: CriterionId[] = useMemo(() => {
    if (columnView === 'valuation') return [];
    if (columnView === 'overview') return OVERVIEW_CRITERIA;
    if (columnView === 'all') return CRITERIA_META.map((m) => m.id);
    return CRITERIA_META.filter((m) => m.group === columnView).map((m) => m.id);
  }, [columnView]);

  const renderSortIcon = (key: SortKey) => {
    if (sortKey !== key) return <ArrowUpDown className="h-3 w-3 opacity-40 shrink-0" />;
    return sortDir === 'desc' ? (
      <ArrowDown className="h-3 w-3 text-primary shrink-0" />
    ) : (
      <ArrowUp className="h-3 w-3 text-primary shrink-0" />
    );
  };

  const renderToggleChip = ({
    checked,
    label,
    title,
    onChange,
  }: {
    checked: boolean;
    label: string;
    title?: string;
    onChange: (next: boolean) => void;
  }) => (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      title={title}
      onClick={() => onChange(!checked)}
      className={cn(
        'inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap select-none',
        checked
          ? 'border-primary/45 bg-primary/10 text-primary'
          : 'border-input bg-background text-muted-foreground hover:bg-accent/50 hover:text-foreground'
      )}
    >
      <span
        className={cn(
          'flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-[4px] border transition-colors',
          checked
            ? 'border-primary bg-primary text-primary-foreground'
            : 'border-muted-foreground/45 bg-card'
        )}
      >
        {checked && <Check className="h-2.5 w-2.5 stroke-[3]" />}
      </span>
      <span>{label}</span>
    </button>
  );

  return (
    <div className="min-h-screen flex flex-col">
      {/* Sticky Top Header */}
      <header className="sticky top-0 z-30 border-b bg-background/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 sm:px-6 py-2.5">
          <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
            <button
              type="button"
              onClick={onNavigateHome}
              className="hidden sm:flex items-center gap-2 text-left cursor-pointer group shrink-0"
              aria-label="Về trang chủ VN BCTC"
            >
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-slate-900 dark:bg-primary text-white dark:text-primary-foreground shadow-xs">
                <BarChart3 className="h-4.5 w-4.5" />
              </div>
              <div className="hidden lg:block min-w-0">
                <div className="text-sm font-bold tracking-tight leading-none group-hover:text-primary transition-colors">
                  VN BCTC
                </div>
                <div className="text-[10px] text-muted-foreground mt-0.5 whitespace-nowrap">
                  BCTC • Lọc • Định Giá • Học
                </div>
              </div>
            </button>

            {/* Primary 4-Page Navigation Switcher */}
            <nav
              aria-label="Điều hướng chính"
              className="inline-flex h-8 items-center rounded-lg border bg-muted/60 p-0.5 text-[11px] sm:text-xs font-semibold"
            >
              <button
                type="button"
                onClick={onNavigateHome}
                className="inline-flex h-full items-center whitespace-nowrap rounded-md px-2 sm:px-2.5 text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
              >
                <span className="sm:hidden">BCTC</span>
                <span className="hidden sm:inline">Tra cứu BCTC</span>
              </button>
              <button
                type="button"
                className="inline-flex h-full items-center gap-1 whitespace-nowrap rounded-md bg-card px-2 sm:px-2.5 text-primary shadow-2xs cursor-default"
              >
                <Gem className="h-3.5 w-3.5 shrink-0 hidden sm:block" />
                <span className="sm:hidden">Lọc</span>
                <span className="hidden sm:inline">Lọc Giá Trị</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigateValuation()}
                className="inline-flex h-full items-center gap-1 whitespace-nowrap rounded-md px-2 sm:px-2.5 text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
              >
                <Calculator className="h-3.5 w-3.5 shrink-0 hidden sm:block" />
                <span>Định giá</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigateCharts()}
                className="inline-flex h-full items-center gap-1 whitespace-nowrap rounded-md px-2 sm:px-2.5 text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
              >
                <LineChart className="h-3.5 w-3.5 shrink-0 hidden sm:block" />
                <span>Biểu đồ</span>
              </button>
              <button
                type="button"
                onClick={onNavigateLearn}
                className="inline-flex h-full items-center gap-1 whitespace-nowrap rounded-md px-2 sm:px-2.5 text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
              >
                <GraduationCap className="h-3.5 w-3.5 shrink-0 hidden sm:block" />
                <span className="sm:hidden">Học</span>
                <span className="hidden sm:inline">Học Viện</span>
              </button>
            </nav>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setShowCheatSheet(true)}
              className="h-8 gap-1.5 px-2 sm:px-2.5 text-xs whitespace-nowrap"
              title="Xem bảng chuẩn 13 tiêu chí TT200 & 3 ngoại lệ ngành"
              aria-label="Chuẩn lọc TT200"
            >
              <BookOpen className="h-3.5 w-3.5 text-primary shrink-0" />
              <span className="hidden md:inline">Chuẩn lọc TT200</span>
            </Button>
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              onClick={onOpenCommandSearch}
              aria-label="Tìm nhanh mã cổ phiếu"
              title="Tìm nhanh (⌘K)"
            >
              <Search className="h-4 w-4" />
            </Button>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-3 sm:px-6 py-4 space-y-4">
        {/* Title + Global 1-10 Year Horizon Bar + Presets */}
        <section className="rounded-2xl border bg-card p-3.5 sm:p-5 shadow-xs space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-base sm:text-xl font-extrabold tracking-tight">
                  Bộ lọc Cổ phiếu Đầu tư Giá trị (Con hào Kinh tế)
                </h1>
                {dataset && (
                  <Badge variant="default" className="text-[11px]">
                    {dataset.corp_count.toLocaleString('vi-VN')} DN phi tài chính
                  </Badge>
                )}
              </div>
              <p className="text-xs text-muted-foreground max-w-3xl leading-relaxed">
                Kiểm chứng <strong>13 chỉ tiêu chuẩn TT99/2025 &amp; TT200</strong> xuyên suốt chu kỳ kinh tế
                <strong> 1-10 năm</strong> (khuyến nghị 7-10 năm, tối thiểu 5 năm cho DN mới niêm yết).
                {dataset && (
                  <>
                    {' '}
                    • Dữ liệu cập nhật {formatUpdatedDate(dataset.generated_at)}
                    {dataset.market_cap_date ? ` • Vốn hóa: ${dataset.market_cap_date}` : ''}.
                  </>
                )}
              </p>
            </div>

            {dataset && (
              <div className="flex items-center gap-1.5 flex-wrap shrink-0">
                <div className="inline-flex rounded-xl border bg-muted/55 p-0.5 text-xs font-semibold">
                  <button
                    type="button"
                    onClick={() => setScreenerMode('corp')}
                    className={cn(
                      'inline-flex items-center gap-1 rounded-lg px-2.5 py-1 transition-all cursor-pointer whitespace-nowrap',
                      screenerMode === 'corp'
                        ? 'bg-card text-primary shadow-2xs'
                        : 'text-muted-foreground hover:text-foreground'
                    )}
                  >
                    <Gem className="h-3.5 w-3.5" />
                    <span>Phi tài chính (13)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setScreenerMode('bank')}
                    className={cn(
                      'inline-flex items-center gap-1 rounded-lg px-2.5 py-1 transition-all cursor-pointer whitespace-nowrap',
                      screenerMode === 'bank'
                        ? 'bg-card text-violet-600 dark:text-violet-400 shadow-2xs'
                        : 'text-muted-foreground hover:text-foreground'
                    )}
                  >
                    <Landmark className="h-3.5 w-3.5" />
                    <span>Ngân hàng ({bankItems.length})</span>
                  </button>
                </div>

                {screenerMode === 'corp' && (
                  <>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => exportScreenerToCSV(sortedStocks, filterState)}
                      disabled={sortedStocks.length === 0}
                      className="h-8 px-2.5 text-xs"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>CSV</span>
                    </Button>
                    <Button
                      type="button"
                      variant="default"
                      size="sm"
                      onClick={() => exportScreenerToExcel(sortedStocks, filterState)}
                      disabled={sortedStocks.length === 0}
                      className="h-8 px-2.5 text-xs"
                    >
                      <FileSpreadsheet className="h-3.5 w-3.5" />
                      <span>Excel ({sortedStocks.length})</span>
                    </Button>
                  </>
                )}
              </div>
            )}
          </div>

          {screenerMode === 'corp' && (
            <>

          {/* Global 1-10 Year Horizon Segmented Selector */}
          <div className="rounded-xl border bg-muted/35 p-3 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-1.5">
              <div className="flex items-center gap-1.5 text-xs font-bold text-foreground">
                <CalendarRange className="h-4 w-4 text-primary shrink-0" />
                <span>Kỳ hạn soi đồng bộ (1 - 10 năm)</span>
              </div>
              <span className="text-[11px] text-muted-foreground">
                Chỉnh riêng từng tiêu chí 1-10N ở thẻ lọc bên dưới
              </span>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center gap-1.5 rounded-xl border bg-background/80 p-1">
              <button
                type="button"
                onClick={() => handleGlobalHorizonChange('standard')}
                className={cn(
                  'h-8 shrink-0 rounded-lg px-3 text-xs font-semibold transition-all cursor-pointer whitespace-nowrap',
                  filterState.globalHorizonMode === 'standard'
                    ? 'bg-primary text-primary-foreground shadow-xs'
                    : 'text-muted-foreground hover:bg-accent hover:text-foreground'
                )}
              >
                ★ Chuẩn từng tiêu chí (3-7N)
              </button>

              <div className="hidden sm:block h-5 w-px bg-border shrink-0" aria-hidden="true" />

              <div className="grid grid-cols-5 sm:grid-cols-10 gap-1 flex-1">
                {HORIZONS.map((yr) => {
                  const active = filterState.globalHorizonMode === yr;
                  const isIdeal = yr >= 7;
                  return (
                    <button
                      key={yr}
                      type="button"
                      onClick={() => handleGlobalHorizonChange(yr)}
                      className={cn(
                        'h-8 rounded-lg text-xs font-bold tabular-nums transition-all cursor-pointer whitespace-nowrap',
                        active
                          ? 'bg-primary text-primary-foreground shadow-xs'
                          : isIdeal
                            ? 'bg-emerald-500/[0.06] text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/15'
                            : 'text-muted-foreground hover:bg-accent hover:text-foreground'
                      )}
                      title={
                        yr >= 7
                          ? `${yr} năm - Khung chuẩn kiểm chứng con hào qua 1 chu kỳ kinh tế`
                          : yr >= 5
                            ? `${yr} năm - Tối thiểu cho doanh nghiệp mới niêm yết`
                            : `${yr} năm`
                      }
                    >
                      {yr}N
                    </button>
                  );
                })}
              </div>
            </div>

            {dataset && requestedMaxHorizon > maxYearsAvailable && (
              <div className="flex items-start gap-1.5 text-[11px] text-amber-700 dark:text-amber-300 pt-0.5">
                <Info className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                <span>
                  Snapshot hiện có tối đa <strong>{maxYearsAvailable} năm BCTC</strong> (
                  {dataset.items[0]?.y[dataset.items[0].y.length - 1]}-{dataset.items[0]?.y[0]}).
                  Khi chọn {requestedMaxHorizon} năm, hệ thống tự động tính trên tối đa số năm sẵn có
                  và hiển thị rõ số năm thực tế; chạy{' '}
                  <code className="rounded bg-amber-500/15 px-1">./scripts/update_data.sh --force</code>{' '}
                  để nạp trọn 10-11 năm từ 2015.
                </span>
              </div>
            )}
          </div>

          {/* Strategy Presets: Grouped & Ordered Strictly from Hardest -> Broadest with Live Counts */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                <Sparkles className="h-3.5 w-3.5 text-amber-500" />
                <span>Bộ lọc mẫu xếp theo cấp độ (Khắt khe nhất → Mở rộng dần)</span>
              </div>
              <button
                type="button"
                onClick={() => setShowSavePreset((v) => !v)}
                className="inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-semibold text-muted-foreground hover:border-primary/50 hover:text-primary cursor-pointer"
              >
                <Save className="h-3 w-3" />
                <span>Lưu bộ lọc hiện tại</span>
              </button>
            </div>

            {/* Row 1: Thang Con Hào (Khó nhất -> Dễ dần) */}
            <div className="space-y-1">
              <div className="text-[10.5px] font-bold text-muted-foreground">
                Thang chất lượng Con hào (từ Khó nhất → Dễ dần):
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-1.5">
                {SCREENER_PRESETS.filter((p) => p.category === 'moat_ladder').map((preset) => {
                  const active = activePreset === preset.key;
                  const cnt = presetCounts[preset.key];
                  return (
                    <button
                      key={preset.key}
                      type="button"
                      onClick={() => handleApplyPreset(preset.key)}
                      title={preset.description}
                      className={cn(
                        'flex flex-col items-start gap-0.5 rounded-xl border px-3 py-2 text-left transition-all cursor-pointer',
                        active
                          ? 'border-primary bg-primary/10 text-primary ring-1 ring-primary/30 shadow-2xs'
                          : 'border-border bg-background text-foreground hover:border-primary/40 hover:bg-accent/50'
                      )}
                    >
                      <div className="w-full flex items-center justify-between gap-1.5">
                        <span className="text-[10px] font-bold uppercase tracking-wide opacity-80">
                          {preset.tierBadge}
                        </span>
                        {cnt !== undefined && (
                          <span
                            className={cn(
                              'rounded-full px-1.5 py-0 text-[10px] font-bold tabular-nums',
                              active
                                ? 'bg-primary text-primary-foreground'
                                : 'bg-muted text-muted-foreground'
                            )}
                          >
                            {cnt} mã
                          </span>
                        )}
                      </div>
                      <div className="text-xs font-extrabold leading-snug">{preset.label}</div>
                      <div className="text-[10.5px] text-muted-foreground leading-tight">
                        {preset.shortHint}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Row 2: Phong cách riêng + Toàn thị trường + Saved Custom Presets */}
            <div className="space-y-1">
              <div className="text-[10.5px] font-bold text-muted-foreground">
                Phong cách riêng (Nội lực Tiền mặt vs. Cổ tức về túi vs. Săn rẻ tài sản):
              </div>
              <div className="flex flex-wrap gap-1.5">
                {SCREENER_PRESETS.filter((p) => p.category !== 'moat_ladder').map((preset) => {
                  const active = activePreset === preset.key;
                  const cnt = presetCounts[preset.key];
                  return (
                    <button
                      key={preset.key}
                      type="button"
                      onClick={() => handleApplyPreset(preset.key)}
                      title={preset.description}
                      className={cn(
                        'inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-all cursor-pointer whitespace-nowrap',
                        active
                          ? 'border-primary bg-primary/12 text-primary ring-1 ring-primary/30'
                          : 'border-border bg-background text-foreground hover:border-primary/40 hover:bg-accent/50'
                      )}
                    >
                      <span className="text-[10px] font-bold text-muted-foreground">
                        [{preset.tierBadge}]
                      </span>
                      <span>{preset.label}</span>
                      {cnt !== undefined && (
                        <span
                          className={cn(
                            'rounded-full px-1.5 py-0 text-[10px] font-bold tabular-nums',
                            active
                              ? 'bg-primary text-primary-foreground'
                              : 'bg-muted text-muted-foreground'
                          )}
                        >
                          {cnt}
                        </span>
                      )}
                    </button>
                  );
                })}

                {savedPresets.map((sp) => (
                  <div
                    key={sp.id}
                    className="inline-flex items-center rounded-lg border border-violet-500/35 bg-violet-500/10 text-violet-700 dark:text-violet-300 overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setActivePreset(null);
                        setFilterState({ ...createInitialFilterState(), ...sp.state });
                        setLimit(PAGE_STEP);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold hover:bg-violet-500/15 cursor-pointer"
                    >
                      <Bookmark className="h-3 w-3" />
                      <span>{sp.name}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setSavedPresets(deleteCustomScreenerPreset(sp.id))}
                      className="px-1.5 py-1.5 hover:bg-rose-500/20 hover:text-rose-600 cursor-pointer"
                      title="Xóa bộ lọc đã lưu"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {showSavePreset && (
              <div className="flex flex-wrap items-center gap-2 rounded-lg border bg-muted/40 p-2">
                <input
                  type="text"
                  value={presetNameInput}
                  onChange={(e) => setPresetNameInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && presetNameInput.trim()) {
                      setSavedPresets(saveCustomScreenerPreset(presetNameInput, filterState));
                      setPresetNameInput('');
                      setShowSavePreset(false);
                    }
                  }}
                  placeholder="Đặt tên bộ lọc (VD: Hào rộng + Cổ tức > 7%)..."
                  className="h-8 flex-1 min-w-[200px] rounded-md border border-input bg-background px-2.5 text-xs outline-none focus:border-ring"
                />
                <Button
                  type="button"
                  size="sm"
                  onClick={() => {
                    if (!presetNameInput.trim()) return;
                    setSavedPresets(saveCustomScreenerPreset(presetNameInput, filterState));
                    setPresetNameInput('');
                    setShowSavePreset(false);
                  }}
                  className="h-8 text-xs"
                >
                  Lưu vào trình duyệt
                </Button>
              </div>
            )}

            {activePreset && (
              <p className="rounded-lg bg-muted/45 px-2.5 py-1.5 text-[11px] text-muted-foreground leading-relaxed">
                {SCREENER_PRESETS.find((p) => p.key === activePreset)?.description}
              </p>
            )}
          </div>

          {/* Main Search + 4 Styled Select Dropdowns (Balanced 12-col desktop / 2x2 tablet & mobile) */}
          <div className="grid grid-cols-2 lg:grid-cols-12 gap-2 pt-3 border-t">
            {/* Search */}
            <div className="relative col-span-2 lg:col-span-4">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
              <input
                type="search"
                value={filterState.search}
                onChange={(e) => {
                  setFilterState((p) => ({ ...p, search: e.target.value }));
                  setLimit(PAGE_STEP);
                }}
                placeholder="Tìm mã CK, tên công ty, ngành..."
                className="h-9 w-full rounded-lg border border-input bg-background pl-8.5 pr-8 text-xs font-medium shadow-2xs outline-none transition-colors focus:border-ring focus:ring-2 focus:ring-ring/35"
              />
              {filterState.search && (
                <button
                  type="button"
                  onClick={() => setFilterState((p) => ({ ...p, search: '' }))}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-muted-foreground hover:bg-accent hover:text-foreground cursor-pointer"
                  aria-label="Xóa từ khóa"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {/* Exchange */}
            <NativeSelect
              wrapperClassName="col-span-1 lg:col-span-2"
              value={filterState.exchange}
              onChange={(e) => {
                setFilterState((p) => ({
                  ...p,
                  exchange: e.target.value as ScreenerFilterState['exchange'],
                }));
                setLimit(PAGE_STEP);
              }}
              aria-label="Lọc theo sàn"
            >
              {EXCHANGES.map((ex) => (
                <option key={ex} value={ex}>
                  {ex === 'ALL' ? 'Tất cả sàn' : `Sàn ${ex}`}
                </option>
              ))}
            </NativeSelect>

            {/* Industry */}
            <NativeSelect
              wrapperClassName="col-span-1 lg:col-span-2"
              value={filterState.industry}
              onChange={(e) => {
                setFilterState((p) => ({ ...p, industry: e.target.value }));
                setLimit(PAGE_STEP);
              }}
              aria-label="Lọc theo ngành ICB"
              title={filterState.industry === 'ALL' ? 'Tất cả ngành ICB' : filterState.industry}
            >
              <option value="ALL">Tất cả ngành ({industries.length})</option>
              {industries.map(([ind, cnt]) => (
                <option key={ind} value={ind}>
                  {ind} ({cnt})
                </option>
              ))}
            </NativeSelect>

            {/* Min Years Data */}
            <NativeSelect
              wrapperClassName="col-span-1 lg:col-span-2"
              value={filterState.minYearsRequired}
              onChange={(e) => {
                setFilterState((p) => ({ ...p, minYearsRequired: Number(e.target.value) }));
                setLimit(PAGE_STEP);
              }}
              aria-label="Số năm dữ liệu tối thiểu"
            >
              <option value={1}>Dữ liệu: ≥ 1 năm</option>
              <option value={3}>Dữ liệu: ≥ 3 năm</option>
              <option value={5}>Dữ liệu: ≥ 5 năm</option>
              <option value={7}>Dữ liệu: ≥ 7 năm ★</option>
              <option value={8}>Dữ liệu: ≥ 8 năm</option>
              <option value={10}>Dữ liệu: ≥ 10 năm</option>
            </NativeSelect>

            {/* Max Red Flags */}
            <NativeSelect
              wrapperClassName="col-span-1 lg:col-span-2"
              value={
                filterState.maxRedFlagsAllowed === null
                  ? 'any'
                  : String(filterState.maxRedFlagsAllowed)
              }
              onChange={(e) => {
                const v = e.target.value === 'any' ? null : Number(e.target.value);
                setActivePreset(null);
                setFilterState((p) => ({ ...p, maxRedFlagsAllowed: v }));
                setLimit(PAGE_STEP);
              }}
              aria-label="Giới hạn số cờ đỏ"
            >
              <option value="any">Cờ đỏ: Tất cả</option>
              <option value="0">0 cờ đỏ (Sạch)</option>
              <option value="1">≤ 1 cờ đỏ</option>
              <option value="2">≤ 2 cờ đỏ</option>
              <option value="3">≤ 3 cờ đỏ</option>
            </NativeSelect>
          </div>

          {/* Secondary Toolbar: Watchlist, Exception Chips, Size & Panel Toggles */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setFilterState((p) => ({ ...p, onlyWatchlist: !p.onlyWatchlist }))
                }
                className={cn(
                  'inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap',
                  filterState.onlyWatchlist
                    ? 'border-amber-500/50 bg-amber-500/12 text-amber-700 dark:text-amber-300'
                    : 'border-input bg-background text-muted-foreground hover:text-foreground'
                )}
              >
                <Star
                  className={cn(
                    'h-3.5 w-3.5',
                    filterState.onlyWatchlist && 'fill-amber-400 text-amber-500'
                  )}
                />
                <span>Watchlist ({watchlist.length})</span>
              </button>

              {renderToggleChip({
                checked: filterState.excludeFinancials,
                label: 'Loại NH / CK / BH',
                onChange: (next) =>
                  setFilterState((p) => ({ ...p, excludeFinancials: next })),
              })}

              {renderToggleChip({
                checked: filterState.excludeRealEstate,
                label: 'Ẩn BĐS & XD dự án',
                onChange: (next) =>
                  setFilterState((p) => ({ ...p, excludeRealEstate: next })),
              })}

              {renderToggleChip({
                checked: filterState.applyRetailGrossMarginException,
                label: 'Ngoại lệ Bán lẻ / PP',
                title:
                  'Không đánh cờ đỏ hoặc loại Bán lẻ/Phân phối chỉ vì Biên gộp < 20%; ưu tiên Vòng quay HTK, CCC, ROIC & CFO',
                onChange: (next) =>
                  setFilterState((p) => ({ ...p, applyRetailGrossMarginException: next })),
              })}

              {renderToggleChip({
                checked: filterState.onlyProfitable5Y,
                label: 'Không lỗ 5N',
                title: 'Chỉ giữ DN có LNST dương tất cả các năm trong 5 năm gần nhất',
                onChange: (next) => {
                  setActivePreset(null);
                  setFilterState((p) => ({ ...p, onlyProfitable5Y: next }));
                },
              })}

              {renderToggleChip({
                checked: filterState.onlyEvNegative,
                label: 'EV ≤ 0 (Tiền > VH)',
                title: 'Tình huống đặc biệt Klarman: Tiền & tiền gửi > Vốn hóa + Tổng nợ vay + NCI',
                onChange: (next) => {
                  setActivePreset(null);
                  setFilterState((p) => ({ ...p, onlyEvNegative: next }));
                },
              })}
            </div>

            <div className="flex items-center gap-1.5 ml-auto flex-wrap">
              {activeRuleCount > 0 && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => handleApplyPreset('all')}
                  className="h-8 px-2.5 text-xs text-muted-foreground"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Đặt lại</span>
                </Button>
              )}
              <Button
                type="button"
                variant={showValuationStrip ? 'secondary' : 'outline'}
                size="sm"
                onClick={() => setShowValuationStrip((v) => !v)}
                className="h-8 gap-1.5 px-2.5 text-xs font-semibold whitespace-nowrap"
              >
                <Calculator className="h-3.5 w-3.5" />
                <span>Định giá &amp; Thanh khoản</span>
                {showValuationStrip ? (
                  <ChevronUp className="h-3.5 w-3.5" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5" />
                )}
              </Button>
              <Button
                type="button"
                variant={showCriteriaPanel ? 'secondary' : 'outline'}
                size="sm"
                onClick={() => setShowCriteriaPanel((v) => !v)}
                className="h-8 gap-1.5 px-3 text-xs font-semibold whitespace-nowrap"
              >
                <Filter className="h-3.5 w-3.5" />
                <span>Bộ lọc 13 tiêu chí</span>
                {activeRuleCount > 0 && (
                  <span className="rounded-full bg-primary px-1.5 py-0 text-[10px] text-primary-foreground tabular-nums">
                    {activeRuleCount}
                  </span>
                )}
                {showCriteriaPanel ? (
                  <ChevronUp className="h-3.5 w-3.5" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5" />
                )}
              </Button>
            </div>
          </div>

          {/* Bridge Filter Strip: Con hào x Định giá, Thanh khoản ADTV, Pha loãng, Cổ tức bền vững & Ngoại lệ */}
          {showValuationStrip && (
            <div className="rounded-xl border border-primary/25 bg-primary/[0.025] p-3 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-1 text-[11px]">
                <span className="font-bold text-primary">
                  Cầu nối Con hào × Định giá, Thanh khoản (ADTV), Tăng trưởng, Pha loãng &amp; Cổ tức
                </span>
                <span className="text-muted-foreground">
                  Lọc đồng thời chất lượng 13 chỉ tiêu và vùng giá rẻ - bỏ qua cổ phiếu kém thanh khoản
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2 text-xs">
                {(
                  [
                    { lbl: 'VH ≥', key: 'minMarketCapB', suf: 'tỷ', step: 100 },
                    { lbl: 'DT ≥', key: 'minRevenueB', suf: 'tỷ', step: 100 },
                    { lbl: 'ADTV ≥', key: 'minAdtv20B', suf: 'tỷ/P', step: 0.5 },
                    { lbl: 'P/E ≤', key: 'maxPE', suf: '×', step: 1 },
                    { lbl: 'P/B ≤', key: 'maxPB', suf: '×', step: 0.2 },
                    { lbl: 'EV/EBIT ≤', key: 'maxEvEbit', suf: '×', step: 1 },
                    { lbl: 'FCF Y ≥', key: 'minFcfYieldPct', suf: '%', step: 1 },
                    { lbl: 'Cổ tức ≥', key: 'minDivYieldPct', suf: '%', step: 0.5 },
                    { lbl: 'Giá/NNWC ≤', key: 'maxPriceToNnwc', suf: '×', step: 0.1 },
                    { lbl: 'CAGR LN ≥', key: 'minNpmCagrPct', suf: '%', step: 2 },
                    { lbl: 'Pha loãng ≤', key: 'maxShareDilutionPct', suf: '%/N', step: 2 },
                    { lbl: 'CT liên tiếp ≥', key: 'minDivConsecutiveYears', suf: 'N', step: 1 },
                    { lbl: 'CT/FCF ≤', key: 'maxDivPayoutToFcfPct', suf: '%', step: 10 },
                    { lbl: 'Mã 312/DT ≥', key: 'minBuyerPrepaymentToRev', suf: '%', step: 10 },
                    { lbl: 'CCC ≤', key: 'maxCccDays', suf: 'ngày', step: 10 },
                    { lbl: 'CAGR DT ≥', key: 'minRevCagrPct', suf: '%', step: 2 },
                  ] as Array<{
                    lbl: string;
                    key: keyof ScreenerFilterState;
                    suf: string;
                    step: number;
                  }>
                ).map((item) => {
                  const val = filterState[item.key] as number | null;
                  return (
                    <label
                      key={item.key}
                      className={cn(
                        'inline-flex h-8 items-center rounded-lg border bg-background px-2 focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/30',
                        val !== null ? 'border-primary/50 bg-primary/[0.04]' : 'border-input'
                      )}
                    >
                      <span className="text-[11px] text-muted-foreground whitespace-nowrap mr-1">
                        {item.lbl}
                      </span>
                      <input
                        type="number"
                        step={item.step}
                        value={val ?? ''}
                        placeholder="-"
                        onChange={(e) => {
                          setActivePreset(null);
                          setFilterState((p) => ({
                            ...p,
                            [item.key]: e.target.value === '' ? null : Number(e.target.value),
                          }));
                          setLimit(PAGE_STEP);
                        }}
                        className="no-spinner h-full w-full min-w-0 bg-transparent font-semibold tabular-nums text-foreground outline-none text-right"
                      />
                      <span className="text-[10px] text-muted-foreground ml-1 whitespace-nowrap">
                        {item.suf}
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>
          )}
            </>
          )}
        </section>

        {/* Dedicated Bank Screener View */}
        {!loading && !error && dataset && screenerMode === 'bank' && (
          <BankScreenerPanel
            banks={bankItems}
            watchlistSet={watchlistSet}
            onToggleWatchlist={handleToggleWatchlist}
            onOpenValuation={(ticker) => jumpToTickerView('valuation', ticker)}
            onOpenCharts={(ticker) => jumpToTickerView('charts', ticker)}
            onOpenBCTC={(ticker) => jumpToTickerView('bctc', ticker)}
          />
        )}

        {/* Collapsible 13-Criteria Filter Deck */}
        {screenerMode === 'corp' && showCriteriaPanel && (
          <ScreenerFilterPanel
            state={filterState}
            maxYearsAvailable={maxYearsAvailable}
            onUpdateRule={handleUpdateRule}
            onEnableGroupPass={handleEnableGroupPass}
            onClearGroup={handleClearGroup}
            onResetAllCriteria={handleResetAllCriteria}
          />
        )}

        {/* Loading / Error */}
        {loading && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-18 rounded-xl border bg-card animate-pulse" />
              ))}
            </div>
            <div className="h-[440px] rounded-xl border bg-card animate-pulse" />
          </div>
        )}

        {error && !loading && (
          <Card className="p-6 text-center space-y-2 border-loss/35">
            <AlertCircle className="h-6 w-6 text-loss mx-auto" />
            <p className="text-sm font-bold text-loss">{error}</p>
            <p className="text-xs text-muted-foreground">
              Hãy chạy <code>python scraper/build_screener.py</code> để tạo file{' '}
              <code>data/value_screener.json</code> và copy vào <code>web/public/data/</code>.
            </p>
          </Card>
        )}

        {/* Results Area */}
        {!loading && !error && dataset && screenerMode === 'corp' && (
          <>
            {/* Compact Result KPI Strip */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
              <div className="rounded-xl border bg-card px-3.5 py-2.5 flex items-center justify-between">
                <div>
                  <div className="text-[11px] text-muted-foreground font-medium">
                    Cổ phiếu đạt bộ lọc
                  </div>
                  <div className="text-lg sm:text-xl font-extrabold tabular-nums">
                    {filteredStocks.length.toLocaleString('vi-VN')}
                    <span className="text-xs font-normal text-muted-foreground ml-1">
                      / {baseUniverseCount.toLocaleString('vi-VN')}
                    </span>
                  </div>
                </div>
                <ShieldCheck className="h-6 w-6 text-primary/70 shrink-0" />
              </div>

              <div className="rounded-xl border bg-card px-3.5 py-2.5">
                <div className="text-[11px] text-muted-foreground font-medium">
                  Điểm Con Hào TB nhóm lọc
                </div>
                <div className="text-lg sm:text-xl font-extrabold tabular-nums text-primary">
                  {stats.avgScore}
                  <span className="text-xs font-normal text-muted-foreground">/100</span>
                </div>
              </div>

              <div className="rounded-xl border bg-card px-3.5 py-2.5">
                <div className="text-[11px] text-muted-foreground font-medium">
                  Mã sạch (0 Cờ đỏ)
                </div>
                <div className="text-lg sm:text-xl font-extrabold tabular-nums text-emerald-600 dark:text-emerald-400">
                  {stats.cleanCount.toLocaleString('vi-VN')}
                </div>
              </div>

              <div className="rounded-xl border bg-card px-3.5 py-2.5">
                <div className="text-[11px] text-muted-foreground font-medium">
                  Mã Net Cash (Tiền &gt; Nợ)
                </div>
                <div className="text-lg sm:text-xl font-extrabold tabular-nums text-sky-600 dark:text-sky-400">
                  {stats.netCashCount.toLocaleString('vi-VN')}
                </div>
              </div>
            </div>

            {/* Column Group View Tabs + Legend (wraps cleanly, zero clipping) */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex max-w-full flex-wrap items-center gap-1 rounded-xl border bg-card p-1">
                {COLUMN_VIEWS.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setColumnView(v.id)}
                    className={cn(
                      'rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-all cursor-pointer whitespace-nowrap',
                      columnView === v.id
                        ? 'bg-primary text-primary-foreground shadow-xs'
                        : 'text-muted-foreground hover:bg-accent hover:text-foreground'
                    )}
                  >
                    {v.label}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-xs bg-emerald-500/70" /> Xuất sắc
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-xs bg-slate-400/50" /> Đạt chuẩn
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-xs bg-amber-500/70" /> Theo dõi
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-xs bg-rose-500/75" /> Cờ đỏ
                </span>
              </div>
            </div>

            {/* Results Table */}
            {sortedStocks.length === 0 ? (
              <Card className="p-10 text-center space-y-3">
                <p className="text-sm font-semibold">
                  Không có cổ phiếu nào vượt qua toàn bộ điều kiện lọc hiện tại.
                </p>
                <p className="text-xs text-muted-foreground">
                  Hãy thử nới lỏng một vài ngưỡng lọc, giảm số năm dữ liệu tối thiểu hoặc chọn mẫu
                  &ldquo;Đạt chuẩn Con Hào&rdquo;.
                </p>
                <div className="flex flex-wrap justify-center gap-2 pt-1">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => handleApplyPreset('standard_moat')}
                  >
                    Thử mẫu Đạt chuẩn Con Hào
                  </Button>
                  <Button
                    type="button"
                    variant="default"
                    size="sm"
                    onClick={() => handleApplyPreset('all')}
                  >
                    Xóa toàn bộ điều kiện lọc
                  </Button>
                </div>
              </Card>
            ) : (
              <div className="rounded-xl border bg-card overflow-hidden shadow-xs">
                <div
                  className="overflow-x-auto bctc-scroll overscroll-x-contain"
                  style={{ WebkitOverflowScrolling: 'touch' }}
                >
                  <table className="w-full border-separate border-spacing-0 text-left">
                    <thead>
                      <tr>
                        {/* Sticky Left: Ticker */}
                        <th className="sticky left-0 top-0 z-30 border-b border-r border-border/60 bg-muted px-2.5 py-2 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground min-w-[148px] max-w-[180px]">
                          <button
                            type="button"
                            onClick={() => handleSort('ticker')}
                            className="inline-flex items-center gap-1 hover:text-foreground cursor-pointer"
                          >
                            <span>Mã CK / Ngành</span>
                            {renderSortIcon('ticker')}
                          </button>
                        </th>

                        {/* Moat Score */}
                        <th className="sticky top-0 z-20 border-b bg-muted/95 px-2 py-2 text-right text-[11px] font-semibold uppercase tracking-wide text-muted-foreground min-w-[84px]">
                          <button
                            type="button"
                            onClick={() => handleSort('moatScore')}
                            className="inline-flex items-center justify-end gap-1 ml-auto hover:text-foreground cursor-pointer"
                          >
                            <span>Con Hào</span>
                            {renderSortIcon('moatScore')}
                          </button>
                        </th>

                        {/* Scale: Market Cap */}
                        {(columnView === 'overview' ||
                          columnView === 'valuation' ||
                          columnView === 'composite' ||
                          columnView === 'all') && (
                          <th className="sticky top-0 z-20 border-b bg-muted/95 px-2 py-2 text-right text-[11px] font-semibold uppercase tracking-wide text-muted-foreground min-w-[84px]">
                            <button
                              type="button"
                              onClick={() => handleSort('marketCap')}
                              className="inline-flex items-center justify-end gap-1 ml-auto hover:text-foreground cursor-pointer"
                            >
                              <span>Vốn hóa</span>
                              {renderSortIcon('marketCap')}
                            </button>
                          </th>
                        )}

                        {/* Valuation + Liquidity Columns */}
                        {columnView === 'valuation' && (
                          <>
                            {(
                              [
                                { key: 'adtv20B', label: 'ADTV 20P', sub: 'Tỷ/phiên' },
                                { key: 'peTtm', label: 'P/E TTM', sub: 'Lần' },
                                { key: 'pbLatest', label: 'P/B', sub: 'Lần' },
                                { key: 'evEbitTtm', label: 'EV/EBIT', sub: 'Lần' },
                                { key: 'fcfYieldPct', label: 'FCF Yield', sub: '% VH' },
                                { key: 'divYieldPct', label: 'Cổ tức', sub: 'TB 3N' },
                                { key: 'priceToNnwc', label: 'Giá/NNWC', sub: 'Klarman' },
                                { key: 'npmCagrPct', label: 'CAGR LN', sub: '5 năm' },
                                { key: 'shareDilutionCagrPct', label: 'Pha loãng', sub: 'VG %/N' },
                              ] as Array<{ key: SortKey; label: string; sub: string }>
                            ).map((vc) => (
                              <th
                                key={vc.key}
                                className="sticky top-0 z-20 border-b bg-muted/95 px-2 py-2 text-right text-[11px] font-semibold text-muted-foreground min-w-[84px]"
                              >
                                <button
                                  type="button"
                                  onClick={() => handleSort(vc.key)}
                                  className="inline-flex items-center justify-end gap-1 ml-auto hover:text-foreground cursor-pointer whitespace-nowrap"
                                >
                                  <span>{vc.label}</span>
                                  {renderSortIcon(vc.key)}
                                </button>
                                <div className="text-[10px] font-normal opacity-75">{vc.sub}</div>
                              </th>
                            ))}
                          </>
                        )}

                        {columnView === 'overview' && (
                          <th className="sticky top-0 z-20 border-b bg-muted/95 px-2 py-2 text-right text-[11px] font-semibold text-muted-foreground min-w-[88px]">
                            <button
                              type="button"
                              onClick={() => handleSort('peTtm')}
                              className="inline-flex items-center justify-end gap-1 ml-auto hover:text-foreground cursor-pointer whitespace-nowrap"
                            >
                              <span>P/E • FCF Y</span>
                              {renderSortIcon('peTtm')}
                            </button>
                            <div className="text-[10px] font-normal opacity-75">Định giá nhanh</div>
                          </th>
                        )}

                        {/* Criteria Columns */}
                        {visibleCriteriaCols.map((cid) => {
                          const meta = CRITERIA_BY_ID[cid];
                          const rule = filterState.rules[cid];
                          return (
                            <th
                              key={cid}
                              className={cn(
                                'sticky top-0 z-20 border-b bg-muted/95 px-2 py-2 text-right text-[11px] font-semibold tracking-wide text-muted-foreground min-w-[88px]',
                                rule.enabled && 'bg-primary/[0.08] text-primary'
                              )}
                              title={`${meta.name} (${meta.tt200Formula})`}
                            >
                              <button
                                type="button"
                                onClick={() => handleSort(cid)}
                                className="inline-flex items-center justify-end gap-1 ml-auto hover:text-foreground cursor-pointer"
                              >
                                <span className="whitespace-nowrap">{meta.shortName}</span>
                                {renderSortIcon(cid)}
                              </button>
                              <div className="text-[10px] font-normal opacity-75 tabular-nums whitespace-nowrap">
                                {rule.horizon}N{rule.enabled ? ' • Lọc' : ''}
                              </div>
                            </th>
                          );
                        })}

                        {/* Extra Companion Columns per Group View */}
                        {columnView === 'balance_sheet' && (
                          <th className="sticky top-0 z-20 border-b bg-muted/95 px-2.5 py-2 text-right text-[11px] font-semibold text-muted-foreground min-w-[116px]">
                            <button
                              type="button"
                              onClick={() => handleSort('buyerPrepayment')}
                              className="inline-flex items-center justify-end gap-1 ml-auto hover:text-foreground cursor-pointer"
                            >
                              <span>Mã 312 (BĐS)</span>
                              {renderSortIcon('buyerPrepayment')}
                            </button>
                            <div className="text-[10px] font-normal opacity-75">Người mua trả trước</div>
                          </th>
                        )}

                        {columnView === 'income_statement' && (
                          <>
                            <th className="sticky top-0 z-20 border-b bg-muted/95 px-2.5 py-2 text-right text-[11px] font-semibold text-muted-foreground min-w-[96px]">
                              <button
                                type="button"
                                onClick={() => handleSort('inventoryTurnover')}
                                className="inline-flex items-center justify-end gap-1 ml-auto hover:text-foreground cursor-pointer"
                              >
                                <span>VQ HTK</span>
                                {renderSortIcon('inventoryTurnover')}
                              </button>
                              <div className="text-[10px] font-normal opacity-75">Bán lẻ / PP</div>
                            </th>
                            <th className="sticky top-0 z-20 border-b bg-muted/95 px-2.5 py-2 text-right text-[11px] font-semibold text-muted-foreground min-w-[86px]">
                              <button
                                type="button"
                                onClick={() => handleSort('cccDays')}
                                className="inline-flex items-center justify-end gap-1 ml-auto hover:text-foreground cursor-pointer"
                              >
                                <span>CCC</span>
                                {renderSortIcon('cccDays')}
                              </button>
                              <div className="text-[10px] font-normal opacity-75">Ngày tiền mặt</div>
                            </th>
                          </>
                        )}

                        {columnView === 'cash_flow' && (
                          <th className="sticky top-0 z-20 border-b bg-muted/95 px-2.5 py-2 text-right text-[11px] font-semibold text-muted-foreground min-w-[110px]">
                            <button
                              type="button"
                              onClick={() => handleSort('ownerEarnings')}
                              className="inline-flex items-center justify-end gap-1 ml-auto hover:text-foreground cursor-pointer"
                            >
                              <span>Owner E.</span>
                              {renderSortIcon('ownerEarnings')}
                            </button>
                            <div className="text-[10px] font-normal opacity-75">% LNST (Buffett)</div>
                          </th>
                        )}

                        {(columnView === 'composite' || columnView === 'all') && (
                          <>
                            <th className="sticky top-0 z-20 border-b bg-muted/95 px-2 py-2 text-right text-[11px] font-semibold text-muted-foreground min-w-[82px]">
                              <button
                                type="button"
                                onClick={() => handleSort('ronta')}
                                className="inline-flex items-center justify-end gap-1 ml-auto hover:text-foreground cursor-pointer"
                              >
                                <span>RONTA</span>
                                {renderSortIcon('ronta')}
                              </button>
                              <div className="text-[10px] font-normal opacity-75">
                                {filterState.rules.roe_safe.horizon}N
                              </div>
                            </th>
                            <th className="sticky top-0 z-20 border-b bg-muted/95 px-2 py-2 text-right text-[11px] font-semibold text-muted-foreground min-w-[84px]">
                              <button
                                type="button"
                                onClick={() => handleSort('debtToEquity')}
                                className="inline-flex items-center justify-end gap-1 ml-auto hover:text-foreground cursor-pointer"
                              >
                                <span>Nợ/VCSH</span>
                                {renderSortIcon('debtToEquity')}
                              </button>
                              <div className="text-[10px] font-normal opacity-75">Gần nhất</div>
                            </th>
                          </>
                        )}
                      </tr>
                    </thead>

                    <tbody>
                      {sortedStocks.slice(0, limit).map((stock, rowIdx) => {
                        const { raw, extra, exceptionType } = stock;
                        const excMeta = EXCEPTION_LABELS[exceptionType];
                        const stripeBg = rowIdx % 2 === 0 ? 'bg-card' : 'bg-muted/[0.16]';
                        const stickyBg =
                          rowIdx % 2 === 0 ? 'bg-card' : 'bg-[#fafbfc] dark:bg-[#171e2a]';

                        return (
                          <tr
                            key={raw.t}
                            onClick={() => setSelectedTicker(raw.t)}
                            className={cn(
                              'group cursor-pointer transition-colors hover:bg-accent/55',
                              stripeBg
                            )}
                          >
                            {/* Sticky Ticker Cell + Watchlist Star */}
                            <td
                              className={cn(
                                'sticky left-0 z-10 border-b border-r border-border/55 px-2.5 py-2 align-middle transition-colors group-hover:bg-accent',
                                stickyBg
                              )}
                            >
                              <div className="flex items-center gap-1 flex-wrap">
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleToggleWatchlist(raw.t);
                                  }}
                                  className="p-0.5 text-muted-foreground hover:text-amber-500 cursor-pointer"
                                  title={
                                    watchlistSet.has(raw.t)
                                      ? 'Bỏ khỏi Watchlist'
                                      : 'Thêm vào Watchlist'
                                  }
                                >
                                  <Star
                                    className={cn(
                                      'h-3.5 w-3.5',
                                      watchlistSet.has(raw.t) && 'fill-amber-400 text-amber-500'
                                    )}
                                  />
                                </button>
                                <span className="font-extrabold text-xs sm:text-sm tracking-tight group-hover:text-primary transition-colors">
                                  {raw.t}
                                </span>
                                <span
                                  className={cn(
                                    'rounded border px-1 py-0 text-[9px] font-semibold leading-tight',
                                    EXCHANGE_BADGE_CLASS[raw.ex] || EXCHANGE_BADGE_CLASS.UPCOM
                                  )}
                                >
                                  {raw.ex}
                                </span>
                                <span className="rounded bg-muted px-1 py-0 text-[9px] font-semibold text-muted-foreground tabular-nums">
                                  {stock.availableYears}N
                                </span>
                                {exceptionType !== 'none' && (
                                  <span
                                    className={cn(
                                      'rounded border px-1 py-0 text-[9px] font-semibold leading-tight',
                                      excMeta.badgeClass
                                    )}
                                  >
                                    {excMeta.short}
                                  </span>
                                )}
                              </div>
                              <div
                                className="truncate text-[11px] text-muted-foreground max-w-[140px] sm:max-w-[162px] mt-0.5 pl-4"
                                title={`${raw.fn} - ${raw.ind}`}
                              >
                                {raw.n}
                              </div>
                              {/* 1-click seamless jump: Định giá / BCTC / Biểu đồ */}
                              <div className="flex items-center gap-1 mt-1 pl-4">
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    jumpToTickerView('valuation', raw.t);
                                  }}
                                  className="inline-flex items-center gap-0.5 rounded border border-emerald-500/35 bg-emerald-500/10 px-1.5 py-0 text-[9.5px] font-bold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20 cursor-pointer"
                                  title={`Định giá nhanh ${raw.t}`}
                                >
                                  <Calculator className="h-2.5 w-2.5" />
                                  <span>Định giá</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    jumpToTickerView('bctc', raw.t);
                                  }}
                                  className="inline-flex items-center gap-0.5 rounded border border-border bg-background px-1.5 py-0 text-[9.5px] font-semibold text-muted-foreground hover:border-primary/45 hover:text-primary cursor-pointer"
                                  title={`Mở BCTC chi tiết ${raw.t}`}
                                >
                                  <FileText className="h-2.5 w-2.5" />
                                  <span>BCTC</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    jumpToTickerView('charts', raw.t);
                                  }}
                                  className="inline-flex items-center gap-0.5 rounded border border-sky-500/35 bg-sky-500/10 px-1.5 py-0 text-[9.5px] font-bold text-sky-700 dark:text-sky-300 hover:bg-sky-500/20 cursor-pointer"
                                  title={`Biểu đồ 13 tiêu chí & định giá lịch sử ${raw.t}`}
                                >
                                  <LineChart className="h-2.5 w-2.5" />
                                  <span>Biểu đồ</span>
                                </button>
                              </div>
                            </td>

                            {/* Moat Score Cell */}
                            <td className="border-b border-border/55 px-2 py-2 text-right align-middle whitespace-nowrap tabular-nums">
                              <div className="inline-flex flex-col items-end">
                                <span
                                  className={cn(
                                    'text-xs sm:text-sm font-extrabold',
                                    stock.moatScore >= 75
                                      ? 'text-emerald-600 dark:text-emerald-400'
                                      : stock.moatScore >= 55
                                        ? 'text-sky-600 dark:text-sky-400'
                                        : 'text-rose-600 dark:text-rose-400'
                                  )}
                                >
                                  {stock.moatScore}
                                  <span className="text-[10px] font-normal text-muted-foreground">
                                    /100
                                  </span>
                                </span>
                                <span className="text-[10px] text-muted-foreground">
                                  <span className="text-emerald-600 dark:text-emerald-400">
                                    ★{stock.excellentCount}
                                  </span>{' '}
                                  <span className="text-sky-600 dark:text-sky-400">
                                    ✓{stock.passCount}
                                  </span>{' '}
                                  <span
                                    className={
                                      stock.redFlagCount > 0
                                        ? 'text-rose-600 dark:text-rose-400 font-bold'
                                        : ''
                                    }
                                  >
                                    ⚑{stock.redFlagCount}
                                  </span>
                                </span>
                              </div>
                            </td>

                            {/* Market Cap Cell */}
                            {(columnView === 'overview' ||
                              columnView === 'valuation' ||
                              columnView === 'composite' ||
                              columnView === 'all') && (
                              <td className="border-b border-border/55 px-2 py-2 text-right align-middle whitespace-nowrap tabular-nums">
                                <div className="text-xs font-medium text-foreground">
                                  {fmtBillionShort(extra.latestMarketCapB)}
                                </div>
                                <div className="text-[10px] text-muted-foreground">
                                  {extra.adtv20B !== null
                                    ? `TK ${fmtNum(extra.adtv20B, 1)} tỷ`
                                    : `DT ${fmtBillionShort(extra.latestRevenueB)}`}
                                </div>
                              </td>
                            )}

                            {/* Quick Valuation Column inside Overview */}
                            {columnView === 'overview' && (
                              <td className="border-b border-border/55 px-2 py-2 text-right align-middle whitespace-nowrap tabular-nums">
                                <div className="text-xs font-semibold text-foreground">
                                  {extra.peTtm !== null ? `${fmtNum(extra.peTtm, 1)}×` : '-'}
                                </div>
                                <div
                                  className={cn(
                                    'text-[10px]',
                                    extra.fcfYieldPct !== null && extra.fcfYieldPct >= 7
                                      ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
                                      : 'text-muted-foreground'
                                  )}
                                >
                                  {extra.fcfYieldPct !== null
                                    ? `FCF ${fmtNum(extra.fcfYieldPct, 1)}%`
                                    : extra.divYieldPct !== null
                                      ? `CT ${fmtNum(extra.divYieldPct, 1)}%`
                                      : '-'}
                                </div>
                              </td>
                            )}

                            {/* Full Valuation & Liquidity Columns */}
                            {columnView === 'valuation' && (
                              <>
                                <td className="border-b border-border/55 px-2 py-2 text-right text-xs tabular-nums whitespace-nowrap">
                                  {extra.adtv20B !== null ? `${fmtNum(extra.adtv20B, 1)} tỷ` : '-'}
                                </td>
                                <td className="border-b border-border/55 px-2 py-2 text-right text-xs font-semibold tabular-nums whitespace-nowrap">
                                  {extra.peTtm !== null ? `${fmtNum(extra.peTtm, 1)}×` : '-'}
                                </td>
                                <td className="border-b border-border/55 px-2 py-2 text-right text-xs tabular-nums whitespace-nowrap">
                                  {extra.pbLatest !== null ? `${fmtNum(extra.pbLatest, 2)}×` : '-'}
                                </td>
                                <td className="border-b border-border/55 px-2 py-2 text-right text-xs tabular-nums whitespace-nowrap">
                                  {extra.isEvNegative ? (
                                    <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                                      EV ≤ 0
                                    </span>
                                  ) : extra.evEbitTtm !== null ? (
                                    `${fmtNum(extra.evEbitTtm, 1)}×`
                                  ) : (
                                    '-'
                                  )}
                                </td>
                                <td
                                  className={cn(
                                    'border-b border-border/55 px-2 py-2 text-right text-xs tabular-nums whitespace-nowrap',
                                    extra.fcfYieldPct !== null && extra.fcfYieldPct >= 7
                                      ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
                                      : extra.fcfYieldPct !== null && extra.fcfYieldPct < 0
                                        ? 'text-rose-600 dark:text-rose-400'
                                        : ''
                                  )}
                                >
                                  {extra.fcfYieldPct !== null ? `${fmtNum(extra.fcfYieldPct, 1)}%` : '-'}
                                </td>
                                <td
                                  className={cn(
                                    'border-b border-border/55 px-2 py-2 text-right text-xs tabular-nums whitespace-nowrap',
                                    extra.divYieldPct !== null && extra.divYieldPct >= 6
                                      ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
                                      : ''
                                  )}
                                >
                                  <div>{extra.divYieldPct !== null ? `${fmtNum(extra.divYieldPct, 1)}%` : '-'}</div>
                                  {extra.divConsecutiveYears > 0 && (
                                    <div className="text-[10px] text-muted-foreground">
                                      {extra.divConsecutiveYears}N liên tiếp
                                    </div>
                                  )}
                                </td>
                                <td
                                  className={cn(
                                    'border-b border-border/55 px-2 py-2 text-right text-xs tabular-nums whitespace-nowrap',
                                    extra.priceToNnwc !== null && extra.priceToNnwc <= 1.0
                                      ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 font-bold'
                                      : 'text-muted-foreground'
                                  )}
                                >
                                  {extra.priceToNnwc !== null ? `${fmtNum(extra.priceToNnwc, 2)}×` : '-'}
                                </td>
                                <td
                                  className={cn(
                                    'border-b border-border/55 px-2 py-2 text-right text-xs tabular-nums whitespace-nowrap',
                                    extra.npmCagrPct !== null && extra.npmCagrPct >= 12
                                      ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
                                      : extra.npmCagrPct !== null && extra.npmCagrPct < 0
                                        ? 'text-rose-600 dark:text-rose-400'
                                        : ''
                                  )}
                                >
                                  {extra.npmCagrPct !== null
                                    ? `${extra.npmCagrPct >= 0 ? '+' : ''}${fmtNum(extra.npmCagrPct, 1)}%`
                                    : '-'}
                                </td>
                                <td
                                  className={cn(
                                    'border-b border-border/55 px-2 py-2 text-right text-xs tabular-nums whitespace-nowrap',
                                    extra.shareDilutionCagrPct !== null && extra.shareDilutionCagrPct > 15
                                      ? 'text-rose-600 dark:text-rose-400 font-semibold'
                                      : 'text-muted-foreground'
                                  )}
                                >
                                  {extra.shareDilutionCagrPct !== null
                                    ? `${extra.shareDilutionCagrPct >= 0 ? '+' : ''}${fmtNum(extra.shareDilutionCagrPct, 1)}%`
                                    : '-'}
                                </td>
                              </>
                            )}

                            {/* Metric Cells */}
                            {visibleCriteriaCols.map((cid) => {
                              const ev = stock.metrics[cid];
                              return (
                                <td
                                  key={cid}
                                  className={cn(
                                    'border-b border-border/55 px-2 py-2 text-right align-middle whitespace-nowrap tabular-nums',
                                    RATING_CELL_CLASS[ev.rating]
                                  )}
                                  title={
                                    ev.redFlagReason ||
                                    `${CRITERIA_BY_ID[cid].name}: ${ev.displayValue} (${ev.yearsUsed}N: ${ev.yearRangeLabel})`
                                  }
                                >
                                  <div className="text-xs sm:text-[13px] leading-tight">
                                    {ev.displayValue}
                                  </div>
                                  {ev.subLabel && (
                                    <div className="text-[10px] font-normal opacity-80 leading-tight mt-0.5">
                                      {ev.subLabel}
                                    </div>
                                  )}
                                </td>
                              );
                            })}

                            {/* Companion Cells */}
                            {columnView === 'balance_sheet' && (
                              <td className="border-b border-border/55 px-2.5 py-2 text-right align-middle whitespace-nowrap tabular-nums">
                                <div className="text-xs font-medium">
                                  {fmtBillionShort(extra.buyerPrepaymentB)}
                                </div>
                                {extra.buyerPrepaymentToRev !== null && (
                                  <div className="text-[10px] text-muted-foreground">
                                    {fmtNum(extra.buyerPrepaymentToRev, 0)}% DT
                                  </div>
                                )}
                              </td>
                            )}

                            {columnView === 'income_statement' && (
                              <>
                                <td className="border-b border-border/55 px-2.5 py-2 text-right align-middle whitespace-nowrap tabular-nums text-xs font-medium">
                                  {extra.inventoryTurnover !== null
                                    ? `${fmtNum(extra.inventoryTurnover, 1)}×`
                                    : '-'}
                                </td>
                                <td
                                  className={cn(
                                    'border-b border-border/55 px-2.5 py-2 text-right align-middle whitespace-nowrap tabular-nums text-xs font-medium',
                                    extra.cccDays !== null && extra.cccDays <= 20
                                      ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
                                      : ''
                                  )}
                                >
                                  {extra.cccDays !== null ? `${extra.cccDays}d` : '-'}
                                </td>
                              </>
                            )}

                            {columnView === 'cash_flow' && (
                              <td className="border-b border-border/55 px-2.5 py-2 text-right align-middle whitespace-nowrap tabular-nums">
                                <div className="text-xs font-medium">
                                  {extra.ownerEarningsToNi !== null
                                    ? `${fmtNum(extra.ownerEarningsToNi, 0)}%`
                                    : '-'}
                                </div>
                                <div className="text-[10px] text-muted-foreground">
                                  {fmtBillionShort(extra.ownerEarningsSumB)}
                                </div>
                              </td>
                            )}

                            {(columnView === 'composite' || columnView === 'all') && (
                              <>
                                <td
                                  className={cn(
                                    'border-b border-border/55 px-2 py-2 text-right align-middle whitespace-nowrap tabular-nums text-xs',
                                    extra.rontaAvg !== null && extra.rontaAvg >= 25
                                      ? 'text-emerald-700 dark:text-emerald-300 font-semibold'
                                      : 'text-foreground'
                                  )}
                                >
                                  {extra.rontaAvg !== null ? `${fmtNum(extra.rontaAvg, 1)}%` : '-'}
                                </td>
                                <td
                                  className={cn(
                                    'border-b border-border/55 px-2 py-2 text-right align-middle whitespace-nowrap tabular-nums text-xs',
                                    extra.debtToEquityLatest !== null && extra.debtToEquityLatest > 1.5
                                      ? 'text-rose-600 dark:text-rose-400 font-semibold'
                                      : extra.debtToEquityLatest !== null && extra.debtToEquityLatest <= 0.5
                                        ? 'text-emerald-700 dark:text-emerald-300 font-medium'
                                        : 'text-foreground'
                                  )}
                                >
                                  {extra.debtToEquityLatest !== null
                                    ? `${fmtNum(extra.debtToEquityLatest, 2)}×`
                                    : '-'}
                                </td>
                              </>
                            )}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Table Footer + Load More */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-t bg-muted/30 px-3.5 py-2 text-xs text-muted-foreground">
                  <span>
                    Đang hiển thị {Math.min(limit, sortedStocks.length)} / {sortedStocks.length} mã
                    đạt lọc • Nhấn vào từng dòng để xem bảng điểm 13 tiêu chí &amp; biểu đồ từng năm
                  </span>
                  {sortedStocks.length > limit && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setLimit((n) => n + PAGE_STEP)}
                      className="h-7 text-xs"
                    >
                      Xem thêm ({sortedStocks.length - limit} mã còn lại)
                    </Button>
                  )}
                </div>
              </div>
            )}
          </>
        )}
      </main>

      <footer className="border-t bg-card/50 py-4 px-4 text-center text-[11px] text-muted-foreground">
        Bộ lọc Đầu tư Giá trị chuẩn TT200 • Tính toán trực tiếp trên trình duyệt cho mọi kỳ hạn 1-10
        năm • Chỉ phục vụ nghiên cứu &amp; tham khảo.
      </footer>

      {/* Detail Scorecard Drawer */}
      <ScreenerTickerDrawer
        stock={selectedStock}
        onClose={() => setSelectedTicker(null)}
        onOpenBCTC={(ticker) => {
          setSelectedTicker(null);
          jumpToTickerView('bctc', ticker);
        }}
        onOpenValuation={(ticker) => {
          setSelectedTicker(null);
          jumpToTickerView('valuation', ticker);
        }}
        onOpenCharts={(ticker) => {
          setSelectedTicker(null);
          jumpToTickerView('charts', ticker);
        }}
      />

      {/* Quick Reference TT200 Modal */}
      <ReferenceCheatSheetModal open={showCheatSheet} onClose={() => setShowCheatSheet(false)} />
    </div>
  );
}

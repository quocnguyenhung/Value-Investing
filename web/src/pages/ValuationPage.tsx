import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  BarChart3,
  BookOpen,
  Calculator,
  Check,
  ChevronDown,
  ExternalLink,
  FileSpreadsheet,
  Gem,
  GraduationCap,
  LineChart,
  Link2,
  RotateCcw,
  Scale,
  Search,
  ShieldCheck,
  Star,
  Table2,
  X,
} from 'lucide-react';
import { ThemeToggle } from '@/components/ThemeToggle';
import { TickerContextBar } from '@/components/TickerContextBar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ValuationMarketScanner } from '@/components/ValuationMarketScanner';
import {
  ValuationGuideModal,
  ValuationModelsPanel,
  type ValuationWorkbenchTab,
} from '@/components/ValuationModelsPanel';
import { fetchValuationData } from '@/lib/dataClient';
import { exportValuationToExcel } from '@/lib/exportExcel';
import {
  buildShareableValuationUrl,
  clearSavedValuationAssumptions,
  loadSavedValuationAssumptions,
  loadWatchlist,
  parseValuationUrlOverrides,
  saveValuationAssumptions,
  toggleWatchlistTicker,
} from '@/lib/storage';
import {
  buildPeerComparison,
  createDefaultAssumptions,
  runFullValuation,
} from '@/lib/valuationEngine';
import { cn, EXCHANGE_BADGE_CLASS, stripAccents } from '@/lib/utils';
import type {
  ValuationAssumptions,
  ValuationDataset,
  ValuationMethodId,
} from '@/types/valuation';

interface ValuationPageProps {
  initialSymbol?: string | null;
  onNavigateHome: () => void;
  onNavigateScreener: () => void;
  onNavigateCharts: (symbol?: string) => void;
  onNavigateLearn: () => void;
  onSelectTicker: (ticker: string) => void;
  onChangeSymbolUrl: (ticker: string) => void;
  onOpenCommandSearch: () => void;
}

const QUICK_ARCHETYPE_TICKERS = [
  { ticker: 'BMP', hint: 'Con hào / FCF' },
  { ticker: 'FPT', hint: 'Công nghệ' },
  { ticker: 'HPG', hint: 'Sản xuất / EV' },
  { ticker: 'VCB', hint: 'Ngân hàng P/B' },
  { ticker: 'VHM', hint: 'BĐS / RNAV' },
  { ticker: 'BWE', hint: 'Tiện ích / DDM' },
  { ticker: 'VNM', hint: 'Tiêu dùng' },
  { ticker: 'MWG', hint: 'Bán lẻ' },
];

const WORKBENCH_TABS: Array<{ id: ValuationWorkbenchTab; label: string; shortLabel: string }> = [
  { id: 'summary', label: 'Tổng hợp & Reverse DCF', shortLabel: 'Tổng hợp' },
  { id: 'intrinsic', label: 'Nhóm 1: Nội tại (DCF & DDM)', shortLabel: '1. Nội tại' },
  { id: 'relative', label: 'Nhóm 2: So sánh (P/E, P/B, EV, FCF)', shortLabel: '2. So sánh' },
  { id: 'asset', label: 'Nhóm 3: Tài sản (RNAV & NCAV)', shortLabel: '3. Tài sản' },
];

function fmtVnd(v: number | null | undefined): string {
  if (v === null || v === undefined || !Number.isFinite(v)) return '-';
  return `${new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 0 }).format(Math.round(v))}đ`;
}

function fmtB(v: number | null | undefined, dec = 1): string {
  if (v === null || v === undefined || !Number.isFinite(v)) return '-';
  return `${new Intl.NumberFormat('vi-VN', {
    minimumFractionDigits: dec,
    maximumFractionDigits: dec,
  }).format(v)} tỷ`;
}

function fmtN(v: number | null | undefined, dec = 1): string {
  if (v === null || v === undefined || !Number.isFinite(v)) return '-';
  return new Intl.NumberFormat('vi-VN', {
    minimumFractionDigits: dec,
    maximumFractionDigits: dec,
  }).format(v);
}

export function ValuationPage({
  initialSymbol,
  onNavigateHome,
  onNavigateScreener,
  onNavigateCharts,
  onNavigateLearn,
  onSelectTicker,
  onChangeSymbolUrl,
  onOpenCommandSearch,
}: ValuationPageProps) {
  const [dataset, setDataset] = useState<ValuationDataset | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [viewMode, setViewMode] = useState<'workbench' | 'scanner'>('workbench');
  const [activeTicker, setActiveTicker] = useState<string>(
    (initialSymbol || 'BMP').toUpperCase()
  );
  const [workbenchTab, setWorkbenchTab] = useState<ValuationWorkbenchTab>('summary');
  const [assumptions, setAssumptions] = useState<ValuationAssumptions | null>(null);
  const [pickerQuery, setPickerQuery] = useState('');
  const [pickerOpen, setPickerOpen] = useState(false);
  const [showGuideModal, setShowGuideModal] = useState(false);
  const [showRationale, setShowRationale] = useState(false);
  const [watchlist, setWatchlist] = useState<string[]>(() => loadWatchlist());
  const [isSavedCustom, setIsSavedCustom] = useState(false);
  const [copiedShare, setCopiedShare] = useState(false);

  const watchlistSet = useMemo(() => new Set(watchlist), [watchlist]);
  const handleToggleWatchlist = (ticker: string) => {
    setWatchlist((prev) => toggleWatchlistTicker(prev, ticker));
  };

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    fetchValuationData()
      .then((res) => {
        if (!active) return;
        setDataset(res);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Lỗi tải dữ liệu định giá cổ phiếu.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // Đồng bộ nếu URL truyền symbol mới
  useEffect(() => {
    if (initialSymbol) {
      setActiveTicker(initialSymbol.toUpperCase());
      setViewMode('workbench');
    }
  }, [initialSymbol]);

  const byTicker = useMemo(
    () => new Map((dataset?.items || []).map((it) => [it.t, it])),
    [dataset]
  );

  const activeRaw = useMemo(() => {
    if (!dataset || dataset.items.length === 0) return null;
    return byTicker.get(activeTicker) || byTicker.get('BMP') || dataset.items[0];
  }, [dataset, byTicker, activeTicker]);

  const activeBenchmark = activeRaw ? dataset?.indBenchmarks[activeRaw.ind] : undefined;

  // Khởi tạo giả định từ URL share (?cfg=...) hoặc localStorage đã lưu hoặc mặc định thông minh
  useEffect(() => {
    if (!activeRaw) return;
    const defaults = createDefaultAssumptions(activeRaw, activeBenchmark);
    const fromUrl = parseValuationUrlOverrides(defaults);
    if (fromUrl) {
      setAssumptions({ ...defaults, ...fromUrl });
      setIsSavedCustom(true);
      return;
    }
    const loaded = loadSavedValuationAssumptions(activeRaw.t, defaults);
    setAssumptions(loaded.assumptions);
    setIsSavedCustom(loaded.isSaved);
  }, [activeRaw, activeBenchmark]);

  const valuationResult = useMemo(() => {
    if (!activeRaw || !assumptions) return null;
    return runFullValuation(activeRaw, assumptions);
  }, [activeRaw, assumptions]);

  const peers = useMemo(() => {
    if (!activeRaw || !dataset) return [];
    return buildPeerComparison(activeRaw, dataset.items, 8);
  }, [activeRaw, dataset]);

  const pickerMatches = useMemo(() => {
    if (!dataset) return [];
    const q = stripAccents(pickerQuery);
    if (!q) return [];
    const exact: typeof dataset.items = [];
    const prefix: typeof dataset.items = [];
    const other: typeof dataset.items = [];
    for (const item of dataset.items) {
      const tLow = item.t.toLowerCase();
      if (tLow === q) exact.push(item);
      else if (tLow.startsWith(q)) prefix.push(item);
      else if (stripAccents(`${item.t} ${item.n} ${item.fn} ${item.ind}`).includes(q)) {
        other.push(item);
      }
    }
    return [...exact, ...prefix, ...other].slice(0, 10);
  }, [dataset, pickerQuery]);

  const handleChooseTicker = (sym: string) => {
    const clean = sym.toUpperCase().trim();
    if (!clean) return;
    setActiveTicker(clean);
    onChangeSymbolUrl(clean);
    setPickerQuery('');
    setPickerOpen(false);
    setViewMode('workbench');
  };

  const handleUpdateAssumptions = (patch: Partial<ValuationAssumptions>) => {
    setAssumptions((prev) => {
      if (!prev) return prev;
      const next = { ...prev, ...patch };
      if (activeRaw) {
        saveValuationAssumptions(activeRaw.t, next);
        setIsSavedCustom(true);
      }
      return next;
    });
  };

  const handleToggleMethod = (id: ValuationMethodId) => {
    setAssumptions((prev) => {
      if (!prev) return prev;
      const exists = prev.selectedMethods.includes(id);
      const next = {
        ...prev,
        selectedMethods: exists
          ? prev.selectedMethods.filter((x) => x !== id)
          : [...prev.selectedMethods, id],
      };
      if (activeRaw) {
        saveValuationAssumptions(activeRaw.t, next);
        setIsSavedCustom(true);
      }
      return next;
    });
  };

  const handleResetAssumptions = () => {
    if (!activeRaw) return;
    clearSavedValuationAssumptions(activeRaw.t);
    setAssumptions(createDefaultAssumptions(activeRaw, activeBenchmark));
    setIsSavedCustom(false);
    if (window.location.search.includes('cfg=')) {
      window.history.replaceState({}, '', `/valuation/${activeRaw.t}`);
    }
  };

  const handleCopyShareUrl = async () => {
    if (!activeRaw || !assumptions) return;
    const shareUrl = buildShareableValuationUrl(activeRaw.t, assumptions);
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedShare(true);
      setTimeout(() => setCopiedShare(false), 2200);
    } catch {
      window.prompt('Sao chép liên kết chia sẻ giả định định giá:', shareUrl);
    }
  };

  const verdictStyle = valuationResult
    ? {
        undervalued:
          'border-emerald-500/40 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300',
        fair: 'border-sky-500/35 bg-sky-500/10 text-sky-700 dark:text-sky-300',
        overvalued: 'border-rose-500/35 bg-rose-500/10 text-rose-700 dark:text-rose-300',
        na: 'border-border bg-muted text-muted-foreground',
      }[valuationResult.composite.verdict]
    : '';

  return (
    <div className="min-h-screen flex flex-col">
      {/* Unified 3-Page Sticky Header */}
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
                onClick={onNavigateScreener}
                className="inline-flex h-full items-center gap-1 whitespace-nowrap rounded-md px-2 sm:px-2.5 text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
              >
                <Gem className="h-3.5 w-3.5 shrink-0 hidden sm:block" />
                <span className="sm:hidden">Lọc</span>
                <span className="hidden sm:inline">Lọc Giá Trị</span>
              </button>
              <button
                type="button"
                className="inline-flex h-full items-center gap-1 whitespace-nowrap rounded-md bg-card px-2 sm:px-2.5 text-primary shadow-2xs cursor-default"
              >
                <Calculator className="h-3.5 w-3.5 shrink-0 hidden sm:block" />
                <span>Định giá</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigateCharts(activeRaw?.t || activeTicker)}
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
              onClick={() => setShowGuideModal(true)}
              className="h-8 gap-1.5 px-2 sm:px-2.5 text-xs whitespace-nowrap"
              title="Bảng chọn nhanh phương pháp định giá & Lưu ý Thông tư 99/2025"
            >
              <BookOpen className="h-3.5 w-3.5 text-primary shrink-0" />
              <span className="hidden md:inline">Chuẩn Định Giá &amp; TT99</span>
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
        {/* Seamless Ticker Context Switcher (BCTC <-> Định giá <-> Biểu đồ & Backtest + Queue Stepper) */}
        {!loading && !error && activeRaw && viewMode === 'workbench' && (
          <TickerContextBar
            symbol={activeRaw.t}
            activeView="valuation"
            onOpenBCTC={onSelectTicker}
            onOpenValuation={handleChooseTicker}
            onOpenCharts={(sym) => onNavigateCharts(sym)}
            onBackToScreener={onNavigateScreener}
          />
        )}

        {/* Top Mode & Ticker Picker Bar */}
        <section className="rounded-2xl border bg-card p-3.5 sm:p-4 shadow-xs space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="space-y-0.5">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-base sm:text-xl font-extrabold tracking-tight">
                  Định Giá Cổ Phiếu Đa Trường Phái (8 Công Cụ + Reverse DCF)
                </h1>
                {dataset && (
                  <Badge variant="default" className="text-[11px]">
                    {dataset.priced_count.toLocaleString('vi-VN')} mã • Giá {dataset.price_date}
                  </Badge>
                )}
              </div>
              <p className="text-xs text-muted-foreground">
                Tự động lấy số <strong>TTM (4 quý gần nhất)</strong> &amp;{' '}
                <strong>Báo cáo tình hình tài chính TT99/2025</strong> - trả lời câu hỏi{' '}
                <em>&ldquo;Thị giá hiện tại đang đắt hay rẻ so với giá trị thực?&rdquo;</em>
              </p>
            </div>

            {/* Mode Switcher: 8-Method Workbench vs Market Scanner */}
            <div className="inline-flex rounded-xl border bg-muted/55 p-1 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setViewMode('workbench')}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition-all cursor-pointer whitespace-nowrap',
                  viewMode === 'workbench'
                    ? 'bg-card text-primary shadow-2xs'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                <Calculator className="h-3.5 w-3.5" />
                <span>Bàn định giá ({activeRaw?.t || activeTicker})</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('scanner')}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition-all cursor-pointer whitespace-nowrap',
                  viewMode === 'scanner'
                    ? 'bg-card text-primary shadow-2xs'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                <Table2 className="h-3.5 w-3.5" />
                <span>Quét toàn thị trường</span>
              </button>
            </div>
          </div>

          {viewMode === 'workbench' && (
            <div className="flex flex-col lg:flex-row lg:items-center gap-2.5 pt-2 border-t">
              {/* Instant Ticker Picker */}
              <div className="relative w-full lg:w-72 shrink-0">
                <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                <input
                  type="search"
                  value={pickerQuery}
                  onFocus={() => setPickerOpen(true)}
                  onBlur={() => setTimeout(() => setPickerOpen(false), 180)}
                  onChange={(e) => {
                    setPickerQuery(e.target.value);
                    setPickerOpen(true);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && pickerMatches.length > 0) {
                      handleChooseTicker(pickerMatches[0].t);
                    }
                  }}
                  placeholder={`Đổi mã định giá (hiện: ${activeRaw?.t || activeTicker})...`}
                  className="h-9 w-full rounded-lg border border-input bg-background pl-8.5 pr-8 text-xs font-medium shadow-2xs outline-none focus:border-ring focus:ring-2 focus:ring-ring/35"
                />
                {pickerQuery && (
                  <button
                    type="button"
                    onClick={() => setPickerQuery('')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-muted-foreground hover:bg-accent cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}

                {pickerOpen && pickerMatches.length > 0 && (
                  <div className="absolute left-0 right-0 top-10 z-40 max-h-72 overflow-y-auto rounded-xl border bg-popover shadow-xl p-1">
                    {pickerMatches.map((m) => (
                      <button
                        key={m.t}
                        type="button"
                        onMouseDown={(e) => {
                          e.preventDefault();
                          handleChooseTicker(m.t);
                        }}
                        className="w-full flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs hover:bg-accent cursor-pointer"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="font-bold">{m.t}</span>
                            <span className="text-[10px] text-muted-foreground">{m.ex}</span>
                          </div>
                          <div className="truncate text-[11px] text-muted-foreground">{m.n}</div>
                        </div>
                        <span className="shrink-0 font-bold tabular-nums text-foreground">
                          {fmtVnd(m.p)}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Quick Sample Archetypes */}
              <div className="flex flex-wrap items-center gap-1 flex-1 min-w-0">
                {QUICK_ARCHETYPE_TICKERS.map((q) => {
                  const active = activeRaw?.t === q.ticker;
                  return (
                    <button
                      key={q.ticker}
                      type="button"
                      onClick={() => handleChooseTicker(q.ticker)}
                      className={cn(
                        'inline-flex h-8 items-center gap-1 rounded-lg border px-2 text-[11px] transition-all cursor-pointer whitespace-nowrap',
                        active
                          ? 'border-primary bg-primary text-primary-foreground font-bold shadow-xs'
                          : 'border-border bg-background text-foreground hover:border-primary/45 hover:bg-accent/50'
                      )}
                    >
                      <span className="font-bold">{q.ticker}</span>
                      <span className={cn('text-[10px]', active ? 'opacity-85' : 'text-muted-foreground')}>
                        {q.hint}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </section>

        {/* Loading / Error */}
        {loading && (
          <div className="space-y-3">
            <div className="h-44 rounded-2xl border bg-card animate-pulse" />
            <div className="h-96 rounded-2xl border bg-card animate-pulse" />
          </div>
        )}

        {error && !loading && (
          <Card className="p-6 text-center space-y-2 border-loss/35">
            <AlertCircle className="h-6 w-6 text-loss mx-auto" />
            <p className="text-sm font-bold text-loss">{error}</p>
            <p className="text-xs text-muted-foreground">
              Hãy chạy <code>python scraper/build_valuation.py</code> để tạo{' '}
              <code>data/valuation_data.json</code>.
            </p>
          </Card>
        )}

        {/* Mode 1: Market Valuation Scanner */}
        {!loading && !error && dataset && viewMode === 'scanner' && (
          <ValuationMarketScanner
            items={dataset.items}
            activeTicker={activeRaw?.t || activeTicker}
            watchlistSet={watchlistSet}
            onToggleWatchlist={handleToggleWatchlist}
            onSelectForValuation={handleChooseTicker}
          />
        )}

        {/* Mode 2: Full 8-Method Valuation Workbench */}
        {!loading &&
          !error &&
          dataset &&
          viewMode === 'workbench' &&
          activeRaw &&
          assumptions &&
          valuationResult && (
            <>
              {/* Executive Company & Margin-of-Safety Summary Card */}
              <section className="rounded-2xl border bg-card p-4 sm:p-5 shadow-xs space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <button
                        type="button"
                        onClick={() => handleToggleWatchlist(activeRaw.t)}
                        className="p-1 rounded-lg border border-border/70 bg-background hover:border-amber-500/60 cursor-pointer"
                        title={
                          watchlistSet.has(activeRaw.t)
                            ? 'Bỏ khỏi Watchlist'
                            : 'Lưu vào Watchlist (đồng bộ với /screener)'
                        }
                      >
                        <Star
                          className={cn(
                            'h-4 w-4',
                            watchlistSet.has(activeRaw.t)
                              ? 'fill-amber-400 text-amber-500'
                              : 'text-muted-foreground'
                          )}
                        />
                      </button>
                      <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight">
                        {activeRaw.t}
                      </h2>
                      <span
                        className={cn(
                          'rounded border px-1.5 py-0.5 text-[10px] font-semibold',
                          EXCHANGE_BADGE_CLASS[activeRaw.ex] || EXCHANGE_BADGE_CLASS.UPCOM
                        )}
                      >
                        {activeRaw.ex}
                      </span>
                      <Badge
                        variant="outline"
                        className={cn('text-[10px]', valuationResult.archetype.badgeClass)}
                      >
                        {valuationResult.archetype.title}
                      </Badge>
                      {activeRaw.bs.tt99 && (
                        <Badge variant="gain" className="text-[10px]">
                          BCTC {activeRaw.bs.p} • TT99/2025
                        </Badge>
                      )}
                      {activeRaw.moat?.score !== null && activeRaw.moat?.score !== undefined && (
                        <Badge variant="outline" className="text-[10px] border-primary/35 text-primary">
                          Con Hào: {activeRaw.moat.score}/100
                        </Badge>
                      )}
                      {isSavedCustom && (
                        <Badge variant="outline" className="text-[10px] border-emerald-500/35 text-emerald-700 dark:text-emerald-300">
                          Đã lưu giả định
                        </Badge>
                      )}
                    </div>
                    <p className="text-xs sm:text-sm text-muted-foreground truncate">
                      {activeRaw.fn} • {activeRaw.ind}
                      {valuationResult.base.adtv20B !== null
                        ? ` • Thanh khoản TB 20P: ${fmtN(valuationResult.base.adtv20B, 2)} tỷ/phiên`
                        : ''}
                    </p>
                    <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                      {valuationResult.base.adtv20B !== null && valuationResult.base.adtv20B < 0.2 && (
                        <span className="inline-flex items-center gap-1 rounded-md border border-amber-500/40 bg-amber-500/10 px-2 py-0.5 text-[10.5px] font-semibold text-amber-800 dark:text-amber-300">
                          <AlertTriangle className="h-3 w-3 shrink-0" />
                          Thanh khoản rất thấp ({fmtN(valuationResult.base.adtv20B, 2)} tỷ/phiên) - cẩn trọng khi giải ngân
                        </span>
                      )}
                      {activeRaw.h.dilG5 !== null &&
                        activeRaw.h.dilG5 !== undefined &&
                        activeRaw.h.dilG5 > 12 && (
                          <span className="inline-flex items-center gap-1 rounded-md border border-rose-500/35 bg-rose-500/10 px-2 py-0.5 text-[10.5px] font-semibold text-rose-700 dark:text-rose-300">
                            <AlertTriangle className="h-3 w-3 shrink-0" />
                            Pha loãng vốn góp 5N cao (+{fmtN(activeRaw.h.dilG5, 1)}%/năm) - kiểm tra tăng vốn/ESOP
                          </span>
                        )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 flex-wrap shrink-0">
                    {activeRaw.ct === 'corp' && activeRaw.norm && activeRaw.norm.yrs >= 3 && (
                      <Button
                        type="button"
                        variant={assumptions.useNormalizedMidCycle ? 'default' : 'outline'}
                        size="sm"
                        onClick={() =>
                          handleUpdateAssumptions({
                            useNormalizedMidCycle: !assumptions.useNormalizedMidCycle,
                            dcfCustomCf0B: null,
                          })
                        }
                        className="h-8 px-2.5 text-xs"
                        title={`Dùng trung bình ${activeRaw.norm.yrs} năm (Mid-Cycle) cho EBIT, EBITDA, FCF, Owner Earnings & EPS - rất hữu ích cho cổ phiếu chu kỳ`}
                      >
                        <span>
                          {assumptions.useNormalizedMidCycle
                            ? `Đang chuẩn hóa ${activeRaw.norm.yrs}N`
                            : `Chuẩn hóa ${activeRaw.norm.yrs}N (Chu kỳ)`}
                        </span>
                      </Button>
                    )}
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleCopyShareUrl}
                      className="h-8 px-2.5 text-xs"
                      title="Sao chép link mang theo toàn bộ giả định hiện tại"
                    >
                      <Link2 className="h-3.5 w-3.5" />
                      <span>{copiedShare ? 'Đã chép link!' : 'Chia sẻ'}</span>
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleResetAssumptions}
                      className="h-8 px-2.5 text-xs"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>Mặc định</span>
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => onSelectTicker(activeRaw.t)}
                      className="h-8 px-2.5 text-xs"
                    >
                      <span>Xem BCTC</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      type="button"
                      variant="default"
                      size="sm"
                      onClick={() =>
                        exportValuationToExcel(activeRaw, assumptions, valuationResult)
                      }
                      className="h-8 px-2.5 text-xs"
                    >
                      <FileSpreadsheet className="h-3.5 w-3.5" />
                      <span>Xuất Excel</span>
                    </Button>
                  </div>
                </div>

                {/* Sector Recommendation Guidance Strip + Expandable Rationale */}
                <div
                  className={cn(
                    'rounded-xl border px-3.5 py-2.5 text-xs space-y-2',
                    valuationResult.archetype.badgeClass
                  )}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                      <span>
                        <strong>Phương pháp chính:</strong> {valuationResult.archetype.primaryLabel}
                      </span>
                      <span>
                        <strong>Kiểm chứng chéo:</strong> {valuationResult.archetype.crossCheckLabel}
                      </span>
                      <span className="opacity-80 text-[11px]">
                        Cùng nhóm: <strong>{valuationResult.archetype.examples}</strong>
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowRationale((prev) => !prev)}
                      aria-expanded={showRationale}
                      className="inline-flex items-center gap-1 rounded-lg border border-current/25 bg-background/60 px-2.5 py-1 text-[11px] font-bold hover:bg-background/90 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <span>
                        Vì sao {activeRaw.t} dùng phương pháp này?
                      </span>
                      <ChevronDown
                        className={cn(
                          'h-3.5 w-3.5 transition-transform',
                          showRationale && 'rotate-180'
                        )}
                      />
                    </button>
                  </div>

                  <div className="flex items-start gap-1.5 opacity-90">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                    <span>
                      <strong>Lưu ý bẫy:</strong> {valuationResult.archetype.trapNote}
                    </span>
                  </div>

                  {showRationale && (
                    <div className="rounded-xl border border-border/80 bg-card/95 p-3 text-foreground space-y-2.5 mt-1">
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 leading-relaxed text-[11.5px]">
                        <div className="rounded-lg border border-primary/25 bg-primary/[0.04] p-2.5 space-y-1">
                          <div className="font-bold text-primary">
                            Vì sao dùng Chính ({valuationResult.archetype.primaryLabel})?
                          </div>
                          <p className="text-foreground/90">{valuationResult.archetype.whyPrimary}</p>
                        </div>
                        <div className="rounded-lg border border-emerald-500/25 bg-emerald-500/[0.05] p-2.5 space-y-1">
                          <div className="font-bold text-emerald-700 dark:text-emerald-300">
                            Vì sao Kiểm chứng ({valuationResult.archetype.crossCheckLabel})?
                          </div>
                          <p className="text-foreground/90">
                            {valuationResult.archetype.whyCrossCheck}
                          </p>
                        </div>
                        <div className="rounded-lg border border-rose-500/25 bg-rose-500/[0.05] p-2.5 space-y-1">
                          <div className="font-bold text-rose-700 dark:text-rose-300">
                            Tại sao KHÔNG dùng cách khác?
                          </div>
                          <p className="text-foreground/90">
                            {valuationResult.archetype.whyNotOthers}
                          </p>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-2 border-t border-border/60 text-[11px] text-muted-foreground">
                        <span className="font-bold text-foreground">Checklist thực chiến:</span>
                        {valuationResult.archetype.checklist.map((item) => (
                          <span key={item} className="inline-flex items-center gap-1">
                            <Check className="h-3 w-3 text-emerald-600 shrink-0" />
                            <span>{item}</span>
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* 4 Executive KPI Tiles: Live Price (editable) | Fair Value Range | Margin of Safety Buy Zone | Reverse DCF */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {/* Tile 1: Editable Market Price & Shares */}
                  <div className="rounded-xl border bg-background/70 p-3 space-y-2">
                    <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                      <span>Thị giá hiện tại (sửa để mô phỏng)</span>
                      <span className="font-medium">{dataset.price_date}</span>
                    </div>
                    <div className="inline-flex h-9 w-full items-center rounded-lg border border-input bg-card px-2.5 focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/35">
                      <input
                        type="number"
                        step={100}
                        min={100}
                        value={assumptions.priceVnd}
                        onChange={(e) => {
                          const n = parseFloat(e.target.value);
                          if (!Number.isNaN(n) && n >= 0) {
                            handleUpdateAssumptions({ priceVnd: n });
                          }
                        }}
                        aria-label="Thị giá cổ phiếu (VNĐ)"
                        className="no-spinner h-full w-full bg-transparent text-base font-extrabold tabular-nums outline-none"
                      />
                      <span className="text-xs font-semibold text-muted-foreground">VNĐ</span>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-muted-foreground tabular-nums">
                      <span>N: {fmtN(assumptions.shares / 1e6, 1)} tr cp</span>
                      <span>VH: {fmtB(valuationResult.base.marketCapB, 0)}</span>
                    </div>
                  </div>

                  {/* Tile 2: Composite Fair Value Range */}
                  <div className="rounded-xl border bg-background/70 p-3 space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                      <span>Giá trị hợp lý ({valuationResult.composite.count} công cụ)</span>
                      <Scale className="h-3.5 w-3.5 text-primary" />
                    </div>
                    <div className="text-xl sm:text-2xl font-extrabold tabular-nums text-primary">
                      {fmtVnd(valuationResult.composite.medianPrice)}
                    </div>
                    <div className="flex items-center justify-between text-[11px] tabular-nums">
                      <span className="text-muted-foreground">
                        Khoảng: {fmtVnd(valuationResult.composite.minPrice)} -{' '}
                        {fmtVnd(valuationResult.composite.maxPrice)}
                      </span>
                      {valuationResult.composite.upsideMidPct !== null && (
                        <span
                          className={cn(
                            'font-bold',
                            valuationResult.composite.upsideMidPct >= 0
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-rose-600 dark:text-rose-400'
                          )}
                        >
                          {valuationResult.composite.upsideMidPct >= 0 ? '+' : ''}
                          {fmtN(valuationResult.composite.upsideMidPct, 1)}%
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Tile 3: Margin of Safety Slider + Buy Zone */}
                  <div className="rounded-xl border bg-background/70 p-3 space-y-1.5">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-muted-foreground font-medium">
                        Vùng mua (Biên an toàn {assumptions.marginOfSafetyPct}%)
                      </span>
                      <div className="inline-flex gap-1">
                        {[25, 40].map((mos) => (
                          <button
                            key={mos}
                            type="button"
                            onClick={() => handleUpdateAssumptions({ marginOfSafetyPct: mos })}
                            className={cn(
                              'rounded px-1.5 py-0 text-[10px] font-bold cursor-pointer border',
                              assumptions.marginOfSafetyPct === mos
                                ? 'border-primary bg-primary text-primary-foreground'
                                : 'border-border text-muted-foreground hover:text-foreground'
                            )}
                          >
                            {mos}%
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="text-xl sm:text-2xl font-extrabold tabular-nums text-emerald-600 dark:text-emerald-400">
                      ≤ {fmtVnd(valuationResult.composite.buyZoneMid)}
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={60}
                      step={5}
                      value={assumptions.marginOfSafetyPct}
                      onChange={(e) =>
                        handleUpdateAssumptions({ marginOfSafetyPct: Number(e.target.value) })
                      }
                      aria-label="Thanh trượt Biên an toàn (%)"
                      className="w-full h-1.5 accent-primary cursor-pointer"
                    />
                  </div>

                  {/* Tile 4: Verdict + Expected Annual Return + Quick Multiples */}
                  <div className={cn('rounded-xl border p-3 flex flex-col justify-between gap-1.5', verdictStyle)}>
                    <div className="space-y-1">
                      <div className="flex items-center gap-1.5 text-xs font-bold">
                        <ShieldCheck className="h-4 w-4 shrink-0" />
                        <span className="leading-snug">{valuationResult.composite.verdictLabel}</span>
                      </div>
                      <div className="flex items-baseline justify-between gap-2 pt-0.5 tabular-nums">
                        <span className="text-[11px] opacity-85">
                          Kỳ vọng TB ({assumptions.expectedReturnHorizon}N):
                        </span>
                        <span className="text-base sm:text-lg font-extrabold leading-none">
                          {valuationResult.composite.expectedAnnualReturnPct !== null
                            ? `${valuationResult.composite.expectedAnnualReturnPct >= 0 ? '+' : ''}${fmtN(valuationResult.composite.expectedAnnualReturnPct, 1)}%/N`
                            : '-'}
                        </span>
                      </div>
                      <div className="text-[10px] opacity-75">
                        So với mốc gửi TK {assumptions.depositRatePct}% • Kỳ vọng CP ≥ 12%/N
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-1 text-[11px] tabular-nums pt-1 border-t border-current/15">
                      <div>
                        <div className="opacity-75 text-[10px]">P/E</div>
                        <div className="font-bold">
                          {valuationResult.base.currentPE
                            ? `${fmtN(valuationResult.base.currentPE, 1)}×`
                            : '-'}
                        </div>
                      </div>
                      <div>
                        <div className="opacity-75 text-[10px]">P/B</div>
                        <div className="font-bold">
                          {valuationResult.base.currentPB
                            ? `${fmtN(valuationResult.base.currentPB, 2)}×`
                            : '-'}
                        </div>
                      </div>
                      <div>
                        <div className="opacity-75 text-[10px]">Rev DCF</div>
                        <div className="font-bold">
                          {valuationResult.reverseDcf.impliedGrowthPct !== null
                            ? `${fmtN(valuationResult.reverseDcf.impliedGrowthPct, 1)}%`
                            : '-'}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </section>

              {/* 4 Workbench Group Tabs */}
              <div className="inline-flex max-w-full flex-wrap items-center gap-1 rounded-xl border bg-card p-1 shadow-2xs">
                {WORKBENCH_TABS.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setWorkbenchTab(t.id)}
                    className={cn(
                      'rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-all cursor-pointer whitespace-nowrap',
                      workbenchTab === t.id
                        ? 'bg-primary text-primary-foreground shadow-xs'
                        : 'text-muted-foreground hover:bg-accent hover:text-foreground'
                    )}
                  >
                    <span className="sm:hidden">{t.shortLabel}</span>
                    <span className="hidden sm:inline">{t.label}</span>
                  </button>
                ))}
              </div>

              {/* Active Models Panel */}
              <ValuationModelsPanel
                tab={workbenchTab}
                raw={activeRaw}
                benchmark={activeBenchmark}
                peers={peers}
                assumptions={assumptions}
                result={valuationResult}
                onUpdateAssumptions={handleUpdateAssumptions}
                onToggleMethod={handleToggleMethod}
                onSelectPeerTicker={handleChooseTicker}
              />
            </>
          )}
      </main>

      <footer className="border-t bg-card/50 py-4 px-4 text-center text-[11px] text-muted-foreground">
        Trang Định Giá Cổ Phiếu VN BCTC • Chuẩn Thông tư 99/2025 &amp; TT200 • Dữ liệu TTM 4 quý
        gần nhất • Chỉ phục vụ nghiên cứu &amp; tham khảo.
      </footer>

      <ValuationGuideModal open={showGuideModal} onClose={() => setShowGuideModal(false)} />
    </div>
  );
}

import { useMemo, useState } from 'react';
import {
  BarChart3,
  Building2,
  Calculator,
  ChevronRight,
  Clock,
  Database,
  Download,
  Filter,
  Gem,
  GraduationCap,
  LineChart,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { ThemeToggle } from '@/components/ThemeToggle';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { NativeSelect } from '@/components/ui/select';
import { getParquetDownloadUrl } from '@/lib/dataClient';
import {
  COMPANY_TYPE_META,
  EXCHANGE_BADGE_CLASS,
  formatBytes,
  formatUpdatedDate,
  stripAccents,
} from '@/lib/utils';
import type { CompanyItem, CompanyType, RepoMeta } from '@/types/bctc';

interface HomePageProps {
  companies: CompanyItem[];
  meta: RepoMeta | null;
  loading: boolean;
  error: string | null;
  recentTickers: string[];
  onSelectTicker: (ticker: string) => void;
  onNavigateScreener: () => void;
  onNavigateValuation: () => void;
  onNavigateCharts: () => void;
  onNavigateLearn: () => void;
  onOpenCommandSearch: () => void;
}

const FEATURED_TICKERS = ['HPG', 'VCB', 'SSI', 'BVH', 'FPT', 'VNM', 'MWG', 'TCB', 'MBB', 'ACB', 'VND', 'DGC'];
const EXCHANGES = ['ALL', 'HOSE', 'HNX', 'UPCOM'] as const;
const TYPE_FILTERS: Array<{ value: 'ALL' | CompanyType; label: string }> = [
  { value: 'ALL', label: 'Tất cả loại hình' },
  { value: 'corp', label: 'Doanh nghiệp' },
  { value: 'bank', label: 'Ngân hàng' },
  { value: 'sec', label: 'Chứng khoán' },
  { value: 'ins', label: 'Bảo hiểm' },
];
const PAGE_STEP = 60;

export function HomePage({
  companies,
  meta,
  loading,
  error,
  recentTickers,
  onSelectTicker,
  onNavigateScreener,
  onNavigateValuation,
  onNavigateCharts,
  onNavigateLearn,
  onOpenCommandSearch,
}: HomePageProps) {
  const [query, setQuery] = useState('');
  const [exchange, setExchange] = useState<(typeof EXCHANGES)[number]>('ALL');
  const [industry, setIndustry] = useState<string>('ALL');
  const [companyType, setCompanyType] = useState<'ALL' | CompanyType>('ALL');
  const [showFilters, setShowFilters] = useState(false);
  const [limit, setLimit] = useState(PAGE_STEP);

  const byTicker = useMemo(() => new Map(companies.map((c) => [c.ticker, c])), [companies]);

  const industries = useMemo(() => {
    const counts = new Map<string, number>();
    for (const c of companies) {
      if (c.industry) counts.set(c.industry, (counts.get(c.industry) || 0) + 1);
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1]);
  }, [companies]);

  const indexed = useMemo(
    () =>
      companies.map((c) => ({
        item: c,
        tickerLower: c.ticker.toLowerCase(),
        searchText: stripAccents(
          `${c.ticker} ${c.name} ${c.short_name || ''} ${c.industry} ${c.industry_detail || ''}`
        ),
      })),
    [companies]
  );

  const filtered = useMemo(() => {
    const q = stripAccents(query);
    const exact: CompanyItem[] = [];
    const prefix: CompanyItem[] = [];
    const other: CompanyItem[] = [];

    for (const entry of indexed) {
      const c = entry.item;
      if (exchange !== 'ALL' && c.exchange !== exchange) continue;
      if (industry !== 'ALL' && c.industry !== industry) continue;
      if (companyType !== 'ALL' && c.company_type !== companyType) continue;

      if (!q) {
        other.push(c);
      } else if (entry.tickerLower === q) {
        exact.push(c);
      } else if (entry.tickerLower.startsWith(q)) {
        prefix.push(c);
      } else if (entry.searchText.includes(q)) {
        other.push(c);
      }
    }
    return [...exact, ...prefix, ...other];
  }, [indexed, query, exchange, industry, companyType]);

  const recentItems = useMemo(
    () => recentTickers.map((t) => byTicker.get(t)).filter((x): x is CompanyItem => Boolean(x)),
    [recentTickers, byTicker]
  );

  const featuredItems = useMemo(
    () => FEATURED_TICKERS.map((t) => byTicker.get(t)).filter((x): x is CompanyItem => Boolean(x)),
    [byTicker]
  );

  const activeFilterCount =
    (exchange !== 'ALL' ? 1 : 0) + (industry !== 'ALL' ? 1 : 0) + (companyType !== 'ALL' ? 1 : 0);

  const resetFilters = () => {
    setQuery('');
    setExchange('ALL');
    setIndustry('ALL');
    setCompanyType('ALL');
    setLimit(PAGE_STEP);
  };

  return (
    <div className="min-h-screen flex flex-col">
      {/* Sticky Mobile-First Header */}
      <header className="sticky top-0 z-30 border-b bg-background/90 backdrop-blur-md">
        <div className="mx-auto max-w-5xl px-3.5 sm:px-6 pt-2.5 pb-2.5 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="hidden sm:flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-slate-900 dark:bg-primary text-white dark:text-primary-foreground shadow-xs">
                <BarChart3 className="h-4.5 w-4.5" />
              </div>
              <div className="min-w-0 hidden md:block">
                <h1 className="text-sm sm:text-base font-bold tracking-tight leading-none">
                  VN BCTC
                </h1>
                <p className="text-[10px] sm:text-[11px] text-muted-foreground truncate mt-0.5">
                  BCTC • Lọc • Định Giá • Học
                </p>
              </div>
              <nav
                aria-label="Điều hướng chính"
                className="inline-flex h-8 items-center rounded-lg border bg-muted/60 p-0.5 text-[11px] sm:text-xs font-semibold"
              >
                <button
                  type="button"
                  className="inline-flex h-full items-center whitespace-nowrap rounded-md bg-card px-2 sm:px-2.5 text-primary shadow-2xs cursor-default"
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
                  onClick={onNavigateValuation}
                  className="inline-flex h-full items-center gap-1 whitespace-nowrap rounded-md px-2 sm:px-2.5 text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                >
                  <Calculator className="h-3.5 w-3.5 shrink-0 hidden sm:block" />
                  <span>Định giá</span>
                </button>
                <button
                  type="button"
                  onClick={onNavigateCharts}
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

            <div className="flex items-center gap-1.5">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onOpenCommandSearch}
                className="hidden sm:inline-flex gap-2 text-muted-foreground font-normal h-8 px-2.5"
              >
                <Search className="h-3.5 w-3.5" />
                <span>Tìm nhanh</span>
                <kbd className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-semibold">⌘K</kbd>
              </Button>
              <ThemeToggle />
            </div>
          </div>

          {/* Sticky One-Hand Search Bar */}
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <input
                type="search"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setLimit(PAGE_STEP);
                }}
                placeholder="Tìm mã (HPG, VCB) hoặc tên không dấu (hoa phat)..."
                aria-label="Tìm kiếm mã cổ phiếu hoặc tên công ty"
                className="h-10 w-full rounded-xl border border-input bg-card pl-9 pr-9 text-sm shadow-xs outline-none transition-shadow placeholder:text-muted-foreground focus:ring-2 focus:ring-ring"
                autoComplete="off"
                enterKeyHint="search"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-muted-foreground hover:bg-accent"
                  aria-label="Xóa từ khóa tìm kiếm"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
            <Button
              type="button"
              variant={showFilters || activeFilterCount > 0 ? 'secondary' : 'outline'}
              size="icon"
              onClick={() => setShowFilters((v) => !v)}
              className="h-10 w-10 shrink-0 rounded-xl relative"
              aria-label="Lọc theo ngành và loại hình"
              title="Lọc nâng cao"
            >
              <Filter className="h-4 w-4" />
              {activeFilterCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">
                  {activeFilterCount}
                </span>
              )}
            </Button>
          </div>

          {/* Exchange Quick Chips */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            {EXCHANGES.map((ex) => {
              const active = exchange === ex;
              return (
                <button
                  key={ex}
                  type="button"
                  onClick={() => {
                    setExchange(ex);
                    setLimit(PAGE_STEP);
                  }}
                  className={`shrink-0 rounded-full border px-3 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'border-primary bg-primary text-primary-foreground shadow-xs'
                      : 'border-border bg-card text-muted-foreground hover:bg-accent hover:text-foreground'
                  }`}
                >
                  {ex === 'ALL' ? `Tất cả (${companies.length || '-'})` : ex}
                </button>
              );
            })}
            {activeFilterCount > 0 && (
              <button
                type="button"
                onClick={resetFilters}
                className="shrink-0 rounded-full px-2.5 py-1 text-xs font-medium text-primary hover:underline cursor-pointer"
              >
                Đặt lại
              </button>
            )}
          </div>

          {/* Expandable Industry & Company Type Filters */}
          {showFilters && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 pb-0.5">
              <NativeSelect
                value={industry}
                onChange={(e) => {
                  setIndustry(e.target.value);
                  setLimit(PAGE_STEP);
                }}
                aria-label="Lọc theo ngành ICB"
              >
                <option value="ALL">Tất cả ngành ICB ({industries.length})</option>
                {industries.map(([ind, cnt]) => (
                  <option key={ind} value={ind}>
                    {ind} ({cnt})
                  </option>
                ))}
              </NativeSelect>

              <NativeSelect
                value={companyType}
                onChange={(e) => {
                  setCompanyType(e.target.value as 'ALL' | CompanyType);
                  setLimit(PAGE_STEP);
                }}
                aria-label="Lọc theo loại hình BCTC"
              >
                {TYPE_FILTERS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </NativeSelect>
            </div>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-5xl flex-1 px-3.5 sm:px-6 py-4 space-y-5">
        {/* Snapshot Meta Bar */}
        {meta && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-card/80 px-3.5 py-2.5 text-xs">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-muted-foreground">
              <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
                <Database className="h-3.5 w-3.5 text-primary" />
                {meta.total_tickers.toLocaleString('vi-VN')} mã niêm yết
              </span>
              <span>•</span>
              <span>Đã nạp BCTC: {meta.success_count.toLocaleString('vi-VN')} mã</span>
              <span>•</span>
              <span>Cập nhật: {formatUpdatedDate(meta.last_updated)}</span>
            </div>
            <a
              href={getParquetDownloadUrl()}
              download="all_bctc.parquet"
              className="inline-flex items-center gap-1.5 rounded-lg border bg-background px-2.5 py-1 text-[11px] font-semibold text-foreground hover:bg-accent transition-colors"
            >
              <Download className="h-3 w-3 text-primary" />
              all_bctc.parquet {meta.parquet_size_bytes ? `(${formatBytes(meta.parquet_size_bytes)})` : ''}
            </a>
          </div>
        )}

        {/* Value Investing & Valuation Entry Banners */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={onNavigateScreener}
            className="group w-full flex items-center justify-between gap-3 rounded-xl border border-primary/25 bg-gradient-to-r from-primary/[0.07] via-card to-emerald-500/[0.05] px-3.5 py-3 text-left shadow-xs transition-all hover:border-primary/50 hover:shadow-sm cursor-pointer"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/12 text-primary">
                <Gem className="h-4.5 w-4.5" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-xs sm:text-sm font-bold tracking-tight group-hover:text-primary transition-colors">
                    Lọc Con hào Kinh tế (13 tiêu chí)
                  </span>
                  <Badge variant="gain" className="text-[10px]">
                    1-10 năm
                  </Badge>
                </div>
                <p className="text-[11px] text-muted-foreground mt-0.5 line-clamp-1">
                  ROIC, ROE, Biên gộp, FCF, Quy tắc 1$, Nợ ròng (TT99/TT200)
                </p>
              </div>
            </div>
            <ChevronRight className="h-4 w-4 shrink-0 text-primary transition-transform group-hover:translate-x-0.5" />
          </button>

          <button
            type="button"
            onClick={onNavigateValuation}
            className="group w-full flex items-center justify-between gap-3 rounded-xl border border-emerald-500/25 bg-gradient-to-r from-emerald-500/[0.07] via-card to-sky-500/[0.05] px-3.5 py-3 text-left shadow-xs transition-all hover:border-emerald-500/50 hover:shadow-sm cursor-pointer"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/12 text-emerald-600 dark:text-emerald-400">
                <Calculator className="h-4.5 w-4.5" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-xs sm:text-sm font-bold tracking-tight group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                    Định Giá Cổ Phiếu (8 Công Cụ)
                  </span>
                  <Badge variant="default" className="text-[10px]">
                    TTM &amp; TT99
                  </Badge>
                </div>
                <p className="text-[11px] text-muted-foreground mt-0.5 line-clamp-1">
                  DCF, DDM, P/E-PEG, P/B-ROE, EV/EBIT, FCF Yield, RNAV, NCAV &amp; Reverse DCF
                </p>
              </div>
            </div>
            <ChevronRight className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400 transition-transform group-hover:translate-x-0.5" />
          </button>
        </div>

        {/* Loading / Error states */}
        {loading && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-20 rounded-xl border bg-card animate-pulse" />
            ))}
          </div>
        )}

        {error && !loading && (
          <Card className="p-5 text-center space-y-2 border-loss/35">
            <p className="text-sm font-semibold text-loss">{error}</p>
            <p className="text-xs text-muted-foreground">
              Hãy đảm bảo file <code>companies.json</code> đã có sẵn trong <code>web/public/data/</code> hoặc biến <code>VITE_DATA_BASE_URL</code>.
            </p>
          </Card>
        )}

        {!loading && !error && (
          <>
            {/* Recently Viewed */}
            {!query && recentItems.length > 0 && (
              <section className="space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  <Clock className="h-3.5 w-3.5" />
                  <span>Vừa xem gần đây</span>
                </div>
                <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
                  {recentItems.map((item) => (
                    <button
                      key={item.ticker}
                      type="button"
                      onClick={() => onSelectTicker(item.ticker)}
                      className="flex shrink-0 items-center gap-2 rounded-xl border bg-card px-3 py-2 text-left hover:border-primary/40 hover:bg-accent/50 transition-colors cursor-pointer"
                    >
                      <span className="font-bold text-sm tracking-tight">{item.ticker}</span>
                      <span
                        className={`rounded border px-1.5 py-0 text-[10px] font-semibold ${
                          EXCHANGE_BADGE_CLASS[item.exchange] || EXCHANGE_BADGE_CLASS.UPCOM
                        }`}
                      >
                        {item.exchange}
                      </span>
                    </button>
                  ))}
                </div>
              </section>
            )}

            {/* Featured Stocks (4 core representatives pinned first) */}
            {!query && exchange === 'ALL' && industry === 'ALL' && companyType === 'ALL' && featuredItems.length > 0 && (
              <section className="space-y-2.5">
                <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  <Sparkles className="h-3.5 w-3.5 text-amber-500" />
                  <span>Mã nổi bật - 4 nhóm ngành BCTC</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
                  {featuredItems.slice(0, 8).map((item) => {
                    const typeMeta = COMPANY_TYPE_META[item.company_type] || COMPANY_TYPE_META.corp;
                    const isSampleLoaded = ['HPG', 'VCB', 'SSI', 'BVH'].includes(item.ticker);
                    return (
                      <button
                        key={item.ticker}
                        type="button"
                        onClick={() => onSelectTicker(item.ticker)}
                        className="group flex flex-col justify-between rounded-xl border bg-card p-3 text-left shadow-xs transition-all hover:border-primary/45 hover:shadow-sm cursor-pointer"
                      >
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="text-sm sm:text-base font-bold tracking-tight group-hover:text-primary transition-colors">
                            {item.ticker}
                          </span>
                          <span
                            className={`rounded border px-1.5 py-0 text-[10px] font-semibold ${
                              EXCHANGE_BADGE_CLASS[item.exchange] || EXCHANGE_BADGE_CLASS.UPCOM
                            }`}
                          >
                            {item.exchange}
                          </span>
                        </div>
                        <p className="mt-1 line-clamp-1 text-xs text-muted-foreground">
                          {item.short_name || item.name}
                        </p>
                        <div className="mt-2 flex items-center justify-between gap-1">
                          <span className={`rounded border px-1.5 py-0.5 text-[10px] font-medium ${typeMeta.badgeClass}`}>
                            {typeMeta.label}
                          </span>
                          {isSampleLoaded && (
                            <span className="inline-flex h-2 w-2 rounded-full bg-gain" title="Sẵn sàng dữ liệu BCTC thật" />
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Full Directory List */}
            <section className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  <Building2 className="h-3.5 w-3.5" />
                  <span>
                    {query ? `Kết quả tìm kiếm (${filtered.length})` : `Danh sách doanh nghiệp (${filtered.length})`}
                  </span>
                </div>
              </div>

              {filtered.length === 0 ? (
                <Card className="p-8 text-center space-y-2">
                  <p className="text-sm font-medium">Không tìm thấy doanh nghiệp phù hợp.</p>
                  <Button type="button" variant="outline" size="sm" onClick={resetFilters}>
                    Xóa bộ lọc
                  </Button>
                </Card>
              ) : (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                    {filtered.slice(0, limit).map((item) => {
                      const typeMeta = COMPANY_TYPE_META[item.company_type] || COMPANY_TYPE_META.corp;
                      return (
                        <button
                          key={item.ticker}
                          type="button"
                          onClick={() => onSelectTicker(item.ticker)}
                          className="group flex items-center justify-between gap-2.5 rounded-xl border bg-card px-3 py-2.5 text-left transition-colors hover:border-primary/40 hover:bg-accent/40 cursor-pointer"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <span className="font-bold text-sm tracking-tight group-hover:text-primary transition-colors">
                                {item.ticker}
                              </span>
                              <span
                                className={`rounded border px-1.5 py-0 text-[10px] font-semibold ${
                                  EXCHANGE_BADGE_CLASS[item.exchange] || EXCHANGE_BADGE_CLASS.UPCOM
                                }`}
                              >
                                {item.exchange}
                              </span>
                              {item.company_type !== 'corp' && (
                                <Badge variant="outline" className={`px-1.5 py-0 text-[10px] ${typeMeta.badgeClass}`}>
                                  {typeMeta.label}
                                </Badge>
                              )}
                            </div>
                            <p className="truncate text-xs text-muted-foreground mt-0.5">{item.name}</p>
                            <p className="truncate text-[11px] text-muted-foreground/75 mt-0.5">
                              {item.industry}
                            </p>
                          </div>
                          <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground/60 group-hover:text-primary transition-colors" />
                        </button>
                      );
                    })}
                  </div>

                  {filtered.length > limit && (
                    <div className="pt-2 text-center">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setLimit((prev) => prev + PAGE_STEP)}
                      >
                        Xem thêm ({filtered.length - limit} mã còn lại)
                      </Button>
                    </div>
                  )}
                </>
              )}
            </section>
          </>
        )}
      </main>

      <footer className="border-t bg-card/50 py-4 px-4 text-center text-[11px] text-muted-foreground">
        Kiến trúc Static Data 0đ • Nguồn dữ liệu VNDirect FINFO v4 / Tùy chọn vnstock v6 • Chỉ phục vụ tham khảo &amp; nghiên cứu.
      </footer>
    </div>
  );
}

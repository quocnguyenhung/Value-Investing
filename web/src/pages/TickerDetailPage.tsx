import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Calculator,
  ChevronsDownUp,
  ChevronsUpDown,
  Download,
  FileSpreadsheet,
  Gem,
  GraduationCap,
  LineChart,
  Search,
  X,
} from 'lucide-react';
import { StatementTable } from '@/components/StatementTable';
import { SummaryCards } from '@/components/SummaryCards';
import { ThemeToggle } from '@/components/ThemeToggle';
import { TickerContextBar } from '@/components/TickerContextBar';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { fetchTickerBCTC } from '@/lib/dataClient';
import { exportStatementToCSV, exportTickerToExcel } from '@/lib/exportExcel';
import {
  COMPANY_TYPE_META,
  EXCHANGE_BADGE_CLASS,
  formatUpdatedDate,
  sortPeriodsAscending,
  STATEMENT_TAB_LABELS,
  UNIT_META,
} from '@/lib/utils';
import type { PeriodType, StatementType, TickerBCTC, UnitMode } from '@/types/bctc';

interface TickerDetailPageProps {
  symbol: string;
  onBack: () => void;
  onSelectTicker: (ticker: string) => void;
  onNavigateScreener: () => void;
  onNavigateValuation: (symbol?: string) => void;
  onNavigateCharts: (symbol?: string) => void;
  onNavigateLearn: () => void;
  onOpenCommandSearch: () => void;
  onLoadedTicker: (symbol: string) => void;
}

const UNIT_OPTIONS: UnitMode[] = ['billion', 'million', 'vnd'];
const TABS: StatementType[] = ['income_statement', 'balance_sheet', 'cash_flow'];

export function TickerDetailPage({
  symbol,
  onBack,
  onSelectTicker,
  onNavigateScreener,
  onNavigateValuation,
  onNavigateCharts,
  onNavigateLearn,
  onOpenCommandSearch,
  onLoadedTicker,
}: TickerDetailPageProps) {
  const [data, setData] = useState<TickerBCTC | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);

  const [periodType, setPeriodType] = useState<PeriodType>('quarterly');
  const [statementTab, setStatementTab] = useState<StatementType>('income_statement');
  const [unit, setUnit] = useState<UnitMode>('billion');
  const [rowQuery, setRowQuery] = useState('');
  const [expandAllSignal, setExpandAllSignal] = useState(0);
  const [collapseAllSignal, setCollapseAllSignal] = useState(0);
  const [isCollapsedMode, setIsCollapsedMode] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    setNotFound(false);
    setRowQuery('');

    fetchTickerBCTC(symbol)
      .then((res) => {
        if (!active) return;
        setData(res);
        if (res.periods.quarterly.length === 0 && res.periods.yearly.length > 0) {
          setPeriodType('yearly');
        } else {
          setPeriodType('quarterly');
        }
        onLoadedTicker(res.meta.ticker);
      })
      .catch((err: unknown) => {
        if (!active) return;
        const msg = err instanceof Error ? err.message : 'Lỗi tải dữ liệu';
        if (msg.startsWith('NOT_FOUND:')) {
          setNotFound(true);
          setError(`Mã ${symbol.toUpperCase()} chưa có file dữ liệu BCTC trong snapshot hiện tại.`);
        } else {
          setError(msg);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [symbol, onLoadedTicker]);

  const activeSummary = useMemo(() => {
    if (!data) return undefined;
    const byType = data.summary.by_period_type?.[periodType];
    if (byType && byType.items && byType.items.length > 0) return byType;
    return data.summary;
  }, [data, periodType]);

  const activePeriods = useMemo(
    () => sortPeriodsAscending(data?.periods[periodType] || []),
    [data, periodType]
  );
  const activeRows = data?.statements[periodType]?.[statementTab] || [];

  const handleToggleCollapse = () => {
    if (isCollapsedMode) {
      setExpandAllSignal((n) => n + 1);
      setIsCollapsedMode(false);
    } else {
      setCollapseAllSignal((n) => n + 1);
      setIsCollapsedMode(true);
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      {/* Compact Sticky Header */}
      <header className="sticky top-0 z-30 border-b bg-background/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-3 sm:px-6 py-2.5">
          <div className="flex items-center gap-2 min-w-0">
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={onBack}
              aria-label="Quay lại danh sách"
              className="shrink-0"
            >
              <ArrowLeft className="h-4.5 w-4.5" />
            </Button>

            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <h1 className="text-base sm:text-lg font-extrabold tracking-tight leading-none">
                  {symbol.toUpperCase()}
                </h1>
                {data && (
                  <>
                    <span
                      className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold leading-none ${
                        EXCHANGE_BADGE_CLASS[data.meta.exchange] || EXCHANGE_BADGE_CLASS.UPCOM
                      }`}
                    >
                      {data.meta.exchange}
                    </span>
                    <span
                      className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold leading-none ${
                        (COMPANY_TYPE_META[data.meta.company_type] || COMPANY_TYPE_META.corp)
                          .badgeClass
                      }`}
                    >
                      {(COMPANY_TYPE_META[data.meta.company_type] || COMPANY_TYPE_META.corp).label}
                    </span>
                    {data.meta.accounting_standard && (
                      <span className="hidden sm:inline-flex rounded border bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground leading-none">
                        {data.meta.accounting_standard}
                      </span>
                    )}
                  </>
                )}
              </div>
              {data && (
                <p className="truncate text-[11px] sm:text-xs text-muted-foreground mt-0.5">
                  {data.meta.name}
                  <span className="hidden sm:inline"> • Cập nhật: {formatUpdatedDate(data.meta.updated_at)}</span>
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onNavigateValuation(symbol)}
              className="h-8 gap-1.5 px-2.5 text-xs"
              title={`Định giá cổ phiếu ${symbol.toUpperCase()} bằng 8 công cụ`}
            >
              <Calculator className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
              <span className="hidden sm:inline">Định giá</span>
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onNavigateCharts(symbol)}
              className="h-8 gap-1.5 px-2.5 text-xs"
              title={`Biểu đồ 13 tiêu chí & định giá lịch sử ${symbol.toUpperCase()}`}
            >
              <LineChart className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" />
              <span className="hidden md:inline">Biểu đồ</span>
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onNavigateScreener}
              className="h-8 gap-1.5 px-2.5 text-xs"
              title="Mở trang Lọc Đầu Tư Giá Trị"
            >
              <Gem className="h-3.5 w-3.5 text-primary" />
              <span className="hidden lg:inline">Lọc Giá Trị</span>
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onNavigateLearn}
              className="h-8 gap-1.5 px-2.5 text-xs"
              title="Mở Học Viện Đầu Tư Giá Trị"
            >
              <GraduationCap className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
              <span className="hidden xl:inline">Học Viện</span>
            </Button>
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              onClick={onOpenCommandSearch}
              aria-label="Tìm nhanh mã khác"
              title="Tìm nhanh (⌘K)"
            >
              <Search className="h-4 w-4" />
            </Button>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-3 sm:px-6 py-3.5 sm:py-5 space-y-3.5 sm:space-y-4">
        <TickerContextBar
          symbol={symbol}
          activeView="bctc"
          onOpenBCTC={onSelectTicker}
          onOpenValuation={(sym) => onNavigateValuation(sym)}
          onOpenCharts={(sym) => onNavigateCharts(sym)}
          onBackToScreener={onNavigateScreener}
        />
        {loading && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-24 rounded-xl border bg-card animate-pulse" />
              ))}
            </div>
            <div className="h-12 rounded-xl border bg-card animate-pulse" />
            <div className="h-[420px] rounded-xl border bg-card animate-pulse" />
          </div>
        )}

        {error && !loading && (
          <Card className="p-6 text-center space-y-3 max-w-xl mx-auto mt-6">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400">
              <AlertCircle className="h-5 w-5" />
            </div>
            <div className="space-y-1">
              <h2 className="text-base font-bold">{error}</h2>
              {notFound && (
                <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                  Ở bản kiểm thử local chỉ tải sẵn 4 mã đại diện (<strong>HPG, VCB, SSI, BVH</strong>).
                  Để lấy dữ liệu cho mã này, hãy chạy:
                </p>
              )}
            </div>
            {notFound && (
              <pre className="rounded-lg bg-muted p-3 text-left text-[11px] sm:text-xs overflow-x-auto">
                <code>{`python scraper/fetch_bctc.py --tickers ${symbol.toUpperCase()}`}</code>
              </pre>
            )}
            <div className="flex flex-wrap justify-center gap-2 pt-1">
              <Button type="button" variant="outline" size="sm" onClick={onBack}>
                Quay lại trang chủ
              </Button>
              <Button type="button" size="sm" onClick={onOpenCommandSearch}>
                Chọn mã khác
              </Button>
            </div>
          </Card>
        )}

        {data && !loading && (
          <>
            {/* Mobile-only metadata row */}
            <div className="flex sm:hidden items-center justify-between text-[11px] text-muted-foreground">
              <span className="truncate">{data.meta.industry_detail || data.meta.industry}</span>
              <span className="shrink-0 ml-2">Cập nhật: {formatUpdatedDate(data.meta.updated_at)}</span>
            </div>

            {/* 4 Summary Cards (2x2 mobile, 4-col desktop) */}
            <SummaryCards summary={activeSummary} unit={unit} />

            {/* Control Bar */}
            <div className="rounded-xl border bg-card p-2.5 sm:p-3 space-y-2.5 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                {/* Period & Unit Toggles */}
                <div className="flex items-center gap-2 flex-wrap">
                  <div className="inline-flex rounded-lg bg-muted p-0.5 text-xs font-semibold">
                    <button
                      type="button"
                      onClick={() => setPeriodType('quarterly')}
                      disabled={data.periods.quarterly.length === 0}
                      className={`rounded-md px-2.5 py-1.5 transition-all cursor-pointer disabled:opacity-40 ${
                        periodType === 'quarterly'
                          ? 'bg-card text-foreground shadow-xs'
                          : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      Quý
                    </button>
                    <button
                      type="button"
                      onClick={() => setPeriodType('yearly')}
                      disabled={data.periods.yearly.length === 0}
                      className={`rounded-md px-2.5 py-1.5 transition-all cursor-pointer disabled:opacity-40 ${
                        periodType === 'yearly'
                          ? 'bg-card text-foreground shadow-xs'
                          : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      Năm
                    </button>
                  </div>

                  <div className="inline-flex rounded-lg bg-muted p-0.5 text-xs font-semibold">
                    {UNIT_OPTIONS.map((u) => (
                      <button
                        key={u}
                        type="button"
                        onClick={() => setUnit(u)}
                        className={`rounded-md px-2.5 py-1.5 transition-all cursor-pointer ${
                          unit === u
                            ? 'bg-card text-foreground shadow-xs'
                            : 'text-muted-foreground hover:text-foreground'
                        }`}
                      >
                        {UNIT_META[u].shortLabel}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Export Actions */}
                <div className="flex items-center gap-1.5">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleToggleCollapse}
                    title={isCollapsedMode ? 'Mở rộng tất cả nhóm' : 'Thu gọn nhóm'}
                    className="h-8 px-2"
                  >
                    {isCollapsedMode ? (
                      <ChevronsUpDown className="h-3.5 w-3.5" />
                    ) : (
                      <ChevronsDownUp className="h-3.5 w-3.5" />
                    )}
                    <span className="hidden md:inline">
                      {isCollapsedMode ? 'Mở nhóm' : 'Thu gọn'}
                    </span>
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => exportStatementToCSV(data, periodType, statementTab, unit)}
                    className="h-8 px-2.5"
                    title="Xuất tab hiện tại ra CSV"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>CSV</span>
                  </Button>
                  <Button
                    type="button"
                    variant="default"
                    size="sm"
                    onClick={() => exportTickerToExcel(data, periodType, unit)}
                    className="h-8 px-2.5"
                    title="Xuất đủ 3 sheet KQKD, CĐKT, LCTT"
                  >
                    <FileSpreadsheet className="h-3.5 w-3.5" />
                    <span>Excel</span>
                  </Button>
                </div>
              </div>

              {/* Filter Line Item Input */}
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                <input
                  type="search"
                  value={rowQuery}
                  onChange={(e) => setRowQuery(e.target.value)}
                  placeholder='Lọc nhanh chỉ tiêu (VD: "hàng tồn kho", "tiền mặt", "lợi nhuận")...'
                  className="h-8.5 w-full rounded-lg border border-input bg-background pl-8.5 pr-8 text-xs sm:text-sm outline-none placeholder:text-muted-foreground focus:ring-2 focus:ring-ring"
                  aria-label="Lọc nhanh chỉ tiêu trong báo cáo"
                />
                {rowQuery && (
                  <button
                    type="button"
                    onClick={() => setRowQuery('')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-muted-foreground hover:bg-accent"
                    aria-label="Xóa lọc chỉ tiêu"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* 3 Statement Tabs: KQKD | CĐKT | LCTT */}
            <Tabs
              value={statementTab}
              onValueChange={(v) => {
                setStatementTab(v as StatementType);
                setIsCollapsedMode(false);
              }}
              className="space-y-2.5"
            >
              <TabsList className="w-full grid grid-cols-3 h-10">
                {TABS.map((t) => (
                  <TabsTrigger key={t} value={t} className="text-xs sm:text-sm">
                    <span>{STATEMENT_TAB_LABELS[t].short}</span>
                    <span className="hidden md:inline ml-1.5 font-normal opacity-75">
                      - {STATEMENT_TAB_LABELS[t].full}
                    </span>
                  </TabsTrigger>
                ))}
              </TabsList>

              {TABS.map((t) => (
                <TabsContent key={t} value={t} className="mt-0">
                  <StatementTable
                    rows={t === statementTab ? activeRows : data.statements[periodType]?.[t] || []}
                    periods={activePeriods}
                    unit={unit}
                    searchQuery={rowQuery}
                    expandAllSignal={expandAllSignal}
                    collapseAllSignal={collapseAllSignal}
                  />
                </TabsContent>
              ))}
            </Tabs>

            <p className="text-[11px] text-muted-foreground text-center pt-1 pb-4">
              Đơn vị hiển thị: <strong>{UNIT_META[unit].label}</strong> • Số gốc lưu trong JSON ở đơn vị VNĐ nguyên bản (unit_scale = 1). Số âm hiển thị màu đỏ.
            </p>
          </>
        )}
      </main>
    </div>
  );
}

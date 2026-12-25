import { useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Building2,
  Calculator,
  CheckCircle2,
  ExternalLink,
  Info,
  LineChart,
  ShieldAlert,
  ShieldCheck,
  Table2,
  X,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  CRITERIA_META,
  CRITERION_GROUPS,
  EXCEPTION_LABELS,
} from '@/lib/valueEngine';
import { cn, EXCHANGE_BADGE_CLASS } from '@/lib/utils';
import type { EvaluatedStock, MetricRating } from '@/types/screener';

interface ScreenerTickerDrawerProps {
  stock: EvaluatedStock | null;
  onClose: () => void;
  onOpenBCTC: (ticker: string) => void;
  onOpenValuation?: (ticker: string) => void;
  onOpenCharts?: (ticker: string) => void;
}

const RATING_STYLE: Record<MetricRating, { label: string; cls: string }> = {
  excellent: {
    label: 'Xuất sắc',
    cls: 'border-emerald-500/35 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300',
  },
  pass: {
    label: 'Đạt chuẩn',
    cls: 'border-sky-500/35 bg-sky-500/12 text-sky-700 dark:text-sky-300',
  },
  watch: {
    label: 'Theo dõi',
    cls: 'border-amber-500/35 bg-amber-500/12 text-amber-700 dark:text-amber-300',
  },
  red_flag: {
    label: 'Cờ đỏ',
    cls: 'border-rose-500/40 bg-rose-500/15 text-rose-700 dark:text-rose-300',
  },
  na: {
    label: 'Thiếu DL',
    cls: 'border-border bg-muted text-muted-foreground',
  },
};

function fmtBillion(val: number | null): string {
  if (val === null || !Number.isFinite(val)) return '-';
  return `${new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 1 }).format(val)} tỷ`;
}

function fmtNum(val: number | null, dec = 1): string {
  if (val === null || !Number.isFinite(val)) return '-';
  return new Intl.NumberFormat('vi-VN', {
    minimumFractionDigits: dec,
    maximumFractionDigits: dec,
  }).format(val);
}

/** Mini bar chart SVG cho chuỗi dữ liệu từng năm (cũ -> mới) */
function MiniYearBars({
  series,
  rating,
  negativeIsGood = false,
}: {
  series: Array<{ year: number; value: number | null }>;
  rating: MetricRating;
  negativeIsGood?: boolean;
}) {
  const valid = series.filter((s) => s.value !== null) as Array<{ year: number; value: number }>;
  if (valid.length === 0) return null;

  const maxAbs = Math.max(...valid.map((s) => Math.abs(s.value)), 0.0001);
  const barColor =
    rating === 'excellent'
      ? 'bg-emerald-500/80'
      : rating === 'pass'
        ? 'bg-sky-500/80'
        : rating === 'red_flag'
          ? 'bg-rose-500/80'
          : 'bg-amber-500/80';

  return (
    <div className="pt-1.5 space-y-1">
      <div className="flex items-end gap-1 h-9">
        {series.map((pt) => {
          const val = pt.value;
          const pct = val === null ? 0 : Math.max(12, Math.round((Math.abs(val) / maxAbs) * 100));
          const isNeg = val !== null && val < 0;
          const colorCls = isNeg
            ? negativeIsGood
              ? 'bg-emerald-500/80'
              : 'bg-rose-500/75'
            : barColor;
          return (
            <div
              key={pt.year}
              className="flex-1 flex flex-col items-center justify-end h-full group/bar"
              title={`${pt.year}: ${val === null ? '-' : fmtNum(val, 1)}`}
            >
              {val === null ? (
                <div className="w-full h-1 rounded-xs bg-muted" />
              ) : (
                <div
                  className={cn('w-full rounded-t-xs transition-opacity', colorCls)}
                  style={{ height: `${pct}%` }}
                />
              )}
            </div>
          );
        })}
      </div>
      <div className="flex items-center justify-between text-[9px] text-muted-foreground tabular-nums">
        <span>{series[0]?.year}</span>
        {series.length > 2 && <span>{series[Math.floor(series.length / 2)]?.year}</span>}
        <span>{series[series.length - 1]?.year}</span>
      </div>
    </div>
  );
}

export function ScreenerTickerDrawer({
  stock,
  onClose,
  onOpenBCTC,
  onOpenValuation,
  onOpenCharts,
}: ScreenerTickerDrawerProps) {
  const [showRawTable, setShowRawTable] = useState(false);

  if (!stock) return null;

  const { raw, extra, exceptionType, metrics } = stock;
  const redFlags = CRITERIA_META.map((m) => ({
    meta: m,
    eval: metrics[m.id],
  })).filter((x) => x.eval.rating === 'red_flag');

  const excMeta = EXCEPTION_LABELS[exceptionType];

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/55 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="relative flex h-full w-full max-w-2xl flex-col bg-background shadow-2xl border-l overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Sticky Drawer Header */}
        <div className="flex items-start justify-between gap-3 border-b bg-card px-4 sm:px-5 py-3.5">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-lg sm:text-xl font-extrabold tracking-tight">{raw.t}</h2>
              <span
                className={cn(
                  'rounded border px-1.5 py-0.5 text-[10px] font-semibold',
                  EXCHANGE_BADGE_CLASS[raw.ex] || EXCHANGE_BADGE_CLASS.UPCOM
                )}
              >
                {raw.ex}
              </span>
              <Badge variant="outline" className="text-[10px]">
                {stock.availableYears} năm BCTC ({raw.y[raw.y.length - 1]}-{raw.y[0]})
              </Badge>
              {exceptionType !== 'none' && (
                <Badge variant="outline" className={cn('text-[10px]', excMeta.badgeClass)}>
                  {excMeta.short}
                </Badge>
              )}
            </div>
            <p className="text-xs sm:text-sm text-muted-foreground mt-0.5 truncate">{raw.fn}</p>
            <p className="text-[11px] text-muted-foreground/80 truncate">
              {raw.ind}
              {raw.indd && raw.indd !== raw.ind ? ` • ${raw.indd}` : ''}
            </p>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {onOpenValuation && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onOpenValuation(raw.t)}
                className="h-8 gap-1 text-xs"
              >
                <Calculator className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>Định giá</span>
              </Button>
            )}
            {onOpenCharts && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onOpenCharts(raw.t)}
                className="h-8 gap-1 text-xs"
              >
                <LineChart className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" />
                <span className="hidden sm:inline">Biểu đồ</span>
              </Button>
            )}
            <Button
              type="button"
              size="sm"
              onClick={() => onOpenBCTC(raw.t)}
              className="h-8 gap-1 text-xs"
            >
              <span>Xem BCTC</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={onClose}
              aria-label="Đóng bảng điểm"
            >
              <X className="h-4.5 w-4.5" />
            </Button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-5 py-4 space-y-4">
          {/* Score + Key Scale Snapshot */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="rounded-xl border bg-card p-3">
              <div className="text-[11px] font-medium text-muted-foreground">Điểm Con Hào</div>
              <div className="mt-1 flex items-baseline gap-1.5">
                <span
                  className={cn(
                    'text-2xl font-extrabold tabular-nums',
                    stock.moatScore >= 75
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : stock.moatScore >= 55
                        ? 'text-sky-600 dark:text-sky-400'
                        : 'text-rose-600 dark:text-rose-400'
                  )}
                >
                  {stock.moatScore}
                </span>
                <span className="text-xs text-muted-foreground">/100</span>
              </div>
              <div className="mt-1 text-[10px] text-muted-foreground">
                ★{stock.excellentCount} • ✓{stock.passCount} • ⚑{stock.redFlagCount}
              </div>
            </div>

            <div className="rounded-xl border bg-card p-3">
              <div className="text-[11px] font-medium text-muted-foreground">Vốn hóa hiện tại</div>
              <div className="mt-1 text-sm sm:text-base font-bold tabular-nums">
                {fmtBillion(extra.latestMarketCapB)}
              </div>
              <div className="mt-1 text-[10px] text-muted-foreground">
                VCSH: {fmtBillion(extra.latestEquityB)}
              </div>
            </div>

            <div className="rounded-xl border bg-card p-3">
              <div className="text-[11px] font-medium text-muted-foreground">
                Doanh thu ({extra.latestYear})
              </div>
              <div className="mt-1 text-sm sm:text-base font-bold tabular-nums">
                {fmtBillion(extra.latestRevenueB)}
              </div>
              <div className="mt-1 text-[10px] text-muted-foreground">
                LNST mẹ: {fmtBillion(extra.latestNetProfitB)}
              </div>
            </div>

            <div className="rounded-xl border bg-card p-3">
              <div className="text-[11px] font-medium text-muted-foreground">Nợ vay ròng</div>
              <div
                className={cn(
                  'mt-1 text-sm sm:text-base font-bold tabular-nums',
                  extra.isNetCash ? 'text-emerald-600 dark:text-emerald-400' : 'text-foreground'
                )}
              >
                {fmtBillion(extra.latestNetDebtB)}
              </div>
              <div className="mt-1 text-[10px] text-muted-foreground">
                {extra.isNetCash ? 'Net Cash (Tiền > Nợ)' : `Nợ/VCSH: ${fmtNum(extra.debtToEquityLatest, 2)}×`}
              </div>
            </div>
          </div>

          {/* Cầu nối Định giá, Thanh khoản, Cổ tức & Pha loãng */}
          <div className="rounded-xl border border-primary/25 bg-primary/[0.03] p-3 grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs tabular-nums">
            <div>
              <div className="text-[10px] text-muted-foreground">P/E • P/B • EV/EBIT</div>
              <div className="font-bold mt-0.5">
                {extra.peTtm !== null ? `${fmtNum(extra.peTtm, 1)}×` : '-'} /{' '}
                {extra.pbLatest !== null ? `${fmtNum(extra.pbLatest, 2)}×` : '-'} /{' '}
                {extra.isEvNegative
                  ? 'EV≤0'
                  : extra.evEbitTtm !== null
                    ? `${fmtNum(extra.evEbitTtm, 1)}×`
                    : '-'}
              </div>
            </div>
            <div>
              <div className="text-[10px] text-muted-foreground">FCF Yield • Cổ tức</div>
              <div className="font-bold mt-0.5">
                {extra.fcfYieldPct !== null ? `${fmtNum(extra.fcfYieldPct, 1)}%` : '-'} •{' '}
                {extra.divYieldPct !== null ? `${fmtNum(extra.divYieldPct, 1)}%` : '-'}
                {extra.divConsecutiveYears > 0 ? ` (${extra.divConsecutiveYears}N)` : ''}
              </div>
            </div>
            <div>
              <div className="text-[10px] text-muted-foreground">Thanh khoản TB 20P</div>
              <div
                className={cn(
                  'font-bold mt-0.5',
                  extra.adtv20B !== null && extra.adtv20B < 0.2
                    ? 'text-amber-600 dark:text-amber-400'
                    : ''
                )}
              >
                {extra.adtv20B !== null ? `${fmtNum(extra.adtv20B, 2)} tỷ/P` : '-'}
              </div>
            </div>
            <div>
              <div className="text-[10px] text-muted-foreground">CAGR LN • Pha loãng 5N</div>
              <div className="font-bold mt-0.5">
                {extra.npmCagrPct !== null
                  ? `${extra.npmCagrPct >= 0 ? '+' : ''}${fmtNum(extra.npmCagrPct, 1)}%`
                  : '-'}{' '}
                /{' '}
                <span
                  className={
                    extra.shareDilutionCagrPct !== null && extra.shareDilutionCagrPct > 15
                      ? 'text-rose-600 dark:text-rose-400'
                      : ''
                  }
                >
                  {extra.shareDilutionCagrPct !== null
                    ? `+${fmtNum(extra.shareDilutionCagrPct, 1)}%`
                    : '-'}
                </span>
              </div>
            </div>
            {(extra.priceToNnwc !== null || extra.cccDays !== null || extra.oneDollarEquityIssuedB !== null) && (
              <div className="col-span-2 sm:col-span-4 flex flex-wrap gap-x-4 gap-y-1 pt-1.5 border-t border-border/50 text-[11px] text-muted-foreground">
                {extra.priceToNnwc !== null && (
                  <span>
                    Giá/NNWC (Klarman): <strong className="text-foreground">{fmtNum(extra.priceToNnwc, 2)}×</strong>
                  </span>
                )}
                {extra.cccDays !== null && (
                  <span>
                    Chu kỳ tiền mặt (CCC): <strong className="text-foreground">{extra.cccDays} ngày</strong>
                  </span>
                )}
                {extra.oneDollarEquityIssuedB !== null && (
                  <span>
                    Đã trừ phát hành CP (Mã 31):{' '}
                    <strong className="text-foreground">{fmtBillion(extra.oneDollarEquityIssuedB)}</strong>
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Industry Exception Notice */}
          {exceptionType !== 'none' && (
            <div className={cn('rounded-xl border p-3 text-xs space-y-1.5', excMeta.badgeClass)}>
              <div className="flex items-center gap-1.5 font-bold">
                <Info className="h-4 w-4 shrink-0" />
                <span>{excMeta.label}</span>
              </div>
              <p className="leading-relaxed opacity-90">{excMeta.guidance}</p>
              {exceptionType === 'real_estate_construction' && (
                <div className="flex flex-wrap gap-3 pt-1 font-semibold">
                  <span>
                    Người mua trả tiền trước (Mã 312): {fmtBillion(extra.buyerPrepaymentB)}
                  </span>
                  {extra.buyerPrepaymentToRev !== null && (
                    <span>
                      Mã 312 / Doanh thu: {fmtNum(extra.buyerPrepaymentToRev, 1)}%
                    </span>
                  )}
                </div>
              )}
              {exceptionType === 'retail_distribution' && (
                <div className="flex flex-wrap gap-3 pt-1 font-semibold">
                  <span>
                    Vòng quay Hàng tồn kho: {fmtNum(extra.inventoryTurnover, 2)} vòng/năm
                  </span>
                  <span>ROIC: {metrics.roic.displayValue}</span>
                  <span>CFO/LNST: {metrics.cfo_to_ni.displayValue}</span>
                </div>
              )}
            </div>
          )}

          {/* Red Flags Summary */}
          {redFlags.length > 0 ? (
            <div className="rounded-xl border border-rose-500/35 bg-rose-500/8 p-3 space-y-1.5">
              <div className="flex items-center gap-1.5 text-xs font-bold text-rose-700 dark:text-rose-300">
                <ShieldAlert className="h-4 w-4 shrink-0" />
                <span>Phát hiện {redFlags.length} Cờ đỏ cần lưu ý</span>
              </div>
              <ul className="space-y-1 text-xs text-rose-700/90 dark:text-rose-300/90 list-disc pl-4">
                {redFlags.map(({ meta, eval: ev }) => (
                  <li key={meta.id}>
                    <strong>{meta.shortName} ({ev.yearsUsed}N):</strong>{' '}
                    {ev.redFlagReason || ev.displayValue}
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/8 p-3 flex items-center gap-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
              <ShieldCheck className="h-4 w-4 shrink-0" />
              <span>Không phát hiện Cờ đỏ nào trong các khung thời gian đang chọn!</span>
            </div>
          )}

          {/* 4 Groups x 13 Criteria Cards */}
          {CRITERION_GROUPS.map((group) => {
            const groupItems = CRITERIA_META.filter((m) => m.group === group.id);
            return (
              <section key={group.id} className="space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
                    {group.badge}: {group.title}
                  </h3>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {groupItems.map((meta, idx) => {
                    const ev = metrics[meta.id];
                    const rStyle = RATING_STYLE[ev.rating];
                    const spanFull =
                      groupItems.length % 2 === 1 && idx === groupItems.length - 1;
                    return (
                      <div
                        key={meta.id}
                        className={cn(
                          'rounded-xl border bg-card p-3 flex flex-col justify-between space-y-2',
                          spanFull && 'sm:col-span-2'
                        )}
                      >
                        <div className="space-y-1">
                          <div className="flex items-start justify-between gap-2">
                            <span className="text-xs font-semibold leading-snug">
                              {meta.order}. {meta.shortName}
                            </span>
                            <span
                              className={cn(
                                'shrink-0 rounded border px-1.5 py-0.5 text-[10px] font-semibold',
                                rStyle.cls
                              )}
                            >
                              {rStyle.label}
                            </span>
                          </div>
                          <div className="flex items-baseline justify-between gap-2">
                            <span className="text-lg font-extrabold tabular-nums tracking-tight">
                              {ev.displayValue}
                            </span>
                            <span className="text-[10px] text-muted-foreground tabular-nums">
                              {ev.yearsUsed}N ({ev.yearRangeLabel})
                            </span>
                          </div>

                          {/* Extra metric-specific detail line */}
                          {meta.id === 'ar_inv_vs_rev' && (
                            <p className="text-[11px] text-muted-foreground">
                              PT/DT: {fmtNum(extra.arToRevLatest, 1)}% • HTK/DT:{' '}
                              {fmtNum(extra.invToRevLatest, 1)}%
                              {extra.arInvRatioChangePp !== null &&
                                ` • Δ ${extra.arInvRatioChangePp >= 0 ? '+' : ''}${fmtNum(extra.arInvRatioChangePp, 1)} đ%`}
                            </p>
                          )}
                          {meta.id === 'gross_margin' && extra.grossMarginSpreadPp !== null && (
                            <p className="text-[11px] text-muted-foreground">
                              Biên độ dao động: ±{fmtNum(extra.grossMarginSpreadPp, 1)} đ%
                              {ev.exceptionApplied ? ' • Ngoại lệ Bán lẻ' : ''}
                            </p>
                          )}
                          {meta.id === 'interest_to_ebit' && (
                            <p className="text-[11px] text-muted-foreground">
                              {extra.icr !== null
                                ? `Thanh toán lãi vay (ICR): ${fmtNum(extra.icr, 1)}×`
                                : 'Gần như không có chi phí lãi vay'}
                            </p>
                          )}
                          {meta.id === 'net_margin' && (
                            <p className="text-[11px] text-muted-foreground">
                              LN lõi: {fmtNum(extra.coreProfitRatio, 1)}% • DTTC/LNTT:{' '}
                              {fmtNum(extra.finIncomeToEbt, 1)}%
                            </p>
                          )}
                          {meta.id === 'fcf_to_ni' && (
                            <p className="text-[11px] text-muted-foreground">
                              ΣFCF: {fmtBillion(extra.fcfSumB)} • Owner Earnings/LNST:{' '}
                              {fmtNum(extra.ownerEarningsToNi, 0)}%
                            </p>
                          )}
                          {meta.id === 'roe_safe' && (
                            <p className="text-[11px] text-muted-foreground">
                              Nợ/VCSH: {fmtNum(extra.debtToEquityLatest, 2)}× • RONTA:{' '}
                              {fmtNum(extra.rontaAvg, 1)}%
                            </p>
                          )}
                          {meta.id === 'one_dollar' && (
                            <p className="text-[11px] text-muted-foreground">
                              {extra.oneDollarDeltaMcB !== null && extra.oneDollarRetainedB !== null
                                ? `ΔVH: ${fmtBillion(extra.oneDollarDeltaMcB)} / Giữ lại: ${fmtBillion(extra.oneDollarRetainedB)}`
                                : 'Chưa đủ dữ liệu vốn hóa đầu/cuối kỳ'}
                            </p>
                          )}
                          {ev.note && (
                            <p className="text-[10px] text-amber-600 dark:text-amber-400 flex items-center gap-1">
                              <AlertTriangle className="h-3 w-3 shrink-0" />
                              <span>{ev.note}</span>
                            </p>
                          )}
                        </div>

                        <MiniYearBars
                          series={ev.series}
                          rating={ev.rating}
                          negativeIsGood={meta.id === 'net_debt_years'}
                        />
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}

          {/* Toggleable Raw Multi-Year Financial Summary Table */}
          <div className="rounded-xl border bg-card overflow-hidden">
            <button
              type="button"
              onClick={() => setShowRawTable((v) => !v)}
              className="w-full flex items-center justify-between px-3.5 py-2.5 text-xs font-bold hover:bg-accent/50 transition-colors cursor-pointer"
            >
              <span className="inline-flex items-center gap-2">
                <Table2 className="h-4 w-4 text-primary" />
                <span>Số liệu gốc theo từng năm (Tỷ VNĐ)</span>
              </span>
              <span className="text-primary">{showRawTable ? 'Thu gọn' : 'Mở rộng'}</span>
            </button>
            {showRawTable && (() => {
              const yearsAsc = raw.y
                .map((yr, idx) => ({ yr, idx }))
                .sort((a, b) => a.yr - b.yr);
              return (
              <div className="overflow-x-auto border-t bctc-scroll">
                <table className="w-full text-xs tabular-nums">
                  <thead>
                    <tr className="border-b bg-muted/50 text-muted-foreground">
                      <th className="sticky left-0 bg-muted/95 px-3 py-2 text-left font-semibold min-w-[140px]">
                        Chỉ tiêu (Tỷ)
                      </th>
                      {yearsAsc.map(({ yr }) => (
                        <th key={yr} className="px-2.5 py-2 text-right font-semibold">
                          {yr}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {[
                      { label: 'Doanh thu thuần (10)', arr: yearsAsc.map(({ idx }) => raw.f.rev[idx]) },
                      { label: 'Lợi nhuận gộp (20)', arr: yearsAsc.map(({ idx }) => raw.f.gp[idx]) },
                      { label: 'LNST công ty mẹ (61)', arr: yearsAsc.map(({ idx }) => raw.f.npm[idx]) },
                      { label: 'CFO (LCTT 20)', arr: yearsAsc.map(({ idx }) => raw.f.cfo[idx]) },
                      { label: 'CapEx (|LCTT 21|)', arr: yearsAsc.map(({ idx }) => raw.f.cap[idx]) },
                      { label: 'Cổ tức tiền mặt (36)', arr: yearsAsc.map(({ idx }) => raw.f.div[idx]) },
                      { label: 'Vốn chủ sở hữu (400)', arr: yearsAsc.map(({ idx }) => raw.f.eq[idx]) },
                      {
                        label: 'Tổng nợ vay (320+338)',
                        arr: yearsAsc.map(({ idx }) =>
                          raw.f.sd[idx] === null && raw.f.ld[idx] === null
                            ? null
                            : (raw.f.sd[idx] ?? 0) + (raw.f.ld[idx] ?? 0)
                        ),
                      },
                      {
                        label: 'Tiền & Tiền gửi (110+123)',
                        arr: yearsAsc.map(({ idx }) =>
                          raw.f.c[idx] === null && raw.f.htm[idx] === null
                            ? null
                            : (raw.f.c[idx] ?? 0) + (raw.f.htm[idx] ?? 0)
                        ),
                      },
                      {
                        label: 'Vốn hóa cuối năm',
                        arr: yearsAsc.map(({ yr }) => raw.mc?.[String(yr)] ?? null),
                      },
                    ].map((row) => (
                      <tr key={row.label} className="border-b border-border/50 last:border-0">
                        <td className="sticky left-0 bg-card px-3 py-1.5 font-medium text-foreground">
                          {row.label}
                        </td>
                        {row.arr.map((v, idx) => (
                          <td
                            key={idx}
                            className={cn(
                              'px-2.5 py-1.5 text-right whitespace-nowrap',
                              v !== null && v < 0 ? 'text-loss' : 'text-foreground'
                            )}
                          >
                            {v === null ? '-' : fmtNum(v / 1000, 1)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              );
            })()}
          </div>
        </div>

        {/* Sticky Bottom CTA */}
        <div className="border-t bg-card px-4 sm:px-5 py-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground min-w-0">
            <Building2 className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">
              Nhấn &ldquo;Mở BCTC đầy đủ&rdquo; để xem chi tiết từng quý/năm
            </span>
          </div>
          <Button type="button" size="sm" onClick={() => onOpenBCTC(raw.t)} className="shrink-0">
            <span>Mở BCTC đầy đủ</span>
            <ArrowUpRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}

export function ReferenceCheatSheetModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 backdrop-blur-xs p-3 sm:p-6"
      onClick={onClose}
    >
      <div
        className="flex max-h-[88vh] w-full max-w-4xl flex-col rounded-2xl border bg-background shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b bg-card px-4 sm:px-5 py-3.5">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4.5 w-4.5 text-primary" />
            <h2 className="text-sm sm:text-base font-bold">
              Bảng tra cứu nhanh chuẩn lọc Con hào Kinh tế (TT99/2025 &amp; TT200)
            </h2>
          </div>
          <Button type="button" variant="ghost" size="icon-sm" onClick={onClose}>
            <X className="h-4.5 w-4.5" />
          </Button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          <div className="overflow-x-auto rounded-xl border">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b bg-muted/60 text-left text-muted-foreground">
                  <th className="px-3 py-2 font-semibold">Chỉ tiêu</th>
                  <th className="px-3 py-2 font-semibold">Công thức (TT99/2025 &amp; TT200)</th>
                  <th className="px-3 py-2 font-semibold text-emerald-700 dark:text-emerald-300">
                    Xuất sắc
                  </th>
                  <th className="px-3 py-2 font-semibold text-sky-700 dark:text-sky-300">
                    Đạt chuẩn
                  </th>
                  <th className="px-3 py-2 font-semibold text-rose-700 dark:text-rose-300">
                    Cờ đỏ
                  </th>
                  <th className="px-3 py-2 font-semibold">Khung chuẩn</th>
                </tr>
              </thead>
              <tbody>
                {CRITERIA_META.map((m) => (
                  <tr key={m.id} className="border-b border-border/50 last:border-0">
                    <td className="px-3 py-2 font-semibold whitespace-nowrap">
                      {m.order}. {m.shortName}
                    </td>
                    <td className="px-3 py-2 text-muted-foreground">{m.tt200Formula}</td>
                    <td className="px-3 py-2 text-emerald-700 dark:text-emerald-300 font-medium">
                      {m.excellentLabel}
                    </td>
                    <td className="px-3 py-2 font-medium">{m.passLabel}</td>
                    <td className="px-3 py-2 text-rose-700 dark:text-rose-300 font-medium">
                      {m.redFlagLabel}
                    </td>
                    <td className="px-3 py-2 whitespace-nowrap text-muted-foreground">
                      {m.recommendedHorizonLabel}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
              Ba ngoại lệ ngành không áp dụng máy móc bộ chỉ số TT200
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-xs">
              {(['financial', 'real_estate_construction', 'retail_distribution'] as const).map(
                (key) => {
                  const info = EXCEPTION_LABELS[key];
                  return (
                    <div key={key} className={cn('rounded-xl border p-3 space-y-1', info.badgeClass)}>
                      <div className="font-bold">{info.label}</div>
                      <p className="leading-relaxed opacity-90">{info.guidance}</p>
                    </div>
                  );
                }
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertCircle,
  BarChart3,
  Calculator,
  Check,
  Gem,
  GraduationCap,
  Info,
  LineChart,
  RotateCcw,
  Search,
  Star,
  TrendingUp,
  X,
} from 'lucide-react';
import { ThemeToggle } from '@/components/ThemeToggle';
import { TickerContextBar } from '@/components/TickerContextBar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { fetchValuationData, fetchValueScreener } from '@/lib/dataClient';
import {
  buildHistoricalAnalysis,
  createDefaultHistoricalConfig,
  HISTORICAL_METHOD_META,
  type HistoricalMethodId,
  type HistoricalValuationConfig,
  type YearlyCorePoint,
} from '@/lib/historicalValuationEngine';
import {
  loadLastActiveSymbol,
  loadWatchlist,
  saveLastActiveSymbol,
  toggleWatchlistTicker,
} from '@/lib/storage';
import { cn, EXCHANGE_BADGE_CLASS, stripAccents } from '@/lib/utils';
import {
  CRITERIA_META,
  CRITERION_GROUPS,
  evaluateStock,
  EXCEPTION_LABELS,
} from '@/lib/valueEngine';
import type {
  CriterionEvaluation,
  CriterionGroupId,
  CriterionId,
  CriterionMeta,
  HorizonYears,
  MetricRating,
  ScreenerDataset,
} from '@/types/screener';
import type { ValuationDataset } from '@/types/valuation';

interface HistoricalChartsPageProps {
  initialSymbol?: string | null;
  onNavigateHome: () => void;
  onNavigateScreener: () => void;
  onNavigateValuation: (symbol?: string) => void;
  onNavigateLearn: () => void;
  onSelectTicker: (ticker: string) => void;
  onChangeSymbolUrl: (ticker: string) => void;
  onOpenCommandSearch: () => void;
}

const QUICK_TICKERS = ['BMP', 'FPT', 'HPG', 'MWG', 'VNM', 'VCB', 'DGC', 'QNS'];

const RATING_BADGE: Record<MetricRating, { label: string; cls: string }> = {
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
    cls: 'border-rose-500/40 bg-rose-500/12 text-rose-700 dark:text-rose-300',
  },
  na: {
    label: 'Thiếu DL',
    cls: 'border-border bg-muted text-muted-foreground',
  },
};

function fmtN(v: number | null | undefined, dec = 1): string {
  if (v === null || v === undefined || !Number.isFinite(v)) return '-';
  return new Intl.NumberFormat('vi-VN', {
    minimumFractionDigits: dec,
    maximumFractionDigits: dec,
  }).format(v);
}

function fmtBillion(v: number | null | undefined, dec = 0): string {
  if (v === null || v === undefined || !Number.isFinite(v)) return '-';
  if (Math.abs(v) >= 10000) {
    return `${fmtN(v / 1000, 1)}N tỷ`;
  }
  return `${fmtN(v, dec)} tỷ`;
}

function fmtVnd(v: number | null | undefined): string {
  if (v === null || v === undefined || !Number.isFinite(v)) return '-';
  return `${new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 0 }).format(Math.round(v))}đ`;
}

// =========================================================================
// BIỂU ĐỒ NỀN TẢNG: DOANH THU - LNST MẸ - CFO - FCF TỪNG NĂM (SVG)
// =========================================================================

function CoreBusinessBarsChart({ series }: { series: YearlyCorePoint[] }) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const pts = series.filter((s) => s.revB !== null || s.npmB !== null);
  if (pts.length === 0) return null;

  const W = 740;
  const H = 230;
  const padL = 54;
  const padR = 16;
  const padT = 18;
  const padB = 30;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const allVals = pts.flatMap((p) =>
    [p.revB, p.npmB, p.cfoB, p.fcfB].filter((x): x is number => x !== null && Number.isFinite(x))
  );
  const rawMax = Math.max(...allVals, 1);
  const rawMin = Math.min(...allVals, 0);
  const span = Math.max(1, rawMax - rawMin);
  const yPos = (v: number) => padT + plotH - ((v - rawMin) / span) * plotH;
  const zeroY = yPos(0);

  const groupW = plotW / pts.length;
  const barW = Math.max(4, Math.min(14, (groupW - 10) / 4));
  const activePt = hoveredIdx !== null ? pts[hoveredIdx] : pts[pts.length - 1];

  return (
    <section className="rounded-2xl border bg-card p-4 sm:p-5 shadow-xs space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm sm:text-base font-bold tracking-tight">
            Động cơ Kinh doanh qua các năm (Doanh thu - LNST - CFO - FCF)
          </h2>
          <p className="text-xs text-muted-foreground">
            Di chuột vào từng năm để đối chiếu tăng trưởng lợi nhuận với tiền mặt thật (đơn vị: Tỷ VNĐ).
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-[11px]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-slate-400/75" /> Doanh thu
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-sky-500" /> LNST mẹ
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-emerald-500" /> CFO
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-violet-500" /> FCF
          </span>
        </div>
      </div>

      {/* Interactive Year Readout Bar */}
      {activePt && (
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 rounded-xl border bg-muted/35 px-3 py-2 text-xs tabular-nums">
          <div>
            <div className="text-[10px] text-muted-foreground">Năm đang xem</div>
            <div className="font-extrabold text-primary">{activePt.year}</div>
          </div>
          <div>
            <div className="text-[10px] text-muted-foreground">Doanh thu thuần</div>
            <div className="font-bold">{fmtBillion(activePt.revB, 1)}</div>
          </div>
          <div>
            <div className="text-[10px] text-muted-foreground">LNST công ty mẹ</div>
            <div className="font-bold text-sky-600 dark:text-sky-400">
              {fmtBillion(activePt.npmB, 1)}
            </div>
          </div>
          <div>
            <div className="text-[10px] text-muted-foreground">Dòng tiền HĐKD (CFO)</div>
            <div className="font-bold text-emerald-600 dark:text-emerald-400">
              {fmtBillion(activePt.cfoB, 1)}
            </div>
          </div>
          <div>
            <div className="text-[10px] text-muted-foreground">Dòng tiền tự do (FCF)</div>
            <div className="font-bold text-violet-600 dark:text-violet-400">
              {fmtBillion(activePt.fcfB, 1)}
            </div>
          </div>
        </div>
      )}

      <div className="w-full overflow-x-auto">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full min-w-[520px] h-auto select-none">
          {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
            const v = rawMin + frac * span;
            const y = yPos(v);
            return (
              <g key={frac}>
                <line
                  x1={padL}
                  x2={padL + plotW}
                  y1={y}
                  y2={y}
                  className="stroke-border/60"
                  strokeWidth={1}
                />
                <text
                  x={padL - 6}
                  y={y + 3}
                  textAnchor="end"
                  className="fill-muted-foreground text-[10px] tabular-nums"
                >
                  {Math.abs(v) >= 1000 ? `${fmtN(v / 1000, 1)}N` : fmtN(v, 0)}
                </text>
              </g>
            );
          })}
          <line
            x1={padL}
            x2={padL + plotW}
            y1={zeroY}
            y2={zeroY}
            className="stroke-foreground/35"
            strokeWidth={1.2}
          />

          {pts.map((pt, idx) => {
            const cx = padL + idx * groupW + groupW / 2;
            const startX = cx - barW * 2;
            const items = [
              { val: pt.revB, cls: 'fill-slate-400/75 dark:fill-slate-500/75' },
              { val: pt.npmB, cls: 'fill-sky-500/85' },
              { val: pt.cfoB, cls: 'fill-emerald-500/85' },
              { val: pt.fcfB, cls: 'fill-violet-500/85' },
            ];
            const isActive = hoveredIdx === idx;
            return (
              <g
                key={pt.year}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                className="cursor-pointer"
              >
                <rect
                  x={padL + idx * groupW + 1}
                  y={padT}
                  width={Math.max(4, groupW - 2)}
                  height={plotH}
                  className={isActive ? 'fill-primary/[0.06]' : 'fill-transparent'}
                  rx={4}
                />
                {items.map((bar, bIdx) => {
                  if (bar.val === null) return null;
                  const yTop = bar.val >= 0 ? yPos(bar.val) : zeroY;
                  const h = Math.max(1.5, Math.abs(yPos(bar.val) - zeroY));
                  return (
                    <rect
                      key={bIdx}
                      x={startX + bIdx * barW}
                      y={yTop}
                      width={Math.max(2, barW - 1)}
                      height={h}
                      rx={2}
                      className={bar.cls}
                    />
                  );
                })}
                <text
                  x={cx}
                  y={H - 8}
                  textAnchor="middle"
                  className={cn(
                    'text-[10px] tabular-nums',
                    isActive ? 'fill-primary font-bold' : 'fill-muted-foreground'
                  )}
                >
                  {pt.year}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </section>
  );
}

// =========================================================================
// BIỂU ĐỒ TỪNG TIÊU CHÍ TRONG 13 TIÊU CHÍ (KÈM ĐƯỜNG NGƯỠNG CHUẨN)
// =========================================================================

function SingleCriterionYearChart({
  meta,
  ev,
}: {
  meta: CriterionMeta;
  ev: CriterionEvaluation;
}) {
  const validPts = ev.series.filter((p) => p.value !== null) as Array<{
    year: number;
    value: number;
  }>;
  const rBadge = RATING_BADGE[ev.rating];

  const W = 440;
  const H = 162;
  const padL = 42;
  const padR = 14;
  const padT = 18;
  const padB = 24;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  // Không vẽ đường ngưỡng quá xa làm bẹp biểu đồ (như Quy tắc 1$ hiển thị vốn hóa)
  const showThresholds = meta.id !== 'one_dollar' && meta.id !== 'ar_inv_vs_rev';
  const allVals = validPts.map((p) => p.value);
  const thrCandidates = showThresholds
    ? [meta.excellentThreshold, meta.passThreshold, meta.redFlagThreshold]
    : [];

  const maxData = allVals.length > 0 ? Math.max(...allVals) : 10;
  const minData = allVals.length > 0 ? Math.min(...allVals, 0) : 0;
  // Chỉ mở rộng trục Y cho đường ngưỡng nằm gần dải dữ liệu (<= 2.2x)
  const nearThrs = thrCandidates.filter(
    (t) => t >= minData - Math.abs(maxData - minData) * 0.5 && t <= Math.max(maxData * 1.8, 25)
  );
  const maxVal = Math.max(maxData, ...nearThrs, 1) * 1.12;
  const minVal = Math.min(minData, ...nearThrs, 0) - (minData < 0 ? Math.abs(minData) * 0.12 : 0);
  const span = Math.max(0.5, maxVal - minVal);
  const yPos = (v: number) => padT + plotH - ((v - minVal) / span) * plotH;
  const zeroY = yPos(0);

  const n = Math.max(1, ev.series.length);
  const stepX = plotW / n;
  const cxAt = (idx: number) => padL + idx * stepX + stepX / 2;

  const isLineChart =
    meta.id === 'gross_margin' ||
    meta.id === 'net_margin' ||
    meta.id === 'roic' ||
    meta.id === 'roe_safe' ||
    meta.id === 'sga_to_gp';

  const linePath = ev.series
    .map((pt, i) =>
      pt.value !== null ? { x: cxAt(i), y: yPos(pt.value) } : null
    )
    .reduce<string>((acc, pt) => {
      if (!pt) return acc;
      return acc ? `${acc} L ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}` : `M ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`;
    }, '');

  const unitSuffix =
    meta.id === 'one_dollar'
      ? 'tỷ'
      : meta.id === 'ar_inv_vs_rev'
        ? '%DT'
        : meta.unit === 'năm'
          ? 'N'
          : meta.unit;

  return (
    <div className="rounded-xl border bg-card p-3.5 shadow-2xs flex flex-col justify-between gap-2">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="inline-flex h-5 min-w-5 items-center justify-center rounded bg-muted px-1 text-[10px] font-bold text-muted-foreground tabular-nums">
              {meta.order}
            </span>
            <h3 className="text-xs sm:text-[13px] font-bold text-foreground truncate">
              {meta.name}
            </h3>
          </div>
          <p className="text-[10.5px] text-muted-foreground mt-0.5 truncate">
            {meta.id === 'one_dollar'
              ? 'Vốn hóa cuối mỗi năm (Tỷ VNĐ) - Tỷ số tổng ' + ev.displayValue
              : meta.id === 'ar_inv_vs_rev'
                ? 'Tỷ trọng (Phải thu + HTK) / Doanh thu từng năm (%)'
                : meta.tt200Formula}
          </p>
        </div>

        <div className="text-right shrink-0">
          <div className="text-sm font-extrabold tabular-nums text-foreground">
            {ev.displayValue}
          </div>
          <span className={cn('inline-block rounded border px-1.5 py-0 text-[9.5px] font-bold', rBadge.cls)}>
            {rBadge.label}
          </span>
        </div>
      </div>

      {validPts.length === 0 ? (
        <div className="h-[130px] flex items-center justify-center rounded-lg border border-dashed text-xs text-muted-foreground">
          Thiếu dữ liệu BCTC cho chỉ tiêu này
        </div>
      ) : (
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto select-none">
          {/* Y grid */}
          {[0, 0.5, 1].map((f) => {
            const v = minVal + f * span;
            const y = yPos(v);
            return (
              <g key={f}>
                <line x1={padL} x2={padL + plotW} y1={y} y2={y} className="stroke-border/55" strokeWidth={1} />
                <text x={padL - 5} y={y + 3} textAnchor="end" className="fill-muted-foreground text-[9.5px] tabular-nums">
                  {fmtN(v, Math.abs(v) < 5 ? 1 : 0)}
                </text>
              </g>
            );
          })}

          {/* Zero baseline */}
          {minVal < 0 && maxVal > 0 && (
            <line x1={padL} x2={padL + plotW} y1={zeroY} y2={zeroY} className="stroke-foreground/30" strokeWidth={1} />
          )}

          {/* Threshold lines (Xuất sắc xanh lá, Cờ đỏ hồng) */}
          {showThresholds &&
            meta.excellentThreshold >= minVal &&
            meta.excellentThreshold <= maxVal && (
              <line
                x1={padL}
                x2={padL + plotW}
                y1={yPos(meta.excellentThreshold)}
                y2={yPos(meta.excellentThreshold)}
                className="stroke-emerald-500/75"
                strokeDasharray="4 3"
                strokeWidth={1.1}
              />
            )}
          {showThresholds &&
            meta.redFlagThreshold >= minVal &&
            meta.redFlagThreshold <= maxVal && (
              <line
                x1={padL}
                x2={padL + plotW}
                y1={yPos(meta.redFlagThreshold)}
                y2={yPos(meta.redFlagThreshold)}
                className="stroke-rose-500/75"
                strokeDasharray="3 3"
                strokeWidth={1.1}
              />
            )}

          {isLineChart ? (
            <>
              <path
                d={linePath}
                fill="none"
                className="stroke-primary"
                strokeWidth={2.2}
                strokeLinejoin="round"
                strokeLinecap="round"
              />
              {ev.series.map((pt, i) => {
                const cx = cxAt(i);
                return (
                  <g key={pt.year}>
                    {pt.value !== null && (
                      <>
                        <circle
                          cx={cx}
                          cy={yPos(pt.value)}
                          r={3.5}
                          className="fill-background stroke-primary"
                          strokeWidth={2}
                        />
                        <text
                          x={cx}
                          y={yPos(pt.value) - 6}
                          textAnchor="middle"
                          className="fill-foreground text-[9px] font-semibold tabular-nums"
                        >
                          {fmtN(pt.value, Math.abs(pt.value) < 10 ? 1 : 0)}
                        </text>
                      </>
                    )}
                    <text
                      x={cx}
                      y={H - 6}
                      textAnchor="middle"
                      className="fill-muted-foreground text-[9.5px] tabular-nums"
                    >
                      {String(pt.year).slice(-2)}
                    </text>
                  </g>
                );
              })}
            </>
          ) : (
            ev.series.map((pt, i) => {
              const cx = cxAt(i);
              const bw = Math.max(8, Math.min(26, stepX * 0.6));
              if (pt.value === null) {
                return (
                  <text
                    key={pt.year}
                    x={cx}
                    y={H - 6}
                    textAnchor="middle"
                    className="fill-muted-foreground text-[9.5px] tabular-nums"
                  >
                    {String(pt.year).slice(-2)}
                  </text>
                );
              }
              const yTop = pt.value >= 0 ? yPos(pt.value) : zeroY;
              const h = Math.max(2, Math.abs(yPos(pt.value) - zeroY));
              const isGood =
                meta.direction === 'higher_better'
                  ? pt.value >= meta.passThreshold
                  : pt.value <= meta.passThreshold;
              const barCls =
                meta.id === 'one_dollar'
                  ? 'fill-primary/75'
                  : isGood
                    ? 'fill-emerald-500/75'
                    : 'fill-amber-500/80';
              return (
                <g key={pt.year}>
                  <rect x={cx - bw / 2} y={yTop} width={bw} height={h} rx={2.5} className={barCls} />
                  <text
                    x={cx}
                    y={pt.value >= 0 ? yTop - 4 : yTop + h + 9}
                    textAnchor="middle"
                    className="fill-foreground text-[8.8px] font-semibold tabular-nums"
                  >
                    {Math.abs(pt.value) >= 1000
                      ? `${fmtN(pt.value / 1000, 0)}N`
                      : fmtN(pt.value, Math.abs(pt.value) < 5 ? 1 : 0)}
                  </text>
                  <text
                    x={cx}
                    y={H - 6}
                    textAnchor="middle"
                    className="fill-muted-foreground text-[9.5px] tabular-nums"
                  >
                    {String(pt.year).slice(-2)}
                  </text>
                </g>
              );
            })
          )}
        </svg>
      )}

      <div className="flex items-center justify-between gap-2 border-t border-border/50 pt-1.5 text-[10px] text-muted-foreground">
        <span className="truncate">
          <span className="text-emerald-600 dark:text-emerald-400">Xuất sắc: {meta.excellentLabel}</span>
          {' • '}
          <span className="text-rose-600 dark:text-rose-400">Cờ đỏ: {meta.redFlagLabel}</span>
        </span>
        <span className="shrink-0 tabular-nums">Đơn vị: {unitSuffix}</span>
      </div>
    </div>
  );
}

// =========================================================================
// TRANG CHÍNH: BIỂU ĐỒ 13 TIÊU CHÍ & ĐỊNH GIÁ LỊCH SỬ TỪNG NĂM (BACKTEST)
// =========================================================================

export function HistoricalChartsPage({
  initialSymbol,
  onNavigateHome,
  onNavigateScreener,
  onNavigateValuation,
  onNavigateLearn,
  onSelectTicker,
  onChangeSymbolUrl,
  onOpenCommandSearch,
}: HistoricalChartsPageProps) {
  const [screenerData, setScreenerData] = useState<ScreenerDataset | null>(null);
  const [valuationData, setValuationData] = useState<ValuationDataset | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [activeTicker, setActiveTicker] = useState<string>(
    (initialSymbol || loadLastActiveSymbol('BMP')).toUpperCase()
  );
  const [pageTab, setPageTab] = useState<'criteria13' | 'backtest'>('criteria13');
  const [groupFilter, setGroupFilter] = useState<'all' | CriterionGroupId>('all');
  const [pickerQuery, setPickerQuery] = useState('');
  const [pickerOpen, setPickerOpen] = useState(false);
  const [watchlist, setWatchlist] = useState<string[]>(() => loadWatchlist());

  // Backtest controls
  const [unitMode, setUnitMode] = useState<'billion' | 'per_share'>('per_share');
  const [selectedMethods, setSelectedMethods] = useState<HistoricalMethodId[]>([
    'dcf',
    'pe',
    'ev_ebit',
  ]);
  const [config, setConfig] = useState<HistoricalValuationConfig | null>(null);

  const watchlistSet = useMemo(() => new Set(watchlist), [watchlist]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    Promise.all([fetchValueScreener(), fetchValuationData()])
      .then(([scr, val]) => {
        if (!active) return;
        setScreenerData(scr);
        setValuationData(val);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Lỗi tải dữ liệu biểu đồ lịch sử.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (initialSymbol) {
      const clean = initialSymbol.toUpperCase();
      setActiveTicker(clean);
      saveLastActiveSymbol(clean);
    }
  }, [initialSymbol]);

  const scrByTicker = useMemo(
    () => new Map((screenerData?.items || []).map((it) => [it.t, it])),
    [screenerData]
  );
  const valByTicker = useMemo(
    () => new Map((valuationData?.items || []).map((it) => [it.t, it])),
    [valuationData]
  );

  const activeScr = useMemo(() => {
    if (!screenerData || screenerData.items.length === 0) return null;
    return scrByTicker.get(activeTicker) || scrByTicker.get('BMP') || screenerData.items[0];
  }, [screenerData, scrByTicker, activeTicker]);

  const activeVal = activeScr ? valByTicker.get(activeScr.t) ?? null : null;

  // Khởi tạo cấu hình backtest mặc định theo từng doanh nghiệp
  useEffect(() => {
    if (!activeScr) return;
    setConfig(createDefaultHistoricalConfig(activeScr, activeVal));
    if (activeScr.ct !== 'corp') {
      setSelectedMethods(['pe', 'pb_roe', 'ddm']);
    } else {
      setSelectedMethods(['dcf', 'pe', 'ev_ebit']);
    }
  }, [activeScr, activeVal]);

  // Đánh giá 13 tiêu chí với khung tối đa 10 năm để hiển thị trọn lịch sử từng năm
  const evaluatedFull10Y = useMemo(() => {
    if (!activeScr) return null;
    const h10 = Object.fromEntries(
      CRITERIA_META.map((m) => [m.id, 10 as HorizonYears])
    ) as Record<CriterionId, HorizonYears>;
    return evaluateStock(activeScr, h10, true);
  }, [activeScr]);

  const historicalBundle = useMemo(() => {
    if (!activeScr || !config) return null;
    return buildHistoricalAnalysis(activeScr, activeVal, config, selectedMethods);
  }, [activeScr, activeVal, config, selectedMethods]);

  const pickerMatches = useMemo(() => {
    if (!screenerData) return [];
    const q = stripAccents(pickerQuery);
    if (!q) return [];
    const exact: typeof screenerData.items = [];
    const prefix: typeof screenerData.items = [];
    const other: typeof screenerData.items = [];
    for (const item of screenerData.items) {
      const tLow = item.t.toLowerCase();
      if (tLow === q) exact.push(item);
      else if (tLow.startsWith(q)) prefix.push(item);
      else if (stripAccents(`${item.t} ${item.n} ${item.fn} ${item.ind}`).includes(q)) {
        other.push(item);
      }
    }
    return [...exact, ...prefix, ...other].slice(0, 10);
  }, [screenerData, pickerQuery]);

  const handleChooseTicker = (sym: string) => {
    const clean = sym.toUpperCase().trim();
    if (!clean) return;
    setActiveTicker(clean);
    saveLastActiveSymbol(clean);
    onChangeSymbolUrl(clean);
    setPickerQuery('');
    setPickerOpen(false);
  };

  const toggleMethod = (id: HistoricalMethodId) => {
    setSelectedMethods((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const visibleCriteria = useMemo(() => {
    if (groupFilter === 'all') return CRITERIA_META;
    return CRITERIA_META.filter((m) => m.group === groupFilter);
  }, [groupFilter]);

  // Quy đổi đơn vị hiển thị (Tỷ VNĐ vốn hóa hoặc VNĐ / CP quy đổi theo số CP hiện tại để triệt tiêu chia tách)
  const sharesN = historicalBundle?.sharesCurrent ?? null;
  const canUsePerShare = sharesN !== null && sharesN > 0;
  const activeUnit = canUsePerShare ? unitMode : 'billion';

  const toDisplayVal = (valB: number | null): number | null => {
    if (valB === null || !Number.isFinite(valB)) return null;
    if (activeUnit === 'per_share' && sharesN && sharesN > 0) {
      return (valB * 1e9) / sharesN;
    }
    return valB;
  };
  const fmtVal = (valB: number | null): string => {
    const v = toDisplayVal(valB);
    if (v === null) return '-';
    return activeUnit === 'per_share' ? fmtVnd(v) : fmtBillion(v, 0);
  };

  // Backtest summary stat: những năm thị trường giao dịch rẻ hơn vùng mua Biên an toàn -> trung bình 2 năm sau tăng bao nhiêu %?
  const backtestSummary = useMemo(() => {
    if (!historicalBundle) return null;
    const cheapYears = historicalBundle.valuationSeries.filter(
      (pt) =>
        !pt.isCurrent &&
        pt.marketCapB !== null &&
        pt.buyZoneB !== null &&
        pt.marketCapB <= pt.buyZoneB
    );
    const withFwd2 = cheapYears.filter((p) => p.fwdReturn2YPct !== null);
    const avgFwd2 =
      withFwd2.length > 0
        ? withFwd2.reduce((s, p) => s + (p.fwdReturn2YPct ?? 0), 0) / withFwd2.length
        : null;
    return { cheapCount: cheapYears.length, avgFwd2, sampleCount: withFwd2.length };
  }, [historicalBundle]);

  // SVG Chart geometry cho Định giá Lịch sử đa phương pháp
  const backtestChart = useMemo(() => {
    if (!historicalBundle) return null;
    const pts = historicalBundle.valuationSeries.filter(
      (pt) => pt.marketCapB !== null || pt.compositeMedianB !== null
    );
    if (pts.length < 2) return null;

    const allNumbers: number[] = [];
    for (const pt of pts) {
      const mc = toDisplayVal(pt.marketCapB);
      if (mc !== null && mc > 0) allNumbers.push(mc);
      const med = toDisplayVal(pt.compositeMedianB);
      if (med !== null && med > 0) allNumbers.push(med);
      for (const m of selectedMethods) {
        const mv = toDisplayVal(pt.valuesB[m]);
        if (mv !== null && mv > 0) allNumbers.push(mv);
      }
    }
    if (allNumbers.length === 0) return null;
    // Cắt đỉnh ngoại lai quá 3.5x vốn hóa đỉnh để không bóp nghẹt biểu đồ
    const maxMc = Math.max(
      ...pts.map((p) => toDisplayVal(p.marketCapB) ?? 0),
      1
    );
    const rawMax = Math.max(...allNumbers);
    const yMax = Math.min(rawMax * 1.08, Math.max(maxMc * 2.8, rawMax * 0.55));
    const yMin = 0;

    const W = 780;
    const H = 290;
    const padL = 62;
    const padR = 24;
    const padT = 20;
    const padB = 34;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;
    const xAt = (i: number) => padL + (i / (pts.length - 1)) * plotW;
    const yAt = (v: number) =>
      padT + plotH - (Math.min(yMax, Math.max(yMin, v)) / Math.max(1, yMax)) * plotH;

    const buildPath = (extractor: (pt: (typeof pts)[number]) => number | null) =>
      pts.reduce<string>((acc, pt, i) => {
        const v = extractor(pt);
        if (v === null || !Number.isFinite(v) || v <= 0) return acc;
        const cmd = acc ? 'L' : 'M';
        return `${acc} ${cmd} ${xAt(i).toFixed(1)} ${yAt(v).toFixed(1)}`;
      }, '');

    // Buy zone shaded area dưới đường Buy Zone
    const buyPts = pts
      .map((pt, i) => ({ x: xAt(i), v: toDisplayVal(pt.buyZoneB) }))
      .filter((p): p is { x: number; v: number } => p.v !== null && p.v > 0);
    const buyAreaPath =
      buyPts.length >= 2
        ? `M ${buyPts[0].x.toFixed(1)} ${yAt(0).toFixed(1)} ` +
          buyPts.map((p) => `L ${p.x.toFixed(1)} ${yAt(p.v).toFixed(1)}`).join(' ') +
          ` L ${buyPts[buyPts.length - 1].x.toFixed(1)} ${yAt(0).toFixed(1)} Z`
        : '';

    return { W, H, padL, padR, padT, padB, plotW, plotH, yMax, pts, xAt, yAt, buildPath, buyAreaPath };
  }, [historicalBundle, selectedMethods, activeUnit, sharesN]);

  return (
    <div className="min-h-screen flex flex-col">
      {/* Unified 5-Tab Sticky Header */}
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
                  BCTC • Lọc • Định Giá • Biểu Đồ • Học
                </div>
              </div>
            </button>

            <nav
              aria-label="Điều hướng chính"
              className="inline-flex h-8 items-center rounded-lg border bg-muted/60 p-0.5 text-[11px] sm:text-xs font-semibold overflow-x-auto max-w-full"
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
                onClick={() => onNavigateValuation(activeScr?.t || activeTicker)}
                className="inline-flex h-full items-center gap-1 whitespace-nowrap rounded-md px-2 sm:px-2.5 text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
              >
                <Calculator className="h-3.5 w-3.5 shrink-0 hidden sm:block" />
                <span>Định giá</span>
              </button>
              <button
                type="button"
                className="inline-flex h-full items-center gap-1 whitespace-nowrap rounded-md bg-card px-2 sm:px-2.5 text-primary shadow-2xs cursor-default"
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
        {/* Seamless Context Bar */}
        {activeScr && (
          <TickerContextBar
            symbol={activeScr.t}
            activeView="charts"
            onOpenBCTC={onSelectTicker}
            onOpenValuation={(sym) => onNavigateValuation(sym)}
            onOpenCharts={handleChooseTicker}
            onBackToScreener={onNavigateScreener}
          />
        )}

        {/* Top Picker & Mode Switcher */}
        <section className="rounded-2xl border bg-card p-3.5 sm:p-4 shadow-xs space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="space-y-0.5">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-base sm:text-xl font-extrabold tracking-tight">
                  Biểu Đồ 13 Tiêu Chí Từng Năm &amp; Định Giá Lịch Sử (Backtest)
                </h1>
                {activeScr && (
                  <Badge variant="default" className="text-[11px]">
                    {activeScr.t} • {activeScr.y.length} năm BCTC ({activeScr.y[activeScr.y.length - 1]}-{activeScr.y[0]})
                  </Badge>
                )}
              </div>
              <p className="text-xs text-muted-foreground">
                Kiểm chứng sự ổn định của 13 chỉ số Con hào qua từng năm và đối chiếu giá trị nội tại từng phương pháp với thị giá lịch sử.
              </p>
            </div>

            <div className="inline-flex rounded-xl border bg-muted/55 p-1 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setPageTab('criteria13')}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition-all cursor-pointer whitespace-nowrap',
                  pageTab === 'criteria13'
                    ? 'bg-card text-primary shadow-2xs'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                <Activity className="h-3.5 w-3.5" />
                <span>Biểu đồ 13 Tiêu chí</span>
              </button>
              <button
                type="button"
                onClick={() => setPageTab('backtest')}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition-all cursor-pointer whitespace-nowrap',
                  pageTab === 'backtest'
                    ? 'bg-card text-primary shadow-2xs'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                <TrendingUp className="h-3.5 w-3.5" />
                <span>Định giá Lịch sử từng năm</span>
              </button>
            </div>
          </div>

          <div className="flex flex-col lg:flex-row lg:items-center gap-2.5 pt-2 border-t">
            {/* Ticker Search Picker */}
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
                placeholder={`Đổi mã vẽ biểu đồ (hiện: ${activeScr?.t || activeTicker})...`}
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
                      <span className="shrink-0 text-[11px] text-muted-foreground">
                        {m.y.length}N
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Quick Sample Tickers + Watchlist Star */}
            <div className="flex flex-wrap items-center gap-1.5 flex-1">
              {activeScr && (
                <button
                  type="button"
                  onClick={() => setWatchlist((prev) => toggleWatchlistTicker(prev, activeScr.t))}
                  className={cn(
                    'inline-flex h-8 items-center gap-1 rounded-lg border px-2 text-xs font-semibold cursor-pointer',
                    watchlistSet.has(activeScr.t)
                      ? 'border-amber-500/50 bg-amber-500/12 text-amber-700 dark:text-amber-300'
                      : 'border-border bg-background text-muted-foreground hover:text-foreground'
                  )}
                >
                  <Star
                    className={cn(
                      'h-3.5 w-3.5',
                      watchlistSet.has(activeScr.t) && 'fill-amber-400 text-amber-500'
                    )}
                  />
                  <span>{watchlistSet.has(activeScr.t) ? 'Đã lưu' : 'Lưu'}</span>
                </button>
              )}
              {QUICK_TICKERS.map((sym) => (
                <button
                  key={sym}
                  type="button"
                  onClick={() => handleChooseTicker(sym)}
                  className={cn(
                    'h-8 rounded-lg border px-2.5 text-xs font-bold transition-all cursor-pointer',
                    activeScr?.t === sym
                      ? 'border-primary bg-primary text-primary-foreground shadow-xs'
                      : 'border-border bg-background text-foreground hover:border-primary/45'
                  )}
                >
                  {sym}
                </button>
              ))}
            </div>
          </div>
        </section>

        {loading && (
          <div className="space-y-3">
            <div className="h-56 rounded-2xl border bg-card animate-pulse" />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-52 rounded-xl border bg-card animate-pulse" />
              ))}
            </div>
          </div>
        )}

        {error && !loading && (
          <Card className="p-6 text-center space-y-2 border-loss/35">
            <AlertCircle className="h-6 w-6 text-loss mx-auto" />
            <p className="text-sm font-bold text-loss">{error}</p>
          </Card>
        )}

        {/* TAB 1: BIỂU ĐỒ 13 TIÊU CHÍ TỪNG NĂM */}
        {!loading && !error && activeScr && evaluatedFull10Y && historicalBundle && pageTab === 'criteria13' && (
          <div className="space-y-4">
            {/* Company Mini Banner */}
            <div className="rounded-xl border bg-card px-4 py-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 flex-wrap min-w-0">
                <span className="text-base font-extrabold">{activeScr.t}</span>
                <span
                  className={cn(
                    'rounded border px-1.5 py-0.5 text-[10px] font-semibold',
                    EXCHANGE_BADGE_CLASS[activeScr.ex] || EXCHANGE_BADGE_CLASS.UPCOM
                  )}
                >
                  {activeScr.ex}
                </span>
                <span className="text-xs sm:text-sm text-muted-foreground truncate">
                  {activeScr.fn} • {activeScr.ind}
                </span>
                {evaluatedFull10Y.exceptionType !== 'none' && (
                  <Badge
                    variant="outline"
                    className={cn('text-[10px]', EXCEPTION_LABELS[evaluatedFull10Y.exceptionType].badgeClass)}
                  >
                    {EXCEPTION_LABELS[evaluatedFull10Y.exceptionType].short}
                  </Badge>
                )}
              </div>
              <div className="flex items-center gap-3 text-xs tabular-nums">
                <span>
                  Điểm Con Hào (10N):{' '}
                  <strong className="text-primary">{evaluatedFull10Y.moatScore}/100</strong>
                </span>
                <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                  ★{evaluatedFull10Y.excellentCount}
                </span>
                <span className="text-rose-600 dark:text-rose-400 font-semibold">
                  ⚑{evaluatedFull10Y.redFlagCount}
                </span>
              </div>
            </div>

            {/* Core Engine Chart */}
            <CoreBusinessBarsChart series={historicalBundle.coreSeries} />

            {/* Group Filter Pills */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex flex-wrap items-center gap-1 rounded-xl border bg-card p-1">
                <button
                  type="button"
                  onClick={() => setGroupFilter('all')}
                  className={cn(
                    'rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-all cursor-pointer',
                    groupFilter === 'all'
                      ? 'bg-primary text-primary-foreground shadow-xs'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  Tất cả 13 tiêu chí
                </button>
                {CRITERION_GROUPS.map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => setGroupFilter(g.id)}
                    className={cn(
                      'rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-all cursor-pointer',
                      groupFilter === g.id
                        ? 'bg-primary text-primary-foreground shadow-xs'
                        : 'text-muted-foreground hover:text-foreground'
                    )}
                  >
                    {g.badge}: {g.id === 'balance_sheet' ? 'CĐKT' : g.id === 'income_statement' ? 'KQKD' : g.id === 'cash_flow' ? 'LCTT' : 'Tổng hợp'}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-3 text-[11px] text-muted-foreground">
                <span className="inline-flex items-center gap-1">
                  <span className="h-0.5 w-3.5 border-t-2 border-dashed border-emerald-500" /> Ngưỡng Xuất sắc
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-0.5 w-3.5 border-t-2 border-dashed border-rose-500" /> Ngưỡng Cờ đỏ
                </span>
              </div>
            </div>

            {/* 13 Criteria Charts Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {visibleCriteria.map((meta) => (
                <SingleCriterionYearChart
                  key={meta.id}
                  meta={meta}
                  ev={evaluatedFull10Y.metrics[meta.id]}
                />
              ))}
            </div>
          </div>
        )}

        {/* TAB 2: ĐỊNH GIÁ LỊCH SỬ TỪNG PHƯƠNG PHÁP THEO TỪNG NĂM BCTC (BACKTEST) */}
        {!loading && !error && activeScr && config && historicalBundle && pageTab === 'backtest' && (
          <div className="space-y-4">
            {/* Controls + Method Toggles */}
            <section className="rounded-2xl border bg-card p-4 sm:p-5 shadow-xs space-y-3.5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2 className="text-sm sm:text-base font-bold tracking-tight">
                    Định giá Lịch sử từng phương pháp theo BCTC từng năm ({activeScr.t})
                  </h2>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Kiểm chứng xem ở mỗi năm trong quá khứ, phương pháp định giá nào bám sát giá thị trường nhất và mua dưới vùng Biên an toàn cho hiệu suất ra sao.
                  </p>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <div className="inline-flex rounded-lg border bg-muted/55 p-0.5 text-xs font-semibold">
                    <button
                      type="button"
                      disabled={!canUsePerShare}
                      onClick={() => setUnitMode('per_share')}
                      className={cn(
                        'rounded-md px-2.5 py-1 transition-colors cursor-pointer disabled:opacity-40',
                        activeUnit === 'per_share'
                          ? 'bg-card text-primary shadow-2xs'
                          : 'text-muted-foreground hover:text-foreground'
                      )}
                      title="Chia Vốn hóa & Giá trị nội tại cho số CP hiện tại để triệt tiêu méo do chia tách cổ phiếu"
                    >
                      Giá quy đổi (VNĐ/cp)
                    </button>
                    <button
                      type="button"
                      onClick={() => setUnitMode('billion')}
                      className={cn(
                        'rounded-md px-2.5 py-1 transition-colors cursor-pointer',
                        activeUnit === 'billion'
                          ? 'bg-card text-primary shadow-2xs'
                          : 'text-muted-foreground hover:text-foreground'
                      )}
                    >
                      Vốn hóa (Tỷ VNĐ)
                    </button>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setConfig(createDefaultHistoricalConfig(activeScr, activeVal))}
                    className="h-8 text-xs"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Mặc định</span>
                  </Button>
                </div>
              </div>

              {/* Method Selection Pills */}
              <div className="flex flex-wrap items-center gap-1.5">
                {HISTORICAL_METHOD_META.filter((m) =>
                  historicalBundle.isFinancial ? !m.corpOnly : true
                ).map((m) => {
                  const active = selectedMethods.includes(m.id);
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => toggleMethod(m.id)}
                      className={cn(
                        'inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-all cursor-pointer',
                        active
                          ? 'border-primary/50 bg-primary/10 text-foreground shadow-2xs'
                          : 'border-border bg-background text-muted-foreground hover:text-foreground'
                      )}
                    >
                      <span
                        className="h-2.5 w-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: m.strokeHex, opacity: active ? 1 : 0.3 }}
                      />
                      <span>{m.shortLabel}</span>
                      {active && <Check className="h-3 w-3 text-primary" />}
                    </button>
                  );
                })}
              </div>

              {/* Compact Assumptions Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2 pt-1 text-xs">
                {!historicalBundle.isFinancial && (
                  <label className="flex flex-col gap-0.5">
                    <span className="text-[10px] text-muted-foreground">Dòng tiền DCF</span>
                    <select
                      value={config.dcfMode}
                      onChange={(e) =>
                        setConfig({
                          ...config,
                          dcfMode: e.target.value as HistoricalValuationConfig['dcfMode'],
                        })
                      }
                      className="h-8 rounded-lg border border-input bg-background px-2 text-xs font-semibold outline-none"
                    >
                      <option value="fcff">FCFF (Toàn DN)</option>
                      <option value="fcf">FCF (Cổ đông)</option>
                      <option value="owner_earnings">Owner Earnings</option>
                    </select>
                  </label>
                )}
                {[
                  { lbl: 'DCF g 5N (%)', key: 'dcfGrowth5Y' as const, step: 0.5 },
                  { lbl: 'Chiết khấu r (%)', key: 'dcfDiscountR' as const, step: 0.5 },
                  { lbl: 'P/E mục tiêu (×)', key: 'targetPE' as const, step: 0.5 },
                  ...(!historicalBundle.isFinancial
                    ? [
                        { lbl: 'EV/EBIT (×)', key: 'targetEvEbit' as const, step: 0.5 },
                        { lbl: 'EV/EBITDA (×)', key: 'targetEvEbitda' as const, step: 0.5 },
                      ]
                    : [{ lbl: 'P/B r (%)', key: 'pbCostOfEquity' as const, step: 0.5 }]),
                  { lbl: 'Biên an toàn (%)', key: 'marginOfSafetyPct' as const, step: 5 },
                ].map((f) => (
                  <label key={f.key} className="flex flex-col gap-0.5">
                    <span className="text-[10px] text-muted-foreground">{f.lbl}</span>
                    <input
                      type="number"
                      step={f.step}
                      value={config[f.key]}
                      onChange={(e) => {
                        const n = parseFloat(e.target.value);
                        if (!Number.isNaN(n)) setConfig({ ...config, [f.key]: n });
                      }}
                      className="no-spinner h-8 rounded-lg border border-input bg-background px-2 text-xs font-bold tabular-nums outline-none focus:border-ring"
                    />
                  </label>
                ))}
              </div>

              {backtestSummary && (
                <div className="rounded-xl border border-primary/25 bg-primary/[0.04] px-3 py-2 text-xs flex items-start gap-2">
                  <Info className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                  <span>
                    <strong>Ghi chú kiểm chứng lịch sử:</strong> Trong giai đoạn dữ liệu có sẵn, có{' '}
                    <strong>{backtestSummary.cheapCount} năm</strong> thị trường giao dịch dưới vùng mua Biên an toàn ({config.marginOfSafetyPct}%).
                    {backtestSummary.avgFwd2 !== null && (
                      <>
                        {' '}
                        Mức thay đổi vốn hóa bình quân sau 2 năm từ các vùng mua này đạt{' '}
                        <strong
                          className={
                            backtestSummary.avgFwd2 >= 0
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-rose-600 dark:text-rose-400'
                          }
                        >
                          {backtestSummary.avgFwd2 >= 0 ? '+' : ''}
                          {fmtN(backtestSummary.avgFwd2, 1)}%
                        </strong>{' '}
                        (trên {backtestSummary.sampleCount} mốc đủ 2 năm).
                      </>
                    )}{' '}
                    Chế độ <em>Giá quy đổi</em> chia mọi năm cho số CP hiện tại để không bị méo do cổ tức bằng cổ phiếu.
                  </span>
                </div>
              )}
            </section>

            {/* Multi-line Backtest SVG Chart */}
            {backtestChart && (
              <section className="rounded-2xl border bg-card p-4 sm:p-5 shadow-xs space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="font-bold text-foreground">
                    Biểu đồ Thị giá Thực tế vs. Giá trị Nội tại từng phương pháp (
                    {activeUnit === 'per_share' ? 'VNĐ/cp quy đổi' : 'Tỷ VNĐ vốn hóa'})
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-[11px]">
                    <span className="inline-flex items-center gap-1.5 font-bold text-rose-600 dark:text-rose-400">
                      <span className="h-1 w-4 bg-rose-500 rounded-full" /> Thị giá thực tế
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-300">
                      <span className="h-2.5 w-3 rounded-xs bg-emerald-500/20 border border-emerald-500/50" /> Vùng mua MoS
                    </span>
                  </div>
                </div>

                <div className="w-full overflow-x-auto">
                  <svg
                    viewBox={`0 0 ${backtestChart.W} ${backtestChart.H}`}
                    className="w-full min-w-[540px] h-auto select-none"
                  >
                    {/* Y Grid */}
                    {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
                      const v = frac * backtestChart.yMax;
                      const y = backtestChart.yAt(v);
                      return (
                        <g key={frac}>
                          <line
                            x1={backtestChart.padL}
                            x2={backtestChart.padL + backtestChart.plotW}
                            y1={y}
                            y2={y}
                            className="stroke-border/60"
                            strokeWidth={1}
                          />
                          <text
                            x={backtestChart.padL - 8}
                            y={y + 3}
                            textAnchor="end"
                            className="fill-muted-foreground text-[10px] tabular-nums"
                          >
                            {activeUnit === 'per_share'
                              ? `${fmtN(v / 1000, 0)}k`
                              : v >= 1000
                                ? `${fmtN(v / 1000, 1)}N`
                                : fmtN(v, 0)}
                          </text>
                        </g>
                      );
                    })}

                    {/* Buy Zone Shaded Area */}
                    {backtestChart.buyAreaPath && (
                      <path d={backtestChart.buyAreaPath} className="fill-emerald-500/12" />
                    )}

                    {/* Selected Valuation Method Lines */}
                    {HISTORICAL_METHOD_META.filter((m) => selectedMethods.includes(m.id)).map((m) => {
                      const path = backtestChart.buildPath((pt) => toDisplayVal(pt.valuesB[m.id]));
                      if (!path) return null;
                      return (
                        <path
                          key={m.id}
                          d={path}
                          fill="none"
                          stroke={m.strokeHex}
                          strokeWidth={1.9}
                          strokeDasharray="5 3"
                          strokeLinejoin="round"
                        />
                      );
                    })}

                    {/* Actual Market Cap / Split-Adjusted Price Bold Line */}
                    <path
                      d={backtestChart.buildPath((pt) => toDisplayVal(pt.marketCapB))}
                      fill="none"
                      stroke="#f43f5e"
                      strokeWidth={3}
                      strokeLinejoin="round"
                      strokeLinecap="round"
                    />

                    {/* Market Points & X-Axis Labels */}
                    {backtestChart.pts.map((pt, i) => {
                      const x = backtestChart.xAt(i);
                      const mcV = toDisplayVal(pt.marketCapB);
                      return (
                        <g key={pt.label}>
                          {mcV !== null && mcV > 0 && (
                            <>
                              <circle
                                cx={x}
                                cy={backtestChart.yAt(mcV)}
                                r={4.5}
                                fill="#f43f5e"
                                className="stroke-background"
                                strokeWidth={2}
                              />
                              <text
                                x={x}
                                y={backtestChart.yAt(mcV) - 8}
                                textAnchor="middle"
                                className="fill-rose-600 dark:fill-rose-400 text-[9.5px] font-bold tabular-nums"
                              >
                                {activeUnit === 'per_share'
                                  ? `${fmtN(mcV / 1000, 1)}k`
                                  : mcV >= 1000
                                    ? `${fmtN(mcV / 1000, 1)}N`
                                    : fmtN(mcV, 0)}
                              </text>
                            </>
                          )}
                          <text
                            x={x}
                            y={backtestChart.H - 10}
                            textAnchor="middle"
                            className={cn(
                              'text-[10px] tabular-nums',
                              pt.isCurrent
                                ? 'fill-primary font-extrabold'
                                : 'fill-muted-foreground'
                            )}
                          >
                            {pt.isCurrent ? 'Nay' : pt.year}
                          </text>
                        </g>
                      );
                    })}
                  </svg>
                </div>
              </section>
            )}

            {/* Full Year-by-Year Valuation Table */}
            <section className="rounded-2xl border bg-card overflow-hidden shadow-xs">
              <div className="overflow-x-auto bctc-scroll">
                <table className="w-full text-xs tabular-nums">
                  <thead>
                    <tr className="border-b bg-muted/60 text-muted-foreground">
                      <th className="px-3 py-2.5 text-left font-semibold">Năm</th>
                      <th className="px-2.5 py-2.5 text-right font-semibold text-rose-600 dark:text-rose-400">
                        Thực tế
                      </th>
                      {HISTORICAL_METHOD_META.filter((m) => selectedMethods.includes(m.id)).map(
                        (m) => (
                          <th key={m.id} className="px-2.5 py-2.5 text-right font-semibold">
                            {m.shortLabel}
                          </th>
                        )
                      )}
                      <th className="px-2.5 py-2.5 text-right font-semibold text-primary">
                        Trung vị
                      </th>
                      <th className="px-2.5 py-2.5 text-right font-semibold">Vùng mua</th>
                      <th className="px-2.5 py-2.5 text-right font-semibold">Rẻ / Đắt</th>
                      <th className="px-2.5 py-2.5 text-right font-semibold">Sau 1 năm</th>
                      <th className="px-2.5 py-2.5 text-right font-semibold">Sau 2 năm</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[...historicalBundle.valuationSeries].reverse().map((pt) => {
                      const inBuyZone =
                        pt.marketCapB !== null &&
                        pt.buyZoneB !== null &&
                        pt.marketCapB <= pt.buyZoneB;
                      return (
                        <tr
                          key={pt.label}
                          className={cn(
                            'border-b border-border/50 last:border-0',
                            pt.isCurrent && 'bg-primary/[0.06] font-bold'
                          )}
                        >
                          <td className="px-3 py-2 font-bold whitespace-nowrap">
                            {pt.label}
                            {inBuyZone && (
                              <span className="ml-1.5 rounded bg-emerald-500/15 px-1 py-0 text-[9px] font-bold text-emerald-700 dark:text-emerald-300">
                                Vùng mua
                              </span>
                            )}
                          </td>
                          <td className="px-2.5 py-2 text-right font-bold text-rose-600 dark:text-rose-400 whitespace-nowrap">
                            {fmtVal(pt.marketCapB)}
                          </td>
                          {HISTORICAL_METHOD_META.filter((m) => selectedMethods.includes(m.id)).map(
                            (m) => (
                              <td key={m.id} className="px-2.5 py-2 text-right whitespace-nowrap">
                                {fmtVal(pt.valuesB[m.id])}
                              </td>
                            )
                          )}
                          <td className="px-2.5 py-2 text-right font-extrabold text-primary whitespace-nowrap">
                            {fmtVal(pt.compositeMedianB)}
                          </td>
                          <td className="px-2.5 py-2 text-right text-emerald-600 dark:text-emerald-400 font-semibold whitespace-nowrap">
                            {fmtVal(pt.buyZoneB)}
                          </td>
                          <td
                            className={cn(
                              'px-2.5 py-2 text-right font-bold whitespace-nowrap',
                              pt.upsidePct !== null && pt.upsidePct >= 20
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : pt.upsidePct !== null && pt.upsidePct < -10
                                  ? 'text-rose-600 dark:text-rose-400'
                                  : 'text-muted-foreground'
                            )}
                          >
                            {pt.upsidePct !== null
                              ? `${pt.upsidePct >= 0 ? '+' : ''}${fmtN(pt.upsidePct, 1)}%`
                              : '-'}
                          </td>
                          <td
                            className={cn(
                              'px-2.5 py-2 text-right font-semibold whitespace-nowrap',
                              pt.fwdReturn1YPct !== null && pt.fwdReturn1YPct >= 0
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : pt.fwdReturn1YPct !== null
                                  ? 'text-rose-600 dark:text-rose-400'
                                  : 'text-muted-foreground'
                            )}
                          >
                            {pt.fwdReturn1YPct !== null
                              ? `${pt.fwdReturn1YPct >= 0 ? '+' : ''}${fmtN(pt.fwdReturn1YPct, 1)}%`
                              : '-'}
                          </td>
                          <td
                            className={cn(
                              'px-2.5 py-2 text-right font-semibold whitespace-nowrap',
                              pt.fwdReturn2YPct !== null && pt.fwdReturn2YPct >= 0
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : pt.fwdReturn2YPct !== null
                                  ? 'text-rose-600 dark:text-rose-400'
                                  : 'text-muted-foreground'
                            )}
                          >
                            {pt.fwdReturn2YPct !== null
                              ? `${pt.fwdReturn2YPct >= 0 ? '+' : ''}${fmtN(pt.fwdReturn2YPct, 1)}%`
                              : '-'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        )}
      </main>

      <footer className="border-t bg-card/50 py-4 px-4 text-center text-[11px] text-muted-foreground">
        Biểu đồ 13 Tiêu chí &amp; Định giá Lịch sử VN BCTC • Dữ liệu BCTC từng năm theo chuẩn TT99/2025 &amp; TT200 • Phục vụ nghiên cứu &amp; tham khảo.
      </footer>
    </div>
  );
}

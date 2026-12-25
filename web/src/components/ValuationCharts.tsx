import { useMemo, useState } from 'react';
import {
  Activity,
  Building2,
  Landmark,
  Layers,
  Scale,
  SlidersHorizontal,
  TrendingUp,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cn, EXCHANGE_BADGE_CLASS } from '@/lib/utils';
import type {
  FullValuationResult,
  PeerComparisonRow,
  ValuationAssumptions,
  ValuationBankRaw,
  ValuationHistoryPoint,
  ValuationTickerRaw,
} from '@/types/valuation';

function fmtVnd(v: number | null | undefined): string {
  if (v === null || v === undefined || !Number.isFinite(v)) return '-';
  return `${new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 0 }).format(Math.round(v))}đ`;
}

function fmtN(v: number | null | undefined, dec = 1): string {
  if (v === null || v === undefined || !Number.isFinite(v)) return '-';
  return new Intl.NumberFormat('vi-VN', {
    minimumFractionDigits: dec,
    maximumFractionDigits: dec,
  }).format(v);
}

function fmtMc(v: number): string {
  if (!Number.isFinite(v) || v <= 0) return '-';
  if (v >= 1000) return `${fmtN(v / 1000, 1)}N tỷ`;
  return `${fmtN(v, 0)} tỷ`;
}

// =========================================================================
// 1. BIỂU ĐỒ DẢI ĐỊNH GIÁ LỊCH SỬ (5-10 NĂM: P/E, P/B, EV/EBIT BAND)
// =========================================================================

type BandMetricKey = 'pe' | 'pb' | 'evEbit';

export function HistoricalValuationBandChart({
  ticker,
  isFinancial,
  series,
  currentPE,
  currentPB,
  currentEvEbit,
}: {
  ticker: string;
  isFinancial: boolean;
  series: ValuationHistoryPoint[];
  currentPE: number | null;
  currentPB: number | null;
  currentEvEbit: number | null;
}) {
  const [metric, setMetric] = useState<BandMetricKey>(isFinancial ? 'pb' : 'pe');
  const effectiveMetric: BandMetricKey = isFinancial && metric === 'evEbit' ? 'pb' : metric;

  const stats = useMemo(() => {
    const pts = series
      .map((s) => ({ y: s.y, v: s[effectiveMetric] }))
      .filter((p): p is { y: number; v: number } => p.v !== null && Number.isFinite(p.v) && p.v > 0);
    const liveVal =
      effectiveMetric === 'pe'
        ? currentPE
        : effectiveMetric === 'pb'
          ? currentPB
          : currentEvEbit;
    if (pts.length === 0) {
      return { pts, liveVal, mean: null, median: null, std: null, lowBand: null, highBand: null };
    }
    const vals = pts.map((p) => p.v);
    const sorted = [...vals].sort((a, b) => a - b);
    const median =
      sorted.length % 2 === 1
        ? sorted[Math.floor(sorted.length / 2)]
        : (sorted[sorted.length / 2 - 1] + sorted[sorted.length / 2]) / 2;
    const mean = vals.reduce((a, b) => a + b, 0) / vals.length;
    const variance =
      vals.length > 1
        ? vals.reduce((acc, x) => acc + Math.pow(x - mean, 2), 0) / (vals.length - 1)
        : 0;
    const std = Math.sqrt(variance);
    return {
      pts,
      liveVal,
      mean,
      median,
      std,
      lowBand: Math.max(0, mean - std),
      highBand: mean + std,
    };
  }, [series, effectiveMetric, currentPE, currentPB, currentEvEbit]);

  const metricLabel =
    effectiveMetric === 'pe' ? 'P/E' : effectiveMetric === 'pb' ? 'P/B' : 'EV/EBIT';

  const allY = [
    ...stats.pts.map((p) => p.v),
    ...(stats.liveVal && stats.liveVal > 0 ? [stats.liveVal] : []),
    ...(stats.highBand !== null ? [stats.highBand] : []),
    ...(stats.lowBand !== null ? [stats.lowBand] : []),
  ];
  const maxVal = allY.length > 0 ? Math.max(...allY) * 1.12 : 20;
  const minVal = allY.length > 0 ? Math.max(0, Math.min(...allY) * 0.85) : 0;
  const span = Math.max(0.5, maxVal - minVal);

  const W = 680;
  const H = 220;
  const padL = 44;
  const padR = 54;
  const padT = 18;
  const padB = 28;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const yPos = (v: number) => padT + plotH - ((v - minVal) / span) * plotH;
  const xStep = stats.pts.length > 1 ? plotW / stats.pts.length : plotW / 2;
  const xAt = (idx: number) => padL + idx * xStep + (stats.pts.length === 1 ? plotW * 0.35 : 0);
  const liveX = padL + plotW;

  const linePath = stats.pts
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${xAt(i).toFixed(1)} ${yPos(pt.v).toFixed(1)}`)
    .join(' ');

  const zoneVerdict = useMemo(() => {
    if (stats.liveVal === null || stats.liveVal <= 0 || stats.mean === null || stats.lowBand === null || stats.highBand === null) {
      return null;
    }
    if (stats.liveVal <= stats.lowBand) {
      return {
        label: 'Vùng rẻ lịch sử (≤ -1σ)',
        cls: 'border-emerald-500/35 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300',
      };
    }
    if (stats.liveVal >= stats.highBand) {
      return {
        label: 'Vùng đắt lịch sử (≥ +1σ)',
        cls: 'border-rose-500/35 bg-rose-500/12 text-rose-700 dark:text-rose-300',
      };
    }
    return {
      label: 'Trong dải lịch sử (-1σ đến +1σ)',
      cls: 'border-sky-500/35 bg-sky-500/10 text-sky-700 dark:text-sky-300',
    };
  }, [stats]);

  return (
    <section className="rounded-2xl border bg-card p-4 sm:p-5 shadow-xs space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 flex-wrap">
          <Activity className="h-4.5 w-4.5 text-primary shrink-0" />
          <div>
            <h2 className="text-sm sm:text-base font-bold tracking-tight">
              Dải Định Giá Lịch Sử ({ticker} - {stats.pts.length} năm &amp; Hiện tại)
            </h2>
            <p className="text-xs text-muted-foreground">
              So sánh {metricLabel} hiện tại với dải Trung bình ±1 độ lệch chuẩn (-1σ / Trung vị / +1σ) của chính doanh nghiệp.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {zoneVerdict && (
            <span className={cn('rounded-lg border px-2 py-1 text-[11px] font-bold', zoneVerdict.cls)}>
              {zoneVerdict.label}
            </span>
          )}
          <div className="inline-flex rounded-lg border bg-muted/55 p-0.5 text-xs font-semibold">
            {(
              [
                { id: 'pe', label: 'P/E' },
                { id: 'pb', label: 'P/B' },
                ...(!isFinancial ? [{ id: 'evEbit', label: 'EV/EBIT' }] : []),
              ] as Array<{ id: BandMetricKey; label: string }>
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setMetric(opt.id)}
                className={cn(
                  'rounded-md px-2.5 py-1 transition-colors cursor-pointer',
                  effectiveMetric === opt.id
                    ? 'bg-card text-primary shadow-2xs'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {stats.pts.length < 2 ? (
        <div className="rounded-xl border border-dashed p-5 text-center text-xs text-muted-foreground">
          Chưa đủ chuỗi lịch sử {metricLabel} (cần ít nhất 2 năm dữ liệu dương) để dựng dải ±1σ.
        </div>
      ) : (
        <>
          <div className="w-full overflow-x-auto">
            <svg
              viewBox={`0 0 ${W} ${H}`}
              className="w-full min-w-[460px] h-auto select-none"
              role="img"
              aria-label={`Biểu đồ dải định giá ${metricLabel} của ${ticker}`}
            >
              {/* Shaded ±1σ Band */}
              {stats.highBand !== null && stats.lowBand !== null && (
                <rect
                  x={padL}
                  y={yPos(stats.highBand)}
                  width={plotW}
                  height={Math.max(2, yPos(stats.lowBand) - yPos(stats.highBand))}
                  className="fill-primary/[0.08]"
                />
              )}

              {/* Grid Y ticks */}
              {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
                const v = minVal + frac * span;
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
                      {fmtN(v, 1)}×
                    </text>
                  </g>
                );
              })}

              {/* +1σ, Median, -1σ reference lines */}
              {stats.highBand !== null && (
                <>
                  <line
                    x1={padL}
                    x2={padL + plotW}
                    y1={yPos(stats.highBand)}
                    y2={yPos(stats.highBand)}
                    className="stroke-rose-500/70"
                    strokeDasharray="4 4"
                    strokeWidth={1.2}
                  />
                  <text
                    x={padL + plotW + 5}
                    y={yPos(stats.highBand) + 3}
                    className="fill-rose-600 dark:fill-rose-400 text-[10px] font-semibold"
                  >
                    +1σ {fmtN(stats.highBand, 1)}×
                  </text>
                </>
              )}
              {stats.median !== null && (
                <>
                  <line
                    x1={padL}
                    x2={padL + plotW}
                    y1={yPos(stats.median)}
                    y2={yPos(stats.median)}
                    className="stroke-sky-500/80"
                    strokeDasharray="5 3"
                    strokeWidth={1.4}
                  />
                  <text
                    x={padL + plotW + 5}
                    y={yPos(stats.median) + 3}
                    className="fill-sky-600 dark:fill-sky-400 text-[10px] font-bold"
                  >
                    TV {fmtN(stats.median, 1)}×
                  </text>
                </>
              )}
              {stats.lowBand !== null && (
                <>
                  <line
                    x1={padL}
                    x2={padL + plotW}
                    y1={yPos(stats.lowBand)}
                    y2={yPos(stats.lowBand)}
                    className="stroke-emerald-500/75"
                    strokeDasharray="4 4"
                    strokeWidth={1.2}
                  />
                  <text
                    x={padL + plotW + 5}
                    y={yPos(stats.lowBand) + 3}
                    className="fill-emerald-600 dark:fill-emerald-400 text-[10px] font-semibold"
                  >
                    -1σ {fmtN(stats.lowBand, 1)}×
                  </text>
                </>
              )}

              {/* Historical Path */}
              <path
                d={linePath}
                fill="none"
                className="stroke-primary"
                strokeWidth={2.4}
                strokeLinejoin="round"
                strokeLinecap="round"
              />

              {/* Connector to Current Live Point */}
              {stats.liveVal !== null && stats.liveVal > 0 && stats.pts.length > 0 && (
                <line
                  x1={xAt(stats.pts.length - 1)}
                  y1={yPos(stats.pts[stats.pts.length - 1].v)}
                  x2={liveX}
                  y2={yPos(stats.liveVal)}
                  className="stroke-primary/60"
                  strokeDasharray="3 3"
                  strokeWidth={1.6}
                />
              )}

              {/* Historical Points */}
              {stats.pts.map((pt, i) => (
                <g key={pt.y}>
                  <circle
                    cx={xAt(i)}
                    cy={yPos(pt.v)}
                    r={4}
                    className="fill-background stroke-primary"
                    strokeWidth={2}
                  />
                  <text
                    x={xAt(i)}
                    y={yPos(pt.v) - 8}
                    textAnchor="middle"
                    className="fill-foreground text-[10px] font-semibold tabular-nums"
                  >
                    {fmtN(pt.v, 1)}
                  </text>
                  <text
                    x={xAt(i)}
                    y={H - 8}
                    textAnchor="middle"
                    className="fill-muted-foreground text-[10px] tabular-nums"
                  >
                    {pt.y}
                  </text>
                </g>
              ))}

              {/* Current Live Marker */}
              {stats.liveVal !== null && stats.liveVal > 0 && (
                <g>
                  <circle
                    cx={liveX}
                    cy={yPos(stats.liveVal)}
                    r={5.5}
                    className="fill-amber-500 stroke-background"
                    strokeWidth={2}
                  />
                  <text
                    x={liveX}
                    y={yPos(stats.liveVal) - 9}
                    textAnchor="middle"
                    className="fill-amber-600 dark:fill-amber-400 text-[10px] font-extrabold tabular-nums"
                  >
                    {fmtN(stats.liveVal, 1)}×
                  </text>
                  <text
                    x={liveX}
                    y={H - 8}
                    textAnchor="middle"
                    className="fill-amber-600 dark:fill-amber-400 text-[10px] font-bold"
                  >
                    Nay
                  </text>
                </g>
              )}
            </svg>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs tabular-nums">
            <div className="rounded-lg border bg-background/70 px-3 py-1.5">
              <div className="text-[10px] text-muted-foreground">{metricLabel} Hiện tại</div>
              <div className="font-extrabold text-amber-600 dark:text-amber-400">
                {stats.liveVal !== null && stats.liveVal > 0 ? `${fmtN(stats.liveVal, 2)}×` : '-'}
              </div>
            </div>
            <div className="rounded-lg border bg-background/70 px-3 py-1.5">
              <div className="text-[10px] text-muted-foreground">Trung vị lịch sử</div>
              <div className="font-bold text-sky-600 dark:text-sky-400">
                {stats.median !== null ? `${fmtN(stats.median, 2)}×` : '-'}
              </div>
            </div>
            <div className="rounded-lg border bg-background/70 px-3 py-1.5">
              <div className="text-[10px] text-muted-foreground">Vùng rẻ (-1σ)</div>
              <div className="font-bold text-emerald-600 dark:text-emerald-400">
                ≤ {stats.lowBand !== null ? `${fmtN(stats.lowBand, 2)}×` : '-'}
              </div>
            </div>
            <div className="rounded-lg border bg-background/70 px-3 py-1.5">
              <div className="text-[10px] text-muted-foreground">Vùng đắt (+1σ)</div>
              <div className="font-bold text-rose-600 dark:text-rose-400">
                ≥ {stats.highBand !== null ? `${fmtN(stats.highBand, 2)}×` : '-'}
              </div>
            </div>
          </div>
        </>
      )}
    </section>
  );
}

// =========================================================================
// 2. ĐỊNH GIÁ 3 KỊCH BẢN (BEAR / BASE / BULL - KLARMAN & HOWARD MARKS)
// =========================================================================

export function ScenarioValuationCard({
  priceVnd,
  assumptions,
  result,
  onUpdateAssumptions,
}: {
  priceVnd: number;
  assumptions: ValuationAssumptions;
  result: FullValuationResult;
  onUpdateAssumptions: (patch: Partial<ValuationAssumptions>) => void;
}) {
  const { scenarios } = result;
  const probTotal =
    assumptions.scenarioBearProb + assumptions.scenarioBaseProb + assumptions.scenarioBullProb;

  return (
    <section className="rounded-2xl border bg-card p-4 sm:p-5 shadow-xs space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Scale className="h-4.5 w-4.5 text-primary shrink-0" />
          <div>
            <h2 className="text-sm sm:text-base font-bold tracking-tight">
              Định giá 3 Kịch bản (Bear / Base / Bull) &amp; Giá trị Kỳ vọng (Klarman - Marks)
            </h2>
            <p className="text-xs text-muted-foreground">
              Luôn kiểm tra kịch bản xấu nhất (Downside) và tỷ lệ bất đối xứng Lời/Lỗ trước khi giải ngân.
            </p>
          </div>
        </div>
        {scenarios.asymmetryRatio !== null && (
          <Badge
            variant="outline"
            className={cn(
              'text-[11px] font-bold',
              scenarios.asymmetryRatio >= 2
                ? 'border-emerald-500/40 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300'
                : 'border-amber-500/40 bg-amber-500/12 text-amber-700 dark:text-amber-300'
            )}
          >
            Tỷ lệ Bất đối xứng (Bull/Bear): {scenarios.asymmetryRatio >= 9.9 ? '>9×' : `${fmtN(scenarios.asymmetryRatio, 1)}×`}
          </Badge>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs tabular-nums">
        {/* Bear */}
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/[0.05] p-3 space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-bold text-rose-700 dark:text-rose-300">Kịch bản Xấu (Bear)</span>
            <span className="text-[10px] font-semibold text-muted-foreground">
              XS: {assumptions.scenarioBearProb}%
            </span>
          </div>
          <div className="text-xl font-extrabold text-rose-600 dark:text-rose-400">
            {fmtVnd(scenarios.bearPrice)}
          </div>
          <div className="text-[11px] font-semibold">
            So thị giá:{' '}
            <span
              className={
                (scenarios.bearDownsidePct ?? 0) >= 0
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-rose-600 dark:text-rose-400'
              }
            >
              {scenarios.bearDownsidePct !== null
                ? `${scenarios.bearDownsidePct >= 0 ? '+' : ''}${fmtN(scenarios.bearDownsidePct, 1)}%`
                : '-'}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-1.5 pt-1 border-t border-rose-500/20">
            <label className="text-[10px] text-muted-foreground">
              Chiết khấu %
              <input
                type="number"
                step={5}
                min={5}
                max={65}
                value={assumptions.scenarioBearHaircutPct}
                onChange={(e) => {
                  const n = parseFloat(e.target.value);
                  if (!Number.isNaN(n)) onUpdateAssumptions({ scenarioBearHaircutPct: n });
                }}
                className="no-spinner mt-0.5 h-7 w-full rounded border bg-background px-1.5 text-xs font-bold text-foreground outline-none"
              />
            </label>
            <label className="text-[10px] text-muted-foreground">
              Xác suất %
              <input
                type="number"
                step={5}
                min={0}
                max={100}
                value={assumptions.scenarioBearProb}
                onChange={(e) => {
                  const n = parseFloat(e.target.value);
                  if (!Number.isNaN(n)) onUpdateAssumptions({ scenarioBearProb: n });
                }}
                className="no-spinner mt-0.5 h-7 w-full rounded border bg-background px-1.5 text-xs font-bold text-foreground outline-none"
              />
            </label>
          </div>
        </div>

        {/* Base */}
        <div className="rounded-xl border border-sky-500/30 bg-sky-500/[0.05] p-3 space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-bold text-sky-700 dark:text-sky-300">Kịch bản Cơ sở (Base)</span>
            <span className="text-[10px] font-semibold text-muted-foreground">
              XS: {assumptions.scenarioBaseProb}%
            </span>
          </div>
          <div className="text-xl font-extrabold text-primary">{fmtVnd(scenarios.basePrice)}</div>
          <div className="text-[11px] font-semibold text-muted-foreground">
            Trung vị {result.composite.count} phương pháp chọn
          </div>
          <div className="pt-1 border-t border-sky-500/20">
            <label className="text-[10px] text-muted-foreground block">
              Xác suất Cơ sở %
              <input
                type="number"
                step={5}
                min={0}
                max={100}
                value={assumptions.scenarioBaseProb}
                onChange={(e) => {
                  const n = parseFloat(e.target.value);
                  if (!Number.isNaN(n)) onUpdateAssumptions({ scenarioBaseProb: n });
                }}
                className="no-spinner mt-0.5 h-7 w-full rounded border bg-background px-1.5 text-xs font-bold text-foreground outline-none"
              />
            </label>
          </div>
        </div>

        {/* Bull */}
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/[0.05] p-3 space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-bold text-emerald-700 dark:text-emerald-300">Kịch bản Tốt (Bull)</span>
            <span className="text-[10px] font-semibold text-muted-foreground">
              XS: {assumptions.scenarioBullProb}%
            </span>
          </div>
          <div className="text-xl font-extrabold text-emerald-600 dark:text-emerald-400">
            {fmtVnd(scenarios.bullPrice)}
          </div>
          <div className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
            {priceVnd > 0 && scenarios.bullPrice
              ? `+${fmtN(((scenarios.bullPrice - priceVnd) / priceVnd) * 100, 1)}% so thị giá`
              : '-'}
          </div>
          <div className="grid grid-cols-2 gap-1.5 pt-1 border-t border-emerald-500/20">
            <label className="text-[10px] text-muted-foreground">
              Tăng thêm %
              <input
                type="number"
                step={5}
                min={5}
                max={100}
                value={assumptions.scenarioBullBoostPct}
                onChange={(e) => {
                  const n = parseFloat(e.target.value);
                  if (!Number.isNaN(n)) onUpdateAssumptions({ scenarioBullBoostPct: n });
                }}
                className="no-spinner mt-0.5 h-7 w-full rounded border bg-background px-1.5 text-xs font-bold text-foreground outline-none"
              />
            </label>
            <label className="text-[10px] text-muted-foreground">
              Xác suất %
              <input
                type="number"
                step={5}
                min={0}
                max={100}
                value={assumptions.scenarioBullProb}
                onChange={(e) => {
                  const n = parseFloat(e.target.value);
                  if (!Number.isNaN(n)) onUpdateAssumptions({ scenarioBullProb: n });
                }}
                className="no-spinner mt-0.5 h-7 w-full rounded border bg-background px-1.5 text-xs font-bold text-foreground outline-none"
              />
            </label>
          </div>
        </div>

        {/* Probability-Weighted Expected Value */}
        <div className="rounded-xl border-2 border-primary/35 bg-primary/[0.05] p-3 flex flex-col justify-between space-y-2">
          <div>
            <div className="text-[11px] font-bold text-primary uppercase tracking-wide">
              Giá trị Kỳ vọng (EV)
            </div>
            <div className="text-2xl font-extrabold text-primary mt-1">
              {fmtVnd(scenarios.expectedPrice)}
            </div>
            <div className="text-xs font-bold mt-1">
              Upside EV:{' '}
              <span
                className={
                  (scenarios.expectedUpsidePct ?? 0) >= 0
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-rose-600 dark:text-rose-400'
                }
              >
                {scenarios.expectedUpsidePct !== null
                  ? `${scenarios.expectedUpsidePct >= 0 ? '+' : ''}${fmtN(scenarios.expectedUpsidePct, 1)}%`
                  : '-'}
              </span>
            </div>
          </div>
          <div className="text-[10px] text-muted-foreground border-t border-primary/20 pt-1.5">
            Tổng trọng số: <strong>{probTotal}%</strong> (tự chuẩn hóa về 100%). Thị giá hiện tại:{' '}
            <strong>{fmtVnd(priceVnd)}</strong>.
          </div>
        </div>
      </div>
    </section>
  );
}

// =========================================================================
// 3. BỘ TÍNH WACC (CAPM + CHI PHÍ NỢ SAU THUẾ)
// =========================================================================

export function WaccBuilderCard({
  raw,
  assumptions,
  result,
  onUpdateAssumptions,
}: {
  raw: ValuationTickerRaw;
  assumptions: ValuationAssumptions;
  result: FullValuationResult;
  onUpdateAssumptions: (patch: Partial<ValuationAssumptions>) => void;
}) {
  const { wacc } = result;
  return (
    <div className="rounded-xl border border-primary/25 bg-primary/[0.03] p-3.5 space-y-2.5 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 font-bold text-primary">
          <SlidersHorizontal className="h-3.5 w-3.5" />
          <span>Bộ tính WACC &amp; Chi phí Vốn Chủ (CAPM)</span>
          {raw.beta !== null && raw.beta !== undefined && (
            <Badge variant="outline" className="text-[10px]">
              Beta thị trường: {fmtN(raw.beta, 2)}
            </Badge>
          )}
        </div>
        <div className="flex items-center gap-1.5 flex-wrap">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onUpdateAssumptions({ dcfDiscountR: Number(wacc.waccPct.toFixed(1)) })}
            className="h-7 text-[11px]"
          >
            Áp WACC ({fmtN(wacc.waccPct, 1)}%) vào r
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() =>
              onUpdateAssumptions({
                dcfDiscountR: Number(wacc.costOfEquityPct.toFixed(1)),
                pbCostOfEquity: Number(wacc.costOfEquityPct.toFixed(1)),
              })
            }
            className="h-7 text-[11px]"
          >
            Áp Ke ({fmtN(wacc.costOfEquityPct, 1)}%)
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {[
          { lbl: 'Phi rủi ro Rf (TPCP 10Y)', key: 'waccRiskFreePct' as const, suf: '%', step: 0.25 },
          { lbl: 'Phần bù rủi ro ERP (VN)', key: 'waccErpPct' as const, suf: '%', step: 0.5 },
          { lbl: 'Hệ số Beta (β)', key: 'waccBeta' as const, suf: '×', step: 0.05 },
          { lbl: 'Lãi vay trước thuế (Kd)', key: 'waccCostOfDebtPct' as const, suf: '%', step: 0.5 },
        ].map((f) => (
          <label key={f.key} className="flex flex-col gap-0.5">
            <span className="text-[10px] text-muted-foreground">{f.lbl}</span>
            <div className="inline-flex h-8 items-center rounded-lg border border-input bg-background px-2">
              <input
                type="number"
                step={f.step}
                value={assumptions[f.key]}
                onChange={(e) => {
                  const n = parseFloat(e.target.value);
                  if (!Number.isNaN(n)) onUpdateAssumptions({ [f.key]: n });
                }}
                className="no-spinner h-full w-full bg-transparent text-xs font-bold tabular-nums outline-none"
              />
              <span className="text-[10px] text-muted-foreground ml-1">{f.suf}</span>
            </div>
          </label>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-muted-foreground tabular-nums">
        <span>
          Ke = Rf + β×ERP = <strong className="text-foreground">{fmtN(wacc.costOfEquityPct, 2)}%</strong> ({fmtN(wacc.equityWeightPct, 0)}% vốn)
        </span>
        <span>
          Kd sau thuế = <strong className="text-foreground">{fmtN(wacc.afterTaxCostOfDebtPct, 2)}%</strong> ({fmtN(wacc.debtWeightPct, 0)}% nợ)
        </span>
        <span>
          WACC ước tính = <strong className="text-primary">{fmtN(wacc.waccPct, 2)}%</strong>
        </span>
      </div>
    </div>
  );
}

// =========================================================================
// 4. BỘ CHỈ SỐ NGÂN HÀNG CHUYÊN SÂU (NIM, CIR, NPL, LLR, LDR, ROA, ROE)
// =========================================================================

export function BankDeepDiveCard({
  ticker,
  bk,
  roeTtmPct,
}: {
  ticker: string;
  bk: ValuationBankRaw;
  roeTtmPct: number | null;
}) {
  const tiles = [
    {
      lbl: 'NIM (Biên lãi ròng)',
      val: bk.nim !== null ? `${fmtN(bk.nim, 2)}%` : '-',
      good: (bk.nim ?? 0) >= 3.5,
      bad: bk.nim !== null && bk.nim < 2.2,
      hint: 'Đẹp ≥ 3,5%',
    },
    {
      lbl: 'CIR (Chi phí / TN)',
      val: bk.cir !== null ? `${fmtN(bk.cir, 1)}%` : '-',
      good: bk.cir !== null && bk.cir <= 38,
      bad: (bk.cir ?? 0) > 55,
      hint: 'Đẹp ≤ 38%',
    },
    {
      lbl: 'NPL (Tỷ lệ nợ xấu)',
      val: bk.npl !== null ? `${fmtN(bk.npl, 2)}%` : '-',
      good: bk.npl !== null && bk.npl <= 1.5,
      bad: (bk.npl ?? 0) > 3.0,
      hint: 'An toàn ≤ 2,0%',
    },
    {
      lbl: 'LLR (Bao phủ nợ xấu)',
      val: bk.llr !== null ? `${fmtN(bk.llr, 0)}%` : '-',
      good: (bk.llr ?? 0) >= 120,
      bad: bk.llr !== null && bk.llr < 60,
      hint: 'Pháo đài ≥ 100%',
    },
    {
      lbl: 'Nợ quá hạn (N2-N5)',
      val: bk.overdue !== null ? `${fmtN(bk.overdue, 2)}%` : '-',
      good: bk.overdue !== null && bk.overdue <= 2.5,
      bad: (bk.overdue ?? 0) > 5.0,
      hint: 'Cảnh báo sớm NPL',
    },
    {
      lbl: 'LDR (Cho vay / Huy động)',
      val: bk.ldr !== null ? `${fmtN(bk.ldr, 1)}%` : '-',
      good: bk.ldr !== null && bk.ldr <= 95,
      bad: (bk.ldr ?? 0) > 115,
      hint: 'Thanh khoản vốn',
    },
    {
      lbl: 'VCSH / Tổng tài sản',
      val: bk.eqToTa !== null ? `${fmtN(bk.eqToTa, 2)}%` : '-',
      good: (bk.eqToTa ?? 0) >= 9,
      bad: bk.eqToTa !== null && bk.eqToTa < 6,
      hint: 'Bộ đệm vốn (CAR proxy)',
    },
    {
      lbl: 'ROA / ROE (TTM)',
      val: `${bk.roa !== null ? `${fmtN(bk.roa, 2)}%` : '-'} / ${roeTtmPct !== null ? `${fmtN(roeTtmPct, 1)}%` : '-'}`,
      good: (roeTtmPct ?? 0) >= 16,
      bad: roeTtmPct !== null && roeTtmPct < 10,
      hint: `Chi phí TD: ${bk.creditCost !== null ? `${fmtN(bk.creditCost, 2)}%` : '-'}`,
    },
  ];

  return (
    <section className="rounded-2xl border border-violet-500/30 bg-violet-500/[0.04] p-4 sm:p-5 shadow-xs space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Landmark className="h-4.5 w-4.5 text-violet-600 dark:text-violet-400" />
          <div>
            <h2 className="text-sm sm:text-base font-bold tracking-tight">
              Hồ sơ Sức khỏe Ngân hàng ({ticker}) - Bộ chỉ số Chuyên sâu
            </h2>
            <p className="text-xs text-muted-foreground">
              Tăng trưởng tín dụng YoY:{' '}
              <strong>
                {bk.loanGrowth !== null ? `${bk.loanGrowth >= 0 ? '+' : ''}${fmtN(bk.loanGrowth, 1)}%` : '-'}
              </strong>{' '}
              • Tỷ trọng Thu nhập lãi thuần (NII/TOI):{' '}
              <strong>{bk.niiShare !== null ? `${fmtN(bk.niiShare, 1)}%` : '-'}</strong>
            </p>
          </div>
        </div>
        <Badge variant="outline" className="text-[10px] border-violet-500/35 text-violet-700 dark:text-violet-300">
          Dùng P/B-ROE &amp; Residual Income (RIM)
        </Badge>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs tabular-nums">
        {tiles.map((t) => (
          <div key={t.lbl} className="rounded-xl border bg-card p-2.5">
            <div className="text-[10px] text-muted-foreground">{t.lbl}</div>
            <div
              className={cn(
                'text-sm sm:text-base font-extrabold mt-0.5',
                t.good
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : t.bad
                    ? 'text-rose-600 dark:text-rose-400'
                    : 'text-foreground'
              )}
            >
              {t.val}
            </div>
            <div className="text-[10px] text-muted-foreground mt-0.5">{t.hint}</div>
          </div>
        ))}
      </div>
    </section>
  );
}

// =========================================================================
// 5. BẢNG SO SÁNH ĐỐI THỦ CÙNG NGÀNH (PEER TABLE)
// =========================================================================

export function PeerComparisonTable({
  industry,
  peers,
  onSelectTicker,
}: {
  industry: string;
  peers: PeerComparisonRow[];
  onSelectTicker: (ticker: string) => void;
}) {
  if (peers.length <= 1) return null;

  const medianOf = (vals: Array<number | null>): number | null => {
    const clean = vals.filter((v): v is number => v !== null && Number.isFinite(v)).sort((a, b) => a - b);
    if (clean.length === 0) return null;
    const mid = Math.floor(clean.length / 2);
    return clean.length % 2 === 1 ? clean[mid] : (clean[mid - 1] + clean[mid]) / 2;
  };

  const medPe = medianOf(peers.map((p) => p.pe));
  const medPb = medianOf(peers.map((p) => p.pb));
  const medEvEbit = medianOf(peers.map((p) => p.evEbit));
  const medRoe = medianOf(peers.map((p) => p.roe));
  const medFcfY = medianOf(peers.map((p) => p.fcfYield));
  const medMoat = medianOf(peers.map((p) => p.moatScore));

  return (
    <section className="rounded-2xl border bg-card p-4 sm:p-5 shadow-xs space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Building2 className="h-4.5 w-4.5 text-primary" />
          <div>
            <h2 className="text-sm sm:text-base font-bold tracking-tight">
              So sánh Đối thủ Cùng ngành ({industry} - Top {peers.length} DN)
            </h2>
            <p className="text-xs text-muted-foreground">
              Kiểm tra xem cổ phiếu có thực sự rẻ tương đối so với các doanh nghiệp đầu ngành hay không. Nhấn vào dòng để chuyển sang định giá đối thủ.
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
          <Layers className="h-3.5 w-3.5" />
          <span>Xếp theo Vốn hóa</span>
        </span>
      </div>

      <div className="overflow-x-auto rounded-xl border bctc-scroll">
        <table className="w-full text-xs tabular-nums">
          <thead>
            <tr className="border-b bg-muted/60 text-muted-foreground">
              <th className="px-3 py-2 text-left font-semibold min-w-[140px]">Mã CK</th>
              <th className="px-2.5 py-2 text-right font-semibold">Vốn hóa</th>
              <th className="px-2.5 py-2 text-right font-semibold">ADTV 20P</th>
              <th className="px-2.5 py-2 text-right font-semibold">Con Hào</th>
              <th className="px-2.5 py-2 text-right font-semibold">P/E</th>
              <th className="px-2.5 py-2 text-right font-semibold">P/B</th>
              <th className="px-2.5 py-2 text-right font-semibold">EV/EBIT</th>
              <th className="px-2.5 py-2 text-right font-semibold">ROE</th>
              <th className="px-2.5 py-2 text-right font-semibold">FCF Yield</th>
              <th className="px-2.5 py-2 text-right font-semibold">Nợ ròng/VCSH</th>
            </tr>
          </thead>
          <tbody>
            {peers.map((p) => (
              <tr
                key={p.ticker}
                onClick={() => !p.isTarget && onSelectTicker(p.ticker)}
                className={cn(
                  'border-b border-border/50 transition-colors',
                  p.isTarget
                    ? 'bg-primary/[0.09] font-bold'
                    : 'hover:bg-accent/55 cursor-pointer'
                )}
              >
                <td className="px-3 py-2">
                  <div className="flex items-center gap-1.5">
                    <span className={cn('font-extrabold', p.isTarget && 'text-primary')}>
                      {p.ticker}
                    </span>
                    <span
                      className={cn(
                        'rounded border px-1 py-0 text-[9px] font-semibold',
                        EXCHANGE_BADGE_CLASS[p.exchange] || EXCHANGE_BADGE_CLASS.UPCOM
                      )}
                    >
                      {p.exchange}
                    </span>
                    {p.isTarget && (
                      <span className="rounded bg-primary px-1 py-0 text-[9px] text-primary-foreground">
                        Đang xem
                      </span>
                    )}
                  </div>
                  <div className="truncate text-[10px] text-muted-foreground max-w-[145px] font-normal">
                    {p.name}
                  </div>
                </td>
                <td className="px-2.5 py-2 text-right whitespace-nowrap">{fmtMc(p.marketCapB)}</td>
                <td className="px-2.5 py-2 text-right whitespace-nowrap text-muted-foreground">
                  {p.adtv20B !== null ? `${fmtN(p.adtv20B, 1)} tỷ` : '-'}
                </td>
                <td className="px-2.5 py-2 text-right whitespace-nowrap">
                  {p.moatScore !== null ? (
                    <span
                      className={cn(
                        'font-bold',
                        p.moatScore >= 75
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : p.moatScore >= 55
                            ? 'text-sky-600 dark:text-sky-400'
                            : 'text-muted-foreground'
                      )}
                    >
                      {p.moatScore}
                    </span>
                  ) : (
                    '-'
                  )}
                </td>
                <td className="px-2.5 py-2 text-right whitespace-nowrap">
                  {p.pe !== null ? `${fmtN(p.pe, 1)}×` : '-'}
                </td>
                <td className="px-2.5 py-2 text-right whitespace-nowrap">
                  {p.pb !== null ? `${fmtN(p.pb, 2)}×` : '-'}
                </td>
                <td className="px-2.5 py-2 text-right whitespace-nowrap">
                  {p.evEbit !== null ? `${fmtN(p.evEbit, 1)}×` : '-'}
                </td>
                <td
                  className={cn(
                    'px-2.5 py-2 text-right whitespace-nowrap',
                    (p.roe ?? 0) >= 15 && 'text-emerald-600 dark:text-emerald-400 font-semibold'
                  )}
                >
                  {p.roe !== null ? `${fmtN(p.roe, 1)}%` : '-'}
                </td>
                <td className="px-2.5 py-2 text-right whitespace-nowrap">
                  {p.fcfYield !== null ? `${fmtN(p.fcfYield, 1)}%` : '-'}
                </td>
                <td
                  className={cn(
                    'px-2.5 py-2 text-right whitespace-nowrap',
                    p.netDebtToEq !== null && p.netDebtToEq <= 0
                      ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
                      : ''
                  )}
                >
                  {p.netDebtToEq !== null ? `${fmtN(p.netDebtToEq, 2)}×` : '-'}
                </td>
              </tr>
            ))}
            <tr className="bg-muted/45 font-bold text-foreground">
              <td className="px-3 py-2 flex items-center gap-1">
                <TrendingUp className="h-3.5 w-3.5 text-primary" />
                <span>Trung vị nhóm đối thủ</span>
              </td>
              <td className="px-2.5 py-2 text-right text-muted-foreground">-</td>
              <td className="px-2.5 py-2 text-right text-muted-foreground">-</td>
              <td className="px-2.5 py-2 text-right">{medMoat !== null ? fmtN(medMoat, 0) : '-'}</td>
              <td className="px-2.5 py-2 text-right">{medPe !== null ? `${fmtN(medPe, 1)}×` : '-'}</td>
              <td className="px-2.5 py-2 text-right">{medPb !== null ? `${fmtN(medPb, 2)}×` : '-'}</td>
              <td className="px-2.5 py-2 text-right">{medEvEbit !== null ? `${fmtN(medEvEbit, 1)}×` : '-'}</td>
              <td className="px-2.5 py-2 text-right">{medRoe !== null ? `${fmtN(medRoe, 1)}%` : '-'}</td>
              <td className="px-2.5 py-2 text-right">{medFcfY !== null ? `${fmtN(medFcfY, 1)}%` : '-'}</td>
              <td className="px-2.5 py-2 text-right text-muted-foreground">-</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  );
}

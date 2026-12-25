import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Coins,
  Info,
  Layers,
  Plus,
  RefreshCw,
  Scale,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  BankDeepDiveCard,
  HistoricalValuationBandChart,
  PeerComparisonTable,
  ScenarioValuationCard,
  WaccBuilderCard,
} from '@/components/ValuationCharts';
import { SECTOR_ARCHETYPES } from '@/lib/valuationEngine';
import { cn } from '@/lib/utils';
import type {
  DcfCashFlowMode,
  DcfTerminalMode,
  DdmBaseMode,
  FullValuationResult,
  IndustryBenchmark,
  PeerComparisonRow,
  RnavAdjustmentItem,
  ValuationAssumptions,
  ValuationMethodId,
  ValuationTickerRaw,
} from '@/types/valuation';

export type ValuationWorkbenchTab = 'summary' | 'intrinsic' | 'relative' | 'asset';

interface ValuationModelsPanelProps {
  tab: ValuationWorkbenchTab;
  raw: ValuationTickerRaw;
  benchmark?: IndustryBenchmark;
  peers?: PeerComparisonRow[];
  assumptions: ValuationAssumptions;
  result: FullValuationResult;
  onUpdateAssumptions: (patch: Partial<ValuationAssumptions>) => void;
  onToggleMethod: (id: ValuationMethodId) => void;
  onSelectPeerTicker?: (ticker: string) => void;
}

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

function NumField({
  label,
  value,
  onChange,
  suffix,
  step = 0.5,
  min,
  max,
  placeholder,
  className,
}: {
  label: string;
  value: number | string;
  onChange: (raw: string) => void;
  suffix?: string;
  step?: number;
  min?: number;
  max?: number;
  placeholder?: string;
  className?: string;
}) {
  return (
    <label className={cn('flex flex-col gap-1 min-w-0', className)}>
      <span className="text-[11px] font-medium text-muted-foreground truncate">{label}</span>
      <div className="inline-flex h-8.5 items-center rounded-lg border border-input bg-background px-2.5 focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/35">
        <input
          type="number"
          step={step}
          min={min}
          max={max}
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="no-spinner h-full w-full min-w-0 bg-transparent text-xs font-semibold tabular-nums text-foreground outline-none"
        />
        {suffix && (
          <span className="ml-1.5 shrink-0 text-[11px] font-medium text-muted-foreground">
            {suffix}
          </span>
        )}
      </div>
    </label>
  );
}

export function ValuationModelsPanel({
  tab,
  raw,
  benchmark,
  peers = [],
  assumptions,
  result,
  onUpdateAssumptions,
  onToggleMethod,
  onSelectPeerTicker,
}: ValuationModelsPanelProps) {
  const {
    base,
    dcf,
    ddm,
    pePeg,
    pbRoe,
    rim,
    evMultiples,
    fcfYield,
    rnav,
    ncav,
    reverseDcf,
    methods,
    composite,
  } = result;
  const P0 = base.priceVnd;
  const isFinancial = raw.ct !== 'corp';

  // =========================================================================
  // TAB 1: TỔNG HỢP + FOOTBALL FIELD + REVERSE DCF + ĐỐI CHIẾU TT99/TTM
  // =========================================================================
  if (tab === 'summary') {
    const validMethodPrices = methods
      .filter((m) => m.fairPrice !== null && m.fairPrice > 0)
      .map((m) => m.fairPrice as number);
    const scaleMax = Math.max(P0 * 1.35, ...validMethodPrices, 1000) * 1.08;
    const pctPos = (price: number) => `${Math.min(100, Math.max(0, (price / scaleMax) * 100))}%`;

    const revStatusStyle = {
      attractive: 'border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
      reasonable: 'border-sky-500/35 bg-sky-500/10 text-sky-700 dark:text-sky-300',
      demanding: 'border-amber-500/35 bg-amber-500/10 text-amber-700 dark:text-amber-300',
      extreme: 'border-rose-500/35 bg-rose-500/10 text-rose-700 dark:text-rose-300',
      na: 'border-border bg-muted/50 text-muted-foreground',
    }[reverseDcf.status];

    return (
      <div className="space-y-4">
        {/* 1. Football Field Chart + Method Inclusion Checkboxes */}
        <section className="rounded-2xl border bg-card p-4 sm:p-5 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm sm:text-base font-bold tracking-tight">
                So sánh Khoảng Giá Trị Thực theo 8 Công Cụ (Football Field)
              </h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                Tích chọn các phương pháp phù hợp để tổng hợp thành{' '}
                <strong>Khoảng giá trị hợp lý</strong> &amp; <strong>Vùng mua Biên an toàn</strong>.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-[11px] text-muted-foreground">
              <div className="inline-flex items-center gap-1 rounded-lg border bg-muted/55 p-0.5 text-[11px] font-semibold">
                <span className="px-1.5 text-[10px] text-muted-foreground font-medium">
                  Kỳ hạn quy đổi:
                </span>
                {([3, 5] as const).map((yr) => (
                  <button
                    key={yr}
                    type="button"
                    onClick={() => onUpdateAssumptions({ expectedReturnHorizon: yr })}
                    className={cn(
                      'rounded-md px-2 py-0.5 transition-colors cursor-pointer',
                      assumptions.expectedReturnHorizon === yr
                        ? 'bg-card text-primary shadow-2xs'
                        : 'text-muted-foreground hover:text-foreground'
                    )}
                  >
                    {yr}N
                  </button>
                ))}
              </div>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3 w-0.5 bg-rose-500 inline-block" /> Thị giá ({fmtVnd(P0)})
              </span>
              {composite.buyZoneMid && (
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-3 w-0.5 bg-emerald-500 inline-block" /> Vùng mua ({fmtVnd(composite.buyZoneMid)})
                </span>
              )}
            </div>
          </div>

          <div className="hidden md:grid md:grid-cols-12 items-center gap-2 px-3 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
            <div className="md:col-span-4">Phương pháp &amp; Giả định</div>
            <div className="md:col-span-4">So với thị giá hiện tại</div>
            <div className="md:col-span-4 grid grid-cols-3 text-right gap-1.5">
              <span>Giá hợp lý</span>
              <span>Upside</span>
              <span>Kỳ vọng %/N</span>
            </div>
          </div>

          <div className="space-y-2.5">
            {methods.map((m) => {
              const checked = assumptions.selectedMethods.includes(m.id);
              const fp = m.fairPrice;
              const isAbove = fp !== null && P0 > 0 && fp >= P0;
              const er = m.expectedAnnualReturnPct;
              const dep = assumptions.depositRatePct;
              return (
                <div
                  key={m.id}
                  className={cn(
                    'grid grid-cols-1 md:grid-cols-12 items-center gap-2 rounded-xl border px-3 py-2.5 transition-colors',
                    checked
                      ? 'border-primary/40 bg-primary/[0.025]'
                      : 'border-border/70 bg-background/50',
                    !m.applicable && 'opacity-55'
                  )}
                >
                  {/* Checkbox + Label */}
                  <div className="md:col-span-4 flex items-start gap-2.5 min-w-0">
                    <button
                      type="button"
                      disabled={!m.applicable || fp === null}
                      onClick={() => onToggleMethod(m.id)}
                      aria-pressed={checked}
                      className={cn(
                        'mt-0.5 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded border transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed',
                        checked
                          ? 'border-primary bg-primary text-primary-foreground'
                          : 'border-input bg-background hover:border-primary/60'
                      )}
                    >
                      {checked && <Check className="h-3 w-3 stroke-[3]" />}
                    </button>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-xs font-semibold text-foreground">{m.label}</span>
                        {m.isPrimary && (
                          <Badge variant="default" className="px-1.5 py-0 text-[9px]">
                            Chính
                          </Badge>
                        )}
                        {m.isCrossCheck && (
                          <Badge variant="secondary" className="px-1.5 py-0 text-[9px]">
                            Kiểm chứng
                          </Badge>
                        )}
                      </div>
                      <p className="text-[11px] text-muted-foreground truncate mt-0.5">
                        {m.applicable ? m.detail : 'Không áp dụng cho nhóm ngành này'}
                      </p>
                    </div>
                  </div>

                  {/* Visual Horizontal Bar */}
                  <div className="md:col-span-4 relative h-7 flex items-center">
                    <div className="relative h-2.5 w-full rounded-full bg-muted overflow-visible">
                      {fp !== null && fp > 0 && (
                        <div
                          className={cn(
                            'h-full rounded-full transition-all',
                            m.id === 'ncav'
                              ? 'bg-amber-500/75'
                              : isAbove
                                ? 'bg-emerald-500/75'
                                : 'bg-sky-500/70'
                          )}
                          style={{ width: pctPos(fp) }}
                        />
                      )}
                      {/* Market Price Reference Line */}
                      {P0 > 0 && (
                        <div
                          className="absolute -top-2 -bottom-2 w-0.5 bg-rose-500 z-10"
                          style={{ left: pctPos(P0) }}
                          title={`Thị giá hiện tại: ${fmtVnd(P0)}`}
                        />
                      )}
                      {/* Buy Zone Mid Line */}
                      {composite.buyZoneMid && composite.buyZoneMid > 0 && (
                        <div
                          className="absolute -top-1.5 -bottom-1.5 w-0.5 bg-emerald-600/80 dark:bg-emerald-400/80 z-10 border-l border-dashed"
                          style={{ left: pctPos(composite.buyZoneMid) }}
                          title={`Vùng mua Biên an toàn: ${fmtVnd(composite.buyZoneMid)}`}
                        />
                      )}
                    </div>
                  </div>

                  {/* Price, Upside & Expected Annual Return */}
                  <div className="md:col-span-4 grid grid-cols-3 items-center gap-1.5 tabular-nums text-right">
                    <span className="text-xs sm:text-sm font-extrabold text-foreground text-left md:text-right">
                      {fmtVnd(fp)}
                    </span>
                    <div className="flex justify-center md:justify-end">
                      {m.upsidePct !== null ? (
                        <span
                          className={cn(
                            'rounded-md px-1.5 py-0.5 text-[11px] font-bold min-w-[54px] text-right',
                            m.upsidePct >= 20
                              ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                              : m.upsidePct >= 0
                                ? 'bg-sky-500/12 text-sky-700 dark:text-sky-300'
                                : 'bg-rose-500/12 text-rose-700 dark:text-rose-300'
                          )}
                        >
                          {m.upsidePct >= 0 ? '+' : ''}
                          {fmtN(m.upsidePct, 1)}%
                        </span>
                      ) : (
                        <span className="text-xs text-muted-foreground">-</span>
                      )}
                    </div>
                    <div className="flex justify-end">
                      {er !== null ? (
                        <span
                          title={m.expectedReturnNote}
                          className={cn(
                            'rounded-md border px-1.5 py-0.5 text-[11px] font-bold min-w-[62px] text-right cursor-help',
                            er >= 12
                              ? 'border-emerald-500/35 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                              : er >= dep
                                ? 'border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-300'
                                : 'border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300'
                          )}
                        >
                          {er >= 0 ? '+' : ''}
                          {fmtN(er, 1)}%
                        </span>
                      ) : (
                        <span className="text-xs text-muted-foreground">-</span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-border/60 text-[11px] text-muted-foreground">
            <span>
              Mốc so sánh lợi nhuận/năm: <strong>Gửi tiết kiệm 12T ≈ {assumptions.depositRatePct}%</strong>{' '}
              • <strong>Kỳ vọng cổ phiếu ≥ 12%/năm</strong> (r DCF: {assumptions.dcfDiscountR}%).
            </span>
            <span>
              Di chuột vào ô <strong>Kỳ vọng %/N</strong> để xem công thức riêng (IRR / D₁/P₀+g / CAGR{' '}
              {assumptions.expectedReturnHorizon}N).
            </span>
          </div>
        </section>

        {/* Bank Deep-Dive Card (chỉ hiển thị cho Ngân hàng) */}
        {raw.ct === 'bank' && raw.bk && (
          <BankDeepDiveCard ticker={raw.t} bk={raw.bk} roeTtmPct={base.roeTtmPct} />
        )}

        {/* 2. Định giá 3 Kịch bản Bear / Base / Bull */}
        <ScenarioValuationCard
          priceVnd={P0}
          assumptions={assumptions}
          result={result}
          onUpdateAssumptions={onUpdateAssumptions}
        />

        {/* 3. Biểu đồ Dải định giá lịch sử 5-10 năm (P/E, P/B, EV/EBIT Band) */}
        {raw.ser && raw.ser.length > 0 && (
          <HistoricalValuationBandChart
            ticker={raw.t}
            isFinancial={isFinancial}
            series={raw.ser}
            currentPE={base.currentPE}
            currentPB={base.currentPB}
            currentEvEbit={base.currentEvEbit}
          />
        )}

        {/* 4. Reverse DCF (Định giá ngược) */}
        <section className="rounded-2xl border bg-card p-4 sm:p-5 shadow-xs space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <RefreshCw className="h-4.5 w-4.5 text-primary" />
              <div>
                <h2 className="text-sm sm:text-base font-bold tracking-tight">
                  Định giá ngược (Reverse DCF) - Thị trường đang kỳ vọng gì?
                </h2>
                <p className="text-xs text-muted-foreground">
                  Đặt thẳng thị giá hiện tại làm kết quả để giải ngược tốc độ tăng trưởng dòng tiền
                  mà thị trường đang ngầm đòi hỏi.
                </p>
              </div>
            </div>

            <div className="inline-flex rounded-lg border bg-muted/60 p-0.5 text-xs font-semibold">
              {([5, 10] as const).map((yr) => (
                <button
                  key={yr}
                  type="button"
                  onClick={() => onUpdateAssumptions({ reverseDcfYears: yr })}
                  className={cn(
                    'rounded-md px-3 py-1 transition-colors cursor-pointer',
                    assumptions.reverseDcfYears === yr
                      ? 'bg-card text-primary shadow-2xs'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  Khung {yr} năm
                </button>
              ))}
            </div>
          </div>

          <div className={cn('rounded-xl border p-4 space-y-2.5', revStatusStyle)}>
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <div>
                <div className="text-xs font-semibold opacity-85">
                  Tăng trưởng dòng tiền ngầm định ({assumptions.reverseDcfYears} năm tới, với r ={' '}
                  {assumptions.dcfDiscountR}%, g∞ = {assumptions.dcfTerminalG}%)
                </div>
                <div className="text-2xl sm:text-3xl font-extrabold tabular-nums mt-0.5">
                  {reverseDcf.valid && reverseDcf.impliedGrowthPct !== null
                    ? `${reverseDcf.impliedGrowthPct > 0 ? '+' : ''}${fmtN(reverseDcf.impliedGrowthPct, 1)}% / năm`
                    : 'Không khả dụng'}
                </div>
              </div>

              <div className="text-xs space-y-0.5 text-right tabular-nums">
                <div>
                  Dòng tiền gốc ({assumptions.dcfMode.toUpperCase()}):{' '}
                  <strong>{fmtB(reverseDcf.cf0B)}</strong>
                </div>
                <div>
                  {raw.h.gYrs ? `CAGR ${raw.h.gYrs}N` : 'CAGR 5N'} - DT:{' '}
                  <strong>{raw.h.revG5 !== null ? `${fmtN(raw.h.revG5, 1)}%` : '-'}</strong> • LNST:{' '}
                  <strong>{raw.h.npmG5 !== null ? `${fmtN(raw.h.npmG5, 1)}%` : '-'}</strong>
                </div>
              </div>
            </div>
            <p className="text-xs leading-relaxed font-medium">{reverseDcf.verdict}</p>
          </div>
        </section>

        {/* 3. BCTC TTM & TT99/2025 Audit Snapshot */}
        <section className="rounded-2xl border bg-card p-4 sm:p-5 shadow-xs space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold tracking-tight">
                Số liệu gốc trích xuất tự động từ BCTC (TT99/2025 &amp; TTM)
              </h2>
              <p className="text-xs text-muted-foreground">
                Báo cáo tình hình tài chính kỳ <strong>{raw.bs.p}</strong>
                {raw.bs.tt99 ? ' (Thông tư 99/2025/TT-BTC)' : ''} • KQKD:{' '}
                <strong>{raw.ttm.isLbl}</strong> • LCTT: <strong>{raw.ttm.cfLbl}</strong>
              </p>
            </div>
            {raw.bs.tt99 && (
              <Badge variant="gain" className="text-[10px]">
                Đã ánh xạ chuẩn TT99/2025
              </Badge>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2 text-xs">
            {[
              {
                lbl: base.ltFinInvB > 0 ? 'Tiền, HTM & ĐTTC DH' : 'Tiền & HTM ròng',
                code:
                  base.ltFinInvB > 0
                    ? `110+123 (${fmtB(base.cashAndHtmB, 0)}) + ĐTTC (${fmtB(base.ltFinInvB, 0)})`
                    : raw.bs.htmProv
                      ? '110 + 123 (trừ DP 11457)'
                      : 'Mã 110 + 123',
                val: fmtB(base.cashAndHtmB + base.ltFinInvB),
              },
              {
                lbl: 'Tổng nợ vay',
                code: raw.bs.tt99 ? 'Mã 321 + 339 (TT99)' : 'Mã 320 + 338 (TT200)',
                val: fmtB(base.totalDebtB),
              },
              {
                lbl: 'VCSH công ty mẹ',
                code: 'Mã 400 - NCI 429',
                val: fmtB(base.parentEquityB),
              },
              {
                lbl: 'NCI (CĐ không kiểm soát)',
                code: 'Mã 429',
                val: fmtB(base.nciB),
              },
              {
                lbl: 'Doanh thu TTM',
                code: 'Mã 10 (4 quý)',
                val: fmtB(raw.ttm.rev !== null ? raw.ttm.rev / 1000 : null),
              },
              {
                lbl: 'LNST công ty mẹ TTM',
                code:
                  (raw.h.ktpl ?? 0) > 0
                    ? `Mã 61 (KTPL tự trích ~${raw.h.ktpl}%)`
                    : 'Mã 61 (4 quý)',
                val: fmtB(raw.ttm.npm !== null ? raw.ttm.npm / 1000 : null),
              },
              {
                lbl: assumptions.evExcludeFinIncome ? 'Core EBIT / EBITDA' : 'EBIT / EBITDA TTM',
                code: assumptions.evExcludeFinIncome
                  ? 'Mã 20 - 25 - 26 + LK (+KH)'
                  : raw.bs.tt99
                    ? '50 + Mã 24 + KH 02'
                    : '50 + Mã 23 + KH 02',
                val: `${fmtB(base.ebitB, 0)} / ${fmtB(base.ebitdaB, 0)}`,
              },
              {
                lbl: 'CFO / CapEx TTM',
                code: 'LCTT Mã 20 & |Mã 21|',
                val: `${fmtB(raw.ttm.cfo !== null ? raw.ttm.cfo / 1000 : null, 0)} / ${fmtB(raw.ttm.cap !== null ? raw.ttm.cap / 1000 : null, 0)}`,
              },
            ].map((item) => (
              <div key={item.lbl} className="rounded-xl border bg-background/70 px-3 py-2">
                <div className="text-[11px] text-muted-foreground">{item.lbl}</div>
                <div className="text-xs sm:text-sm font-bold tabular-nums mt-0.5">{item.val}</div>
                <div className="text-[10px] text-muted-foreground/80 mt-0.5">{item.code}</div>
              </div>
            ))}
          </div>

          <div className="rounded-xl border border-primary/25 bg-primary/[0.04] px-3 py-2 text-[11px] text-foreground/85 flex items-start gap-2">
            <ShieldCheck className="h-3.5 w-3.5 text-primary shrink-0 mt-0.5" />
            <span>
              <strong>Chuẩn FCFF không đếm trùng:</strong> FCFF = CFO + Chi phí đi vay × (1 − t) −
              |CapEx| = <strong>{fmtB(base.fcffB)}</strong> (loại bỏ hoàn toàn lỗi cộng trùng lãi
              tiền gửi Mã 21 = {fmtB(evMultiples.finIncomeB)} và đúng cả với DN lập LCTT trực tiếp).
            </span>
          </div>

          {(raw.bs.htmProv || raw.bs.gwNote) && (
            <div className="rounded-xl border border-amber-500/35 bg-amber-500/8 px-3 py-2 text-[11px] text-amber-800 dark:text-amber-300 flex items-start gap-2">
              <Info className="h-3.5 w-3.5 shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                {raw.bs.htmProv && (
                  <p>
                    <strong>Lưu ý TT99/2025:</strong> Đã tự động trừ Dự phòng đầu tư HTM ngắn hạn (
                    {fmtB(raw.bs.htmProv / 1000)}) để lấy tiền gửi ròng thực tế.
                  </p>
                )}
                {raw.bs.gwNote && (
                  <p>
                    <strong>Lưu ý Goodwill 2026:</strong> Lợi thế thương mại trên BCTC 2026 của mã
                    này được phân loại vào Tài sản dài hạn khác ({fmtB((raw.bs.gw ?? 0) / 1000)}).
                  </p>
                )}
              </div>
            </div>
          )}
        </section>

        {/* 6. Bảng so sánh đối thủ cùng ngành (Peer Table) */}
        {peers.length > 1 && onSelectPeerTicker && (
          <PeerComparisonTable
            industry={raw.ind}
            peers={peers}
            onSelectTicker={onSelectPeerTicker}
          />
        )}
      </div>
    );
  }

  // =========================================================================
  // TAB 2: NHÓM 1 - ĐỊNH GIÁ NỘI TẠI (DCF 2 GIAI ĐOẠN & DDM GORDON)
  // =========================================================================
  if (tab === 'intrinsic') {
    return (
      <div className="space-y-4">
        {/* 1. DCF Card */}
        <section className="rounded-2xl border bg-card p-4 sm:p-5 shadow-xs space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <Badge variant="default" className="text-[10px]">
                  Công cụ 1
                </Badge>
                <h2 className="text-sm sm:text-base font-bold tracking-tight">
                  DCF - Chiết khấu Dòng tiền Tự do (2 giai đoạn: 5 năm + Terminal Value)
                </h2>
              </div>
              <p className="text-xs text-muted-foreground">
                Chọn <strong>FCF</strong> (nợ thấp), <strong>Owner Earnings</strong> (khi đang xây
                nhà máy lớn - thay CapEx bằng Khấu hao Mã 02), hoặc <strong>FCFF</strong> (khi nợ vay lớn).
              </p>
            </div>

            <div className="text-right">
              <div className="text-[11px] text-muted-foreground">Giá hợp lý DCF</div>
              <div className="text-xl sm:text-2xl font-extrabold tabular-nums text-primary">
                {fmtVnd(dcf.fairPrice)}
              </div>
              {dcf.impliedIrrPct !== null && (
                <div
                  className={cn(
                    'text-[11px] font-bold tabular-nums mt-0.5',
                    dcf.impliedIrrPct >= assumptions.dcfDiscountR
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : dcf.impliedIrrPct >= assumptions.depositRatePct
                        ? 'text-sky-600 dark:text-sky-400'
                        : 'text-rose-600 dark:text-rose-400'
                  )}
                >
                  Implied IRR: {dcf.impliedIrrPct >= 0 ? '+' : ''}
                  {fmtN(dcf.impliedIrrPct, 1)}%/năm
                </div>
              )}
            </div>
          </div>

          {/* Mode Toggle */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex flex-wrap rounded-xl border bg-muted/55 p-1 text-xs font-semibold gap-1">
              {(
                [
                  { id: 'fcf', label: `FCF cổ đông (${fmtB(base.fcfB, 0)})` },
                  { id: 'owner_earnings', label: `Owner Earnings (${fmtB(base.ownerEarningsB, 0)})` },
                  { id: 'fcff', label: `FCFF toàn DN (${fmtB(base.fcffB, 0)})` },
                ] as Array<{ id: DcfCashFlowMode; label: string }>
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() =>
                    onUpdateAssumptions({
                      dcfMode: opt.id,
                      dcfCustomCf0B: null,
                      dcfDiscountR: opt.id === 'fcff' ? 11.5 : 13.0,
                    })
                  }
                  className={cn(
                    'rounded-lg px-2.5 py-1.5 transition-all cursor-pointer whitespace-nowrap',
                    assumptions.dcfMode === opt.id
                      ? 'bg-card text-primary shadow-2xs'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {assumptions.dcfCustomCf0B !== null && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => onUpdateAssumptions({ dcfCustomCf0B: null })}
                className="h-7 text-xs text-muted-foreground"
              >
                Dùng lại dòng tiền BCTC
              </Button>
            )}
          </div>

          {!isFinancial &&
            assumptions.dcfMode !== 'fcff' &&
            base.marketCapB > 0 &&
            (base.cashAndHtmB - base.totalDebtB - base.nciB) / base.marketCapB > 0.1 && (
              <div className="rounded-xl border border-sky-500/30 bg-sky-500/8 px-3 py-2 text-[11px] text-sky-800 dark:text-sky-300 flex items-start gap-2">
                <Info className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                <span>
                  <strong>Lưu ý chuẩn VAS:</strong> CFO (Mã 20) đã tách lãi tiền gửi sang CFI (Mã
                  27), nên {assumptions.dcfMode === 'fcf' ? 'FCF' : 'Owner Earnings'} chưa phản ánh
                  khoản Tiền ròng − NCI (~
                  {fmtVnd(
                    base.shares > 0
                      ? ((base.cashAndHtmB - base.totalDebtB - base.nciB) * 1e9) / base.shares
                      : null
                  )}
                  /cp). Khuyến nghị dùng <strong>FCFF toàn DN</strong> để không bỏ sót tiền mặt.
                </span>
              </div>
            )}

          {/* Terminal Value Mode Toggle: Gordon Growth vs Exit Multiple */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="inline-flex items-center gap-1 rounded-xl border bg-muted/45 p-0.5 font-semibold">
              <span className="px-2 text-[11px] text-muted-foreground font-medium">
                Giá trị kết thúc (TV):
              </span>
              {(
                [
                  { id: 'gordon', label: 'Tăng trưởng vĩnh viễn (g∞)' },
                  { id: 'exit_multiple', label: 'Bội số thoát (Exit Multiple)' },
                ] as Array<{ id: DcfTerminalMode; label: string }>
              ).map((tm) => (
                <button
                  key={tm.id}
                  type="button"
                  onClick={() => onUpdateAssumptions({ dcfTerminalMode: tm.id })}
                  className={cn(
                    'rounded-lg px-2.5 py-1 transition-all cursor-pointer whitespace-nowrap',
                    assumptions.dcfTerminalMode === tm.id
                      ? 'bg-card text-primary shadow-2xs'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  {tm.label}
                </button>
              ))}
            </div>
            {base.isNormalizedActive && (
              <Badge variant="outline" className="text-[10px] border-amber-500/40 bg-amber-500/12 text-amber-700 dark:text-amber-300">
                Đang dùng dòng tiền chuẩn hóa TB {raw.norm?.yrs} năm
              </Badge>
            )}
          </div>

          {/* Inputs */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <NumField
              label="Dòng tiền gốc CF₀ (Tỷ)"
              value={
                assumptions.dcfCustomCf0B !== null
                  ? assumptions.dcfCustomCf0B
                  : dcf.cf0B !== null
                    ? Number(dcf.cf0B.toFixed(1))
                    : ''
              }
              step={10}
              suffix="tỷ"
              onChange={(v) =>
                onUpdateAssumptions({ dcfCustomCf0B: v === '' ? null : Number(v) })
              }
            />
            <NumField
              label="Tăng trưởng 5 năm (g)"
              value={assumptions.dcfGrowth5Y}
              step={0.5}
              min={-20}
              max={50}
              suffix="%/N"
              onChange={(v) => {
                const n = parseFloat(v);
                if (!Number.isNaN(n)) onUpdateAssumptions({ dcfGrowth5Y: n });
              }}
            />
            {assumptions.dcfTerminalMode === 'gordon' ? (
              <NumField
                label="Tăng trưởng vĩnh viễn (g∞)"
                value={assumptions.dcfTerminalG}
                step={0.5}
                min={0}
                max={8}
                suffix="%/N"
                onChange={(v) => {
                  const n = parseFloat(v);
                  if (!Number.isNaN(n)) onUpdateAssumptions({ dcfTerminalG: n });
                }}
              />
            ) : (
              <NumField
                label="Bội số thoát cuối Năm 5"
                value={assumptions.dcfExitMultiple}
                step={0.5}
                min={2}
                max={35}
                suffix="× CF₅"
                onChange={(v) => {
                  const n = parseFloat(v);
                  if (!Number.isNaN(n)) onUpdateAssumptions({ dcfExitMultiple: n });
                }}
              />
            )}
            <NumField
              label={assumptions.dcfMode === 'fcff' ? 'WACC (r)' : 'Chiết khấu kỳ vọng (r)'}
              value={assumptions.dcfDiscountR}
              step={0.5}
              min={5}
              max={30}
              suffix="%/N"
              onChange={(v) => {
                const n = parseFloat(v);
                if (!Number.isNaN(n)) onUpdateAssumptions({ dcfDiscountR: n });
              }}
            />
          </div>

          {/* WACC Builder Card */}
          <WaccBuilderCard
            raw={raw}
            assumptions={assumptions}
            result={result}
            onUpdateAssumptions={onUpdateAssumptions}
          />

          {!dcf.valid ? (
            <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-300 flex items-start gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{dcf.reason}</span>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 pt-1">
              {/* Year 1-5 Projection + Bridge */}
              <div className="lg:col-span-6 space-y-2.5">
                <div className="text-xs font-bold text-muted-foreground uppercase tracking-wide">
                  Dự phóng dòng tiền 5 năm &amp; Quy đổi hiện tại (Tỷ VNĐ)
                </div>
                <div className="overflow-x-auto rounded-xl border">
                  <table className="w-full text-xs tabular-nums">
                    <thead>
                      <tr className="border-b bg-muted/50 text-muted-foreground">
                        <th className="px-3 py-2 text-left font-semibold">Năm</th>
                        <th className="px-3 py-2 text-right font-semibold">Dòng tiền (CFₜ)</th>
                        <th className="px-3 py-2 text-right font-semibold">Hiện giá (PVₜ)</th>
                      </tr>
                    </thead>
                    <tbody>
                      {dcf.projections.map((p) => (
                        <tr key={p.year} className="border-b border-border/50">
                          <td className="px-3 py-1.5 font-medium">Năm +{p.year}</td>
                          <td className="px-3 py-1.5 text-right">{fmtN(p.cfB, 1)}</td>
                          <td className="px-3 py-1.5 text-right font-semibold">{fmtN(p.pvB, 1)}</td>
                        </tr>
                      ))}
                      <tr className="border-b bg-muted/30">
                        <td className="px-3 py-1.5 font-semibold">
                          Giá trị kết thúc (TV - {fmtN(dcf.tvSharePct, 0)}%)
                        </td>
                        <td className="px-3 py-1.5 text-right">{fmtN(dcf.terminalValueB, 1)}</td>
                        <td className="px-3 py-1.5 text-right font-bold">{fmtN(dcf.pvTerminalB, 1)}</td>
                      </tr>
                      {assumptions.dcfMode === 'fcff' && (
                        <tr className="border-b text-muted-foreground">
                          <td className="px-3 py-1.5" colSpan={2}>
                            + Tiền ({fmtN(base.cashAndHtmB, 0)})
                            {base.ltFinInvB > 0 ? ` + ĐTTC (${fmtN(base.ltFinInvB, 0)})` : ''} - Nợ (
                            {fmtN(base.totalDebtB, 0)}) - NCI ({fmtN(base.nciB, 0)})
                          </td>
                          <td className="px-3 py-1.5 text-right font-medium">
                            {fmtN(
                              base.cashAndHtmB + base.ltFinInvB - base.totalDebtB - base.nciB,
                              1
                            )}
                          </td>
                        </tr>
                      )}
                      <tr className="bg-primary/[0.06] font-bold">
                        <td className="px-3 py-2" colSpan={2}>
                          Tổng giá trị Vốn chủ sở hữu
                        </td>
                        <td className="px-3 py-2 text-right text-primary">
                          {fmtB(dcf.equityValueB, 1)}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              {/* 5x5 Sensitivity Matrix */}
              <div className="lg:col-span-6 space-y-2.5">
                <div className="text-xs font-bold text-muted-foreground uppercase tracking-wide">
                  Ma trận độ nhạy: Tăng trưởng (g) × Chiết khấu (r)
                </div>
                <div className="overflow-x-auto rounded-xl border">
                  <table className="w-full text-[11px] tabular-nums">
                    <thead>
                      <tr className="border-b bg-muted/50 text-muted-foreground">
                        <th className="px-2 py-2 text-left font-semibold">g \ r</th>
                        {dcf.sensitivity.rValues.map((rv) => (
                          <th
                            key={rv}
                            className={cn(
                              'px-2 py-2 text-right font-semibold',
                              rv === assumptions.dcfDiscountR && 'text-primary bg-primary/10'
                            )}
                          >
                            {rv}%
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {dcf.sensitivity.gValues.map((gv, rIdx) => (
                        <tr key={gv} className="border-b border-border/50 last:border-0">
                          <td
                            className={cn(
                              'px-2 py-1.5 font-semibold text-muted-foreground bg-muted/25',
                              gv === assumptions.dcfGrowth5Y && 'text-primary bg-primary/10'
                            )}
                          >
                            {gv}%
                          </td>
                          {dcf.sensitivity.matrix[rIdx].map((cellPrice, cIdx) => {
                            const isCenter =
                              gv === assumptions.dcfGrowth5Y &&
                              dcf.sensitivity.rValues[cIdx] === assumptions.dcfDiscountR;
                            const aboveMarket = cellPrice !== null && P0 > 0 && cellPrice >= P0;
                            return (
                              <td
                                key={cIdx}
                                className={cn(
                                  'px-2 py-1.5 text-right whitespace-nowrap',
                                  isCenter
                                    ? 'bg-primary text-primary-foreground font-extrabold'
                                    : aboveMarket
                                      ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 font-medium'
                                      : 'bg-rose-500/8 text-rose-700 dark:text-rose-300'
                                )}
                              >
                                {cellPrice !== null
                                  ? new Intl.NumberFormat('vi-VN').format(cellPrice)
                                  : '-'}
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="text-[11px] text-muted-foreground">
                  Ô xanh: giá nội tại cao hơn thị giá ({fmtVnd(P0)}) • Ô đỏ: thấp hơn thị giá.
                </p>
              </div>
            </div>
          )}
        </section>

        {/* 2. DDM Gordon Growth Card */}
        <section className="rounded-2xl border bg-card p-4 sm:p-5 shadow-xs space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <Badge variant="default" className="text-[10px]">
                  Công cụ 2
                </Badge>
                <h2 className="text-sm sm:text-base font-bold tracking-tight">
                  DDM - Chiết khấu Cổ tức (Mô hình tăng trưởng Gordon)
                </h2>
              </div>
              <p className="text-xs text-muted-foreground">
                Phù hợp DN trưởng thành trả cổ tức tiền mặt đều (điện, nước, cảng biển, hạ tầng).
                Công thức: <code>P = D₀ × (1 + g) / (r − g)</code>.
              </p>
            </div>

            <div className="text-right">
              <div className="text-[11px] text-muted-foreground">Giá hợp lý DDM</div>
              <div className="text-xl sm:text-2xl font-extrabold tabular-nums text-primary">
                {fmtVnd(ddm.fairPrice)}
              </div>
              {ddm.currentYieldPct !== null && (
                <div className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold tabular-nums">
                  Cổ tức: {fmtN(ddm.currentYieldPct, 2)}% • Kỳ vọng D₁/P₀+g:{' '}
                  <strong>
                    {P0 > 0
                      ? `+${fmtN(((ddm.d0 * (1 + assumptions.ddmGrowth / 100)) / P0) * 100 + assumptions.ddmGrowth, 1)}%/N`
                      : '-'}
                  </strong>
                </div>
              )}
            </div>
          </div>

          {/* D0 Source Selector */}
          <div className="inline-flex flex-wrap rounded-xl border bg-muted/55 p-1 text-xs font-semibold gap-1">
            {(
              [
                {
                  id: 'avg3y',
                  label:
                    base.shares > 0 && raw.h.div3y
                      ? `TB 3 năm (${fmtVnd((raw.h.div3y * 1e6) / base.shares)})`
                      : 'TB 3 năm (Khuyến nghị)',
                },
                {
                  id: 'last_year',
                  label:
                    base.shares > 0 && raw.h.divLY
                      ? `Năm gần nhất (${fmtVnd((raw.h.divLY * 1e6) / base.shares)})`
                      : 'Năm gần nhất',
                },
                { id: 'ttm', label: 'TTM 4 quý (Mã 36)' },
                { id: 'custom', label: 'Nhập tay D₀' },
              ] as Array<{ id: DdmBaseMode; label: string }>
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onUpdateAssumptions({ ddmMode: opt.id })}
                className={cn(
                  'rounded-lg px-2.5 py-1.5 transition-all cursor-pointer whitespace-nowrap',
                  assumptions.ddmMode === opt.id
                    ? 'bg-card text-primary shadow-2xs'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <NumField
              label="Cổ tức tiền mặt D₀ (VNĐ/cp)"
              value={assumptions.ddmMode === 'custom' ? assumptions.ddmCustomD0 : ddm.d0}
              step={100}
              min={0}
              suffix="đ/cp"
              onChange={(v) => {
                const n = parseFloat(v);
                if (!Number.isNaN(n)) {
                  onUpdateAssumptions({ ddmMode: 'custom', ddmCustomD0: n });
                }
              }}
            />
            <NumField
              label="Tăng trưởng cổ tức dài hạn (g)"
              value={assumptions.ddmGrowth}
              step={0.5}
              min={0}
              max={15}
              suffix="%/N"
              onChange={(v) => {
                const n = parseFloat(v);
                if (!Number.isNaN(n)) onUpdateAssumptions({ ddmGrowth: n });
              }}
            />
            <NumField
              label="Tỷ suất sinh lời đòi hỏi (r)"
              value={assumptions.ddmDiscountR}
              step={0.5}
              min={5}
              max={25}
              suffix="%/N"
              onChange={(v) => {
                const n = parseFloat(v);
                if (!Number.isNaN(n)) onUpdateAssumptions({ ddmDiscountR: n });
              }}
            />
          </div>

          {!ddm.valid && (
            <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-300 flex items-center gap-2">
              <Info className="h-4 w-4 shrink-0" />
              <span>{ddm.reason}</span>
            </div>
          )}
        </section>
      </div>
    );
  }

  // =========================================================================
  // TAB 3: NHÓM 2 - ĐỊNH GIÁ SO SÁNH (P/E-PEG, P/B-ROE, EV/EBITDA-EBIT, FCF YIELD)
  // =========================================================================
  if (tab === 'relative') {
    const pegBadge = {
      attractive: { label: 'PEG < 1,0 - Hấp dẫn (Lynch)', cls: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/35' },
      fair: { label: 'PEG 1,0-2,0 - Hợp lý', cls: 'bg-sky-500/12 text-sky-700 dark:text-sky-300 border-sky-500/35' },
      expensive: { label: 'PEG > 2,0 - Đắt', cls: 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/35' },
      na: { label: 'PEG -', cls: 'bg-muted text-muted-foreground border-border' },
    }[pePeg.pegZone];

    return (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* 3. P/E & PEG */}
        <section className="rounded-2xl border bg-card p-4 sm:p-5 shadow-xs flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <Badge variant="default" className="text-[10px]">
                    Công cụ 3
                  </Badge>
                  <h2 className="text-sm font-bold">P/E Dự phóng &amp; PEG (Peter Lynch)</h2>
                </div>
                <p className="text-[11px] text-muted-foreground mt-1">
                  EPS TTM: <strong>{fmtVnd(pePeg.adjustedEps)}</strong> • P/E hiện tại:{' '}
                  <strong>{pePeg.currentPE ? `${fmtN(pePeg.currentPE, 1)}×` : '-'}</strong>
                </p>
              </div>
              <div className="text-right">
                <div className="text-[11px] text-muted-foreground">Giá mục tiêu P/E</div>
                <div className="text-lg sm:text-xl font-extrabold tabular-nums text-primary">
                  {fmtVnd(pePeg.fairPrice)}
                </div>
              </div>
            </div>

            {/* Reference Chips */}
            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
              {raw.h.peMed && (
                <button
                  type="button"
                  onClick={() => onUpdateAssumptions({ peTargetMultiple: raw.h.peMed! })}
                  className="rounded-lg border bg-muted/45 px-2 py-1 hover:border-primary/50 hover:text-primary transition-colors cursor-pointer"
                >
                  TV Lịch sử DN: <strong>{fmtN(raw.h.peMed, 1)}×</strong>
                </button>
              )}
              {benchmark?.pe && (
                <button
                  type="button"
                  onClick={() => onUpdateAssumptions({ peTargetMultiple: benchmark.pe! })}
                  className="rounded-lg border bg-muted/45 px-2 py-1 hover:border-primary/50 hover:text-primary transition-colors cursor-pointer"
                >
                  TV Ngành ({raw.ind}): <strong>{fmtN(benchmark.pe, 1)}×</strong>
                </button>
              )}
              <span className={cn('rounded-lg border px-2 py-1 font-semibold', pegBadge.cls)}>
                {pePeg.peg !== null ? `PEG ${fmtN(pePeg.peg, 2)} • ` : ''}
                {pegBadge.label}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <NumField
                label="Tăng trưởng EPS (%)"
                value={assumptions.peExpectedGrowth}
                step={1}
                min={-30}
                max={60}
                suffix="%"
                onChange={(v) => {
                  const n = parseFloat(v);
                  if (!Number.isNaN(n)) onUpdateAssumptions({ peExpectedGrowth: n });
                }}
              />
              <NumField
                label="P/E mục tiêu"
                value={assumptions.peTargetMultiple}
                step={0.5}
                min={1}
                max={60}
                suffix="×"
                onChange={(v) => {
                  const n = parseFloat(v);
                  if (!Number.isNaN(n)) onUpdateAssumptions({ peTargetMultiple: n });
                }}
              />
              <NumField
                label={
                  (raw.h.ktpl ?? 0) > 0
                    ? `Trích KTPL (BCTC ${raw.h.ktpl}%)`
                    : 'Trích quỹ KTPL'
                }
                value={assumptions.peBonusFundPct}
                step={0.5}
                min={0}
                max={25}
                suffix="%"
                onChange={(v) => {
                  const n = parseFloat(v);
                  if (!Number.isNaN(n)) onUpdateAssumptions({ peBonusFundPct: n });
                }}
              />
            </div>

            <div className="space-y-2">
              {(raw.h.ktpl ?? 0) > 0 && (
                <div className="rounded-lg border border-primary/25 bg-primary/[0.04] px-2.5 py-1.5 text-[11px] text-foreground/85">
                  Đã tự động phát hiện tỷ lệ trích <strong>Quỹ KTPL ~{raw.h.ktpl}%</strong> từ Lãi cơ bản
                  trên cổ phiếu (Mã 70 BCTC kiểm toán). <em>Lưu ý: CFO/FCF đã trừ tiền chi thực tế từ Quỹ KTPL tại Mã 17 LCTT nên không trừ trùng vào DCF.</em>
                </div>
              )}
              <label className="inline-flex items-center gap-2 text-xs text-muted-foreground cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={assumptions.peStripExtraordinary}
                  onChange={(e) => onUpdateAssumptions({ peStripExtraordinary: e.target.checked })}
                  className="accent-primary h-3.5 w-3.5"
                />
                <span>
                  Loại lợi nhuận bất thường (Mã 40 = {fmtB((raw.ttm.oth ?? 0) / 1000)}) khỏi EPS
                </span>
              </label>

              {evMultiples.finIncomeB > 0 && (
                <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
                  <span>Trừ thêm lãi TC bất thường (bán cty con/CP trong Mã 21 = {fmtB(evMultiples.finIncomeB)}):</span>
                  <div className="inline-flex h-7 items-center rounded-md border border-input bg-background px-2">
                    <input
                      type="number"
                      step={10}
                      min={0}
                      value={assumptions.peExtraFinGainB}
                      onChange={(e) => {
                        const n = parseFloat(e.target.value);
                        if (!Number.isNaN(n) && n >= 0) onUpdateAssumptions({ peExtraFinGainB: n });
                      }}
                      className="no-spinner h-full w-16 bg-transparent text-xs font-semibold tabular-nums text-foreground outline-none text-right"
                    />
                    <span className="ml-1 text-[10px]">tỷ</span>
                  </div>
                </div>
              )}
            </div>
          </div>
          <div className="border-t pt-2 text-[11px] text-muted-foreground flex justify-between">
            <span>EPS dự phóng 12T tới: {fmtVnd(pePeg.forwardEps)}</span>
            <span>P/E = Thị giá / EPS</span>
          </div>
        </section>

        {/* 4. P/B gắn với ROE */}
        <section className="rounded-2xl border bg-card p-4 sm:p-5 shadow-xs flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <Badge variant="default" className="text-[10px]">
                    Công cụ 4
                  </Badge>
                  <h2 className="text-sm font-bold">P/B gắn với ROE</h2>
                </div>
                <p className="text-[11px] text-muted-foreground mt-1">
                  BVPS: <strong>{fmtVnd(pbRoe.bvps)}</strong> • P/B hiện tại:{' '}
                  <strong>{pbRoe.currentPB ? `${fmtN(pbRoe.currentPB, 2)}×` : '-'}</strong> • P/B hợp
                  lý: <strong className="text-primary">{pbRoe.fairPB ? `${fmtN(pbRoe.fairPB, 2)}×` : '-'}</strong>
                </p>
              </div>
              <div className="text-right">
                <div className="text-[11px] text-muted-foreground">Giá hợp lý P/B-ROE</div>
                <div className="text-lg sm:text-xl font-extrabold tabular-nums text-primary">
                  {fmtVnd(pbRoe.fairPrice)}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
              {base.roeTtmPct !== null && (
                <button
                  type="button"
                  onClick={() => onUpdateAssumptions({ pbSustainableRoe: Number(base.roeTtmPct!.toFixed(1)) })}
                  className="rounded-lg border bg-muted/45 px-2 py-1 hover:border-primary/50 hover:text-primary transition-colors cursor-pointer"
                >
                  ROE TTM: <strong>{fmtN(base.roeTtmPct, 1)}%</strong>
                </button>
              )}
              {raw.h.roe5y !== null && (
                <button
                  type="button"
                  onClick={() => onUpdateAssumptions({ pbSustainableRoe: raw.h.roe5y! })}
                  className="rounded-lg border bg-muted/45 px-2 py-1 hover:border-primary/50 hover:text-primary transition-colors cursor-pointer"
                >
                  ROE TB 5N: <strong>{fmtN(raw.h.roe5y, 1)}%</strong>
                </button>
              )}
              {raw.h.pbMed && (
                <span className="rounded-lg border bg-muted/30 px-2 py-1 text-muted-foreground">
                  P/B lịch sử: <strong>{fmtN(raw.h.pbMed, 2)}×</strong>
                </span>
              )}
              {benchmark?.pb && (
                <span className="rounded-lg border bg-muted/30 px-2 py-1 text-muted-foreground">
                  P/B ngành: <strong>{fmtN(benchmark.pb, 2)}×</strong>
                </span>
              )}
            </div>

            <div className="grid grid-cols-3 gap-2">
              <NumField
                label="ROE bền vững"
                value={assumptions.pbSustainableRoe}
                step={0.5}
                min={0}
                max={60}
                suffix="%"
                onChange={(v) => {
                  const n = parseFloat(v);
                  if (!Number.isNaN(n)) onUpdateAssumptions({ pbSustainableRoe: n });
                }}
              />
              <NumField
                label="Tăng trưởng dài hạn (g)"
                value={assumptions.pbGrowth}
                step={0.5}
                min={0}
                max={12}
                suffix="%"
                onChange={(v) => {
                  const n = parseFloat(v);
                  if (!Number.isNaN(n)) onUpdateAssumptions({ pbGrowth: n });
                }}
              />
              <NumField
                label="Chi phí vốn (r)"
                value={assumptions.pbCostOfEquity}
                step={0.5}
                min={6}
                max={25}
                suffix="%"
                onChange={(v) => {
                  const n = parseFloat(v);
                  if (!Number.isNaN(n)) onUpdateAssumptions({ pbCostOfEquity: n });
                }}
              />
            </div>

            {pbRoe.warning && (
              <div className="rounded-lg border border-amber-500/35 bg-amber-500/10 px-2.5 py-2 text-[11px] text-amber-800 dark:text-amber-300 flex items-start gap-1.5">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                <span>{pbRoe.warning}</span>
              </div>
            )}
            {pbRoe.reason && (
              <p className="text-xs text-amber-700 dark:text-amber-300">{pbRoe.reason}</p>
            )}
          </div>
          <div className="border-t pt-2 text-[11px] text-muted-foreground flex justify-between">
            <span>BVPS = (Mã 400 - NCI 429) / N</span>
            <span>P/B hợp lý = (ROE - g) / (r - g)</span>
          </div>
        </section>

        {/* 4b. Residual Income Model (RIM - Chuyên sâu cho Ngân hàng & Tài chính) */}
        <section className="lg:col-span-2 rounded-2xl border border-violet-500/30 bg-card p-4 sm:p-5 shadow-xs space-y-3">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <Badge variant="outline" className="text-[10px] border-violet-500/40 bg-violet-500/10 text-violet-700 dark:text-violet-300">
                  Công cụ 4b (Ngân hàng &amp; Con hào suy giảm)
                </Badge>
                <h2 className="text-sm font-bold">
                  Residual Income Model (RIM - Định giá Thu nhập Thặng dư)
                </h2>
              </div>
              <p className="text-[11px] text-muted-foreground mt-1">
                Công thức chuẩn CFA đồng bộ Clean-Surplus với P/B-ROE: Giá trị = VCSH hiện tại (BV₀) + Hiện giá phần lợi nhuận vượt chi phí vốn (ROE - Ke) khi ROE giảm dần về mức dài hạn sau giai đoạn giữ lợi thế.
              </p>
            </div>
            <div className="text-right tabular-nums">
              <div className="text-[11px] text-muted-foreground">Giá hợp lý RIM</div>
              <div className="text-lg sm:text-xl font-extrabold text-violet-600 dark:text-violet-400">
                {fmtVnd(rim.fairPrice)}
              </div>
              {rim.impliedPB !== null && (
                <div className="text-[11px] text-muted-foreground">
                  P/B ngầm định: <strong>{fmtN(rim.impliedPB, 2)}×</strong>
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-xs">
            <NumField
              label="Số năm duy trì lợi thế"
              value={assumptions.rimFadeYears}
              step={1}
              min={3}
              max={10}
              suffix="năm"
              onChange={(v) => {
                const n = parseFloat(v);
                if (!Number.isNaN(n)) onUpdateAssumptions({ rimFadeYears: n });
              }}
            />
            <NumField
              label="ROE dài hạn sau giai đoạn"
              value={assumptions.rimTerminalRoe}
              step={0.5}
              min={4}
              max={25}
              suffix="%"
              onChange={(v) => {
                const n = parseFloat(v);
                if (!Number.isNaN(n)) onUpdateAssumptions({ rimTerminalRoe: n });
              }}
            />
            <div className="rounded-xl border bg-background/70 p-2.5 tabular-nums">
              <div className="text-[10px] text-muted-foreground">VCSH mẹ hiện tại (BV₀)</div>
              <div className="font-bold mt-0.5">{fmtB(base.parentEquityB)}</div>
            </div>
            <div className="rounded-xl border bg-background/70 p-2.5 tabular-nums">
              <div className="text-[10px] text-muted-foreground">PV Thặng dư {assumptions.rimFadeYears}N</div>
              <div className="font-bold mt-0.5 text-emerald-600 dark:text-emerald-400">
                {rim.pvResidualB >= 0 ? '+' : ''}
                {fmtB(rim.pvResidualB)}
              </div>
            </div>
            <div className="rounded-xl border bg-background/70 p-2.5 tabular-nums">
              <div className="text-[10px] text-muted-foreground">PV Thặng dư kết thúc</div>
              <div className="font-bold mt-0.5">
                {rim.pvTerminalResidualB >= 0 ? '+' : ''}
                {fmtB(rim.pvTerminalResidualB)}
              </div>
            </div>
          </div>
          {rim.reason && <p className="text-xs text-amber-700 dark:text-amber-300">{rim.reason}</p>}
        </section>

        {/* 5. EV/EBITDA & EV/EBIT */}
        <section className="rounded-2xl border bg-card p-4 sm:p-5 shadow-xs flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <Badge variant="default" className="text-[10px]">
                    Công cụ 5
                  </Badge>
                  <h2 className="text-sm font-bold">EV/EBITDA &amp; EV/EBIT (Buffett)</h2>
                </div>
                <p className="text-[11px] text-muted-foreground mt-1">
                  EV: <strong>{fmtB(evMultiples.evB, 0)}</strong> • EBIT:{' '}
                  <strong>{fmtB(evMultiples.ebitB, 0)}</strong> • EBITDA:{' '}
                  <strong>{fmtB(evMultiples.ebitdaB, 0)}</strong>
                </p>
              </div>
              <div className="text-right tabular-nums">
                <div className="text-[11px] text-muted-foreground">Theo EV/EBIT • EV/EBITDA</div>
                <div className="text-base sm:text-lg font-extrabold text-primary">
                  {fmtVnd(evMultiples.fairPriceEbit)}
                  <span className="text-xs font-semibold text-muted-foreground ml-1.5">
                    / {fmtVnd(evMultiples.fairPriceEbitda)}
                  </span>
                </div>
              </div>
            </div>

            {isFinancial ? (
              <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-300">
                Không dùng EV/EBITDA và EV/EBIT cho Ngân hàng / Chứng khoán / Bảo hiểm vì nợ vay là
                nguyên liệu kinh doanh.
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="rounded-xl border bg-background/60 p-2.5 space-y-1.5">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">EV/EBIT hiện tại</span>
                      <strong>
                        {evMultiples.currentEvEbit ? `${fmtN(evMultiples.currentEvEbit, 1)}×` : '-'}
                      </strong>
                    </div>
                    <div className="flex flex-wrap gap-1 text-[10px]">
                      {raw.h.evEbitMed && (
                        <button
                          type="button"
                          onClick={() => onUpdateAssumptions({ targetEvEbit: raw.h.evEbitMed! })}
                          className="rounded border bg-muted/50 px-1.5 py-0.5 hover:text-primary cursor-pointer"
                        >
                          LS: {fmtN(raw.h.evEbitMed, 1)}×
                        </button>
                      )}
                      {benchmark?.evEbit && (
                        <button
                          type="button"
                          onClick={() => onUpdateAssumptions({ targetEvEbit: benchmark.evEbit! })}
                          className="rounded border bg-muted/50 px-1.5 py-0.5 hover:text-primary cursor-pointer"
                        >
                          Ngành: {fmtN(benchmark.evEbit, 1)}×
                        </button>
                      )}
                    </div>
                    <NumField
                      label="EV/EBIT mục tiêu"
                      value={assumptions.targetEvEbit}
                      step={0.5}
                      min={1}
                      max={45}
                      suffix="×"
                      onChange={(v) => {
                        const n = parseFloat(v);
                        if (!Number.isNaN(n)) onUpdateAssumptions({ targetEvEbit: n });
                      }}
                    />
                  </div>

                  <div className="rounded-xl border bg-background/60 p-2.5 space-y-1.5">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">EV/EBITDA hiện tại</span>
                      <strong>
                        {evMultiples.currentEvEbitda
                          ? `${fmtN(evMultiples.currentEvEbitda, 1)}×`
                          : '-'}
                      </strong>
                    </div>
                    <div className="flex flex-wrap gap-1 text-[10px]">
                      {raw.h.evEbitdaMed && (
                        <button
                          type="button"
                          onClick={() => onUpdateAssumptions({ targetEvEbitda: raw.h.evEbitdaMed! })}
                          className="rounded border bg-muted/50 px-1.5 py-0.5 hover:text-primary cursor-pointer"
                        >
                          LS: {fmtN(raw.h.evEbitdaMed, 1)}×
                        </button>
                      )}
                      {benchmark?.evEbitda && (
                        <button
                          type="button"
                          onClick={() => onUpdateAssumptions({ targetEvEbitda: benchmark.evEbitda! })}
                          className="rounded border bg-muted/50 px-1.5 py-0.5 hover:text-primary cursor-pointer"
                        >
                          Ngành: {fmtN(benchmark.evEbitda, 1)}×
                        </button>
                      )}
                    </div>
                    <NumField
                      label="EV/EBITDA mục tiêu"
                      value={assumptions.targetEvEbitda}
                      step={0.5}
                      min={1}
                      max={40}
                      suffix="×"
                      onChange={(v) => {
                        const n = parseFloat(v);
                        if (!Number.isNaN(n)) onUpdateAssumptions({ targetEvEbitda: n });
                      }}
                    />
                  </div>
                </div>

                {(evMultiples.finIncomeB > 0 || evMultiples.ltFinInvB > 0) && (
                  <label className="inline-flex items-start gap-2 rounded-lg border border-border/70 bg-muted/30 px-2.5 py-2 text-[11px] text-foreground/90 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={assumptions.evExcludeFinIncome}
                      onChange={(e) =>
                        onUpdateAssumptions({ evExcludeFinIncome: e.target.checked })
                      }
                      className="accent-primary h-3.5 w-3.5 mt-0.5 shrink-0"
                    />
                    <span>
                      <strong>
                        Dùng Core EBIT (loại DTTC Mã 21 = {fmtB(evMultiples.finIncomeB)} &amp; LN khác)
                      </strong>{' '}
                      - chống đếm trùng lãi tiền gửi/cổ tức với Tiền &amp; HTM ({fmtB(base.cashAndHtmB)})
                      {evMultiples.ltFinInvB > 0
                        ? ` + ĐTTC dài hạn khác (${fmtB(evMultiples.ltFinInvB)})`
                        : ''}{' '}
                      khi quy đổi sang giá cổ phiếu.
                    </span>
                  </label>
                )}
              </>
            )}
          </div>
          <div className="border-t pt-2 text-[11px] text-muted-foreground">
            EV = Vốn hóa + Nợ vay ({raw.bs.tt99 ? '321+339' : '320+338'}) + NCI (429) - Tiền (110+123)
            {assumptions.evExcludeFinIncome && evMultiples.ltFinInvB > 0 ? ' - ĐTTC DH (253+255)' : ''}
          </div>
        </section>

        {/* 6. FCF Yield / Owner Earnings Yield */}
        <section className="rounded-2xl border bg-card p-4 sm:p-5 shadow-xs flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <Badge variant="default" className="text-[10px]">
                    Công cụ 6
                  </Badge>
                  <h2 className="text-sm font-bold">FCF Yield / Owner Earnings Yield</h2>
                </div>
                <p className="text-[11px] text-muted-foreground mt-1">
                  So sánh trực tiếp tỷ suất dòng tiền với lãi suất tiền gửi 12 tháng.
                </p>
              </div>
              <div className="text-right">
                <div className="text-[11px] text-muted-foreground">Giá tại Yield mục tiêu</div>
                <div className="text-lg sm:text-xl font-extrabold tabular-nums text-primary">
                  {fmtVnd(fcfYield.fairPrice)}
                </div>
              </div>
            </div>

            {isFinancial ? (
              <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-300">
                Không dùng FCF Yield cho Ngân hàng / Chứng khoán / Bảo hiểm.
              </div>
            ) : (
              <>
                <div className="inline-flex rounded-lg border bg-muted/55 p-0.5 text-xs font-semibold">
                  <button
                    type="button"
                    onClick={() => onUpdateAssumptions({ fcfYieldUseOwnerEarnings: false })}
                    className={cn(
                      'rounded-md px-2.5 py-1 cursor-pointer transition-colors',
                      !assumptions.fcfYieldUseOwnerEarnings
                        ? 'bg-card text-primary shadow-2xs'
                        : 'text-muted-foreground hover:text-foreground'
                    )}
                  >
                    FCF ({fmtB(base.fcfB, 0)})
                  </button>
                  <button
                    type="button"
                    onClick={() => onUpdateAssumptions({ fcfYieldUseOwnerEarnings: true })}
                    className={cn(
                      'rounded-md px-2.5 py-1 cursor-pointer transition-colors',
                      assumptions.fcfYieldUseOwnerEarnings
                        ? 'bg-card text-primary shadow-2xs'
                        : 'text-muted-foreground hover:text-foreground'
                    )}
                  >
                    Owner Earnings ({fmtB(base.ownerEarningsB, 0)})
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-2 text-center tabular-nums">
                  <div className="rounded-xl border bg-background/70 p-2.5">
                    <div className="text-[10px] text-muted-foreground">Yield / Vốn hóa</div>
                    <div
                      className={cn(
                        'text-base font-extrabold mt-0.5',
                        fcfYield.zone === 'attractive'
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : fcfYield.zone === 'low'
                            ? 'text-rose-600 dark:text-rose-400'
                            : 'text-foreground'
                      )}
                    >
                      {fcfYield.yieldMcPct !== null ? `${fmtN(fcfYield.yieldMcPct, 1)}%` : '-'}
                    </div>
                  </div>
                  <div className="rounded-xl border bg-background/70 p-2.5">
                    <div className="text-[10px] text-muted-foreground">Yield / EV</div>
                    <div className="text-base font-extrabold mt-0.5">
                      {fcfYield.yieldEvPct !== null ? `${fmtN(fcfYield.yieldEvPct, 1)}%` : '-'}
                    </div>
                  </div>
                  <div className="rounded-xl border bg-background/70 p-2.5">
                    <div className="text-[10px] text-muted-foreground">P / FCF</div>
                    <div className="text-base font-extrabold mt-0.5">
                      {fcfYield.pToFcf !== null ? `${fmtN(fcfYield.pToFcf, 1)}×` : '-'}
                    </div>
                  </div>
                </div>

                {base.excessNetCashB > 0 && (
                  <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/[0.06] px-2.5 py-1.5 text-[11px] text-emerald-800 dark:text-emerald-300">
                    Đã cộng trả <strong>Tiền ròng &amp; ĐTTC dư thừa +{fmtB(base.excessNetCashB)}</strong>{' '}
                    ({fmtVnd(base.shares > 0 ? (base.excessNetCashB * 1e9) / base.shares : null)}/cp) vì
                    CFO chuẩn VAS tách lãi gửi NH sang CFI.
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2.5">
                  <NumField
                    label="Lãi suất gửi 12T tham chiếu"
                    value={assumptions.depositRatePct}
                    step={0.25}
                    min={1}
                    max={15}
                    suffix="%"
                    onChange={(v) => {
                      const n = parseFloat(v);
                      if (!Number.isNaN(n)) onUpdateAssumptions({ depositRatePct: n });
                    }}
                  />
                  <NumField
                    label="FCF Yield mục tiêu (Chuẩn 7-10%)"
                    value={assumptions.targetFcfYieldPct}
                    step={0.5}
                    min={2}
                    max={25}
                    suffix="%"
                    onChange={(v) => {
                      const n = parseFloat(v);
                      if (!Number.isNaN(n)) onUpdateAssumptions({ targetFcfYieldPct: n });
                    }}
                  />
                </div>
              </>
            )}
          </div>
          <div className="border-t pt-2 text-[11px] text-muted-foreground flex justify-between">
            <span>
              Chênh lệch vs gửi ngân hàng:{' '}
              <strong>
                {fcfYield.spreadVsDepositPp !== null
                  ? `${fcfYield.spreadVsDepositPp >= 0 ? '+' : ''}${fmtN(fcfYield.spreadVsDepositPp, 1)} đ%`
                  : '-'}
              </strong>
            </span>
            <span>Hấp dẫn: ≥ 7%-10%</span>
          </div>
        </section>
      </div>
    );
  }

  // =========================================================================
  // TAB 4: NHÓM 3 - ĐỊNH GIÁ TÀI SẢN (RNAV & NCAV GRAHAM)
  // =========================================================================
  const updateRnavItem = (id: string, patch: Partial<RnavAdjustmentItem>) => {
    onUpdateAssumptions({
      rnavItems: assumptions.rnavItems.map((it) => (it.id === id ? { ...it, ...patch } : it)),
    });
  };

  const addRnavItem = () => {
    onUpdateAssumptions({
      rnavItems: [
        ...assumptions.rnavItems,
        {
          id: `custom_${Date.now()}`,
          label: `Dự án / Khoản đầu tư #${assumptions.rnavItems.length + 1}`,
          code: 'Bổ sung',
          bookValueB: 0,
          marketValueB: 0,
        },
      ],
    });
  };

  const removeRnavItem = (id: string) => {
    onUpdateAssumptions({
      rnavItems: assumptions.rnavItems.filter((it) => it.id !== id),
    });
  };

  return (
    <div className="space-y-4">
      {/* 7. RNAV Card */}
      <section className="rounded-2xl border bg-card p-4 sm:p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <Badge variant="default" className="text-[10px]">
                Công cụ 7
              </Badge>
              <h2 className="text-sm sm:text-base font-bold tracking-tight">
                RNAV - Giá trị Tài sản Ròng Định giá lại (BĐS, KCN &amp; Holding)
              </h2>
            </div>
            <p className="text-xs text-muted-foreground">
              Nhập giá trị thị trường ước tính của quỹ đất / dự án / công ty liên kết so với giá gốc
              sổ sách; tự động trừ thuế TNDN 20% trên phần chênh lệch tăng thêm.
            </p>
          </div>
          <div className="text-right">
            <div className="text-[11px] text-muted-foreground">RNAV / cổ phiếu</div>
            <div className="text-xl sm:text-2xl font-extrabold tabular-nums text-primary">
              {fmtVnd(rnav.fairPrice)}
            </div>
            {rnav.discountToNavPct !== null && (
              <div className="text-[11px] text-muted-foreground">
                {rnav.discountToNavPct >= 0
                  ? `Chiết khấu ${fmtN(rnav.discountToNavPct, 1)}% so với RNAV`
                  : `Cao hơn RNAV ${fmtN(-rnav.discountToNavPct, 1)}%`}
              </div>
            )}
          </div>
        </div>

        {/* Interactive Revaluation Table */}
        <div className="overflow-x-auto rounded-xl border">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b bg-muted/50 text-muted-foreground">
                <th className="px-3 py-2 text-left font-semibold">Khoản mục tài sản / Dự án</th>
                <th className="px-2.5 py-2 text-right font-semibold">Giá sổ sách (Tỷ)</th>
                <th className="px-2.5 py-2 text-right font-semibold">Giá thị trường (Tỷ)</th>
                <th className="px-2.5 py-2 text-right font-semibold">Chênh lệch</th>
                <th className="px-2.5 py-2 text-right font-semibold">Nhanh</th>
                <th className="px-2 py-2 w-8" />
              </tr>
            </thead>
            <tbody>
              {assumptions.rnavItems.map((it) => {
                const diff = it.marketValueB - it.bookValueB;
                return (
                  <tr key={it.id} className="border-b border-border/50 last:border-0">
                    <td className="px-3 py-2">
                      <input
                        type="text"
                        value={it.label}
                        onChange={(e) => updateRnavItem(it.id, { label: e.target.value })}
                        className="w-full min-w-[150px] bg-transparent font-medium outline-none focus:text-primary"
                      />
                      <div className="text-[10px] text-muted-foreground">{it.code}</div>
                    </td>
                    <td className="px-2.5 py-2 text-right">
                      <input
                        type="number"
                        step={10}
                        value={it.bookValueB}
                        onChange={(e) => {
                          const n = parseFloat(e.target.value);
                          if (!Number.isNaN(n)) updateRnavItem(it.id, { bookValueB: n });
                        }}
                        className="no-spinner h-7 w-22 rounded-md border border-input bg-background px-2 text-right font-semibold tabular-nums outline-none focus:border-ring"
                      />
                    </td>
                    <td className="px-2.5 py-2 text-right">
                      <input
                        type="number"
                        step={10}
                        value={it.marketValueB}
                        onChange={(e) => {
                          const n = parseFloat(e.target.value);
                          if (!Number.isNaN(n)) updateRnavItem(it.id, { marketValueB: n });
                        }}
                        className="no-spinner h-7 w-22 rounded-md border border-input bg-background px-2 text-right font-semibold tabular-nums text-primary outline-none focus:border-ring"
                      />
                    </td>
                    <td
                      className={cn(
                        'px-2.5 py-2 text-right font-semibold tabular-nums whitespace-nowrap',
                        diff > 0
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : diff < 0
                            ? 'text-rose-600 dark:text-rose-400'
                            : 'text-muted-foreground'
                      )}
                    >
                      {diff >= 0 ? '+' : ''}
                      {fmtN(diff, 1)}
                    </td>
                    <td className="px-2.5 py-2 text-right whitespace-nowrap">
                      <div className="inline-flex gap-1">
                        {[1.0, 1.3, 1.5].map((mult) => (
                          <button
                            key={mult}
                            type="button"
                            onClick={() =>
                              updateRnavItem(it.id, {
                                marketValueB: Number((it.bookValueB * mult).toFixed(1)),
                              })
                            }
                            className="rounded border px-1.5 py-0.5 text-[10px] font-semibold text-muted-foreground hover:border-primary/50 hover:text-primary cursor-pointer"
                            title={`Đặt giá thị trường = ${mult}× giá sổ sách`}
                          >
                            {mult === 1 ? '1×' : `+${Math.round((mult - 1) * 100)}%`}
                          </button>
                        ))}
                      </div>
                    </td>
                    <td className="px-2 py-2 text-right">
                      <button
                        type="button"
                        onClick={() => removeRnavItem(it.id)}
                        className="rounded p-1 text-muted-foreground hover:bg-rose-500/10 hover:text-rose-600 cursor-pointer"
                        aria-label="Xóa dòng"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap items-end justify-between gap-3">
          <Button type="button" variant="outline" size="sm" onClick={addRnavItem} className="h-8 text-xs">
            <Plus className="h-3.5 w-3.5" />
            <span>Thêm dự án / quỹ đất</span>
          </Button>

          <div className="flex flex-wrap items-end gap-2.5">
            <NumField
              label="Thuế TNDN dự kiến"
              value={assumptions.rnavTaxPct}
              step={1}
              min={0}
              max={35}
              suffix="%"
              className="w-32"
              onChange={(v) => {
                const n = parseFloat(v);
                if (!Number.isNaN(n)) onUpdateAssumptions({ rnavTaxPct: n });
              }}
            />
            <NumField
              label="CK chậm tiến độ (0-30%)"
              value={assumptions.rnavDelayDiscountPct}
              step={5}
              min={0}
              max={60}
              suffix="%"
              className="w-36"
              onChange={(v) => {
                const n = parseFloat(v);
                if (!Number.isNaN(n)) onUpdateAssumptions({ rnavDelayDiscountPct: n });
              }}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs tabular-nums">
          <div className="rounded-xl border bg-background/60 p-2.5">
            <div className="text-[10px] text-muted-foreground">VCSH công ty mẹ (400−429)</div>
            <div className="font-bold mt-0.5">{fmtB(rnav.parentEquityB)}</div>
          </div>
          <div className="rounded-xl border bg-background/60 p-2.5">
            <div className="text-[10px] text-muted-foreground">Thặng dư định giá lại</div>
            <div className="font-bold mt-0.5">
              {rnav.surplusB >= 0 ? '+' : ''}
              {fmtB(rnav.surplusB)}
            </div>
          </div>
          <div className="rounded-xl border bg-background/60 p-2.5">
            <div className="text-[10px] text-muted-foreground">Thuế TNDN ({assumptions.rnavTaxPct}%)</div>
            <div className="font-bold mt-0.5 text-rose-600 dark:text-rose-400">
              −{fmtB(rnav.citTaxB)}
            </div>
          </div>
          <div className="rounded-xl border border-primary/35 bg-primary/[0.05] p-2.5">
            <div className="text-[10px] text-muted-foreground">Tổng RNAV sau CK tiến độ</div>
            <div className="font-extrabold mt-0.5 text-primary">{fmtB(rnav.rnavNetB)}</div>
          </div>
        </div>
      </section>

      {/* 8. NCAV Benjamin Graham Card */}
      <section className="rounded-2xl border bg-card p-4 sm:p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <Badge variant="default" className="text-[10px]">
                Công cụ 8
              </Badge>
              <h2 className="text-sm sm:text-base font-bold tracking-tight">
                NCAV - Giá trị Tài sản Lưu động Ròng (&ldquo;Điếu xì gà&rdquo; Benjamin Graham)
              </h2>
              {ncav.isCigarButt && (
                <Badge variant="gain" className="text-[10px]">
                  Đạt chuẩn mua 2/3 NCAV!
                </Badge>
              )}
            </div>
            <p className="text-xs text-muted-foreground">
              <code>NCAV = TSNH (100) − Tổng nợ phải trả (300) − CP ưu đãi (411b) − NCI (429)</code>.
              Chuẩn Graham: mua khi Thị giá ≤ 2/3 NCAV/cp.
            </p>
          </div>

          <div className="text-right tabular-nums">
            <div className="text-[11px] text-muted-foreground">Giá mua chuẩn Graham (2/3 NCAV)</div>
            <div className="text-xl sm:text-2xl font-extrabold text-primary">
              {fmtVnd(ncav.grahamBuyPrice)}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs tabular-nums">
          <div className="rounded-xl border bg-background/60 p-3">
            <div className="text-[10px] text-muted-foreground">Tài sản ngắn hạn (Mã 100)</div>
            <div className="font-bold mt-0.5">{fmtB(raw.bs.ca !== null ? raw.bs.ca / 1000 : null)}</div>
          </div>
          <div className="rounded-xl border bg-background/60 p-3">
            <div className="text-[10px] text-muted-foreground">Tổng nợ phải trả (Mã 300)</div>
            <div className="font-bold mt-0.5">{fmtB(raw.bs.tl !== null ? raw.bs.tl / 1000 : null)}</div>
          </div>
          <div className="rounded-xl border bg-background/60 p-3">
            <div className="text-[10px] text-muted-foreground">NCAV ròng / cổ phiếu</div>
            <div
              className={cn(
                'font-extrabold mt-0.5',
                (ncav.ncavPerShare ?? -1) > 0
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-rose-600 dark:text-rose-400'
              )}
            >
              {fmtVnd(ncav.ncavPerShare)}
            </div>
          </div>
          <div className="rounded-xl border bg-background/60 p-3">
            <div className="text-[10px] text-muted-foreground">Thị giá / NCAV</div>
            <div className="font-extrabold mt-0.5">
              {ncav.priceToNcav !== null ? `${fmtN(ncav.priceToNcav, 2)}×` : 'NCAV ≤ 0'}
            </div>
          </div>
        </div>

        {ncav.qualityWarning ? (
          <div className="rounded-xl border border-rose-500/35 bg-rose-500/8 p-3 text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 shrink-0" />
            <span>{ncav.qualityWarning}</span>
          </div>
        ) : ncav.isCigarButt ? (
          <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/10 p-3 text-xs text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 shrink-0" />
            <span>
              Cổ phiếu đang giao dịch dưới 2/3 NCAV ({fmtVnd(P0)} ≤ {fmtVnd(ncav.grahamBuyPrice)})
              và không có dấu hiệu thua lỗ kéo dài!
            </span>
          </div>
        ) : (
          <div className="rounded-xl border bg-muted/35 p-3 text-xs text-muted-foreground flex items-center gap-2">
            <Scale className="h-4 w-4 shrink-0" />
            <span>
              {ncav.ncavPerShare && ncav.ncavPerShare > 0
                ? `NCAV dương (${fmtVnd(ncav.ncavPerShare)}/cp) nhưng thị giá hiện cao hơn ngưỡng 2/3 NCAV (${fmtVnd(ncav.grahamBuyPrice)}).`
                : 'Doanh nghiệp có tổng nợ lớn hơn tài sản ngắn hạn (NCAV âm) - không phải dạng "Điếu xì gà" Graham.'}
            </span>
          </div>
        )}
      </section>

      {/* 8b. NNWC Seth Klarman (Net-Net Working Capital - Chặt hơn NCAV) */}
      <section className="rounded-2xl border border-purple-500/30 bg-card p-4 sm:p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <Badge variant="outline" className="text-[10px] border-purple-500/40 bg-purple-500/10 text-purple-700 dark:text-purple-300">
                Công cụ 8b (Seth Klarman)
              </Badge>
              <h2 className="text-sm sm:text-base font-bold tracking-tight">
                NNWC - Giá trị Thanh lý Vốn lưu động Ròng (Margin of Safety, Ch.8)
              </h2>
              {ncav.isKlarmanNetNet && (
                <Badge variant="gain" className="text-[10px]">
                  Thị giá ≤ NNWC (Siêu rẻ!)
                </Badge>
              )}
            </div>
            <p className="text-xs text-muted-foreground">
              <code>NNWC = 100% Tiền &amp; HTM + 75% Phải thu (131) + 50% HTK (140) - Tổng nợ (300) - CP ưu đãi - NCI</code>.
              Khắt khe hơn NCAV vì chiết khấu rủi ro thu hồi nợ &amp; thanh lý hàng tồn kho.
            </p>
          </div>

          <div className="text-right tabular-nums">
            <div className="text-[11px] text-muted-foreground">NNWC / cổ phiếu</div>
            <div className="text-xl sm:text-2xl font-extrabold text-purple-600 dark:text-purple-400">
              {fmtVnd(ncav.nnwcPerShare)}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs tabular-nums">
          <div className="rounded-xl border bg-background/60 p-3">
            <div className="text-[10px] text-muted-foreground">100% Tiền &amp; HTM</div>
            <div className="font-bold mt-0.5">{fmtB(base.cashAndHtmB)}</div>
          </div>
          <div className="rounded-xl border bg-background/60 p-3">
            <div className="text-[10px] text-muted-foreground">75% Phải thu KH (131)</div>
            <div className="font-bold mt-0.5">
              {fmtB(raw.bs.ar !== null && raw.bs.ar !== undefined ? (raw.bs.ar * 0.75) / 1000 : null)}
            </div>
          </div>
          <div className="rounded-xl border bg-background/60 p-3">
            <div className="text-[10px] text-muted-foreground">50% Hàng tồn kho (140)</div>
            <div className="font-bold mt-0.5">
              {fmtB(raw.bs.inv !== null ? (raw.bs.inv * 0.5) / 1000 : null)}
            </div>
          </div>
          <div className="rounded-xl border bg-background/60 p-3">
            <div className="text-[10px] text-muted-foreground">Thị giá / NNWC</div>
            <div className="font-extrabold mt-0.5">
              {ncav.priceToNnwc !== null ? `${fmtN(ncav.priceToNnwc, 2)}×` : 'NNWC ≤ 0'}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

export function ValuationGuideModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  if (!open) return null;

  const profiles = Object.values(SECTOR_ARCHETYPES);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 backdrop-blur-xs p-3 sm:p-6"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Ngành nào theo phương pháp định giá nào và Thông tư 99/2025"
        className="flex max-h-[90vh] w-full max-w-5xl flex-col rounded-2xl border bg-background shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b bg-card px-4 sm:px-5 py-3.5">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4.5 w-4.5 text-primary" />
            <h2 className="text-sm sm:text-base font-bold">
              Ngành nào theo phương pháp nào &amp; Tại sao? (Chuẩn TT99/2025)
            </h2>
          </div>
          <Button type="button" variant="ghost" size="sm" onClick={onClose}>
            Đóng
          </Button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 text-xs">
          {/* 5 Sector Archetypes Detailed Breakdown */}
          <div className="space-y-3">
            {profiles.map((p) => (
              <div key={p.id} className="rounded-xl border bg-card p-3.5 space-y-2.5 shadow-2xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className={cn('rounded-md border px-2 py-0.5 text-[11px] font-bold', p.badgeClass)}>
                      {p.title}
                    </span>
                    <span className="text-[11px] text-muted-foreground">
                      Ví dụ: <strong className="text-foreground">{p.examples}</strong>
                    </span>
                  </div>
                  <Badge variant="outline" className="text-[10px]">
                    Biên an toàn mặc định: {p.defaultMosPct}%
                  </Badge>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 leading-relaxed">
                  <div className="rounded-lg border border-primary/25 bg-primary/[0.035] p-2.5 space-y-1">
                    <div className="font-bold text-primary">Chính: {p.primaryLabel}</div>
                    <p className="text-foreground/85">{p.whyPrimary}</p>
                  </div>
                  <div className="rounded-lg border border-emerald-500/25 bg-emerald-500/[0.04] p-2.5 space-y-1">
                    <div className="font-bold text-emerald-700 dark:text-emerald-300">
                      Kiểm chứng: {p.crossCheckLabel}
                    </div>
                    <p className="text-foreground/85">{p.whyCrossCheck}</p>
                  </div>
                  <div className="rounded-lg border border-rose-500/25 bg-rose-500/[0.04] p-2.5 space-y-1">
                    <div className="font-bold text-rose-700 dark:text-rose-300">
                      Tại sao KHÔNG dùng cách khác?
                    </div>
                    <p className="text-foreground/85">{p.whyNotOthers}</p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1 border-t border-border/50 text-[11px] text-muted-foreground">
                  <span className="font-semibold text-foreground">Checklist thực chiến:</span>
                  {p.checklist.map((item) => (
                    <span key={item} className="inline-flex items-center gap-1">
                      <Check className="h-3 w-3 text-emerald-600 shrink-0" />
                      {item}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>

          {/* TT99 Rules */}
          <div className="rounded-xl border border-primary/30 bg-primary/[0.05] p-3.5 space-y-1.5">
            <div className="font-bold text-primary flex items-center gap-1.5">
              <Layers className="h-4 w-4" />
              <span>Chuẩn kỹ thuật &amp; Thông tư 99/2025/TT-BTC</span>
            </div>
            <ul className="list-disc pl-4 space-y-1 text-foreground/90 leading-relaxed">
              <li>
                <strong>Dịch chuyển mã số TT99 vs TT200:</strong> <em>Báo cáo tình hình tài chính</em>{' '}
                thay CĐKT; <strong>Vay NH</strong> 320 → <strong>321</strong>;{' '}
                <strong>Vay DH</strong> 338 → <strong>339</strong>; <strong>Chi phí đi vay</strong>{' '}
                23 → <strong>24</strong>. Dự phòng HTM (<code>11457</code>) đã trừ vào HTM ròng;
                Goodwill 2026 chuyển sang <code>12680</code> đã được nhận diện fallback.
              </li>
              <li>
                <strong>FCFF không đếm trùng:</strong> Dùng công thức{' '}
                <code>FCFF = CFO + Lãi vay × (1 − t) − |CapEx|</code> thay vì xuất phát từ EBIT để
                không cộng trùng lãi tiền gửi (Mã 21) và chạy chuẩn cho cả DN lập LCTT trực tiếp.
              </li>
              <li>
                <strong>Dùng TTM (4 quý gần nhất) + Số cuối kỳ:</strong> Doanh nghiệp thiếu dữ liệu
                quý sẽ tự rơi về BCTC năm gần nhất (hiển thị rõ kỳ gốc &amp; số năm CAGR thực tế).
              </li>
            </ul>
          </div>

          {/* Expected Return, Reverse DCF & MoS */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div className="rounded-xl border bg-card p-3 space-y-1">
              <div className="font-bold flex items-center gap-1.5 text-emerald-700 dark:text-emerald-300">
                <TrendingUp className="h-3.5 w-3.5" />
                <span>Lợi nhuận kỳ vọng %/năm</span>
              </div>
              <p className="text-muted-foreground leading-relaxed">
                DCF giải <strong>Implied IRR</strong> trọn đời; DDM dùng <strong>D₁/P₀ + g</strong>;
                P/E, P/B, EV và RNAV quy đổi CAGR hội tụ về giá mục tiêu sau 3N/5N cộng cổ tức đều;
                FCF Yield dùng <strong>Yield + g∞</strong>. Mốc so sánh: gửi tiết kiệm ~5,5%, cổ phiếu
                tối thiểu <strong>≥ 12%/năm</strong>.
              </p>
            </div>
            <div className="rounded-xl border bg-card p-3 space-y-1">
              <div className="font-bold flex items-center gap-1.5">
                <RefreshCw className="h-3.5 w-3.5 text-primary" />
                <span>Định giá ngược (Reverse DCF)</span>
              </div>
              <p className="text-muted-foreground leading-relaxed">
                Lấy thị giá hiện tại giải ngược ra tốc độ tăng trưởng <em>g</em> mà thị trường đang
                kỳ vọng. Nếu một doanh nghiệp trưởng thành bị đòi tăng 25%/năm suốt 10 năm, biết ngay
                là đang quá đắt.
              </p>
            </div>
            <div className="rounded-xl border bg-card p-3 space-y-1">
              <div className="font-bold flex items-center gap-1.5">
                <Coins className="h-3.5 w-3.5 text-amber-600" />
                <span>Biên an toàn (Margin of Safety)</span>
              </div>
              <p className="text-muted-foreground leading-relaxed">
                Luôn định giá ra một khoảng giá trị từ ít nhất 2 phương pháp độc lập, rồi chiết khấu
                thêm <strong>20%-30%</strong> (con hào mạnh) hoặc <strong>40%-50%</strong> (chu kỳ /
                BĐS / rủi ro cao) để tìm vùng giải ngân.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

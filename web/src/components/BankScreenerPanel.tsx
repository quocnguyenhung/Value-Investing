import { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Calculator,
  Landmark,
  LineChart,
  Search,
  Star,
  X,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { cn, EXCHANGE_BADGE_CLASS, stripAccents } from '@/lib/utils';
import type { ScreenerTickerRaw } from '@/types/screener';

interface BankScreenerPanelProps {
  banks: ScreenerTickerRaw[];
  watchlistSet: Set<string>;
  onToggleWatchlist: (ticker: string) => void;
  onOpenValuation: (ticker: string) => void;
  onOpenCharts: (ticker: string) => void;
  onOpenBCTC: (ticker: string) => void;
}

type BankSortKey =
  | 'marketCapB'
  | 'roe'
  | 'roa'
  | 'nim'
  | 'cir'
  | 'npl'
  | 'llr'
  | 'ldr'
  | 'eqToTa'
  | 'loanGrowth'
  | 'pb'
  | 'pe'
  | 'adtv20B';

function fmtN(v: number | null | undefined, dec = 1): string {
  if (v === null || v === undefined || !Number.isFinite(v)) return '-';
  return new Intl.NumberFormat('vi-VN', {
    minimumFractionDigits: dec,
    maximumFractionDigits: dec,
  }).format(v);
}

function fmtMc(v: number | null): string {
  if (v === null || !Number.isFinite(v) || v <= 0) return '-';
  if (v >= 1000) return `${fmtN(v / 1000, 1)}N tỷ`;
  return `${fmtN(v, 0)} tỷ`;
}

export function BankScreenerPanel({
  banks,
  watchlistSet,
  onToggleWatchlist,
  onOpenValuation,
  onOpenCharts,
  onOpenBCTC,
}: BankScreenerPanelProps) {
  const [search, setSearch] = useState('');
  const [onlyWatchlist, setOnlyWatchlist] = useState(false);
  const [minNim, setMinNim] = useState<number | null>(null);
  const [maxCir, setMaxCir] = useState<number | null>(null);
  const [maxNpl, setMaxNpl] = useState<number | null>(null);
  const [minLlr, setMinLlr] = useState<number | null>(null);
  const [minRoe, setMinRoe] = useState<number | null>(null);
  const [maxPb, setMaxPb] = useState<number | null>(null);
  const [sortKey, setSortKey] = useState<BankSortKey>('roe');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');

  const rows = useMemo(() => {
    return banks.map((raw) => {
      const bk = raw.bk;
      const mcRaw = raw.mc?.latest ?? (raw.y[0] ? raw.mc?.[String(raw.y[0])] : undefined) ?? null;
      return {
        raw,
        bk,
        marketCapB: mcRaw !== null ? mcRaw / 1000 : null,
        adtv20B: raw.adtv !== undefined && raw.adtv !== null ? raw.adtv / 1000 : null,
      };
    });
  }, [banks]);

  const filtered = useMemo(() => {
    const q = stripAccents(search);
    return rows.filter(({ raw, bk }) => {
      if (onlyWatchlist && !watchlistSet.has(raw.t)) return false;
      if (minNim !== null && (bk?.nim === null || bk?.nim === undefined || bk.nim < minNim)) return false;
      if (maxCir !== null && (bk?.cir === null || bk?.cir === undefined || bk.cir > maxCir)) return false;
      if (maxNpl !== null && (bk?.npl === null || bk?.npl === undefined || bk.npl > maxNpl)) return false;
      if (minLlr !== null && (bk?.llr === null || bk?.llr === undefined || bk.llr < minLlr)) return false;
      if (minRoe !== null && (bk?.roe === null || bk?.roe === undefined || bk.roe < minRoe)) return false;
      if (maxPb !== null && (bk?.pb === null || bk?.pb === undefined || bk.pb > maxPb)) return false;
      if (!q) return true;
      return stripAccents(`${raw.t} ${raw.n} ${raw.fn}`).includes(q);
    });
  }, [rows, search, onlyWatchlist, watchlistSet, minNim, maxCir, maxNpl, minLlr, minRoe, maxPb]);

  const sorted = useMemo(() => {
    const arr = [...filtered];
    const getVal = (item: (typeof rows)[number]): number | null => {
      if (sortKey === 'marketCapB') return item.marketCapB;
      if (sortKey === 'adtv20B') return item.adtv20B;
      const v = item.bk?.[sortKey];
      return typeof v === 'number' && Number.isFinite(v) ? v : null;
    };
    arr.sort((a, b) => {
      const va = getVal(a);
      const vb = getVal(b);
      if (va === null && vb === null) return (b.marketCapB ?? 0) - (a.marketCapB ?? 0);
      if (va === null) return 1;
      if (vb === null) return -1;
      return sortDir === 'asc' ? va - vb : vb - va;
    });
    return arr;
  }, [filtered, sortKey, sortDir]);

  const handleSort = (key: BankSortKey) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'desc' ? 'asc' : 'desc'));
    } else {
      setSortKey(key);
      const lowerBetter: BankSortKey[] = ['cir', 'npl', 'pb', 'pe'];
      setSortDir(lowerBetter.includes(key) ? 'asc' : 'desc');
    }
  };

  const renderSortIcon = (key: BankSortKey) => {
    if (sortKey !== key) return <ArrowUpDown className="h-3 w-3 opacity-40 shrink-0" />;
    return sortDir === 'desc' ? (
      <ArrowDown className="h-3 w-3 text-primary shrink-0" />
    ) : (
      <ArrowUp className="h-3 w-3 text-primary shrink-0" />
    );
  };

  const applyPreset = (kind: 'all' | 'fortress' | 'cheap_quality') => {
    if (kind === 'all') {
      setMinNim(null);
      setMaxCir(null);
      setMaxNpl(null);
      setMinLlr(null);
      setMinRoe(null);
      setMaxPb(null);
      return;
    }
    if (kind === 'fortress') {
      setMinNim(3.0);
      setMaxCir(40);
      setMaxNpl(2.0);
      setMinLlr(100);
      setMinRoe(15);
      setMaxPb(null);
      return;
    }
    setMinNim(3.0);
    setMaxCir(45);
    setMaxNpl(2.5);
    setMinLlr(80);
    setMinRoe(15);
    setMaxPb(1.5);
  };

  return (
    <div className="space-y-3.5">
      {/* Bank Filter Header */}
      <section className="rounded-2xl border bg-card p-3.5 sm:p-4 shadow-xs space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2 flex-wrap">
              <Landmark className="h-4.5 w-4.5 text-violet-600 dark:text-violet-400" />
              <h2 className="text-sm sm:text-base font-extrabold tracking-tight">
                Bộ lọc Ngân hàng Chuyên sâu (NIM - CIR - NPL - LLR - ROE - P/B)
              </h2>
              <Badge variant="outline" className="text-[11px] bg-violet-500/12 text-violet-700 dark:text-violet-300 border-violet-500/30">
                {sorted.length}/{banks.length} ngân hàng
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground">
              Bộ chỉ số riêng cho ngành Ngân hàng (không dùng 13 chỉ tiêu TT200 phi tài chính).
              Chuẩn đẹp: <strong>NIM ≥ 3,5%</strong>, <strong>CIR ≤ 38%</strong>,{' '}
              <strong>NPL ≤ 2,0%</strong>, <strong>LLR ≥ 100%</strong>, <strong>ROE ≥ 16%</strong>.
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => applyPreset('all')}
              className="rounded-lg border px-2.5 py-1 text-xs font-semibold hover:border-primary/50 hover:text-primary cursor-pointer"
            >
              Tất cả NH
            </button>
            <button
              type="button"
              onClick={() => applyPreset('fortress')}
              className="rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-2.5 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/18 cursor-pointer"
            >
              Pháo đài (NPL ≤ 2% - LLR ≥ 100%)
            </button>
            <button
              type="button"
              onClick={() => applyPreset('cheap_quality')}
              className="rounded-lg border border-primary/35 bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary hover:bg-primary/18 cursor-pointer"
            >
              Chất lượng giá rẻ (ROE ≥ 15% - P/B ≤ 1,5×)
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2 pt-2 border-t text-xs">
          <div className="relative col-span-2">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm mã ngân hàng (VCB, ACB, TCB...)"
              className="h-8.5 w-full rounded-lg border border-input bg-background pl-8 pr-7 text-xs outline-none focus:border-ring focus:ring-2 focus:ring-ring/30"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {[
            { lbl: 'NIM ≥', val: minNim, set: setMinNim, suf: '%', step: 0.5 },
            { lbl: 'CIR ≤', val: maxCir, set: setMaxCir, suf: '%', step: 5 },
            { lbl: 'NPL ≤', val: maxNpl, set: setMaxNpl, suf: '%', step: 0.5 },
            { lbl: 'LLR ≥', val: minLlr, set: setMinLlr, suf: '%', step: 20 },
            { lbl: 'ROE ≥', val: minRoe, set: setMinRoe, suf: '%', step: 1 },
            { lbl: 'P/B ≤', val: maxPb, set: setMaxPb, suf: '×', step: 0.2 },
          ].map((f) => (
            <label
              key={f.lbl}
              className="inline-flex h-8.5 items-center rounded-lg border border-input bg-background px-2 focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/30"
            >
              <span className="text-[11px] text-muted-foreground whitespace-nowrap mr-1">{f.lbl}</span>
              <input
                type="number"
                step={f.step}
                value={f.val ?? ''}
                placeholder="-"
                onChange={(e) => f.set(e.target.value === '' ? null : Number(e.target.value))}
                className="no-spinner h-full w-full min-w-0 bg-transparent font-semibold tabular-nums outline-none text-right"
              />
              <span className="text-[10px] text-muted-foreground ml-1">{f.suf}</span>
            </label>
          ))}
        </div>

        <div className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
          <button
            type="button"
            onClick={() => setOnlyWatchlist((v) => !v)}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold cursor-pointer',
              onlyWatchlist
                ? 'border-amber-500/50 bg-amber-500/12 text-amber-700 dark:text-amber-300'
                : 'border-input bg-background text-muted-foreground hover:text-foreground'
            )}
          >
            <Star className={cn('h-3.5 w-3.5', onlyWatchlist && 'fill-amber-500 text-amber-500')} />
            <span>Chỉ xem Watchlist</span>
          </button>
          <span>Nhấn nút Định giá để mở P/B-ROE &amp; Residual Income (RIM) cho từng ngân hàng.</span>
        </div>
      </section>

      {/* Bank Table */}
      <div className="rounded-xl border bg-card overflow-hidden shadow-xs">
        <div className="overflow-x-auto bctc-scroll">
          <table className="w-full border-separate border-spacing-0 text-left">
            <thead>
              <tr>
                <th className="sticky left-0 top-0 z-20 border-b border-r border-border/60 bg-muted px-3 py-2.5 text-[11px] font-semibold uppercase text-muted-foreground min-w-[156px]">
                  Ngân hàng
                </th>
                {(
                  [
                    { key: 'marketCapB', label: 'Vốn hóa' },
                    { key: 'adtv20B', label: 'ADTV 20P' },
                    { key: 'nim', label: 'NIM' },
                    { key: 'cir', label: 'CIR' },
                    { key: 'npl', label: 'NPL' },
                    { key: 'llr', label: 'LLR' },
                    { key: 'roe', label: 'ROE' },
                    { key: 'roa', label: 'ROA' },
                    { key: 'ldr', label: 'LDR' },
                    { key: 'eqToTa', label: 'VCSH/TTS' },
                    { key: 'loanGrowth', label: 'Tăng TD' },
                    { key: 'pb', label: 'P/B' },
                    { key: 'pe', label: 'P/E' },
                  ] as Array<{ key: BankSortKey; label: string }>
                ).map((col) => (
                  <th
                    key={col.key}
                    className="border-b bg-muted/95 px-2.5 py-2.5 text-right text-[11px] font-semibold uppercase text-muted-foreground min-w-[78px]"
                  >
                    <button
                      type="button"
                      onClick={() => handleSort(col.key)}
                      className="inline-flex items-center justify-end gap-1 ml-auto hover:text-foreground cursor-pointer whitespace-nowrap"
                    >
                      <span>{col.label}</span>
                      {renderSortIcon(col.key)}
                    </button>
                  </th>
                ))}
                <th className="border-b bg-muted/95 px-2.5 py-2.5 text-right text-[11px] font-semibold uppercase text-muted-foreground min-w-[116px]">
                  Thao tác
                </th>
              </tr>
            </thead>
            <tbody>
              {sorted.map(({ raw, bk, marketCapB, adtv20B }, idx) => {
                const starred = watchlistSet.has(raw.t);
                const stickyBg = idx % 2 === 0 ? 'bg-card' : 'bg-[#fafbfc] dark:bg-[#171e2a]';
                return (
                  <tr
                    key={raw.t}
                    className={cn(
                      'group transition-colors hover:bg-accent/55',
                      idx % 2 === 0 ? 'bg-card' : 'bg-muted/[0.16]'
                    )}
                  >
                    <td
                      className={cn(
                        'sticky left-0 z-10 border-b border-r border-border/55 px-3 py-2 transition-colors group-hover:bg-accent',
                        stickyBg
                      )}
                    >
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onToggleWatchlist(raw.t)}
                          className="p-0.5 text-muted-foreground hover:text-amber-500 cursor-pointer"
                          title={starred ? 'Bỏ khỏi Watchlist' : 'Thêm vào Watchlist'}
                        >
                          <Star
                            className={cn(
                              'h-3.5 w-3.5',
                              starred && 'fill-amber-400 text-amber-500'
                            )}
                          />
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenValuation(raw.t)}
                          className="font-extrabold text-xs sm:text-sm hover:text-primary cursor-pointer"
                        >
                          {raw.t}
                        </button>
                        <span
                          className={cn(
                            'rounded border px-1 py-0 text-[9px] font-semibold',
                            EXCHANGE_BADGE_CLASS[raw.ex] || EXCHANGE_BADGE_CLASS.UPCOM
                          )}
                        >
                          {raw.ex}
                        </span>
                      </div>
                      <div className="truncate text-[11px] text-muted-foreground max-w-[140px] pl-5">
                        {raw.n}
                      </div>
                    </td>
                    <td className="border-b border-border/55 px-2.5 py-2 text-right text-xs tabular-nums whitespace-nowrap">
                      {fmtMc(marketCapB)}
                    </td>
                    <td className="border-b border-border/55 px-2.5 py-2 text-right text-xs tabular-nums whitespace-nowrap text-muted-foreground">
                      {adtv20B !== null ? `${fmtN(adtv20B, 1)} tỷ` : '-'}
                    </td>
                    <td
                      className={cn(
                        'border-b border-border/55 px-2.5 py-2 text-right text-xs tabular-nums whitespace-nowrap',
                        (bk?.nim ?? 0) >= 3.5 && 'text-emerald-600 dark:text-emerald-400 font-semibold'
                      )}
                    >
                      {bk?.nim !== null && bk?.nim !== undefined ? `${fmtN(bk.nim, 2)}%` : '-'}
                    </td>
                    <td
                      className={cn(
                        'border-b border-border/55 px-2.5 py-2 text-right text-xs tabular-nums whitespace-nowrap',
                        bk?.cir !== null && bk?.cir !== undefined && bk.cir <= 38
                          ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
                          : bk?.cir !== null && bk?.cir !== undefined && bk.cir > 55
                            ? 'text-rose-600 dark:text-rose-400 font-semibold'
                            : ''
                      )}
                    >
                      {bk?.cir !== null && bk?.cir !== undefined ? `${fmtN(bk.cir, 1)}%` : '-'}
                    </td>
                    <td
                      className={cn(
                        'border-b border-border/55 px-2.5 py-2 text-right text-xs tabular-nums whitespace-nowrap',
                        bk?.npl !== null && bk?.npl !== undefined && bk.npl <= 1.5
                          ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
                          : bk?.npl !== null && bk?.npl !== undefined && bk.npl > 3.0
                            ? 'text-rose-600 dark:text-rose-400 font-bold'
                            : ''
                      )}
                    >
                      {bk?.npl !== null && bk?.npl !== undefined ? `${fmtN(bk.npl, 2)}%` : '-'}
                    </td>
                    <td
                      className={cn(
                        'border-b border-border/55 px-2.5 py-2 text-right text-xs tabular-nums whitespace-nowrap',
                        (bk?.llr ?? 0) >= 120
                          ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
                          : bk?.llr !== null && bk?.llr !== undefined && bk.llr < 60
                            ? 'text-rose-600 dark:text-rose-400 font-semibold'
                            : ''
                      )}
                    >
                      {bk?.llr !== null && bk?.llr !== undefined ? `${fmtN(bk.llr, 0)}%` : '-'}
                    </td>
                    <td
                      className={cn(
                        'border-b border-border/55 px-2.5 py-2 text-right text-xs tabular-nums whitespace-nowrap font-semibold',
                        (bk?.roe ?? 0) >= 16
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : (bk?.roe ?? 0) < 10
                            ? 'text-rose-600 dark:text-rose-400'
                            : ''
                      )}
                    >
                      {bk?.roe !== null && bk?.roe !== undefined ? `${fmtN(bk.roe, 1)}%` : '-'}
                    </td>
                    <td className="border-b border-border/55 px-2.5 py-2 text-right text-xs tabular-nums whitespace-nowrap">
                      {bk?.roa !== null && bk?.roa !== undefined ? `${fmtN(bk.roa, 2)}%` : '-'}
                    </td>
                    <td className="border-b border-border/55 px-2.5 py-2 text-right text-xs tabular-nums whitespace-nowrap text-muted-foreground">
                      {bk?.ldr !== null && bk?.ldr !== undefined ? `${fmtN(bk.ldr, 0)}%` : '-'}
                    </td>
                    <td className="border-b border-border/55 px-2.5 py-2 text-right text-xs tabular-nums whitespace-nowrap text-muted-foreground">
                      {bk?.eqToTa !== null && bk?.eqToTa !== undefined ? `${fmtN(bk.eqToTa, 1)}%` : '-'}
                    </td>
                    <td className="border-b border-border/55 px-2.5 py-2 text-right text-xs tabular-nums whitespace-nowrap">
                      {bk?.loanGrowth !== null && bk?.loanGrowth !== undefined
                        ? `${bk.loanGrowth >= 0 ? '+' : ''}${fmtN(bk.loanGrowth, 1)}%`
                        : '-'}
                    </td>
                    <td className="border-b border-border/55 px-2.5 py-2 text-right text-xs tabular-nums whitespace-nowrap font-bold">
                      {bk?.pb !== null && bk?.pb !== undefined ? `${fmtN(bk.pb, 2)}×` : '-'}
                    </td>
                    <td className="border-b border-border/55 px-2.5 py-2 text-right text-xs tabular-nums whitespace-nowrap">
                      {bk?.pe !== null && bk?.pe !== undefined ? `${fmtN(bk.pe, 1)}×` : '-'}
                    </td>
                    <td className="border-b border-border/55 px-2.5 py-2 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onOpenValuation(raw.t)}
                          className="inline-flex items-center gap-1 rounded-md border border-primary/35 bg-primary/10 px-2 py-1 text-[11px] font-semibold text-primary hover:bg-primary/20 cursor-pointer"
                        >
                          <Calculator className="h-3 w-3" />
                          <span>Định giá</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenCharts(raw.t)}
                          className="inline-flex items-center gap-1 rounded-md border border-sky-500/35 bg-sky-500/10 px-1.5 py-1 text-[11px] font-semibold text-sky-700 dark:text-sky-300 hover:bg-sky-500/20 cursor-pointer"
                          title={`Biểu đồ & Backtest ${raw.t}`}
                        >
                          <LineChart className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenBCTC(raw.t)}
                          className="rounded-md border px-1.5 py-1 text-[11px] font-medium text-muted-foreground hover:text-foreground cursor-pointer"
                        >
                          BCTC
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

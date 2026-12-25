import { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown, Search, ShieldCheck, Sparkles, Star, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { NativeSelect } from '@/components/ui/select';
import { saveFilteredQueue } from '@/lib/storage';
import { computeBaseMetrics, detectValuationArchetype } from '@/lib/valuationEngine';
import { cn, EXCHANGE_BADGE_CLASS, stripAccents } from '@/lib/utils';
import type { ValuationBaseMetrics, ValuationTickerRaw } from '@/types/valuation';

interface ValuationMarketScannerProps {
  items: ValuationTickerRaw[];
  activeTicker: string;
  watchlistSet: Set<string>;
  onToggleWatchlist: (ticker: string) => void;
  onSelectForValuation: (ticker: string) => void;
}

type QuickScanPreset =
  | 'all'
  | 'moat_cheap'
  | 'ncav_cigar'
  | 'klarman_nnwc'
  | 'ev_negative'
  | 'fcf_yield_high'
  | 'pe_cheap_roe'
  | 'financial_pb'
  | 'div_high';

type ScanSortKey =
  | 'marketCapB'
  | 'adtv20B'
  | 'moatScore'
  | 'currentPE'
  | 'currentPB'
  | 'currentEvEbit'
  | 'fcfYieldMcPct'
  | 'dividendYieldPct'
  | 'roeTtmPct'
  | 'priceToNcav'
  | 'priceToNnwc';

const PRESETS: Array<{ id: QuickScanPreset; label: string; desc: string }> = [
  { id: 'all', label: 'Toàn thị trường', desc: 'Tất cả doanh nghiệp có dữ liệu thị giá & TTM' },
  {
    id: 'moat_cheap',
    label: 'Con hào × Giá rẻ ★',
    desc: 'Con hào ≥ 65 điểm, 0 Cờ đỏ, P/E ≤ 14× hoặc FCF Yield ≥ 6% & thanh khoản ≥ 0,5 tỷ/phiên',
  },
  {
    id: 'ncav_cigar',
    label: 'Điếu xì gà Graham (≤ 2/3 NCAV)',
    desc: 'DN phi tài chính có Thị giá ≤ 2/3 NCAV/cp & không lỗ kéo dài (≤ 1/3 năm gần nhất)',
  },
  {
    id: 'klarman_nnwc',
    label: 'Klarman Net-Net (≤ 1× NNWC)',
    desc: 'Thị giá ≤ 1,0× NNWC (100% Tiền + 75% Phải thu + 50% HTK - Tổng nợ) & không lỗ kéo dài',
  },
  {
    id: 'ev_negative',
    label: 'EV ≤ 0 (Tiền ròng > Vốn hóa)',
    desc: 'Tiền & tiền gửi đã lớn hơn toàn bộ Vốn hóa + Nợ vay + NCI - hoạt động lõi gần như miễn phí',
  },
  {
    id: 'fcf_yield_high',
    label: 'FCF Yield ≥ 7%',
    desc: 'DN phi tài chính có FCF Yield / Vốn hóa ≥ 7% (hấp dẫn hơn lãi suất tiết kiệm)',
  },
  {
    id: 'pe_cheap_roe',
    label: 'P/E < 10× & ROE ≥ 15%',
    desc: 'Sinh lời tốt nhưng định giá P/E đang dưới 10 lần',
  },
  {
    id: 'financial_pb',
    label: 'Ngân hàng / CK / BH (P/B & ROE)',
    desc: 'Định giá nhóm tài chính theo P/B gắn với ROE & Residual Income',
  },
  {
    id: 'div_high',
    label: 'Cổ tức tiền mặt ≥ 6%',
    desc: 'Phù hợp định giá bằng mô hình DDM (Gordon)',
  },
];

function fmtVnd(v: number | null): string {
  if (v === null || !Number.isFinite(v) || v <= 0) return '-';
  return `${new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 0 }).format(Math.round(v))}đ`;
}

function fmtN(v: number | null, dec = 1): string {
  if (v === null || !Number.isFinite(v)) return '-';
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

export function ValuationMarketScanner({
  items,
  activeTicker,
  watchlistSet,
  onToggleWatchlist,
  onSelectForValuation,
}: ValuationMarketScannerProps) {
  const [preset, setPreset] = useState<QuickScanPreset>('all');
  const [search, setSearch] = useState('');
  const [exchange, setExchange] = useState<'ALL' | 'HOSE' | 'HNX' | 'UPCOM'>('ALL');
  const [industry, setIndustry] = useState('ALL');
  const [minMoatScore, setMinMoatScore] = useState<number | null>(null);
  const [onlyZeroRedFlags, setOnlyZeroRedFlags] = useState(false);
  const [onlyNetCash, setOnlyNetCash] = useState(false);
  const [onlyWatchlist, setOnlyWatchlist] = useState(false);
  const [minAdtvB, setMinAdtvB] = useState<number | null>(null);
  const [sortKey, setSortKey] = useState<ScanSortKey>('marketCapB');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [limit, setLimit] = useState(50);

  const computed = useMemo<
    Array<{
      raw: ValuationTickerRaw;
      base: ValuationBaseMetrics;
      archTitle: string;
      moatScore: number | null;
    }>
  >(
    () =>
      items.map((raw) => ({
        raw,
        base: computeBaseMetrics(raw),
        archTitle: detectValuationArchetype(raw).id,
        moatScore: raw.moat?.score ?? null,
      })),
    [items]
  );

  const industries = useMemo(() => {
    const map = new Map<string, number>();
    for (const it of items) {
      if (it.ind) map.set(it.ind, (map.get(it.ind) || 0) + 1);
    }
    return [...map.entries()].sort((a, b) => b[1] - a[1]);
  }, [items]);

  const filtered = useMemo(() => {
    const q = stripAccents(search);
    return computed.filter(({ raw, base, moatScore }) => {
      if (onlyWatchlist && !watchlistSet.has(raw.t)) return false;
      if (exchange !== 'ALL' && raw.ex !== exchange) return false;
      if (industry !== 'ALL' && raw.ind !== industry) return false;
      if (minMoatScore !== null && (moatScore === null || moatScore < minMoatScore)) return false;
      if (onlyZeroRedFlags && (raw.ct !== 'corp' || (raw.moat?.rf ?? 1) > 0)) return false;
      if (onlyNetCash && !raw.moat?.netCash) return false;
      if (minAdtvB !== null && minAdtvB > 0 && (base.adtv20B === null || base.adtv20B < minAdtvB)) {
        return false;
      }

      if (preset === 'moat_cheap') {
        const goodVal =
          (base.currentPE !== null && base.currentPE > 0 && base.currentPE <= 14) ||
          (base.fcfYieldMcPct !== null && base.fcfYieldMcPct >= 6);
        if (
          raw.ct !== 'corp' ||
          moatScore === null ||
          moatScore < 65 ||
          (raw.moat?.rf ?? 1) > 0 ||
          !goodVal ||
          (base.adtv20B ?? 0) < 0.5
        ) {
          return false;
        }
      } else if (preset === 'ncav_cigar') {
        if (
          raw.ct !== 'corp' ||
          base.grahamBuyPrice === null ||
          base.priceVnd <= 0 ||
          base.priceVnd > base.grahamBuyPrice ||
          raw.h.loss3 >= 2
        ) {
          return false;
        }
      } else if (preset === 'klarman_nnwc') {
        if (
          raw.ct !== 'corp' ||
          base.priceToNnwc === null ||
          base.priceToNnwc <= 0 ||
          base.priceToNnwc > 1.0 ||
          raw.h.loss3 >= 2
        ) {
          return false;
        }
      } else if (preset === 'ev_negative') {
        if (raw.ct !== 'corp' || base.evB > 0 || base.marketCapB <= 0 || raw.h.loss3 >= 2) {
          return false;
        }
      } else if (preset === 'fcf_yield_high') {
        if (
          raw.ct !== 'corp' ||
          base.fcfYieldMcPct === null ||
          base.fcfYieldMcPct < 7 ||
          base.fcfYieldMcPct > 120
        ) {
          return false;
        }
      } else if (preset === 'pe_cheap_roe') {
        if (
          base.currentPE === null ||
          base.currentPE <= 0 ||
          base.currentPE >= 10 ||
          base.roeTtmPct === null ||
          base.roeTtmPct < 15
        ) {
          return false;
        }
      } else if (preset === 'financial_pb') {
        if (raw.ct === 'corp') return false;
      } else if (preset === 'div_high') {
        if (base.dividendYieldPct === null || base.dividendYieldPct < 6) return false;
      }

      if (!q) return true;
      return stripAccents(`${raw.t} ${raw.n} ${raw.fn} ${raw.ind}`).includes(q);
    });
  }, [
    computed,
    preset,
    search,
    exchange,
    industry,
    minMoatScore,
    onlyZeroRedFlags,
    onlyNetCash,
    onlyWatchlist,
    watchlistSet,
    minAdtvB,
  ]);

  const sorted = useMemo(() => {
    const arr = [...filtered];
    arr.sort((a, b) => {
      const va = sortKey === 'moatScore' ? a.moatScore : a.base[sortKey];
      const vb = sortKey === 'moatScore' ? b.moatScore : b.base[sortKey];
      const na = typeof va === 'number' && Number.isFinite(va) ? va : null;
      const nb = typeof vb === 'number' && Number.isFinite(vb) ? vb : null;
      if (na === null && nb === null) return b.base.marketCapB - a.base.marketCapB;
      if (na === null) return 1;
      if (nb === null) return -1;
      return sortDir === 'asc' ? na - nb : nb - na;
    });
    return arr;
  }, [filtered, sortKey, sortDir]);

  const handleSort = (key: ScanSortKey) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'desc' ? 'asc' : 'desc'));
    } else {
      setSortKey(key);
      const lowerPreferred: ScanSortKey[] = [
        'currentPE',
        'currentPB',
        'currentEvEbit',
        'priceToNcav',
        'priceToNnwc',
      ];
      setSortDir(lowerPreferred.includes(key) ? 'asc' : 'desc');
    }
  };

  const renderSortIcon = (key: ScanSortKey) => {
    if (sortKey !== key) return <ArrowUpDown className="h-3 w-3 opacity-40 shrink-0" />;
    return sortDir === 'desc' ? (
      <ArrowDown className="h-3 w-3 text-primary shrink-0" />
    ) : (
      <ArrowUp className="h-3 w-3 text-primary shrink-0" />
    );
  };

  return (
    <div className="space-y-3.5">
      {/* Scanner Controls */}
      <div className="rounded-2xl border bg-card p-3.5 sm:p-4 shadow-xs space-y-3">
        <div className="space-y-1.5">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
            <Sparkles className="h-3.5 w-3.5 text-amber-500" />
            <span>Bộ quét định giá nhanh toàn thị trường ({items.length.toLocaleString('vi-VN')} mã)</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  setPreset(p.id);
                  setLimit(50);
                  if (p.id === 'ncav_cigar') {
                    setSortKey('priceToNcav');
                    setSortDir('asc');
                  } else if (p.id === 'klarman_nnwc') {
                    setSortKey('priceToNnwc');
                    setSortDir('asc');
                  } else if (p.id === 'moat_cheap') {
                    setSortKey('moatScore');
                    setSortDir('desc');
                  } else if (p.id === 'fcf_yield_high') {
                    setSortKey('fcfYieldMcPct');
                    setSortDir('desc');
                  } else if (p.id === 'div_high') {
                    setSortKey('dividendYieldPct');
                    setSortDir('desc');
                  } else if (p.id === 'pe_cheap_roe') {
                    setSortKey('currentPE');
                    setSortDir('asc');
                  } else {
                    setSortKey('marketCapB');
                    setSortDir('desc');
                  }
                }}
                className={cn(
                  'rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-all cursor-pointer whitespace-nowrap',
                  preset === p.id
                    ? 'border-primary bg-primary/12 text-primary ring-1 ring-primary/30'
                    : 'border-border bg-background text-foreground hover:border-primary/40 hover:bg-accent/50'
                )}
              >
                {p.label}
              </button>
            ))}
          </div>
          <p className="text-[11px] text-muted-foreground">
            {PRESETS.find((p) => p.id === preset)?.desc} • Đang khớp{' '}
            <strong>{filtered.length.toLocaleString('vi-VN')}</strong> mã (nhấn vào 1 mã để mở Bàn
            Định Giá 8 phương pháp).
          </p>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-12 gap-2 pt-2 border-t">
          <div className="relative col-span-2 lg:col-span-6">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setLimit(50);
              }}
              placeholder="Tìm mã CK, tên công ty, ngành..."
              className="h-9 w-full rounded-lg border border-input bg-background pl-8.5 pr-8 text-xs font-medium shadow-2xs outline-none focus:border-ring focus:ring-2 focus:ring-ring/35"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-muted-foreground hover:bg-accent cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <NativeSelect
            wrapperClassName="col-span-1 lg:col-span-3"
            value={exchange}
            onChange={(e) => {
              setExchange(e.target.value as 'ALL' | 'HOSE' | 'HNX' | 'UPCOM');
              setLimit(50);
            }}
            aria-label="Lọc sàn"
          >
            <option value="ALL">Tất cả sàn</option>
            <option value="HOSE">Sàn HOSE</option>
            <option value="HNX">Sàn HNX</option>
            <option value="UPCOM">Sàn UPCOM</option>
          </NativeSelect>

          <NativeSelect
            wrapperClassName="col-span-1 lg:col-span-3"
            value={industry}
            onChange={(e) => {
              setIndustry(e.target.value);
              setLimit(50);
            }}
            aria-label="Lọc ngành"
          >
            <option value="ALL">Tất cả ngành ({industries.length})</option>
            {industries.map(([ind, cnt]) => (
              <option key={ind} value={ind}>
                {ind} ({cnt})
              </option>
            ))}
          </NativeSelect>
        </div>

        {/* Cross-filter Moat x Liquidity x Watchlist */}
        <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
          <button
            type="button"
            onClick={() => setOnlyWatchlist((v) => !v)}
            className={cn(
              'inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 font-semibold cursor-pointer',
              onlyWatchlist
                ? 'border-amber-500/50 bg-amber-500/12 text-amber-700 dark:text-amber-300'
                : 'border-input bg-background text-muted-foreground hover:text-foreground'
            )}
          >
            <Star className={cn('h-3.5 w-3.5', onlyWatchlist && 'fill-amber-400 text-amber-500')} />
            <span>Watchlist</span>
          </button>

          <button
            type="button"
            onClick={() => setOnlyZeroRedFlags((v) => !v)}
            className={cn(
              'inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 font-semibold cursor-pointer',
              onlyZeroRedFlags
                ? 'border-emerald-500/45 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300'
                : 'border-input bg-background text-muted-foreground hover:text-foreground'
            )}
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>Sạch (0 Cờ đỏ)</span>
          </button>

          <button
            type="button"
            onClick={() => setOnlyNetCash((v) => !v)}
            className={cn(
              'inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 font-semibold cursor-pointer',
              onlyNetCash
                ? 'border-sky-500/45 bg-sky-500/12 text-sky-700 dark:text-sky-300'
                : 'border-input bg-background text-muted-foreground hover:text-foreground'
            )}
          >
            <span>Net Cash</span>
          </button>

          <label className="inline-flex h-8 items-center rounded-lg border border-input bg-background px-2">
            <span className="text-[11px] text-muted-foreground mr-1">Con Hào ≥</span>
            <input
              type="number"
              step={5}
              min={0}
              max={100}
              placeholder="0"
              value={minMoatScore ?? ''}
              onChange={(e) =>
                setMinMoatScore(e.target.value === '' ? null : Number(e.target.value))
              }
              className="no-spinner h-full w-11 bg-transparent font-semibold tabular-nums text-right outline-none"
            />
          </label>

          <label className="inline-flex h-8 items-center rounded-lg border border-input bg-background px-2">
            <span className="text-[11px] text-muted-foreground mr-1">ADTV ≥</span>
            <input
              type="number"
              step={0.5}
              min={0}
              placeholder="0"
              value={minAdtvB ?? ''}
              onChange={(e) => setMinAdtvB(e.target.value === '' ? null : Number(e.target.value))}
              className="no-spinner h-full w-12 bg-transparent font-semibold tabular-nums text-right outline-none"
            />
            <span className="text-[10px] text-muted-foreground ml-1">tỷ/P</span>
          </label>
        </div>
      </div>

      {/* Scanner Table */}
      <div className="rounded-xl border bg-card overflow-hidden shadow-xs">
        <div className="overflow-x-auto bctc-scroll">
          <table className="w-full border-separate border-spacing-0 text-left">
            <thead>
              <tr>
                <th className="sticky left-0 top-0 z-20 border-b border-r border-border/60 bg-muted px-3 py-2.5 text-[11px] font-semibold uppercase text-muted-foreground min-w-[160px]">
                  Mã CK / Ngành
                </th>
                <th className="border-b bg-muted/95 px-2.5 py-2.5 text-right text-[11px] font-semibold uppercase text-muted-foreground min-w-[84px]">
                  Thị giá
                </th>
                {(
                  [
                    { key: 'marketCapB', label: 'Vốn hóa' },
                    { key: 'adtv20B', label: 'ADTV 20P' },
                    { key: 'moatScore', label: 'Con Hào' },
                    { key: 'currentPE', label: 'P/E TTM' },
                    { key: 'currentPB', label: 'P/B' },
                    { key: 'roeTtmPct', label: 'ROE TTM' },
                    { key: 'currentEvEbit', label: 'EV/EBIT' },
                    { key: 'fcfYieldMcPct', label: 'FCF Yield' },
                    { key: 'dividendYieldPct', label: 'Cổ tức %' },
                    { key: 'priceToNnwc', label: 'Giá/NNWC' },
                    { key: 'priceToNcav', label: 'Giá/NCAV' },
                  ] as Array<{ key: ScanSortKey; label: string }>
                ).map((col) => (
                  <th
                    key={col.key}
                    className="border-b bg-muted/95 px-2.5 py-2.5 text-right text-[11px] font-semibold uppercase text-muted-foreground min-w-[88px]"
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
              </tr>
            </thead>
            <tbody>
              {sorted.slice(0, limit).map(({ raw, base, moatScore }, idx) => {
                const isSelected = raw.t === activeTicker;
                const starred = watchlistSet.has(raw.t);
                const isCigar =
                  raw.ct === 'corp' &&
                  base.grahamBuyPrice !== null &&
                  base.priceVnd > 0 &&
                  base.priceVnd <= base.grahamBuyPrice;
                const isNetNet =
                  raw.ct === 'corp' &&
                  base.priceToNnwc !== null &&
                  base.priceToNnwc > 0 &&
                  base.priceToNnwc <= 1.0;
                return (
                  <tr
                    key={raw.t}
                    onClick={() => {
                      saveFilteredQueue(
                        `Quét: ${PRESETS.find((p) => p.id === preset)?.label || 'Thị trường'}`,
                        sorted.map((s) => s.raw.t)
                      );
                      onSelectForValuation(raw.t);
                    }}
                    className={cn(
                      'group cursor-pointer transition-colors hover:bg-accent/60',
                      isSelected
                        ? 'bg-primary/[0.07]'
                        : idx % 2 === 0
                          ? 'bg-card'
                          : 'bg-muted/[0.16]'
                    )}
                  >
                    <td
                      className={cn(
                        'sticky left-0 z-10 border-b border-r border-border/55 px-3 py-2 transition-colors group-hover:bg-accent',
                        isSelected
                          ? 'bg-primary/[0.08]'
                          : idx % 2 === 0
                            ? 'bg-card'
                            : 'bg-[#fafbfc] dark:bg-[#171e2a]'
                      )}
                    >
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onToggleWatchlist(raw.t);
                          }}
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
                        <span className="font-extrabold text-xs sm:text-sm group-hover:text-primary">
                          {raw.t}
                        </span>
                        <span
                          className={cn(
                            'rounded border px-1 py-0 text-[9px] font-semibold',
                            EXCHANGE_BADGE_CLASS[raw.ex] || EXCHANGE_BADGE_CLASS.UPCOM
                          )}
                        >
                          {raw.ex}
                        </span>
                        {raw.bs.tt99 && (
                          <span className="rounded bg-emerald-500/12 px-1 py-0 text-[9px] font-semibold text-emerald-700 dark:text-emerald-300">
                            TT99
                          </span>
                        )}
                      </div>
                      <div className="truncate text-[11px] text-muted-foreground max-w-[165px] pl-5">
                        {raw.n}
                      </div>
                    </td>
                    <td className="border-b border-border/55 px-2.5 py-2 text-right text-xs font-bold tabular-nums whitespace-nowrap">
                      {fmtVnd(base.priceVnd)}
                    </td>
                    <td className="border-b border-border/55 px-2.5 py-2 text-right text-xs tabular-nums whitespace-nowrap text-muted-foreground">
                      {fmtMc(base.marketCapB)}
                    </td>
                    <td className="border-b border-border/55 px-2.5 py-2 text-right text-xs tabular-nums whitespace-nowrap text-muted-foreground">
                      {base.adtv20B !== null ? `${fmtN(base.adtv20B, 1)} tỷ` : '-'}
                    </td>
                    <td className="border-b border-border/55 px-2.5 py-2 text-right text-xs tabular-nums whitespace-nowrap font-bold">
                      {moatScore !== null ? (
                        <span
                          className={cn(
                            moatScore >= 75
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : moatScore >= 55
                                ? 'text-sky-600 dark:text-sky-400'
                                : 'text-rose-600 dark:text-rose-400'
                          )}
                        >
                          {moatScore}
                        </span>
                      ) : (
                        '-'
                      )}
                    </td>
                    <td className="border-b border-border/55 px-2.5 py-2 text-right text-xs tabular-nums whitespace-nowrap font-medium">
                      {base.currentPE !== null ? `${fmtN(base.currentPE, 1)}×` : '-'}
                    </td>
                    <td className="border-b border-border/55 px-2.5 py-2 text-right text-xs tabular-nums whitespace-nowrap font-medium">
                      {base.currentPB !== null ? `${fmtN(base.currentPB, 2)}×` : '-'}
                    </td>
                    <td
                      className={cn(
                        'border-b border-border/55 px-2.5 py-2 text-right text-xs tabular-nums whitespace-nowrap',
                        base.roeTtmPct !== null && base.roeTtmPct >= 15
                          ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
                          : ''
                      )}
                    >
                      {base.roeTtmPct !== null ? `${fmtN(base.roeTtmPct, 1)}%` : '-'}
                    </td>
                    <td className="border-b border-border/55 px-2.5 py-2 text-right text-xs tabular-nums whitespace-nowrap">
                      {raw.ct === 'corp' && base.evB <= 0 ? (
                        <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                          EV≤0
                        </span>
                      ) : base.currentEvEbit !== null ? (
                        `${fmtN(base.currentEvEbit, 1)}×`
                      ) : (
                        '-'
                      )}
                    </td>
                    <td
                      className={cn(
                        'border-b border-border/55 px-2.5 py-2 text-right text-xs tabular-nums whitespace-nowrap',
                        base.fcfYieldMcPct !== null && base.fcfYieldMcPct >= 7
                          ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
                          : base.fcfYieldMcPct !== null && base.fcfYieldMcPct < 0
                            ? 'text-rose-600 dark:text-rose-400'
                            : ''
                      )}
                    >
                      {base.fcfYieldMcPct !== null ? `${fmtN(base.fcfYieldMcPct, 1)}%` : '-'}
                    </td>
                    <td
                      className={cn(
                        'border-b border-border/55 px-2.5 py-2 text-right text-xs tabular-nums whitespace-nowrap',
                        base.dividendYieldPct !== null && base.dividendYieldPct >= 6
                          ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
                          : ''
                      )}
                    >
                      {base.dividendYieldPct !== null ? `${fmtN(base.dividendYieldPct, 1)}%` : '-'}
                    </td>
                    <td
                      className={cn(
                        'border-b border-border/55 px-2.5 py-2 text-right text-xs tabular-nums whitespace-nowrap',
                        isNetNet
                          ? 'bg-purple-500/12 text-purple-700 dark:text-purple-300 font-bold'
                          : 'text-muted-foreground'
                      )}
                    >
                      {base.priceToNnwc !== null ? `${fmtN(base.priceToNnwc, 2)}×` : '-'}
                    </td>
                    <td
                      className={cn(
                        'border-b border-border/55 px-2.5 py-2 text-right text-xs tabular-nums whitespace-nowrap',
                        isCigar
                          ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 font-bold'
                          : 'text-muted-foreground'
                      )}
                    >
                      {base.priceToNcav !== null ? `${fmtN(base.priceToNcav, 2)}×` : '-'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 border-t bg-muted/30 px-3.5 py-2 text-xs text-muted-foreground">
          <span>
            Đang hiển thị {Math.min(limit, sorted.length)} / {sorted.length} mã • Nhấn vào bất kỳ
            dòng nào để định giá chi tiết bằng 8 công cụ
          </span>
          {sorted.length > limit && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setLimit((n) => n + 50)}
              className="h-7 text-xs"
            >
              Xem thêm ({sorted.length - limit} mã còn lại)
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

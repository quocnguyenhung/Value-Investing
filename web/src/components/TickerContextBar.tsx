import {
  ArrowLeft,
  Calculator,
  ChevronLeft,
  ChevronRight,
  FileText,
  Filter,
  LineChart,
} from 'lucide-react';
import { loadFilteredQueue } from '@/lib/storage';
import { cn } from '@/lib/utils';

export type TickerWorkspaceView = 'bctc' | 'valuation' | 'charts';

interface TickerContextBarProps {
  symbol: string;
  activeView: TickerWorkspaceView;
  onOpenBCTC: (ticker: string) => void;
  onOpenValuation: (ticker: string) => void;
  onOpenCharts: (ticker: string) => void;
  onBackToScreener: () => void;
}

/**
 * Thanh chuyển nhanh cùng 1 mã CK giữa: BCTC gốc <-> Định giá <-> Biểu đồ 13 TC & Backtest,
 * đồng thời giữ danh sách mã đã lọc từ trang /screener để bấm Mã trước / Mã tiếp cực mượt.
 */
export function TickerContextBar({
  symbol,
  activeView,
  onOpenBCTC,
  onOpenValuation,
  onOpenCharts,
  onBackToScreener,
}: TickerContextBarProps) {
  const cleanSym = symbol.toUpperCase().trim();
  const queue = loadFilteredQueue();
  const idxInQueue = queue ? queue.tickers.indexOf(cleanSym) : -1;
  const prevSym = queue && idxInQueue > 0 ? queue.tickers[idxInQueue - 1] : null;
  const nextSym =
    queue && idxInQueue >= 0 && idxInQueue < queue.tickers.length - 1
      ? queue.tickers[idxInQueue + 1]
      : null;

  const jumpSibling = (targetSym: string) => {
    if (activeView === 'bctc') onOpenBCTC(targetSym);
    else if (activeView === 'valuation') onOpenValuation(targetSym);
    else onOpenCharts(targetSym);
  };

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-card/85 px-3 py-2 shadow-2xs">
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={onBackToScreener}
          className="inline-flex h-8 items-center gap-1 rounded-lg border border-border bg-background px-2.5 text-xs font-semibold text-muted-foreground hover:border-primary/45 hover:text-primary transition-colors cursor-pointer whitespace-nowrap"
          title="Quay lại trang Lọc Giá Trị (giữ nguyên bộ lọc của bạn)"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <Filter className="h-3 w-3 hidden sm:block" />
          <span>Về Lọc Giá Trị</span>
        </button>

        <div className="hidden sm:block h-5 w-px bg-border mx-0.5" aria-hidden="true" />

        <div className="inline-flex h-8 items-center rounded-lg border bg-muted/55 p-0.5 text-xs font-semibold">
          <button
            type="button"
            onClick={() => activeView !== 'bctc' && onOpenBCTC(cleanSym)}
            className={cn(
              'inline-flex h-full items-center gap-1 rounded-md px-2.5 transition-all whitespace-nowrap',
              activeView === 'bctc'
                ? 'bg-card text-primary shadow-2xs cursor-default'
                : 'text-muted-foreground hover:text-foreground cursor-pointer'
            )}
          >
            <FileText className="h-3.5 w-3.5 shrink-0" />
            <span>BCTC ({cleanSym})</span>
          </button>
          <button
            type="button"
            onClick={() => activeView !== 'valuation' && onOpenValuation(cleanSym)}
            className={cn(
              'inline-flex h-full items-center gap-1 rounded-md px-2.5 transition-all whitespace-nowrap',
              activeView === 'valuation'
                ? 'bg-card text-primary shadow-2xs cursor-default'
                : 'text-muted-foreground hover:text-foreground cursor-pointer'
            )}
          >
            <Calculator className="h-3.5 w-3.5 shrink-0" />
            <span>Định giá</span>
          </button>
          <button
            type="button"
            onClick={() => activeView !== 'charts' && onOpenCharts(cleanSym)}
            className={cn(
              'inline-flex h-full items-center gap-1 rounded-md px-2.5 transition-all whitespace-nowrap',
              activeView === 'charts'
                ? 'bg-card text-primary shadow-2xs cursor-default'
                : 'text-muted-foreground hover:text-foreground cursor-pointer'
            )}
          >
            <LineChart className="h-3.5 w-3.5 shrink-0" />
            <span>Biểu đồ &amp; Backtest</span>
          </button>
        </div>
      </div>

      {/* Queue Stepper when coming from Screener / Scanner */}
      {queue && idxInQueue >= 0 && (
        <div className="flex items-center gap-1.5 text-xs">
          <span className="hidden md:inline text-[11px] text-muted-foreground truncate max-w-[190px]">
            {queue.sourceLabel}:{' '}
            <strong className="text-foreground tabular-nums">
              {idxInQueue + 1}/{queue.tickers.length}
            </strong>
          </span>
          <div className="inline-flex items-center gap-1">
            <button
              type="button"
              disabled={!prevSym}
              onClick={() => prevSym && jumpSibling(prevSym)}
              className="inline-flex h-7 items-center gap-0.5 rounded-md border bg-background px-2 text-[11px] font-semibold hover:border-primary/45 hover:text-primary disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              title={prevSym ? `Chuyển sang ${prevSym}` : 'Đang ở mã đầu tiên'}
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              <span>{prevSym || 'Trước'}</span>
            </button>
            <button
              type="button"
              disabled={!nextSym}
              onClick={() => nextSym && jumpSibling(nextSym)}
              className="inline-flex h-7 items-center gap-0.5 rounded-md border bg-background px-2 text-[11px] font-semibold hover:border-primary/45 hover:text-primary disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              title={nextSym ? `Chuyển sang ${nextSym}` : 'Đang ở mã cuối cùng'}
            >
              <span>{nextSym || 'Tiếp'}</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

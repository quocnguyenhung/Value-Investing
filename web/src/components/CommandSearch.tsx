import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Search, X } from 'lucide-react';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { COMPANY_TYPE_META, EXCHANGE_BADGE_CLASS, stripAccents } from '@/lib/utils';
import type { CompanyItem } from '@/types/bctc';

interface CommandSearchProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  companies: CompanyItem[];
  recentTickers: string[];
  onSelect: (ticker: string) => void;
}

const DEFAULT_FEATURED = ['HPG', 'VCB', 'SSI', 'BVH', 'FPT', 'VNM', 'MWG', 'TCB'];

export function CommandSearch({
  open,
  onOpenChange,
  companies,
  recentTickers,
  onSelect,
}: CommandSearchProps) {
  const [query, setQuery] = useState('');
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        onOpenChange(!open);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onOpenChange]);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIdx(0);
      setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [open]);

  const indexed = useMemo(
    () =>
      companies.map((c) => ({
        item: c,
        tickerLower: c.ticker.toLowerCase(),
        searchText: stripAccents(`${c.ticker} ${c.name} ${c.short_name || ''} ${c.industry}`),
      })),
    [companies]
  );

  const results = useMemo(() => {
    const q = stripAccents(query);
    if (!q) {
      const byTicker = new Map(companies.map((c) => [c.ticker, c]));
      const pinned = [...recentTickers, ...DEFAULT_FEATURED]
        .filter((v, i, a) => a.indexOf(v) === i)
        .map((t) => byTicker.get(t))
        .filter((x): x is CompanyItem => Boolean(x));
      return pinned.slice(0, 10);
    }

    const exact: CompanyItem[] = [];
    const prefix: CompanyItem[] = [];
    const other: CompanyItem[] = [];

    for (const entry of indexed) {
      if (entry.tickerLower === q) exact.push(entry.item);
      else if (entry.tickerLower.startsWith(q)) prefix.push(entry.item);
      else if (entry.searchText.includes(q)) other.push(entry.item);
    }
    return [...exact, ...prefix, ...other].slice(0, 16);
  }, [query, indexed, companies, recentTickers]);

  useEffect(() => {
    setActiveIdx(0);
  }, [query]);

  const pick = (ticker: string) => {
    onOpenChange(false);
    onSelect(ticker);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent aria-describedby={undefined} className="p-0">
        <DialogTitle className="sr-only">Tìm kiếm nhanh cổ phiếu</DialogTitle>
        <div className="flex items-center gap-2 border-b px-3.5 py-3">
          <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                setActiveIdx((i) => Math.min(results.length - 1, i + 1));
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setActiveIdx((i) => Math.max(0, i - 1));
              } else if (e.key === 'Enter' && results[activeIdx]) {
                e.preventDefault();
                pick(results[activeIdx].ticker);
              }
            }}
            placeholder="Nhập mã (HPG) hoặc tên không dấu (hoa phat)..."
            className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
            autoComplete="off"
            autoCapitalize="characters"
            enterKeyHint="search"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="rounded p-1 text-muted-foreground hover:bg-accent"
              aria-label="Xóa từ khóa"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-1.5 bctc-scroll">
          {!query && (
            <p className="px-2.5 py-1.5 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
              Gần đây &amp; Nổi bật
            </p>
          )}
          {results.length === 0 ? (
            <div className="py-10 text-center text-sm text-muted-foreground">
              Không tìm thấy mã phù hợp với &ldquo;{query}&rdquo;
            </div>
          ) : (
            results.map((item, idx) => {
              const typeMeta = COMPANY_TYPE_META[item.company_type] || COMPANY_TYPE_META.corp;
              const isSelected = idx === activeIdx;
              return (
                <button
                  key={item.ticker}
                  type="button"
                  onMouseEnter={() => setActiveIdx(idx)}
                  onClick={() => pick(item.ticker)}
                  className={`flex w-full items-center justify-between gap-3 rounded-xl px-2.5 py-2.5 text-left transition-colors cursor-pointer ${
                    isSelected ? 'bg-accent text-accent-foreground' : 'hover:bg-accent/60'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold tracking-tight text-sm">{item.ticker}</span>
                      <span
                        className={`rounded border px-1.5 py-0 text-[10px] font-semibold ${
                          EXCHANGE_BADGE_CLASS[item.exchange] || EXCHANGE_BADGE_CLASS.UPCOM
                        }`}
                      >
                        {item.exchange}
                      </span>
                      <span className={`hidden sm:inline-flex rounded border px-1.5 py-0 text-[10px] font-medium ${typeMeta.badgeClass}`}>
                        {typeMeta.label}
                      </span>
                    </div>
                    <p className="truncate text-xs text-muted-foreground mt-0.5">{item.name}</p>
                  </div>
                  <ArrowRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                </button>
              );
            })
          )}
        </div>
        <div className="hidden sm:flex items-center justify-between border-t bg-muted/40 px-3.5 py-2 text-[11px] text-muted-foreground">
          <span>↑↓ di chuyển • Enter mở báo cáo</span>
          <span>ESC đóng</span>
        </div>
      </DialogContent>
    </Dialog>
  );
}

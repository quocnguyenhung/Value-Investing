import { useCallback, useEffect, useState } from 'react';
import { CommandSearch } from '@/components/CommandSearch';
import { HomePage } from '@/pages/HomePage';
import { TickerDetailPage } from '@/pages/TickerDetailPage';
import {
  fetchCompanies,
  fetchRepoMeta,
  getRecentTickers,
  pushRecentTicker,
} from '@/lib/dataClient';
import type { CompanyItem, RepoMeta } from '@/types/bctc';

function parseTickerFromPath(pathname: string): string | null {
  const m = pathname.match(/^\/ticker\/([A-Za-z0-9]+)\/?$/i);
  return m ? m[1].toUpperCase() : null;
}

export default function App() {
  const [ticker, setTicker] = useState<string | null>(() => {
    // Khôi phục deep link từ 404.html (GitHub Pages)
    try {
      const saved = sessionStorage.getItem('vn-bctc-redirect');
      if (saved) {
        sessionStorage.removeItem('vn-bctc-redirect');
        window.history.replaceState({}, '', saved);
      }
    } catch {
      // ignore
    }
    return parseTickerFromPath(window.location.pathname);
  });

  const [companies, setCompanies] = useState<CompanyItem[]>([]);
  const [meta, setMeta] = useState<RepoMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [recentTickers, setRecentTickers] = useState<string[]>(() => getRecentTickers());
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([fetchCompanies(), fetchRepoMeta()])
      .then(([list, m]) => {
        if (!active) return;
        setCompanies(list);
        setMeta(m);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Lỗi tải danh sách doanh nghiệp.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const onPop = () => setTicker(parseTickerFromPath(window.location.pathname));
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  useEffect(() => {
    document.title = ticker
      ? `${ticker} — Báo cáo Tài chính | VN BCTC`
      : 'VN BCTC — Tra cứu Báo cáo Tài chính';
  }, [ticker]);

  const navigateTicker = useCallback((symbol: string) => {
    const clean = symbol.toUpperCase().trim();
    if (!clean) return;
    window.history.pushState({}, '', `/ticker/${clean}`);
    setTicker(clean);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  const navigateHome = useCallback(() => {
    window.history.pushState({}, '', '/');
    setTicker(null);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  const handleLoadedTicker = useCallback((symbol: string) => {
    setRecentTickers(pushRecentTicker(symbol));
  }, []);

  return (
    <>
      {ticker ? (
        <TickerDetailPage
          symbol={ticker}
          onBack={navigateHome}
          onOpenCommandSearch={() => setSearchOpen(true)}
          onLoadedTicker={handleLoadedTicker}
        />
      ) : (
        <HomePage
          companies={companies}
          meta={meta}
          loading={loading}
          error={error}
          recentTickers={recentTickers}
          onSelectTicker={navigateTicker}
          onOpenCommandSearch={() => setSearchOpen(true)}
        />
      )}

      <CommandSearch
        open={searchOpen}
        onOpenChange={setSearchOpen}
        companies={companies}
        recentTickers={recentTickers}
        onSelect={navigateTicker}
      />
    </>
  );
}

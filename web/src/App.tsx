import { useCallback, useEffect, useState } from 'react';
import { CommandSearch } from '@/components/CommandSearch';
import { HomePage } from '@/pages/HomePage';
import { TickerDetailPage } from '@/pages/TickerDetailPage';
import { ValueScreenerPage } from '@/pages/ValueScreenerPage';
import {
  fetchCompanies,
  fetchRepoMeta,
  getRecentTickers,
  pushRecentTicker,
} from '@/lib/dataClient';
import type { CompanyItem, RepoMeta } from '@/types/bctc';

type RouteState =
  | { page: 'home' }
  | { page: 'screener' }
  | { page: 'ticker'; symbol: string };

function parseRouteFromPath(pathname: string): RouteState {
  if (/^\/(screener|loc-gia-tri|value)\/?$/i.test(pathname)) {
    return { page: 'screener' };
  }
  const m = pathname.match(/^\/ticker\/([A-Za-z0-9]+)\/?$/i);
  if (m) return { page: 'ticker', symbol: m[1].toUpperCase() };
  return { page: 'home' };
}

export default function App() {
  const [route, setRoute] = useState<RouteState>(() => {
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
    return parseRouteFromPath(window.location.pathname);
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
    const onPop = () => setRoute(parseRouteFromPath(window.location.pathname));
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  useEffect(() => {
    if (route.page === 'ticker') {
      document.title = `${route.symbol} — Báo cáo Tài chính | VN BCTC`;
    } else if (route.page === 'screener') {
      document.title = 'Lọc Đầu Tư Giá Trị (13 Tiêu Chí TT200) | VN BCTC';
    } else {
      document.title = 'VN BCTC — Tra cứu Báo cáo Tài chính & Lọc Đầu Tư Giá Trị';
    }
  }, [route]);

  const navigateTicker = useCallback((symbol: string) => {
    const clean = symbol.toUpperCase().trim();
    if (!clean) return;
    window.history.pushState({}, '', `/ticker/${clean}`);
    setRoute({ page: 'ticker', symbol: clean });
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  const navigateHome = useCallback(() => {
    window.history.pushState({}, '', '/');
    setRoute({ page: 'home' });
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  const navigateScreener = useCallback(() => {
    window.history.pushState({}, '', '/screener');
    setRoute({ page: 'screener' });
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  const handleLoadedTicker = useCallback((symbol: string) => {
    setRecentTickers(pushRecentTicker(symbol));
  }, []);

  return (
    <>
      {route.page === 'ticker' ? (
        <TickerDetailPage
          symbol={route.symbol}
          onBack={navigateHome}
          onNavigateScreener={navigateScreener}
          onOpenCommandSearch={() => setSearchOpen(true)}
          onLoadedTicker={handleLoadedTicker}
        />
      ) : route.page === 'screener' ? (
        <ValueScreenerPage
          onNavigateHome={navigateHome}
          onSelectTicker={navigateTicker}
          onOpenCommandSearch={() => setSearchOpen(true)}
        />
      ) : (
        <HomePage
          companies={companies}
          meta={meta}
          loading={loading}
          error={error}
          recentTickers={recentTickers}
          onSelectTicker={navigateTicker}
          onNavigateScreener={navigateScreener}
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

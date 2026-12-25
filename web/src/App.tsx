import { useCallback, useEffect, useState } from 'react';
import { CommandSearch } from '@/components/CommandSearch';
import { HomePage } from '@/pages/HomePage';
import { LearnPage } from '@/pages/LearnPage';
import { TickerDetailPage } from '@/pages/TickerDetailPage';
import { ValuationPage } from '@/pages/ValuationPage';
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
  | { page: 'valuation'; symbol?: string | null }
  | { page: 'learn' }
  | { page: 'ticker'; symbol: string };

function parseRouteFromPath(pathname: string): RouteState {
  if (/^\/(screener|loc-gia-tri|value)\/?$/i.test(pathname)) {
    return { page: 'screener' };
  }
  if (/^\/(learn|hoc-vien|khoa-hoc|academy)\/?$/i.test(pathname)) {
    return { page: 'learn' };
  }
  const vMatch = pathname.match(/^\/(valuation|dinh-gia)(?:\/([A-Za-z0-9]+))?\/?$/i);
  if (vMatch) {
    return { page: 'valuation', symbol: vMatch[2] ? vMatch[2].toUpperCase() : null };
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
      document.title = 'Lọc Đầu Tư Giá Trị (13 Tiêu Chí TT99/TT200) | VN BCTC';
    } else if (route.page === 'valuation') {
      document.title = route.symbol
        ? `${route.symbol} — Định Giá Cổ Phiếu | VN BCTC`
        : 'Định Giá Cổ Phiếu (8 Công Cụ + Reverse DCF) | VN BCTC';
    } else if (route.page === 'learn') {
      document.title = 'Học Viện Đầu Tư Giá Trị & Tài Chính Cá Nhân | VN BCTC';
    } else {
      document.title = 'VN BCTC — Tra cứu BCTC, Lọc & Định Giá Cổ Phiếu';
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

  const navigateValuation = useCallback((symbol?: string) => {
    const clean = symbol ? symbol.toUpperCase().trim() : '';
    const path = clean ? `/valuation/${clean}` : '/valuation';
    window.history.pushState({}, '', path);
    setRoute({ page: 'valuation', symbol: clean || null });
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  const navigateLearn = useCallback(() => {
    window.history.pushState({}, '', '/learn');
    setRoute({ page: 'learn' });
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  const replaceValuationUrl = useCallback((symbol: string) => {
    const clean = symbol.toUpperCase().trim();
    if (!clean) return;
    window.history.replaceState({}, '', `/valuation/${clean}`);
    setRoute((prev) =>
      prev.page === 'valuation' ? { page: 'valuation', symbol: clean } : prev
    );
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
          onNavigateValuation={() => navigateValuation(route.symbol)}
          onNavigateLearn={navigateLearn}
          onOpenCommandSearch={() => setSearchOpen(true)}
          onLoadedTicker={handleLoadedTicker}
        />
      ) : route.page === 'screener' ? (
        <ValueScreenerPage
          onNavigateHome={navigateHome}
          onNavigateValuation={navigateValuation}
          onNavigateLearn={navigateLearn}
          onSelectTicker={navigateTicker}
          onOpenCommandSearch={() => setSearchOpen(true)}
        />
      ) : route.page === 'valuation' ? (
        <ValuationPage
          initialSymbol={route.symbol}
          onNavigateHome={navigateHome}
          onNavigateScreener={navigateScreener}
          onNavigateLearn={navigateLearn}
          onSelectTicker={navigateTicker}
          onChangeSymbolUrl={replaceValuationUrl}
          onOpenCommandSearch={() => setSearchOpen(true)}
        />
      ) : route.page === 'learn' ? (
        <LearnPage
          onNavigateHome={navigateHome}
          onNavigateScreener={navigateScreener}
          onNavigateValuation={navigateValuation}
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
          onNavigateValuation={() => navigateValuation()}
          onNavigateLearn={navigateLearn}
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

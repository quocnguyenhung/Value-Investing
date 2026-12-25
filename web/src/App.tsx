import { useCallback, useEffect, useState } from 'react';
import { CommandSearch } from '@/components/CommandSearch';
import { HistoricalChartsPage } from '@/pages/HistoricalChartsPage';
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
import { loadLastActiveSymbol, saveLastActiveSymbol } from '@/lib/storage';
import type { CompanyItem, RepoMeta } from '@/types/bctc';

type RouteState =
  | { page: 'home' }
  | { page: 'screener' }
  | { page: 'valuation'; symbol?: string | null }
  | { page: 'charts'; symbol?: string | null }
  | { page: 'learn' }
  | { page: 'ticker'; symbol: string };

function parseRouteFromPath(pathname: string): RouteState {
  if (/^\/(screener|loc-gia-tri|value)\/?$/i.test(pathname)) {
    return { page: 'screener' };
  }
  if (/^\/(learn|hoc-vien|khoa-hoc|academy)\/?$/i.test(pathname)) {
    return { page: 'learn' };
  }
  const cMatch = pathname.match(/^\/(charts|bieu-do|backtest)(?:\/([A-Za-z0-9]+))?\/?$/i);
  if (cMatch) {
    return { page: 'charts', symbol: cMatch[2] ? cMatch[2].toUpperCase() : null };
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
      document.title = `${route.symbol} - Báo cáo Tài chính | VN BCTC`;
    } else if (route.page === 'screener') {
      document.title = 'Lọc Đầu Tư Giá Trị (13 Tiêu Chí TT99/TT200) | VN BCTC';
    } else if (route.page === 'valuation') {
      document.title = route.symbol
        ? `${route.symbol} - Định Giá Cổ Phiếu | VN BCTC`
        : 'Định Giá Cổ Phiếu (8 Công Cụ + Reverse DCF) | VN BCTC';
    } else if (route.page === 'charts') {
      document.title = route.symbol
        ? `${route.symbol} - Biểu Đồ 13 Tiêu Chí & Backtest | VN BCTC`
        : 'Biểu Đồ 13 Tiêu Chí & Định Giá Lịch Sử | VN BCTC';
    } else if (route.page === 'learn') {
      document.title = 'Học Viện Đầu Tư Giá Trị & Tài Chính Cá Nhân | VN BCTC';
    } else {
      document.title = 'VN BCTC - Tra cứu BCTC, Lọc & Định Giá Cổ Phiếu';
    }
  }, [route]);

  const navigateTicker = useCallback((symbol: string) => {
    const clean = symbol.toUpperCase().trim();
    if (!clean) return;
    saveLastActiveSymbol(clean);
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
    const clean = (symbol || loadLastActiveSymbol('')).toUpperCase().trim();
    if (clean) saveLastActiveSymbol(clean);
    const path = clean ? `/valuation/${clean}` : '/valuation';
    window.history.pushState({}, '', path);
    setRoute({ page: 'valuation', symbol: clean || null });
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  const navigateCharts = useCallback((symbol?: string) => {
    const clean = (symbol || loadLastActiveSymbol('')).toUpperCase().trim();
    if (clean) saveLastActiveSymbol(clean);
    const path = clean ? `/charts/${clean}` : '/charts';
    window.history.pushState({}, '', path);
    setRoute({ page: 'charts', symbol: clean || null });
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
    saveLastActiveSymbol(clean);
    window.history.replaceState({}, '', `/valuation/${clean}`);
    setRoute((prev) =>
      prev.page === 'valuation' ? { page: 'valuation', symbol: clean } : prev
    );
  }, []);

  const replaceChartsUrl = useCallback((symbol: string) => {
    const clean = symbol.toUpperCase().trim();
    if (!clean) return;
    saveLastActiveSymbol(clean);
    window.history.replaceState({}, '', `/charts/${clean}`);
    setRoute((prev) =>
      prev.page === 'charts' ? { page: 'charts', symbol: clean } : prev
    );
  }, []);

  const handleLoadedTicker = useCallback((symbol: string) => {
    saveLastActiveSymbol(symbol);
    setRecentTickers(pushRecentTicker(symbol));
  }, []);

  return (
    <>
      {route.page === 'ticker' ? (
        <TickerDetailPage
          symbol={route.symbol}
          onBack={navigateHome}
          onSelectTicker={navigateTicker}
          onNavigateScreener={navigateScreener}
          onNavigateValuation={navigateValuation}
          onNavigateCharts={navigateCharts}
          onNavigateLearn={navigateLearn}
          onOpenCommandSearch={() => setSearchOpen(true)}
          onLoadedTicker={handleLoadedTicker}
        />
      ) : route.page === 'screener' ? (
        <ValueScreenerPage
          onNavigateHome={navigateHome}
          onNavigateValuation={navigateValuation}
          onNavigateCharts={navigateCharts}
          onNavigateLearn={navigateLearn}
          onSelectTicker={navigateTicker}
          onOpenCommandSearch={() => setSearchOpen(true)}
        />
      ) : route.page === 'valuation' ? (
        <ValuationPage
          initialSymbol={route.symbol}
          onNavigateHome={navigateHome}
          onNavigateScreener={navigateScreener}
          onNavigateCharts={navigateCharts}
          onNavigateLearn={navigateLearn}
          onSelectTicker={navigateTicker}
          onChangeSymbolUrl={replaceValuationUrl}
          onOpenCommandSearch={() => setSearchOpen(true)}
        />
      ) : route.page === 'charts' ? (
        <HistoricalChartsPage
          initialSymbol={route.symbol}
          onNavigateHome={navigateHome}
          onNavigateScreener={navigateScreener}
          onNavigateValuation={navigateValuation}
          onNavigateLearn={navigateLearn}
          onSelectTicker={navigateTicker}
          onChangeSymbolUrl={replaceChartsUrl}
          onOpenCommandSearch={() => setSearchOpen(true)}
        />
      ) : route.page === 'learn' ? (
        <LearnPage
          onNavigateHome={navigateHome}
          onNavigateScreener={navigateScreener}
          onNavigateValuation={navigateValuation}
          onNavigateCharts={navigateCharts}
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
          onNavigateCharts={() => navigateCharts()}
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

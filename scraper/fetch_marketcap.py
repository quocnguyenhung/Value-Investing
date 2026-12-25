"""
Thu thập dữ liệu thị trường từ VNDirect FINFO v4 (0đ, không cần API key):
- Vốn hóa thị trường (Market Cap) cuối mỗi năm (2015..hiện tại) & mới nhất (phục vụ Quy tắc 1$)
- Thị giá đóng cửa mới nhất (VNĐ/cp) & Số lượng cổ phiếu đang lưu hành (N, đã trừ CP quỹ)
- Thanh khoản khớp lệnh TB 20 phiên (ADTV20), Beta (cho WACC Builder)
- Bộ chỉ số Ngân hàng chuyên sâu (NIM, NPL, LLR, Nợ quá hạn, LDR, VCSH/TTS)
"""

from __future__ import annotations

import argparse
import json
import math
import time
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any

import requests
from tenacity import retry, retry_if_exception_type, stop_after_attempt, wait_exponential

from config import (
    DEFAULT_HEADERS,
    DEFAULT_MARKET_CAPS_PATH,
    REQUEST_TIMEOUT_SEC,
    RETRY_BACKOFF_MAX,
    RETRY_BACKOFF_MIN,
    RETRY_MAX_ATTEMPTS,
    VNDIRECT_RATIOS_URL,
    VNDIRECT_STOCK_PRICES_URL,
)


def _make_session() -> requests.Session:
    session = requests.Session()
    session.headers.update(DEFAULT_HEADERS)
    return session


@retry(
    reraise=True,
    stop=stop_after_attempt(RETRY_MAX_ATTEMPTS),
    wait=wait_exponential(multiplier=1, min=RETRY_BACKOFF_MIN, max=RETRY_BACKOFF_MAX),
    retry=retry_if_exception_type((requests.RequestException, ValueError)),
)
def _get_json(session: requests.Session, url: str, params: dict[str, Any]) -> dict[str, Any]:
    resp = session.get(url, params=params, timeout=REQUEST_TIMEOUT_SEC)
    if resp.status_code == 429:
        raise requests.RequestException("HTTP 429 Too Many Requests")
    resp.raise_for_status()
    return resp.json()


def _fetch_marketcap_single_day(
    session: requests.Session,
    report_date: str,
    valid_tickers: set[str] | None = None,
) -> dict[str, float]:
    """
    Tải vốn hóa của toàn bộ mã trong ĐÚNG 1 ngày giao dịch (~1.500-1.700 bản ghi).
    Vì chỉ 1 ngày nên toàn bộ nằm gọn trong 1 trang (size=2500), không bao giờ bị giới hạn 10.000 dòng ES.
    """
    result: dict[str, float] = {}
    page = 1
    while True:
        payload = _get_json(
            session,
            VNDIRECT_RATIOS_URL,
            params={
                "q": f"ratioCode:MARKETCAP~reportDate:{report_date}",
                "size": 2500,
                "page": page,
                "sort": "code:asc",
            },
        )
        rows = payload.get("data", [])
        for row in rows:
            sym = str(row.get("code") or "").strip().upper()
            if not sym or len(sym) > 5 or not sym.isalnum():
                continue
            grp = str(row.get("group") or "").upper()
            if grp and grp != "STOCK":
                continue
            if valid_tickers is not None and sym not in valid_tickers:
                continue
            raw_val = row.get("value")
            if raw_val is None:
                continue
            try:
                val = float(raw_val)
            except (TypeError, ValueError):
                continue
            if math.isfinite(val) and val > 0:
                result[sym] = val

        total_pages = int(payload.get("totalPages") or 1)
        if page >= total_pages or not rows:
            break
        page += 1
        time.sleep(0.1)
    return result


def _fetch_marketcap_latest_in_range(
    session: requests.Session,
    end_date: datetime,
    lookback_days: int = 12,
    valid_tickers: set[str] | None = None,
) -> tuple[dict[str, float], str | None]:
    """Quét ngược từng ngày từ end_date về quá khứ để lấy vốn hóa gần nhất cho toàn bộ mã."""
    result: dict[str, float] = {}
    latest_date: str | None = None
    trading_days_found = 0

    for offset in range(lookback_days):
        d = (end_date - timedelta(days=offset)).strftime("%Y-%m-%d")
        day_caps = _fetch_marketcap_single_day(session, d, valid_tickers=valid_tickers)
        if day_caps:
            trading_days_found += 1
            if latest_date is None:
                latest_date = d
            for sym, val in day_caps.items():
                if sym not in result:
                    result[sym] = val
            if trading_days_found >= 2 and len(result) >= 1200:
                break
        time.sleep(0.1)

    return result, latest_date


def _fetch_latest_prices(
    session: requests.Session,
    end_date: datetime,
    lookback_days: int = 10,
    valid_tickers: set[str] | None = None,
) -> tuple[dict[str, int], str | None]:
    """
    Lấy giá đóng cửa gần nhất (đơn vị: VNĐ) của toàn bộ cổ phiếu từ stock_prices.
    Lưu ý: trường close/basicPrice của VNDirect tính theo nghìn VNĐ (VD: 18.3 -> 18.300 VNĐ).
    """
    prices: dict[str, int] = {}
    latest_date: str | None = None
    trading_days = 0

    for offset in range(lookback_days):
        d = (end_date - timedelta(days=offset)).strftime("%Y-%m-%d")
        page = 1
        day_found = 0
        while True:
            payload = _get_json(
                session,
                VNDIRECT_STOCK_PRICES_URL,
                params={
                    "q": f"date:{d}~type:STOCK",
                    "size": 2500,
                    "page": page,
                    "sort": "code:asc",
                },
            )
            rows = payload.get("data", [])
            for row in rows:
                sym = str(row.get("code") or "").strip().upper()
                if not sym or len(sym) > 5 or not sym.isalnum():
                    continue
                if valid_tickers is not None and sym not in valid_tickers:
                    continue
                raw_p = row.get("close")
                if raw_p is None or float(raw_p) <= 0:
                    raw_p = row.get("basicPrice")
                if raw_p is None:
                    continue
                try:
                    p_k = float(raw_p)
                except (TypeError, ValueError):
                    continue
                if math.isfinite(p_k) and p_k > 0:
                    day_found += 1
                    if sym not in prices:
                        prices[sym] = int(round(p_k * 1000))
            total_pages = int(payload.get("totalPages") or 1)
            if page >= total_pages or not rows:
                break
            page += 1
            time.sleep(0.1)

        if day_found > 0:
            trading_days += 1
            if latest_date is None:
                latest_date = d
            if trading_days >= 2 and len(prices) >= 1400:
                break
        time.sleep(0.1)

    return prices, latest_date


def _fetch_latest_outstanding_shares(
    session: requests.Session,
    end_date: datetime,
    valid_tickers: set[str] | None = None,
) -> dict[str, int]:
    """Lấy số lượng cổ phiếu đang lưu hành (đã trừ cổ phiếu quỹ) mới nhất cho toàn thị trường."""
    since_str = (end_date - timedelta(days=200)).strftime("%Y-%m-%d")
    shares: dict[str, int] = {}
    seen_dates: dict[str, str] = {}
    page = 1

    while True:
        payload = _get_json(
            session,
            VNDIRECT_RATIOS_URL,
            params={
                "q": f"ratioCode:OUTSTANDING_SHARES~reportDate:gte:{since_str}",
                "size": 2500,
                "page": page,
                "sort": "reportDate:desc,code:asc",
            },
        )
        rows = payload.get("data", [])
        for row in rows:
            sym = str(row.get("code") or "").strip().upper()
            if not sym or len(sym) > 5 or not sym.isalnum():
                continue
            grp = str(row.get("group") or "").upper()
            if grp and grp != "STOCK":
                continue
            if valid_tickers is not None and sym not in valid_tickers:
                continue
            rdate = str(row.get("reportDate") or "").strip()
            raw_v = row.get("value")
            if raw_v is None:
                continue
            try:
                val = float(raw_v)
            except (TypeError, ValueError):
                continue
            if not math.isfinite(val) or val <= 0:
                continue
            prev_d = seen_dates.get(sym)
            if prev_d is None or rdate > prev_d:
                seen_dates[sym] = rdate
                shares[sym] = int(round(val))

        total_pages = int(payload.get("totalPages") or 1)
        if page >= total_pages or not rows:
            break
        page += 1
        time.sleep(0.15)

    return shares


def _fetch_latest_ratio_map(
    session: requests.Session,
    ratio_code: str,
    end_date: datetime,
    lookback_days: int = 180,
    valid_tickers: set[str] | None = None,
    allow_zero: bool = True,
) -> dict[str, float]:
    """Lấy giá trị mới nhất của 1 ratioCode trên toàn thị trường (VD: NMVALUE_AVG_CR_20D, BETA, BAD_LOANS_RATIO_AQ)."""
    since_str = (end_date - timedelta(days=lookback_days)).strftime("%Y-%m-%d")
    out: dict[str, float] = {}
    seen_dates: dict[str, str] = {}
    page = 1

    while True:
        payload = _get_json(
            session,
            VNDIRECT_RATIOS_URL,
            params={
                "q": f"ratioCode:{ratio_code}~reportDate:gte:{since_str}",
                "size": 2500,
                "page": page,
                "sort": "reportDate:desc,code:asc",
            },
        )
        rows = payload.get("data", [])
        for row in rows:
            sym = str(row.get("code") or "").strip().upper()
            if not sym or len(sym) > 5 or not sym.isalnum():
                continue
            grp = str(row.get("group") or "").upper()
            if grp and grp != "STOCK":
                continue
            if valid_tickers is not None and sym not in valid_tickers:
                continue
            rdate = str(row.get("reportDate") or "").strip()
            raw_v = row.get("value")
            if raw_v is None:
                continue
            try:
                val = float(raw_v)
            except (TypeError, ValueError):
                continue
            if not math.isfinite(val):
                continue
            if not allow_zero and val <= 0:
                continue
            prev_d = seen_dates.get(sym)
            if prev_d is None or rdate > prev_d:
                seen_dates[sym] = rdate
                out[sym] = val

        total_pages = int(payload.get("totalPages") or 1)
        if page >= total_pages or not rows:
            break
        page += 1
        time.sleep(0.12)

    return out


def _fetch_latest_daily_ratio(
    session: requests.Session,
    ratio_code: str,
    end_date: datetime,
    lookback_days: int = 12,
    valid_tickers: set[str] | None = None,
) -> dict[str, float]:
    """Quét ngược từng ngày giao dịch gần nhất (như MARKETCAP) cho các chỉ số daily (ADTV20, BETA) tránh vượt 10.000 dòng ES."""
    result: dict[str, float] = {}
    trading_days = 0
    for offset in range(lookback_days):
        d = (end_date - timedelta(days=offset)).strftime("%Y-%m-%d")
        page = 1
        day_found = 0
        while True:
            payload = _get_json(
                session,
                VNDIRECT_RATIOS_URL,
                params={
                    "q": f"ratioCode:{ratio_code}~reportDate:{d}",
                    "size": 2500,
                    "page": page,
                    "sort": "code:asc",
                },
            )
            rows = payload.get("data", [])
            for row in rows:
                sym = str(row.get("code") or "").strip().upper()
                if not sym or len(sym) > 5 or not sym.isalnum():
                    continue
                grp = str(row.get("group") or "").upper()
                if grp and grp != "STOCK":
                    continue
                if valid_tickers is not None and sym not in valid_tickers:
                    continue
                raw_v = row.get("value")
                if raw_v is None:
                    continue
                try:
                    val = float(raw_v)
                except (TypeError, ValueError):
                    continue
                if math.isfinite(val):
                    day_found += 1
                    if sym not in result:
                        result[sym] = val
            total_pages = int(payload.get("totalPages") or 1)
            if page >= total_pages or not rows:
                break
            page += 1
            time.sleep(0.08)
        if day_found > 0:
            trading_days += 1
            if trading_days >= 2 and len(result) >= 1100:
                break
        time.sleep(0.08)
    return result


def _fetch_bank_ratios(
    session: requests.Session,
    end_date: datetime,
    valid_tickers: set[str] | None = None,
) -> dict[str, dict[str, float]]:
    """Tải bộ chỉ số ngân hàng (NIM, NPL, LLR, Nợ quá hạn, LDR, VCSH/TTS) từ VNDirect ratios."""
    mapping = [
        ("nim", "NET_INTEREST_MARGIN_TR_AVG5Q", 100.0),
        ("npl", "BAD_LOANS_RATIO_AQ", 100.0),
        ("llr", "PROVISION_BAD_LOANS_AQ", 100.0),
        ("overdue", "OVERDUE_LOANS_RATIO_AQ", 100.0),
        ("ldr", "LOANS_TO_DEPOSIT_AQ", 100.0),
        ("eqToTa", "EQUITY_TO_ASSET_AQ", 100.0),
    ]
    out: dict[str, dict[str, float]] = {}
    for key, code, mult in mapping:
        try:
            vals = _fetch_latest_ratio_map(
                session,
                code,
                end_date,
                lookback_days=220,
                valid_tickers=valid_tickers,
                allow_zero=True,
            )
            for sym, v in vals.items():
                out.setdefault(sym, {})[key] = round(v * mult, 2)
        except Exception as exc:
            print(f"[fetch_marketcap] Cảnh báo lỗi tải {code}: {exc}")
    return dict(sorted(out.items()))


def fetch_historical_market_caps(
    start_year: int = 2015,
    end_year: int | None = None,
    valid_tickers: set[str] | None = None,
) -> dict[str, Any]:
    """Tải vốn hóa cuối mỗi năm (start_year..end_year), vốn hóa mới nhất, giá đóng cửa & số CP lưu hành."""
    now = datetime.now(timezone.utc)
    if end_year is None:
        end_year = now.year - 1

    session = _make_session()
    by_ticker: dict[str, dict[str, int]] = {}
    year_coverage: dict[str, int] = {}

    # 1. Vốn hóa cuối từng năm tài chính
    for year in range(start_year, end_year + 1):
        caps, picked_date = _fetch_marketcap_latest_in_range(
            session,
            datetime(year, 12, 31, tzinfo=timezone.utc),
            lookback_days=10,
            valid_tickers=valid_tickers,
        )
        year_coverage[str(year)] = len(caps)
        for sym, val in caps.items():
            by_ticker.setdefault(sym, {})[str(year)] = int(round(val / 1e6))
        print(f"[fetch_marketcap] Cuối năm {year} ({picked_date or '-'}): {len(caps)} mã")

    # 2. Vốn hóa mới nhất
    latest_caps, latest_date = _fetch_marketcap_latest_in_range(
        session, now, lookback_days=10, valid_tickers=valid_tickers
    )
    for sym, val in latest_caps.items():
        by_ticker.setdefault(sym, {})["latest"] = int(round(val / 1e6))
    print(f"[fetch_marketcap] Vốn hóa mới nhất ({latest_date or '-'}): {len(latest_caps)} mã")

    # 3. Thị giá đóng cửa mới nhất (VNĐ) & Số lượng cổ phiếu đang lưu hành (N)
    prices, price_date = _fetch_latest_prices(session, now, lookback_days=10, valid_tickers=valid_tickers)
    print(f"[fetch_marketcap] Giá đóng cửa ({price_date or '-'}): {len(prices)} mã")

    shares = _fetch_latest_outstanding_shares(session, now, valid_tickers=valid_tickers)
    print(f"[fetch_marketcap] Cổ phiếu đang lưu hành: {len(shares)} mã")

    # 4. Thanh khoản khớp lệnh TB 20 phiên (ADTV20, triệu VNĐ/phiên) & Beta (cho WACC)
    adtv_raw = _fetch_latest_daily_ratio(
        session, "NMVALUE_AVG_CR_20D", now, lookback_days=10, valid_tickers=valid_tickers
    )
    adtv20 = {sym: int(round(max(0.0, v) / 1e6)) for sym, v in adtv_raw.items()}
    print(f"[fetch_marketcap] Thanh khoản TB 20 phiên (ADTV20): {len(adtv20)} mã")

    beta_raw = _fetch_latest_daily_ratio(
        session, "BETA", now, lookback_days=10, valid_tickers=valid_tickers
    )
    betas = {sym: round(v, 2) for sym, v in beta_raw.items() if -2.0 <= v <= 4.0}
    print(f"[fetch_marketcap] Beta thị trường: {len(betas)} mã")

    # 5. Bộ chỉ số Ngân hàng chuyên sâu (NIM, NPL, LLR, Overdue, LDR, Eq/TA)
    bank_ratios = _fetch_bank_ratios(session, now, valid_tickers=valid_tickers)
    print(f"[fetch_marketcap] Chỉ số Ngân hàng chuyên sâu: {len(bank_ratios)} mã")

    # Bổ khuyết chéo nếu mã có MarketCap + Price nhưng thiếu Shares (hoặc ngược lại)
    all_syms = set(by_ticker) | set(prices) | set(shares)
    for sym in all_syms:
        mc_m = by_ticker.get(sym, {}).get("latest")
        p_vnd = prices.get(sym)
        sh = shares.get(sym)
        if mc_m and p_vnd and p_vnd > 0 and not sh:
            shares[sym] = int(round((mc_m * 1e6) / p_vnd))
        elif mc_m and sh and sh > 0 and not p_vnd:
            prices[sym] = int(round((mc_m * 1e6) / sh))
        elif p_vnd and sh and not mc_m:
            by_ticker.setdefault(sym, {})["latest"] = int(round((p_vnd * sh) / 1e6))

    return {
        "updated_at": now.replace(microsecond=0).isoformat().replace("+00:00", "Z"),
        "latest_date": latest_date or price_date or now.strftime("%Y-%m-%d"),
        "price_date": price_date or latest_date or now.strftime("%Y-%m-%d"),
        "unit": "million_vnd",
        "price_unit": "vnd",
        "year_coverage": year_coverage,
        "tickers": dict(sorted(by_ticker.items())),
        "prices": dict(sorted(prices.items())),
        "shares": dict(sorted(shares.items())),
        "adtv20": dict(sorted(adtv20.items())),
        "betas": dict(sorted(betas.items())),
        "bank_ratios": bank_ratios,
    }


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Tải vốn hóa lịch sử, giá đóng cửa & số CP lưu hành từ VNDirect."
    )
    parser.add_argument("--output", type=Path, default=DEFAULT_MARKET_CAPS_PATH)
    parser.add_argument("--companies", type=Path, default=None, help="Tùy chọn lọc theo file companies.json")
    parser.add_argument("--start-year", type=int, default=2015)
    parser.add_argument("--end-year", type=int, default=None)
    args = parser.parse_args()

    valid_tickers: set[str] | None = None
    if args.companies and args.companies.exists():
        try:
            comps = json.loads(args.companies.read_text(encoding="utf-8"))
            if len(comps) >= 1400:
                valid_tickers = {str(c["ticker"]).upper() for c in comps if c.get("ticker")}
        except Exception:
            valid_tickers = None

    payload = fetch_historical_market_caps(
        start_year=args.start_year,
        end_year=args.end_year,
        valid_tickers=valid_tickers,
    )
    args.output.parent.mkdir(parents=True, exist_ok=True)
    tmp_path = args.output.with_suffix(".json.tmp")
    tmp_path.write_text(json.dumps(payload, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    tmp_path.replace(args.output)
    print(
        f"[fetch_marketcap] Đã lưu {len(payload['tickers'])} mã vốn hóa, "
        f"{len(payload['prices'])} giá, {len(payload['shares'])} số CP -> {args.output} "
        f"({args.output.stat().st_size / 1024:.1f} KB)"
    )


if __name__ == "__main__":
    main()

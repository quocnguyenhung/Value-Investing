"""
Thu thập vốn hóa thị trường (Market Cap) cuối mỗi năm (từ 2015 đến hiện tại) và mới nhất
cho toàn bộ doanh nghiệp niêm yết từ VNDirect FINFO v4 (0đ, không cần API key).
Phục vụ tiêu chí #13: Quy tắc 1 đô la (The One-Dollar Premise).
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
    Tải vốn hóa của toàn bộ mã trong ĐÚNG 1 ngày giao dịch (~1.500–1.700 bản ghi).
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
    """
    Quét ngược từng ngày từ end_date về quá khứ tối đa lookback_days để lấy vốn hóa gần nhất
    cho toàn bộ mã (ưu tiên ngày mới nhất trước, điền nốt các mã ít thanh khoản từ ngày liền trước).
    """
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
            # Đã gom đủ 2 phiên giao dịch gần nhất với > 1.200 mã là bao phủ gần như trọn vẹn thị trường
            if trading_days_found >= 2 and len(result) >= 1200:
                break
        time.sleep(0.1)

    return result, latest_date


def fetch_historical_market_caps(
    start_year: int = 2015,
    end_year: int | None = None,
    valid_tickers: set[str] | None = None,
) -> dict[str, Any]:
    """Tải vốn hóa cuối mỗi năm (start_year..end_year) và vốn hóa mới nhất (gần đây nhất)."""
    now = datetime.now(timezone.utc)
    if end_year is None:
        end_year = now.year - 1

    session = _make_session()
    by_ticker: dict[str, dict[str, int]] = {}
    year_coverage: dict[str, int] = {}

    # 1. Vốn hóa cuối từng năm tài chính (quét ngược từ 31/12 để tránh lỗi ES > 10.000 dòng)
    for year in range(start_year, end_year + 1):
        caps, picked_date = _fetch_marketcap_latest_in_range(
            session,
            datetime(year, 12, 31, tzinfo=timezone.utc),
            lookback_days=10,
            valid_tickers=valid_tickers,
        )
        year_coverage[str(year)] = len(caps)
        for sym, val in caps.items():
            # Lưu theo đơn vị Triệu VNĐ (số nguyên) cho gọn nhẹ
            by_ticker.setdefault(sym, {})[str(year)] = int(round(val / 1e6))
        print(f"[fetch_marketcap] Cuối năm {year} ({picked_date or '—'}): {len(caps)} mã")

    # 2. Vốn hóa mới nhất
    latest_caps, latest_date = _fetch_marketcap_latest_in_range(
        session, now, lookback_days=10, valid_tickers=valid_tickers
    )
    for sym, val in latest_caps.items():
        by_ticker.setdefault(sym, {})["latest"] = int(round(val / 1e6))
    print(f"[fetch_marketcap] Mới nhất ({latest_date or '—'}): {len(latest_caps)} mã")

    return {
        "updated_at": now.replace(microsecond=0).isoformat().replace("+00:00", "Z"),
        "latest_date": latest_date or now.strftime("%Y-%m-%d"),
        "unit": "million_vnd",
        "year_coverage": year_coverage,
        "tickers": dict(sorted(by_ticker.items())),
    }


def main() -> None:
    parser = argparse.ArgumentParser(description="Tải vốn hóa lịch sử cuối năm & mới nhất từ VNDirect.")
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
        f"[fetch_marketcap] Đã lưu vốn hóa cho {len(payload['tickers'])} mã -> {args.output} "
        f"({args.output.stat().st_size / 1024:.1f} KB)"
    )


if __name__ == "__main__":
    main()

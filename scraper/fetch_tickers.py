"""Thu thập danh sách toàn bộ doanh nghiệp niêm yết trên HOSE, HNX, UPCoM -> companies.json."""

from __future__ import annotations

import argparse
import json
import os
import sys
from pathlib import Path
from typing import Any

import requests
from tenacity import retry, retry_if_exception_type, stop_after_attempt, wait_exponential

from config import (
    DEFAULT_COMPANIES_PATH,
    DEFAULT_HEADERS,
    KBS_SEARCH_URL,
    PAGE_SIZE_STOCKS,
    REQUEST_TIMEOUT_SEC,
    RETRY_BACKOFF_MAX,
    RETRY_BACKOFF_MIN,
    RETRY_MAX_ATTEMPTS,
    VALID_EXCHANGES,
    VNDIRECT_INDUSTRY_URL,
    VNDIRECT_STOCKS_URL,
)
from normalize import infer_company_type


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
def _get_json(session: requests.Session, url: str, params: dict[str, Any] | None = None) -> Any:
    resp = session.get(url, params=params, timeout=REQUEST_TIMEOUT_SEC)
    resp.raise_for_status()
    return resp.json()


def fetch_industry_map_vndirect(session: requests.Session) -> dict[str, dict[str, str]]:
    """
    Lấy cây phân ngành ICB từ VNDirect và ánh xạ ticker -> {industry, industry_detail, icb_code}.
    Dùng level 2 làm tên ngành ngắn gọn để dễ lọc trên mobile, level 4 làm chi tiết.
    """
    all_rows: list[dict[str, Any]] = []
    page = 1
    while True:
        payload = _get_json(session, VNDIRECT_INDUSTRY_URL, params={"size": 500, "page": page})
        data = payload.get("data", [])
        all_rows.extend(data)
        total_pages = int(payload.get("totalPages") or 1)
        if page >= total_pages or not data:
            break
        page += 1

    # Ưu tiên ghi đè theo level tăng dần để lưu được ngành cấp 2 & chi tiết cấp 4
    by_ticker: dict[str, dict[str, str]] = {}
    rows_sorted = sorted(all_rows, key=lambda r: int(r.get("industryLevel") or 0))
    for row in rows_sorted:
        level = int(row.get("industryLevel") or 0)
        name_vi = (row.get("vietnameseName") or "").strip()
        icb_code = str(row.get("industryCode") or "").strip()
        code_list = row.get("codeList") or ""
        if not name_vi or not code_list:
            continue
        for raw_sym in code_list.split(","):
            sym = raw_sym.strip().upper()
            if not sym:
                continue
            entry = by_ticker.setdefault(
                sym, {"industry": "", "industry_detail": "", "icb_code": ""}
            )
            if level == 2:
                entry["industry"] = name_vi
                if not entry["icb_code"]:
                    entry["icb_code"] = icb_code
            elif level == 1 and not entry["industry"]:
                entry["industry"] = name_vi
                entry["icb_code"] = icb_code
            elif level >= 3:
                entry["industry_detail"] = name_vi
                entry["icb_code"] = icb_code
                if not entry["industry"]:
                    entry["industry"] = name_vi
    return by_ticker


def fetch_companies_vndirect() -> list[dict[str, Any]]:
    """Lấy toàn bộ mã cổ phiếu đang niêm yết HOSE, HNX, UPCoM từ VNDirect FINFO v4."""
    session = _make_session()
    industry_map = {}
    try:
        industry_map = fetch_industry_map_vndirect(session)
    except Exception as exc:
        print(f"[fetch_tickers] Cảnh báo: không lấy được phân ngành ICB ({exc})", file=sys.stderr)

    companies_by_ticker: dict[str, dict[str, Any]] = {}
    # Tải riêng từng sàn kèm sort=code:asc để tránh lỗi lệch phân trang trên VNDirect ES
    for fl in sorted(VALID_EXCHANGES):
        page = 1
        while True:
            payload = _get_json(
                session,
                VNDIRECT_STOCKS_URL,
                params={
                    "q": f"type:stock~status:listed~floor:{fl}",
                    "size": 2000,
                    "page": page,
                    "sort": "code:asc",
                },
            )
            rows = payload.get("data", [])
            for row in rows:
                ticker = str(row.get("code") or "").strip().upper()
                exchange = str(row.get("floor") or fl).strip().upper()
                if not ticker or len(ticker) > 5 or exchange not in VALID_EXCHANGES:
                    continue
                # Loại bỏ mã không phải cổ phiếu phổ thông nếu lọt qua
                if str(row.get("type") or "").upper() not in {"STOCK", ""}:
                    continue

                name = (row.get("companyName") or row.get("shortName") or ticker).strip()
                short_name = (row.get("shortName") or name).strip()
                ind_info = industry_map.get(ticker, {})
                industry = ind_info.get("industry") or "Khác"
                industry_detail = ind_info.get("industry_detail") or industry
                icb_code = ind_info.get("icb_code") or ""

                companies_by_ticker[ticker] = {
                    "ticker": ticker,
                    "name": name,
                    "short_name": short_name,
                    "exchange": exchange,
                    "industry": industry,
                    "industry_detail": industry_detail,
                    "icb_code": icb_code,
                    "company_type": infer_company_type(
                        industry=f"{industry} {industry_detail}",
                        name=name,
                        icb_code=icb_code,
                    ),
                }

            total_pages = int(payload.get("totalPages") or 1)
            if page >= total_pages or not rows:
                break
            page += 1

    return sorted(companies_by_ticker.values(), key=lambda c: c["ticker"])


def fetch_companies_kbs_fallback() -> list[dict[str, Any]]:
    """Nguồn dự phòng: KB Securities public stock search."""
    session = _make_session()
    rows = _get_json(session, KBS_SEARCH_URL)
    companies: dict[str, dict[str, Any]] = {}
    for row in rows if isinstance(rows, list) else []:
        ticker = str(row.get("symbol") or "").strip().upper()
        exchange = str(row.get("exchange") or "").strip().upper()
        asset_type = str(row.get("type") or "").strip().lower()
        if not ticker or len(ticker) > 5 or exchange not in VALID_EXCHANGES:
            continue
        if asset_type and asset_type != "stock":
            continue
        name = (row.get("name") or row.get("nameEn") or ticker).strip()
        companies[ticker] = {
            "ticker": ticker,
            "name": name,
            "short_name": name,
            "exchange": exchange,
            "industry": "Khác",
            "industry_detail": "",
            "icb_code": "",
            "company_type": infer_company_type(name=name),
        }
    return sorted(companies.values(), key=lambda c: c["ticker"])


def fetch_companies_vnstock6() -> list[dict[str, Any]]:
    """
    Adapter tùy chọn dùng vnstock v6 (yêu cầu SSI_API_KEY/SSI_API_SECRET hoặc DNSE_API_KEY/DNSE_API_SECRET).
    """
    import vnstock  # type: ignore

    source = "ssi" if os.getenv("SSI_API_KEY") else "dnse"
    ref = vnstock.Reference()
    df = ref.equity.list_by_industry(source=source)
    companies: dict[str, dict[str, Any]] = {}
    for rec in df.to_dict(orient="records"):
        ticker = str(rec.get("symbol") or rec.get("ticker") or "").strip().upper()
        exchange = str(rec.get("exchange") or "").strip().upper()
        if exchange == "HSX":
            exchange = "HOSE"
        if not ticker or exchange not in VALID_EXCHANGES:
            continue
        name = str(rec.get("organ_name") or rec.get("name") or ticker).strip()
        industry = str(rec.get("icb_name2") or rec.get("industry") or "Khác").strip()
        industry_detail = str(rec.get("icb_name4") or industry).strip()
        icb_code = str(rec.get("icb_code") or "").strip()
        companies[ticker] = {
            "ticker": ticker,
            "name": name,
            "short_name": name,
            "exchange": exchange,
            "industry": industry,
            "industry_detail": industry_detail,
            "icb_code": icb_code,
            "company_type": infer_company_type(
                industry=f"{industry} {industry_detail}", name=name, icb_code=icb_code
            ),
        }
    return sorted(companies.values(), key=lambda c: c["ticker"])


def fetch_all_companies(source: str = "vndirect") -> list[dict[str, Any]]:
    """Lấy danh sách doanh nghiệp theo nguồn chỉ định kèm fallback tự động."""
    if source == "vnstock6":
        return fetch_companies_vnstock6()
    try:
        companies = fetch_companies_vndirect()
        if len(companies) < 100:
            raise RuntimeError(f"Số mã từ VNDirect quá ít ({len(companies)}), thử fallback KBS.")
        return companies
    except Exception as exc:
        print(f"[fetch_tickers] VNDirect lỗi ({exc}), chuyển sang fallback KBS...", file=sys.stderr)
        return fetch_companies_kbs_fallback()


def main() -> None:
    parser = argparse.ArgumentParser(description="Lấy danh sách cổ phiếu HOSE/HNX/UPCoM -> companies.json")
    parser.add_argument("--output", type=Path, default=DEFAULT_COMPANIES_PATH)
    parser.add_argument("--source", choices=["vndirect", "vnstock6"], default="vndirect")
    args = parser.parse_args()

    companies = fetch_all_companies(source=args.source)
    args.output.parent.mkdir(parents=True, exist_ok=True)
    tmp_path = args.output.with_suffix(".json.tmp")
    tmp_path.write_text(json.dumps(companies, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    tmp_path.replace(args.output)

    by_ex: dict[str, int] = {}
    by_type: dict[str, int] = {}
    for c in companies:
        by_ex[c["exchange"]] = by_ex.get(c["exchange"], 0) + 1
        by_type[c["company_type"]] = by_type.get(c["company_type"], 0) + 1
    print(f"[fetch_tickers] Đã lưu {len(companies)} mã -> {args.output}")
    print(f"  Theo sàn: {by_ex}")
    print(f"  Theo loại hình: {by_type}")


if __name__ == "__main__":
    main()

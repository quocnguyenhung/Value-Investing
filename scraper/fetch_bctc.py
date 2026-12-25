"""
Thu thập BCTC (CĐKT, KQKD, LCTT) theo quý & năm cho toàn thị trường VN.
- Nguồn mặc định 0đ (không cần API key): VNDirect FINFO v4.
- Adapter tùy chọn: vnstock v6 (cần FHSC_API_KEY cho nhóm Fundamental).
- Hỗ trợ --tickers, --shard-index/--total-shards, --resume, random delay, retry exponential backoff.
"""

from __future__ import annotations

import argparse
import json
import os
import random
import sys
import time
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any

import requests
from tenacity import retry, retry_if_exception_type, stop_after_attempt, wait_exponential

from config import (
    DEFAULT_ANNUAL_SINCE,
    DEFAULT_DATA_DIR,
    DEFAULT_DELAY_MAX,
    DEFAULT_DELAY_MIN,
    DEFAULT_HEADERS,
    DEFAULT_QUARTERLY_SINCE,
    EXTRA_LABEL_MODEL_TYPES,
    MODEL_CATALOG_CACHE_NAME,
    MODEL_TYPE_MAP,
    PAGE_SIZE_MODELS,
    PAGE_SIZE_STATEMENTS,
    REQUEST_TIMEOUT_SEC,
    RESUME_MAX_AGE_DAYS,
    RETRY_BACKOFF_MAX,
    RETRY_BACKOFF_MIN,
    RETRY_MAX_ATTEMPTS,
    VNDIRECT_MODELS_URL,
    VNDIRECT_STATEMENTS_URL,
)
from fetch_tickers import fetch_all_companies
from normalize import clean_number, infer_company_type, normalize_vndirect_ticker
from validate import validate_ticker_payload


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


def load_or_fetch_model_catalog(
    session: requests.Session, data_dir: Path, max_age_hours: int = 48
) -> dict[int, dict[str, dict[str, Any]]]:
    """Tải và cache từ điển chỉ tiêu BCTC chính thức cho từng modelType (tránh lỗi phân trang)."""
    cache_path = data_dir / MODEL_CATALOG_CACHE_NAME
    core_mts = sorted(
        {mt for cfg in MODEL_TYPE_MAP.values() for st_mts in cfg.values() for mt in st_mts}
        | set(EXTRA_LABEL_MODEL_TYPES)
    )
    if cache_path.exists():
        age_sec = time.time() - cache_path.stat().st_mtime
        if age_sec < max_age_hours * 3600:
            raw = json.loads(cache_path.read_text(encoding="utf-8"))
            cached = {int(k): v for k, v in raw.items()}
            # Chỉ dùng cache nếu có đủ các modelType cốt lõi + thuyết minh bổ sung
            required = (1, 2, 3, 89, 90, 91, 92, 101, 102, 103, 411, 412, 413)
            if all(mt in cached and len(cached[mt]) > 0 for mt in required):
                return cached

    catalog: dict[int, dict[str, dict[str, Any]]] = {}
    for mt in core_mts:
        page = 1
        while True:
            payload = _get_json(
                session,
                VNDIRECT_MODELS_URL,
                params={"q": f"modelType:{mt}", "size": PAGE_SIZE_MODELS, "page": page},
            )
            rows = payload.get("data", [])
            for row in rows:
                ic_raw = row.get("itemCode")
                if ic_raw is None:
                    continue
                ic = str(int(float(ic_raw)))
                catalog.setdefault(mt, {})[ic] = {
                    "label_vi": str(row.get("itemVnName") or f"Chỉ tiêu #{ic}").strip(),
                    "label_en": str(row.get("itemEnName") or "").strip(),
                    "level": int(float(row.get("displayLevel") or 0)),
                    "order": float(row.get("displayOrder") or 99999.0),
                    "model_name": str(row.get("modelTypeName") or "").strip(),
                    "company_form": str(row.get("companyForm") or "").strip(),
                }
            total_pages = int(payload.get("totalPages") or 1)
            if page >= total_pages or not rows:
                break
            page += 1
        time.sleep(0.15)

    data_dir.mkdir(parents=True, exist_ok=True)
    cache_path.write_text(
        json.dumps({str(k): v for k, v in catalog.items()}, ensure_ascii=False, separators=(",", ":")),
        encoding="utf-8",
    )
    summary = {mt: len(items) for mt, items in sorted(catalog.items())}
    print(f"[fetch_bctc] Đã tải & cache {len(catalog)} model BCTC từ VNDirect: {summary}")
    return catalog


def _fetch_statements_paginated(
    session: requests.Session,
    ticker: str,
    report_type: str,
    model_types: list[int] | None,
    fiscal_since: str,
) -> list[dict[str, Any]]:
    """
    Tải đầy đủ tất cả kỳ BCTC của 1 mã theo từng modelType riêng lẻ
    (tránh lỗi dịch trang khi trộn nhiều báo cáo / tie trên fiscalDate).
    """
    records: list[dict[str, Any]] = []
    target_mts = model_types or [None]
    for mt in target_mts:
        parts = [f"code:{ticker}", f"reportType:{report_type}", f"fiscalDate:gte:{fiscal_since}"]
        if mt is not None:
            parts.append(f"modelType:{mt}")
        query = "~".join(parts)

        # Với dữ liệu quý dài (VD: Chứng khoán có >170 chỉ tiêu/quý), chia nhỏ nếu > 1 trang
        page = 1
        seen_keys: set[tuple[str, int, int]] = set()
        while True:
            payload = _get_json(
                session,
                VNDIRECT_STATEMENTS_URL,
                params={
                    "q": query,
                    "size": PAGE_SIZE_STATEMENTS,
                    "page": page,
                    "sort": "fiscalDate:desc,itemCode:asc",
                },
            )
            batch = payload.get("data", [])
            for rec in batch:
                fdate = str(rec.get("fiscalDate") or "")
                ic = int(float(rec.get("itemCode") or 0))
                mtype = int(float(rec.get("modelType") or 0))
                dedup_k = (fdate, mtype, ic)
                if dedup_k not in seen_keys:
                    seen_keys.add(dedup_k)
                    records.append(rec)
            total_pages = int(payload.get("totalPages") or 1)
            if page >= total_pages or not batch:
                break
            page += 1
            time.sleep(0.2)
        if len(target_mts) > 1:
            time.sleep(0.15)
    return records


def fetch_ticker_vndirect(
    session: requests.Session,
    company_info: dict[str, Any],
    model_catalog: dict[int, dict[str, dict[str, Any]]],
    annual_since: str,
    quarterly_since: str,
) -> dict[str, Any]:
    """Kéo BCTC (quý & năm) của 1 mã từ VNDirect, tự động dò lại modelType nếu ngành phân loại khác."""
    ticker = company_info["ticker"]
    ctype = company_info.get("company_type", "corp")
    primary_mts = sorted(
        {mt for st_mts in MODEL_TYPE_MAP.get(ctype, MODEL_TYPE_MAP["corp"]).values() for mt in st_mts}
    )

    annual_records = _fetch_statements_paginated(
        session, ticker, "ANNUAL", primary_mts, annual_since
    )
    quarter_records = _fetch_statements_paginated(
        session, ticker, "QUARTER", primary_mts, quarterly_since
    )

    # Nếu không có dữ liệu với modelType dự đoán (VD: công ty tài chính/holding xếp nhầm nhóm),
    # tự động truy vấn không giới hạn modelType (trừ thuyết minh/highlight)
    if not annual_records and not quarter_records:
        all_core_mts = sorted(
            {
                mt
                for cfg in MODEL_TYPE_MAP.values()
                for st_mts in cfg.values()
                for mt in st_mts
            }
        )
        annual_records = _fetch_statements_paginated(
            session, ticker, "ANNUAL", all_core_mts, annual_since
        )
        quarter_records = _fetch_statements_paginated(
            session, ticker, "QUARTER", all_core_mts, quarterly_since
        )

    if not annual_records and not quarter_records:
        raise ValueError(f"Không có dữ liệu BCTC cho mã {ticker} trên VNDirect FINFO v4.")

    return normalize_vndirect_ticker(
        company_info=company_info,
        annual_records=annual_records,
        quarter_records=quarter_records,
        model_catalog=model_catalog,
        source_name="vndirect_finfo_v4",
    )


def fetch_ticker_vnstock6(company_info: dict[str, Any]) -> dict[str, Any]:
    """
    Adapter tùy chọn sử dụng API thực tế của vnstock v6 (Fundamental.equity).
    Yêu cầu người dùng tự đặt FHSC_API_KEY trong biến môi trường hoặc .env.
    """
    import vnstock  # type: ignore

    if not os.getenv("FHSC_API_KEY"):
        raise RuntimeError(
            "Thiếu biến môi trường FHSC_API_KEY. "
            "vnstock v6 yêu cầu khóa Open API FHSC cho nhóm Fundamental."
        )

    ticker = company_info["ticker"]
    eq = vnstock.Fundamental().equity(ticker)
    statements_out: dict[str, dict[str, list[dict[str, Any]]]] = {
        "quarterly": {"income_statement": [], "balance_sheet": [], "cash_flow": []},
        "yearly": {"income_statement": [], "balance_sheet": [], "cash_flow": []},
    }
    periods_out: dict[str, list[str]] = {"quarterly": [], "yearly": []}

    for ptype, v_period in (("quarterly", "quarter"), ("yearly", "year")):
        seen_periods: set[str] = set()
        for stype in ("income_statement", "balance_sheet", "cash_flow"):
            fn = getattr(eq, stype)
            df = fn(period=v_period, lang="vi", format="wide", source="fhsc")
            if df is None or df.empty:
                continue
            period_cols = [c for c in df.columns if c not in {"item", "item_id", "level", "metric", "name"}]
            seen_periods.update(str(c) for c in period_cols)
            rows = []
            for idx, rec in enumerate(df.to_dict(orient="records")):
                label = str(rec.get("item") or rec.get("name") or rec.get("metric") or f"item_{idx}")
                key = str(rec.get("item_id") or rec.get("metric") or f"r_{idx}")
                level = int(rec.get("level") or 0)
                values = {str(c): clean_number(rec.get(c)) for c in period_cols}
                if any(v is not None for v in values.values()):
                    rows.append({"key": key, "label": label, "level": level, "values": values})
            statements_out[ptype][stype] = rows
        periods_out[ptype] = sorted(seen_periods, reverse=True)

    now_iso = datetime.now(timezone.utc).replace(microsecond=0).isoformat().replace("+00:00", "Z")
    ctype = company_info.get("company_type") or infer_company_type(
        company_info.get("industry", ""), company_info.get("name", "")
    )
    return {
        "meta": {
            "ticker": ticker,
            "name": company_info.get("name", ticker),
            "short_name": company_info.get("short_name", company_info.get("name", ticker)),
            "exchange": company_info.get("exchange", ""),
            "industry": company_info.get("industry", "Khác"),
            "industry_detail": company_info.get("industry_detail", ""),
            "icb_code": company_info.get("icb_code", ""),
            "company_type": ctype,
            "accounting_standard": "VAS",
            "currency": "VND",
            "unit_scale": 1,
            "source": "vnstock6_fhsc",
            "updated_at": now_iso,
        },
        "periods": periods_out,
        "statements": statements_out,
        "summary": {"period": None, "compare_period": None, "period_type": "quarterly", "items": [], "by_period_type": {}},
        "raw_preserved": {"source": "vnstock6_fhsc", "note": "Cần kiểm chứng unit_scale của nguồn FHSC."},
    }


def _is_fresh_valid_file(path: Path, max_age_days: int) -> bool:
    if not path.exists():
        return False
    try:
        payload = json.loads(path.read_text(encoding="utf-8"))
        updated_at = payload.get("meta", {}).get("updated_at")
        if updated_at:
            dt = datetime.fromisoformat(updated_at.replace("Z", "+00:00"))
            if datetime.now(timezone.utc) - dt > timedelta(days=max_age_days):
                return False
        is_valid, _, _ = validate_ticker_payload(payload)
        return is_valid
    except Exception:
        return False


def main() -> None:
    parser = argparse.ArgumentParser(description="Kéo BCTC (CĐKT, KQKD, LCTT) cho mã chứng khoán VN.")
    parser.add_argument("--tickers", type=str, default="", help="Danh sách mã cách nhau bằng dấu phẩy (VD: HPG,VCB,SSI,BVH)")
    parser.add_argument("--shard-index", type=int, default=0)
    parser.add_argument("--total-shards", type=int, default=1)
    parser.add_argument("--resume", action="store_true", help="Bỏ qua mã đã có file hợp lệ mới cập nhật")
    parser.add_argument("--max-age-days", type=int, default=RESUME_MAX_AGE_DAYS)
    parser.add_argument("--source", choices=["vndirect", "vnstock6"], default="vndirect")
    parser.add_argument("--data-dir", type=Path, default=DEFAULT_DATA_DIR)
    parser.add_argument("--companies-path", type=Path, default=None)
    parser.add_argument("--error-report", type=Path, default=None)
    parser.add_argument("--delay-min", type=float, default=DEFAULT_DELAY_MIN)
    parser.add_argument("--delay-max", type=float, default=DEFAULT_DELAY_MAX)
    parser.add_argument("--annual-since", type=str, default=DEFAULT_ANNUAL_SINCE)
    parser.add_argument("--quarterly-since", type=str, default=DEFAULT_QUARTERLY_SINCE)
    args = parser.parse_args()

    if args.total_shards < 1 or not (0 <= args.shard_index < args.total_shards):
        parser.error("shard-index phải nằm trong [0, total-shards)")

    data_dir: Path = args.data_dir
    tickers_dir = data_dir / "tickers"
    tickers_dir.mkdir(parents=True, exist_ok=True)
    companies_path = args.companies_path or (data_dir / "companies.json")
    error_report_path = args.error_report or (data_dir / "error_report.json")

    if companies_path.exists():
        companies = json.loads(companies_path.read_text(encoding="utf-8"))
    else:
        print("[fetch_bctc] Chưa có companies.json - đang tự tải danh sách mã...")
        companies = fetch_all_companies(source=args.source)
        companies_path.parent.mkdir(parents=True, exist_ok=True)
        companies_path.write_text(
            json.dumps(companies, ensure_ascii=False, separators=(",", ":")), encoding="utf-8"
        )

    company_map = {c["ticker"].upper(): c for c in companies}

    if args.tickers.strip():
        requested = [t.strip().upper() for t in args.tickers.split(",") if t.strip()]
        target_list = [
            company_map.get(
                t,
                {
                    "ticker": t,
                    "name": t,
                    "short_name": t,
                    "exchange": "",
                    "industry": "Khác",
                    "industry_detail": "",
                    "icb_code": "",
                    "company_type": "corp",
                },
            )
            for t in requested
        ]
    else:
        all_sorted = sorted(companies, key=lambda c: c["ticker"])
        target_list = [c for idx, c in enumerate(all_sorted) if idx % args.total_shards == args.shard_index]

    print(
        f"[fetch_bctc] Nguồn={args.source} | Shard {args.shard_index}/{args.total_shards} | "
        f"Tổng số mã cần xử lý: {len(target_list)}"
    )

    session = _make_session()
    model_catalog = {}
    if args.source == "vndirect":
        model_catalog = load_or_fetch_model_catalog(session, data_dir)

    success = 0
    skipped = 0
    failed: dict[str, str] = {}
    warnings_map: dict[str, list[str]] = {}

    for i, comp in enumerate(target_list, start=1):
        ticker = comp["ticker"].upper()
        out_path = tickers_dir / f"{ticker}.json"

        if args.resume and _is_fresh_valid_file(out_path, args.max_age_days):
            skipped += 1
            if i % 50 == 0 or len(target_list) <= 20:
                print(f"  [{i}/{len(target_list)}] {ticker}: Bỏ qua (--resume, file còn mới)")
            continue

        try:
            if args.source == "vnstock6":
                payload = fetch_ticker_vnstock6(comp)
            else:
                payload = fetch_ticker_vndirect(
                    session=session,
                    company_info=comp,
                    model_catalog=model_catalog,
                    annual_since=args.annual_since,
                    quarterly_since=args.quarterly_since,
                )

            is_valid, errs, warns = validate_ticker_payload(payload)
            if not is_valid:
                raise ValueError(f"Validation thất bại: {'; '.join(errs)}")
            if warns:
                warnings_map[ticker] = warns

            tmp_path = out_path.with_suffix(".json.tmp")
            tmp_path.write_text(
                json.dumps(payload, ensure_ascii=False, separators=(",", ":")), encoding="utf-8"
            )
            tmp_path.replace(out_path)
            success += 1
            size_kb = out_path.stat().st_size / 1024
            q_cnt = len(payload["periods"]["quarterly"])
            y_cnt = len(payload["periods"]["yearly"])
            ctype = payload["meta"]["company_type"]
            print(
                f"  [{i}/{len(target_list)}] {ticker} ({ctype}): OK | "
                f"{q_cnt}Q/{y_cnt}Y | {size_kb:.1f}KB"
                + (f" | {len(warns)} warn" if warns else "")
            )
        except Exception as exc:
            failed[ticker] = str(exc)
            print(f"  [{i}/{len(target_list)}] {ticker}: LỖI - {exc}", file=sys.stderr)

        if i < len(target_list) and args.delay_max > 0:
            delay = random.uniform(args.delay_min, max(args.delay_min, args.delay_max))
            time.sleep(delay)

    report = {
        "updated_at": datetime.now(timezone.utc).replace(microsecond=0).isoformat().replace("+00:00", "Z"),
        "source": args.source,
        "shard_index": args.shard_index,
        "total_shards": args.total_shards,
        "total_targets": len(target_list),
        "success_count": success,
        "skipped_count": skipped,
        "failed_count": len(failed),
        "failed_tickers": failed,
        "warnings": warnings_map,
    }
    error_report_path.parent.mkdir(parents=True, exist_ok=True)
    error_report_path.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")

    print(
        f"[fetch_bctc] Hoàn tất shard {args.shard_index}: "
        f"OK={success}, Skipped={skipped}, Failed={len(failed)} | Report -> {error_report_path}"
    )


if __name__ == "__main__":
    main()

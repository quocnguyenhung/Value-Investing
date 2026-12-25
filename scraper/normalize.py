"""Chuẩn hóa dữ liệu BCTC cho 4 nhóm ngành Việt Nam (corp, bank, sec, ins)."""

from __future__ import annotations

import math
import re
import unicodedata
from datetime import datetime, timezone
from typing import Any

from config import (
    ACCOUNTING_CIRCULARS,
    MAX_ANNUAL_PERIODS,
    MAX_QUARTERLY_PERIODS,
    MODEL_TYPE_REVERSE,
    STATEMENT_TYPES,
    SUMMARY_SPECS,
)


def strip_accents(text: str) -> str:
    """Bỏ dấu tiếng Việt để so khớp ngành/tên không phân biệt dấu."""
    if not text:
        return ""
    s = unicodedata.normalize("NFD", text)
    s = "".join(ch for ch in s if unicodedata.category(ch) != "Mn")
    return s.replace("đ", "d").replace("Đ", "D").lower().strip()


def clean_number(value: Any) -> int | float | None:
    """Chuyển đổi giá trị về số nguyên/thực sạch, loại bỏ NaN/Infinity."""
    if value is None or isinstance(value, bool):
        return None
    if isinstance(value, str):
        stripped = value.strip().replace(",", "")
        if not stripped or stripped.lower() in {"nan", "null", "none", "inf", "-inf"}:
            return None
        try:
            num = float(stripped)
        except ValueError:
            return None
    elif isinstance(value, (int, float)):
        num = float(value)
    else:
        return None

    if not math.isfinite(num):
        return None
    if abs(num) < 1e-9:
        return 0
    rounded = round(num)
    if abs(num - rounded) <= 1e-3:
        return int(rounded)
    return round(num, 2)


def infer_company_type(
    industry: str = "",
    name: str = "",
    icb_code: str | None = None,
    detected_model_types: list[int] | None = None,
) -> str:
    """Suy luận loại hình BCTC: 'bank' | 'sec' | 'ins' | 'corp'."""
    # 1. Ưu tiên cao nhất: modelType thực tế từ báo cáo tài chính
    if detected_model_types:
        votes: dict[str, int] = {}
        for mt in detected_model_types:
            info = MODEL_TYPE_REVERSE.get(int(mt))
            if info:
                ctype = info[0]
                votes[ctype] = votes.get(ctype, 0) + 1
        if votes:
            # Nếu có bất kỳ model chuyên ngành nào áp đảo
            return max(votes.items(), key=lambda kv: kv[1])[0]

    # 2. Phân ngành ICB (ưu tiên mã ngành chuẩn Việt Nam)
    icb = (icb_code or "").strip()
    if icb.startswith("8300") or icb.startswith("8350") or icb.startswith("8355"):
        return "bank"
    if icb.startswith("8500") or icb.startswith("8530") or icb.startswith("8570"):
        return "ins"
    if icb.startswith("8770") or icb.startswith("8777") or icb.startswith("8775"):
        return "sec"

    # 3. So khớp tên ngành không dấu
    ind = strip_accents(industry)
    if "ngan hang" in ind or "bank" in ind:
        return "bank"
    if "bao hiem" in ind or "insurance" in ind:
        return "ins"
    if (
        "chung khoan" in ind
        or "moi gioi" in ind
        or "dich vu tai chinh" in ind
        or "brokerage" in ind
        or "securities" in ind
    ):
        return "sec"

    # 4. Dự phòng theo tên doanh nghiệp (siết chặt để tránh dương tính giả)
    nm = strip_accents(name)
    if nm.startswith("ngan hang") or "ngan hang tmcp" in nm or "ngan hang thuong mai" in nm:
        return "bank"
    if "co phan chung khoan" in nm or "tnhh chung khoan" in nm or "securities" in nm:
        return "sec"
    if (
        "co phan bao hiem" in nm
        or "tong cong ty bao hiem" in nm
        or "tap doan bao viet" in nm
        or "tai bao hiem" in nm
    ):
        return "ins"

    return "corp"


def fiscal_date_to_period(fiscal_date: str, report_type: str) -> str | None:
    """Chuyển fiscalDate ('2026-09-30') sang nhãn kỳ chuẩn ('2026-Q3' hoặc '2025')."""
    if not fiscal_date:
        return None
    m = re.match(r"^(\d{4})-(\d{2})-(\d{2})", str(fiscal_date).strip())
    if not m:
        return None
    year = int(m.group(1))
    month = int(m.group(2))
    rt = report_type.upper()
    if rt == "ANNUAL":
        return str(year)
    quarter = (month - 1) // 3 + 1
    return f"{year}-Q{quarter}"


def sort_periods_desc(periods: list[str]) -> list[str]:
    """Sắp xếp danh sách kỳ từ mới nhất đến cũ nhất."""
    def sort_key(p: str) -> tuple[int, int]:
        m = re.match(r"^(\d{4})-Q([1-4])$", p)
        if m:
            return (int(m.group(1)), int(m.group(2)))
        m_y = re.match(r"^(\d{4})$", p)
        if m_y:
            return (int(m_y.group(1)), 0)
        return (0, 0)

    return sorted(set(periods), key=sort_key, reverse=True)


def previous_year_period(period: str) -> str | None:
    """Trả về kỳ cùng kỳ năm trước (VD: '2026-Q3' -> '2025-Q3', '2025' -> '2024')."""
    m = re.match(r"^(\d{4})-Q([1-4])$", period)
    if m:
        return f"{int(m.group(1)) - 1}-Q{m.group(2)}"
    m_y = re.match(r"^(\d{4})$", period)
    if m_y:
        return str(int(m_y.group(1)) - 1)
    return None


def compute_yoy_pct(curr: int | float | None, prev: int | float | None) -> float | None:
    """Tính % tăng trưởng YoY an toàn (tránh chia 0)."""
    if curr is None or prev is None or prev == 0:
        return None
    pct = (curr - prev) / abs(prev) * 100.0
    if not math.isfinite(pct):
        return None
    return round(pct, 2)


def _slugify_key(item_code: str, label: str = "") -> str:
    """Tạo key ổn định, dùng itemCode làm định danh chuẩn để không mất dữ liệu."""
    clean_code = re.sub(r"[^0-9A-Za-z_]+", "", str(item_code).strip())
    if clean_code:
        return clean_code
    ascii_label = strip_accents(label)
    return re.sub(r"[^a-z0-9]+", "_", ascii_label).strip("_") or "unknown"


def _build_summary_for_period_type(
    company_type: str,
    period_type: str,
    periods: list[str],
    statements: dict[str, list[dict[str, Any]]],
) -> dict[str, Any]:
    """Tạo 4 thẻ tóm tắt kỳ gần nhất + % YoY cho Quý hoặc Năm."""
    specs = SUMMARY_SPECS.get(company_type, SUMMARY_SPECS["corp"])
    if not periods:
        return {"period": None, "compare_period": None, "period_type": period_type, "items": []}

    # Index nhanh theo statement_type -> key -> values
    idx: dict[str, dict[str, dict[str, Any]]] = {}
    for stype in STATEMENT_TYPES:
        idx[stype] = {row["key"]: row for row in statements.get(stype, [])}

    latest_period = periods[0]
    compare_period = previous_year_period(latest_period)
    if compare_period not in periods:
        compare_period = periods[1] if len(periods) > 1 and period_type == "yearly" else None

    items = []
    for key, fallback_label, stype, candidate_codes in specs:
        matched_row = None
        for code in candidate_codes:
            row = idx.get(stype, {}).get(code)
            if row and row["values"].get(latest_period) is not None:
                matched_row = row
                break
        if matched_row is None:
            for code in candidate_codes:
                row = idx.get(stype, {}).get(code)
                if row:
                    matched_row = row
                    break

        curr_val = matched_row["values"].get(latest_period) if matched_row else None
        prev_val = (
            matched_row["values"].get(compare_period)
            if matched_row and compare_period
            else None
        )
        items.append(
            {
                "key": key,
                "label": fallback_label,
                "source_label": matched_row["label"] if matched_row else fallback_label,
                "item_code": matched_row["key"] if matched_row else candidate_codes[0],
                "value": curr_val,
                "prev_value": prev_val,
                "yoy_pct": compute_yoy_pct(curr_val, prev_val),
                "is_turnaround": (
                    curr_val is not None and prev_val is not None and prev_val < 0 and curr_val >= 0
                ),
            }
        )

    return {
        "period": latest_period,
        "compare_period": compare_period,
        "period_type": period_type,
        "items": items,
    }


def _dedupe_statement_rows(rows: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """Loại bỏ dòng trùng item_key/nhãn rỗng và sắp xếp đúng thứ tự kế toán."""
    rows_sorted = sorted(rows, key=lambda r: (r.get("_order", 999999), r["key"]))
    for r in rows_sorted:
        r.pop("_order", None)
    return rows_sorted


def normalize_vndirect_ticker(
    company_info: dict[str, Any],
    annual_records: list[dict[str, Any]],
    quarter_records: list[dict[str, Any]],
    model_catalog: dict[int, dict[str, dict[str, Any]]],
    source_name: str = "vndirect_finfo_v4",
    max_annual: int = MAX_ANNUAL_PERIODS,
    max_quarterly: int = MAX_QUARTERLY_PERIODS,
) -> dict[str, Any]:
    """Chuẩn hóa bản ghi thô từ VNDirect FINFO v4 thành schema JSON chuẩn của dự án."""
    ticker = str(company_info["ticker"]).upper().strip()

    # Phát hiện modelType thực tế từ dữ liệu để xác định chính xác 4 loại hình BCTC
    detected_mts = sorted(
        {
            int(rec["modelType"])
            for rec in (annual_records + quarter_records)
            if rec.get("modelType") is not None
        }
    )
    company_type = infer_company_type(
        industry=company_info.get("industry", ""),
        name=company_info.get("name", ""),
        icb_code=company_info.get("icb_code"),
        detected_model_types=detected_mts,
    )

    statements_out: dict[str, dict[str, list[dict[str, Any]]]] = {
        "quarterly": {st: [] for st in STATEMENT_TYPES},
        "yearly": {st: [] for st in STATEMENT_TYPES},
    }
    periods_out: dict[str, list[str]] = {"quarterly": [], "yearly": []}
    model_types_used: dict[str, int] = {}
    item_catalog_preserved: dict[str, dict[str, Any]] = {}
    unmapped_records: list[dict[str, Any]] = []
    latest_modified: str | None = None

    for period_type, report_type, records, max_periods in (
        ("quarterly", "QUARTER", quarter_records, max_quarterly),
        ("yearly", "ANNUAL", annual_records, max_annual),
    ):
        # Xác định tập kỳ gần nhất theo thứ tự mới nhất trước
        raw_periods: list[str] = []
        for rec in records:
            p = fiscal_date_to_period(rec.get("fiscalDate", ""), report_type)
            if p:
                raw_periods.append(p)
        kept_periods = sort_periods_desc(raw_periods)[:max_periods]
        kept_set = set(kept_periods)
        periods_out[period_type] = kept_periods

        # Gom dữ liệu theo statement_type -> item_code -> period -> value
        grouped: dict[str, dict[str, dict[str, Any]]] = {st: {} for st in STATEMENT_TYPES}

        for rec in records:
            mod = rec.get("modifiedDate")
            if mod and (latest_modified is None or str(mod) > latest_modified):
                latest_modified = str(mod)

            period = fiscal_date_to_period(rec.get("fiscalDate", ""), report_type)
            if not period or period not in kept_set:
                continue

            mt_raw = rec.get("modelType")
            ic_raw = rec.get("itemCode")
            if mt_raw is None or ic_raw is None:
                continue
            mt = int(float(mt_raw))
            item_code = str(int(float(ic_raw)))
            val = clean_number(rec.get("numericValue"))

            mt_info = MODEL_TYPE_REVERSE.get(mt)
            if mt_info is None:
                unmapped_records.append(
                    {
                        "period_type": period_type,
                        "period": period,
                        "model_type": mt,
                        "item_code": item_code,
                        "value": val,
                    }
                )
                continue

            _, stype = mt_info
            model_types_used.setdefault(stype, mt)

            meta_item = model_catalog.get(mt, {}).get(item_code)
            if not meta_item:
                # Dự phòng tìm nhãn trong các modelType khác nếu mã cổ phiếu có itemCode liên thông
                for alt_items in model_catalog.values():
                    if item_code in alt_items:
                        meta_item = alt_items[item_code]
                        break
            if meta_item:
                label_vi = meta_item["label_vi"]
                label_en = meta_item["label_en"]
                level = meta_item["level"]
                order = meta_item["order"]
            else:
                label_vi = f"Chỉ tiêu #{item_code}"
                label_en = ""
                level = 1
                order = 90000 + int(item_code) if item_code.isdigit() else 99999

            # Bảo toàn catalog đầy đủ cho raw_preserved
            if item_code not in item_catalog_preserved:
                item_catalog_preserved[item_code] = {
                    "vn": label_vi,
                    "en": label_en,
                    "statement": stype,
                    "model_type": mt,
                    "level": level,
                    "order": order,
                }

            bucket = grouped[stype]
            if item_code not in bucket:
                bucket[item_code] = {
                    "key": _slugify_key(item_code, label_vi),
                    "label": label_vi,
                    "level": level,
                    "values": {},
                    "_order": order,
                }

            # Nếu có nhiều bản ghi cùng (item_code, period), giữ bản ghi mới nhất
            existing = bucket[item_code]["values"].get(period)
            if existing is None or val is not None:
                bucket[item_code]["values"][period] = val

        for stype in STATEMENT_TYPES:
            rows: list[dict[str, Any]] = []
            for entry in grouped[stype].values():
                # Giữ lại mọi dòng có ít nhất 1 giá trị khác None (không làm mất chỉ tiêu)
                if any(v is not None for v in entry["values"].values()):
                    # Đảm bảo key các kỳ được sắp xếp thống nhất mới nhất -> cũ nhất
                    ordered_vals = {
                        p: entry["values"][p]
                        for p in kept_periods
                        if p in entry["values"]
                    }
                    entry["values"] = ordered_vals
                    rows.append(entry)
            statements_out[period_type][stype] = _dedupe_statement_rows(rows)

    q_summary = _build_summary_for_period_type(
        company_type, "quarterly", periods_out["quarterly"], statements_out["quarterly"]
    )
    y_summary = _build_summary_for_period_type(
        company_type, "yearly", periods_out["yearly"], statements_out["yearly"]
    )
    primary_summary = q_summary if q_summary["period"] else y_summary

    now_iso = datetime.now(timezone.utc).replace(microsecond=0).isoformat().replace("+00:00", "Z")

    return {
        "meta": {
            "ticker": ticker,
            "name": company_info.get("name", ticker),
            "short_name": company_info.get("short_name") or company_info.get("name", ticker),
            "exchange": company_info.get("exchange", ""),
            "industry": company_info.get("industry", "Khác"),
            "industry_detail": company_info.get("industry_detail", ""),
            "icb_code": company_info.get("icb_code", ""),
            "company_type": company_type,
            "accounting_standard": ACCOUNTING_CIRCULARS.get(company_type, "TT200/202-BTC"),
            "currency": "VND",
            "unit_scale": 1,
            "source": source_name,
            "source_modified_at": latest_modified,
            "updated_at": now_iso,
        },
        "periods": periods_out,
        "statements": statements_out,
        "summary": {
            **primary_summary,
            "by_period_type": {
                "quarterly": q_summary,
                "yearly": y_summary,
            },
        },
        "raw_preserved": {
            "source": source_name,
            "unit_note": "Mọi giá trị số trong statements đã chuẩn hóa về VNĐ nguyên bản (unit_scale = 1).",
            "detected_model_types": detected_mts,
            "model_types_used": model_types_used,
            "item_catalog": item_catalog_preserved,
            "unmapped_records": unmapped_records,
        },
    }

"""
Gộp kết quả từ các shard (nếu có) thành:
- data/all_bctc.parquet (Long Format, nén zstd)
- data/meta.json (thống kê tổng hợp, mã lỗi, cảnh báo chất lượng)
"""

from __future__ import annotations

import argparse
import json
import re
import shutil
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import pandas as pd
import pyarrow as pa
import pyarrow.parquet as pq

from config import DEFAULT_DATA_DIR, STATEMENT_TYPES
from build_screener import build_value_screener
from build_valuation import build_valuation_dataset
from validate import validate_ticker_payload


def _parse_period(period: str, period_type: str) -> tuple[int, int]:
    """Tách (year, quarter) với quarter=0 cho báo cáo năm."""
    m_q = re.match(r"^(\d{4})-Q([1-4])$", period)
    if m_q:
        return int(m_q.group(1)), int(m_q.group(2))
    m_y = re.match(r"^(\d{4})$", period)
    if m_y and period_type == "yearly":
        return int(m_y.group(1)), 0
    return 0, 0


def _merge_shards(shards_dir: Path, data_dir: Path) -> tuple[dict[str, str], dict[str, list[str]]]:
    """Gộp các file JSON và error_report từ nhiều matrix shards vào data_dir."""
    tickers_dir = data_dir / "tickers"
    tickers_dir.mkdir(parents=True, exist_ok=True)
    merged_failed: dict[str, str] = {}
    merged_warnings: dict[str, list[str]] = {}

    if not shards_dir.exists():
        return merged_failed, merged_warnings

    for shard_tickers_file in sorted(shards_dir.rglob("tickers/*.json")):
        dest = tickers_dir / shard_tickers_file.name
        shutil.copy2(shard_tickers_file, dest)

    for rep_file in sorted(shards_dir.rglob("error_report*.json")):
        try:
            rep = json.loads(rep_file.read_text(encoding="utf-8"))
            for sym, err in (rep.get("failed_tickers") or {}).items():
                merged_failed[sym] = str(err)
            for sym, warns in (rep.get("warnings") or {}).items():
                if isinstance(warns, list):
                    merged_warnings.setdefault(sym, []).extend(str(w) for w in warns)
        except Exception:
            continue

    return merged_failed, merged_warnings


def build_parquet_and_meta(
    data_dir: Path = DEFAULT_DATA_DIR,
    shards_dir: Path | None = None,
    compression: str = "zstd",
) -> dict[str, Any]:
    """Xuất all_bctc.parquet (Long Format) và meta.json."""
    merged_failed: dict[str, str] = {}
    merged_warnings: dict[str, list[str]] = {}

    if shards_dir is not None:
        merged_failed, merged_warnings = _merge_shards(shards_dir, data_dir)

    companies_path = data_dir / "companies.json"
    companies = []
    if companies_path.exists():
        companies = json.loads(companies_path.read_text(encoding="utf-8"))

    # Đồng bộ lại company_type chuẩn thực tế từ file BCTC đã tải vào companies.json
    tickers_dir = data_dir / "tickers"
    company_type_overrides: dict[str, str] = {}
    records: list[dict[str, Any]] = []
    success_count = 0
    stats_by_type: dict[str, int] = {}
    stats_by_exchange: dict[str, int] = {}
    validation_warnings: dict[str, list[str]] = dict(merged_warnings)
    failed_tickers: dict[str, str] = dict(merged_failed)

    for path in sorted(tickers_dir.glob("*.json")):
        ticker = path.stem.upper()
        try:
            payload = json.loads(path.read_text(encoding="utf-8"))
        except Exception as exc:
            failed_tickers[ticker] = f"JSON hỏng: {exc}"
            continue

        is_valid, errs, warns = validate_ticker_payload(payload)
        if not is_valid:
            failed_tickers[ticker] = "; ".join(errs)
            continue

        if warns:
            validation_warnings[ticker] = warns

        # Mã đã có file hợp lệ thì xóa khỏi failed nếu shard cũ từng lỗi
        failed_tickers.pop(ticker, None)
        success_count += 1

        meta = payload["meta"]
        ctype = meta.get("company_type", "corp")
        ex = meta.get("exchange", "")
        company_type_overrides[ticker] = ctype
        stats_by_type[ctype] = stats_by_type.get(ctype, 0) + 1
        if ex:
            stats_by_exchange[ex] = stats_by_exchange.get(ex, 0) + 1

        for ptype in ("quarterly", "yearly"):
            p_block = payload.get("statements", {}).get(ptype, {})
            for stype in STATEMENT_TYPES:
                for row in p_block.get(stype, []):
                    item_key = str(row["key"])
                    item_label = str(row["label"])
                    for period_str, val in row.get("values", {}).items():
                        if val is None:
                            continue
                        year, quarter = _parse_period(period_str, ptype)
                        if year == 0:
                            continue
                        records.append(
                            {
                                "ticker": ticker,
                                "period_type": ptype,
                                "year": year,
                                "quarter": quarter,
                                "statement_type": stype,
                                "item_key": item_key,
                                "item_label": item_label,
                                "value": float(val),
                            }
                        )

    # Cập nhật companies.json nếu company_type được tinh chỉnh từ modelType thực tế
    if companies and company_type_overrides:
        changed = False
        for c in companies:
            sym = c["ticker"].upper()
            if sym in company_type_overrides and c.get("company_type") != company_type_overrides[sym]:
                c["company_type"] = company_type_overrides[sym]
                changed = True
        if changed:
            companies_path.write_text(
                json.dumps(companies, ensure_ascii=False, separators=(",", ":")), encoding="utf-8"
            )

    parquet_path = data_dir / "all_bctc.parquet"
    schema = pa.schema(
        [
            ("ticker", pa.string()),
            ("period_type", pa.string()),
            ("year", pa.int16()),
            ("quarter", pa.int8()),
            ("statement_type", pa.string()),
            ("item_key", pa.string()),
            ("item_label", pa.string()),
            ("value", pa.float64()),
        ]
    )
    if records:
        df = pd.DataFrame(records)
        table = pa.Table.from_pandas(df, schema=schema, preserve_index=False)
    else:
        table = schema.empty_table()

    tmp_parquet = parquet_path.with_suffix(".parquet.tmp")
    pq.write_table(table, tmp_parquet, compression=compression)
    tmp_parquet.replace(parquet_path)

    # Đọc error_report.json đơn lẻ nếu chưa có shards_dir
    err_path = data_dir / "error_report.json"
    if shards_dir is None and err_path.exists():
        try:
            rep = json.loads(err_path.read_text(encoding="utf-8"))
            for sym, err in (rep.get("failed_tickers") or {}).items():
                if sym not in company_type_overrides:
                    failed_tickers[sym] = str(err)
        except Exception:
            pass

    now_iso = datetime.now(timezone.utc).replace(microsecond=0).isoformat().replace("+00:00", "Z")
    # Giới hạn danh sách cảnh báo quá dài trong meta.json để file luôn gọn nhẹ
    warning_items = [
        {"ticker": sym, "messages": msgs[:3]}
        for sym, msgs in sorted(validation_warnings.items())
    ]

    meta_out = {
        "last_updated": now_iso,
        "total_tickers": len(companies) if companies else success_count + len(failed_tickers),
        "success_count": success_count,
        "failed_count": len(failed_tickers),
        "failed_tickers": sorted(failed_tickers.keys()),
        "validation_warning_count": len(warning_items),
        "validation_warnings": warning_items[:100],
        "stats_by_type": stats_by_type,
        "stats_by_exchange": stats_by_exchange,
        "parquet_rows": len(records),
        "parquet_compression": compression,
        "parquet_size_bytes": parquet_path.stat().st_size,
    }
    meta_path = data_dir / "meta.json"
    tmp_meta = meta_path.with_suffix(".json.tmp")
    tmp_meta.write_text(json.dumps(meta_out, ensure_ascii=False, indent=2), encoding="utf-8")
    tmp_meta.replace(meta_path)

    # Tạo luôn tập dữ liệu gọn nhẹ cho trang Lọc Đầu Tư Giá Trị & trang Định Giá
    try:
        build_value_screener(data_dir=data_dir)
    except Exception as exc:
        print(f"[merge_outputs] Cảnh báo: không tạo được value_screener.json ({exc})")
    try:
        build_valuation_dataset(data_dir=data_dir)
    except Exception as exc:
        print(f"[merge_outputs] Cảnh báo: không tạo được valuation_data.json ({exc})")

    return meta_out


def main() -> None:
    parser = argparse.ArgumentParser(description="Gộp các shard BCTC thành all_bctc.parquet + meta.json")
    parser.add_argument("--data-dir", type=Path, default=DEFAULT_DATA_DIR)
    parser.add_argument("--shards-dir", type=Path, default=None)
    parser.add_argument("--compression", choices=["zstd", "snappy"], default="zstd")
    args = parser.parse_args()

    meta = build_parquet_and_meta(
        data_dir=args.data_dir, shards_dir=args.shards_dir, compression=args.compression
    )
    print(
        f"[merge_outputs] OK={meta['success_count']} | Failed={meta['failed_count']} | "
        f"Warnings={meta['validation_warning_count']} | "
        f"Parquet={meta['parquet_rows']:,} dòng ({meta['parquet_size_bytes'] / 1024:.1f}KB, {meta['parquet_compression']})"
    )


if __name__ == "__main__":
    main()

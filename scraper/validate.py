"""Kiểm tra chất lượng dữ liệu BCTC và xuất báo cáo cảnh báo/lỗi."""

from __future__ import annotations

import argparse
import json
import math
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from config import (
    BALANCE_CHECK_CODES,
    DEFAULT_DATA_DIR,
    DEFAULT_ERROR_REPORT_PATH,
    DEFAULT_TICKERS_DIR,
    STATEMENT_TYPES,
)


def _walk_invalid_numbers(obj: Any, path: str = "") -> list[str]:
    """Phát hiện NaN, Infinity, -Infinity ẩn trong payload JSON."""
    issues: list[str] = []
    if isinstance(obj, float):
        if not math.isfinite(obj):
            issues.append(f"Giá trị không hợp lệ ({obj}) tại {path}")
    elif isinstance(obj, dict):
        for k, v in obj.items():
            if len(issues) >= 10:
                break
            issues.extend(_walk_invalid_numbers(v, f"{path}.{k}" if path else str(k)))
    elif isinstance(obj, list):
        for idx, v in enumerate(obj):
            if len(issues) >= 10:
                break
            issues.extend(_walk_invalid_numbers(v, f"{path}[{idx}]"))
    return issues


def _expected_latest_quarter_year() -> tuple[int, int]:
    """Ước lượng quý gần nhất đã có hạn nộp BCTC (trễ ~45 ngày sau cuối quý)."""
    now = datetime.now(timezone.utc)
    # Tháng 1-2: Q3 năm trước (Q4 thường đến cuối tháng 1-2)
    # Tháng 3-5: Q4 năm trước / Q1 năm nay
    m = now.month
    y = now.year
    if m in (1, 2):
        return (y - 1, 3)
    if m in (3, 4, 5):
        return (y - 1, 4)
    if m in (6, 7, 8):
        return (y, 1)
    if m in (9, 10, 11):
        return (y, 2)
    return (y, 3)


def _parse_quarter_str(period: str) -> tuple[int, int] | None:
    if not period or "-Q" not in period:
        return None
    try:
        y_s, q_s = period.split("-Q", 1)
        return (int(y_s), int(q_s))
    except ValueError:
        return None


def validate_ticker_payload(payload: dict[str, Any]) -> tuple[bool, list[str], list[str]]:
    """
    Kiểm tra 1 file JSON BCTC.
    Trả về: (is_valid, errors, warnings).
    """
    errors: list[str] = []
    warnings: list[str] = []

    for key in ("meta", "periods", "statements", "summary", "raw_preserved"):
        if key not in payload:
            errors.append(f"Thiếu trường bắt buộc '{key}'")
    if errors:
        return False, errors, warnings

    meta = payload.get("meta", {})
    ticker = meta.get("ticker", "UNKNOWN")
    if meta.get("unit_scale") != 1 or meta.get("currency") != "VND":
        errors.append(f"{ticker}: đơn vị chuẩn hóa không phải VND/unit_scale=1")

    invalid_nums = _walk_invalid_numbers(payload.get("statements"))
    if invalid_nums:
        errors.extend([f"{ticker}: {msg}" for msg in invalid_nums])

    periods = payload.get("periods", {})
    statements = payload.get("statements", {})

    q_periods = periods.get("quarterly", [])
    y_periods = periods.get("yearly", [])
    if not q_periods and not y_periods:
        errors.append(f"{ticker}: không có dữ liệu kỳ quý lẫn kỳ năm nào")
        return False, errors, warnings

    for ptype in ("quarterly", "yearly"):
        block = statements.get(ptype, {})
        for stype in STATEMENT_TYPES:
            if stype not in block:
                errors.append(f"{ticker}: thiếu báo cáo {ptype}.{stype}")

    # 1. Kiểm tra cân đối kế toán: |Tổng Tài sản - Tổng Nguồn vốn|
    for ptype in ("quarterly", "yearly"):
        bs_rows = {r["key"]: r for r in statements.get(ptype, {}).get("balance_sheet", [])}
        assets_row = next((bs_rows[c] for c in BALANCE_CHECK_CODES["total_assets"] if c in bs_rows), None)
        res_row = next((bs_rows[c] for c in BALANCE_CHECK_CODES["total_resources"] if c in bs_rows), None)
        liab_row = next((bs_rows[c] for c in BALANCE_CHECK_CODES["liabilities"] if c in bs_rows), None)
        eq_row = next((bs_rows[c] for c in BALANCE_CHECK_CODES["equity"] if c in bs_rows), None)

        check_periods = periods.get(ptype, [])[:4]
        for p in check_periods:
            assets = assets_row["values"].get(p) if assets_row else None
            resources = res_row["values"].get(p) if res_row else None
            if resources is None and liab_row and eq_row:
                liab = liab_row["values"].get(p)
                eq = eq_row["values"].get(p)
                if liab is not None and eq is not None:
                    resources = liab + eq
            if assets is not None and resources is not None and abs(assets) > 0:
                diff = abs(assets - resources)
                tol = max(5_000_000.0, abs(assets) * 0.005)
                if diff > tol:
                    warnings.append(
                        f"{ticker} [{p}]: Lệch CĐKT Tài sản ({assets:,.0f}) vs Nguồn vốn ({resources:,.0f}), "
                        f"chênh {diff:,.0f} VNĐ ({diff / abs(assets) * 100:.2f}%)"
                    )

            # 2. Cảnh báo nghi vấn sai đơn vị (x1.000 hoặc /1.000)
            if assets is not None and 0 < abs(assets) < 1_000_000_000:
                warnings.append(
                    f"{ticker} [{p}]: Tổng tài sản rất nhỏ ({assets:,.0f} VNĐ) — cần kiểm tra đơn vị nguồn."
                )

    # 3. Kiểm tra độ mới của quý gần nhất
    if q_periods:
        latest_q = _parse_quarter_str(q_periods[0])
        exp_yq = _expected_latest_quarter_year()
        if latest_q and latest_q < exp_yq:
            warnings.append(
                f"{ticker}: Dữ liệu quý mới nhất là {q_periods[0]}, chậm hơn mốc kỳ vọng {exp_yq[0]}-Q{exp_yq[1]}."
            )
    else:
        warnings.append(f"{ticker}: Chưa có dữ liệu báo cáo theo quý.")

    # 4. Kiểm tra tỷ lệ chỉ tiêu thiếu nhãn tiếng Việt
    total_rows = 0
    unlabelled_rows = 0
    for stype in STATEMENT_TYPES:
        for row in statements.get("yearly", {}).get(stype, []):
            total_rows += 1
            if str(row.get("label", "")).startswith("Chỉ tiêu #"):
                unlabelled_rows += 1
    if total_rows > 0 and unlabelled_rows / total_rows > 0.1:
        warnings.append(
            f"{ticker}: {unlabelled_rows}/{total_rows} chỉ tiêu chưa ánh xạ được nhãn tiếng Việt."
        )

    return len(errors) == 0, errors, warnings


def validate_directory(
    tickers_dir: Path = DEFAULT_TICKERS_DIR,
    error_report_path: Path = DEFAULT_ERROR_REPORT_PATH,
) -> dict[str, Any]:
    """Kiểm tra toàn bộ file JSON trong thư mục tickers và xuất error_report.json."""
    all_errors: dict[str, list[str]] = {}
    all_warnings: dict[str, list[str]] = {}
    valid_count = 0
    total = 0

    for path in sorted(tickers_dir.glob("*.json")):
        total += 1
        ticker = path.stem.upper()
        try:
            payload = json.loads(path.read_text(encoding="utf-8"))
        except Exception as exc:
            all_errors[ticker] = [f"Không đọc được JSON: {exc}"]
            continue

        is_valid, errs, warns = validate_ticker_payload(payload)
        if is_valid:
            valid_count += 1
        if errs:
            all_errors[ticker] = errs
        if warns:
            all_warnings[ticker] = warns

    report = {
        "checked_at": datetime.now(timezone.utc).replace(microsecond=0).isoformat().replace("+00:00", "Z"),
        "total_files": total,
        "valid_count": valid_count,
        "error_count": len(all_errors),
        "warning_ticker_count": len(all_warnings),
        "errors": all_errors,
        "warnings": all_warnings,
    }

    error_report_path.parent.mkdir(parents=True, exist_ok=True)
    error_report_path.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    return report


def main() -> None:
    parser = argparse.ArgumentParser(description="Kiểm tra chất lượng dữ liệu JSON BCTC.")
    parser.add_argument("--data-dir", type=Path, default=DEFAULT_DATA_DIR)
    parser.add_argument("--error-report", type=Path, default=None)
    args = parser.parse_args()

    tickers_dir = args.data_dir / "tickers"
    err_path = args.error_report or (args.data_dir / "error_report.json")
    report = validate_directory(tickers_dir, err_path)
    print(
        f"[validate] {report['valid_count']}/{report['total_files']} hợp lệ | "
        f"{report['error_count']} mã lỗi | {report['warning_ticker_count']} mã có cảnh báo"
    )
    if report["errors"]:
        for sym, msgs in list(report["errors"].items())[:20]:
            print(f"  ERROR {sym}: {'; '.join(msgs)}")
    if report["warnings"]:
        for sym, msgs in list(report["warnings"].items())[:20]:
            print(f"  WARN  {sym}: {'; '.join(msgs)}")


if __name__ == "__main__":
    main()

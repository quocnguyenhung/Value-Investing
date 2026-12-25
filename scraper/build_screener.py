"""
Tổng hợp bộ dữ liệu gọn nhẹ cho trang Lọc Đầu Tư Giá Trị (data/value_screener.json).
Chứa các chỉ tiêu năm cốt lõi (TT200) theo đơn vị Triệu VNĐ + vốn hóa lịch sử
để trình duyệt tự tính động toàn bộ 13 tiêu chí ở mọi kỳ hạn từ 1 đến 10 năm.
"""

from __future__ import annotations

import argparse
import json
import math
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from config import (
    DEFAULT_DATA_DIR,
    DEFAULT_MARKET_CAPS_PATH,
    DEFAULT_SCREENER_PATH,
)


def _to_million(val: Any) -> int | None:
    if val is None or isinstance(val, bool):
        return None
    try:
        num = float(val)
    except (TypeError, ValueError):
        return None
    if not math.isfinite(num):
        return None
    return int(round(num / 1e6))


def _row_map(rows: list[dict[str, Any]]) -> dict[str, dict[str, Any]]:
    return {str(r["key"]): r.get("values", {}) for r in rows}


def _pick(
    rmap: dict[str, dict[str, Any]],
    period: str,
    codes: tuple[str, ...],
) -> float | None:
    for code in codes:
        val = rmap.get(code, {}).get(period)
        if val is not None:
            try:
                num = float(val)
                if math.isfinite(num):
                    return num
            except (TypeError, ValueError):
                continue
    return None


def _sum_optional(vals: list[float | None]) -> float | None:
    present = [v for v in vals if v is not None]
    if not present:
        return None
    return sum(present)


def _extract_ticker_entry(
    payload: dict[str, Any],
    market_caps_map: dict[str, dict[str, int]],
) -> dict[str, Any] | None:
    meta = payload.get("meta") or {}
    ticker = str(meta.get("ticker") or "").upper().strip()
    if not ticker:
        return None

    yearly_periods = [str(y) for y in (payload.get("periods", {}).get("yearly") or [])]
    yearly_stmts = payload.get("statements", {}).get("yearly") or {}
    bs = _row_map(yearly_stmts.get("balance_sheet") or [])
    ins = _row_map(yearly_stmts.get("income_statement") or [])
    cf = _row_map(yearly_stmts.get("cash_flow") or [])

    # Giữ tối đa 11 năm gần nhất (10 năm phân tích + 1 năm đầu kỳ cho bình quân)
    years = yearly_periods[:11]

    fields: dict[str, list[int | None]] = {
        # CĐKT / Báo cáo tình hình tài chính (TT99/2025 & TT200/2014)
        "c": [],     # Mã 110 (11100): Tiền & tương đương tiền
        "htm": [],   # Mã 123 ròng (412320 + min(0, 11457) theo TT99): ĐT giữ đến ngày đáo hạn NH
        "ar": [],    # Mã 131 (11310): Phải thu ngắn hạn của khách hàng
        "inv": [],   # Mã 140 (11400): Hàng tồn kho
        "intg": [],  # Mã 227 (12270): Tài sản cố định vô hình
        "gw": [],    # Mã 269 (12690 / 412541): Lợi thế thương mại
        "sd": [],    # Mã 321 TT99 / 320 TT200 (13110): Vay và nợ ngắn hạn
        "ld": [],    # Mã 339 TT99 / 338 TT200 (13340): Vay và nợ dài hạn
        "adv": [],   # Mã 312 (13130): Người mua trả tiền trước ngắn hạn (ngoại lệ BĐS/XD)
        "eq": [],    # Mã 400 (14000): Vốn chủ sở hữu
        "nci": [],   # Mã 429 (14240): Lợi ích cổ đông không kiểm soát
        "ta": [],    # Mã 270 (12700): Tổng tài sản
        # KQKD (TT99/2025 & TT200/2014)
        "rev": [],   # Mã 10 (21001 / 21000): Doanh thu thuần
        "cogs": [],  # Mã 11 (22100): Giá vốn hàng bán (vòng quay HTK cho bán lẻ)
        "gp": [],    # Mã 20 (23100): Lợi nhuận gộp
        "fin": [],   # Mã 21 (21500): Doanh thu hoạt động tài chính
        "int": [],   # Mã 24 TT99 / 23 TT200 (22510): Chi phí lãi vay / đi vay
        "sga": [],   # Mã 25+26 (22110 + 22200): Chi phí bán hàng + QLDN
        "oth": [],   # Mã 40 (23900) + Lãi/lỗ bán BĐSĐT TT99 (24000): Lợi nhuận khác/bất thường
        "ebt": [],   # Mã 50 (23800): Tổng lợi nhuận kế toán trước thuế
        "tax": [],   # Mã 51+52 (22070 hoặc 22051+22052): Chi phí thuế TNDN
        "np": [],    # Mã 60 (23003): Lợi nhuận sau thuế TNDN
        "npm": [],   # Mã 61 (23000 / 23003): LNST cổ đông công ty mẹ
        # LCTT (TT200)
        "dep": [],   # Mã 02 (22230): Khấu hao TSCĐ
        "wc": [],    # Tổng 31130+31140+31150+31160: Ảnh hưởng thay đổi vốn lưu động lên dòng tiền
        "cfo": [],   # Mã 20 (32000): Lưu chuyển tiền thuần từ HĐKD
        "cap": [],   # |Mã 21| (32100): Chi mua sắm TSCĐ (giá trị dương)
        "div": [],   # |Mã 36| (33600): Cổ tức tiền mặt đã trả (giá trị dương)
    }

    for idx_y, y in enumerate(years):
        # CĐKT / Báo cáo tình hình tài chính
        fields["c"].append(_to_million(_pick(bs, y, ("11100",))))
        # TT99/2025 tách riêng Dự phòng HTM ngắn hạn (11457, số âm) khỏi HTM gộp (412320) -> phải tính ròng
        htm_gross = _pick(bs, y, ("412320",))
        htm_prov = _pick(bs, y, ("11457",))
        if htm_gross is None:
            fields["htm"].append(None)
        else:
            htm_net = max(0.0, htm_gross + min(0.0, htm_prov or 0.0))
            fields["htm"].append(_to_million(htm_net))
        fields["ar"].append(_to_million(_pick(bs, y, ("11310",))))
        fields["inv"].append(_to_million(_pick(bs, y, ("11400",))))
        fields["intg"].append(_to_million(_pick(bs, y, ("12270",))))
        gw_cur = _pick(bs, y, ("12690",))
        gw_old = _pick(bs, y, ("412541",))
        gw_val = gw_cur if (gw_cur is not None and gw_cur != 0) else (gw_old if gw_old is not None else gw_cur)
        # TT99/2025 trên VNDirect (từ 2026): một số DN hợp nhất dồn Goodwill từ 12690 sang 12680 (TSDH khác)
        if y.isdigit() and int(y) >= 2026 and (gw_val is None or gw_val == 0) and idx_y + 1 < len(years):
            prev_y = years[idx_y + 1]
            prev_gw = _pick(bs, prev_y, ("12690",)) or 0.0
            prev_oth_lta = _pick(bs, prev_y, ("12680",)) or 0.0
            cur_oth_lta = _pick(bs, y, ("12680",)) or 0.0
            if prev_gw > 0 and prev_oth_lta == 0 and cur_oth_lta > 0:
                gw_val = cur_oth_lta
        fields["gw"].append(_to_million(gw_val))
        fields["sd"].append(_to_million(_pick(bs, y, ("13110",))))
        fields["ld"].append(_to_million(_pick(bs, y, ("13340",))))
        fields["adv"].append(_to_million(_pick(bs, y, ("13130",))))
        fields["eq"].append(_to_million(_pick(bs, y, ("14000",))))
        fields["nci"].append(_to_million(_pick(bs, y, ("14240", "15000"))))
        fields["ta"].append(_to_million(_pick(bs, y, ("12700",))))

        # KQKD
        fields["rev"].append(_to_million(_pick(ins, y, ("21001", "21000"))))
        fields["cogs"].append(_to_million(_pick(ins, y, ("22100",))))
        fields["gp"].append(_to_million(_pick(ins, y, ("23100",))))
        fields["fin"].append(_to_million(_pick(ins, y, ("21500",))))
        fields["int"].append(_to_million(_pick(ins, y, ("22510",))))
        sell = _pick(ins, y, ("22110",))
        adm = _pick(ins, y, ("22200",))
        fields["sga"].append(_to_million(_sum_optional([sell, adm])))
        # Bao gồm Lãi/lỗ bán thanh lý BĐS đầu tư (24000 - dòng mới TT99/2025) vào lợi nhuận bất thường
        oth_val = _sum_optional([_pick(ins, y, ("23900",)), _pick(ins, y, ("24000",))])
        fields["oth"].append(_to_million(oth_val))
        fields["ebt"].append(_to_million(_pick(ins, y, ("23800",))))
        tax = _pick(ins, y, ("22070",))
        if tax is None:
            tax = _sum_optional([_pick(ins, y, ("22051",)), _pick(ins, y, ("22052",))])
        fields["tax"].append(_to_million(tax))
        fields["np"].append(_to_million(_pick(ins, y, ("23003",))))
        fields["npm"].append(_to_million(_pick(ins, y, ("23000", "23003"))))

        # LCTT
        fields["dep"].append(_to_million(_pick(cf, y, ("22230",))))
        wc_delta = _sum_optional(
            [
                _pick(cf, y, ("31130",)),
                _pick(cf, y, ("31140",)),
                _pick(cf, y, ("31150",)),
                _pick(cf, y, ("31160",)),
            ]
        )
        fields["wc"].append(_to_million(wc_delta))
        fields["cfo"].append(_to_million(_pick(cf, y, ("32000",))))

        raw_cap = _pick(cf, y, ("32100",))
        if raw_cap is None:
            fields["cap"].append(None)
        else:
            # Trên LCTT chi mua sắm TSCĐ mang dấu âm -> lấy độ lớn chi ròng dương
            fields["cap"].append(_to_million(max(0.0, -raw_cap)))

        raw_div = _pick(cf, y, ("33600",))
        if raw_div is None:
            fields["div"].append(None)
        else:
            fields["div"].append(_to_million(max(0.0, -raw_div)))

    mc = market_caps_map.get(ticker) or {}

    return {
        "t": ticker,
        "n": meta.get("short_name") or meta.get("name") or ticker,
        "fn": meta.get("name") or ticker,
        "ex": meta.get("exchange") or "",
        "ind": meta.get("industry") or "Khác",
        "indd": meta.get("industry_detail") or "",
        "icb": meta.get("icb_code") or "",
        "ct": meta.get("company_type") or "corp",
        "y": [int(yr) for yr in years if yr.isdigit()],
        "f": fields,
        "mc": mc,
    }


def build_value_screener(
    data_dir: Path = DEFAULT_DATA_DIR,
    output_path: Path | None = None,
    market_caps_path: Path | None = None,
) -> dict[str, Any]:
    """Tạo file data/value_screener.json từ toàn bộ data/tickers/*.json và market_caps.json."""
    tickers_dir = data_dir / "tickers"
    out = output_path or (data_dir / DEFAULT_SCREENER_PATH.name)
    mc_path = market_caps_path or (data_dir / DEFAULT_MARKET_CAPS_PATH.name)

    market_caps_map: dict[str, dict[str, int]] = {}
    market_cap_date: str | None = None
    if mc_path.exists():
        try:
            mc_raw = json.loads(mc_path.read_text(encoding="utf-8"))
            market_caps_map = mc_raw.get("tickers") or {}
            market_cap_date = mc_raw.get("latest_date")
        except Exception:
            market_caps_map = {}

    items: list[dict[str, Any]] = []
    max_years = 0
    corp_count = 0

    for path in sorted(tickers_dir.glob("*.json")):
        try:
            payload = json.loads(path.read_text(encoding="utf-8"))
        except Exception:
            continue
        entry = _extract_ticker_entry(payload, market_caps_map)
        if not entry or not entry["y"]:
            continue
        if entry["ct"] == "corp":
            corp_count += 1
        max_years = max(max_years, len(entry["y"]))
        items.append(entry)

    now_iso = datetime.now(timezone.utc).replace(microsecond=0).isoformat().replace("+00:00", "Z")
    screener_payload = {
        "generated_at": now_iso,
        "market_cap_date": market_cap_date,
        "unit": "million_vnd",
        "total_tickers": len(items),
        "corp_count": corp_count,
        "max_years_available": max_years,
        "items": items,
    }

    out.parent.mkdir(parents=True, exist_ok=True)
    tmp = out.with_suffix(".json.tmp")
    tmp.write_text(json.dumps(screener_payload, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    tmp.replace(out)

    return screener_payload


def main() -> None:
    parser = argparse.ArgumentParser(description="Tạo file data/value_screener.json cho trang Lọc Đầu Tư Giá Trị.")
    parser.add_argument("--data-dir", type=Path, default=DEFAULT_DATA_DIR)
    parser.add_argument("--output", type=Path, default=None)
    parser.add_argument("--market-caps", type=Path, default=None)
    args = parser.parse_args()

    res = build_value_screener(
        data_dir=args.data_dir,
        output_path=args.output,
        market_caps_path=args.market_caps,
    )
    out = args.output or (args.data_dir / DEFAULT_SCREENER_PATH.name)
    print(
        f"[build_screener] Đã xuất {res['total_tickers']} mã ({res['corp_count']} DN phi tài chính, "
        f"tối đa {res['max_years_available']} năm) -> {out} ({out.stat().st_size / 1024:.1f} KB)"
    )


if __name__ == "__main__":
    main()

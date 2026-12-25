"""
Tổng hợp bộ dữ liệu định giá toàn thị trường (data/valuation_data.json) cho trang /valuation.
Tuân thủ 2 nguyên tắc chuẩn 2026:
1) Cập nhật ánh xạ Thông tư 99/2025/TT-BTC (Báo cáo tình hình tài chính, Vay NH 321/320,
   Vay DH 339/338, Chi phí đi vay 24/23, Dự phòng HTM NH 11457, Lãi/lỗ bán BĐSĐT 24000, NCI 429).
2) Bảng CĐKT/THTC lấy điểm cuối kỳ gần nhất (VD: 2026-Q3); KQKD & LCTT lấy TTM (cộng dồn 4 quý gần nhất),
   tự động dự phòng năm tài chính gần nhất nếu DN thiếu báo cáo quý; kết hợp thị giá & số CP đang lưu hành (N).
"""

from __future__ import annotations

import argparse
import json
import math
import statistics
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from config import (
    DEFAULT_DATA_DIR,
    DEFAULT_MARKET_CAPS_PATH,
    DEFAULT_VALUATION_PATH,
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


def _sum_opt(vals: list[float | None]) -> float | None:
    present = [v for v in vals if v is not None]
    if not present:
        return None
    return sum(present)


def _parse_q(period: str) -> tuple[int, int] | None:
    if "-Q" not in period:
        return None
    try:
        y_s, q_s = period.split("-Q", 1)
        return int(y_s), int(q_s)
    except ValueError:
        return None


def _is_consecutive_4q(q4: list[str]) -> bool:
    """Kiểm tra 4 kỳ quý (đã xếp mới nhất -> cũ nhất) có liên tiếp nhau hay không."""
    if len(q4) != 4:
        return False
    parsed = [_parse_q(p) for p in q4]
    if any(x is None for x in parsed):
        return False
    # Chuyển về chỉ số quý tuyến tính y*4 + (q-1)
    idxs = [x[0] * 4 + (x[1] - 1) for x in parsed if x is not None]
    return all(idxs[i] - idxs[i + 1] == 1 for i in range(3))


def _sum_periods(
    rmap: dict[str, dict[str, Any]],
    periods: list[str],
    codes: tuple[str, ...],
    require_all: bool = False,
) -> float | None:
    vals: list[float] = []
    for p in periods:
        v = _pick(rmap, p, codes)
        if v is None:
            if require_all:
                return None
            continue
        vals.append(v)
    if not vals:
        return None
    return sum(vals)


def _safe_median(vals: list[float], lo: float, hi: float) -> float | None:
    clean = [v for v in vals if math.isfinite(v) and lo <= v <= hi]
    if not clean:
        return None
    return round(float(statistics.median(clean)), 2)


def _cagr(end_val: float | None, start_val: float | None, years: int) -> float | None:
    if end_val is None or start_val is None or years <= 0:
        return None
    if end_val <= 0 or start_val <= 0:
        return None
    ratio = end_val / start_val
    rate = (ratio ** (1.0 / years) - 1.0) * 100.0
    if not math.isfinite(rate):
        return None
    return round(max(-80.0, min(150.0, rate)), 1)


def _extract_valuation_entry(
    payload: dict[str, Any],
    mc_tickers: dict[str, dict[str, int]],
    prices_map: dict[str, int],
    shares_map: dict[str, int],
) -> dict[str, Any] | None:
    meta = payload.get("meta") or {}
    ticker = str(meta.get("ticker") or "").upper().strip()
    if not ticker:
        return None

    ctype = str(meta.get("company_type") or "corp")
    q_periods = [str(p) for p in (payload.get("periods", {}).get("quarterly") or [])]
    y_periods = [str(p) for p in (payload.get("periods", {}).get("yearly") or [])]
    if not q_periods and not y_periods:
        return None

    q_stmts = payload.get("statements", {}).get("quarterly") or {}
    y_stmts = payload.get("statements", {}).get("yearly") or {}

    q_bs = _row_map(q_stmts.get("balance_sheet") or [])
    q_is = _row_map(q_stmts.get("income_statement") or [])
    q_cf = _row_map(q_stmts.get("cash_flow") or [])

    y_bs = _row_map(y_stmts.get("balance_sheet") or [])
    y_is = _row_map(y_stmts.get("income_statement") or [])
    y_cf = _row_map(y_stmts.get("cash_flow") or [])

    # 1. Chọn kỳ Báo cáo tình hình tài chính (BS) mới nhất (ưu tiên quý gần nhất)
    bs_period: str | None = None
    bs_map = q_bs
    bs_is_quarterly = False
    for qp in q_periods:
        if _pick(q_bs, qp, ("14000", "12700")) is not None:
            bs_period = qp
            bs_map = q_bs
            bs_is_quarterly = True
            break
    if bs_period is None and y_periods:
        for yp in y_periods:
            if _pick(y_bs, yp, ("14000", "12700")) is not None:
                bs_period = yp
                bs_map = y_bs
                bs_is_quarterly = False
                break
    if bs_period is None:
        return None

    is_tt99 = bs_period >= "2026" and ctype == "corp"

    # Rút các chỉ tiêu điểm thời gian (triệu VNĐ)
    c_val = _pick(bs_map, bs_period, ("11100",))
    htm_gross = _pick(bs_map, bs_period, ("412320",))
    htm_prov = _pick(bs_map, bs_period, ("11457",))
    htm_net = None if htm_gross is None else max(0.0, htm_gross + min(0.0, htm_prov or 0.0))

    gw_val = _pick(bs_map, bs_period, ("12690", "412541"))
    gw_reclassified = False
    if is_tt99 and (gw_val is None or gw_val == 0):
        # Kiểm tra xem Goodwill có bị chuyển sang 12680 (TSDH khác) trong BCTC 2026 trên VNDirect không
        ref_25 = "2025-Q4" if bs_is_quarterly else "2025"
        prev_gw = _pick(bs_map, ref_25, ("12690",)) or 0.0
        prev_oth = _pick(bs_map, ref_25, ("12680",)) or 0.0
        cur_oth = _pick(bs_map, bs_period, ("12680",)) or 0.0
        if prev_gw > 0 and prev_oth == 0 and cur_oth > 0:
            gw_val = cur_oth
            gw_reclassified = True

    bs_out = {
        "p": bs_period,
        "tt99": is_tt99,
        "c": _to_million(c_val),
        "htm": _to_million(htm_net),
        "htmProv": _to_million(htm_prov) if (htm_prov is not None and htm_prov < 0) else None,
        "ca": _to_million(_pick(bs_map, bs_period, ("11000",))),
        "inv": _to_million(_pick(bs_map, bs_period, ("11400",))),
        "ip": _to_million(_pick(bs_map, bs_period, ("12400",))),
        "cip": _to_million(_pick(bs_map, bs_period, ("12460",))),
        "assoc": _to_million(_pick(bs_map, bs_period, ("12520",))),
        "ta": _to_million(_pick(bs_map, bs_period, ("12700",))),
        "tl": _to_million(_pick(bs_map, bs_period, ("13000",))),
        "sd": _to_million(_pick(bs_map, bs_period, ("13110",))),
        "ld": _to_million(_pick(bs_map, bs_period, ("13340",))),
        "eq": _to_million(_pick(bs_map, bs_period, ("14000",))),
        "pref": _to_million(_pick(bs_map, bs_period, ("14145", "13346"))),
        "treas": _to_million(_pick(bs_map, bs_period, ("14140",))),
        "nci": _to_million(_pick(bs_map, bs_period, ("14240", "15000"))),
        "gw": _to_million(gw_val),
        "gwNote": gw_reclassified,
    }

    # 2. Chọn kỳ TTM (4 quý liên tiếp gần nhất) cho KQKD & LCTT, fallback sang năm gần nhất nếu thiếu
    q4 = q_periods[:4]
    has_valid_q4 = _is_consecutive_4q(q4)
    rev_codes = (
        ("421701", "421900")
        if ctype == "bank"
        else ("21000", "21001")
        if ctype == "sec"
        else ("21440", "21400", "21001")
        if ctype == "ins"
        else ("21001", "21000")
    )
    div_codes = ("600142", "33600") if ctype == "ins" else ("33600", "600142")

    use_is_ttm = has_valid_q4 and _sum_periods(q_is, q4, ("23000", "23003"), require_all=True) is not None
    is_src_periods = q4 if use_is_ttm else (y_periods[:1] if y_periods else [])
    is_src_map = q_is if use_is_ttm else y_is
    is_label = f"TTM ({q4[-1]}–{q4[0]})" if use_is_ttm else (f"Năm {y_periods[0]}" if y_periods else "—")

    use_cf_ttm = has_valid_q4 and _sum_periods(q_cf, q4, ("32000",), require_all=True) is not None
    cf_src_periods = q4 if use_cf_ttm else (y_periods[:1] if y_periods else [])
    cf_src_map = q_cf if use_cf_ttm else y_cf
    cf_label = f"TTM ({q4[-1]}–{q4[0]})" if use_cf_ttm else (f"Năm {y_periods[0]}" if y_periods else "—")

    rev_ttm = _sum_periods(is_src_map, is_src_periods, rev_codes)
    gp_ttm = _sum_periods(is_src_map, is_src_periods, ("23100",))
    fin_ttm = _sum_periods(is_src_map, is_src_periods, ("21500",))
    int_ttm = _sum_periods(is_src_map, is_src_periods, ("22510",))
    oth_239 = _sum_periods(is_src_map, is_src_periods, ("23900",))
    oth_240 = _sum_periods(is_src_map, is_src_periods, ("24000",))
    oth_ttm = _sum_opt([oth_239, oth_240])
    ebt_ttm = _sum_periods(is_src_map, is_src_periods, ("23800",))
    tax_ttm = _sum_periods(is_src_map, is_src_periods, ("22070",))
    if tax_ttm is None:
        tax_ttm = _sum_opt(
            [
                _sum_periods(is_src_map, is_src_periods, ("22051",)),
                _sum_periods(is_src_map, is_src_periods, ("22052",)),
            ]
        )
    np_ttm = _sum_periods(is_src_map, is_src_periods, ("23003",))
    npm_ttm = _sum_periods(is_src_map, is_src_periods, ("23000", "23003"))

    dep_ttm = _sum_periods(cf_src_map, cf_src_periods, ("22230",))
    wc_ttm = _sum_opt(
        [
            _sum_periods(cf_src_map, cf_src_periods, ("31130",)),
            _sum_periods(cf_src_map, cf_src_periods, ("31140",)),
            _sum_periods(cf_src_map, cf_src_periods, ("31150",)),
            _sum_periods(cf_src_map, cf_src_periods, ("31160",)),
        ]
    )
    cfo_ttm = _sum_periods(cf_src_map, cf_src_periods, ("32000",))
    raw_cap_ttm = _sum_periods(cf_src_map, cf_src_periods, ("32100",))
    cap_ttm = None if raw_cap_ttm is None else max(0.0, -raw_cap_ttm)
    raw_div_ttm = _sum_periods(cf_src_map, cf_src_periods, div_codes)
    div_ttm = None if raw_div_ttm is None else max(0.0, -raw_div_ttm)

    ttm_out = {
        "isLbl": is_label,
        "cfLbl": cf_label,
        "isQ": use_is_ttm,
        "cfQ": use_cf_ttm,
        "rev": _to_million(rev_ttm),
        "gp": _to_million(gp_ttm),
        "fin": _to_million(fin_ttm),
        "int": _to_million(int_ttm),
        "oth": _to_million(oth_ttm),
        "ebt": _to_million(ebt_ttm),
        "tax": _to_million(tax_ttm),
        "np": _to_million(np_ttm),
        "npm": _to_million(npm_ttm),
        "dep": _to_million(dep_ttm),
        "wc": _to_million(wc_ttm),
        "cfo": _to_million(cfo_ttm),
        "cap": _to_million(cap_ttm),
        "div": _to_million(div_ttm),
    }

    # 3. Các mốc lịch sử (5–8 năm) phục vụ so sánh P/E, P/B, EV/EBITDA, EV/EBIT lịch sử, ROE 5N, Cổ tức TB 3N
    mc_hist = mc_tickers.get(ticker) or {}
    pe_hist: list[float] = []
    pb_hist: list[float] = []
    ev_ebitda_hist: list[float] = []
    ev_ebit_hist: list[float] = []
    roe_vals_5y: list[float] = []
    div_vals_3y: list[float] = []
    loss_yrs_3 = 0

    for idx, yr in enumerate(y_periods[:8]):
        npm_y = _pick(y_is, yr, ("23000", "23003"))
        eq_y = _pick(y_bs, yr, ("14000",))
        nci_y = _pick(y_bs, yr, ("14240", "15000")) or 0.0
        eq_p_y = (eq_y - nci_y) if eq_y is not None else None

        if idx < 3:
            if npm_y is not None and npm_y < 0:
                loss_yrs_3 += 1
            raw_div_y = _pick(y_cf, yr, div_codes)
            if raw_div_y is not None:
                div_vals_3y.append(max(0.0, -raw_div_y))

        if idx < 5 and npm_y is not None and eq_p_y is not None and eq_p_y > 0:
            prev_eq = _pick(y_bs, y_periods[idx + 1], ("14000",)) if idx + 1 < len(y_periods) else eq_y
            prev_nci = (
                (_pick(y_bs, y_periods[idx + 1], ("14240", "15000")) or 0.0)
                if idx + 1 < len(y_periods)
                else nci_y
            )
            prev_eq_p = (prev_eq - prev_nci) if prev_eq is not None else eq_p_y
            avg_eq_p = (eq_p_y + prev_eq_p) / 2.0
            if avg_eq_p > 0:
                roe_vals_5y.append((npm_y / avg_eq_p) * 100.0)

        mc_y_m = mc_hist.get(yr)
        if mc_y_m and mc_y_m > 0:
            mc_y = mc_y_m * 1e6
            if npm_y is not None and npm_y > 0:
                pe_hist.append(mc_y / npm_y)
            if eq_p_y is not None and eq_p_y > 0:
                pb_hist.append(mc_y / eq_p_y)
            if ctype == "corp":
                sd_y = _pick(y_bs, yr, ("13110",)) or 0.0
                ld_y = _pick(y_bs, yr, ("13340",)) or 0.0
                c_y = _pick(y_bs, yr, ("11100",)) or 0.0
                htm_g_y = _pick(y_bs, yr, ("412320",)) or 0.0
                htm_p_y = _pick(y_bs, yr, ("11457",)) or 0.0
                htm_y = max(0.0, htm_g_y + min(0.0, htm_p_y))
                ev_y = mc_y + sd_y + ld_y + nci_y - c_y - htm_y
                ebt_y = _pick(y_is, yr, ("23800",))
                int_y = _pick(y_is, yr, ("22510",)) or 0.0
                dep_y = _pick(y_cf, yr, ("22230",)) or 0.0
                if ev_y > 0 and ebt_y is not None:
                    ebit_y = ebt_y + max(0.0, int_y)
                    ebitda_y = ebit_y + max(0.0, dep_y)
                    if ebit_y > 0:
                        ev_ebit_hist.append(ev_y / ebit_y)
                    if ebitda_y > 0:
                        ev_ebitda_hist.append(ev_y / ebitda_y)

    div_3y_avg = (sum(div_vals_3y) / len(div_vals_3y)) if div_vals_3y else None
    div_last_y_raw = _pick(y_cf, y_periods[0], div_codes) if y_periods else None
    div_last_y = None if div_last_y_raw is None else max(0.0, -div_last_y_raw)
    roe_5y_avg = round(sum(roe_vals_5y) / len(roe_vals_5y), 1) if roe_vals_5y else None

    # CAGR 5 năm (hoặc tối đa hiện có đến 5 năm)
    span_idx = min(5, len(y_periods) - 1) if len(y_periods) >= 2 else 0
    rev_cagr_5y = (
        _cagr(_pick(y_is, y_periods[0], rev_codes), _pick(y_is, y_periods[span_idx], rev_codes), span_idx)
        if span_idx > 0
        else None
    )
    npm_cagr_5y = (
        _cagr(_pick(y_is, y_periods[0], ("23000", "23003")), _pick(y_is, y_periods[span_idx], ("23000", "23003")), span_idx)
        if span_idx > 0
        else None
    )

    # 4. Dữ liệu thị trường mới nhất (Giá VNĐ, Số CP lưu hành N, Vốn hóa triệu VNĐ)
    price_vnd = prices_map.get(ticker)
    shares_n = shares_map.get(ticker)
    mc_latest_m = mc_hist.get("latest")
    if not mc_latest_m and price_vnd and shares_n:
        mc_latest_m = int(round((price_vnd * shares_n) / 1e6))
    if not shares_n and mc_latest_m and price_vnd and price_vnd > 0:
        shares_n = int(round((mc_latest_m * 1e6) / price_vnd))
    if not price_vnd and mc_latest_m and shares_n and shares_n > 0:
        price_vnd = int(round((mc_latest_m * 1e6) / shares_n))

    hist_out = {
        "div3y": _to_million(div_3y_avg),
        "divLY": _to_million(div_last_y),
        "roe5y": roe_5y_avg,
        "gYrs": span_idx,
        "revG5": rev_cagr_5y,
        "npmG5": npm_cagr_5y,
        "peMed": _safe_median(pe_hist, 2.0, 60.0),
        "pbMed": _safe_median(pb_hist, 0.2, 15.0),
        "evEbitdaMed": _safe_median(ev_ebitda_hist, 1.5, 40.0),
        "evEbitMed": _safe_median(ev_ebit_hist, 2.0, 50.0),
        "loss3": loss_yrs_3,
    }

    return {
        "t": ticker,
        "n": meta.get("short_name") or meta.get("name") or ticker,
        "fn": meta.get("name") or ticker,
        "ex": meta.get("exchange") or "",
        "ind": meta.get("industry") or "Khác",
        "indd": meta.get("industry_detail") or "",
        "icb": meta.get("icb_code") or "",
        "ct": ctype,
        "p": price_vnd,
        "sh": shares_n,
        "mc": mc_latest_m,
        "bs": bs_out,
        "ttm": ttm_out,
        "h": hist_out,
    }


def _compute_industry_benchmarks(items: list[dict[str, Any]]) -> dict[str, dict[str, float | int | None]]:
    """Tính trung vị bội số thị trường hiện tại (P/E, P/B, EV/EBITDA, EV/EBIT, ROE) theo từng ngành ICB."""
    buckets: dict[str, dict[str, list[float]]] = {}

    for item in items:
        ind = item["ind"]
        mc_m = item.get("mc")
        if not mc_m or mc_m <= 0:
            continue
        bs = item["bs"]
        ttm = item["ttm"]
        b = buckets.setdefault(
            ind, {"pe": [], "pb": [], "evEbitda": [], "evEbit": [], "roe": []}
        )

        npm = ttm.get("npm")
        eq = bs.get("eq")
        nci = bs.get("nci") or 0
        eq_p = (eq - nci) if eq is not None else None

        if npm and npm > 0:
            b["pe"].append(mc_m / npm)
        if eq_p and eq_p > 0:
            b["pb"].append(mc_m / eq_p)
            if npm is not None:
                b["roe"].append((npm / eq_p) * 100.0)

        if item["ct"] == "corp":
            sd = bs.get("sd") or 0
            ld = bs.get("ld") or 0
            c = bs.get("c") or 0
            htm = bs.get("htm") or 0
            ev = mc_m + sd + ld + nci - c - htm
            ebt = ttm.get("ebt")
            intr = max(0, ttm.get("int") or 0)
            dep = max(0, ttm.get("dep") or 0)
            if ev > 0 and ebt is not None:
                ebit = ebt + intr
                ebitda = ebit + dep
                if ebit > 0:
                    b["evEbit"].append(ev / ebit)
                if ebitda > 0:
                    b["evEbitda"].append(ev / ebitda)

    out: dict[str, dict[str, float | int | None]] = {}
    for ind, b in sorted(buckets.items()):
        out[ind] = {
            "count": max(len(b["pe"]), len(b["pb"])),
            "pe": _safe_median(b["pe"], 2.0, 50.0),
            "pb": _safe_median(b["pb"], 0.2, 12.0),
            "evEbitda": _safe_median(b["evEbitda"], 1.5, 35.0),
            "evEbit": _safe_median(b["evEbit"], 2.0, 45.0),
            "roe": _safe_median(b["roe"], -50.0, 80.0),
        }
    return out


def build_valuation_dataset(
    data_dir: Path = DEFAULT_DATA_DIR,
    output_path: Path | None = None,
    market_caps_path: Path | None = None,
) -> dict[str, Any]:
    """Tạo file data/valuation_data.json từ toàn bộ data/tickers/*.json và data/market_caps.json."""
    tickers_dir = data_dir / "tickers"
    out = output_path or (data_dir / DEFAULT_VALUATION_PATH.name)
    mc_path = market_caps_path or (data_dir / DEFAULT_MARKET_CAPS_PATH.name)

    mc_tickers: dict[str, dict[str, int]] = {}
    prices_map: dict[str, int] = {}
    shares_map: dict[str, int] = {}
    price_date: str | None = None

    if mc_path.exists():
        try:
            mc_raw = json.loads(mc_path.read_text(encoding="utf-8"))
            mc_tickers = mc_raw.get("tickers") or {}
            prices_map = mc_raw.get("prices") or {}
            shares_map = mc_raw.get("shares") or {}
            price_date = mc_raw.get("price_date") or mc_raw.get("latest_date")
        except Exception:
            pass

    items: list[dict[str, Any]] = []
    priced_count = 0
    tt99_count = 0

    for path in sorted(tickers_dir.glob("*.json")):
        try:
            payload = json.loads(path.read_text(encoding="utf-8"))
        except Exception:
            continue
        entry = _extract_valuation_entry(payload, mc_tickers, prices_map, shares_map)
        if not entry:
            continue
        if entry["p"] and entry["sh"]:
            priced_count += 1
        if entry["bs"]["tt99"]:
            tt99_count += 1
        items.append(entry)

    ind_benchmarks = _compute_industry_benchmarks(items)
    now_iso = datetime.now(timezone.utc).replace(microsecond=0).isoformat().replace("+00:00", "Z")

    result = {
        "generated_at": now_iso,
        "price_date": price_date,
        "unit": "million_vnd",
        "price_unit": "vnd",
        "total_tickers": len(items),
        "priced_count": priced_count,
        "tt99_count": tt99_count,
        "indBenchmarks": ind_benchmarks,
        "items": items,
    }

    out.parent.mkdir(parents=True, exist_ok=True)
    tmp = out.with_suffix(".json.tmp")
    tmp.write_text(json.dumps(result, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    tmp.replace(out)

    return result


def main() -> None:
    parser = argparse.ArgumentParser(description="Tạo data/valuation_data.json cho trang Định Giá Cổ Phiếu.")
    parser.add_argument("--data-dir", type=Path, default=DEFAULT_DATA_DIR)
    parser.add_argument("--output", type=Path, default=None)
    parser.add_argument("--market-caps", type=Path, default=None)
    args = parser.parse_args()

    res = build_valuation_dataset(
        data_dir=args.data_dir,
        output_path=args.output,
        market_caps_path=args.market_caps,
    )
    out = args.output or (args.data_dir / DEFAULT_VALUATION_PATH.name)
    print(
        f"[build_valuation] Đã xuất {res['total_tickers']} mã "
        f"({res['priced_count']} mã có thị giá + số CP, {res['tt99_count']} mã BCTC 2026 TT99) "
        f"-> {out} ({out.stat().st_size / 1024:.1f} KB)"
    )


if __name__ == "__main__":
    main()

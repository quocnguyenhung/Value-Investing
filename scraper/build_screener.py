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


def _parse_q(period: str) -> tuple[int, int] | None:
    if "-Q" not in period:
        return None
    try:
        y_s, q_s = period.split("-Q", 1)
        return int(y_s), int(q_s)
    except ValueError:
        return None


def _is_consecutive_4q(q4: list[str]) -> bool:
    if len(q4) != 4:
        return False
    parsed = [_parse_q(p) for p in q4]
    if any(x is None for x in parsed):
        return False
    idxs = [x[0] * 4 + (x[1] - 1) for x in parsed if x is not None]
    return all(idxs[i] - idxs[i + 1] == 1 for i in range(3))


def _sum_periods(
    rmap: dict[str, dict[str, Any]],
    periods: list[str],
    codes: tuple[str, ...],
    require_all: bool = False,
    y_rmap: dict[str, dict[str, Any]] | None = None,
    ytd_fix_year: str | None = None,
) -> float | None:
    vals: list[float] = []
    for p in periods:
        if ytd_fix_year and y_rmap is not None and p == f"{ytd_fix_year}-Q4":
            fy_v = _pick(y_rmap, ytd_fix_year, codes)
            q123 = [_pick(rmap, f"{ytd_fix_year}-Q{q}", codes) for q in (1, 2, 3)]
            if fy_v is not None and all(x is not None for x in q123):
                v: float | None = fy_v - sum(x for x in q123 if x is not None)
            else:
                v = _pick(rmap, p, codes)
        else:
            v = _pick(rmap, p, codes)
        if v is None:
            if require_all:
                return None
            continue
        vals.append(v)
    if not vals:
        return None
    return sum(vals)


def _detect_ytd_q4_year(
    q_map: dict[str, dict[str, Any]],
    y_map: dict[str, dict[str, Any]],
    q_periods: list[str],
    y_periods: list[str],
    anchor_codes: tuple[str, ...],
) -> str | None:
    if len(q_periods) < 4 or not y_periods:
        return None
    q4 = q_periods[:4]
    for y0 in y_periods[:2]:
        q4_p = f"{y0}-Q4"
        if q4_p not in q4:
            continue
        qs_y0 = [f"{y0}-Q1", f"{y0}-Q2", f"{y0}-Q3", q4_p]
        if not all(q in q_periods for q in qs_y0):
            continue
        fy_v = _pick(y_map, y0, anchor_codes)
        q_vs = [_pick(q_map, q, anchor_codes) for q in qs_y0]
        if fy_v is not None and abs(fy_v) > 5e9 and all(x is not None for x in q_vs):
            q4_v = q_vs[3] or 0.0
            sum4 = sum(x for x in q_vs if x is not None)
            if abs(q4_v - fy_v) < 0.05 * abs(fy_v) and abs(sum4 - fy_v) > 0.25 * abs(fy_v):
                return y0
    return None


_ACCUM_DEP_CODES = ("12230", "12260", "12290", "12420")


def _recover_dep_from_bs(
    bs_map: dict[str, dict[str, Any]],
    cur_period: str,
    prev_period: str,
) -> float | None:
    cur_parts = [_pick(bs_map, cur_period, (c,)) for c in _ACCUM_DEP_CODES]
    prev_parts = [_pick(bs_map, prev_period, (c,)) for c in _ACCUM_DEP_CODES]
    if not any(x is not None for x in cur_parts) or not any(x is not None for x in prev_parts):
        return None
    acc_cur = sum(abs(x) for x in cur_parts if x is not None)
    acc_prev = sum(abs(x) for x in prev_parts if x is not None)
    delta = acc_cur - acc_prev
    return delta if delta > 0 else None


def _extract_bank_metrics(
    bs: dict[str, dict[str, Any]],
    ins: dict[str, dict[str, Any]],
    q_bs: dict[str, dict[str, Any]],
    q_is: dict[str, dict[str, Any]],
    y_periods: list[str],
    q_periods: list[str],
    vnd_bank: dict[str, float],
    mc_latest_m: int | None,
) -> dict[str, float | None]:
    """Tổng hợp bộ chỉ số Ngân hàng chuyên sâu (NIM, CIR, NPL, LLR, Overdue, LDR, VCSH/TTS, ROA, ROE, Credit Cost)."""
    # Chọn kỳ BS mới nhất (ưu tiên quý)
    bs_p = next((qp for qp in q_periods if _pick(q_bs, qp, ("14000", "12700")) is not None), None)
    bs_src = q_bs if bs_p else bs
    if not bs_p and y_periods:
        bs_p = y_periods[0]

    # Chọn TTM 4 quý cho KQKD ngân hàng
    q4 = q_periods[:4]
    use_ttm = _is_consecutive_4q(q4) and _sum_periods(q_is, q4, ("23000", "23003"), require_all=True) is not None
    is_periods = q4 if use_ttm else (y_periods[:1] if y_periods else [])
    is_src = q_is if use_ttm else ins

    nii = _sum_periods(is_src, is_periods, ("421900",))
    toi = _sum_periods(is_src, is_periods, ("421701",))
    opex = _sum_periods(is_src, is_periods, ("22200",))
    prov_exp = _sum_periods(is_src, is_periods, ("422900",))
    npm = _sum_periods(is_src, is_periods, ("23000", "23003"))

    ta = _pick(bs_src, bs_p, ("12700",)) if bs_p else None
    eq = _pick(bs_src, bs_p, ("14000",)) if bs_p else None
    nci = (_pick(bs_src, bs_p, ("14240", "15000")) or 0.0) if bs_p else 0.0
    eq_p = (eq - nci) if eq is not None else None
    loans = _pick(bs_src, bs_p, ("412100", "412000")) if bs_p else None
    deposits = _pick(bs_src, bs_p, ("413300",)) if bs_p else None

    # CIR = |Chi phí HĐKD| / Tổng thu nhập hoạt động
    cir = round((abs(opex) / toi) * 100.0, 1) if (opex is not None and toi and toi > 0) else None
    nii_share = round((nii / toi) * 100.0, 1) if (nii is not None and toi and toi > 0) else None
    credit_cost = round((abs(prov_exp) / loans) * 100.0, 2) if (prov_exp is not None and loans and loans > 0) else None
    roa = round((npm / ta) * 100.0, 2) if (npm is not None and ta and ta > 0) else None
    roe = round((npm / eq_p) * 100.0, 1) if (npm is not None and eq_p and eq_p > 0) else None
    eq_to_ta_calc = round((eq / ta) * 100.0, 2) if (eq is not None and ta and ta > 0) else None
    ldr_calc = round((loans / deposits) * 100.0, 1) if (loans and deposits and deposits > 0) else None

    # Tăng trưởng tín dụng YoY (theo năm gần nhất)
    loan_growth = None
    if len(y_periods) >= 2:
        l0 = _pick(bs, y_periods[0], ("412100", "412000"))
        l1 = _pick(bs, y_periods[1], ("412100", "412000"))
        if l0 and l1 and l1 > 0:
            loan_growth = round(((l0 - l1) / l1) * 100.0, 1)

    # NIM fallback từ BCTC nếu VNDirect thiếu
    nim_val = vnd_bank.get("nim")
    if nim_val is None and nii is not None and ta and ta > 0:
        nim_val = round((nii / (ta * 0.85)) * 100.0, 2)

    pe_val = round((mc_latest_m * 1e6) / npm, 2) if (mc_latest_m and mc_latest_m > 0 and npm and npm > 0) else None
    pb_val = round((mc_latest_m * 1e6) / eq_p, 2) if (mc_latest_m and mc_latest_m > 0 and eq_p and eq_p > 0) else None

    return {
        "nim": nim_val,
        "cir": cir,
        "npl": vnd_bank.get("npl"),
        "llr": vnd_bank.get("llr"),
        "overdue": vnd_bank.get("overdue"),
        "ldr": vnd_bank.get("ldr") if vnd_bank.get("ldr") is not None else ldr_calc,
        "eqToTa": vnd_bank.get("eqToTa") if vnd_bank.get("eqToTa") is not None else eq_to_ta_calc,
        "roa": roa,
        "roe": roe,
        "creditCost": credit_cost,
        "loanGrowth": loan_growth,
        "niiShare": nii_share,
        "pe": pe_val,
        "pb": pb_val,
    }


def _extract_ticker_entry(
    payload: dict[str, Any],
    market_caps_map: dict[str, dict[str, int]],
    prices_map: dict[str, int],
    shares_map: dict[str, int],
    adtv_map: dict[str, int],
    bank_ratios_map: dict[str, dict[str, float]],
) -> dict[str, Any] | None:
    meta = payload.get("meta") or {}
    ticker = str(meta.get("ticker") or "").upper().strip()
    if not ticker:
        return None

    ctype = str(meta.get("company_type") or "corp")
    yearly_periods = [str(y) for y in (payload.get("periods", {}).get("yearly") or [])]
    q_periods = [str(p) for p in (payload.get("periods", {}).get("quarterly") or [])]
    yearly_stmts = payload.get("statements", {}).get("yearly") or {}
    q_stmts = payload.get("statements", {}).get("quarterly") or {}
    bs = _row_map(yearly_stmts.get("balance_sheet") or [])
    ins = _row_map(yearly_stmts.get("income_statement") or [])
    cf = _row_map(yearly_stmts.get("cash_flow") or [])
    q_bs = _row_map(q_stmts.get("balance_sheet") or [])
    q_is = _row_map(q_stmts.get("income_statement") or [])
    q_cf = _row_map(q_stmts.get("cash_flow") or [])

    # Giữ tối đa 11 năm gần nhất (10 năm phân tích + 1 năm đầu kỳ cho bình quân)
    years = yearly_periods[:11]

    fields: dict[str, list[int | None]] = {
        # CĐKT / Báo cáo tình hình tài chính (TT99/2025 & TT200/2014)
        "c": [],     # Mã 110 (11100): Tiền & tương đương tiền
        "htm": [],   # Mã 123 ròng (412320 + min(0, 11457) theo TT99): ĐT giữ đến ngày đáo hạn NH
        "ca": [],    # Mã 100 (11000): Tài sản ngắn hạn (NCAV)
        "ar": [],    # Mã 131 (11310): Phải thu ngắn hạn của khách hàng
        "inv": [],   # Mã 140 (11400): Hàng tồn kho
        "ap": [],    # Mã 311 (13120): Phải trả người bán ngắn hạn (CCC = DSO + DIO - DPO)
        "intg": [],  # Mã 227 (12270): Tài sản cố định vô hình
        "gw": [],    # Mã 269 (12690 / 412541): Lợi thế thương mại
        "ltf": [],   # Mã 250 - 252 (12500 - 12520): ĐTTC dài hạn phi liên kết ròng (loại khỏi IC cho ROIC lõi)
        "tl": [],    # Mã 300 (13000): Tổng nợ phải trả (NCAV & NNWC)
        "sd": [],    # Mã 321 TT99 / 320 TT200 (13110): Vay và nợ ngắn hạn
        "ld": [],    # Mã 339 TT99 / 338 TT200 (13340): Vay và nợ dài hạn
        "adv": [],   # Mã 312 (13130): Người mua trả tiền trước ngắn hạn (ngoại lệ BĐS/XD)
        "eq": [],    # Mã 400 (14000): Vốn chủ sở hữu
        "cc": [],    # Mã 411a (14110): Vốn góp chủ sở hữu (đo pha loãng số lượng cổ phiếu)
        "pref": [],  # Mã 411b (14145/13346): Cổ phiếu ưu đãi
        "nci": [],   # Mã 429 (14240): Lợi ích cổ đông không kiểm soát
        "ta": [],    # Mã 270 (12700): Tổng tài sản
        # KQKD (TT99/2025 & TT200/2014)
        "rev": [],   # Mã 10 (21001 / 21000): Doanh thu thuần
        "cogs": [],  # Mã 11 (22100): Giá vốn hàng bán (vòng quay HTK cho bán lẻ)
        "gp": [],    # Mã 20 (23100): Lợi nhuận gộp
        "fin": [],   # Mã 21 (21500): Doanh thu hoạt động tài chính
        "int": [],   # Mã 24 TT99 / 23 TT200 (22510): Chi phí lãi vay / đi vay
        "sga": [],   # Mã 25+26 (22110 + 22200): Chi phí bán hàng + QLDN
        "assInc": [], # Mã 24/24b (23300): Lãi/lỗ trong công ty liên doanh, liên kết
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
        "iss": [],   # Mã 31 (33100): Tiền thu từ phát hành CP / nhận vốn góp (trừ pha loãng Quy tắc 1$)
        "buy": [],   # |Mã 32| (33200): Chi mua lại CP quỹ / trả vốn góp (giá trị dương)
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
        fields["ca"].append(_to_million(_pick(bs, y, ("11000",))))
        fields["inv"].append(_to_million(_pick(bs, y, ("11400",))))
        fields["ap"].append(_to_million(_pick(bs, y, ("13120",))))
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
        ltf_tot_y = _pick(bs, y, ("12500",))
        assoc_y = _pick(bs, y, ("12520",)) or 0.0
        fields["ltf"].append(
            _to_million(max(0.0, ltf_tot_y - max(0.0, assoc_y))) if ltf_tot_y is not None else None
        )
        fields["tl"].append(_to_million(_pick(bs, y, ("13000",))))
        fields["sd"].append(_to_million(_pick(bs, y, ("13110",))))
        fields["ld"].append(_to_million(_pick(bs, y, ("13340",))))
        fields["adv"].append(_to_million(_pick(bs, y, ("13130",))))
        fields["eq"].append(_to_million(_pick(bs, y, ("14000",))))
        fields["cc"].append(_to_million(_pick(bs, y, ("14110",))))
        fields["pref"].append(_to_million(_pick(bs, y, ("14145", "13346"))))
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
        fields["assInc"].append(_to_million(_pick(ins, y, ("23300",))))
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

        # LCTT (khôi phục khấu hao từ Hao mòn lũy kế CĐKT cho DN lập LCTT trực tiếp)
        dep_val = _pick(cf, y, ("22230",))
        if ctype == "corp" and (dep_val is None or dep_val <= 0) and idx_y + 1 < len(yearly_periods):
            dep_val = _recover_dep_from_bs(bs, y, yearly_periods[idx_y + 1])
        fields["dep"].append(_to_million(dep_val))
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

        raw_iss = _pick(cf, y, ("33100",))
        fields["iss"].append(_to_million(max(0.0, raw_iss)) if raw_iss is not None else None)

        raw_buy = _pick(cf, y, ("33200",))
        fields["buy"].append(_to_million(max(0.0, -raw_buy)) if raw_buy is not None else None)

        raw_div = _pick(cf, y, ("33600", "600142"))
        if raw_div is None:
            fields["div"].append(None)
        else:
            fields["div"].append(_to_million(max(0.0, -raw_div)))

    mc = dict(market_caps_map.get(ticker) or {})
    price_vnd = prices_map.get(ticker)
    shares_n = shares_map.get(ticker)
    adtv_m = adtv_map.get(ticker)
    mc_latest_m = mc.get("latest")
    if price_vnd and price_vnd > 0 and shares_n and shares_n > 0:
        mc_latest_m = int(round((price_vnd * shares_n) / 1e6))
        mc["latest"] = mc_latest_m
    elif not shares_n and mc_latest_m and price_vnd and price_vnd > 0:
        shares_n = int(round((mc_latest_m * 1e6) / price_vnd))
    elif not price_vnd and mc_latest_m and shares_n and shares_n > 0:
        price_vnd = int(round((mc_latest_m * 1e6) / shares_n))

    # Tính nhanh bộ chỉ số Định giá TTM (P/E, P/B, EV/EBIT lõi, FCF Yield, Cổ tức %, Giá/NCAV, Giá/NNWC, EV<=0)
    # để nối trực tiếp trang /screener với /valuation (Con hào x Giá rẻ)
    qv: dict[str, Any] = {}
    if mc_latest_m and mc_latest_m > 0:
        mc_vnd = mc_latest_m * 1e6
        bs_p = next((qp for qp in q_periods if _pick(q_bs, qp, ("14000", "12700")) is not None), None)
        bs_src = q_bs if bs_p else bs
        if not bs_p and years:
            bs_p = years[0]

        q4 = q_periods[:4]
        use_is_ttm = _is_consecutive_4q(q4) and _sum_periods(q_is, q4, ("23000", "23003"), require_all=True) is not None
        ytd_fix_is = _detect_ytd_q4_year(q_is, ins, q_periods, yearly_periods, ("23000", "23003")) if use_is_ttm else None
        is_src = q_is if use_is_ttm else ins
        is_ps = q4 if use_is_ttm else (years[:1] if years else [])

        use_cf_ttm = _is_consecutive_4q(q4) and _sum_periods(q_cf, q4, ("32000",), require_all=True) is not None
        ytd_fix_cf = _detect_ytd_q4_year(q_cf, cf, q_periods, yearly_periods, ("32000",)) if use_cf_ttm else None
        cf_src = q_cf if use_cf_ttm else cf
        cf_ps = q4 if use_cf_ttm else (years[:1] if years else [])

        npm_t = _sum_periods(is_src, is_ps, ("23000", "23003"), y_rmap=ins, ytd_fix_year=ytd_fix_is)
        eq_t = _pick(bs_src, bs_p, ("14000",)) if bs_p else None
        nci_t = (_pick(bs_src, bs_p, ("14240", "15000")) or 0.0) if bs_p else 0.0
        eq_p_t = (eq_t - nci_t) if eq_t is not None else None

        pe_v = round(mc_vnd / npm_t, 2) if (npm_t and npm_t > 0) else None
        pb_v = round(mc_vnd / eq_p_t, 2) if (eq_p_t and eq_p_t > 0) else None

        # Cổ tức TB 3 năm / Vốn hóa
        div_vals = [max(0.0, -v) for yr in years[:3] if (v := _pick(cf, yr, ("33600", "600142"))) is not None]
        div_ref = (sum(div_vals) / len(div_vals)) if div_vals else None
        div_y = round((div_ref / mc_vnd) * 100.0, 2) if (div_ref and div_ref > 0) else None

        ev_ebit_v = None
        fcf_y_v = None
        p_ncav_v = None
        p_nnwc_v = None
        ev_neg = False

        if ctype == "corp" and bs_p:
            c_t = _pick(bs_src, bs_p, ("11100",)) or 0.0
            htm_g = _pick(bs_src, bs_p, ("412320",)) or 0.0
            htm_p = _pick(bs_src, bs_p, ("11457",)) or 0.0
            htm_t = max(0.0, htm_g + min(0.0, htm_p))
            ltf_tot_t = _pick(bs_src, bs_p, ("12500",))
            assoc_t = _pick(bs_src, bs_p, ("12520",)) or 0.0
            non_assoc_ltf_t = max(0.0, ltf_tot_t - max(0.0, assoc_t)) if ltf_tot_t is not None else 0.0
            sd_t = _pick(bs_src, bs_p, ("13110",)) or 0.0
            ld_t = _pick(bs_src, bs_p, ("13340",)) or 0.0
            ev_t = mc_vnd + sd_t + ld_t + nci_t - c_t - htm_t - non_assoc_ltf_t
            ev_neg = ev_t <= 0

            gp_t = _sum_periods(is_src, is_ps, ("23100",), y_rmap=ins, ytd_fix_year=ytd_fix_is)
            sell_t = _sum_periods(is_src, is_ps, ("22110",), y_rmap=ins, ytd_fix_year=ytd_fix_is)
            adm_t = _sum_periods(is_src, is_ps, ("22200",), y_rmap=ins, ytd_fix_year=ytd_fix_is)
            ass_inc_t = _sum_periods(is_src, is_ps, ("23300",), y_rmap=ins, ytd_fix_year=ytd_fix_is) or 0.0
            core_ebit_t: float | None = None
            if gp_t is not None and (sell_t is not None or adm_t is not None):
                core_ebit_t = gp_t - (sell_t or 0.0) - (adm_t or 0.0) + ass_inc_t
            else:
                ebt_t = _sum_periods(is_src, is_ps, ("23800",), y_rmap=ins, ytd_fix_year=ytd_fix_is)
                int_t = _sum_periods(is_src, is_ps, ("22510",), y_rmap=ins, ytd_fix_year=ytd_fix_is) or 0.0
                fin_t = _sum_periods(is_src, is_ps, ("21500",), y_rmap=ins, ytd_fix_year=ytd_fix_is) or 0.0
                if ebt_t is not None:
                    core_ebit_t = ebt_t + max(0.0, int_t) - max(0.0, fin_t)
            if core_ebit_t is not None and core_ebit_t > 0 and ev_t > 0:
                ev_ebit_v = round(ev_t / core_ebit_t, 2)

            cfo_t = _sum_periods(cf_src, cf_ps, ("32000",), y_rmap=cf, ytd_fix_year=ytd_fix_cf)
            cap_raw = _sum_periods(cf_src, cf_ps, ("32100",), y_rmap=cf, ytd_fix_year=ytd_fix_cf)
            cap_t = max(0.0, -cap_raw) if cap_raw is not None else 0.0
            if cfo_t is not None:
                fcf_y_v = round(((cfo_t - cap_t) / mc_vnd) * 100.0, 2)

            ca_t = _pick(bs_src, bs_p, ("11000",))
            tl_t = _pick(bs_src, bs_p, ("13000",))
            pref_t = max(0.0, _pick(bs_src, bs_p, ("14145", "13346")) or 0.0)
            if ca_t is not None and tl_t is not None:
                ncav_t = ca_t - tl_t - pref_t - max(0.0, nci_t)
                if ncav_t > 0:
                    p_ncav_v = round(mc_vnd / ncav_t, 2)
                ar_t = max(0.0, _pick(bs_src, bs_p, ("11310",)) or 0.0)
                inv_t = max(0.0, _pick(bs_src, bs_p, ("11400",)) or 0.0)
                # Klarman NNWC: Tiền 100% + HTM 100% + Phải thu 75% + HTK 50% - Tổng nợ - CP ưu đãi - NCI
                nnwc_t = c_t + htm_t + 0.75 * ar_t + 0.50 * inv_t - tl_t - pref_t - max(0.0, nci_t)
                if nnwc_t > 0:
                    p_nnwc_v = round(mc_vnd / nnwc_t, 2)

        qv = {
            "pe": pe_v,
            "pb": pb_v,
            "evEbit": ev_ebit_v,
            "fcfY": fcf_y_v,
            "divY": div_y,
            "pNcav": p_ncav_v,
            "pNnwc": p_nnwc_v,
            "evNeg": ev_neg,
        }

    bank_out = (
        _extract_bank_metrics(
            bs, ins, q_bs, q_is, years, q_periods, bank_ratios_map.get(ticker) or {}, mc_latest_m
        )
        if ctype == "bank"
        else None
    )

    out_item: dict[str, Any] = {
        "t": ticker,
        "n": meta.get("short_name") or meta.get("name") or ticker,
        "fn": meta.get("name") or ticker,
        "ex": meta.get("exchange") or "",
        "ind": meta.get("industry") or "Khác",
        "indd": meta.get("industry_detail") or "",
        "icb": meta.get("icb_code") or "",
        "ct": ctype,
        "y": [int(yr) for yr in years if yr.isdigit()],
        "f": fields,
        "mc": mc,
        "p": price_vnd,
        "sh": shares_n,
        "adtv": adtv_m,
        "qv": qv,
    }
    if bank_out is not None:
        out_item["bk"] = bank_out
    return out_item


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
    prices_map: dict[str, int] = {}
    shares_map: dict[str, int] = {}
    adtv_map: dict[str, int] = {}
    bank_ratios_map: dict[str, dict[str, float]] = {}
    market_cap_date: str | None = None
    if mc_path.exists():
        try:
            mc_raw = json.loads(mc_path.read_text(encoding="utf-8"))
            market_caps_map = mc_raw.get("tickers") or {}
            prices_map = mc_raw.get("prices") or {}
            shares_map = mc_raw.get("shares") or {}
            adtv_map = mc_raw.get("adtv20") or {}
            bank_ratios_map = mc_raw.get("bank_ratios") or {}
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
        entry = _extract_ticker_entry(
            payload, market_caps_map, prices_map, shares_map, adtv_map, bank_ratios_map
        )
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

"""Cấu hình trung tâm cho hệ thống thu thập Báo cáo Tài chính VN."""

from __future__ import annotations

from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
DEFAULT_DATA_DIR = ROOT_DIR / "data"
DEFAULT_TICKERS_DIR = DEFAULT_DATA_DIR / "tickers"
DEFAULT_COMPANIES_PATH = DEFAULT_DATA_DIR / "companies.json"
DEFAULT_META_PATH = DEFAULT_DATA_DIR / "meta.json"
DEFAULT_PARQUET_PATH = DEFAULT_DATA_DIR / "all_bctc.parquet"
DEFAULT_ERROR_REPORT_PATH = DEFAULT_DATA_DIR / "error_report.json"
DEFAULT_MARKET_CAPS_PATH = DEFAULT_DATA_DIR / "market_caps.json"
DEFAULT_SCREENER_PATH = DEFAULT_DATA_DIR / "value_screener.json"
DEFAULT_VALUATION_PATH = DEFAULT_DATA_DIR / "valuation_data.json"
MODEL_CATALOG_CACHE_NAME = ".model_catalog_cache.json"

# Nguồn chính miễn phí, không cần API key (VNDirect FINFO v4 public JSON API)
VNDIRECT_BASE_URL = "https://api-finfo.vndirect.com.vn/v4"
VNDIRECT_STOCKS_URL = f"{VNDIRECT_BASE_URL}/stocks"
VNDIRECT_INDUSTRY_URL = f"{VNDIRECT_BASE_URL}/industry_classification"
VNDIRECT_MODELS_URL = f"{VNDIRECT_BASE_URL}/financial_models"
VNDIRECT_STATEMENTS_URL = f"{VNDIRECT_BASE_URL}/financial_statements"
VNDIRECT_RATIOS_URL = f"{VNDIRECT_BASE_URL}/ratios"
VNDIRECT_STOCK_PRICES_URL = f"{VNDIRECT_BASE_URL}/stock_prices"

# Nguồn dự phòng danh sách mã (KB Securities public endpoint)
KBS_SEARCH_URL = "https://kbbuddywts.kbsec.com.vn/iis-server/investment/stock/search/data"

DEFAULT_HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) "
        "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36"
    ),
    "Accept": "application/json, text/plain, */*",
    "Accept-Language": "vi-VN,vi;q=0.9,en-US;q=0.8,en;q=0.7",
}

VALID_EXCHANGES = {"HOSE", "HNX", "UPCOM"}

# Khoảng thời gian lấy mặc định: 11 năm (đủ soi con hào 10 năm + 1 năm đầu kỳ cho IC/VCSH bình quân)
DEFAULT_ANNUAL_SINCE = "2015-01-01"
DEFAULT_QUARTERLY_SINCE = "2022-01-01"
MAX_ANNUAL_PERIODS = 11
MAX_QUARTERLY_PERIODS = 16

# Chống chặn IP & retry
REQUEST_TIMEOUT_SEC = 25
DEFAULT_DELAY_MIN = 1.5
DEFAULT_DELAY_MAX = 3.0
RETRY_MAX_ATTEMPTS = 3
RETRY_BACKOFF_MIN = 2.0
RETRY_BACKOFF_MAX = 15.0
RESUME_MAX_AGE_DAYS = 5
PAGE_SIZE_STATEMENTS = 2000
PAGE_SIZE_STOCKS = 1000
PAGE_SIZE_MODELS = 1000

# Ánh xạ modelType của VNDirect FINFO v4 theo 4 mẫu BCTC Việt Nam
# (company_type -> statement_type -> list các modelType ưu tiên)
MODEL_TYPE_MAP: dict[str, dict[str, list[int]]] = {
    "corp": {
        "balance_sheet": [1, 11],
        "income_statement": [2, 12],
        "cash_flow": [3, 13],
    },
    "bank": {
        "balance_sheet": [101, 111],
        "income_statement": [102, 112],
        "cash_flow": [103, 113],
    },
    "sec": {
        "balance_sheet": [89, 201],
        "income_statement": [90, 202],
        "cash_flow": [91, 203],
    },
    "ins": {
        "balance_sheet": [411],
        "income_statement": [412],
        "cash_flow": [413],
    },
}

# Các modelType bổ sung chỉ dùng để tra cứu nhãn tiếng Việt cho chỉ tiêu thuyết minh/môi giới liên thông
EXTRA_LABEL_MODEL_TYPES: tuple[int, ...] = (4, 92, 104, 414)

# Ánh xạ ngược modelType -> (company_type, statement_type)
MODEL_TYPE_REVERSE: dict[int, tuple[str, str]] = {}
for _ctype, _stmts in MODEL_TYPE_MAP.items():
    for _stype, _mtypes in _stmts.items():
        for _mt in _mtypes:
            MODEL_TYPE_REVERSE[_mt] = (_ctype, _stype)

STATEMENT_TYPES = ("income_statement", "balance_sheet", "cash_flow")

COMPANY_TYPE_LABELS = {
    "corp": "Doanh nghiệp",
    "bank": "Ngân hàng",
    "sec": "Chứng khoán",
    "ins": "Bảo hiểm",
}

ACCOUNTING_CIRCULARS = {
    "corp": "TT99/2025 & TT200",
    "bank": "TT49-NHNN",
    "sec": "TT334-BTC",
    "ins": "TT199-BTC",
}

# Các chỉ tiêu trọng yếu cho 4 thẻ Summary Cards theo từng loại hình doanh nghiệp
# Mỗi entry: (key, label, statement_type, danh sách itemCode ưu tiên)
SUMMARY_SPECS: dict[str, list[tuple[str, str, str, list[str]]]] = {
    "corp": [
        ("revenue", "Doanh thu thuần", "income_statement", ["21001", "21000"]),
        ("net_profit", "LNST TNDN", "income_statement", ["23003", "23000"]),
        ("total_assets", "Tổng tài sản", "balance_sheet", ["12700"]),
        ("equity", "Vốn chủ sở hữu", "balance_sheet", ["14000"]),
    ],
    "bank": [
        ("revenue", "Tổng thu nhập HĐ", "income_statement", ["421701", "421900"]),
        ("net_profit", "LNST TNDN", "income_statement", ["23003", "23000"]),
        ("total_assets", "Tổng tài sản", "balance_sheet", ["12700"]),
        ("equity", "Vốn chủ sở hữu", "balance_sheet", ["14000"]),
    ],
    "sec": [
        ("revenue", "Tổng DT hoạt động", "income_statement", ["21000", "21001"]),
        ("net_profit", "LNST TNDN", "income_statement", ["23003", "23000"]),
        ("total_assets", "Tổng tài sản", "balance_sheet", ["12700"]),
        ("equity", "Vốn chủ sở hữu", "balance_sheet", ["14000"]),
    ],
    "ins": [
        ("revenue", "DT phí BH thuần", "income_statement", ["21440", "21400", "21001"]),
        ("net_profit", "LNST TNDN", "income_statement", ["23003", "23000"]),
        ("total_assets", "Tổng tài sản", "balance_sheet", ["12700"]),
        ("equity", "Vốn chủ sở hữu", "balance_sheet", ["14000"]),
    ],
}

# Các mã itemCode chuẩn cho kiểm tra Cân đối kế toán (Assets == Liabilities + Equity)
BALANCE_CHECK_CODES = {
    "total_assets": ["12700"],
    "total_resources": ["14400"],
    "liabilities": ["13000"],
    "equity": ["14000"],
}

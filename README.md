# VN BCTC — Hệ thống thu thập & tra cứu Báo cáo Tài chính 0đ

Hệ thống **Static Data Architecture** hoàn toàn **0đ chi phí** (không cần database trả phí, không cần VPS) để thu thập, chuẩn hóa, lưu trữ và tra cứu Báo cáo Tài chính (**CĐKT, KQKD, LCTT** — Quý & Năm) của toàn bộ doanh nghiệp niêm yết trên **HOSE, HNX, UPCoM**.

- **Thu thập & lưu trữ:** Python chạy tự động qua **GitHub Actions** (matrix 4 shards), xuất:
  - `data/companies.json` — danh sách toàn bộ doanh nghiệp + phân ngành ICB + `company_type` (`corp | bank | sec | ins`)
  - `data/tickers/{TICKER}.json` — JSON gọn nhẹ từng mã (tối ưu tốc độ tải web & jsDelivr CDN)
  - `data/all_bctc.parquet` — Long Format nén `zstd` để phân tích bằng Python / DuckDB / Excel
  - `data/meta.json` & `data/error_report.json` — thống kê cập nhật và cảnh báo chất lượng dữ liệu
  - Đẩy vào nhánh orphan `data` (1 commit duy nhất được làm mới, giữ `.git` luôn nhỏ gọn)
- **Giao diện Web:** Vite + React + TypeScript + Tailwind CSS v4 + shadcn-style UI + TanStack Table + SheetJS (`.xlsx`/`.csv`) + `vite-plugin-pwa`, thiết kế **Mobile-First** (tối ưu 360px–430px), hỗ trợ **Dark/Light Mode** và cài đặt như ứng dụng native trên iOS/Android.

---

## ⚠️ Lưu ý quan trọng về `vnstock` (Cập nhật 12/2026)

Khi kiểm tra thực tế thư viện `vnstock` trong quá trình xây dựng:
1. Gói `vnstock` và `vnai` đã được gỡ khỏi PyPI (`HTTP 404`) và chuyển sang kho gói riêng `https://vnstocks.com/api/packages` (**`vnstock 6.0.4`**).
2. **`vnstock 6.0.4`** áp dụng mô hình **BYOK (Bring Your Own Key)** — không còn hỗ trợ nguồn ẩn danh VCI/TCBS/KBS. Cụ thể:
   - `Reference.equity.list()` chỉ hỗ trợ nguồn `ssi` / `dnse` (cần `SSI_API_KEY`, `SSI_API_SECRET` hoặc `DNSE_API_KEY`, `DNSE_API_SECRET`).
   - `Fundamental.equity().balance_sheet/income_statement/cash_flow()` chỉ hỗ trợ nguồn `fhsc` (cần `FHSC_API_KEY`).
3. Nguồn `apipubaws.tcbs.com.vn` hiện bật Cloudflare challenge nên scraper **không** vượt/bypass cơ chế này.

Vì vậy, `/scraper` được thiết kế theo kiến trúc đa nguồn sạch sẽ:
- **Mặc định 0đ (không cần API key):** `vndirect` (`https://api-finfo.vndirect.com.vn/v4/...`) — API JSON công khai, trả về đầy đủ dữ liệu **HOSE/HNX/UPCoM (~1.515 mã)**, cây phân ngành ICB 4 cấp và **đủ 4 mẫu BCTC Việt Nam** (Doanh nghiệp `TT200/202`, Ngân hàng `TT49-NHNN`, Chứng khoán `TT334`, Bảo hiểm `TT199`) kèm nhãn tiếng Việt chính thức, phân cấp `displayLevel` và đơn vị VNĐ nguyên bản (`unit_scale = 1`). Fallback danh sách mã sang KB Securities (`kbbuddywts.kbsec.com.vn`).
- **Tùy chọn `vnstock6` (`--source vnstock6`):** Giữ sẵn adapter gọi trực tiếp API thực tế của `vnstock 6.0.4` nếu bạn tự có Open API key (`FHSC_API_KEY`, `SSI_API_KEY`/`DNSE_API_KEY`).

---

## 📁 Cấu trúc repository

```text
/
├── .github/workflows/
│   └── update_bctc.yml          # Workflow cập nhật định kỳ + matrix 4 shards + orphan branch 'data'
├── scraper/
│   ├── requirements.txt
│   ├── config.py                # Cấu hình URL, rate-limit, retry, map 4 mẫu BCTC
│   ├── fetch_tickers.py         # Lấy danh sách HOSE/HNX/UPCoM -> companies.json
│   ├── fetch_bctc.py            # Kéo CĐKT, KQKD, LCTT (quý & năm), hỗ trợ --tickers/--shard/--resume
│   ├── normalize.py             # Chuẩn hóa JSON cho corp, bank, sec, ins + tính Summary % YoY
│   ├── validate.py              # Kiểm tra CĐKT cân đối, NaN/Inf, đơn vị VNĐ -> error_report.json
│   └── merge_outputs.py         # Gộp shards -> all_bctc.parquet + meta.json
├── data/                        # Output dữ liệu (trên GitHub sẽ lưu riêng ở nhánh orphan 'data')
└── web/                         # Frontend Vite + React + TS + Tailwind + TanStack Table + PWA
```

---

## 🚀 Chạy local

### 1. Chạy Scraper (Python 3.10+)

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r scraper/requirements.txt

# 1) Lấy danh sách toàn bộ mã HOSE, HNX, UPCoM -> data/companies.json
python scraper/fetch_tickers.py

# 2) Test nhanh 4 mã đại diện 4 loại hình BCTC (HPG, VCB, SSI, BVH)
python scraper/fetch_bctc.py --tickers HPG,VCB,SSI,BVH --delay-min 0.8 --delay-max 1.5

# 3) Kiểm tra chất lượng dữ liệu & gộp parquet/meta
python scraper/validate.py
python scraper/merge_outputs.py
```

*(Tùy chọn dùng `vnstock 6.0.4` nếu đã có Open API key):*
```bash
pip install -U --extra-index-url https://vnstocks.com/api/packages "vnstock>=6.0.0,<7" "vnstock-oapi>=0.1.0,<1"
export FHSC_API_KEY="your_key"
export SSI_API_KEY="your_key"
export SSI_API_SECRET="your_secret"
python scraper/fetch_bctc.py --source vnstock6 --tickers HPG
```

### 2. Chạy Web Frontend

```bash
# Copy dữ liệu vừa cào sang web/public/data (nếu chạy mới)
rm -rf web/public/data && cp -r data web/public/data

cd web
npm install
npm run dev      # http://localhost:5173
```

Build production:
```bash
cd web
npm run typecheck && npm run build
```

---

## ⚙️ Cập nhật dữ liệu (GitHub Actions hoặc Local 0đ)

### Cách A: Chạy cục bộ bằng `scripts/update_data.sh` (khuyên dùng nếu GitHub Actions bị giới hạn/khóa billing)

```bash
# Cào nhanh 1 hoặc vài mã chỉ định rồi tự đẩy lên nhánh orphan 'data'
./scripts/update_data.sh --tickers AGG,FPT,VNM

# Cào toàn bộ ~1.515 mã (2 luồng song song, tự động --resume khi chạy lại)
./scripts/update_data.sh

# Xem thêm tùy chọn (--shards 4, --force, --no-push)
./scripts/update_data.sh --help
```

*(Có thể hẹn giờ chạy tự động mỗi Chủ Nhật lúc 02:00 trên macOS bằng `crontab -e`):*
```cron
0 2 * * 0 cd /duong/dan/toi/Value-Investing && ./scripts/update_data.sh >> /tmp/vn-bctc.log 2>&1
```

### Cách B: GitHub Actions tự động (Repo Public)

### Bước 1: Push repo lên GitHub (Public)
> Lưu ý: Repo **Public** được miễn phí GitHub Actions không giới hạn phút chạy và dùng miễn phí CDN `cdn.jsdelivr.net`.

1. Vào **Settings → Actions → General → Workflow permissions**, bật **Read and write permissions**.
2. Vào tab **Actions → Update VN BCTC Data → Run workflow**:
   - Lần đầu tiên nên test với ô `tickers` = `HPG,VCB,SSI,BVH`.
   - Sau đó để trống ô `tickers` để GitHub chạy **4 shards song song** cào toàn bộ ~1.515 mã (~15–25 phút) và tự tạo nhánh orphan `data`.
   - Lịch chạy tự động:
     - Hàng tuần: Chủ Nhật `02:00 UTC+7` (`0 19 * * 6` UTC)
     - Mùa cao điểm BCTC & kiểm toán (Tháng `1, 3, 4, 7, 8, 10`): **2 ngày/lần**

### Bước 2: Trỏ Frontend sang CDN jsDelivr (0đ)
Thiết lập biến môi trường `VITE_DATA_BASE_URL` khi build frontend:

```env
VITE_DATA_BASE_URL=https://cdn.jsdelivr.net/gh/quocnguyenhung/Value-Investing@data/data
```

Hoặc nếu host `all_bctc.parquet` / JSON trên **Cloudflare R2**, chỉ cần đổi `VITE_DATA_BASE_URL` sang custom domain của bucket R2.

### Bước 3: Deploy miễn phí (chọn 1 trong 3)
- **Cloudflare Workers / Pages** (khuyến nghị, băng thông không giới hạn):
  - Repo đã có sẵn [wrangler.jsonc](wrangler.jsonc) cấu hình `build.command` (`npm --prefix web ci && npm --prefix web run build`) và `assets.directory` = `web/dist` kèm `not_found_handling: "single-page-application"` cho deep-link `/ticker/:symbol`.
  - Khi dùng Cloudflare Workers Builds, giữ nguyên deploy command mặc định `npx wrangler deploy` (không cần nhập build command riêng) và thêm Build Variable: `VITE_DATA_BASE_URL=https://cdn.jsdelivr.net/gh/quocnguyenhung/Value-Investing@data/data`.
- **Vercel:**
  - Root directory: `web` (đã có sẵn `web/vercel.json`)
  - Env var: `VITE_DATA_BASE_URL`
- **GitHub Pages:**
  - Đã có sẵn `web/public/404.html` hỗ trợ deep-link `/ticker/:symbol`.

---

## 📊 Phân tích dữ liệu hàng loạt với `all_bctc.parquet`

Cấu trúc cột (Long Format, nén `zstd`):
`ticker, period_type, year, quarter, statement_type, item_key, item_label, value`
*(quy ước `quarter = 0` cho báo cáo năm; `value` luôn ở đơn vị VNĐ nguyên bản).*

### DuckDB (SQL siêu nhanh)
```sql
SELECT ticker, year, quarter, item_label, value / 1e9 AS ty_vnd
FROM 'data/all_bctc.parquet'
WHERE ticker IN ('HPG', 'VCB', 'SSI', 'BVH')
  AND period_type = 'yearly'
  AND statement_type = 'income_statement'
  AND item_key IN ('23003', '23000')
ORDER BY ticker, year DESC;
```

### Python (Pandas)
```python
import pandas as pd

df = pd.read_parquet("data/all_bctc.parquet")
print(df[df["ticker"] == "HPG"].head())
```

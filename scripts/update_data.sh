#!/usr/bin/env bash
set -euo pipefail

# ==============================================================================
# VN BCTC — Script cập nhật dữ liệu cục bộ (0đ, không cần GitHub Actions)
# Tự động: lấy danh sách mã -> cào BCTC (có --resume) -> validate ->
# gộp all_bctc.parquet + meta.json -> đẩy lên nhánh orphan 'data' -> purge CDN.
#
# Cách dùng:
#   ./scripts/update_data.sh                          # Quét toàn bộ ~1.515 mã (2 luồng, resume)
#   ./scripts/update_data.sh --tickers AGG,FPT,VNM    # Cập nhật nhanh vài mã chỉ định
#   ./scripts/update_data.sh --shards 4               # Tăng số luồng song song (1..4)
#   ./scripts/update_data.sh --force                  # Bỏ qua --resume, tải lại tất cả
#   ./scripts/update_data.sh --no-push                # Chỉ chạy local, không đẩy GitHub
# ==============================================================================

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

TICKERS=""
SHARDS=2
FORCE=0
NO_PUSH=0
SOURCE_NAME="vndirect"
DELAY_MIN="1.0"
DELAY_MAX="2.0"

while [[ $# -gt 0 ]]; do
  case "$1" in
    --tickers)
      TICKERS="${2:-}"
      shift 2
      ;;
    --shards)
      SHARDS="${2:-2}"
      shift 2
      ;;
    --source)
      SOURCE_NAME="${2:-vndirect}"
      shift 2
      ;;
    --delay-min)
      DELAY_MIN="${2:-1.0}"
      shift 2
      ;;
    --delay-max)
      DELAY_MAX="${2:-2.0}"
      shift 2
      ;;
    --force)
      FORCE=1
      shift
      ;;
    --no-push)
      NO_PUSH=1
      shift
      ;;
    -h|--help)
      sed -n '4,16p' "$0"
      exit 0
      ;;
    *)
      echo "Tham số không hợp lệ: $1 (dùng --help để xem hướng dẫn)" >&2
      exit 1
      ;;
  esac
done

if ! [[ "$SHARDS" =~ ^[1-4]$ ]]; then
  echo "Lỗi: --shards chỉ nên nằm trong khoảng 1..4 để tránh bị chặn IP." >&2
  exit 1
fi

# 1. Chuẩn bị môi trường Python (.venv)
if [[ ! -x "$ROOT_DIR/.venv/bin/python" ]]; then
  echo "[1/6] Chưa thấy .venv — đang tạo và cài đặt dependencies..."
  python3 -m venv "$ROOT_DIR/.venv"
  "$ROOT_DIR/.venv/bin/pip" install --upgrade pip -q
  "$ROOT_DIR/.venv/bin/pip" install -r "$ROOT_DIR/scraper/requirements.txt" -q
fi
PY="$ROOT_DIR/.venv/bin/python"

# 2. Đồng bộ snapshot cũ từ origin/data nếu local chưa đủ để tận dụng --resume
mkdir -p "$ROOT_DIR/data/tickers"
if [[ "$NO_PUSH" -eq 0 ]] && git remote get-url origin >/dev/null 2>&1; then
  echo "[2/6] Kiểm tra nhánh orphan 'data' trên GitHub để tận dụng cache --resume..."
  if git fetch --depth=1 origin data:refs/remotes/origin/data >/dev/null 2>&1; then
    LOCAL_COUNT=$(find "$ROOT_DIR/data/tickers" -maxdepth 1 -name '*.json' | wc -l | tr -d ' ')
    if [[ "$LOCAL_COUNT" -lt 10 ]]; then
      echo "  -> Đang nạp các file tickers hiện có từ origin/data..."
      git archive origin/data data/tickers | tar -x -C "$ROOT_DIR" || true
    fi
  fi
fi

# 3. Cập nhật danh sách toàn bộ mã HOSE, HNX, UPCoM
echo "[3/6] Lấy danh sách mã niêm yết -> data/companies.json..."
"$PY" scraper/fetch_tickers.py --output data/companies.json --source "$SOURCE_NAME"

# 4. Cào BCTC (KQKD, CĐKT, LCTT — Quý & Năm)
RESUME_FLAG=()
if [[ "$FORCE" -eq 0 ]]; then
  RESUME_FLAG=(--resume)
fi

rm -rf "$ROOT_DIR/data/shards"
mkdir -p "$ROOT_DIR/data/shards"

if [[ -n "$TICKERS" ]]; then
  echo "[4/6] Cào nhanh các mã chỉ định: $TICKERS..."
  "$PY" scraper/fetch_bctc.py \
    --source "$SOURCE_NAME" \
    --tickers "$TICKERS" \
    --data-dir data \
    --error-report data/shards/error_report_single.json \
    --delay-min 0.8 \
    --delay-max 1.5 \
    "${RESUME_FLAG[@]}"
else
  # Tải trước cache danh mục chỉ tiêu để các shard song song không ghi đè nhau
  if [[ "$SOURCE_NAME" == "vndirect" ]]; then
    "$PY" - <<'PYEOF'
import sys
from pathlib import Path
sys.path.insert(0, "scraper")
from fetch_bctc import _make_session, load_or_fetch_model_catalog
load_or_fetch_model_catalog(_make_session(), Path("data"))
PYEOF
  fi

  echo "[4/6] Cào toàn thị trường với $SHARDS luồng song song (delay ${DELAY_MIN}s–${DELAY_MAX}s)..."
  echo "      (Có thể nhấn Ctrl+C bất kỳ lúc nào; chạy lại script sẽ tự tiếp tục nhờ --resume)"
  PIDS=()
  for ((i = 0; i < SHARDS; i++)); do
    mkdir -p "$ROOT_DIR/data/shards/shard_$i"
    "$PY" scraper/fetch_bctc.py \
      --source "$SOURCE_NAME" \
      --shard-index "$i" \
      --total-shards "$SHARDS" \
      --data-dir data \
      --error-report "data/shards/shard_$i/error_report.json" \
      --delay-min "$DELAY_MIN" \
      --delay-max "$DELAY_MAX" \
      "${RESUME_FLAG[@]}" &
    PIDS+=($!)
  done

  FAILED_SHARD=0
  for pid in "${PIDS[@]}"; do
    if ! wait "$pid"; then
      FAILED_SHARD=1
    fi
  done
  if [[ "$FAILED_SHARD" -ne 0 ]]; then
    echo "Cảnh báo: có shard dừng bất thường — vẫn tiến hành gộp các file đã tải thành công." >&2
  fi
fi

# 5. Tải vốn hóa lịch sử, gộp all_bctc.parquet + value_screener.json + meta.json và validate
echo "[5/6] Tải vốn hóa lịch sử (Quy tắc 1 đô la), gộp all_bctc.parquet + value_screener.json + meta.json..."
"$PY" scraper/fetch_marketcap.py --output data/market_caps.json --companies data/companies.json || \
  echo "Cảnh báo: không cập nhật được market_caps.json, dùng lại file cũ (nếu có)." >&2
"$PY" scraper/merge_outputs.py --data-dir data --shards-dir data/shards --compression zstd
"$PY" scraper/validate.py --data-dir data --error-report data/error_report.json
rm -rf "$ROOT_DIR/data/shards"

if [[ "$NO_PUSH" -eq 1 ]]; then
  echo "[6/6] Đã chạy chế độ --no-push. Dữ liệu sẵn sàng trong thư mục data/."
  exit 0
fi

# 6. Đẩy sạch lên nhánh orphan 'data' mà không chạm vào nhánh 'main'
echo "[6/6] Đang đẩy snapshot mới lên nhánh orphan 'data'..."
TMP_WT="$(mktemp -d "${TMPDIR:-/tmp}/vn-bctc-data-XXXXXX")"
cleanup() {
  git worktree remove --force "$TMP_WT" >/dev/null 2>&1 || rm -rf "$TMP_WT"
  git branch -D data-publish-local >/dev/null 2>&1 || true
}
trap cleanup EXIT

git worktree add --detach "$TMP_WT" HEAD >/dev/null
rm -rf "$TMP_WT/data"
mkdir -p "$TMP_WT/data/tickers"
cp "$ROOT_DIR/data/companies.json" "$ROOT_DIR/data/meta.json" "$ROOT_DIR/data/error_report.json" "$ROOT_DIR/data/all_bctc.parquet" "$TMP_WT/data/"
[[ -f "$ROOT_DIR/data/value_screener.json" ]] && cp "$ROOT_DIR/data/value_screener.json" "$TMP_WT/data/"
[[ -f "$ROOT_DIR/data/valuation_data.json" ]] && cp "$ROOT_DIR/data/valuation_data.json" "$TMP_WT/data/"
[[ -f "$ROOT_DIR/data/market_caps.json" ]] && cp "$ROOT_DIR/data/market_caps.json" "$TMP_WT/data/"
cp -R "$ROOT_DIR/data/tickers/." "$TMP_WT/data/tickers/"

(
  cd "$TMP_WT"
  git checkout --orphan data-publish-local >/dev/null 2>&1
  git rm -rf --cached . >/dev/null 2>&1 || true
  git add -f data/companies.json data/meta.json data/error_report.json data/all_bctc.parquet data/tickers
  [[ -f data/value_screener.json ]] && git add -f data/value_screener.json
  [[ -f data/valuation_data.json ]] && git add -f data/valuation_data.json
  [[ -f data/market_caps.json ]] && git add -f data/market_caps.json
  git commit -m "data: update BCTC snapshot ($(date -u '+%Y-%m-%d %H:%M UTC'))" >/dev/null
  git push --force origin data-publish-local:data
)

# Làm mới cache jsDelivr cho file danh sách & metadata (nếu repo là Public)
REMOTE_URL="$(git remote get-url origin || true)"
if [[ "$REMOTE_URL" =~ github\.com[:/]([^/]+)/([^/.]+) ]]; then
  GH_USER="${BASH_REMATCH[1]}"
  GH_REPO="${BASH_REMATCH[2]}"
  echo "  -> Đang purge cache jsDelivr cho $GH_USER/$GH_REPO@data..."
  curl -fsS "https://purge.jsdelivr.net/gh/$GH_USER/$GH_REPO@data/data/companies.json" >/dev/null 2>&1 || true
  curl -fsS "https://purge.jsdelivr.net/gh/$GH_USER/$GH_REPO@data/data/meta.json" >/dev/null 2>&1 || true
  curl -fsS "https://purge.jsdelivr.net/gh/$GH_USER/$GH_REPO@data/data/value_screener.json" >/dev/null 2>&1 || true
  curl -fsS "https://purge.jsdelivr.net/gh/$GH_USER/$GH_REPO@data/data/valuation_data.json" >/dev/null 2>&1 || true
fi

echo "✅ Hoàn tất! Mở web và tải lại trang để xem dữ liệu mới."

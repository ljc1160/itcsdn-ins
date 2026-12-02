#!/usr/bin/env bash
# 子站部署：确保每日定时任务存在 → 拉取源码 → 本地抓取 → 构建，out/ 即 Nginx 站点目录
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
LOG_FILE="$SCRIPT_DIR/deploy.log"
CRON_LINE="0 5 * * * /bin/bash -lc '$SCRIPT_DIR/deploy.sh' >> $LOG_FILE 2>&1"
BUILD_DATA_FILE="$SCRIPT_DIR/../.cache/ins-articles.json"

cleanup() {
  rm -f "$BUILD_DATA_FILE"
}
trap cleanup EXIT

# 幂等安装每日 05:00 的定时任务；已有其他时间配置会被替换
install_cron() {
  local current
  current="$(crontab -l 2>/dev/null || true)"
  if printf '%s\n' "$current" | grep -Fqx "$CRON_LINE"; then
    echo "⏰ 定时部署已配置"
    return 0
  fi
  {
    printf '%s\n' "$current" | grep -Fv "$SCRIPT_DIR/deploy.sh" || true
    echo "$CRON_LINE"
  } | crontab -
  echo "⏰ 已添加每日 05:00 自动部署"
}

main() {
  install_cron
  cd "$SCRIPT_DIR/.."
  echo "开始更新 ins.itcsdn.com $(date '+%F %T')"
  git pull --ff-only --quiet
  npm ci

  # CI 数据文件由 GitHub Actions 维护；构建使用独立临时文件，避免定时任务弄脏工作区。
  export ARTICLES_OUTPUT_PATH="$BUILD_DATA_FILE"
  export ARTICLES_DATA_PATH="$BUILD_DATA_FILE"
  export ARTICLES_FALLBACK_PATH="$PWD/data/articles.json"
  npm run fetch
  npm run check:freshness

  # 清构建缓存，确保每次实查平台 API，不复用上次缓存的文章数据
  rm -rf .next
  npm run build
  echo "✅ ins.itcsdn.com 部署完成 $(date '+%F %T')"
}
main

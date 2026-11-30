#!/usr/bin/env bash
# 子站部署：拉取最新源码与数据 → 构建，out/ 即 Nginx 站点目录
set -euo pipefail

main() {
  cd "$(dirname "$0")/.."
  git pull --ff-only
  npm ci
  # 清构建缓存，确保每次实查平台 API，不复用上次缓存的文章数据
  rm -rf .next
  npm run build
  echo "✅ ins.itcsdn.com 部署完成"
}
main

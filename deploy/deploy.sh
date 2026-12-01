#!/usr/bin/env bash
# 子站部署：拉取最新源码与数据 → 构建，out/ 即 Nginx 站点目录
set -euo pipefail

main() {
  cd "$(dirname "$0")/.."
  git fetch --quiet
  # 定时任务每小时跑一次，没有新提交就不重复安装依赖和构建
  if git diff --quiet HEAD @{u}; then
    echo "⏭  无更新，跳过部署 $(date '+%F %T')"
    return 0
  fi
  git pull --ff-only
  npm ci
  # 清构建缓存，确保每次实查平台 API，不复用上次缓存的文章数据
  rm -rf .next
  npm run build
  echo "✅ ins.itcsdn.com 部署完成 $(date '+%F %T')"
}
main

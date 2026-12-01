#!/usr/bin/env bash
# 子站部署：确保每日定时任务存在 → 拉取最新源码与数据 → 构建，out/ 即 Nginx 站点目录
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
LOG_FILE="$SCRIPT_DIR/deploy.log"
CRON_LINE="0 5 * * * /bin/bash -lc '$SCRIPT_DIR/deploy.sh' >> $LOG_FILE 2>&1"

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
  git fetch --quiet
  # 没有新提交就不重复安装依赖和构建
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
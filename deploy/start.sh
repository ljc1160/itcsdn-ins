#!/usr/bin/env bash
# 子站本地入口：dev 调试（Next.js 开发服务器）或 preview 构建预览（静态导出）
set -euo pipefail

script_dir=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
cd "$script_dir/.."

if (( $# > 1 )); then
  printf '用法：bash deploy/start.sh [dev|preview]\n' >&2
  exit 1
fi
action=${1:-}
if [[ -z "$action" ]]; then
  [[ -t 0 && -t 2 ]] || { printf '请在终端中运行，或指定 dev、preview。\n' >&2; exit 1; }
  source "$script_dir/_menu.sh"
  action=$(select_deploy_action 'ITCSDN 技术雷达本地调试' \
    'dev|本地调试（Next.js 开发服务器）' 'preview|构建预览（静态导出）') || exit 0
fi

case "$action" in
  --help|-h) printf '用法：bash deploy/start.sh [dev|preview]\n'; exit 0 ;;
  dev|preview) ;;
  *) printf '请指定 dev 或 preview。\n' >&2; exit 1 ;;
esac

[[ -x node_modules/.bin/next ]] || npm ci

if [[ "$action" == dev ]]; then
  printf '本地地址：http://127.0.0.1:3002/（以终端输出为准）。原创专栏直连 api.itcsdn.com，不可达时显示空占位。按 Ctrl+C 停止。\n'
  exec npm run dev -- --port 3002
fi

npm run build
printf '预览地址：http://127.0.0.1:4179/（以终端输出为准）。需要 Python 3。按 Ctrl+C 停止。\n'
exec python3 -m http.server 4179 --bind 127.0.0.1 --directory out
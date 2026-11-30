#!/usr/bin/env bash

# Each item is a value and its label separated by |. Draw on stderr so callers
# can capture the selected value without capturing the menu.
select_deploy_action() {
  local title=$1 item key sequence i label selected=0
  shift
  local items=("$@")
  local count=$#

  printf '%s\n' "$title" >&2
  while :; do
    for (( i = 0; i < count; i++ )); do
      item=${items[i]}
      label=${item#*|}
      if (( i == selected )); then
        printf '\033[36m❯ %s\033[0m\n' "$label" >&2
      else
        printf '  %s\n' "$label" >&2
      fi
    done
    printf '↑/↓ 选择 · Enter 确认 · q 退出\n' >&2
    IFS= read -rsn1 key || return 1
    case "$key" in
      '') item=${items[selected]}; printf '%s\n' "${item%%|*}"; return 0 ;;
      q|Q) return 1 ;;
      $'\x1b')
        IFS= read -rsn2 -t 1 sequence || sequence=
        case "$sequence" in
          '[A'|'OA') selected=$(( (selected + count - 1) % count )) ;;
          '[B'|'OB') selected=$(( (selected + 1) % count )) ;;
        esac
        ;;
    esac
    printf '\033[%dA\033[J' "$((count + 1))" >&2
  done
}

#!/bin/bash
# deploy-flush.sh — 兼容壳（2026-12-23 起）
#
# 历史：Vercel 时代"唯一推送入口"，带部署预算闸门、rebase、promote-wait、prune。
# 现状：站点与 9 个 /api 已全部迁到 Cloudflare Pages，Vercel 只剩域名注册商；
#       预算闸门、每日 1 次构建、prune、promote 全部作废，
#       真实发布逻辑收敛到 scripts/cf-deploy.sh（CF Pages 无每日部署上限）。
#
# 保留本文件名是因为 publish-queue.sh / hybrid-cron-v3.sh / seo-deploy-only.sh /
# seo-deep-dryrun.sh 仍按这个名字调用。行为等价于 cf-deploy.sh。
#
# 用法：bash scripts/deploy-flush.sh [--no-wait|--check]
# 退出码：0 成功；非 0 需人工介入（合并冲突 / workflow 失败 / 线上验收不过）。
set -uo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
LOG_PREFIX="deploy-flush→cf"

echo "$LOG_PREFIX: 已改走 Cloudflare Pages（scripts/cf-deploy.sh）"

if bash "$ROOT/scripts/cf-deploy.sh" "$@"; then
  # 沿用旧行为：发布成功后后台通知 Bing（失败不影响发布结论）
  nohup bash "$ROOT/scripts/indexnow-auto.sh" >>"$ROOT/logs/indexnow-auto.log" 2>&1 &
  echo "$LOG_PREFIX: ✅ 发布成功，IndexNow 已后台提交"
  exit 0
fi

echo "$LOG_PREFIX: ❌ 发布未完成，见 logs/cf-deploy.log" >&2
exit 1

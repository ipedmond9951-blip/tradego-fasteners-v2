#!/bin/bash
# 部署窗口闸门：只在固定窗口内允许真构建，其余时间把提交攒在本地。
# 理由：日均真实构建 ≤3、构建额度是稀缺资源；内容/脚本改动随时产生，但没必要随时上线。
# 窗口按 Asia/Shanghai 判定（机器本地时区是 PST，不能用 date 直接比）。
#   DEPLOY_WINDOWS="00:00-01:00,09:00-11:00,17:00-19:00"  # 默认
#   DEPLOY_WINDOW_FORCE=1                                  # 紧急上线，跳过窗口判断
#
# 2026-12-02 加 00:00-01:00（零点窗口）：
#   Vercel 免费额度按北京时间零点重置，夜间部署任务与手工收尾都集中在零点后。
#   原先只有 09-11 / 17-19 两个窗口，零点任务每次都被窗口闸门拦下、提交空等 9 小时。
#   零点窗口只开 1 小时且仍受 deploy-budget.sh 硬性约束（日上限 3 次不变），
#   不会因为多开一个窗口就多烧额度。
DEFAULT_WINDOWS="00:00-01:00,09:00-11:00,17:00-19:00"
[ "${DEPLOY_WINDOW_FORCE:-0}" = "1" ] && exit 0
now=$(TZ=Asia/Shanghai date +%H%M)
for w in $(echo "${DEPLOY_WINDOWS:-$DEFAULT_WINDOWS}" | tr ',' ' '); do
  s=${w%-*}; e=${w#*-}
  s=${s/:/}; e=${e/:/}
  if [ "$now" -ge "$s" ] && [ "$now" -le "$e" ]; then
    exit 0
  fi
done
echo "⏸ 当前不在部署窗口（$(TZ=Asia/Shanghai date '+%F %H:%M' ) CST；窗口 ${DEPLOY_WINDOWS:-$DEFAULT_WINDOWS}）"
echo "   提交已保留在本地，到窗口自动推；紧急上线：DEPLOY_WINDOW_FORCE=1 bash scripts/deploy-flush.sh"
exit 1

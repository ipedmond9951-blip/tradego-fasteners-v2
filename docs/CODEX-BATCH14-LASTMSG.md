第十四批 15 篇文章已完成 D 类降级，实际改动 112 个字段；混写的项目/结构设计寿命已保留并与紧固件、涂层耐久表述拆开。执行记录在 [BATCH14-EXEC-20261223.md](/Users/zhangming/workspace/tradego-fasteners-v2/docs/BATCH14-EXEC-20261223.md)。

全站 9 项闸门均 **RC=0**。15 篇逐篇 `content_gate` 均为 **BLOCK=0**；其中 3 篇 RC=0，12 篇因备份中已有 true_leak、被 strict i18n 子闸门拦截而返回 RC=1。对照备份，15 篇均无新增 true_leak。未写 baseline、提交、推送或部署。

因此，全站闸门已通过，但逐篇 `content_gate` 的“全 RC=0”尚未达到；报告记录了原因和证据。
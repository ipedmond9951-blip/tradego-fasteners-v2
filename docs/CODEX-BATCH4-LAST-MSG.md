第四批本地整改已完成，未提交或部署。

- **D1：**15 篇各补 3 条 FAQ，共 45 组；`q`、`a` 均有 10 语种值，900 个字段非空。其余 65 篇 FAQ 未改。逐篇 `content_gate` 均为 BLOCK=0；其中 1 篇返回 RC=1，但只有历史 WARN。
- **D2：**按 live 闸门复核 22 篇；2 篇依据 `bolts-nuts` 的 `DIN 933/934 / ISO 4014` 补锚点，剩余 20 篇因没有可对应的产品事实源而不处理。当前 `std` 缺口降至 20。
- **D3：**完成 [SANS/ISO 替换审阅草案](</Users/zhangming/workspace/tradego-fasteners-v2/docs/SABS-REPLACEMENT-DRAFT-20261222.md>)。草案建议单独移除首页 ISO 1052 展示项，待负责人确认替换文案；ISO 官方目录将 ISO 1052:1982 标为已撤销。[ISO 记录](https://www.iso.org/standard/5538.html)
- **D4：**压缩 4 个英文 title，处理 1 组重复 meta；修复 173 篇文章中的 3,406 个失效产品详情链接。复扫 20,053 个文章/产品链接，失效目标为 0。孤儿检查仍报 89 篇，其中 72 篇没有安全的自动补链候选。

指定全套闸门最终均为 **RC=0**：GEO 均分 96.3（435 篇；`70–84` 18 篇、`85+` 417 篇），重复句/段/模板文为 0，语种污染为 0，TypeScript 通过。URL 闸门另报 27 条跨语种 canonical 策略告警、畸形 URL 为 0。逐项结果和待人工确认项见[执行报告](</Users/zhangming/workspace/tradego-fasteners-v2/docs/BATCH4-EXEC-20261222.md>)。

文章备份位于 `backups/articles-20261222-batch4/`，共 435 个 JSON。回滚命令已写入报告。FAQ 非英语值已机器翻译，建议再做母语术语与语气审校；readiness JSON 的 `std=127` 与 live 闸门的 22 不一致，也已记录待处理。
第十五批单篇本地整改已完成。10 种语言的 sec2 正文已去掉 D 类镀层年数承诺，并修正该段原有的重复定性句和不平衡 `<p>` 标签；标准号、材质、牺牲阳极、检验说明和 3–5 倍成本关系均保留。表格、FAQ、description、metaDescription 未发现其他 D 类年数承诺。

执行记录在[第十五批报告](</Users/zhangming/workspace/tradego-fasteners-v2/docs/BATCH15-EXEC-20261223.md>)，文章改动在[目标 JSON](</Users/zhangming/workspace/tradego-fasteners-v2/content/articles/zim-construction-anchor-bolts-rfq-template-corrosion-resistance.json>)。回滚可用报告中的单篇 `cp` 命令。

指定闸门中，全局 9 项有 8 项 RC=0；`content_gate --slug` 为 RC=1，但契约 BLOCK=0、WARN=0。原因是既有 i18n `true_leak` 6 条，本次前后位置和数量相同，新增 0；我没有改无关字段或写 baseline。冻结期内未 commit、push 或部署。
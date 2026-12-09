# GEO 内容流水线 · 进度台账

> 定时任务「GEO 每日内容流水线」每轮先读本文件，取第一个 `state=待做` 的批次执行；完成后把该批 `state` 改为 `done` 并补上日期与 commit。
> 覆盖口径：`src/lib/products.ts` 全站 106 族，`src/lib/productGeoCopy.ts` 已覆盖 40 族（首轮 20 + 2026-12-09 第二轮 20），**剩余 66 族 = 14 批**。

## 规则

- 每批 ≤5 族，单批产出约 17–20k 字符；超出会掉质量
- 优先级：P1 规格级长尾（DIN/ISO/ASTM/SABS 编号页 + grade/class 变体）→ P2 高意图配件族 → P3 边缘品类（防水/型材/钢丝类，弱相关，最后做，也可跳过）
- 每批必须过：词数区间 → FAQ 恰 3 条 → 硬禁扫描 0 → 事实卡数字全在 → `tsc` 0 错 → `q: ""` 为 0 → 线上抽检
- 不达标就地修，最多 2 次；仍不达标则该族跳过并在下方记录原因，不阻塞整批

## 批次清单

| 批次 | 优先级 | slug 列表 | state | 完成日期 | commit |
|---|---|---|---|---|---|
| 1 | P1 | din933-hex-bolt-grade-8-8-hdg, din931-hex-bolt-grade-8-8-hdg, hex-bolt-grade-10-9-hdg, iso-4014-hex-bolt-class-8-8, astm-a325-structural-bolt-set | done | 2026-12-10 | 65c35022 |
| 2 | P1 | hex-flange-bolt-din6921-grade-8-8, din934-hex-nut-class-8-hdg, din934-hex-nut-class-10, heavy-hex-nut-astm-a563-2h, flange-lock-nut-din6923-serrated | 待做 | | |
| 3 | P1 | threaded-rod-din975-grade-4-8, threaded-rod-grade-8-8-hdg, astm-a193-b7-stud-bolts, flat-washer-din125-hdg, spring-washer-din127 | 待做 | | |
| 4 | P1→P2 | structural-washer-din6916, anchor-bolts-sabs-153, duplex-nails, hanger-bolts, solar-brackets | 待做 | | |
| 5 | P2 | rivet-nuts, flange-nuts, cap-nuts, wing-nuts, coupling-nuts | 待做 | | |
| 6 | P2 | ground-screws, lock-washers, ptfe-nuts, eye-screws, semi-tubular-rivets | 待做 | | |
| 7 | P2 | solar-hooks, solar-clamps, drywall-anchors, j-bolts, umbrella-head-roofing-nails-hdg | 待做 | | |
| 8 | P2 | ring-shank-roofing-nails, stainless-steel-roofing-nails, roofing-nails-pvc-washer, tek-roofing-screws-epdm, drywall-screws-fine-thread | 待做 | | |
| 9 | P2 | drywall-screws-coarse-thread, tek-screws-hex-washer-head-10, tek-screws-wafer-head-12, stainless-tek-screws-410, sleeve-anchor-hdg | 待做 | | |
| 10 | P2 | wedge-anchor-stainless-304, drop-in-anchor-stainless-316, chemical-anchor-eta, concrete-screw-anchor-7-5mm, internal-expansion-bolt | 待做 | | |
| 11 | P2 | threaded-rod-stainless-304, steel-strip-nails, hex-head-wood-screws-hdg, self-tapping-pan-head-screws, solar-end-clamp | 待做 | | |
| 12 | P2 | solar-mid-clamp, chemical-anchor-capsule, butyl-tape, asphalt-flash-band | 待做 | | |
| 13 | P3 | non-woven-fabric, waterproof-coating, waterproof-membrane | 待做 | | |
| 14 | P3 | metal-brackets, aluminum-profiles, steel-channels, binding-wire | 待做 | | |

## 完成后：阶段 B

14 批全部 done 后，转向 Gemini 建议的后续项：

- B1 双品对比 / 选型指南模块（Verdict_Summary / 4 维对比 / Pitfall_Warnings / Buyer_FAQ），每轮 1 篇
- B2 核心产品页多语种本地化正文块（西 / 法 / 葡 / 阿优先，每批 5 产品 × 单语种 × 4 字段）

## 运行记录

（每轮一行：日期 / 批次 / 结果 / commit / 线上抽检）

- 2026-12-10 / 批 1（DIN933 8.8 HDG、DIN931 8.8 HDG、10.9 HDG、ISO 4014 8.8、ASTM A325 套装）/ 千问一次成稿 20.7k 字符，5 族全部落区间（summary 133–140 词、contrast 109–126、not suitable 66–78、FAQ 各 3 条、H1 44–50 字符、meta 141–151 字符），硬禁扫描 0 命中、事实卡数字全在、tsc 0 错、`q: ""` 为 0 / commit 65c35022 / 线上抽检：批 1 部署 c426347f READY 并已切三个生产域名，抽检 din933 与 astm-a325 两族 —— title、description、h1 均为新文案，Compare with / Not suitable for 均在页，FAQPage 各 8 条（原 5 + GEO 3），zh 页面零泄漏

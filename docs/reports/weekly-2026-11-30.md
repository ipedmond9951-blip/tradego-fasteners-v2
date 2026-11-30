# SEO/GEO 周检 2026-11-30

生成：2026-11-30 09:00 CST｜站点 https://www.tradego-fasteners.com｜只读体检

规则：见 `docs/WEEKLY-AUDIT-SPEC.md`（每项都有阈值和处置动作）

## 1. GSC 读数

| 指标 | 当前 | 说明 |
|---|---|---|
| 点击 | 273 |  |
| 展示 | 26200 |  |
| CTR | 1.0% | <0.8% → P2 |
| 均排 | 13.1 |  |
| 已索引 | 1300 | 周环比 −5% → P1 |
| 未收录 | 4050 | 周环比 +10% → P1 |
| sitemap 条数 | 4101 |  |
| 结构化报错 | 沿用 11-25 记录：Review 175 / Video uploadDate 204 / Product price=0 36（本轮未逐项重读） |  |
| 重定向页 | 2104 |  |

INDEXED 环比：+28

NOT_INDEXED 环比：-430

快照日期：2026-11-24（6 天前）

阈值：索引 −5% / 未收录 +10% → P1；CTR <0.8% → P2。


## 2. 站点技术（12 项）

```
🔎 上线后复核 https://www.tradego-fasteners.com
页面          状态     title  desc hreflang  结论
首页 en       200       54   139       11  OK
首页 zh       200       32   134       11  OK
FAQ         200       60   152       11  WARN  ← title 60 接近上限
About       200       55   112       11  OK
Documents   200       59   134       10  WARN  ← title 59 接近上限
联系页         200       39   143       11  OK
产品列表        200       47   143       11  OK
产品详情        200       41   105       11  OK
文章列表        200       49   157       11  FAIL  ← desc 157>155
文章详情        200       45   139       11  OK
zh 产品列表     200       17    76       11  OK
无前缀 308     308        -     -        -  OK  → https://www.tradego-fasteners.com/industry/roofing-screws-vs-ibr-nails/

合计: FAIL 1 / WARN 2 / 共 12 项
```

- **P0**：技术复核未通过且无未推提交 → 线上回归，当天回滚或热修

## 3. 内容（闸门 / 模板文 / 语种混排 / 金额断言）

```
完全干净: 261 (98%) | 有 BLOCK: 0 (0%) | 新增 BLOCK: 0 篇（存量问题已按 /Users/zhangming/workspace/tradego-fasteners-v2/content/contract-baseline.json 放过）
```

```
模板文：0 / 281 篇（阈值 50%），命中小节 0 个
```

```
正文语种污染：english 0 处 / script 0 处 / label 1 处（无谓语、词组型，如产品名列表）/ noise 0 处
涉及文章 1 篇
  construction-building-self-tapping-screws-tco-analys english  0 script  0
```

```
金额断言：370 处 / 29 篇，其中价格语义上下文 0 处
  morocco-casablanca-port-fastener-import-procedure.json     金额  89  价格语义   0
  zimbabwe-construction-megaprojects-fastener-demand.json    金额  29  价格语义   0
  togo-lome-port-fastener-import-procedure.json              金额  28  价格语义   0
```

- ✅ 内容闸门 0 BLOCK


## 4. GEO 可摘性

```
篇数 266 | 平均 96.3 | A 90+:230 B 80-89:28 C 70-79:7 D 60-69:1 E <60:0
首段复述标题(echo): 12 篇 | FAQ 不足 3 条: 0 篇 | 实体密度<2/千词: 4 篇

最差 5 篇:
 69  p1=74  echo=1 qh=0.14 ent=15.4 faq=6/49/q1.0  roofing-top-nails-roof-top-nails-guide
 72  p1=59  echo=1 qh=0.33 ent=2.2  faq=3/90/q1.0  fastener-lubrication-thread-locking-guide
 72  p1=63  echo=1 qh=0.5  ent=2.2  faq=3/91/q1.0  south-africa-sabs-fastener-import-requirements
 72  p1=59  echo=1 qh=0.67 ent=2.1  faq=3/90/q1.0  zimbabwe-mining-fastener-grade-selection
 74  p1=23  echo=1 qh=0.29 ent=5.7  faq=5/88/q1.0  nigeria-lekki-port-construction-fastener-logistics
```

```
   95  imperial-metric-hex-nut-export-guide                 entity
   95  lock-nuts-flange-nuts-vibration-proof-guide          entity
   95  zimbabwe-mining-fastener-grade-selection             entity
   97  algeria-fastener-market-complete-guide               ok
   97  bolt-grade-markings-guide                            ok
   97  cameroon-fastener-market-complete-guide              ok
```

- ✅ GEO 均分 96.3 ≥70
阈值：GEO 均分 <70 → P1；<60 → P0。


## 5. 文案合规（认证 / 价格 / 地域）

```
✅ 文案体检通过：src 与 llms.txt 无过界表述
```

- ✅ UI 与 llms.txt 无过界表述

```
      [ZH-持有] 在南非，政府资助的建筑工程和公共基础设施项目必须使用通过SABS标志认证的紧固件。
      [ZH-持有] 津巴布韦的大多数项目均接受通过SABS或DIN认证的紧固件。
  zambia-copper-mining-fasteners-grade-selection-2026  1
      [JA-取得] 南部アフリカ開発共同体（SADC）の加盟国全域に供給する事業では、SABS認証を取得することで、同等の技術要件を維持しながら、より広い市場へのアクセスが可能になります。
```

- **P1**：文章里仍有 2 处「持有认证」类表述（按批次清，改完跑 check-cert-claims 复验）
```
  south-africa-fastener-market-case-study.json               金额  16  价格语义   0
  rwanda-construction-fastener-market-2026.json              金额  15  价格语义   0
  zim-construction-anchor-bolts-supplier-evaluation-corrosion-resistance.json 金额  13  价格语义   0
```


## 6. 上线与部署预算

```
未推提交: 0
工作区脏文件: 3
❌ 已达每日部署预算，本次 push 被拦下。
   原因: 每次部署都会新增 1–1.9GB 产物并重写全站预渲染缓存，Hobby 免费额度扛不住高频部署。
   把改动合并成一次提交再推；确需立即部署: DEPLOY_FORCE=1 git push
审计: 2026-11-30T08:31:02+08:00 exit 1 连续失败 7
```


## 7. 本周行动

共 **P0 1 条 / P1 1 条**。按 `docs/WEEKLY-AUDIT-SPEC.md` 处置：P0 当天、P1 本周内、P2 记录观察。

每条的定位命令见上文各节；修完重跑 `bash scripts/weekly-audit.sh` 复验。

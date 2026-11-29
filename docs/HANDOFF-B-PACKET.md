# B 线外包任务包（HANDOFF-B-PACKET）

> 用途：把 B 区内容整改交给任意具备文件读写能力的外部 Agent（WorkBuddy/CodeBuddy、千问办公 Agent 等）。
> 发包方（本线）只负责**规范与验收**，不参与逐条改写。
> 生效日期：2026-11-29。所有数字以**实跑脚本**为准，本包只给入口和阈值。

## 1. 仓库与坐标

- 仓库根：`/Users/zhangming/workspace/tradego-fasteners-v2`
- 内容文件：`content/articles/*.json`（281 篇，每篇 10 语种：zh/hi/ru/ar/es/fr/de/pt/ja/en）
- 规范正本：`docs/skills/seo-geo-site-spec.SKILL.md`
- 经验库：`docs/CONTENT-CONTRACT.md`（编号已到 292，落笔前取当前最大号 +1 并注明"外包批次"）
- 分区名单：`docs/seo-geo-main-owned-40-2026-1125.csv`（A 区 39 个 slug）

## 2. 范围与禁碰（违反即整批退回）

1. **只改 B 区**：A 区 39 篇（名单见上）一律不碰；`docs/TWO-LINE-SYNC-2026-1126.md` 里"A 线已改、B 线不得回写"清单同样不碰。
2. **只改 `content/articles/*.json` 与 `docs/`**；`src/**`、`next.config.ts`、`robots`、sitemap、产品页数据、任何脚本一律不改。
3. **不 push、不部署**。今天（CST 11-29）部署预算已 3/3 用满，只允许本地 commit。
4. 不改文件名、不改 slug、不新建页面 URL；缺目标页的内链摘成纯文本，不造新地址。

## 3. 四个待办缺口（清单文件在 repo 内）

| 缺口 | 规模 | 清单 / 判定入口 |
|---|---|---|
| 正文缩水（低于本语种自身中位线） | 3124 节 / 185 篇，其中空壳 244 节 | `docs/w3-remaining-r-t9v.csv` |
| 跨篇逐字重复（整段 ≥3 篇相同即 FAIL） | 61 组 / 254 实例 | `docs/w4-dup-r-t9v.csv` |
| 语言纯度（整段外语、标题级英文、裸 slug 串） | 63 处 | `scripts/lang_mix_audit.py`、`scripts/check-body-lang.py` |
| 冻结 12 篇的跨语种错链 | 947 处 | `scripts/check-internal-links.py`（等 A 线解冻裁决，**本轮不动**） |

## 4. 规范要点（细则一律以 `docs/skills/seo-geo-site-spec.SKILL.md` 为准）

- **N1 语言纯度**：正文/FAQ 只用该语种；产品名、标准号（DIN/ISO/SABS）、型号可保留原写法；标题不得整句英文。
- **N2 长度**：英文正文 ≥1600 词、中文 ≥2000 字、其余语种按**自身库存中位线**（禁止拿英文比例判 CJK），见 `scripts/check-body-len-median.py`。
- **N3 内链**：每篇每语种 ≥3 条且必须指向**本语种**前缀；同页锚不计；缺目标页摘锚。
- **N4 FAQ**：答案 120–450 字符（英文 80–95 词），问句不得跨语种错挂。
- **N5 口径红线**：
  - 认证只写"按 SABS 1195 / DIN / ISO 生产"或"证书按订单要求提供"，不写持有/未持有；
  - 地名只写 China，不写具体厂址城市承诺；
  - 价格只讲五层成本结构（原料/模具/表面处理/包装/运费），**不给数字**；
  - 交期写"按订单核算/按航次报价"；MOQ 只讲模具摊销；
  - 不写无出处百分比、不写装饰性市场规模数字。
- **N6 结构化数据只描述可见内容**；本项目 B 线不改代码，故不涉及。

## 5. 执行纪律（不遵守会互相踩文件）

1. 动手前跑写锁：`python3 scripts/article-claim.py claim <slug>`（owner 写 `handoff-external`，TTL 30 分钟），完成后 `release`。
2. 改 JSON 必须用 `scripts/json_rewrite.py` 的 `jr.load` / `jr.dump_same` 按 HEAD 缩进回写，**禁止整文件重排**。
3. 一文件一提交，message 形如 `fix(seo): <slug> <缺口类型> (handoff/<批次号>)`。
4. 每篇改完立即自查三件套：`faq_audit.py --slug`、`content_gate.py --slug`、`geo_audit.py --slug`，任一 FAIL 就地修，不留给验收。
5. 单进程串行，不并发跑模型通道（4 进程并发会打爆共享配额）。

## 6. 验收（发包方只跑这些，不看你改了什么）

```bash
python3 scripts/faq_audit.py --brief                       # 问句异常必须 0
python3 scripts/check-internal-links.py                    # B 区跨语种错链必须 0
python3 scripts/check-body-len-median.py                   # 缩水节必须 0
python3 scripts/check-body-lang.py                         # 语言纯度必须 0
python3 scripts/faq-numeric-scan.py --scope faq --region b # PRICE/FREIGHT/COMMIT 必须 0
python3 scripts/content_gate.py --all                      # 不得新增 BLOCK
bash  scripts/check-article-schema.sh                      # 281/281
python3 scripts/dedupe-*.py                                # 重复组必须 0
```

阈值口径：以上任一项非 0，**整批退回**，不接受"部分完成"。

## 7. 回执格式（每批必须给这七项）

1. 改了多少篇 / 多少节（按语种分列）；
2. 上述八条验收命令的**原始输出末行**；
3. 修法说明：是补译、扩写、还是按本语种重写（各占几篇）；
4. 遇到的冲突与处理（尤其撞上 A 区、撞上已冻结篇的，一律停手上报）；
5. 新增经验编号（`docs/CONTENT-CONTRACT.md` 续号）；
6. 剩余未清项与原因；
7. `git log --oneline -n <本批笔数>` 与 `git status --short` 快照。

## 8. 启动指令（原样贴给外部 Agent）

```
仓库 /Users/zhangming/workspace/tradego-fasteners-v2，先读 docs/HANDOFF-B-PACKET.md，
按第 2 节禁碰范围和第 5 节执行纪律，处理第 3 节四个缺口，
每批完成后按第 7 节给我回执，不要 push、不要改 src/、不要碰 A 区 39 篇。
```

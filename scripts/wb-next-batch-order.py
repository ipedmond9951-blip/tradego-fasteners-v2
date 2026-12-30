#!/usr/bin/env python3
"""自动生成下一批 WorkBuddy 短正文扩写工单。

用法：
  python3 scripts/wb-next-batch-order.py --batch 11 [--count 5] [--session wb-geo-shortbody-b11]
      [--out ~/WorkBuddy/GEO-SEO-派工单-短正文批次11-20261230.md]

逻辑：
  1. 读 logs/short-body-remaining.md，取仍为 [ ] 的行，按现有 en 词数升序取前 N 篇；
  2. 对每篇读 content/articles/<slug>.json，列出已有 section id（供 wb 避重）；
  3. 按 docs/workbuddy-sop-shortbody.md 的固定口径套模板出单：
     每篇 5–7 新节、en 1,950–2,250、逐节 zh ≥ en×0.30、10 语种 heading、faq 末节、红线禁令；
  4. 不出具体选题，只给"三层覆盖 + 必须避开已有 id"，选题由 wb 按 SOP §3 自拟。
"""
import argparse, json, os, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
LEDGER = ROOT / "logs/short-body-remaining.md"
LEDGER_B = ROOT / "logs/short-body-remaining-b.md"
ART = ROOT / "content/articles"

TEMPLATE = """# WorkBuddy 派工单 · 短正文扩写 第 {batch} 批（{date}）

> **开工第一步：完整读 `docs/workbuddy-sop-shortbody.md`（保姆级规范 v1）**，本单只给"哪几篇 + 各篇已有节"，选题由你按规范 §3 自拟。
> 仓库：`/Users/zhangming/workspace/tradego-fasteners-v2`。只改本单 {n} 篇，别的文件一律不碰。
> **本批结束不要等下一个人工确认，按 §9 滚动协议直接收尾回话。**

## 一、本批 {n} 篇与必须避开的已有小节

{articles}
## 二、本批硬要求

1. 每篇补 **5–7 个新节**，en 整篇写到 **1,950–2,250**（禁止只贴 1,680 线）。
2. 每节 `heading` **10 语种齐全**；`body` **只写 en/zh**（不要写其它语种 body）。
3. 每节 zh 完整度：**去标签字符数(zh) ≥ 去标签字符数(en) × 0.30**（规范 §3.2）。
4. 新节 id 用 kebab-case、全篇唯一，**不得复用上表已有 id**，主题不得与已有节重复。
5. `faq` 必须保持最后一节，新节一律插在它之前。
6. 红线（命中整批作废）：产地只写 `China`（禁 Weifang/Shandong/潍坊/山东）、禁认证持有类表述（只引标准号）、禁价格/单价/计价基准、禁交期天数、禁寿命年限、禁编造产能与客户数。
7. 内链只链站内真实路径且**必须带尾斜杠**；不确定就不加。
8. **内链语种必须与正文语种一致**：`body.zh` 里只能写 `href="/zh/..."`，`body.en` 里写 `href="/en/..."`；
   往 zh 正文里塞 `/en/` 链接会被 `check-internal-links.py` 判为「跨语种错链」（批次 B2 已因此返工一次）。
9. 每篇 zh 正文合计至少 3 条 `/zh/` 内链（`/zh/products/...` 或 `/zh/industry/...`），否则该槽不达标。

## 三、逐篇自检（每篇 PASS 再下一篇）

```bash
cd {root}
{cmds}
```

五篇都 PASS 后再跑：

```bash
python3 scripts/content_gate.py | grep -E "完全干净|有 BLOCK"
python3 scripts/check-claims.py
python3 scripts/check-internal-links.py | tail -3
```

## 四、交付

- 报告：`~/WorkBuddy/reports/wb-shortbody-batch{batch}-{date}.md`（格式见规范 §3 步骤 5）
- 台账：`~/WorkBuddy/GEO-SEO-SHARED-STATUS.md` §6 认领表（session `{session}`）+ §4 一行日志
- 回话 ≤10 行、不写"已上线"
- **不提交、不推送、不跑 `cf-deploy.sh`、不动 `content/contract-baseline.json`**
"""


def pending(ledger=None):
    rows = []
    for line in (ledger or LEDGER).read_text().splitlines():
        m = re.match(r"\| \[ \] \| (\d+) \| (\d+) \| ([a-z0-9-]+) \|", line.strip())
        if m:
            rows.append((int(m.group(2)), m.group(1), m.group(3)))
    rows.sort()
    return rows


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--batch", required=True)
    ap.add_argument("--count", type=int, default=5)
    ap.add_argument("--session", default=None)
    ap.add_argument("--date", default="20261230")
    ap.add_argument("--out", default=None)
    ap.add_argument("--ledger", default="logs/short-body-remaining.md", help="台账路径（阶段 B 用 logs/short-body-remaining-b.md）")
    a = ap.parse_args()

    rows = pending(Path(os.path.expanduser(a.ledger)) if a.ledger.startswith("~") else ROOT / a.ledger if not a.ledger.startswith("/") else Path(a.ledger))
    if not rows:
        print("无剩余篇目")
        return 0
    pick = rows[: a.count]
    arts, cmds = [], []
    for i, (wc, num, slug) in enumerate(pick, 1):
        d = json.loads((ART / f"{slug}.json").read_text())
        ids = [s["id"] for s in d["sections"]]
        need = max(5, min(12, -(-(2000 - wc) // 230)))
        extra = f"- 本篇现 {wc} 词，按 ~230 词/节测算**至少需补 {need} 个新节**（宁多勿少，目标 1,950–2,250）"
        arts.append(
            f"### {i}. `{slug}`（现 en {wc} 词，台账第 {num} 行，节数 {len(ids)}）\n"
            f"- 已有 id（**必须避开、不得重复主题**）：`{'` / `'.join(ids)}`\n"
            f"- 建议覆盖三层：规格判据（等级/尺寸/标准号）· 工艺失效（工序/失效模式/检验项）· 采购落地（询价要素/验货/包装/单据）\n"
            f"{extra}\n"
        )
        cmds.append(f"python3 scripts/content-qa-batch.py {slug} --fix")

    session = a.session or f"wb-geo-shortbody-b{a.batch}"
    text = TEMPLATE.format(
        batch=a.batch, date=a.date, n=len(pick), articles="\n".join(arts),
        cmds="\n".join(cmds), root=ROOT, session=session,
    )
    out = Path(os.path.expanduser(
        a.out or f"~/WorkBuddy/GEO-SEO-派工单-短正文批次{a.batch}-{a.date}.md"))
    out.write_text(text)
    print(f"order: {out}")
    print("session:", session)
    for wc, num, slug in pick:
        print(f"  {slug} ({wc})")
    return 0


if __name__ == "__main__":
    sys.exit(main())

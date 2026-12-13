#!/usr/bin/env python3
"""geo-parse-batch.py — 千问产出正文 → 结构化字段（含脏数据清洗）

2026-12-11 起替代 /tmp/parse_geo.py 作为唯一解析器。相对旧版的改动：

1. 先清界面残句再切块。旧版只在块级截「回到本条开头」，但千问的流式状态是
   三行独立输出：
       正在生成回答
       已用 1 分 45 秒
       回到本条开头
   夹在最后一个族 Meta 与下一段之间时，`Meta:` 的贪婪捕获会把前两行吞进去，
   结果 meta 变成「…rackets. 正在生成回答 已用 1 分 45 秒」。批 2 就栽在这里。
2. 字段级 sanitize：截断残句、去掉行尾中文标点、压缩空白。
3. 清洗后仍含中日韩字符的字段直接判 CONTAMINATED（不静默裁剪、不静默通过），
   由调用方决定重发还是人工改。
4. 校验口径与任务书一致：summary 90–140 / contrast 80–130 / notSuitable 45–80
   词，FAQ 恰 3 条，H1 ≤60 字符，meta 135–155 字符；另加硬禁词扫描。

用法：
  python3 scripts/geo-parse-batch.py /tmp/qwen_out_b2.txt slug1,slug2,... 
  python3 scripts/geo-parse-batch.py <file> <slugs> --json /tmp/parsed.json
退出码：0 = 全部达标；1 = 有族不达标（明细在 stdout）
"""
import json
import re
import sys

RESIDUE_LINE = re.compile(
    r"^\s*(?:正在生成(?:回答)?|已用\s*\d+\s*[分秒]|思考中|正在思考|回到本条开头"
    r"|AI 可能产生不准确的信息|内容由 AI 生成.*|把这.*个族.*|帮我.*|请把.*|按照.*|Tab)\s*$"
)
RESIDUE_INLINE = re.compile(
    r"(?:正在生成(?:回答)?|已用\s*\d+\s*[分秒]+|思考中|正在思考|回到本条开头|AI 可能产生不准确的信息)"
)
CJK = re.compile(r"[\u3000-\u303f\u4e00-\u9fff\uff00-\uffef]")
TAIL_PUNCT = "。，、；：（）【】“”‘’ "
BANNED = [
    (re.compile(r"\$\s?\d"), "价格"),
    (re.compile(r"\bMOQ\b|minimum order", re.I), "MOQ"),
    (re.compile(r"\blead time\b|\bdelivery time\b|\bin \d+ (?:days|weeks)\b", re.I), "交期"),
    (re.compile(r"\btransit time\b|\bsea freight days\b|\barrival time\b", re.I), "海运天数"),
    (re.compile(r"\bproduction capacity\b|\bmonthly output\b", re.I), "产能"),
]
LABELS = "Summary|Contrast|Not suitable for|FAQ \\d|H1|Meta"


def clean_body(text):
    lines = [l for l in text.splitlines() if not RESIDUE_LINE.match(l)]
    body = "\n".join(lines)
    # 任务书回显区之前的正文起点：取最后一个 ``` 之后
    fence = body.rfind("```")
    if fence >= 0:
        body = body[fence + 3:]
    cut = body.find("AI 可能产生不准确的信息")
    if cut > 0:
        body = body[:cut]
    # 「回到本条开头」是回答的真正结尾。它后面跟的是千问自己追加的下一步提示
    # （如「把这 5 个族的六个字段整理成一份 CSV 草稿…」），2026-12-12 批 3 就是被这句
    # 糊进了最后一个族的 Meta（148 → 261 字符）。在第一个标记处整体截断。
    for endmark in ("回到本条开头",):
        i = body.find(endmark)
        if i >= 0:
            body = body[:i]
    return body


def sanitize(value):
    """截断残句 → 去掉行尾中文标点 → 压缩空白。返回值里若仍含 CJK，调用方判污染。"""
    v = RESIDUE_INLINE.split(value)[0]
    v = " ".join(v.split())
    while v and v[-1] in TAIL_PUNCT:
        v = v[:-1].rstrip()
    return v


def parse(path, batch):
    body = clean_body(open(path, encoding="utf-8").read())
    # 桌面版「复制」出来的纯文本，第一个 slug 顶在文件第 1 行、前面没有换行，
    # 而切块正则要求 `\n{slug}`。补一个前导换行，否则每批第一族必 MISSING
    # （旧版靠操作者手动 `text = '\n' + text` 规避，见 geo-seo-orchestration 坑 2）。
    body = "\n" + body
    out = {}
    for slug in batch:
        m = re.search(rf"\n{re.escape(slug)}\s*\n+\s*Summary:", body)
        if not m:
            out[slug] = None
            continue
        seg = body[m.start():]
        stop = len(seg)
        # 通用边界：任何「slug 行 + 空行 + Summary:」都算下一族。
        # 只靠 batch 列表切块时，slug 名写错一个字就会让上一族的 Meta 吞掉下一族开头
        # （2026-12-11 实测：slug 传错时 meta 从 144 涨到 177 字符）。
        nb = re.search(r"\n([a-z0-9][a-z0-9-]{3,})\s*\n+\s*Summary:", seg[10:])
        if nb:
            stop = min(stop, nb.start() + 10)
        for other in batch:
            if other == slug:
                continue
            mm = re.search(rf"\n{re.escape(other)}\s*\n+\s*Summary:", seg[10:])
            if mm:
                stop = min(stop, mm.start() + 10)
        block = seg[:stop]

        def grab(label):
            mm = re.search(
                rf"{label}:\s*(.+?)(?=\n(?:{LABELS}):|\Z)", block, re.S
            )
            return sanitize(mm.group(1)) if mm else ""

        faqs = []
        for i in (1, 2, 3):
            mm = re.search(rf"FAQ {i}:\s*(.+?)(?=\n(?:FAQ \d|H1|Meta):|\Z)", block, re.S)
            if mm:
                faqs.append(sanitize(mm.group(1)))
        out[slug] = {
            "summary": grab("Summary"),
            "contrast": grab("Contrast"),
            "notSuitable": grab("Not suitable for"),
            "faqs": faqs,
            "h1": grab("H1"),
            "meta": grab("Meta"),
        }
    return out


def check(slug, v):
    if not v or not v["summary"]:
        return ["MISSING"], []
    errs, warns = [], []
    for f in ("summary", "contrast", "notSuitable", "h1", "meta"):
        if CJK.search(v[f]):
            errs.append(f"{f} CONTAMINATED（清洗后仍含中文）")
    for f in ("summary", "contrast", "h1", "meta"):
        for pat, label in BANNED:
            if pat.search(v[f]):
                errs.append(f"{f} 硬禁{label}")
    w = lambda s: len(s.split())
    if not 90 <= w(v["summary"]) <= 140:
        errs.append(f'summary {w(v["summary"])} 词（90–140）')
    if not 80 <= w(v["contrast"]) <= 130:
        errs.append(f'contrast {w(v["contrast"])} 词（80–130）')
    if not 45 <= w(v["notSuitable"]) <= 80:
        errs.append(f'notSuitable {w(v["notSuitable"])} 词（45–80）')
    if len(v["faqs"]) != 3:
        errs.append(f'FAQ {len(v["faqs"])} 条（应 3）')
    if any("?" not in f for f in v["faqs"]):
        warns.append("有 FAQ 问句不含问号（拆分前需人工看）")
    if len(v["h1"]) > 60:
        errs.append(f"H1 {len(v['h1'])} 字符（≤60）")
    if not 135 <= len(v["meta"]) <= 155:
        errs.append(f"meta {len(v['meta'])} 字符（135–155）")
    return errs, warns


def main():
    if len(sys.argv) < 3:
        print(__doc__)
        return 2
    path, batch = sys.argv[1], sys.argv[2].split(",")
    dump = None
    if "--json" in sys.argv:
        dump = sys.argv[sys.argv.index("--json") + 1]
    data = parse(path, batch)
    bad = 0
    for slug in batch:
        v = data[slug]
        errs, warns = check(slug, v)
        if errs:
            bad += 1
        head = "MISSING" if not v or not v["summary"] else (
            f"sum{len(v['summary'].split())} con{len(v['contrast'].split())} "
            f"ns{len(v['notSuitable'].split())} faq{len(v['faqs'])} "
            f"h1{len(v['h1'])} meta{len(v['meta'])}"
        )
        mark = "✓" if not errs else "❌"
        print(f"{mark} {slug}  {head}")
        for e in errs:
            print(f"    ✗ {e}")
        for wn in warns:
            print(f"    ! {wn}")
    if dump:
        with open(dump, "w", encoding="utf-8") as fh:
            json.dump(data, fh, ensure_ascii=False, indent=2)
        print(f"→ {dump}")
    print(f"\n{len(batch) - bad}/{len(batch)} 族达标")
    return 0 if bad == 0 else 1


if __name__ == "__main__":
    sys.exit(main())

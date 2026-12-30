#!/usr/bin/env python3
"""独立复核一批短正文扩写（主 Agent 用，不采信 wb 自报）。

用法：python3 scripts/wb-review-batch.py <slug> [slug...]
输出：每篇 en 词数 / 节数 / 10 语种 heading / faq 是否末节 / 逐节 zh 完整度 / 重复段落 / 空 body，
      以及本批 git 增量红线命中（只在 `+` 行里扫）。
退出码：0 全绿；1 有问题（细节打在 stdout）。
"""
import json, re, subprocess, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SKIP_SMALL = 100  # en 去标签字符 < 100 的节不做完整度判定（与站点渲染阈值一致）

REDLINE = [
    ("产地-Weifang", re.compile(r"weifang", re.I)),
    ("产地-Shandong", re.compile(r"shandong", re.I)),
    ("产地-潍坊", re.compile(r"潍坊")),
    ("产地-山东", re.compile(r"山东")),
    ("认证-持有类", re.compile(r"ISO\s*9001|SABS[ -]?certified|SABS[- ]compliant|CE[ -]?mark|已认证|已通过.{0,8}认证|our certificat", re.I)),
    ("价格", re.compile(r"US\$\s*\d|price per (piece|pc|ton)|单价|计价基准|报价有效期", re.I)),
    ("交期天数", re.compile(r"lead\s*time\s*(is|:)\s*\d|within\s*\d+\s*days|交期(为|是)\s*\d", re.I)),
    ("寿命年限", re.compile(r"lasts?\s*\d+\s*years|寿命\s*\d+\s*年", re.I)),
]


def plain(s):
    return re.sub(r"\s+", "", re.sub(r"<[^>]+>", "", s or ""))


def en_words(s):
    return len(re.findall(r"[A-Za-zÀ-ÿ0-9'-]+", re.sub(r"<[^>]+>", " ", s or "")))


def norm(p):
    return re.sub(r"\s+", " ", re.sub(r"<[^>]+>", "", p)).strip()


def head_last_section(slug):
    """HEAD 版本里的末节 id（用于判断新节是否插到了 FAQ 之后）。"""
    try:
        out = subprocess.run(
            ["git", "show", f"HEAD:content/articles/{slug}.json"],
            cwd=ROOT, capture_output=True, text=True, timeout=30).stdout
        return json.loads(out)["sections"][-1]["id"]
    except Exception:
        return "?"


def check(slug):
    d = json.loads((ROOT / "content/articles" / f"{slug}.json").read_text())
    secs = d["sections"]
    en = sum(en_words((s.get("body") or {}).get("en", "")) for s in secs)
    bad = []

    if en < 1680:
        bad.append(f"en 词数 {en} < 1680")
    heads_ok = sum(1 for s in secs if len(s.get("heading") or {}) == 10)
    if heads_ok != len(secs):
        bad.append(f"heading 不足 10 语种 {len(secs)-heads_ok} 节")
    # 末节必须是"FAQ 或原有末节"：存量文章的末节 id 可能是 faq / faq-section / summary，
    # 只要与 HEAD 里的末节 id 一致、且新节没有插到它后面，就算结构正确。
    head_last = head_last_section(slug)
    if secs[-1]["id"] not in ("faq", "faq-section", "summary") and secs[-1]["id"] != head_last:
        bad.append(f"末节异常（末节={secs[-1]['id']}，HEAD 末节={head_last}）")
    ids = [s["id"] for s in secs]
    if len(set(ids)) != len(ids):
        bad.append("section id 重复")

    thin, empty, dup = [], [], []
    for s in secs:
        body = s.get("body") or {}
        e = plain(body.get("en", ""))
        z = plain(body.get("zh", ""))
        if e and z and len(e) >= SKIP_SMALL and len(z) * 2 < len(e) * 0.5:
            thin.append(f"{s['id']}({len(z)}/{len(e)}={len(z)*2/len(e):.2f})")
        for lang, v in body.items():
            if lang == "en":
                continue
            if not (v or "").strip():
                empty.append(f"{s['id']}.{lang}")
        for lang in ("en", "zh"):
            paras = [p for p in re.split(r"(?<=</p>)", body.get(lang, "") or "") if p.strip()]
            seen = set()
            for p in paras:
                k = norm(p)
                if len(k) >= 30 and k in seen:
                    dup.append(f"{s['id']}/{lang}")
                seen.add(k)
    if thin:
        bad.append("zh 偏薄 " + ", ".join(thin))
    if empty:
        bad.append("空 body " + ", ".join(empty[:6]))
    if dup:
        bad.append("重复段落 " + ", ".join(dup[:6]))
    return en, len(secs), bad


def redline_delta(slugs):
    hits = []
    try:
        diff = subprocess.run(
            ["git", "diff", "-U0", "HEAD", "--"] + [f"content/articles/{s}.json" for s in slugs],
            cwd=ROOT, capture_output=True, text=True, timeout=60).stdout
    except Exception:
        return ["(git diff 失败，需人工看)"]
    for line in diff.splitlines():
        if not line.startswith("+") or line.startswith("+++"):
            continue
        for name, rx in REDLINE:
            m = rx.search(line)
            if m:
                hits.append(f"{name}: {m.group(0)}")
    return sorted(set(hits))


def main():
    slugs = sys.argv[1:]
    if not slugs:
        print(__doc__)
        return 2
    fail = False
    print(f"| slug | en词 | 节 | 结论 |\n|---|---|---|---|")
    for s in slugs:
        en, n, bad = check(s)
        print(f"| {s} | {en} | {n} | {'PASS' if not bad else 'FAIL: ' + '；'.join(bad)} |")
        fail = fail or bool(bad)
    hits = redline_delta(slugs)
    print("\n本批增量红线:", "无" if not hits else hits[:12])
    fail = fail or bool(hits)
    print("复核结论:", "全绿" if not fail else "有问题，需返工")
    return 0 if not fail else 1


if __name__ == "__main__":
    sys.exit(main())

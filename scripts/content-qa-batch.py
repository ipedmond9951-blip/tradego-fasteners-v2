#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""content-qa-batch.py — TradeGo 文章批次自动 QA（豆包复核用）

用法:
  python3 scripts/content-qa-batch.py --changed            # 自动取 git 已改动/新增的 content/articles/*.json
  python3 scripts/content-qa-batch.py slug1 slug2 ...      # 指定 slug
  ... --fix                                                # 自动修：删除同节内完全重复段落 + 清红线表述
  ... --out logs/content-qa-<name>.md

检查项（硬失败会 exit 1）:
  1. JSON 可解析、sections 里 id 唯一
  2. 每个 section 的 heading 具备 10 语种 (en,zh,es,fr,pt,ar,ru,ja,de,hi)
  3. body.en 词数 >= --min-en（默认 1680，整篇合计）
  4. **本地语完整度（与站点 src/lib/articles.ts 同口径）**：
     逐节 plainLen(body[loc]) * factor >= plainLen(body.en) * 0.5
     factor: zh 2、ja 1.6、其余 1（中文/日文信息密度折算，跟 localeSectionShare 完全一致）
     —— 旧版这里用"zh 汉字数 / en 词数 >= 0.45"，与站点自己的判据不同口径，
        第 6–8 批因此漏掉了 zh 偏薄（en 字符数的一半才叫完整翻译），故改正。
  5. 已存在的本地语 body 不得为空串（空串会被渲染层回落 en，白白占位且拉低完整度）
  6. 同节同语种内的完全重复段落（>30 字/词才算）
  7. 红线（只判 git diff 新增内容，存量不算）：产地、认证、报价/交期承诺
"""
import argparse, json, os, re, subprocess, sys

LANGS = ["en", "zh", "es", "fr", "pt", "ar", "ru", "ja", "de", "hi"]
# 与站点 localeSectionShare 同口径：中文/日文信息密度高，字符数按折算系数后再比
LOCALE_FACTOR = {"zh": 2.0, "ja": 1.6}
PARITY = 0.5
RED = [
    ("产地-禁Weifang", re.compile(r"weifang|shandong|潍坊|山东", re.I)),
    ("认证-持有类", re.compile(r"ISO\s?9001|SABS[-\s]?certified|CE[-\s]?mark|certified by us|已认证|持有[^，。；]{0,6}认证|SABS认证", re.I)),
    ("价格-具体金额", re.compile(r"(US\$|USD)\s?\d|\$\s?\d+(\.\d+)?\s*(/|per)\s*(pc|piece|ton|kg|set)", re.I)),
    ("价格-计价基准", re.compile(r"price\s+per\s+(piece|pc|ton|kg)|报价\s*[:：]|单价\s*[:：]|计价基准", re.I)),
    ("时效-交期承诺", re.compile(r"lead\s+time\s*(is|:)\s*\d|交期\s*(为|是|:)\s*\d|within\s+\d+\s+days", re.I)),
]

WDIR = "content/articles"

def en_words(s):
    return len(re.findall(r"[A-Za-zÀ-ÿ0-9'-]+", re.sub(r"<[^>]+>", " ", s or "")))

def plain_len(s):
    return len(re.sub(r"\s+", "", re.sub(r"<[^>]+>", "", s or "")))

def zh_chars(s):
    return len(re.findall(r"[\u4e00-\u9fff]", s or ""))

def split_paras(body):
    return [p for p in re.split(r"(?<=</p>)", body or "") if p.strip()]

def norm(p):
    t = re.sub(r"<[^>]+>", "", p)
    return re.sub(r"\s+", " ", t).strip()

def dedupe(body):
    seen, out, removed = set(), [], []
    for p in split_paras(body):
        k = norm(p)
        if len(k) >= 30 and k in seen:
            removed.append(k[:80])
            continue
        if k:
            seen.add(k)
        out.append(p)
    return "".join(out), removed

def fix_red(text):
    subs = [
        (r"SABS\s?认证的?防水垫圈", "耐候密封垫圈"),
        (r"SABS[-\s]?certified\s+(sealing\s+)?washer[s]?", "weather-resistant sealing washers"),
        (r"SABS[-\s]?certified", "compliant with the local standard"),
        (r"SABS认证", "符合当地标准"),
    ]
    for a, b in subs:
        text = re.sub(a, b, text, flags=re.I)
    return text

def status_of(paths):
    out = subprocess.run(["git", "status", "--porcelain"] + paths, capture_output=True, text=True).stdout
    return out.strip()

def changed_slugs():
    diff = subprocess.run(["git", "diff", "--name-only", "HEAD", "--", WDIR], capture_output=True, text=True).stdout
    newf = subprocess.run(["git", "ls-files", "--others", "--exclude-standard", WDIR], capture_output=True, text=True).stdout
    slugs = []
    for line in (diff + "\n" + newf).splitlines():
        line = line.strip()
        if line.startswith(WDIR) and line.endswith(".json"):
            slugs.append(os.path.basename(line)[:-5])
    return sorted(set(slugs))

def added_lines(path):
    r = subprocess.run(["git", "diff", "-U0", "HEAD", "--", path], capture_output=True, text=True).stdout
    return "\n".join(l[1:] for l in r.splitlines() if l.startswith("+") and not l.startswith("+++"))

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("slugs", nargs="*")
    ap.add_argument("--changed", action="store_true")
    ap.add_argument("--fix", action="store_true")
    ap.add_argument("--min-en", type=int, default=1680)
    ap.add_argument("--out", default="")
    a = ap.parse_args()

    slugs = changed_slugs() if a.changed else a.slugs
    if not slugs:
        print("没有待检文件（用 --changed 或显式给 slug）")
        return 0

    rows, fails = [], []
    for slug in slugs:
        path = f"{WDIR}/{slug}.json"
        problems, notes = [], []
        try:
            d = json.load(open(path))
        except Exception as e:
            fails.append(f"{slug}: JSON 解析失败 {e}")
            continue

        ids = [s["id"] for s in d["sections"]]
        dup_ids = {i for i in ids if ids.count(i) > 1}
        if dup_ids:
            problems.append(f"重复 section id {sorted(dup_ids)}")

        missing10 = [s["id"] for s in d["sections"] if len([k for k in s["heading"] if s["heading"].get(k)]) < 10]
        if missing10:
            problems.append(f"heading 不足 10 语种: {missing10[:3]}")

        fixed_paras = 0
        if a.fix:
            for s in d["sections"]:
                for lang in list((s.get("body") or {}).keys()):
                    new, removed = dedupe(s["body"][lang])
                    new = fix_red(new)
                    fixed_paras += len(removed)
                    s["body"][lang] = new
            if fixed_paras:
                json.dump(d, open(path, "w"), ensure_ascii=False, indent=2)
                open(path, "a").write("\n")
                notes.append(f"自动去重 {fixed_paras} 段")
        else:
            for s in d["sections"]:
                for lang in list((s.get("body") or {}).keys()):
                    _, removed = dedupe(s["body"][lang])
                    if removed:
                        problems.append(f"{s['id']}/{lang} 重复段落 {len(removed)}")

        en = sum(en_words((s.get("body") or {}).get("en", "")) for s in d["sections"])
        zh = sum(zh_chars((s.get("body") or {}).get("zh", "")) for s in d["sections"])
        ratio = zh / en if en else 0
        if en < a.min_en:
            problems.append(f"en 词数 {en} < {a.min_en}")

        # 本地语完整度：站点同口径（本节 plainLen(loc)*factor >= plainLen(en)*0.5）
        thin, empty = {}, []
        for s in d["sections"]:
            body = s.get("body") or {}
            en_pl = plain_len(body.get("en", ""))
            if en_pl < 100:
                continue
            for loc, val in body.items():
                if loc == "en":
                    continue
                pl = plain_len(val)
                if pl == 0:
                    empty.append(f"{s['id']}.{loc}")
                    continue
                if pl * LOCALE_FACTOR.get(loc, 1.0) < en_pl * PARITY:
                    thin.setdefault(loc, []).append(f"{s['id']}({pl}/{en_pl})")
        if empty:
            problems.append(f"本地语 body 为空: {empty[:4]}")
        if thin.get("zh"):
            problems.append(f"zh 偏薄 {len(thin['zh'])} 节: {thin['zh'][:3]}")
        rest = {k: v for k, v in thin.items() if k != "zh"}
        if rest:
            notes.append("非 zh 语种偏薄 " + "、".join(f"{k}×{len(v)}" for k, v in rest.items()))

        inc = added_lines(path)
        hits = []
        for name, pat in RED:
            ms = pat.findall(inc)
            if ms:
                hits.append(name)
        if hits:
            problems.append("红线增量: " + ", ".join(sorted(set(hits))))

        rows.append((slug, en, zh, ratio, len(d["sections"]), "；".join(notes) or "-", "；".join(problems) or "PASS"))
        if problems:
            fails.append(f"{slug}: {problems}")

    hdr = "| slug | en | zh | zh/en | 节 | 自动修 | 结论 |\n|---|---|---|---|---|---|---|"
    table = "\n".join(f"| {s} | {en} | {zh} | {r:.2f} | {n} | {fx} | {c} |" for s, en, zh, r, n, fx, c in rows)
    body = f"{hdr}\n{table}\n"
    print(body)
    if a.out:
        os.makedirs(os.path.dirname(a.out), exist_ok=True)
        open(a.out, "w").write(body + ("\nFAILS:\n" + "\n".join(fails) if fails else "\n全部 PASS\n"))
        print("报告:", a.out)

    if fails:
        print("\n未通过：")
        for f in fails:
            print(" -", f)
        return 1
    print("QA 全绿")
    return 0

if __name__ == "__main__":
    sys.exit(main())

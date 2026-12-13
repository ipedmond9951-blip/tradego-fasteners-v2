#!/usr/bin/env python3
"""geo-inject.py — 把 geo-parse-batch.py 的 JSON 注入 src/lib/productGeoCopy.ts

堵死「批 → productGeoCopy.ts 注入」这一步的人工手改（历史上最容易出错的一环：
faqs 从 "问题? 答案" 切成 {q,a} 靠手改，q:"" 空值漏检）。生成的块严格对齐
check-geo-copy.py 的 parse_copy 口径：族键 `  "slug": {`、字段各占一行（4 空格、
双引号、单行、顺序 h1→meta→summary→contrast→notSuitable→faqs）、FAQ 每行
`      { q: "...", a: "..." },`（6 空格）、族尾 `  },`。

设计：默认 dry-run，打印整文件 unified diff，不落盘；加 --write 才写。
写之前做内部一致性自检（族可被解析回、faqs 恰好 3 条、q/a 非空、无 ? 无法切分）；
写之后自动跑 check-geo-copy.py，闸门不过则自动 git checkout 回滚并退出非零。

用法：
  # 预览（推荐先跑这个）
  python3 scripts/geo-inject.py --json /tmp/parsed.json
  # 落盘（成功后自动跑脏数据闸门，失败回滚）
  python3 scripts/geo-inject.py --json /tmp/parsed.json --write
  # 只注入指定 slug（其余 JSON 条目忽略）
  python3 scripts/geo-inject.py --json /tmp/parsed.json --slugs rivet-nuts,hex-cap
  # 幂等自检：从现有 TS 反向导出 parse 口径 JSON，再回注应得 diff 为空
  python3 scripts/geo-inject.py --extract rivet-nuts,drywall-screws

环境变量：GEO_COPY 覆盖目标文件（自测用），默认 src/lib/productGeoCopy.ts。
"""
import argparse
import json
import os
import pathlib
import re
import subprocess
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
DEFAULT_COPY = pathlib.Path(os.environ.get("GEO_COPY") or ROOT / "src/lib/productGeoCopy.ts")
FIELD_ORDER = ["h1", "meta", "summary", "contrast", "notSuitable"]

OPEN_RE = re.compile(r'^  "([a-z0-9-]+)": \{\s*$')
CLOSE_RE = re.compile(r'^  \},?\s*$')


def esc(v: str) -> str:
    """把值压成单行 TS 双引号字符串内容（不含外层引号）。"""
    if v is None:
        return ""
    s = str(v).replace("\r\n", " ").replace("\r", " ").replace("\n", " ").replace("\t", " ")
    s = re.sub(r" {2,}", " ", s).strip()
    s = s.replace("\\", "\\\\").replace('"', '\\"')
    return s


def split_faq(item):
    """"问题? 答案" -> (q, a)。已是 {q,a} 直接返回。无法切分抛 ValueError。"""
    if isinstance(item, dict):
        q, a = item.get("q", ""), item.get("a", "")
    else:
        s = str(item).strip()
        idx = s.find("?")
        if idx < 0:
            raise ValueError(f"FAQ 无 '?'，无法切 q/a: {s[:60]!r}")
        q = s[: idx + 1].strip()
        a = s[idx + 1:].strip()
    q, a = q.strip(), a.strip()
    if not q:
        raise ValueError(f"FAQ q 为空: {item!r}")
    if not a:
        raise ValueError(f"FAQ a 为空: {item!r}")
    return q, a


def render_block(slug, fam):
    """生成该族的 TS 文本行列表（不含尾部换行）。严格对齐 house 格式。"""
    errs = []
    lines = [f'  "{slug}": {{']
    for name in FIELD_ORDER:
        v = fam.get(name, "")
        if not str(v).strip():
            errs.append(f"{name} 缺失或为空")
        lines.append(f'    {name}: "{esc(v)}",')
    raw_faqs = fam.get("faqs", [])
    if len(raw_faqs) != 3:
        errs.append(f"faqs {len(raw_faqs)} 条（应恰好 3）")
    lines.append("    faqs: [")
    pairs = []
    for it in raw_faqs:
        try:
            pairs.append(split_faq(it))
        except ValueError as e:
            errs.append(str(e))
            pairs.append(("", ""))
    for q, a in pairs:
        lines.append(f'      {{ q: "{esc(q)}", a: "{esc(a)}" }},')
    lines.append("    ],")
    lines.append("  },")
    return lines, errs


def find_blocks(lines):
    """slug -> (start, end) 行下标（含键行与族尾行）。"""
    blocks = {}
    i, n = 0, len(lines)
    while i < n:
        m = OPEN_RE.match(lines[i])
        if m:
            j = i + 1
            while j < n and not CLOSE_RE.match(lines[j]):
                j += 1
            if j < n:
                blocks[m.group(1)] = (i, j)
                i = j + 1
                continue
        i += 1
    return blocks


def inject(text, families):
    lines = text.split("\n")
    blocks = find_blocks(lines)
    # 先替换已存在的族（从后往前，保序索引）
    updates = {slug: render_block(slug, fam) for slug, fam in families.items() if slug in blocks}
    appends = {slug: render_block(slug, fam) for slug, fam in families.items() if slug not in blocks}

    all_errs = []
    for slug, (blk, errs) in {**updates, **appends}.items():
        for e in errs:
            all_errs.append(f"{slug}: {e}")
    if all_errs:
        return text, all_errs, [], []

    for slug in sorted((s for s in updates), key=lambda s: blocks[s][0], reverse=True):
        start, end = blocks[slug]
        lines[start:end + 1] = updates[slug][0]

    # 新增族：插到对象收尾 `};` 之前
    if appends:
        if blocks:
            # 锚在最后一个已存在族的收尾行之后（house 格式族尾恒为 `  },` 或 `  }`）
            anchor = max(end for (_st, end) in blocks.values()) + 1
        else:
            anchor = None
            for idx in range(len(lines) - 1, -1, -1):
                if re.match(r'^\};?\s*$', lines[idx]):
                    anchor = idx
                    break
            if anchor is None:
                return text, ["找不到 productGeoCopy 对象收尾（无族且无 } 收尾行）"], [], []
        new_lines = []
        for slug in appends:
            new_lines.extend(appends[slug][0])
        lines[anchor:anchor] = new_lines

    return "\n".join(lines), [], list(updates.keys()), list(appends.keys())


def extract(text, slugs):
    """反向导出为 parse 口径 JSON：faqs 用 q + ' ' + a 拼回字符串。"""
    import io
    entries = {}
    body = "\n".join(l for l in text.splitlines() if not l.lstrip().startswith("//"))
    cur = None
    for line in body.splitlines():
        m = re.match(r'\s{2}"([a-z0-9-]+)":\s*\{\s*$', line)
        if m:
            cur = m.group(1)
            entries[cur] = {"h1": "", "meta": "", "summary": "", "contrast": "", "notSuitable": "", "faqs": []}
            continue
        if cur is None:
            continue
        m = re.match(r'\s{4}(h1|meta|summary|contrast|notSuitable):\s*"(.*)",?\s*$', line)
        if m:
            entries[cur][m.group(1)] = m.group(2)
            continue
        m = re.match(r'\s{6}\{\s*q:\s*"(.*)",\s*a:\s*"(.*)"\s*\},?\s*$', line)
        if m:
            q = m.group(1).replace('\\"', '"').replace("\\\\", "\\")
            a = m.group(2).replace('\\"', '"').replace("\\\\", "\\")
            entries[cur]["faqs"].append(f"{q} {a}")
            continue
        if re.match(r"\s{2}\},?\s*$", line):
            cur = None
    out = {s: entries[s] for s in slugs if s in entries}
    return out, [s for s in slugs if s not in entries]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--json", help="geo-parse-batch.py --json 产出的文件")
    ap.add_argument("--copy", default=str(DEFAULT_COPY))
    ap.add_argument("--slugs", help="逗号分隔，仅注入这些 slug")
    ap.add_argument("--write", action="store_true", help="落盘（默认 dry-run）")
    ap.add_argument("--extract", metavar="SLUGS", help="反向导出这些 slug 为 JSON 到 stdout（幂等自检）")
    ap.add_argument("--no-gate", action="store_true", help="写后不跑 check-geo-copy.py")
    args = ap.parse_args()

    copy_path = pathlib.Path(args.copy)
    if not copy_path.exists():
        print(f"❌ 找不到 {copy_path}")
        return 2
    text = copy_path.read_text(encoding="utf-8")

    if args.extract:
        slugs = [s.strip() for s in args.extract.split(",") if s.strip()]
        out, missing = extract(text, slugs)
        print(json.dumps(out, ensure_ascii=False, indent=2))
        for m in missing:
            print(f"⚠️ 未找到族：{m}", file=sys.stderr)
        return 0

    if not args.json:
        print(__doc__)
        return 2
    jpath = pathlib.Path(args.json)
    if not jpath.exists():
        print(f"❌ 找不到解析结果 {jpath}")
        return 2
    data = json.loads(jpath.read_text(encoding="utf-8"))
    if args.slugs:
        want = [s.strip() for s in args.slugs.split(",") if s.strip()]
        data = {s: data[s] for s in want if s in data}
        for s in want:
            if s not in data:
                print(f"⚠️ JSON 里没有 slug：{s}")

    new_text, errs, updated, appended = inject(text, data)
    if errs:
        print("❌ 注入自检失败，未做任何修改：")
        for e in errs:
            print(f"   · {e}")
        return 1

    if not updated and not appended:
        print("（无有效注入目标）")
        return 0

    import difflib
    diff = list(difflib.unified_diff(text.split("\n"), new_text.split("\n"),
                                     "a/" + copy_path.name, "b/" + copy_path.name, lineterm=""))
    print(f"族：替换 {len(updated)} {updated}")
    print(f"族：新增 {len(appended)} {appended}")
    if not args.write:
        print("\n--- dry-run（加 --write 落盘）---")
        print("\n".join(diff) if diff else "（无差异）")
        return 0

    if not diff:
        print("✅ 目标文件已与注入结果一致（幂等），无需写入")
        return 0

    copy_path.write_text(new_text, encoding="utf-8")
    print(f"✍️  已写入 {copy_path}")

    if not args.no_gate:
        gate = ROOT / "scripts/check-geo-copy.py"
        env = dict(os.environ)
        env["GEO_COPY"] = str(copy_path)
        r = subprocess.run([sys.executable, str(gate)], capture_output=True, text=True, env=env)
        print(r.stdout, end="")
        if r.stderr:
            print(r.stderr, end="", file=sys.stderr)
        if r.returncode != 0:
            copy_path.write_text(text, encoding="utf-8")  # 用内存原文还原，不依赖 git 跟踪
            print("❌ 脏数据闸门未过，已回滚，文件未保留。")
            return 1
        print("✅ 闸门通过，注入保留。")
    return 0


if __name__ == "__main__":
    sys.exit(main())

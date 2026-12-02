#!/usr/bin/env python3
"""清掉正文里混进来的大模型对话残渣。

实测两类（2026-12-02）：
  1. 引文注入 —— `<p>… since 2007. [1] genui{"citation":{"ref":"turn656321view0"}}…`
     生成管线把模型的引用占位符整段写进了正文，线上页面直接可见。
  2. 对话尾巴 —— 段尾多出 `Is this conversation helpful so far?`

只删残渣本身，不动正文语义；`[1]` 这类角标若后面没有来源列表则由调用方自行决定，
这里保留原样，避免误删脚注编号。

用法:
  python3 scripts/clean_llm_artifacts.py --dry
  python3 scripts/clean_llm_artifacts.py --apply
"""
import argparse
import glob
import json
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ART = os.path.join(ROOT, "content", "articles")

# 生成管线把模型引用包裹在 Unicode 私有区字符里（U+E200..U+E202），
# 形如 \ue200genui\ue202\ue201，删 JSON 时要连壳一起删，否则页面上会留一个孤立的 genui。
PUA = "[\ue000-\uf8ff]"

PATTERNS = [
    # 整个私有区包裹的 genui 标记
    # 必须至少一侧带私有区字符，否则会误伤 genuine / genuinely 这类正常单词
    re.compile(PUA + r"+genui" + PUA + r"*", re.I),
    re.compile(PUA + r"*genui" + PUA + r"+", re.I),
    # genui{"citation":{"ref":"turn123view0"}} 及其转义变体
    re.compile(r'\s*genui\s*\{\s*"citation"\s*:\s*\{[^{}]*\}\s*\}', re.I),
    re.compile(r'\s*\{\s*"citation"\s*:\s*\{[^{}]*\}\s*\}', re.I),
    # 纯 turn 引用残片
    re.compile(r'\s*"?turn\d+view\d*"?', re.I),
    # 对话尾巴（多语种常见形态）
    re.compile(r'\s*Is this conversation helpful so far\s*\?[^\S\n]*', re.I),
    re.compile(r'\s*Was this conversation helpful so far\s*\?[^\S\n]*', re.I),
    re.compile(r'\s*¿Te resultó útil esta conversación\s*\?[^\S\n]*', re.I),
    re.compile(r'\s*Cette conversation vous a-t-elle été utile\s*\?[^\S\n]*', re.I),
    re.compile(r'\s*Esta conversa foi útil\s*\?[^\S\n]*', re.I),
    # 任何漏网的私有区字符
    re.compile(PUA + "+"),
]


def clean_text(value):
    """返回 (清理后文本, 被删片段列表)。只删残渣，不动段落与标签间的空白。"""
    out = value
    removed = []
    for pat in PATTERNS:
        for m in pat.finditer(out):
            removed.append(m.group(0).strip())
        out = pat.sub("", out)
    if removed:
        out = re.sub(r"[ \t]{2,}", " ", out)
        out = re.sub(r"[ \t]+([.,;:!?])", r"\1", out)
        out = re.sub(r"[ \t]+</p>", "</p>", out)
    return out, removed


def walk(node, path, changes, slug):
    if isinstance(node, dict):
        for k, v in list(node.items()):
            if isinstance(v, str):
                new, removed = clean_text(v)
                if new != v:
                    changes.append((slug, f"{path}.{k}", removed, new))
                    node[k] = new
            elif isinstance(v, (dict, list)):
                walk(v, f"{path}.{k}", changes, slug)
    elif isinstance(node, list):
        for i, v in enumerate(node):
            if isinstance(v, str):
                new, removed = clean_text(v)
                if new != v:
                    changes.append((slug, f"{path}[{i}]", removed, new))
                    node[i] = new
            elif isinstance(v, (dict, list)):
                walk(v, f"{path}[{i}]", changes, slug)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--dry", action="store_true")
    ap.add_argument("--apply", action="store_true")
    ap.add_argument("--show", type=int, default=6)
    a = ap.parse_args()
    if not (a.dry or a.apply):
        raise SystemExit("需要 --dry 或 --apply")

    total, files = [], 0
    for path in sorted(glob.glob(os.path.join(ART, "*.json"))):
        raw = open(path, encoding="utf-8").read()
        doc = json.loads(raw)
        slug = doc.get("slug") or os.path.basename(path)[:-5]
        changes = []
        walk(doc, "", changes, slug)
        if changes:
            files += 1
            total.extend(changes)
            if a.apply:
                out = json.dumps(doc, ensure_ascii=False, indent=2)
                if raw.endswith("\n"):
                    out += "\n"
                open(path, "w", encoding="utf-8").write(out)

    print(f"{'清理' if a.apply else '试跑'}: {len(total)} 处 / {files} 篇")
    for c in total[: a.show]:
        frag = " | ".join(c[2])[:110]
        print(f"\n[{c[0][:30]} {c[1]}]\n  删除: {frag}\n  保留尾部: …{c[3][-70:]}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

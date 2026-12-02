#!/usr/bin/env python3
"""把多语种 FAQ 问句 / CTA 文案里残留的英文主题串，换成该语种文章标题。

只处理模板型短字段（faqItems[*].q、cta.text）：
  模板 = 本地语固定前缀（含介词/冠词） + 英文主题串 + 可选尾部标点
替换后 = 本地语固定前缀 + 该语种标题 + 原尾部标点
正文、答案、metadata 一律不动。

用法: python3 scripts/fix_topic_leak.py --dry  |  --apply [--slug xxx]
"""
import argparse
import difflib
import glob
import json
import os
import re
import sys

LOCALES = ["zh", "es", "fr", "pt", "ar", "ru", "ja", "de", "hi"]
TARGET_FULL = {"q", "text", "heading"}          # 模板型：前缀+主题串 → 前缀+标题
# 整段替换只开放 imageAlt：meta/description 的英文串后面常跟本地语短语，边界不稳
TARGET_SPAN = {"imageAlt", "heading"}
MAX_TAIL = 4                           # 英文串后面只允许标点残留，有粘连尾巴就跳过
EN_ONLY = {"the", "and", "with", "from", "of", "to", "is", "are", "this", "that",
           "which", "into", "how", "what", "by", "vs", "for", "your", "our", "you"}
CONNECTORS = {
    "es": {"de", "del", "en", "para", "con", "por", "sobre", "los", "las", "la", "el", "al"},
    "pt": {"de", "do", "da", "em", "para", "com", "por", "sobre", "os", "as", "o", "a", "ao"},
    "fr": {"de", "des", "du", "dans", "en", "pour", "avec", "sur", "les", "le", "la", "l", "au", "aux", "et"},
    "de": {"in", "im", "fur", "für", "von", "bei", "mit", "aus", "und", "der", "die", "das", "den", "zu", "auf"},
    "ru": {"для", "по", "в", "на", "с", "от", "и", "о", "об"},
    "ar": {"لـ", "في", "من", "إلى", "على", "مع", "و"},
    "ja": set(), "hi": set(), "zh": set(),
}
MIN_STEM_WORDS = 2                     # 前缀至少 2 个词，避免整句被吃掉


def topic_sources(doc):
    out = []
    for key in ("description", "title", "metaDescription", "imageAlt"):
        v = doc.get(key) or {}
        if isinstance(v, dict) and isinstance(v.get("en"), str) and len(v["en"]) >= 15:
            out.append(v["en"])
    kw = doc.get("keywords")
    if isinstance(kw, str) and kw:
        first = kw.split(",")[0].strip()
        if len(first) >= 15:
            out.append(first)
    return out


def word_start(s, pos):
    while pos > 0 and not s[pos - 1].isspace():
        pos -= 1
    return pos


def word_end(s, pos):
    while pos < len(s) and not s[pos].isspace() and s[pos] not in "?!.,;:»":
        pos += 1
    return pos


def find_topic_span(value, sources, locale):
    """返回 (start, end) 覆盖英文主题串，已对齐到词边界。"""
    best = None
    for src in sources:
        m = difflib.SequenceMatcher(None, value, src, autojunk=False).find_longest_match(
            0, len(value), 0, len(src))
        if m.size >= 18 and (best is None or m.size > best[2]):
            best = (m.a, m.a + m.size, m.size)
    if not best:
        return None
    start, end, _ = best
    start = word_start(value, start)
    end = word_end(value, end)
    # 匹配段开头常吸进本地语介词/冠词，把它们吐回前缀
    conn = CONNECTORS.get(locale, set())
    while start < end:
        e = word_end(value, start)
        tok = value[start:e].strip(" («\"")
        if tok.lower() in conn:
            nxt = e
            while nxt < len(value) and value[nxt].isspace():
                nxt += 1
            start = nxt
        else:
            break
    if start >= end:
        return None
    return start, end


def split_tail(value, end):
    tail = value[end:]
    if len(tail) > MAX_TAIL:
        return None
    keep = ""
    stripped = tail.strip()
    if stripped and stripped[-1] in "?？!":
        keep = stripped[-1]
    return keep


def process(value, target_title, sources, locale):
    span = find_topic_span(value, sources, locale)
    if not span:
        return None
    start, end = span
    stem = value[:start].rstrip()
    if len(stem.split()) < MIN_STEM_WORDS:
        return None
    keep = split_tail(value, end)
    if keep is None:
        return None
    # 去掉的必须是英文：至少含一个英文专属虚词
    low = [t.strip(",.;:«»\"?!").lower() for t in value[start:end].split()]
    if not any(t in EN_ONLY for t in low):
        return None
    new = f"{stem} {target_title}{keep}"
    return re.sub(r"\s{2,}", " ", new).strip()


def replace_span(value, target_title, sources, locale):
    """整段替换：只把匹配到的英文串换成标题，保留前后本地语上下文。"""
    if difflib.SequenceMatcher(None, value, target_title, autojunk=False).ratio() > 0.6:
        return None
    span = find_topic_span(value, sources, locale)
    if not span:
        return None
    start, end = span
    frag = value[start:end]
    if len(frag.split()) < 3:
        return None
    # 被替换串和标题高度相似时，替换会变成自我重复，直接跳过
    if difflib.SequenceMatcher(None, frag, target_title, autojunk=False).ratio() > 0.45:
        return None
    if len(frag) < 0.35 * len(value):
        return None
    # 被替换段必须是英文：至少含一个英文专属虚词
    low = [t.strip(",.;:«»\"?!").lower() for t in frag.split()]
    if not any(t in EN_ONLY for t in low):
        return None
    # 匹配段首尾若是本地语连接词，说明边界切进了原句，放弃
    conn = CONNECTORS.get(locale, set())
    toks = frag.split()
    if toks and (toks[0].strip(",.;:«»\"").lower() in conn or toks[-1].strip(",.;:«»\"").lower() in conn):
        return None
    head, tail = value[:start], value[end:]
    if head and not head[-1].isspace() and not head[-1] in "([«\"/-":
        head += " "
    if tail and not tail[0].isspace() and tail[0] not in ".,;:!?»)]":
        tail = " " + tail
    new = re.sub(r"\s{2,}", " ", head + target_title + tail).strip()
    if new.count(target_title) > 1:
        return None
    return new


def walk(node, field, doc, changed, slug):
    if isinstance(node, dict):
        if "en" in node and set(node) & set(LOCALES):
            titles = doc.get("title") or {}
            if field in (TARGET_FULL | TARGET_SPAN) and isinstance(titles, dict):
                for loc in list(node):
                    if loc == "en" or not isinstance(node[loc], str):
                        continue
                    tgt = titles.get(loc)
                    if not isinstance(tgt, str) or len(tgt) < 6 or tgt == titles.get("en"):
                        continue
                    if field in TARGET_FULL:
                        new = process(node[loc], tgt, topic_sources(doc), loc)
                    else:
                        new = replace_span(node[loc], tgt, topic_sources(doc), loc)
                    if new and new != node[loc]:
                        changed.append((slug, field, loc, node[loc], new))
                        node[loc] = new
            return
        for k, v in node.items():
            if isinstance(v, (dict, list)):
                walk(v, k, doc, changed, slug)
    elif isinstance(node, list):
        for v in node:
            if isinstance(v, (dict, list)):
                walk(v, field, doc, changed, slug)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--dry", action="store_true")
    ap.add_argument("--apply", action="store_true")
    ap.add_argument("--slug", default=None)
    ap.add_argument("--show", type=int, default=12)
    args = ap.parse_args()
    if not (args.dry or args.apply):
        sys.exit("需要 --dry 或 --apply")

    root = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "content", "articles")
    files = sorted(glob.glob(os.path.join(root, "*.json")))
    if args.slug:
        files = [f for f in files if args.slug in f]

    all_changed, touched = [], 0
    for path in files:
        raw = open(path, encoding="utf-8").read()
        doc = json.loads(raw)
        slug = doc.get("slug") or os.path.basename(path)
        changed = []
        for k, v in doc.items():
            if isinstance(v, (dict, list)) and k not in ("author", "title", "keywords"):
                walk(v, k, doc, changed, slug)
        if changed:
            touched += 1
            all_changed.extend(changed)
            if args.apply:
                out = json.dumps(doc, ensure_ascii=False, indent=2)
                if raw.endswith("\n"):
                    out += "\n"
                open(path, "w", encoding="utf-8").write(out)

    print(f"{'替换' if args.apply else '试跑'}: {len(all_changed)} 处 / {touched} 篇")
    by_loc = {}
    for c in all_changed:
        by_loc[c[2]] = by_loc.get(c[2], 0) + 1
    print("按语种:", dict(sorted(by_loc.items(), key=lambda x: -x[1])))
    for c in all_changed[: args.show]:
        print(f"\n[{c[2]} {c[1]}]\n  OLD {c[3][:110]}\n  NEW {c[4][:110]}")


if __name__ == "__main__":
    main()

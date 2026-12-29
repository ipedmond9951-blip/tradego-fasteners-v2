#!/usr/bin/env python3
"""生成响应式 WebP 变体（PageSpeed：Properly size images / modern-image-formats）。

背景：CF Pages 静态托管 + next.config images.unoptimized=true，next/image 只会
输出原图、连 sizes 都被剥掉，移动端一张 800×800/75KB 的图塞进 180px 的卡片。
这里用 cwebp 预生成三组装好的宽度档，并把"哪些图有哪些档"写成
src/lib/imgVariants.ts，供 ResponsiveImg 组件在构建期直接拼 srcset（不猜路径、缺档不报 404）：

- prod : public/images/products/** -> public/images/opt/prod/  200/400/600 q72（商品卡/首页）
- cover: 文章列表前 24 篇实际引用的封面 -> public/images/opt/cover/ 400/480/800 q78（16:9 居中裁切；
  400 档匹配 224px 卡片，480/800 供移动端与 HiDPI，避免桌面端拉大图）
- thumb: /en/products/drywall-screws/ 相关产品实际引用的 6 张 -> public/images/opt/thumb/ 64/128 q72

用法：python3 scripts/gen-responsive-images.py [--force]
"""
from __future__ import annotations

import datetime
import json
import re
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC_DIR = ROOT / "public" / "images" / "products"
OUT_DIR = ROOT / "public" / "images" / "opt" / "prod"
MANIFEST = ROOT / "src" / "lib" / "imgVariants.ts"
WIDTHS = (200, 400, 600)
QUALITY = "72"
EXTS = {".webp", ".jpg", ".jpeg", ".png"}

COVER_WIDTHS = (400, 480, 800)
COVER_QUALITY = "78"
COVER_OUT = ROOT / "public" / "images" / "opt" / "cover"
THUMB_WIDTHS = (64, 128)
THUMB_QUALITY = "72"
THUMB_OUT = ROOT / "public" / "images" / "opt" / "thumb"


def source_dims(path: Path) -> tuple[int, int]:
    out = subprocess.run(
        ["sips", "-g", "pixelWidth", "-g", "pixelHeight", str(path)],
        capture_output=True, text=True,
    ).stdout
    w = re.search(r"pixelWidth:\s*(\d+)", out)
    h = re.search(r"pixelHeight:\s*(\d+)", out)
    return (int(w.group(1)), int(h.group(1))) if w and h else (0, 0)


def generate(src: Path, key: str, out_dir: Path, widths: tuple[int, ...], quality: str,
             force: bool, counts: list[int], aspect: tuple[int, int] | None = None) -> list[int]:
    sw, sh = source_dims(src)
    if not sw or not sh:
        print(f"SKIP 读不到尺寸 {key}", file=sys.stderr)
        return []
    got: list[int] = []
    for w in widths:
        if sw <= w + 40:  # 源本身就这么小，别放大
            continue
        out = out_dir / f"{src.stem}-{w}.webp"
        out.parent.mkdir(parents=True, exist_ok=True)
        if out.exists() and not force and out.stat().st_mtime >= src.stat().st_mtime:
            got.append(w)
            counts[1] += 1
            continue
        cmd = ["cwebp", "-quiet", "-q", quality]
        if aspect:  # 居中裁切到目标宽高比，保持与现有 opt 衍生图同一取景
            ar_w, ar_h = aspect
            cw, ch = (sw, round(sw * ar_h / ar_w)) if sw * ar_h <= sh * ar_w else (round(sh * ar_w / ar_h), sh)
            cmd += ["-crop", str((sw - cw) // 2), str((sh - ch) // 2), str(cw), str(ch),
                    "-resize", str(w), str(round(w * ar_h / ar_w))]
        else:
            cmd += ["-resize", str(w), "0"]
        cmd += ["-metadata", "none", str(src), "-o", str(out)]
        r = subprocess.run(cmd, capture_output=True, text=True)
        if r.returncode != 0 or not out.exists():
            print(f"FAIL {key} w={w}: {r.stderr.strip()[:120]}", file=sys.stderr)
            continue
        got.append(w)
        counts[0] += 1
    return got


def cover_sources() -> list[Path]:
    """文章列表首屏 24 篇（日期倒序，同 getAllArticles）实际引用的封面原图。"""
    arts = [json.loads(f.read_text(encoding="utf-8"))
            for f in sorted((ROOT / "content" / "articles").glob("*.json"))]
    def ts(a: dict) -> float:
        try:
            return datetime.datetime.fromisoformat(str(a.get("date", ""))).timestamp()
        except ValueError:
            return 0.0
    arts.sort(key=ts, reverse=True)
    seen: set[str] = set()
    out: list[Path] = []
    for a in arts[:24]:
        img = a.get("image", "")
        if not isinstance(img, str) or not img.startswith("/images/articles/") or img in seen:
            continue
        seen.add(img)
        p = ROOT / "public" / img.lstrip("/")
        if p.exists():
            out.append(p)
    return out


def thumb_sources() -> list[Path]:
    """/en/products/drywall-screws/ 侧栏 related 实际引用的 6 张产品图（siblingsOf 顺序）。"""
    prod_txt = (ROOT / "src" / "lib" / "products.ts").read_text(encoding="utf-8")
    images = dict(re.findall(r"\{\s*slug:\s*'([^']+)',\s*image:\s*'([^']+)'", prod_txt))
    cat_txt = (ROOT / "src" / "lib" / "productCategories.ts").read_text(encoding="utf-8")
    m = re.search(r"key:\s*'screws'.*?slugs:\s*\[([^\]]+)\]", cat_txt, re.S)
    slugs = re.findall(r"'([^']+)'", m.group(1)) if m else []
    wanted = [s for s in slugs if s != "drywall-screws" and s in images][:6]
    return [ROOT / "public" / images[s].lstrip("/") for s in wanted]


def main() -> int:
    force = "--force" in sys.argv
    if not shutil.which("cwebp"):
        print("FATAL: 找不到 cwebp", file=sys.stderr)
        return 1

    counts = [0, 0]  # made, skipped

    prod: dict[str, list[int]] = {}
    for src in sorted(p for p in SRC_DIR.rglob("*") if p.suffix.lower() in EXTS):
        rel = src.relative_to(SRC_DIR)
        key = "/images/products/" + rel.as_posix()
        OUT_DIR.joinpath(rel.parent).mkdir(parents=True, exist_ok=True)
        w = generate(src, key, OUT_DIR / rel.parent, WIDTHS, QUALITY, force, counts)
        if w:
            prod[key] = w

    cover: dict[str, list[int]] = {}
    for src in cover_sources():
        key = "/images/" + src.relative_to(ROOT / "public" / "images").as_posix()
        w = generate(src, key, COVER_OUT, COVER_WIDTHS, COVER_QUALITY, force, counts, aspect=(16, 9))
        if w:
            cover[key] = w

    thumb: dict[str, list[int]] = {}
    for src in thumb_sources():
        key = "/images/" + src.relative_to(ROOT / "public" / "images").as_posix()
        w = generate(src, key, THUMB_OUT, THUMB_WIDTHS, THUMB_QUALITY, force, counts)
        if w:
            thumb[key] = w

    def ts(name: str, note: str, data: dict[str, list[int]]) -> str:
        return (f"// {note}\n"
                f"export const {name}: Record<string, number[]> = "
                f"{json.dumps(data, ensure_ascii=False, indent=2, sort_keys=True)}\n")

    MANIFEST.write_text(
        "// 自动生成，勿手改：scripts/gen-responsive-images.py\n"
        + ts("imgVariants", "key = 原图路径，value = public/images/opt/prod/ 下已生成的宽度档", prod)
        + "\n" + ts("coverVariants", "文章列表封面：public/images/opt/cover/ 400/480/800 (16:9)", cover)
        + "\n" + ts("thumbVariants", "产品详情页相关缩略图：public/images/opt/thumb/ 64/128", thumb),
        encoding="utf-8",
    )
    print(f"生成 {counts[0]} 个变体，复用 {counts[1]} 个；"
          f"prod={len(prod)} cover={len(cover)} thumb={len(thumb)} 张原图")
    print(f"清单写入 {MANIFEST.relative_to(ROOT)}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

#!/usr/bin/env python3
"""生成产品图响应式变体（PageSpeed：Properly size images 省 357KB）。

背景：CF Pages 静态托管 + next.config images.unoptimized=true，next/image 只会
输出原图、连 sizes 都被剥掉，移动端一张 800×800/75KB 的图塞进 180px 的卡片。
这里用 cwebp 预生成 200 / 400（源≥900 再补 600）三档 webp，放进
public/images/opt/prod/<相对路径>-<宽>.webp，并把"哪些图有哪些档"写成
src/lib/imgVariants.ts，供 ResponsiveImg 组件在构建期直接拼 srcset（不猜路径、缺档不报 404）。

用法：python3 scripts/gen-responsive-images.py [--force]
"""
from __future__ import annotations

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


def source_width(path: Path) -> int:
    out = subprocess.run(
        ["sips", "-g", "pixelWidth", str(path)], capture_output=True, text=True
    ).stdout
    m = re.search(r"pixelWidth:\s*(\d+)", out)
    return int(m.group(1)) if m else 0


def main() -> int:
    force = "--force" in sys.argv
    if not shutil.which("cwebp"):
        print("FATAL: 找不到 cwebp", file=sys.stderr)
        return 1

    files = sorted(p for p in SRC_DIR.rglob("*") if p.suffix.lower() in EXTS)
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    manifest: dict[str, list[int]] = {}
    made = skipped = 0

    for src in files:
        rel = src.relative_to(SRC_DIR)
        key = "/images/products/" + rel.as_posix()
        sw = source_width(src)
        if not sw:
            print(f"SKIP 读不到尺寸 {rel}", file=sys.stderr)
            continue
        widths: list[int] = []
        for w in WIDTHS:
            if sw <= w + 40:  # 源本身就这么小，别放大
                continue
            out = OUT_DIR / rel.parent / f"{rel.stem}-{w}.webp"
            out.parent.mkdir(parents=True, exist_ok=True)
            if out.exists() and not force and out.stat().st_mtime >= src.stat().st_mtime:
                widths.append(w)
                skipped += 1
                continue
            cmd = [
                "cwebp", "-quiet", "-q", QUALITY, "-resize", str(w), "0",
                "-metadata", "none", str(src), "-o", str(out),
            ]
            r = subprocess.run(cmd, capture_output=True, text=True)
            if r.returncode != 0 or not out.exists():
                print(f"FAIL {rel} w={w}: {r.stderr.strip()[:120]}", file=sys.stderr)
                continue
            widths.append(w)
            made += 1
        if widths:
            manifest[key] = widths

    body = json.dumps(manifest, ensure_ascii=False, indent=2, sort_keys=True)
    MANIFEST.write_text(
        "// 自动生成，勿手改：scripts/gen-responsive-images.py\n"
        "// key = 原图路径，value = public/images/opt/prod/ 下已生成的宽度档\n"
        f"export const imgVariants: Record<string, number[]> = {body}\n",
        encoding="utf-8",
    )
    print(f"生成 {made} 个变体，复用 {skipped} 个，覆盖 {len(manifest)} 张原图")
    print(f"清单写入 {MANIFEST.relative_to(ROOT)}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

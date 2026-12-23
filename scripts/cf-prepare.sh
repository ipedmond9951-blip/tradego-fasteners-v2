#!/usr/bin/env bash
# Cloudflare 静态预览构建（仅为迁移验证，不影响 Vercel 生产）
#
# 做三件 Next 静态导出做不了的事：
#   1) 临时挪走 src/app/api（POST 路由无法导出）与 src/proxy.ts（导出不支持 middleware）
#   2) 用 webpack 构建（CF_EXPORT=1 时 next.config 会切到 output:export 并去掉 headers/redirects）
#   3) 把 cf-static/ 里的 _headers、_redirects 塞进产物根目录
#
# 默认裁掉 Next 16 的 RSC 载荷（__next.*.txt / index.txt），否则单次部署 6.9 万个文件、
# 超过 Pages 免费版 2 万文件上限。代价：客户端跳转退化为整页刷新（SEO 无影响）。
# 需要完整载荷时设 CF_TRIM_NAV=0，并改用 Workers 静态资产（付费档 10 万文件上限）。
set -euo pipefail

cd "$(dirname "$0")/.."
ROOT="$(pwd)"
ASIDE="$ROOT/.cf-disabled"
TRIM_NAV="${CF_TRIM_NAV:-1}"

mkdir -p "$ASIDE"
RESTORE=0

restore() {
  if [ "$RESTORE" = "1" ]; then
    [ -d "$ASIDE/api" ] && mv "$ASIDE/api" "$ROOT/src/app/api"
    [ -f "$ASIDE/proxy.ts" ] && mv "$ASIDE/proxy.ts" "$ROOT/src/proxy.ts"
    RESTORE=0
  fi
}
trap restore EXIT

if [ -d "$ROOT/src/app/api" ]; then
  mv "$ROOT/src/app/api" "$ASIDE/api"
  RESTORE=1
fi
if [ -f "$ROOT/src/proxy.ts" ]; then
  mv "$ROOT/src/proxy.ts" "$ASIDE/proxy.ts"
  RESTORE=1
fi

echo "== next build (webpack, output: export) =="
CF_EXPORT=1 npx next build --webpack

OUT="$ROOT/out"
[ -d "$OUT" ] || { echo "构建产物 out/ 不存在，构建失败"; exit 1; }

cp "$ROOT/cf-static/_headers" "$OUT/_headers"
cp "$ROOT/cf-static/_redirects" "$OUT/_redirects"

# 高级模式 worker：接手 Vercel middleware 的「国家→语言」跳转、/go 破例入口、
# 220 条 next.config redirects、/api/* 过渡期回源，并补回长缓存头（高级模式不读 _headers）。
# redirects 表在仓库里固化（cf-worker/_redirects.generated.js），CI 里不再现场解析 next.config.ts：
# strip-types 在 runner 上对 .ts 的 CJS/ESM 判定不稳定。next.config.ts 改了以后在本机跑
#   node --experimental-strip-types scripts/cf-gen-redirects.mjs
# 并提交生成结果；下面的哈希校验用来提醒表已过期。
if [ -f "$ROOT/scripts/cf-gen-redirects.mjs" ]; then
  want=$(shasum -a 256 "$ROOT/next.config.ts" 2>/dev/null | cut -c1-16 || sha256sum "$ROOT/next.config.ts" | cut -c1-16)
  have=$(cat "$ROOT/cf-worker/.nextconfig.sha256" 2>/dev/null || echo none)
  [ "$want" = "$have" ] || echo "⚠️  next.config.ts 已变（$want ≠ $have），redirects 表可能过期，建议重跑 cf-gen-redirects.mjs"
fi
python3 - "$ROOT" "$OUT" <<'PYGEN'
import sys, pathlib
root, out = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2])
worker = (root / 'cf-worker/_worker.js').read_text()
gen = (root / 'cf-worker/_redirects.generated.js').read_text()
gen = gen.split('\n', 1)[1] if gen.startswith('//') else gen   # 去掉生成器的注释行
if 'const REDIRECTS = []; // __GEN__' not in worker:
    raise SystemExit('worker 缺少 __GEN__ 占位，构建中止')
worker = worker.replace('const REDIRECTS = []; // __GEN__ 由 scripts/cf-gen-redirects.mjs 生成并在 cf-prepare.sh 注入', gen.strip())

# API 用 SKU 英文名表（scripts/cf-gen-api-catalog.mjs 生成）
catalog_path = root / 'cf-worker/_api-catalog.generated.js'
if not catalog_path.exists():
    raise SystemExit('缺少 cf-worker/_api-catalog.generated.js，先跑 node scripts/cf-gen-api-catalog.mjs')
catalog = catalog_path.read_text()
catalog = '\n'.join(line for line in catalog.splitlines() if not line.startswith('//'))
if 'const API_CATALOG = {}; // __API_CATALOG__' not in worker:
    raise SystemExit('worker 缺少 __API_CATALOG__ 占位，构建中止')
worker = worker.replace('const API_CATALOG = {}; // __API_CATALOG__ 由 scripts/cf-gen-api-catalog.mjs 生成并在 cf-prepare.sh 注入', catalog.strip())
if 'const API_CATALOG = {' not in worker:
    raise SystemExit('catalog 注入失败')

(out / '_worker.js').write_text(worker)
print('worker: out/_worker.js 已拼装（含', gen.count('],[') + 1, '条 redirects、', catalog.count('\":\"') + 1, '个 SKU 名）')
PYGEN

if [ "$TRIM_NAV" = "1" ]; then
  find "$OUT" -type f \( -name '__next.*.txt' -o -name 'index.txt' \) -delete
fi

echo "== 产物统计 =="
echo "文件数: $(find "$OUT" -type f | wc -l | tr -d ' ')"
echo "体积:   $(du -sh "$OUT" | cut -f1)"
echo "HTML:   $(find "$OUT" -name '*.html' | wc -l | tr -d ' ')"

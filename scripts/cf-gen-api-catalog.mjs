#!/usr/bin/env node
// 生成 cf-worker/_api-catalog.generated.js —— Worker 侧 API 用的 SKU 英文名表。
//
// 为什么要生成：报价/询盘邮件里的产品名来自 src/lib/productI18n.ts 的 productNames[slug].en，
// Worker 跑不了 TS 也带不动 847 行的多语种字典，所以把「slug → 英文名」抽成一张扁平表。
//
// 做法：用 tsc 把 products.ts / productI18n.ts 编成临时 ESM，再 import 取数据。
// 用法：node scripts/cf-gen-api-catalog.mjs
// 触发时机：products.ts / productI18n.ts 有新增 SKU 时重跑并提交生成结果。
import { execFileSync } from 'node:child_process'
import { mkdtempSync, writeFileSync, existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, dirname } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const tmp = mkdtempSync(join(tmpdir(), 'cf-catalog-'))

// tsc 会因为 productI18n.ts 里 `from '@/i18n'` 这个类型别名路径报 TS2307（退出码 2），
// 但 emit 是成功的（类型导入在 emit 时被抹掉）。所以只校验产物是否落地，不把退出码当失败。
try {
  execFileSync('npx', ['tsc', 'src/lib/products.ts', 'src/lib/productI18n.ts',
    '--outDir', tmp, '--module', 'esnext', '--target', 'es2020',
    '--moduleResolution', 'bundler', '--skipLibCheck'], { cwd: root, stdio: 'inherit' })
} catch {
  // 见上：TS2307 不影响 emit
}
for (const file of ['products.js', 'productI18n.js']) {
  if (!existsSync(join(tmp, file))) throw new Error(`tsc 未产出 ${file}`)
}

writeFileSync(join(tmp, 'package.json'), '{"type":"module"}')
const { productNames } = await import(pathToFileURL(join(tmp, 'productI18n.js')).href)
const { allProducts } = await import(pathToFileURL(join(tmp, 'products.js')).href)

const catalog = {}
const missing = []
for (const product of allProducts) {
  const name = productNames[product.slug]?.en
  if (!name) missing.push(product.slug)
  catalog[product.slug] = name || ''
}

const lines = [
  '// 由 scripts/cf-gen-api-catalog.mjs 生成，勿手改。',
  `// ${Object.keys(catalog).length} 个 SKU 的英文名（报价/询盘邮件用）。`,
  `const API_CATALOG = ${JSON.stringify(catalog, null, 0)};`,
  '',
]
writeFileSync(join(root, 'cf-worker/_api-catalog.generated.js'), lines.join('\n'))
console.log(`catalog: ${Object.keys(catalog).length} 个 SKU` + (missing.length ? `，缺英文名: ${missing.join(', ')}` : ''))

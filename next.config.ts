import fs from "node:fs";
import path from "node:path";
import type { NextConfig } from "next";

// 2026-11-25: 合并文章的旧 slug（content/articles/*.json 的 redirectTo）统一在这里出 308。
// 之前只有手工登记的那几条是 permanent:true；漏登记的会落到页面级 redirect()，那是 307
// 临时跳转、还会多一跳 no-slash→slash（实测 senegal 那条是 307→308→200）。
// 这里从内容文件直接生成，以后再做 301 合并不用记得回来改配置。
const LOCALE_PATTERN = ":locale(en|zh|es|ar|fr|pt|ru|ja|de|hi)";
const aliasRedirects = (() => {
  const dir = path.join(process.cwd(), "content", "articles");
  if (!fs.existsSync(dir)) return [];
  const out: { source: string; destination: string; permanent: boolean }[] = [];
  for (const file of fs.readdirSync(dir)) {
    if (!file.endsWith(".json")) continue;
    try {
      const data = JSON.parse(fs.readFileSync(path.join(dir, file), "utf8"));
      if (!data?.slug || !data?.redirectTo) continue;
      out.push({
        source: `/${LOCALE_PATTERN}/industry/${data.slug}/`,
        destination: `/${LOCALE_PATTERN}/industry/${data.redirectTo}/`,
        permanent: true,
      });
    } catch {
      // 坏文件交给 content_gate 报，不在这里阻断构建
    }
  }
  return out;
})();

// 2026-12-11: 33 个外部供货目录系列已整批下线（来源/版权原因，不得在站上出现）。
// 这些 URL 曾被 sitemap 收录，直接 404 会掉索引，统一 308 到品类列表。
const RETIRED_PRODUCT_SLUGS = [
  'f-type-brad-nails',
  't-type-brad-nails',
  'st-type-brad-nails',
  'fst-st-nails',
  'headless-pins-brad-nails',
  'window-door-nails',
  '10j-series-staples',
  '10f-series-staples',
  '4j-series-staples',
  '92-series-staples',
  'n-type-staples',
  'k-type-staples',
  '71-series-staples',
  '14-series-staples',
  '80-series-staples',
  '98-series-staples',
  'p-series-staples',
  'jumbo-coil-nails',
  'collated-wood-nails',
  'flooring-nails',
  'pipe-clip-nails',
  'hex-flange-self-drilling-screw',
  'truss-head-self-drilling-screw',
  'countersunk-self-drilling-screw',
  'hex-flange-self-tapping-screw',
  'collated-drywall-screws',
  'corner-screw-with-plug',
  'integrated-shooting-nails',
  'gas-shooting-nails',
  'stainless-hydraulic-hinge',
  'damping-slide-rail',
  'nail-gun-series',
  'silicone-structural-adhesive',
];

const retiredProductRedirects = RETIRED_PRODUCT_SLUGS.flatMap((slug) => [
  {
    source: `/${LOCALE_PATTERN}/products/${slug}/`,
    destination: `/${LOCALE_PATTERN}/products/`,
    permanent: true,
  },
  {
    source: `/${LOCALE_PATTERN}/products/${slug}`,
    destination: `/${LOCALE_PATTERN}/products/`,
    permanent: true,
  },
]);

const nextConfig: NextConfig = {
  turbopack: {
    root: "..",
  },
  experimental: {
    // 2026-12-29 PageSpeed 整改【已试过又撤掉】：experimental.inlineCss 在 Next 16.2.3 上
    // 会把同一份 CSS 写进 HTML 三遍（<style> 一次 + RSC flight 两份），实测 /en/ 原始 HTML
    // 622KB → 836KB、gzip 70KB → 105KB，等于用 180KB 下载换 200ms 阻塞，不划算。
    // 结论：CSS 保持外链（11.4KB gzip、一个请求），别再开 inlineCss。
    // Vercel 构建机自报 2 核，Next 于是只用 1 个 worker 生成 2784 个静态页（6.9 分钟）。
    // 强制多开 worker，页面生成是 IO/JSON 解析为主，超配也能明显加速。
    cpus: 4,
  },
  trailingSlash: true,
  // 2026-11-25 额度整改: 页面函数原先各自打包 public/images(119MB) + content(56MB),
  // 单函数 trace 186MB、Vercel 侧 136MB, 每次部署重复一份 → Deployment/Function Storage 爆表。
  // 这些资源只在构建期读取, 运行时由 CDN 直接出 public 静态文件, 无需进函数包。
  outputFileTracingExcludes: {
    // 2026-11-29: sitemap.xml 与 /search/*.json 都是纯静态分发文件，函数内没有 fs 读取，
    // 之前被 tracing 误装进首页函数包（sitemap.xml 单项 881KB），一并剔除，压回 5MB 以内。
    // 2026-12-11: public/downloads(4MB PDF, 12-10 上线的官方目录) 同样只是 CDN 静态分发，
    // 被 trace 后单函数从 2.45MB 涨到 6.29MB，越过 5MB 上限，一并剔除。
    // 2026-12-11: data/（tradewind 快照，gitignore，远端不存在）在本地被 trace 进 /api/quote，
    // 本地 trace 假高到 8.5MB；剔除后本地口径与远端一致。
    '*': ['public/images/**', 'public/videos/**', 'public/downloads/**', 'data/**', 'content/**', 'public/sitemap.xml', 'public/sitemap-index.xml', 'public/search/**'],
  },
  // Edge redirects — handled at Vercel edge (~50ms) instead of server-side (~200ms)
  // PageSpeed Insights flagged redirect chain (/) → (/en) costing ~200ms.
  async redirects() {
    return [
      // 合并旧 slug 的永久跳转（从 content/articles/*.json 的 redirectTo 生成，见文件顶部）
      ...aliasRedirects,
      ...retiredProductRedirects,
      {
        source: '/',
        destination: '/en/',
        permanent: true, // 308
      },
      // 2026-07-16 23:30 修复 GSC 索引问题: 移除 8 语言 301 重定向
      // 原 5b0badf 把 8 语言重定向到 /en, 造成 GSC 1,485 重定向 + 366 重复
      // 正确做法: 保留 10 语言 URL, 加完整 hreflang 让 Google 识别
      // (旧的 8-lang redirect rule 已删, 下次 build 自动生效)
      // 2026-06-19: 修复文件名 bug - 旧 slug 含空格, 用 %20 URL 访问需重定向到正确 slug
      // Vercel router URL-decodes %20 BEFORE matching redirect source
      {
        source: '/:locale(en|zh|es|ar|fr|pt|ru|ja|de|hi)/industry/south%20africa-fasteners-china-import-guide/',
        destination: '/:locale/industry/south-africa-fasteners-china-import-guide/',
        permanent: true,
      },
      {
        source: '/:locale(en|zh|es|ar|fr|pt|ru|ja|de|hi)/industry/south%20africa-fasteners-china-import-guide',
        destination: '/:locale/industry/south-africa-fasteners-china-import-guide/',
        permanent: true,
      },
      // 2026-07-16 23:30 修复 404 URLs (GSC 43 个 "未找到")
      // 旧版: 8 langs 重定向到 /en, 导致 /fr/en, /es/en/, /hiundefined 等 BUG URL
      // 现在 10 langs 都 200 OK, 这些 BUG URL 自然消失
      // 但保留以下软 404 修复 (GSC "软 404" 27 个)
      // 注: trailingSlash: true 会先做 no-/→-/ 308, 所以 redirect 源要带 /
      {
        // /products/hex-nuts (没 /en/ 前缀的 BUG URL) → /en/products/ (产品列表)
        // 原目标 /en/products/hex-nuts 不存在, 改为产品列表页
        source: '/products/:slug/',
        destination: '/en/products/',
        permanent: true,
      },
      {
        // /en/quote/, /es/quote/, 等 → /en/contact/
        source: '/:locale(en|zh|es|ar|fr|pt|ru|ja|de|hi)/quote/',
        destination: '/en/contact/',
        permanent: true,
      },
      // 2026-11-23: 同日两次管道重跑导致尼日利亚港口题材重复，合并到内容更完整的一篇
      {
        source: '/:locale(en|zh|es|ar|fr|pt|ru|ja|de|hi)/industry/nigeria-port-upgrades-raise-fastener-procurement-risks/',
        destination: '/:locale/industry/nigeria-port-upgrades-and-fastener-import-lead-times/',
        permanent: true,
      },
      // 2026-11-24: 该 slug 已改写为正式《非洲市场紧固件采购指南》，改为 200 服务，与 sitemap 保持一致
      // 2026-11-22: 旧产品 slug 已改名但旧 URL 仍在被访问/索引
      // 旧 URL 返回 200 + "Product Not Found"（软 404），既无内链也伤索引
      // 统一 301 到当前 slug
      {
        source: '/:locale(en|zh|es|ar|fr|pt|ru|ja|de|hi)/products/ibr-roofing-nails/',
        destination: '/:locale/products/ibr-nails/',
        permanent: true,
      },
      {
        source: '/:locale(en|zh|es|ar|fr|pt|ru|ja|de|hi)/products/flat-washers/',
        destination: '/:locale/products/washers/',
        permanent: true,
      },
      // 2026-11-23 索引治理: 处理 GSC「未找到 (404)」85 条中的可修复模式
      // 1) 重复语种前缀: /es/en/contact/ → /es/contact/（旧 8 语言重定向时代的 BUG 链接）
      {
        source: '/:locale(en|zh|es|ar|fr|pt|ru|ja|de|hi)/en/:path*',
        destination: '/:locale/:path*/',
        permanent: true,
      },
      // 2) BUG URL /ruundefined/ /esundefined 等 → 对应语言首页
      ...['en', 'zh', 'es', 'ar', 'fr', 'pt', 'ru', 'ja', 'de', 'hi'].map((l) => ({
        source: `/${l}undefined`,
        destination: `/${l}/`,
        permanent: true,
      })),
      // 3) 旧目录 /articles/<slug>/ → 现文章路径
      {
        source: '/articles/:slug*',
        destination: '/en/industry/:slug*/',
        permanent: true,
      },
      // 4) 旧扁平文章路径（无 /industry/ 前缀或已改名）→ 现文章，根级和带语种两种写法都收
      ...[
        ['china-fasteners-zimbabwe-procurement-guide', 'china-fasteners-zimbabwe-procurement-guide'],
        ['anchor-bolts-foundation-guide', 'anchor-bolts-foundation-guide'],
        ['africa-fastener-market-opportunities-2026', 'africa-fastener-market-opportunities-2026'],
        ['southern-africa-fastener-market-southafrica-botswana', 'southern-africa-fastener-market-southafrica-botswana'],
        ['southern-africa-fastener-market', 'southern-africa-fastener-market-southafrica-botswana'],
        ['high-tensile-bolts-grade-8-8-10-9', 'high-tensile-bolts-grade-guide'],
        ['high-tensile-bolts', 'high-tensile-bolts-grade-guide'],
        ['structural-bolts', 'high-tensile-structural-bolts-guide'],
        ['concrete-anchors', 'concrete-anchors-selection-guide'],
        ['durban-port-import-procedures', 'south-africa-fasteners-china-import-guide'],
        ['quality-control-fasteners', 'fastener-quality-control-inspection-procedures'],
        ['sabs-standards-fasteners', 'south-africa-sabs-fastener-import-requirements'],
        ['water-infrastructure-fasteners', 'agrifastener-water-infrastructure'],
        ['china-fastener-export-guide', 'fastener-export-china-to-africa-guide'],
        ['afcfta-trade-benefits', 'african-ftz-fastener-import-procedures'],
        // 2026-11-23 GA4「Article Not Found」177 次 / GSC 404 复核后补的映射
        ['anchor-bolt-selection-guide', 'anchor-bolts-selection-guide'],
        ['drywall-screws-selection-guide', 'drywall-screws-complete-guide'],
        ['drc-copper-belt-fastener-market', 'dr-congo-drc-mining-fastener-market'],
        ['zimbabwe-mining-sector-fastener-guide', 'zimbabwe-mining-fastener-grade-selection'],
        ['china-fastener-manufacturer-guide', 'china-iso-9001-fastener-manufacturer-directory'],
        ['africa-port-logistics-fastener-export', 'fastener-export-china-to-africa-guide'],
        ['zim-construction-industry-overview', 'zimbabwe-construction-fastener-market'],
        ['zimbabwe-fastener-import', 'zimbabwe-import-duty-fastener-tariff-2026'],
        ['zimbabwe-construction-fastener-guide', 'zimbabwe-construction-fastener-market'],
        ['africa-construction-infrastructure-fastener-demand', 'africa-fastener-market-opportunities-2026'],
        ['afcfta-landed-cost-guide', 'african-ftz-fastener-import-procedures'],
      ].flatMap(([from, to]) => {
        const rules = [
          { source: `/${from}/`, destination: `/en/industry/${to}/`, permanent: true },
        ];
        // 2026-11-23 修复：GSC 里的旧链接都是 /<locale>/industry/<old-slug>/，
        // 早先生成时漏了 industry/ 段，导致 10 语种版本的 404 一直没被修掉。
        // 另外 from === to 的旧路径只做「根级 → /en/industry/」搬迁，
        // 不能再生成语种版规则，否则会 308 重定向到自己形成死循环。
        if (from !== to) {
          rules.push({
            source: `/:locale(en|zh|es|ar|fr|pt|ru|ja|de|hi)/industry/${from}/`,
            destination: `/:locale/industry/${to}/`,
            permanent: true,
          } as (typeof rules)[number]);
        }
        return rules;
      }),
      // 2026-12-03 GSC 404 批量收敛（GSC 报告 201 条 404 中 181 条是内容页）
      // 问题分两族：① 历史产品族 slug（如 /ar/products/lock-nuts/，产品改版后不存在）
      // ② 旧扁平文章路径（如 /en/quality-control-fasteners/，缺 /industry/ 段）
      // 产品族按语义就近归并：能对上真实产品的给产品页，对不上的落到产品总览（真实分类页，
      // 不是首页兜底）；将来给这些品类单独建页时，只需删掉对应映射。
      ...(() => {
        const L = ':locale(en|zh|es|ar|fr|pt|ru|ja|de|hi)';
        const productFamily: Record<string, string | null> = {
          // → 具体产品页
          'roofing-nails': 'ring-shank-roofing-nails',
          'lock-nuts': 'nylon-lock-nuts',
          'threaded-rod': 'threaded-rods',
          'hex-bolts': 'din931-hex-bolt-grade-8-8-hdg',
          'hex-bolts-grade-88': 'din931-hex-bolt-grade-8-8-hdg',
          'hdg-bolts': 'din931-hex-bolt-grade-8-8-hdg',
          'galvanized-bolts': 'din931-hex-bolt-grade-8-8-hdg',
          'high-tensile-bolts': 'astm-a325-structural-bolt-set',
          'high-strength-structural-bolts': 'astm-a325-structural-bolt-set',
          'structural-bolts': 'astm-a325-structural-bolt-set',
          'structural-anchor-bolts': 'astm-a325-structural-bolt-set',
          // 2026-12-28：文章内链扫出 5 个仍在裸 404 的历史 slug（实链在 uganda/angola/agri 页里）
          'plow-bolts': 'carriage-bolts',
          'astm-a325-bolts': 'astm-a325-structural-bolt-set',
          'astm-a490-bolts': 'astm-a325-structural-bolt-set',
          'iso-898-1-bolts': 'din931-hex-bolt-grade-8-8-hdg',
          'astm-a193-b7': 'astm-a193-b7-stud-bolts',
          'washers-flat': 'washers',
          'epdm-washers': 'washers',
          'nylon-washers': 'washers',
          'isolation-washers': 'washers',
          'nuts-washers': 'washers',
          'Nuts-washers-assortment': 'washers',
          // 2026-12-14 GSC 复看补：GSC 404 抽样里仍在裸 404 的 6 个历史 slug（旧站 sitemap 遗留，
          // 文章里也有内链指向）。前三只有确定单品页，后三个是泛品类，落产品总览。
          'pipe-flange-bolts': 'flange-bolts',
          'hot-dip-galvanized-bolts': 'din931-hex-bolt-grade-8-8-hdg',
          'structural-nuts': 'heavy-hex-nut-astm-a563-2h',
          'concrete-anchors': 'drop-in-anchors',
          'bulk-fasteners': null,
          '316l-stainless-fasteners': null,
          'stainless-steel-fasteners': null,
          // → 产品总览（暂无对应单品页的品类）
          'agricultural-fasteners': null,
          'belt-tools': null,
          'deck-screws': null,
          'metal-roofing-fasteners': null,
          'nuts': null,
          'stainless-bolts': null,
          'stainless-nuts': null,
          'stainless-steel-bolts': null,
          'stainless-steel-nuts': null,
          'stainless-fasteners': null,
          'structural-fasteners': null,
          'structural-screws': null,
          'structural-hex-nuts': null,
          'timber-screws': null,
          'timber-fasteners': null,
          'treated-timber-hardware': null,
          'allen-keys': null,
          'socket-cap-screws': null,
          'socket-screws': null,
          'conveyor-fasteners': null,
          'dowel-pins': null,
          'shaft-collars': null,
          'couplings': null,
          'base-plates': null,
          'fasteners': null,
          'quality-fasteners': null,
          'astm-a320-l7': null,
          'iso-3506-bolts': null,
          'drill-point-screws': null,
          'nylon-bolts': null,
          'nylon-nuts': null,
        };
        const rules = Object.entries(productFamily).map(([from, to]) => ({
          source: `/${L}/products/${from}/`,
          destination: to ? `/${L}/products/${to}/` : `/${L}/products/`,
          permanent: true,
        }));
        // 旧扁平文章路径（缺 industry/ 段，10 语种都会出现）
        const flatArticle: Array<[string, string | null]> = [
          ['quality-control-fasteners', 'fastener-quality-control-inspection-procedures'],
          ['sabs-standards-fasteners', 'south-africa-sabs-fastener-import-requirements'],
          ['high-tensile-bolts-grade-8-8-10-9', 'high-tensile-bolts-grade-guide'],
          ['fastener-material-selection-guide', 'fastener-material-selection-guide'],
          ['fastener-corrosion-resistance-guide', 'fastener-corrosion-resistance-guide'],
          ['fastener-standards-din-iso-astm-comparison', 'fastener-standards-din-iso-astm-comparison'],
          ['afcfta-trade-benefits', 'african-ftz-fastener-import-procedures'],
          ['southern-africa-fastener-market', 'southern-africa-fastener-market-southafrica-botswana'],
          ['africa-fastener-market-opportunities-2026', 'africa-fastener-market-opportunities-2026'],
          ['china-fastener-export-guide', 'fastener-export-china-to-africa-guide'],
          ['durban-port-import-procedures', 'south-africa-fasteners-china-import-guide'],
          // 无对应文章 → 行业文章列表
          ['kigali-import-procedures', null],
          // 2026-12-04：'zimbabwe-fasteners-wholesale' 原按「旧扁平文章路径」被并到 /{L}/industry/，
          // 但 /en/zimbabwe-fasteners-wholesale/ 已是独立落地页（en 独占，带 FAQPage/BreadcrumbList），
          // 别名规则会把落地页 308 走掉、页面永远打不开，故从此表移除（非 en 路径由页面自身 301 到 /en/）。
        ];
        rules.push(
          ...flatArticle.map(([from, to]) => ({
            source: `/${L}/${from}/`,
            destination: to ? `/${L}/industry/${to}/` : `/${L}/industry/`,
            permanent: true,
          })) as typeof rules,
        );
        // 少数 /industry/<slug>/ 本身在该语种不存在（或只有 en 独立页）
        rules.push(
          {
            source: `/${L}/industry/fastener-import-guide-africa/`,
            destination: `/${L}/industry/south-africa-fasteners-china-import-guide/`,
            permanent: true,
          },
          {
            source: `/${L}/industry/kigali-import-procedures/`,
            destination: `/${L}/industry/`,
            permanent: true,
          },
          {
            // 该页是 en 单语种独立页（不在 /industry/ 下），各语种统一归并到它
            source: `/${L}/industry/zimbabwe-fasteners-wholesale/`,
            destination: '/en/zimbabwe-fasteners-wholesale/',
            permanent: true,
          },
        );
        return rules;
      })(),
      // 2026-11-26 OBS-2/F9: 无前缀行业文章路径固定 308 到 /en（x-default 语言）。
      // 顺序刻意排在上面所有别名规则（content/articles/*.json 的 redirectTo）与 /products/:slug/、
      // /articles/:slug* 等旧 slug 规则之后——Next redirects 首命中即停，宽泛通配放前面会吞掉别名。
      // 取舍：proxy 的 307 是按 IP 国家选语种（临时语义正确），但爬虫侧重复产生 2,104 条自动重定向；
      // 本规则只覆盖 /industry/:slug*/，把无前缀行业旧链永久归并到 en 以换取索引合并。代价是非英语国家
      // 用户访问无前缀旧链会落到 en 而非本国语种；其它无前缀路径仍走 proxy 的 geo 逻辑，不在此规则内。
      {
        source: '/industry/:slug*/',
        destination: '/en/industry/:slug*/',
        permanent: true,
      },
      // 2026-12-27: 收敛 /blog 幽灵路径，避免 302 -> /en/blog/* -> 404 浪费爬虫预算
      {
        source: '/blog',
        destination: '/en/industry/',
        permanent: true,
      },
      {
        source: '/blog/:path*',
        destination: '/en/industry/',
        permanent: true,
      },
      {
        source: '/:locale(en|zh|es|ar|fr|pt|ru|ja|de|hi)/blog',
        destination: '/:locale/industry/',
        permanent: true,
      },
      {
        source: '/:locale(en|zh|es|ar|fr|pt|ru|ja|de|hi)/blog/:path*',
        destination: '/:locale/industry/',
        permanent: true,
      },
    ];
  },
  // 静态资源长缓存：优化衍生图与字体内容不变，可 immutable
  async headers() {
    return [
      {
        source: '/images/opt/:path*',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
      },
      {
        source: '/fonts/:path*',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
      },
      {
        source: '/images/:path*',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=604800, stale-while-revalidate=2592000' }],
      },
      // 2026-11-24 额度治理: 语种页面全部预渲染, 且已去掉 middleware 的 Set-Cookie,
      // 这里让 CDN 缓存一天、过期后 7 天内先返回旧版本再后台刷新,
      // 把 Fast Origin Transfer 从"每次访问都回源"压成"每天最多回源一次".
      // 2026-12-11 二次加码: 每次部署都是新 deployment、CDN 缓存从冷启动, 内容更新靠
      // 部署生效而不是靠缓存过期, 所以 s-maxage 拉到 7 天、SWR 拉到 30 天不会拖慢发布,
      // 只把回源频率从"每页每天一次"再压到"每页每 7 天一次"。
      {
        source: '/:locale(en|zh|es|ar|fr|pt|ru|ja|de|hi)/:path*',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=0, s-maxage=604800, stale-while-revalidate=2592000' },
        ],
      },
      {
        source: '/:locale(en|zh|es|ar|fr|pt|ru|ja|de|hi)',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=0, s-maxage=604800, stale-while-revalidate=2592000' },
        ],
      },
      // sitemap 已改由 next-sitemap 构建时生成静态文件, 给它一小时 CDN 缓存
      {
        source: '/sitemap.xml',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=600, s-maxage=86400' }],
      },
    ];
  },
  images: {
    // 2026-07-15 fix: Vercel Next.js image optimization 走 Pro plan (402 Payment Required)
    // 禁掉优化器, 所有 <Image> 自动用原始 /images/...jpg 路径, 跟 5 美元 VPS 哲学一致
    unoptimized: true,
    qualities: [75, 80],
    formats: ['image/avif', 'image/webp'],
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**.vercel-insights.com',
      },
    ],
    minimumCacheTTL: 60,
  },
};


// --- Cloudflare 静态导出开关（迁移验证用；Vercel 生产构建不受影响）---
// CF_EXPORT=1 时切成 output:'export'，并去掉 export 不支持的三项配置。
if (process.env.CF_EXPORT === '1') {
  const cfg = nextConfig as unknown as Record<string, unknown>;
  cfg.output = 'export';
  delete cfg.headers;
  delete cfg.redirects;
  delete cfg.rewrites;
}

export default nextConfig;

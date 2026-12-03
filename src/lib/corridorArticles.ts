// 服务「津巴布韦 + 贝拉走廊」的英文文章（36 篇）。来源：docs/quick/QUICK-CORRIDOR-INVENTORY-2026-12-03.md（A 组 25 + B 组 9）。
// 2026-12-04 整改：盘点中「建议改写」的 2 篇（Zambia Copperbelt 矿业设备、DRC 加丹加铜钴）已改写到位，纳入本清单；
// 盘点中「建议降级/重新归类」的 5 篇（莫桑比克 LNG 北部 2 篇、马普托 1 篇、博茨瓦纳 2 篇、洛比托走廊 1 篇）不属贝拉走廊，保持在本清单之外。
export const corridorArticleSlugs = [
  'china-fasteners-zimbabwe-procurement-guide',
  'china-zimbabwe-fastener-shipping-container-guide',
  'dr-congo-drc-mining-fastener-market',
  'drc-diamond-mining-fasteners',
  'drc-mining-concession-fastener-logistics',
  'fastener-supply-chain-africa-beira-corridor',
  'harare-fastener-distributor-supplier-guide',
  'malawi-fastener-market-case-study',
  'mining-equipment-fasteners-zambia-southafrica',
  'mozambique-fastener-import-market-guide',
  'mozambique-fastener-market-case-study',
  'mozambique-hardware-supplier',
  'zambia-copper-mining-fasteners-grade-selection-2026',
  'zambia-fastener-market-case-study',
  'zambia-fastener-supplier',
  'zim-construction-anchor-bolts-lifecycle-cost-salt-spray',
  'zim-construction-anchor-bolts-rfq-template-corrosion-resistance',
  'zim-construction-anchor-bolts-supplier-evaluation-corrosion-resistance',
  'zim-construction-flat-washers-standard-explainer-lead-time',
  'zim-construction-lock-nuts-rfq-template-bolt-pattern',
  'zim-construction-lock-washers-tco-analysis-stress-cracking',
  'zim-construction-threaded-rods-supplier-evaluation-cost-optimization',
  'zim-construction-u-bolts-spec-checklist-mill-cert-traceability',
  'zim-construction-u-bolts-supplier-evaluation-galvanic-corrosion',
  'zimbabwe-agricultural-fastener-requirements',
  'zimbabwe-bolts-screws-b2b-construction-exports-2026',
  'zimbabwe-bulawayo-construction-hardware-supply',
  'zimbabwe-construction-fastener-market',
  'zimbabwe-construction-megaprojects-fastener-demand',
  'zimbabwe-fastener-market-case-study',
  'zimbabwe-fastener-supplier',
  'zimbabwe-import-duty-fastener-tariff-2026',
  'zimbabwe-mining-fastener-grade-selection',
  'zimbabwe-road-bridge-rehabilitation-fastener-supply',
  'zimbabwe-rural-electrification-fastener-specifications',
  'zimbabwe-warehousing-racking-fastener-safety',
] as const

export const isCorridorArticle = (slug: string) =>
  (corridorArticleSlugs as readonly string[]).includes(slug)

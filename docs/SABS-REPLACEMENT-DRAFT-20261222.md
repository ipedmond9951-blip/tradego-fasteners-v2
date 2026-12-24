# SABS/SANS 1195 与首页 ISO 1052 替换审阅草案

日期：2026-12-22  
状态：业务/技术负责人审阅稿；本批不改事实源或批量回写文章。

## 建议结论

`SABS 1195` / `SANS 1195` 在六个屋面钉产品条目中被用作尺寸或产品规范锚点，现有事实源未提供标准版本、官方标题或条文文本。本草案不把任何候选直接宣布为等同替代。先由技术负责人取得 SABS 受控目录及标准正文，确认产品范围、版本、尺寸与试验条款后，再决定每个 SKU 的规范性引用。候选标准可能分别覆盖钉子本体、屋面紧固件或围护系统，不能互相替代。

## 六个产品条目

| `products.ts` slug | 当前 `specs.standard` | 候选审阅方向 | 边界与待核 |
|---|---|---|---|
| `ibr-nails` | `SABS 1195` | SANS 820；SANS 1273；EN 10230-1；ASTM F1667 | SANS 820 / EN 10230-1 更像钢丝钉本体与尺寸候选；SANS 1273 面向屋面/墙面板材紧固件，需核实是否覆盖该类型伞头钉；ASTM F1667 覆盖 driven fasteners 的多个类别，但需核对具体 roof sheathing nail 类型与尺寸。 |
| `roofing-top-nails` | `SABS 1195 dimensions / EN 10230-1` | SANS 820；SANS 1273；ASTM F1667 | 已列 EN 10230-1，但须确认带帽垫圈成套供货是否落入其范围；胶帽/密封垫的材料与老化要求可能需另引项目或系统规范。 |
| `umbrella-head-roofing-nails-hdg` | `SANS 1195 dimensions` | SANS 820；SANS 1273；ASTM F1667；ISO 1461（仅镀层候选） | 钉体几何、屋面紧固件功能和热浸镀层是不同事项；不能用 ISO 1461 代替钉体尺寸/性能规范。核验具体镀层是否属于 ISO 1461 适用范围及是否另有紧固件专用要求。 |
| `ring-shank-roofing-nails` | `SANS 1195 dimensions` | SANS 820；SANS 1273；EN 10230-1；ASTM F1667 | 需逐条确认环纹杆、伞头及钉长是否在标准所列型式内；不能把一般钢丝钉尺寸覆盖推断为屋面抗拔或系统性能证明。 |
| `stainless-steel-roofing-nails` | `SANS 1195 dimensions` | SANS 1273；ASTM F1667；EN 10230-1（材料范围待确认） | SANS 820 候选名称为 mild steel nails，不能直接套用于不锈钢钉；核对候选标准的材料牌号、耐蚀要求及异种金属接触边界。 |
| `roofing-nails-pvc-washer` | `SANS 1195 dimensions` | SANS 1273；EN 10230-1 / ASTM F1667（仅钉体候选）；ISO 1461（仅镀层候选） | 成套件含 PVC washer。钉体、垫圈、密封与板材系统需要分开确认；不得把钉体标准写成整套水密或寿命认证。 |

## 候选标准适用边界

- **SANS 820**：公开南非法规资料将其列为 *Mild steel nails*。可作为低碳钢/普通钢钉本体的优先核验候选；不据此推导不锈钢、屋面系统或带帽垫圈的性能要求。必须由 SABS 目录确认当前版本、正式标题和范围。
- **SANS 1273**：公开屋面系统资料将其称为屋面和墙面板材紧固件规范，涉及屋面/墙面覆盖用紧固件及腐蚀防护。可能最贴近屋面应用，但要核对其是否包含六类钉子的具体型式、尺寸、基材和镀层类别。
- **SANS 10237**：公开资料指向压型金属板屋面/侧墙围护系统的设计、安装或系统要求。适合检查围护系统级接口与安装边界；不能单独替代紧固件产品尺寸/材料标准。需核实当前版次和与 SANS 1273 的引用关系。
- **EN 10230-1**：范围为一般用途 loose steel wire nails 的优选形状、尺寸、公差及表面涂层要求。对钢丝钉本体有参考价值；需确认特定屋面伞头、环纹和垫圈组合是否覆盖。
- **ASTM F1667**：范围覆盖 nails、spikes、staples 等 driven fasteners，并列有 roof sheathing ring shank nail 类型。需按具体类型核对尺寸、材料、性能及适用版本；不自动构成南非法规合规证明。
- **ISO 1461**：规定浸镀在成形铁/钢制品上的热浸镀锌层一般属性与试验方法；其说明指出若产品已有专用标准，专用标准可能有额外或不同要求。只可作为适用时的镀层候选，不能代替钉体规范。

### 初步证据（供复核，不替代受控标准正文）

- SABS 标准购买与目录入口：[SABS Purchase Standard](https://www.sabs.co.za/purchase-standard)、[SABS Standards](https://www.sabs.co.za/standards)。需从 SABS 获取受控版本正文。
- 南非政府公开法规资料列出 SANS 820 标题 *Mild steel nails*：[Government Gazette / Standards Act notice](https://www.gov.za/sites/default/files/gcis_document/201409/34185gon310.pdf)。这是范围线索，不能证明现行版本或条文细节。
- 屋面系统制造商的紧固件页面称其屋面紧固件应符合 SANS 1273：[Safintra Fixtite Fasteners](https://www.safintra.co.za/fixtite-fasteners/)。属于应用资料，不代替 SABS 标准正文。
- ASTM 官方目录说明 F1667 覆盖 nails、spikes、staples 等 driven fasteners：[ASTM F1667](https://store.astm.org/f1667-15.html)。
- ISO 官方目录说明 ISO 1461 的镀层范围及产品专用标准例外：[ISO 1461](https://committee.iso.org/standard/81435.html?browse=tc)。
- ISO 官方目录确认 ISO 1052:1982 已撤销，且其范围是一般工程用钢而非屋面钉标准：[ISO 1052:1982](https://www.iso.org/standard/5538.html)。
- EN 10230-1 范围线索来自公开标准预览：[EN 10230-1 preview](https://cdn.standards.iteh.ai/samples/20193/96884efd624148e38f212bc0fc8e65ee/SIST-EN-10230-1-2000.pdf)。核对正式现行版及条文仍需标准正文。

## 首页 ISO 1052 处置建议

`src/app/[locale]/page.tsx:274` 当前展示 `Standard: SABS 1195, ISO 1052`。ISO 官方目录将 ISO 1052:1982 标为 withdrawn，且范围为一般工程用钢（热轧板、扁钢、棒材等），不是屋面钉产品标准。建议经负责人批准后从首页该处移除 `ISO 1052`；不要未经批准就替换为单一候选。若首页意图表达屋面钉产品规范，先确认 SANS 1273 / SANS 820 的产品覆盖；若意图表达镀锌层，则单独核实镀层规范。首页其他 `SABS 1195` 文案也需在本次事实源决策后统一审查。

## 影响面盘点

按 2026-12-22 工作区全文字符串扫描（包含当前未提交文件）：

- `src/lib/products.ts`：6 个上述屋面钉条目；其中与 `1195` 匹配的标准字段为 6 项。
- `src/`：40 个源文件出现 `SABS 1195` / `SANS 1195` / `ISO 1052`；共 13 个 `src/lib/products.ts` 匹配出现（除 6 个目标条目外还含无关错配/历史文案，须逐条审查，不能批量替换）。
- `content/articles/*.json`：155 篇出现这些字串，共 597 处。文章级数为命中至少一处的 JSON 文件数；处数包含多语种字段和多次命中。需在标准事实源定稿后再按产品关联逐篇审查，不能全量替换。

## 负责人待决项

1. 提供/核验 SANS 820、SANS 1273、SANS 10237 的受控现行版、正式标题及条款范围。
2. 对六个 SKU 逐项确认钉型、材料、尺寸、镀层和垫圈是否纳入候选标准范围。
3. 决定 `products.ts` 使用“产品标准 + 镀层标准”双锚点，还是保留项目规格表达；确认首页移除 ISO 1052 后的最终文案。
4. 确认文章里 155 篇 / 597 处中的历史、引用和产品事实分别如何处理。

## Batch 8 appendix: SABS/SANS references awaiting controlled verification

Scope: article JSON strings only. Excludes identifiers 1195, 1052, 1215, 153 and 10160. Counts are distinct article files. These references are inventoried without removal, replacement or candidate additions.

| Standard identifier | Article count | Representative article | Observed context |
|---|---:|---|---|
| SABS 10400 | 1 | `anchor-bolts-selection-guide` | sections[5].faqItems[6].a.en: edium loads. For structural applications, follow local codes: South Africa uses SABS 10400; minimum typically 8 inches (200mm) for M16 and larger bolts. Insufficient embedment causes pull-out failure - always verify with |
| SABS 1195-Reihe | 1 | `zambia-fastener-supplier` | sections[3].faqItems[2].a.de: verschraubung nach ISO 898-1 und ISO 4014, Edelstahl nach ISO 3506-1, sowie die SABS-1195-Reihe dort, wo das Engineering im Copperbelt es verlangt; DIN-Entsprechungen werden geliefert, wenn die Zeichnungen des Käufers si |
| SABS 1195-Spezifikationen | 1 | `fastener-selection-guide-african-construction` | sections[1].body.de: t-primary-800 underline underline-offset-2">IBR-Nägel</a> und Dachschrauben die SABS 1195-Spezifikationen erfüllen. Diese Normen garantieren Mindestanforderungen an Auszugsfestigkeit, Kopfdurchmesser und Beschichtungsdic |
| SABS 1195/DIN | 7 | `zimbabwe-construction-fastener-market` | sections[7].faqItems[0].a.ru: SADC возможны преференциальные ставки. Продукция с подтверждённым соответствием SABS 1195/DIN/ISO встречает меньше барьеров на господрядах. Актуальные ставки уточняйте у таможенного брокера или в ZIMRA до назначения цены |
| SABS 135 | 2 | `south-africa-fastener-market-guide` | sections[6].faqItems[4].a.ar: تحكم هيئة SABS معايير المثبتات. والمعايير الرئيسية: SABS 135 للبراغي السداسية، وSABS 162 للصواميل، وSABS 2393 للغسالات. ويجب أن تتوافق المثبتات الإنشائية مع SANS 2001-C2 كمعيار تنفيذ. كما تُ |
| SABS 1350 | 1 | `zimbabwe-construction-megaprojects-fastener-demand` | sections[4].body.en: essential for correct procurement: TradeGo works with mills organized under the SABS 1350 production system; mill certificates and 3.1 EN 10204 batch traceability are supplied per order requirements for every batch ship |
| SABS 1350-Produktionssystem | 1 | `zimbabwe-construction-megaprojects-fastener-demand` | sections[4].body.de: ie korrekte Beschaffung unerlässlich: TradeGo arbeitet mit Werken, die nach dem SABS 1350-Produktionssystem organisiert sind; Werkszertifikate und die Rückverfolgbarkeit nach EN 10204 3.1 werden gemäß den Bestellanforder |
| SABS 136 | 2 | `fastener-selection-guide-african-construction` | sections[1].body.en: -600 hover:text-primary-800 underline underline-offset-2">roofing nails</a> and SABS 136 for general construction <a href="/en/products/" class="text-primary-600 hover:text-primary-800 underline underline-offset-2">fas |
| SABS 155 | 2 | `botswana-fastener-supplier` | sections[2].body.en: ojects in Gaborone and economic zones require: - Structural steel bolts meeting SABS 155 or equivalent standards - Hot-dip galvanized fasteners for outdoor and moisture-exposed applications - Coach screws and wood-to-w |
| SABS 1575 | 2 | `south-africa-fastener-market-guide` | sections[2].body.en: erline underline-offset-2">bolts</a></p> <p><strong>Local Standards</strong>: - SABS 1575: <a href="/en/products/" class="text-primary-600 hover:text-primary-800 underline underline-offset-2">Fasteners</a> for use in po |
| SABS 162 | 1 | `south-africa-fastener-market-guide` | sections[6].faqItems[4].a.ru: ABS (Южноафриканское бюро стандартов). Ключевые: SABS 135 (шестигранные болты), SABS 162 (гайки), SABS 2393 (шайбы). Структурный крепеж должен соответствовать SANS 2001-C2 (стандарт монтажа). Стандарты ASTM и ISO также |
| SABS 1709 | 1 | `south-africa-fastener-market-guide` | sections[2].body.en: 00 underline underline-offset-2">Fasteners</a> for use in power transmissions - SABS 1709: <a href="/en/products/" class="text-primary-600 hover:text-primary-800 underline underline-offset-2">Fasteners</a> for residenti |
| SABS 2024 | 1 | `south-africa-fastener-market-guide` | sections[5].body.es: Estadísticas Comerciales de SARS, Datos de Importación 2024<br>• Informe Anual SABS 2024<br>• Autoridad Nacional de Puertos de Transnet, Estadísticas Portuarias 2024. Para compradores B2B que operan en múltiples países |
| SABS 2026 | 1 | `south-africa-sabs-fastener-import-requirements` | imageAlt.es: ón y control de calidad para Importación de fijaciones en Sudáfrica: requisitos SABS 2026 |
| SABS 2393 | 1 | `south-africa-fastener-market-guide` | sections[6].faqItems[4].a.ru: ое бюро стандартов). Ключевые: SABS 135 (шестигранные болты), SABS 162 (гайки), SABS 2393 (шайбы). Структурный крепеж должен соответствовать SANS 2001-C2 (стандарт монтажа). Стандарты ASTM и ISO также принимаются для им |
| SANS 10162 | 1 | `fastener-selection-guide-african-construction` | sections[8].faqItems[6].a.en: South Africa references SANS 10162 for steel-structure bolt installation; Kenya applies KNBS public-infrastructure rules, and Nigeria issues NIS construction-materi |
| SANS 10162-1 | 1 | `fastener-selection-guide-african-construction` | sections[7].body.en: 461 Hot-Dip Galvanized Coating Standard<br>• South African Bureau of Standards, SANS 10162-1:2019<br>• World Corrosion Organization, Coastal Environment Guidelines 2024</p> |
| SANS 10164 | 1 | `south-africa-fastener-market-guide` | sections[1].body.en: rade stainless is mandatory in any application within 5 km of the coastline per SANS 10164 corrosion classification.</p> <p>Roofing and cladding applications use a different mix dominated by <strong>self-drilling screws |
| SANS 10400 | 1 | `anchor-bolts-foundation-guide` | faqItems[1].answer: 6, M20, and M24 call for progressively longer embedment. The South African code SANS 10400 sets a minimum of 12d, where d is the bolt diameter, and other regional codes may specify comparable minima. Final embedment shou |
| SANS 127 | 1 | `africa-fastener-market-opportunities-2026` | sections[3].body.en: ary-600 hover:text-primary-800 underline underline-offset-2">roofing nails</a>, SANS 127 for <a href="/en/products/#cat-bolts" class="text-primary-600 hover:text-primary-800 underline underline-offset-2">bolts</a>.</p> |
| SANS 1282 | 1 | `lobito-corridor-railway-fastener-procurement` | sections[1].body.en: ctural bolting assemblies for preloaded structural connections.</li><li><strong>SANS 1282:</strong> Relevant South African requirements for high-strength friction-grip bolting assemblies.</li><li><strong>SANS 1534:</str |
| SANS 1288 | 1 | `southern-africa-fastener-market-southafrica-botswana` | sections[5].body.en: y classes 8.8, 10.9, 12.9 - Hot-dip galvanized options for corrosion resistance SANS 1288 (Corrosion-Resistant Fasteners) - Stainless steel grades 304 (A2) and 316 (A4) - Required for coastal and chemical environments B |
| SANS 135 | 3 | `southern-africa-fastener-market-southafrica-botswana` | sections[0].body.en: ban and Cape Town.</p> <p>Key market characteristics: SABS standards dominate — SANS 135 (<a href="/en/products/#cat-bolts" class="text-primary-600 hover:text-primary-800 underline underline-offset-2">hex bolts</a>), S |
| SANS 1365 | 1 | `south-africa-sabs-stainless-steel-fastener-audit` | sections[0].body.en: frican National Standards) specifications for stainless steel fasteners include SANS 1365, which governs dimensional requirements for bolts and screws, and SANS 1703, addressing nuts and <a href="/en/products/washers/"> |
| SANS 13918 | 1 | `southern-africa-fastener-market-southafrica-botswana` | sections[3].body.en: 0 hover:text-primary-800 underline underline-offset-2">washers</a>, and screws; SANS 13918 — welding and inspection of structural steel; SABS certification (the Standards Mark) provides third-party quality assurance; pro |
| SANS 1395 | 1 | `southern-africa-fastener-market-southafrica-botswana` | sections[5].body.en: NS 1700-2: Threads and thread forms - SANS 1700-3: Mechanical properties</p> <p>SANS 1395 (High-Strength Bolts) - Used in structural steel connections - Property classes 8.8, 10.9, 12.9 - Hot-dip galvanized options for |
| SANS 1431 | 3 | `structural-steel-connection-fasteners` | sections[4].body.en: pply: South African projects — SANS 2001-C2 (structural steelwork erection) and SANS 1431 (high-strength structural <a href="/en/products/#cat-bolts" class="text-primary-600 hover:text-primary-800 underline underline-of |
| SANS 1534 | 1 | `lobito-corridor-railway-fastener-procurement` | sections[1].body.en: equirements for high-strength friction-grip bolting assemblies.</li><li><strong>SANS 1534:</strong> A reference to examine for underground rock-support applications.</li></ul><p>These standards should not be treated as |
| SANS 1700 | 3 | `south-africa-fastener-market-guide` | sections[1].body.en: s</strong> in grades 8.8 and 10.9 because they are the default specification in SANS 1700 and the Mining Regulation's bolting standard. A typical 50,000-ton annual project in the platinum belt, for example, draws about |
| SANS 1700-1 | 1 | `southern-africa-fastener-market-southafrica-botswana` | sections[5].body.en: - Large construction (commercial, industrial) SANS 1700 (Fasteners - General) - SANS 1700-1: Bolts, screws, studs, nuts (general) - SANS 1700-2: Threads and thread forms - SANS 1700-3: Mechanical properties</p> <p>SANS 1 |
| SANS 1700-2 | 1 | `southern-africa-fastener-market-southafrica-botswana` | sections[5].body.en: 700 (Fasteners - General) - SANS 1700-1: Bolts, screws, studs, nuts (general) - SANS 1700-2: Threads and thread forms - SANS 1700-3: Mechanical properties</p> <p>SANS 1395 (High-Strength Bolts) - Used in structural steel |
| SANS 1700-3 | 1 | `southern-africa-fastener-market-southafrica-botswana` | sections[5].body.en: Bolts, screws, studs, nuts (general) - SANS 1700-2: Threads and thread forms - SANS 1700-3: Mechanical properties</p> <p>SANS 1395 (High-Strength Bolts) - Used in structural steel connections - Property classes 8.8, 10.9 |
| SANS 1703 | 1 | `south-africa-sabs-stainless-steel-fastener-audit` | sections[0].body.en: ude SANS 1365, which governs dimensional requirements for bolts and screws, and SANS 1703, addressing nuts and <a href="/en/products/washers/">washers</a> used in corrosive environments [2]. Entry requirements are summa |
| SANS 1709 | 1 | `namibia-uranium-mining-fastener-corrosion` | sections[4].body.en: ng uranium operations [2]. SANS 135 (fasteners for structural applications) and SANS 1709 (fasteners for high-temperature applications) establish minimum mechanical property requirements for mining hardware in Southern |
| SANS 2001-C2 | 3 | `south-africa-fastener-market-case-study` | faqItems[1].answer: list in detailed line items; SABS standards compliance was mandatory under the SANS 2001-C2 execution code; third-party testing was required for each batch; the corrosion specification called for hot-dip galvanizing of m |
| SANS 25347 | 1 | `southern-africa-fastener-market-southafrica-botswana` | sections[6].faqItems[5].a.en: 4014 for bolts and SANS 924 aligned to ISO 4032 for nuts; mining may reference SANS 25347 aligned to ISO 2380. Botswana follows SABS-based standards through the customs union, and ASTM references are accepted for Americ |
| SANS 924 | 1 | `southern-africa-fastener-market-southafrica-botswana` | sections[6].faqItems[5].a.en: t construction fasteners comply with SANS 935 aligned to ISO 4014 for bolts and SANS 924 aligned to ISO 4032 for nuts; mining may reference SANS 25347 aligned to ISO 2380. Botswana follows SABS-based standards through |
| SANS 935 | 1 | `southern-africa-fastener-market-southafrica-botswana` | sections[6].faqItems[5].a.en: uth Africa uses SABS and ISO standards. Most construction fasteners comply with SANS 935 aligned to ISO 4014 for bolts and SANS 924 aligned to ISO 4032 for nuts; mining may reference SANS 25347 aligned to ISO 2380. Bot |

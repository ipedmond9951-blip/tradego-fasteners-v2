#!/usr/bin/env python3
"""博查 2026-12-21 选题 → TradeGo 文章 JSON（第一批：选题 1–3）。

来源事实全部取自 server/data/intel/raw-2026-12-21.json，数字与日期逐条带 URL。
EN 与 ZH 为完整正文；其余 8 语种由 scripts/body_i18n.py 后续补齐（合并前页面回落到 EN）。
"""

ART1 = {
    "slug": "steel-trade-barriers-2026-fastener-sourcing",
    "category": "Market Analysis",
    "region": "global",
    "readTime": 7,
    "keywords": "steel anti-dumping duty 2026, US tinplate 136.52%, Korea alloy wire rod duty, UK coated steel investigation, fastener raw material, wire rod price, fastener sourcing China",
    "title": {
        "en": "Steel Duty Wave in December 2026: What 136.52%, 25% and a UK Probe Mean for Fastener Buyers",
        "zh": "2026 年 12 月钢材关税三连击：136.52%、25% 与英国调查，对紧固件采购意味着什么",
    },
    "description": {
        "en": "In one week the US set a 136.52% final duty on Chinese tinplate, Korea imposed 25.08–27.96% on alloy wire rod, and the UK opened a coated steel probe. None is a bolt — all of them sit upstream of one.",
        "zh": "一周之内，美国对中国马口铁定出 136.52% 的终裁税率，韩国对中国合金钢盘条征 25.08–27.96% 临时税，英国对涂层钢启动调查。三样都不是螺栓，但全在螺栓的上游。",
    },
    "sections": [
        {
            "id": "section-1",
            "heading": {
                "en": "Three duty decisions landed in one week",
                "zh": "一周之内落地的三个关税决定",
            },
            "body": {
                "en": "<p>In the first week of December 2026 three separate trade actions against Chinese steel products were confirmed or opened in the same reporting window.</p><p>The United States set a final combined anti-dumping and countervailing duty of <strong>136.52%</strong> on Chinese tinplate. Korea imposed a <strong>provisional anti-dumping duty of 25.08% to 27.96%</strong> on Chinese alloy steel wire rod. The UK opened an anti-dumping investigation into coated steel.</p><p>Source: Mysteel weekly steel trade briefing, published 2026-12-09 — <a href=\"https://export.mysteel.com/a/26120911/124A92AE2E8039B8.html\" rel=\"nofollow noopener\" target=\"_blank\">export.mysteel.com</a></p>",
                "zh": "<p>2026 年 12 月第一周，三条针对中国钢材的贸易措施在同一个报告窗口内被确认或启动。</p><p>美国对中国马口铁定出双反合并终裁税率 <strong>136.52%</strong>；韩国对中国合金钢盘条征收 <strong>25.08%–27.96%</strong> 的临时反倾销税；英国对涂层钢启动反倾销调查。</p><p>来源：Mysteel 国际钢市周报，2026-12-09 发布 —— <a href=\"https://export.mysteel.com/a/26120911/124A92AE2E8039B8.html\" rel=\"nofollow noopener\" target=\"_blank\">export.mysteel.com</a></p>",
            },
        },
        {
            "id": "section-2",
            "heading": {
                "en": "Why a wire rod duty reaches a bolt buyer",
                "zh": "盘条的税，为什么会落到螺栓买家头上",
            },
            "body": {
                "en": "<p>Alloy steel wire rod is the input that gets drawn into wire, cut to length, cold headed and threaded to become the bolts, screws and studs on your purchase order. A 25% provisional duty on the rod itself does not change the price of a container that already shipped, but it changes three things that show up later.</p><p><strong>First, the mill conversation.</strong> Rod buyers in the duty market start asking for non-Chinese origin, and the mills that can switch do. <strong>Second, the substitution risk.</strong> When a supplier is squeezed on material, the cheapest way out is usually not a price increase — it is a quiet change of grade or heat. <strong>Third, the paperwork.</strong> Origin declarations and mill certificates get audited more closely once a duty is in force.</p><p>Tinplate and coated steel sit further up the same chain, and duties in steel tend to arrive as a sequence: one product gets a headline number, then the neighbouring product in the same customs chapter gets its own review.</p>",
                "zh": "<p>合金钢盘条是拉丝、定尺、冷镦、搓丝做成螺栓螺母牙条的原料。盘条本身被加征 25% 临时税，不会改变已经发运的这条柜的价格，但会改变三件稍后才出现的事。</p><p><strong>一是钢厂的对话口径。</strong>被征税市场的盘条买家开始要非中国产地，能换的钢厂就换。<strong>二是替代风险。</strong>供应商在材料端被挤压时，最省事的出路通常不是涨价，而是悄悄换牌号或换炉号。<strong>三是单据。</strong>关税一旦生效，原产地声明和材质书会被查得更细。</p><p>马口铁和涂层钢在同一条链的更上游。钢材类的关税往往成串出现：一个品类先出头条数字，同一个海关章节里的邻近品类随后进入自己的复审。</p>",
            },
        },
        {
            "id": "section-3",
            "heading": {
                "en": "What to change: the specification, not the price",
                "zh": "该改的是规格，不是价格",
            },
            "body": {
                "en": "<p>\"Grade 8.8 hex bolt\" is a category, not a specification. Grade plus standard plus coating plus test requirement is a specification. If your drawing leaves a gap, a supplier under material pressure will fill that gap in the cheapest available way, and the joint will still look correct on arrival.</p><p>Three practical moves for buyers re-specifying in this window:</p><ul><li><strong>Name the standard, not the nickname.</strong> ISO 4014, DIN 931, IS 1367 and ASTM A325 are different documents with different tolerances.</li><li><strong>Check the HS line before the Incoterm.</strong> Duty exposure follows the customs subheading, and two visually identical bolts can sit in different ones.</li><li><strong>Keep a second qualified source alive.</strong> A supplier who has never shipped you 200 kg is not a backup — it is a first order with a deadline attached.</li></ul>",
                "zh": "<p>“8.8 级六角螺栓”是品类，不是规格。牌号 + 标准 + 镀层 + 检验要求才是规格。图纸上留了空白，处在材料压力下的供应商就会用最便宜的方式把空白填上，而货到现场看起来一切正常。</p><p>这个窗口期要重新定规格的买家，三个动作：</p><ul><li><strong>写标准号，不写俗称。</strong>ISO 4014、DIN 931、IS 1367、ASTM A325 是四份不同文件，公差也不同。</li><li><strong>先看 HS 编码，再谈贸易术语。</strong>税负跟着海关子目走，两颗外观相同的螺栓可能落在不同子目。</li><li><strong>养一个真正合格的备用源。</strong>从没给你发过 200 公斤的供应商不叫备用，那叫带着交期的首单。</li></ul>",
            },
        },
        {
            "id": "section-4",
            "heading": {
                "en": "What a Shandong factory can hold, and what it cannot",
                "zh": "山东工厂能守住什么，守不住什么",
            },
            "body": {
                "en": "<p>We make bolts, nuts, threaded rods, anchors and structural fasteners in Shandong and ship to buyers in Africa, the Middle East, Latin America and Southeast Asia — markets where a duty change is a routine quarterly event rather than a crisis.</p><p>What we can hold: grade, coating class, thread tolerance and lot-level documents, in writing, before you commit a container. What we cannot hold: a price against a raw-material index we do not control, and a delivery date that assumes a customs review will not happen.</p><p>If a duty move has pushed you into re-specifying a line, send the drawing and the standard you currently buy to. The useful conversation starts there, not with a price.</p>",
                "zh": "<p>我们在山东做螺栓、螺母、牙条、锚栓和结构紧固件，发往非洲、中东、拉美和东南亚——在这些市场，关税变动是每季度都会遇到的事，不是危机。</p><p>能守住的：牌号、镀层等级、螺纹公差、按批次的单据，在你下定一条柜之前写清楚。守不住的：对着我们并不掌控的原料指数报一个固定价，以及假设海关复审不会发生的交期。</p><p>如果某道关税已经逼你重定某条产品线的规格，把图纸和你现在执行的标准发过来。有用的对话从这里开始，而不是从价格开始。</p>",
            },
        },
    ],
    "faq": [
        {
            "q": "Do these duties apply to fasteners directly?",
            "a": "Not to fasteners themselves in this round. The December 2026 actions covered US tinplate, Korean duties on Chinese alloy steel wire rod, and a UK coated steel investigation. They matter to fastener buyers because wire rod is the raw material for bolts and screws.",
        },
        {
            "q": "Will bolt prices rise immediately?",
            "a": "Not on stock already shipped. The effect shows up in the next rod procurement cycle and in how strictly origin and mill certificates are checked.",
        },
        {
            "q": "How do I reduce substitution risk?",
            "a": "Specify grade, standard, coating class and test requirement on the drawing, and ask for lot-level mill certificates with each shipment. A specification that leaves room will be filled by the cheapest option available.",
        },
        {
            "q": "Where can I check the original figures?",
            "a": "The Mysteel weekly steel trade briefing of 2026-12-09 lists the US tinplate final rate, the Korean provisional duty range and the UK investigation: https://export.mysteel.com/a/26120911/124A92AE2E8039B8.html",
        },
    ],
    "cta_text": {
        "en": "Re-specifying a line because a duty moved? Send the drawing and the standard you buy to — we will tell you what we can hold before you commit a container.",
        "zh": "因为关税变动在重定产品线？把图纸和你执行的标准发过来——下定一条柜之前，我们先告诉你我们守得住什么。",
    },
    "dataSource": [
        {"name": "Mysteel 国际钢市洞察周报 2026-12-09", "url": "https://export.mysteel.com/a/26120911/124A92AE2E8039B8.html"}
    ],
    "relatedProducts": ["din933-hex-bolt-grade-8-8-hdg", "threaded-rod-grade-8-8-hdg", "astm-a325-structural-bolt-set"],
    "relatedArticles": ["din-iso-fastener-standards-guide", "bolt-types-applications-guide"],
}

ART2 = {
    "slug": "asean-3-steel-tube-exports-fastener-buyers",
    "category": "Market Analysis",
    "region": "asia",
    "readTime": 7,
    "keywords": "ASEAN 3.0 rules of origin, China steel tube exports 2026, welded tube 5.11 million tonnes, carbon footprint traceability, fastener buyer Southeast Asia, seamless pipe anti-dumping Korea",
    "title": {
        "en": "ASEAN 3.0 Squeezes Steel Tube: 5.11 Million Tonnes, Flat Prices, and What Fastener Buyers Should Expect",
        "zh": "东盟 3.0 挤压管材：511 万吨、价格趴平，紧固件买家该预备什么",
    },
    "description": {
        "en": "China exported 5.11 million tonnes of welded tube in January–October 2026 with prices still weak. The ASEAN 3.0 protocol adds origin accumulation and carbon traceability — and fasteners ride on the same purchase order.",
        "zh": "2026 年 1—10 月中国焊管出口 511.04 万吨，价格仍在低位。东盟 3.0 带来原产地累积与碳足迹追溯；紧固件往往与管材在同一张订单上。",
    },
    "sections": [
        {
            "id": "section-1",
            "heading": {"en": "Five million tonnes and a price that would not move", "zh": "五百万吨的量，抬不起的价格"},
            "body": {
                "en": "<p>China's welded steel tube exports reached <strong>511.04 万吨 (5.11 million tonnes)</strong> in January–October 2026, turning year-on-year volume back to positive, while the average export price stayed low. The industry shorthand for this is \"steady quantity, weak price\".</p><p>Source: Mysteel, 2026-12-04 — <a href=\"https://news.mysteel.com/a/26120409/EBC81A62ABB522A4.html\" rel=\"nofollow noopener\" target=\"_blank\">news.mysteel.com</a></p>",
                "zh": "<p>2026 年 1—10 月，中国焊管出口 <strong>511.04 万吨</strong>，同比量转正，但出口均价仍在低位。业内把这种局面叫作“量稳价弱”。</p><p>来源：Mysteel，2026-12-04 —— <a href=\"https://news.mysteel.com/a/26120409/EBC81A62ABB522A4.html\" rel=\"nofollow noopener\" target=\"_blank\">news.mysteel.com</a></p>",
            },
        },
        {
            "id": "section-2",
            "heading": {"en": "Three pressures arriving through one protocol", "zh": "一份议定书带来的三重挤压"},
            "body": {
                "en": "<p>The same briefing names three simultaneous pressures on Chinese tube exports. The <strong>China–ASEAN Free Trade Area 3.0 upgrade protocol</strong> took effect, adding cumulative rules of origin and carbon-footprint traceability. ASEAN's own steel capacity is coming online. And trade measures are moving further into the tube segment — Korea has already opened an anti-dumping investigation into Chinese seamless pipe.</p><p>Read together, these are not three separate headaches. Cumulative origin rules reward regional content; carbon traceability adds a data burden to every shipment; local capacity removes the price argument. A producer that cannot answer an origin or carbon question loses the order before the price is discussed.</p>",
                "zh": "<p>同一份报告点了三重压力：<strong>中国—东盟自贸区 3.0 版升级议定书</strong>生效，带来原产地累积规则与碳足迹追溯；东盟自身钢铁产能陆续投产；贸易措施继续向管材端穿透——韩国已对中国无缝钢管启动反倾销调查。</p><p>三件事合起来看不是三个麻烦，而是一个：原产地累积奖励区域内的成分，碳追溯给每票货加了一层数据负担，本地产能又抽掉了价格这个理由。答不上原产地和碳问题的生产商，在谈到价格之前就已经输了。</p>",
            },
        },
        {
            "id": "section-3",
            "heading": {"en": "What happens to the fastener line when tube margins compress", "zh": "管材利润一薄，紧固件那条线会怎样"},
            "body": {
                "en": "<p>Tube and fasteners are usually bought by the same customer on the same order: a structural fabricator buys tube, plate, bolts and anchors together. When tube margins compress, two behaviours appear.</p><p>Buyers start <strong>bundling</strong> — one supplier for tube and fixings, because splitting across three factories no longer saves enough to justify the coordination. And suppliers start <strong>trimming the low-value line</strong>: when the money is in the tonnage, the box of bolts becomes an afterthought, with thinner coating, mixed heats and no mill certificates.</p><p>That second behaviour is why we would rather sell fasteners and lose the tube than the other way round. A bolt is a small share of a project's spend and a large share of its liability.</p>",
                "zh": "<p>管材和紧固件通常由同一个客户下在同一张订单上：结构件厂一次买管、板、螺栓、锚栓。管材利润一压缩，会出现两种行为。</p><p>买家开始<strong>打包</strong>——管材加紧固件找一家，因为拆成三家省下的钱已经不够付协调成本。供应商开始<strong>削低值那条线</strong>：钱在吨位里，那箱螺栓就成了顺带的事，镀层薄一点、炉号混一点、材质书干脆没有。</p><p>所以我们宁可只做紧固件、丢掉管材，也不反过来。螺栓在项目支出里占比小，在责任里占比大。</p>",
            },
        },
        {
            "id": "section-4",
            "heading": {"en": "Three things to lock before the next container", "zh": "下一条柜之前要锁的三件事"},
            "body": {
                "en": "<p><strong>Ask for the heat number, not the photo.</strong> Coating thickness and heat traceability are the first two things to disappear when a supplier is chasing volume.</p><p><strong>Fix the standard in the purchase order.</strong> If your line is DIN 931/933 or IS 1363/1367, write it. \"As per sample\" is how mixed lots get in.</p><p><strong>Plan for slower consolidation cycles.</strong> With carbon-footprint traceability now part of the origin conversation, paperwork takes longer. Build two weeks into the schedule, not two days.</p>",
                "zh": "<p><strong>要炉号，不要照片。</strong>供应商冲量时，最先消失的两样就是镀层厚度和炉号可追溯性。</p><p><strong>把标准写进订单。</strong>执行 DIN 931/933 还是 IS 1363/1367，写清楚。“按样品”就是混批进来的通道。</p><p><strong>给单据留时间。</strong>碳足迹追溯进入原产地对话后，单证周期会变长。排产表上多留两周，不是两天。</p>",
            },
        },
    ],
    "faq": [
        {
            "q": "Does ASEAN 3.0 change fastener tariffs directly?",
            "a": "The protocol changes rules of origin and adds carbon-footprint traceability. The direct tariff effect on fasteners depends on the HS line and the regional content of each shipment, and should be checked per product rather than assumed.",
        },
        {
            "q": "Why is welded tube a leading indicator for fasteners?",
            "a": "Tube and fasteners are sold to the same fabricators and contractors and often ship on the same order. When tube margin compresses, bundling and corner-cutting on the low-value line both increase.",
        },
        {
            "q": "What is the risk of a cheap bolt line in a bundled order?",
            "a": "Thinner coating, mixed heats and missing mill certificates. The order still looks complete on arrival; the problem surfaces at installation or at the first inspection.",
        },
        {
            "q": "Where do the 2026 figures come from?",
            "a": "Mysteel briefing of 2026-12-04, which also reports the ASEAN 3.0 protocol and the Korean seamless pipe investigation: https://news.mysteel.com/a/26120409/EBC81A62ABB522A4.html",
        },
    ],
    "cta_text": {
        "en": "Buying fasteners inside a bundled steel order? Send the standard you buy to and we will confirm what we can hold, lot by lot.",
        "zh": "在钢材打包单里买紧固件？把你执行的标准发过来，我们按批次确认能守住什么。",
    },
    "dataSource": [{"name": "Mysteel 东盟 3.0 与焊管出口, 2026-12-04", "url": "https://news.mysteel.com/a/26120409/EBC81A62ABB522A4.html"}],
    "relatedProducts": ["threaded-rod-din975-grade-4-8", "u-bolts", "bolts-nuts"],
    "relatedArticles": ["bolt-types-applications-guide", "din-iso-fastener-standards-guide"],
}

ART3 = {
    "slug": "wuhan-fastener-expo-2027-smart-fastening",
    "category": "Industry Guide",
    "region": "asia",
    "readTime": 6,
    "keywords": "Wuhan fastener expo 2027, tightening technology exhibition, high reliability fasteners, clamp load inspection, fastener trade show China 2027",
    "title": {
        "en": "Wuhan Fastener Expo 2027: 8–11 September, and Why the Theme Moved from Standard Parts",
        "zh": "2027 武汉紧固件展：9 月 8—11 日，主题为什么从“标准件”挪走了",
    },
    "description": {
        "en": "The 2027 Wuhan fastener and tightening technology exhibition runs 8–11 September 2027 at the Wuhan International Expo Center. The pitch has shifted from standard parts to high-reliability connection systems.",
        "zh": "2027 武汉国际紧固件及拧紧技术展览会定于 2027 年 9 月 8—11 日在武汉国际博览中心举办，叙事从“标准件”转向高可靠性连接系统。",
    },
    "sections": [
        {
            "id": "section-1",
            "heading": {"en": "Dates and place", "zh": "时间与地点"},
            "body": {
                "en": "<p>The 2027 Wuhan International Fastener and Tightening Technology Exhibition is scheduled for <strong>8–11 September 2027</strong> at the Wuhan International Expo Center.</p><p>Sources: exhibition listing — <a href=\"http://www.jdzj.com/zh/view-388051.html\" rel=\"nofollow noopener\" target=\"_blank\">jdzj.com</a>; industry-transition article dated 2026-12-15 — <a href=\"http://www.jdzj.com/jiage/5_38580326.html\" rel=\"nofollow noopener\" target=\"_blank\">jdzj.com</a></p>",
                "zh": "<p>2027 武汉国际紧固件及拧紧技术展览会，定于 <strong>2027 年 9 月 8—11 日</strong>，武汉国际博览中心。</p><p>来源：展会信息 <a href=\"http://www.jdzj.com/zh/view-388051.html\" rel=\"nofollow noopener\" target=\"_blank\">jdzj.com</a>；产业转型稿（2026-12-15）<a href=\"http://www.jdzj.com/jiage/5_38580326.html\" rel=\"nofollow noopener\" target=\"_blank\">jdzj.com</a></p>",
            },
        },
        {
            "id": "section-2",
            "heading": {"en": "The pitch changed, and that is the signal", "zh": "口径变了，这才是信号"},
            "body": {
                "en": "<p>Exhibition copy is usually noise. This one is worth reading because the framing moved: from standard parts to \"connection as an intelligent node\", with stated focus on high-reliability fasteners, system-level connection solutions, and precision tightening and inspection equipment.</p><p>Translated out of trade-show language: the value is moving from the piece to the joint — and to the proof that the joint holds. A grade 8.8 bolt is a commodity priced per tonne. A torque specification, a verified clamp load and a documented inspection record are a service priced per joint, and that is where margin survives.</p>",
                "zh": "<p>展会文案通常是噪音。这一次值得读，因为框架挪了：从“标准件”到“连接智能节点”，明确写高可靠性紧固件、系统化连接方案、精密拧紧与检测设备。</p><p>翻成生意话：价值正在从“那一颗”移到“那个接头”，再移到“证明这个接头扛得住”的那份记录。8.8 级螺栓是按吨计价的大宗品；扭矩规格、验证过的夹紧力、留档的检验记录，是按接头计价的服务——毛利活在后者。</p>",
            },
        },
        {
            "id": "section-3",
            "heading": {"en": "Three things worth doing at the show", "zh": "在展会上值得做的三件事"},
            "body": {
                "en": "<p><strong>Walk the inspection side as a buyer, for one day.</strong> Tightening and testing equipment is where your customers will be shopping in two years.</p><p><strong>Read the booth list as a buyer list.</strong> Torque tools and test benches sell to the same importers and distributors who buy fasteners.</p><p><strong>Bring one field failure.</strong> If a lot has ever been rejected for coating or clamp load, the answer is usually in a booth, not in another email thread.</p>",
                "zh": "<p><strong>拿一天时间，以买家身份走检测那一侧。</strong>拧紧与检测设备，就是你客户两年后要采购的东西。</p><p><strong>把展位表当客户名单读。</strong>扭矩工具和试验台卖给的是同一批进口商和分销商。</p><p><strong>带一个现场失效案例去。</strong>如果有一批货因镀层或夹紧力被退过，答案通常在某个展位上，而不在又一轮邮件里。</p>",
            },
        },
        {
            "id": "section-4",
            "heading": {"en": "What a maker takes away", "zh": "制造商能带走什么"},
            "body": {
                "en": "<p>We are a fastener manufacturer in Shandong, not an equipment builder, so our takeaway is narrow: keep the bolt honest. Correct grade, correct coating, correct thread tolerance, documented per lot.</p><p>If the market is moving toward joints that can be proven, the supplier who cannot produce a clean lot record is the first to drop out — not because the price was wrong, but because the paperwork was.</p>",
                "zh": "<p>我们是山东的紧固件制造商，不是设备厂，所以结论很窄：把螺栓本身做实在。牌号对、镀层对、螺纹公差对，按批次留档。</p><p>如果市场正在走向“可被证明的接头”，那么先出局的不是报价错的那家，而是拿不出干净批次记录的那家。</p>",
            },
        },
    ],
    "faq": [
        {
            "q": "When and where is the 2027 Wuhan fastener exhibition?",
            "a": "8–11 September 2027, Wuhan International Expo Center, per the published exhibition listing.",
        },
        {
            "q": "What does \"smart fastening\" mean in practice?",
            "a": "Specified torque, verified clamp load and documented inspection — the joint becomes a deliverable with a record, rather than a box of parts.",
        },
        {
            "q": "Is the show useful for a buyer rather than a seller?",
            "a": "Yes. The tightening and inspection side of the hall effectively previews what your own customers will be asked to prove in two years.",
        },
        {
            "q": "Where is the original listing?",
            "a": "http://www.jdzj.com/zh/view-388051.html (dates and venue) and http://www.jdzj.com/jiage/5_38580326.html (theme shift).",
        },
    ],
    "cta_text": {
        "en": "Need a supplier who will not substitute on grade or coating? Send the drawing and the standard you buy to.",
        "zh": "需要一家不在牌号和镀层上做替代的供应商？把图纸和你执行的标准发过来。",
    },
    "dataSource": [
        {"name": "2027 武汉紧固件及拧紧技术设备展览会 展会信息", "url": "http://www.jdzj.com/zh/view-388051.html"},
        {"name": "产业跃迁：从标准件到智能节点（2026-12-15）", "url": "http://www.jdzj.com/jiage/5_38580326.html"},
    ],
    "relatedProducts": ["hex-bolt-grade-10-9-hdg", "astm-a325-structural-bolt-set", "heavy-hex-nut-astm-a563-2h"],
    "relatedArticles": ["din-iso-fastener-standards-guide", "bolt-types-applications-guide"],
}

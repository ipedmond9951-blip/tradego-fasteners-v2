#!/usr/bin/env python3
"""把 2026-12-07 三篇新文章的顶层 faq 转成渲染层真正认的 sections[].faqItems。

背景：src/app/[locale]/industry/[slug]/page.tsx 的 FAQPage schema 与 FAQ 折叠块
只读 sections[].faqItems（q/a 为语种字典），顶层 article.faq 不参与渲染。
本次三篇误把问答写在顶层 faq，线上页面 200 但 FAQPage=0、FAQ 区不显示。

只补 en/zh（正文与 heading 目前也只有这两语种），其余语种走"无原生问答即整节隐藏"
的既有策略，记入 docs/FAQ-LOCALIZATION-BACKLOG.md 作为欠账。
"""
import json, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ART = os.path.join(ROOT, "content", "articles")

HEADING = {"en": "Frequently Asked Questions", "zh": "常见问题"}

ZH = {
    "china-fastener-exports-2026-q3-data-buyer-guide": [
        ("7.72% 的增长是价格因素还是数量因素？",
         "主要是价格与结构。数量增长 3.82%，平均单价上涨 3.76%，所以金额增长大约一半来自多出货，一半来自每吨卖得更贵。"),
        ("发票上应该写哪个 HS 子目？",
         "写 7318 下与实际产品一致的子目：自攻与自钻螺钉用 7318.14，其他螺钉与螺栓用 7318.15，螺母 7318.16，垫圈 7318.22。加上性能等级与表面处理，可以消掉大部分归类争议。"),
        ("2027 年一笔常规紧固件订单要多久？",
         "按图纸确认后 25–35 天生产，加上海运到非洲与中东主要港口 20–35 天来排。任何三周以内的交期，要么是现货，要么是过于乐观的承诺。"),
    ],
    "south-africa-fastener-anti-dumping-2027-reroute": [
        ("109.59% 的关税已经生效，还是仍处提案阶段？",
         "已作为临时措施生效，自 2026 年 11 月 5 日起征收，执行到 2027 年 4 月 29 日。终裁尚未公布，税率可能被确认、下调或撤销。"),
        ("该关税在博茨瓦纳、纳米比亚、莱索托和斯威士兰也适用吗？",
         "适用。措施覆盖整个 SACU 关税同盟，在另一成员国清关并不能规避关税，只是改变了运输与清关路径。"),
        ("供应商能不能把集装箱改从第三国转运？",
         "不能。转运不改变原产地，SACU 海关会测试实质性改变。虚假原产地申报的风险落在进口记录人身上，是罚款与扣货，不是出口商。"),
    ],
    "saudi-arabia-2027-budget-fastener-demand": [
        ("2027 年预算是否意味着 2027 年当年就有更多紧固件需求？",
         "只是一部分。预算支出在 2027 年列支，但紧固件订单跟随钢构与施工进度，通常滞后 3–12 个月，结构螺栓最早、装修螺钉最晚。"),
        ("紧固件进入沙特需要 SASO 认证吗？",
         "受监管的紧固件类别需要通过 SABER 申报 SASO 符合性，需要产品符合性证书，以及每批货的装运证书。产品证书依据认可实验室报告签发，出货后补不出来。"),
        ("沙特项目采购方应该预留多长交期？",
         "预留图纸确认后 25–35 天生产、22–32 天海运，加上单据齐全时 3–7 个工作日清关，再留 10–14 天缓冲到工地用料。"),
    ],
}


def build_section(items, zh_items):
    faq_items = []
    for (q, a), (zq, za) in zip(items, zh_items):
        faq_items.append({"q": {"en": q, "zh": zq}, "a": {"en": a, "zh": za}})
    return {"id": "faq", "heading": dict(HEADING), "faqItems": faq_items}


def main():
    for slug, zh_items in ZH.items():
        path = os.path.join(ART, f"{slug}.json")
        d = json.load(open(path, encoding="utf-8"))
        if any(s.get("id") == "faq" for s in d["sections"]):
            print(f"skip {slug}: 已有 faq 小节")
            continue
        items = [(f["q"], f["a"]) for f in d.get("faq") or []]
        if len(items) != len(zh_items):
            raise SystemExit(f"{slug}: faq 条数 {len(items)} 与译文 {len(zh_items)} 不一致")
        sec = build_section(items, zh_items)
        idx = max(i for i, s in enumerate(d["sections"]) if s["id"] == "related-reading")
        d["sections"].insert(idx, sec)
        d.pop("faq", None)
        json.dump(d, open(path, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
        open(path, "a").write("\n")
        print(f"ok {slug}: faq 小节已插入（{len(sec['faqItems'])} 条，en/zh）")


if __name__ == "__main__":
    main()

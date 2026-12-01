# 企业实名信息（平台注册用，内部参考）

> ⚠️ 本文件不含证件号、不存证件图。完整统一社会信用代码与营业执照原件：
> `~/Secure/credentials-archive/weifang-aiming-license-2022.jpg`（chmod 600，勿入仓库、勿上公开页面）。
> 本仓库是 public，任何证件号一律不得写进提交内容。

## 一、执照核对结论（2026-12-01）

| 字段 | 执照原文 | 平台注册时怎么填 |
|---|---|---|
| 名称 | 潍坊爱明进出口有限公司（Weifang Aiming Import & Export Co., Ltd.） | 英文名统一用这个；TradeGo Fasteners 作为品牌名填在 Brand / Trading Name |
| 类型 | 有限责任公司（自然人独资） | Company type: Private Limited / 自然人独资 |
| 法定代表人 | 张明 | Legal Representative: ZHANG Ming |
| 注册资本 | 20 万元人民币 | Registered capital: RMB 200,000 |
| 成立日期 | 2022-03-24 | **Year established 填 2022**（与执照一致） |
| 住所 | 山东省潍坊市寿光市台头镇北洋头村村西 | 注册地址按此行；办公/工厂地址可另填台头镇工业区 |
| 经营范围 | 五金产品零售、建筑材料销售、货物进出口、技术进出口等（**无“制造”“紧固件生产”**） | Business type 选 **Trading Company / Exporter**，不选 Manufacturer |
| 登记机关 | 寿光市市场监督管理局 | Issuing authority |
| 证件形态 | 电子营业执照导出图，带 SCJDGL 水印与数字签名，2025-02-10 打印 | 多数平台接受；若要求盖章件再补 |

## 二、必须遵守的口径约束

1. **企业类型**：所有实名平台选“贸易公司/进出口商”。选“制造商”会触发生产许可、工厂审核，反而通不过。
2. **成立年份**：平台表单一律填 2022（执照可核）。站内现有 “founded 2004” 表述与执照不一致，属待统一项，见第三节。
3. **规模/产能**：可用“101-200 人、年产若干”这类自有数据，但不得写“大型工厂、千人规模、自有冶炼”等与 20 万注册资本 + 贸易主体明显冲突的说法。
4. **认证/资质**：执照与 ISO 等认证要分开说；没有的认证一个字都不写。

## 三、待统一项：站内 “founded 2004”

- 现状：`src/app/[locale]/llms.txt/route.ts`（8 语种）、`src/app/[locale]/faq/page.tsx`、`src/components/OrganizationSchema.tsx`、`AboutPageSchema.tsx`、`TeamCard.tsx`、`src/lib/statisticsI18n.ts`、`src/i18n/*.json` 共 40+ 处写 2004 / 成立于 2004。
- 冲突点：执照成立日期 2022-03-24，平台审核会拿执照比。
- 处置：**待老板一句确认**——
  - 若 2004 = 工厂/前身开始做紧固件的年份 → 统一改成「工厂 2004 年起生产紧固件，出口主体潍坊爱明 2022 年注册」，Schema 里 `foundingDate` 保留 2004、另加 `legalName`；
  - 若不是 → 全站改 2022，删除所有 “20 年经验” 类衍生表述。
- 在确认前：**平台侧一律按执照填 2022**，站内文案暂不动（避免在未核实的情况下改动品牌主张）。

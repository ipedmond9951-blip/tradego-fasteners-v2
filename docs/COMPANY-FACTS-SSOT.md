# 公司事实单一来源（NAP + 商务口径）

> 所有对外出现的地方——官网联系页、JSON-LD、B2B 目录、投放邮件、社媒简介——只从这里取值。
> 改这里，然后同步所有落点，不要就地改某一份。

## 身份（NAP）

| 字段 | 值 | 状态 |
|---|---|---|
| 品牌名 | TradeGo Fasteners | 已确认 |
| 注册全称 | Weifang Aiming Import & Export Co., Ltd.（潍坊爱明进出口有限公司） | ✅ 营业执照 |
| 电话 / WhatsApp | +86 159 6340 9951 | ✅ 已与官网、JSON-LD（`+86-159-6340-9951`）核对一致 |
| 销售邮箱 | sales@tradego-fasteners.com | ✅ |
| 备用邮箱 | info@tradego-fasteners.com | 站点未使用，如启用需与 sales@ 分用途 |
| 官网 | https://www.tradego-fasteners.com | ✅ |
| 街道地址 | West side of Beiyangtou Village, Taitou Town, Shouguang, Weifang, Shandong | ✅ |
| 邮编 | 262735（寿光市台头镇，寿光市政府官网口径） | ✅ |
| 营业时间 | 周一至周六 09:00–18:00 (Asia/Shanghai) | 已在 JSON-LD |

**主体信息**：统一社会信用代码 91370783MA7LAGDP41；法定代表人 张明；成立 2022-03-24；注册资本 20 万元；经营范围含货物/技术进出口、五金产品销售（批发业）。
已完成同步：官网联系页（10 语种）、`OrganizationSchema`、`LocalBusinessSchema`、`public/llms.txt`。
待做：四个 B2B 目录、Google Business Profile（若做本地包）。

> ✅ 口径已裁定（2026-12-01）：**工厂自 2004 年起生产紧固件；出口主体潍坊爱明进出口有限公司 2022 年成立。** 对外必须两句都说，不得单独用“2004 年成立”。结构化数据 `foundingDate` 用 2022（与执照、`legalName` 对齐）。详见 `docs/VERIFIED-COMPANY-IDENTITY.md` 第三节。

## 商务口径（与 public/llms.txt 的 Canonical numbers 一致）

- 工厂自 2004 年起生产紧固件（20+ 年制造经验）；出口主体 2022 年成立；工厂在中国，市场聚焦非洲 20+ 国。
- 年产能 50,000+ 吨（≈4,000+/月）；每月 50+ 柜发往非洲港口。
- 客户 500+，员工 150，缺陷率 0.5%，准时率 98%。
- 产品按 SABS 1195 / DIN / ISO 尺寸：干壁钉、自钻钉、六角螺栓、螺母、垫圈、IBR 屋面钉、锚栓。
- MOQ：螺栓/螺母/垫圈按规格 1 公吨（试单 500 公斤）；螺钉/钉类按规格 500 件；OEM 1,000–5,000 件。
- 付款：T/T 30% 定金 + 70% 见提单副本；即期 L/C。
- 港口：FOB 青岛 / 天津；CIF Beira / Durban / Mombasa。
- 时效（规划区间，非承诺）：到港 Beira 20–26、Durban 25–30、Mombasa 20–32、Lagos 28–35；门到门 Harare 30–40、Bulawayo 30–35、Nairobi 35–40；空运 5–7 天。

## 目录注册待填清单（四项都要）

1. 公司全称（英文，与营业执照译本一致）
2. 完整地址 + 邮编
3. 固定电话（目录审核常回拨；手机号可用但不是所有平台接受）
4. 营业执照扫描件（Kompass / Europages 可能要求）

import { NextRequest, NextResponse } from 'next/server';

const INQUIRY_EMAIL = process.env.INQUIRY_EMAIL || 'zhangming@tradego-fasteners.com';
const RESEND_API_KEY = process.env.RESEND_API_KEY;
const TELEGRAM_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const TELEGRAM_CHAT_ID = process.env.TELEGRAM_CHAT_ID;

const WHATSAPP_NUMBER = '8615963409951';

// 同意文本必须与页面展示逐字一致，写进通知里就是证据
export const CONSENT_TEXT =
  'I agree to receive product, price and order updates from TradeGo Fasteners on WhatsApp. I understand I can reply STOP at any time to opt out.';

const PHONE_RE = /^\+?[1-9]\d{7,14}$/;

// 反滥用：蜜罐 + 填写时长 + 进程内限频（与 /api/inquiry 同口径）
const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX_PER_IP = 6;
const RATE_MAX_GLOBAL = 25;
const MIN_FILL_MS = 1500;

type HitMap = Map<string, number[]>;
const ipHits: HitMap = new Map();
let globalHits: number[] = [];

function prune(list: number[], now: number): number[] {
  return list.filter((t) => now - t < RATE_WINDOW_MS);
}

function clientIp(request: NextRequest): string {
  const xff = request.headers.get('x-forwarded-for');
  if (xff) return xff.split(',')[0].trim();
  return request.headers.get('x-real-ip')?.trim() || 'unknown';
}

function overLimit(ip: string): { limited: boolean; retry: number } {
  const now = Date.now();
  globalHits = prune(globalHits, now);
  const list = prune(ipHits.get(ip) || [], now);
  list.push(now);
  globalHits.push(now);
  ipHits.set(ip, list);
  if (ipHits.size > 2000) {
    for (const [key, arr] of ipHits) if (prune(arr, now).length === 0) ipHits.delete(key);
  }
  const limited = list.length > RATE_MAX_PER_IP || globalHits.length > RATE_MAX_GLOBAL;
  const oldest = list.length > RATE_MAX_PER_IP ? list[0] : globalHits[0];
  return { limited, retry: Math.max(1, Math.ceil((RATE_WINDOW_MS - (now - oldest)) / 1000)) };
}

function cstNow(): string {
  const d = new Date(Date.now() + 8 * 3600 * 1000);
  return d.toISOString().replace('T', ' ').slice(0, 16) + ' CST';
}

function normalizePhone(raw: string): string | null {
  const cleaned = String(raw || '').replace(/[\s()\-.]/g, '');
  if (!PHONE_RE.test(cleaned)) return null;
  return cleaned.startsWith('+') ? cleaned : `+${cleaned}`;
}

async function sendTelegram(lines: string[]): Promise<boolean> {
  if (!TELEGRAM_TOKEN || !TELEGRAM_CHAT_ID) {
    console.log('TELEGRAM not configured, skipping opt-in alert');
    return false;
  }
  try {
    const res = await fetch(`https://api.telegram.org/bot${TELEGRAM_TOKEN}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: TELEGRAM_CHAT_ID,
        text: lines.join('\n'),
        disable_web_page_preview: true,
      }),
      signal: AbortSignal.timeout(8000),
    });
    const body = (await res.json().catch(() => ({}))) as { ok?: boolean };
    if (!res.ok || body.ok !== true) console.error(`Telegram opt-in HTTP ${res.status}`);
    return body.ok === true;
  } catch (error) {
    console.error('Telegram opt-in error:', error);
    return false;
  }
}

async function sendEmail(subject: string, html: string, replyTo?: string): Promise<boolean> {
  if (!RESEND_API_KEY) {
    console.log('RESEND_API_KEY not configured, skipping opt-in email');
    return false;
  }
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: 'TradeGo Website <noreply@tradego-fasteners.com>',
        to: [INQUIRY_EMAIL],
        subject,
        html,
        ...(replyTo ? { reply_to: replyTo } : {}),
      }),
      signal: AbortSignal.timeout(8000),
    });
    return res.ok;
  } catch (error) {
    console.error('Resend opt-in error:', error);
    return false;
  }
}

export async function POST(request: NextRequest) {
  const ip = clientIp(request);
  let payload: {
    name?: string;
    company?: string;
    phone?: string;
    country?: string;
    locale?: string;
    consent?: boolean;
    source?: string;
    _honeypot?: string;
    _elapsed?: number | string;
  };

  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const phone = normalizePhone(payload.phone || '');
  if (!phone) {
    return NextResponse.json({ error: 'A valid WhatsApp number in international format is required' }, { status: 400 });
  }
  // 没有明确勾选同意 = 不收，直接拒绝（不是静默丢弃，页面上要提示）
  if (payload.consent !== true) {
    return NextResponse.json({ error: 'Consent is required' }, { status: 400 });
  }

  const elapsed = Number(payload._elapsed);
  if ((payload._honeypot || '').trim() !== '' || (Number.isFinite(elapsed) && elapsed >= 0 && elapsed < MIN_FILL_MS)) {
    console.warn(`[WA-OPTIN-SPAM] ip=${ip} phone=${phone.slice(0, 6)}***`);
    return NextResponse.json({ success: true, waLink: `https://wa.me/${WHATSAPP_NUMBER}` });
  }

  const limit = overLimit(ip);
  if (limit.limited) {
    return NextResponse.json({ error: 'Too many requests, please try again later' }, {
      status: 429,
      headers: { 'Retry-After': String(limit.retry) },
    });
  }

  const ua = (request.headers.get('user-agent') || '').slice(0, 160);
  const digits = phone.replace(/\D/g, '');
  const name = (payload.name || '').trim().slice(0, 80);
  const company = (payload.company || '').trim().slice(0, 120);
  const country = (payload.country || '').trim().slice(0, 60);
  const locale = (payload.locale || 'en').slice(0, 5);
  const source = (payload.source || 'contact-page').slice(0, 60);

  const lines = [
    '✅ WhatsApp opt-in 同意记录',
    `时间：${cstNow()}`,
    `号码：${phone}`,
    name ? `称呼：${name}` : '',
    company ? `公司：${company}` : '',
    country ? `国家：${country}` : '',
    `来源：${source} · ${locale}`,
    `同意原文：${CONSENT_TEXT}`,
    `IP：${ip} · UA：${ua}`,
  ].filter(Boolean);

  const waText = encodeURIComponent(
    `Hi TradeGo — I just opted in on your website. ${CONSENT_TEXT} I'd like product and price info for fasteners.`
  );
  const waLink = `https://wa.me/${WHATSAPP_NUMBER}?text=${waText}`;

  const html = `<div style="font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;font-size:14px;line-height:1.6">
    <h2 style="margin:0 0 12px">WhatsApp opt-in 记录</h2>
    <p><strong>号码：</strong>${phone}<br/>
    <strong>称呼：</strong>${name || '-'}<br/>
    <strong>公司：</strong>${company || '-'}<br/>
    <strong>国家：</strong>${country || '-'}<br/>
    <strong>来源：</strong>${source} · ${locale}<br/>
    <strong>时间：</strong>${cstNow()}<br/>
    <strong>IP / UA：</strong>${ip} / ${ua}</p>
    <p style="background:#f6f6f6;padding:10px;border-radius:6px"><strong>同意原文：</strong>${CONSENT_TEXT}</p>
  </div>`;

  const [tg, mail] = await Promise.all([
    sendTelegram(lines),
    sendEmail(`WhatsApp opt-in · ${company || name || phone}`, html),
  ]);

  console.log(`[WA-OPTIN] phone=${digits} tg=${tg} mail=${mail} ip=${ip}`);

  // 两个通知都失败也不拦用户：本地已打日志，页面继续给 wa.me 链接
  return NextResponse.json({ success: true, waLink, notified: tg || mail });
}

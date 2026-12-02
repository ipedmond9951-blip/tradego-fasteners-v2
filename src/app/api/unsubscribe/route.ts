import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';

// 2026-12-02：RFC 8058 一键退订
// 站点连不到本机 TradeBrain 库（CRM 隧道是临时 localtunnel，会 503），
// 所以这里只做「验签 + 转发」：把退订请求变成一封邮件投到 unsubscribe@，
// 由本机 scripts/unsub-sync.js 落 email_suppressions 并联动线索状态。
const SECRET = process.env.UNSUB_SECRET || '';
const FORWARD_TO = process.env.UNSUB_FORWARD_TO || 'unsubscribe@tradego-fasteners.com';
const RESEND_API_KEY = process.env.RESEND_API_KEY;
const FROM = 'TradeGo Fasteners <info@tradego-fasteners.com>';

const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_IP = 20;
const hits = new Map<string, number[]>();

function allowed(ip: string): boolean {
  const now = Date.now();
  const list = (hits.get(ip) || []).filter((t) => now - t < WINDOW_MS);
  if (list.length >= MAX_PER_IP) {
    hits.set(ip, list);
    return false;
  }
  list.push(now);
  hits.set(ip, list);
  return true;
}

function verifyToken(token: string | null): string | null {
  if (!SECRET || !token) return null;
  const [b64, sig] = token.split('.');
  if (!b64 || !sig) return null;
  let addr = '';
  try {
    addr = Buffer.from(b64, 'base64url').toString('utf8').trim().toLowerCase();
  } catch {
    return null;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(addr)) return null;
  const expect = crypto.createHmac('sha256', SECRET).update(addr).digest('hex').slice(0, 32);
  const a = Buffer.from(sig);
  const b = Buffer.from(expect);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  return addr;
}

async function forward(addr: string, ip: string): Promise<boolean> {
  if (!RESEND_API_KEY) {
    console.error('[Unsubscribe] RESEND_API_KEY missing, cannot forward');
    return false;
  }
  const text = [
    `Unsubscribe request`,
    ``,
    `address: ${addr}`,
    `ip: ${ip}`,
    `at: ${new Date().toISOString()}`,
    ``,
    `Machine-readable line below, do not edit:`,
    `UNSUB ${addr}`,
  ].join('\n');
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${RESEND_API_KEY}`,
    },
    body: JSON.stringify({
      from: FROM,
      to: FORWARD_TO,
      subject: `unsub ${addr}`,
      text,
    }),
  });
  if (!res.ok) {
    console.error('[Unsubscribe] forward failed', res.status, (await res.text()).slice(0, 200));
    return false;
  }
  return true;
}

function page(addr: string | null, done: boolean, error = '', token = ''): string {
  const title = done ? 'Unsubscribed' : 'Unsubscribe';
  let body: string;
  if (error) {
    body = `<p class="err">${error}</p><p>也可直接回信到 unsubscribe@tradego-fasteners.com。<br/>You can also reply to unsubscribe@tradego-fasteners.com.</p>`;
  } else if (done) {
    body = `<p class="ok">已退订，我们不会再向你发送邮件。<br/>You have been removed and will not receive further emails.</p>`;
  } else {
    body = `<p>确认将 <b>${addr}</b> 从 TradeGo Fasteners 的外发名单中移除？</p>
       <p>Confirm removal of <b>${addr}</b> from TradeGo Fasteners mailings.</p>
       <form method="post"><input type="hidden" name="t" value="${token}"/><button type="submit">确认退订 / Unsubscribe</button></form>`;
  }
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1"/><title>${title} · TradeGo Fasteners</title>
<style>body{font-family:-apple-system,Segoe UI,Helvetica,Arial,sans-serif;max-width:560px;margin:80px auto;padding:0 20px;color:#1a1a1a;line-height:1.6}
h1{font-size:22px;margin-bottom:18px}.ok{color:#0a7d33;font-weight:600}
button{margin-top:12px;padding:12px 22px;font-size:15px;border:0;border-radius:6px;background:#0f3d5c;color:#fff;cursor:pointer}
small{color:#777}</style></head><body><h1>${title} · TradeGo Fasteners</h1>${body}
<p><small>TradeGo Fasteners · sales@tradego-fasteners.com · WhatsApp +86 159 6340 9951</small></p></body></html>`;
}

function html(s: string, status: number) {
  return new NextResponse(s, { status, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}

function clientIp(req: NextRequest): string {
  const xff = req.headers.get('x-forwarded-for');
  if (xff) return xff.split(',')[0].trim();
  return req.headers.get('x-real-ip') || 'unknown';
}

export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get('t');
  const addr = verifyToken(token);
  if (!addr) {
    return html(page(null, false, '链接已失效或缺少参数。<br/>This link is invalid or expired.'), 400);
  }
  return html(page(addr, false, '', token!), 200);
}

export async function POST(req: NextRequest) {
  const ip = clientIp(req);
  if (!allowed(ip)) return new NextResponse('Too many requests', { status: 429 });

  let token = req.nextUrl.searchParams.get('t');
  if (!token) {
    // 一键退订请求体是 List-Unsubscribe=One-Click；页面表单提交是空体，走 query
    try {
      const form = await req.formData();
      token = (form.get('t') as string) || token;
    } catch {
      /* body 可能为空 */
    }
  }
  const addr = verifyToken(token);
  if (!addr) return new NextResponse('Invalid unsubscribe link', { status: 400 });

  const ok = await forward(addr, ip);
  if (!ok) return new NextResponse('Temporary failure, please use mailto:unsubscribe@tradego-fasteners.com', { status: 500 });
  return html(page(addr, true), 200);
}

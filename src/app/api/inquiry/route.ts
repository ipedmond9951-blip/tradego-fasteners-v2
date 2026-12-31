import { after, NextRequest, NextResponse } from 'next/server';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { emailSink, handleInquiry, inquiryStore, post, salesSinks, type Inquiry, type Sink } from '@/lib/inquiries';

export const maxDuration = 120;

const INQUIRY_EMAIL = process.env.INQUIRY_EMAIL || 'zhangming@tradego-fasteners.com';
const WHATSAPP_WEBHOOK_URL = process.env.WHATSAPP_WEBHOOK_URL;
const INQUIRY_WEBHOOK_URL = process.env.INQUIRY_WEBHOOK_URL;

// 询盘内容会拼进 HTML 邮件，必须转义，否则客户可以在邮件里注入任意标签
function escapeHtml(value: string): string {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function salesEmail({ lead: data, highValue: isHighValue, inquiryId, created }: Inquiry) {
  return {
    from: 'TradeGo Inquiry <inquiry@tradego-fasteners.com>',
    to: INQUIRY_EMAIL,
    reply_to: data.email || undefined,
    subject: `[${inquiryId}] ${isHighValue ? '⭐ HIGH VALUE ' : ''}${/certificate request|随订单附.*证书|要求.*证书/i.test(data.message || '') ? '[CERT] ' : ''}Inquiry from ${data.company || data.name} (${data.country || 'Unknown'})`,
    html: `
          <h2>New Inquiry from TradeGo Website</h2>
          <table style="border-collapse: collapse; width: 100%;">
            <tr><td style="padding: 8px; border: 1px solid #ddd;"><strong>Time</strong></td><td style="padding: 8px; border: 1px solid #ddd;">${new Date(created).toISOString()}</td></tr>
            <tr><td style="padding: 8px; border: 1px solid #ddd;"><strong>Name</strong></td><td style="padding: 8px; border: 1px solid #ddd;">${escapeHtml(data.name)}</td></tr>
            <tr><td style="padding: 8px; border: 1px solid #ddd;"><strong>Email</strong></td><td style="padding: 8px; border: 1px solid #ddd;">${escapeHtml(data.email || 'N/A')}</td></tr>
            <tr><td style="padding: 8px; border: 1px solid #ddd;"><strong>Company</strong></td><td style="padding: 8px; border: 1px solid #ddd;">${escapeHtml(data.company || 'N/A')}</td></tr>
            <tr><td style="padding: 8px; border: 1px solid #ddd;"><strong>Phone</strong></td><td style="padding: 8px; border: 1px solid #ddd;">${escapeHtml(data.phone || 'N/A')}</td></tr>
            <tr><td style="padding: 8px; border: 1px solid #ddd;"><strong>Products</strong></td><td style="padding: 8px; border: 1px solid #ddd;">${escapeHtml(data.products)}</td></tr>
            <tr><td style="padding: 8px; border: 1px solid #ddd;"><strong>Quantity</strong></td><td style="padding: 8px; border: 1px solid #ddd;">${escapeHtml(data.quantity || 'N/A')}</td></tr>
            <tr><td style="padding: 8px; border: 1px solid #ddd;"><strong>Country</strong></td><td style="padding: 8px; border: 1px solid #ddd;">${escapeHtml(data.country || 'Unknown')}</td></tr>
            <tr><td style="padding: 8px; border: 1px solid #ddd;"><strong>语言</strong></td><td style="padding: 8px; border: 1px solid #ddd;">${escapeHtml(data.locale || 'N/A')}</td></tr>
            <tr><td style="padding: 8px; border: 1px solid #ddd;"><strong>来源页</strong></td><td style="padding: 8px; border: 1px solid #ddd;">${escapeHtml(data.slug || 'N/A')}</td></tr>
            <tr><td style="padding: 8px; border: 1px solid #ddd;"><strong>Message</strong></td><td style="padding: 8px; border: 1px solid #ddd;">${escapeHtml(data.message || 'N/A')}</td></tr>
            <tr><td style="padding: 8px; border: 1px solid #ddd;"><strong>Value</strong></td><td style="padding: 8px; border: 1px solid #ddd;">${isHighValue ? '⭐ HIGH VALUE' : 'Normal'}</td></tr>
          </table>
          <p style="margin-top: 20px;">Reply to: ${data.email ? `<a href="mailto:${escapeHtml(data.email)}">${escapeHtml(data.email)}</a>` : 'N/A (WhatsApp lead, reach out via the phone above)'}</p>
        `,
  };
}

function buyerEmail({ lead: data }: Inquiry) {
  return {
    // 必须用已验证的域名发信：tradegofasteners（无横线，非本站域名）没有任何 DNS 记录，
    // 用它发信会被 Resend 拒，客户也永远看不到确认邮件
    from: 'TradeGo Fasteners <info@tradego-fasteners.com>',
    reply_to: INQUIRY_EMAIL,
    to: data.email,
    subject: `Thank you for your inquiry - TradeGo Fasteners`,
    html: `
          <h2>Dear ${escapeHtml(data.name)},</h2>
          <p>Thank you for your interest in TradeGo Fasteners products. We have received your inquiry and will respond within <strong>24 hours</strong>.</p>
          
          <h3>Your Inquiry Details:</h3>
          <table style="border-collapse: collapse; width: 100%; margin-bottom: 20px;">
            <tr><td style="padding: 8px; border: 1px solid #ddd;"><strong>Products</strong></td><td style="padding: 8px; border: 1px solid #ddd;">${escapeHtml(data.products)}</td></tr>
            <tr><td style="padding: 8px; border: 1px solid #ddd;"><strong>Quantity</strong></td><td style="padding: 8px; border: 1px solid #ddd;">${escapeHtml(data.quantity || 'Not specified')}</td></tr>
            <tr><td style="padding: 8px; border: 1px solid #ddd;"><strong>Country</strong></td><td style="padding: 8px; border: 1px solid #ddd;">${escapeHtml(data.country || 'Not specified')}</td></tr>
            <tr><td style="padding: 8px; border: 1px solid #ddd;"><strong>Message</strong></td><td style="padding: 8px; border: 1px solid #ddd;">${escapeHtml(data.message || 'Not specified')}</td></tr>
          </table>
          
          <h3>What happens next?</h3>
          <ol>
            <li>Our sales team will review your inquiry</li>
            <li>We will send you a detailed quotation</li>
            <li>If needed, we may contact you for clarification</li>
            <li>Sample orders can be arranged for quality verification</li>
          </ol>
          
          <h3>Why choose TradeGo?</h3>
          <ul>
            <li>✅ Made to SABS 1195 / DIN / ISO manufacturer</li>
            <li>✅ 20+ years experience in fastener production</li>
            <li>✅ Sea freight to Africa - competitive rates</li>
            <li>✅ Custom packaging available</li>
          </ul>
          
          <p style="margin-top: 20px;">Best regards,<br/>TradeGo Fasteners Sales Team</p>
          
          <hr style="margin-top: 30px;"/>
          <p style="color: #666; font-size: 12px;">
            This email was sent because you submitted an inquiry on our website. 
            If you did not make this request, please ignore this email.
          </p>
        `,
  };
}

const whatsapp: Sink = {
  name: 'whatsapp',
  async send({ lead: data, highValue: isHighValue, inquiryId }, signal) {
    if (!WHATSAPP_WEBHOOK_URL) return false;
    const msg = isHighValue
      ? `⭐ HIGH VALUE INQUIRY!\n`
      : `📦 New Inquiry\n`;
    const text = `${msg}From: ${data.name}${data.company ? ` (${data.company})` : ''}\n` +
      `Email: ${data.email || 'N/A'}\n` +
      `Phone: ${data.phone || 'N/A'}\n` +
      `Products: ${data.products}\n` +
      `Quantity: ${data.quantity || 'N/A'}\n` +
      `Country: ${data.country || 'Unknown'}\n` +
      (data.slug ? `Page: ${data.slug}\n` : '') +
      (data.message ? `Message: ${data.message}\n` : '');

    return post(WHATSAPP_WEBHOOK_URL, { text: inquiryId + '\n' + text, phone: '+8615963409951' }, signal);
  },
};

const webhook: Sink = {
  name: 'webhook',
  async send({ lead: data, highValue: isHighValue, inquiryId }, signal) {
    const url = INQUIRY_WEBHOOK_URL;
    if (!url) return false;
    const summary = `${inquiryId}\n${isHighValue ? '⭐ HIGH VALUE ' : ''}New inquiry from ${data.company || data.name} (${data.country || 'Unknown'})\n`
      + `Name: ${data.name}\nEmail: ${data.email || 'N/A'}\nPhone: ${data.phone || 'N/A'}\n`
      + `Products: ${data.products}\nQuantity: ${data.quantity || 'N/A'}\n`
      + (data.slug ? `Page: ${data.slug}\n` : '')
      + (data.message ? `Message: ${data.message}` : '');

    const isFeishu = /feishu|larksuite|open\.feishu/i.test(url);
    const body = isFeishu
      ? { msg_type: 'text', content: { text: summary } }
      : { text: summary };

    return post(url, body, signal);
  },
};

export async function POST(request: Request) {
  return handleInquiry(request, {
    kind: 'inquiry',
    sinks: [...salesSinks(emailSink('sales_email', salesEmail)), whatsapp, webhook],
    confirm: emailSink('buyer_email', buyerEmail),
  }, after);
}

// GET 用于取回线索列表（含客户邮箱/电话），默认关闭：
// 必须配置环境变量 LEADS_TOKEN，并带上同一个 token 才能读，避免公开端点被爬走客户名单
export async function GET(request: NextRequest) {
  const token = process.env.LEADS_TOKEN;
  if (!token) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }
  const provided =
    request.headers.get('x-leads-token') || request.nextUrl.searchParams.get('token');
  if (provided !== token) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const rows = await inquiryStore('inquiry').list();
    const filePath = join(process.cwd(), 'data', 'leads.json');
    const legacy = existsSync(filePath) ? JSON.parse(readFileSync(filePath, 'utf-8')) : [];
    const leads = rows.map(row => ({
      ...row.lead, id: row.inquiryId, created_at: new Date(row.created).toISOString(),
      is_high_value: row.highValue, lead_score: row.highValue ? 50 : 10, lead_status: 'new',
      tags: ['website_inquiry', row.lead.products], state: row.state,
    })).concat(legacy);
    return NextResponse.json({ success: true, data: leads, count: leads.length });
  } catch {
    return NextResponse.json({ error: 'Failed to read leads' }, { status: 500 });
  }
}

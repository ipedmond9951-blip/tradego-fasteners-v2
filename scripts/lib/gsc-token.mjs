// GSC/GA4 只读访问令牌（service account JWT → access token）
// 背景：本机网络下 oauth2.googleapis.com 不可达（DNS 落到 fake-ip 198.18.x.x 后不通），
// 但 www.googleapis.com 可达，故改用官方仍支持的兼容端点 /oauth2/v4/token 取 token，
// 自己签 RS256 JWT，不依赖 google-auth-library 的默认 token_uri。
import fs from 'fs';
import crypto from 'crypto';

const DEFAULT_KEY = '/Users/zhangming/.env/tradebrain-ga4.json';
const TOKEN_URL = 'https://www.googleapis.com/oauth2/v4/token';

const b64 = (obj) => Buffer.from(JSON.stringify(obj)).toString('base64url');

export async function getAccessToken({ keyFile = DEFAULT_KEY, scopes = ['https://www.googleapis.com/auth/webmasters.readonly'] } = {}) {
  const key = JSON.parse(fs.readFileSync(keyFile, 'utf8'));
  if (key.type !== 'service_account') throw new Error('key file is not a service_account');

  const now = Math.floor(Date.now() / 1000);
  const header = { alg: 'RS256', typ: 'JWT' };
  const claim = {
    iss: key.client_email,
    scope: scopes.join(' '),
    aud: TOKEN_URL,
    iat: now,
    exp: now + 3600,
  };
  const unsigned = `${b64(header)}.${b64(claim)}`;
  const signer = crypto.createSign('RSA-SHA256');
  signer.update(unsigned);
  const jwt = `${unsigned}.${signer.sign(key.private_key, 'base64url')}`;

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 20000);
  try {
    const r = await fetch(TOKEN_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: jwt }).toString(),
      signal: ctrl.signal,
    });
    const j = await r.json();
    if (!j.access_token) throw new Error('token error: ' + JSON.stringify(j).slice(0, 300));
    return j.access_token;
  } finally {
    clearTimeout(timer);
  }
}

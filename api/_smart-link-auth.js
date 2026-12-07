import { createHmac, timingSafeEqual } from 'node:crypto';

const COOKIE = 'smart_link_admin';

function secret() {
  return process.env.SMART_LINK_ADMIN_SESSION_SECRET || process.env.SMART_LINK_ADMIN_PASSWORD || 'local-smart-link-secret';
}

export function sessionToken() {
  return createHmac('sha256', secret()).update('central-links-admin').digest('hex');
}

export function isAuthenticated(req) {
  const cookie = req.headers.cookie || '';
  const value = cookie.split(';').map((part) => part.trim()).find((part) => part.startsWith(`${COOKIE}=`))?.split('=').slice(1).join('=');
  if (!value) return false;
  const expected = Buffer.from(sessionToken());
  const actual = Buffer.from(value);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

export function setSession(res) {
  const secure = process.env.NODE_ENV === 'production' || process.env.VERCEL === '1' ? '; Secure' : '';
  res.setHeader('Set-Cookie', `${COOKIE}=${sessionToken()}; Path=/; HttpOnly; SameSite=Lax; Max-Age=28800${secure}`);
}

export function clearSession(res) {
  res.setHeader('Set-Cookie', `${COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`);
}

export function configuredPassword() {
  return process.env.SMART_LINK_ADMIN_PASSWORD || (process.env.NODE_ENV === 'production' ? null : 'admin');
}

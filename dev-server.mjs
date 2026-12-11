import http from 'node:http';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import smartLinks from './api/smart-links.js';
import smartLinksAuth from './api/smart-links-auth.js';
import redirect from './api/smart-link-redirect.js';

const root = path.dirname(fileURLToPath(import.meta.url));
const adminPath = '/gestao-c9e7a4b2/';
const mime = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.xml': 'application/xml' };

function responseAdapter(res) {
  const adapter = { statusCode: 200, headers: {}, status(code) { adapter.statusCode = code; return adapter; }, setHeader(name, value) { adapter.headers[name] = value; }, json(value) { adapter.headers['Content-Type'] = 'application/json; charset=utf-8'; adapter.end(JSON.stringify(value)); }, send(value) { adapter.end(String(value)); }, end(value = '') { if (!res.headersSent) res.writeHead(adapter.statusCode, adapter.headers); res.end(value); } };
  return adapter;
}

async function body(req) { const chunks = []; for await (const chunk of req) chunks.push(chunk); const raw = Buffer.concat(chunks).toString(); return raw ? JSON.parse(raw) : {}; }
async function api(req, res, pathname, query) {
  const adapted = responseAdapter(res); const request = { method: req.method, headers: req.headers, url: req.url, query: Object.fromEntries(query), body: await body(req) };
  if (pathname === '/api/smart-links') return smartLinks(request, adapted);
  if (pathname === '/api/smart-links-auth') return smartLinksAuth(request, adapted);
  if (pathname === '/api/smart-link-redirect') return redirect(request, adapted);
  res.writeHead(404); res.end();
}

async function serve(req, res) {
  const url = new URL(req.url, 'http://localhost'); const pathname = url.pathname;
  if (pathname.startsWith('/api/')) return api(req, res, pathname, url.searchParams);
  if (pathname === '/go/app' || pathname === '/go/app/') return redirect({ method: req.method, headers: req.headers, url: req.url, query: { slug: 'app' } }, responseAdapter(res));
  const relative = pathname === '/' ? 'index.html' : pathname === adminPath ? `${adminPath.slice(1)}index.html` : pathname.endsWith('/') ? `${pathname.replace(/^\//, '')}index.html` : pathname.replace(/^\//, '');
  const file = path.resolve(root, relative); if (!file.startsWith(root)) { res.writeHead(403); return res.end(); }
  try { const data = await fs.readFile(file); res.writeHead(200, { 'Content-Type': mime[path.extname(file)] || 'application/octet-stream' }); res.end(data); } catch { res.writeHead(404); res.end('Not found'); }
}

const port = Number(process.env.PORT || 3000);
http.createServer((req, res) => serve(req, res).catch((error) => { console.error(error); if (!res.headersSent) res.writeHead(500); res.end('Server error'); })).listen(port, () => console.log(`Central Links local: http://localhost:${port}${adminPath}`));

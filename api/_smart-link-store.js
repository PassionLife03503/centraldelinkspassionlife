import { promises as fs } from 'node:fs';
import path from 'node:path';

const KEY = 'central-links:smart-links:v1';
const localFile = path.join(process.cwd(), 'data', 'smart-links.json');

function hasKv() {
  return Boolean(process.env.KV_REST_API_URL && process.env.KV_REST_API_TOKEN);
}

async function kvRequest(operation, value) {
  const base = process.env.KV_REST_API_URL.replace(/\/$/, '');
  const url = `${base}/${operation}/${encodeURIComponent(KEY)}`;
  const options = {
    method: operation === 'set' ? 'POST' : 'GET',
    headers: { Authorization: `Bearer ${process.env.KV_REST_API_TOKEN}` }
  };
  if (operation === 'set') {
    options.headers['Content-Type'] = 'application/json';
    options.body = JSON.stringify(value);
  }
  const response = await fetch(url, options);
  if (!response.ok) throw new Error(`Storage request failed (${response.status})`);
  const payload = await response.json();
  return operation === 'get' ? payload.result : true;
}

export async function readLinks() {
  if (hasKv()) {
    const stored = await kvRequest('get');
    return stored ? (typeof stored === 'string' ? JSON.parse(stored) : stored) : [];
  }
  try {
    return JSON.parse(await fs.readFile(localFile, 'utf8'));
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    throw error;
  }
}

export async function writeLinks(links) {
  if (hasKv()) {
    await kvRequest('set', JSON.stringify(links));
    return;
  }
  if (process.env.VERCEL === '1') {
    throw new Error('SMART_LINK_STORAGE_NOT_CONFIGURED');
  }
  await fs.mkdir(path.dirname(localFile), { recursive: true });
  await fs.writeFile(localFile, JSON.stringify(links, null, 2), 'utf8');
}

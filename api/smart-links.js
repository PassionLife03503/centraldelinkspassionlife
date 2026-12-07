import { randomUUID } from 'node:crypto';
import { isAuthenticated } from './_smart-link-auth.js';
import { readLinks, writeLinks } from './_smart-link-store.js';

const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function bodyOf(req) {
  if (!req.body) return {};
  return typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
}

function validUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch { return false; }
}

function validate(input) {
  const fields = ['name', 'iosUrl', 'androidUrl', 'fallbackUrl', 'slug'];
  if (fields.some((field) => typeof input[field] !== 'string' || !input[field].trim())) return 'Preencha todos os campos.';
  if (!slugPattern.test(input.slug.trim())) return 'Use um identificador com letras minúsculas, números e hífens.';
  if (['iosUrl', 'androidUrl', 'fallbackUrl'].some((field) => !validUrl(input[field].trim()))) return 'Informe URLs válidas começando com http:// ou https://.';
  return null;
}

function publicUrl(req, slug) {
  const proto = req.headers['x-forwarded-proto'] || 'https';
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  return `${proto}://${host}/go/${slug}`;
}

export default async function handler(req, res) {
  if (!isAuthenticated(req)) return res.status(401).json({ error: 'Não autorizado.' });
  try {
    const links = await readLinks();
    if (req.method === 'GET') {
      return res.status(200).json({ links: links.map((link) => ({ ...link, publicUrl: publicUrl(req, link.slug) })) });
    }
    if (req.method === 'POST') {
      const input = bodyOf(req);
      const error = validate(input);
      if (error) return res.status(400).json({ error });
      if (links.some((link) => link.slug === input.slug.trim())) return res.status(409).json({ error: 'Esse identificador já está em uso.' });
      const link = { id: randomUUID(), type: 'smart', name: input.name.trim(), slug: input.slug.trim(), iosUrl: input.iosUrl.trim(), androidUrl: input.androidUrl.trim(), fallbackUrl: input.fallbackUrl.trim(), createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
      await writeLinks([...links, link]);
      return res.status(201).json({ link: { ...link, publicUrl: publicUrl(req, link.slug) } });
    }
    const id = req.query?.id;
    const index = links.findIndex((link) => link.id === id);
    if (index < 0) return res.status(404).json({ error: 'Smart Link não encontrado.' });
    if (req.method === 'PUT') {
      const input = bodyOf(req);
      const error = validate(input);
      if (error) return res.status(400).json({ error });
      if (links.some((link, current) => current !== index && link.slug === input.slug.trim())) return res.status(409).json({ error: 'Esse identificador já está em uso.' });
      const updated = { ...links[index], name: input.name.trim(), slug: input.slug.trim(), iosUrl: input.iosUrl.trim(), androidUrl: input.androidUrl.trim(), fallbackUrl: input.fallbackUrl.trim(), updatedAt: new Date().toISOString() };
      links[index] = updated;
      await writeLinks(links);
      return res.status(200).json({ link: { ...updated, publicUrl: publicUrl(req, updated.slug) } });
    }
    if (req.method === 'DELETE') {
      await writeLinks(links.filter((_, current) => current !== index));
      return res.status(204).end();
    }
    return res.status(405).json({ error: 'Método não permitido.' });
  } catch (error) {
    if (error.message === 'SMART_LINK_STORAGE_NOT_CONFIGURED') return res.status(503).json({ error: 'Configure KV_REST_API_URL e KV_REST_API_TOKEN para ativar a persistência em produção.' });
    console.error(error);
    return res.status(500).json({ error: 'Não foi possível acessar os Smart Links.' });
  }
}

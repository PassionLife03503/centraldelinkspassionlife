import { clearSession, configuredPassword, isAuthenticated, setSession } from './_smart-link-auth.js';

export default async function handler(req, res) {
  if (req.method === 'GET') return res.status(200).json({ authenticated: isAuthenticated(req) });
  if (req.method === 'DELETE') {
    clearSession(res);
    return res.status(204).end();
  }
  if (req.method !== 'POST') return res.status(405).json({ error: 'Método não permitido.' });

  const password = configuredPassword();
  let body = req.body || {};
  if (typeof body === 'string') body = JSON.parse(body);
  if (!password || body.password !== password) return res.status(401).json({ error: 'Senha inválida.' });
  setSession(res);
  return res.status(200).json({ authenticated: true });
}

import { readLinks } from './_smart-link-store.js';

function platformFor(userAgent, headers) {
  const ua = userAgent || '';
  const mobileHint = headers['sec-ch-ua-mobile'] || '';
  const isIos = /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/i.test(ua) && (mobileHint.includes('?1') || /Mobile/i.test(ua)));
  if (isIos) return 'ios';
  if (/Android/i.test(ua)) return 'android';
  if (/Windows NT|Macintosh|X11|Linux/i.test(ua)) return 'desktop';
  return 'unknown';
}

function escapeHtml(value) {
  return String(value).replace(/[&<>'"]/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[char]));
}

function choicePage(link) {
  const iosUrl = escapeHtml(link.iosUrl);
  const androidUrl = escapeHtml(link.androidUrl);
  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${escapeHtml(link.name)} | Central Links</title><link rel="stylesheet" href="/styles.css"><link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0/css/all.min.css"><style>body{justify-content:center;min-height:100vh}.smart-choice{width:min(100% - 36px,480px);padding:36px 0 48px}.smart-choice header{text-align:center;margin-bottom:30px}.smart-choice .brand-logo-img{max-width:260px}.smart-choice h1{font-family:var(--font-heading);font-size:1.45rem;font-weight:400;margin:18px 0 8px}.smart-choice p{color:var(--text-light);font-size:.82rem;line-height:1.5}.smart-choice .link-card{display:flex}.smart-choice .link-card:first-of-type{background:var(--accent-primary)}@media(max-width:480px){body{justify-content:center}.smart-choice{width:min(100% - 28px,480px);padding-top:24px}}</style></head><body><div class="background-overlay"></div><main class="smart-choice"><header><img src="/logo.png" alt="Íntima Passion" class="brand-logo-img"><h1>Escolha onde baixar o app</h1><p>Selecione a loja compatível com o seu dispositivo.</p></header><section class="links-section" aria-label="Escolha a loja do aplicativo"><a href="${iosUrl}" class="link-card highlight"><div class="icon-box"><i class="fab fa-apple"></i></div><div class="content"><h3>App Store</h3><p>Baixar para iPhone e iPad</p></div><div class="arrow"><i class="fas fa-chevron-right"></i></div></a><a href="${androidUrl}" class="link-card"><div class="icon-box"><i class="fab fa-google-play"></i></div><div class="content"><h3>Google Play</h3><p>Baixar para Android</p></div><div class="arrow"><i class="fas fa-chevron-right"></i></div></a></section></main></body></html>`;
}

export default async function handler(req, res) {
  const slug = req.query?.slug || req.url?.match(/\/go\/([^/?]+)/)?.[1];
  if (!slug) return res.status(404).end();
  try {
    const link = (await readLinks()).find((item) => item.slug === slug);
    if (!link) return res.status(404).send('Smart Link não encontrado.');
    const platform = platformFor(req.headers['user-agent'], req.headers);
    if (platform === 'unknown' || platform === 'desktop') {
      res.setHeader('Cache-Control', 'no-store, max-age=0');
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      return res.status(200).send(choicePage(link));
    }
    res.setHeader('Cache-Control', 'no-store, max-age=0');
    res.setHeader('Location', platform === 'ios' ? link.iosUrl : platform === 'android' ? link.androidUrl : link.fallbackUrl);
    return res.status(302).end();
  } catch (error) {
    console.error(error);
    return res.status(500).send('Smart Link indisponível.');
  }
}

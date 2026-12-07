const $ = (selector) => document.querySelector(selector);
const state = { links: [] };

function message(element, text = '') { element.textContent = text; }
function formData() { return Object.fromEntries(new FormData($('#link-form')).entries()); }
function showAuthenticated() { $('#login-panel').hidden = true; $('#app-panel').hidden = false; $('#logout').hidden = false; loadLinks(); }
function showLogin() { $('#login-panel').hidden = false; $('#app-panel').hidden = true; $('#logout').hidden = true; }

async function request(url, options = {}) {
  const response = await fetch(url, { headers: { 'Content-Type': 'application/json', ...(options.headers || {}) }, ...options });
  const body = response.status === 204 ? null : await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.error || 'Não foi possível concluir a operação.');
  return body;
}

function renderLinks() {
  const target = $('#links-list');
  if (!state.links.length) { target.innerHTML = '<div class="empty-state">Nenhum Smart Link criado ainda.</div>'; return; }
  target.innerHTML = state.links.map((link) => `<article class="smart-card"><div><span class="eyebrow">Smart Link</span><h3>${escapeHtml(link.name)}</h3><p><a href="${escapeAttr(link.publicUrl)}" target="_blank" rel="noopener">${escapeHtml(link.publicUrl)}</a></p></div><div class="card-actions"><button class="button button-quiet" data-copy="${escapeAttr(link.publicUrl)}">Copiar</button><button class="button button-quiet" data-edit="${link.id}">Editar</button><button class="button button-quiet" data-delete="${link.id}">Excluir</button></div></article>`).join('');
}
function escapeHtml(value) { return String(value).replace(/[&<>'"]/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[char])); }
const escapeAttr = escapeHtml;

async function loadLinks() { try { state.links = (await request('/api/smart-links')).links; renderLinks(); } catch (error) { $('#links-list').innerHTML = `<div class="empty-state">${escapeHtml(error.message)}</div>`; } }
function resetForm() { $('#link-form').reset(); $('#link-id').value = ''; $('#form-title').textContent = 'Criar Smart Link'; $('#form-eyebrow').textContent = 'Novo link'; $('#form-panel').hidden = true; message($('#form-message')); }
function editLink(link) { $('#link-id').value = link.id; $('#name').value = link.name; $('#slug').value = link.slug; $('#iosUrl').value = link.iosUrl; $('#androidUrl').value = link.androidUrl; $('#fallbackUrl').value = link.fallbackUrl; $('#form-title').textContent = 'Editar Smart Link'; $('#form-eyebrow').textContent = 'Atualizar link'; $('#form-panel').hidden = false; window.scrollTo({ top: 0, behavior: 'smooth' }); }

$('#login-form').addEventListener('submit', async (event) => { event.preventDefault(); message($('#login-message')); try { await request('/api/smart-links-auth', { method: 'POST', body: JSON.stringify({ password: $('#password').value }) }); showAuthenticated(); } catch (error) { message($('#login-message'), error.message); } });
$('#link-form').addEventListener('submit', async (event) => { event.preventDefault(); message($('#form-message')); const id = $('#link-id').value; try { await request(id ? `/api/smart-links?id=${encodeURIComponent(id)}` : '/api/smart-links', { method: id ? 'PUT' : 'POST', body: JSON.stringify(formData()) }); resetForm(); await loadLinks(); } catch (error) { message($('#form-message'), error.message); } });
$('#new-link').addEventListener('click', () => { resetForm(); $('#form-panel').hidden = false; $('#name').focus(); });
$('#cancel-form').addEventListener('click', resetForm);
$('#logout').addEventListener('click', async () => { await request('/api/smart-links-auth', { method: 'DELETE' }); showLogin(); });
$('#links-list').addEventListener('click', async (event) => { const button = event.target.closest('button'); if (!button) return; if (button.dataset.copy) { await navigator.clipboard.writeText(button.dataset.copy); button.textContent = 'Copiado'; setTimeout(() => { button.textContent = 'Copiar'; }, 1300); return; } const link = state.links.find((item) => item.id === button.dataset.edit); if (link) { editLink(link); return; } if (button.dataset.delete && confirm('Excluir este Smart Link? O endereço deixará de redirecionar.')) { try { await request(`/api/smart-links?id=${encodeURIComponent(button.dataset.delete)}`, { method: 'DELETE' }); await loadLinks(); } catch (error) { alert(error.message); } } });

request('/api/smart-links-auth').then((result) => result.authenticated ? showAuthenticated() : showLogin()).catch(showLogin);

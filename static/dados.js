// Fala com o servidor (app.py). Sem servidor, entra em modo demonstração e guarda tudo só neste navegador.
const CH = 'cre-demo'; let mem = null;
async function api(url, o = {}) {
  const f = o.corpo instanceof FormData; let r;
  try { r = await fetch('api/' + url, { method: o.m || 'GET', credentials: 'same-origin', headers: { 'X-Loja': '1', ...(o.corpo && !f ? { 'Content-Type': 'application/json' } : {}) }, body: o.corpo ? (f ? o.corpo : JSON.stringify(o.corpo)) : undefined }); } catch { throw new Error('Sem conexão. Verifique a internet e tente de novo.'); }
  const j = await r.json().catch(() => null); if (!r.ok) { const e = new Error(j?.erro || 'Não foi possível concluir. Tente de novo.'); e.status = r.status; throw e; } return j;
}
const copia = o => JSON.parse(JSON.stringify(o));
async function demo() { if (mem) return mem; try { mem = JSON.parse(localStorage.getItem(CH)); } catch { } if (!mem?.produtos) { mem = await (await fetch('cardapio.json')).json(); mem.pedidos = []; } return mem; }
function salva() { try { localStorage.setItem(CH, JSON.stringify(mem)); } catch { throw new Error('O navegador não tem espaço para guardar essa foto na demonstração.'); } }
let tipo;
async function descobre() { if (tipo) return tipo; try { const r = await fetch('api/loja', { headers: { 'X-Loja': '1' } }); const j = r.ok && (r.headers.get('content-type') || '').includes('json') ? await r.json() : null; tipo = j?.produtos ? 'servidor' : 'demo'; } catch { tipo = 'demo'; } Loja.demo = tipo === 'demo'; return tipo; }

export const Loja = {
  demo: false,
  async carregar() { return await descobre() === 'servidor' ? api('loja') : copia(await demo()); },
  async pedir(p) {
    if (!Loja.demo) return api('pedidos', { m: 'POST', corpo: p });
    const d = await demo(), it = p.itens.map(i => { const x = d.produtos.find(y => y.id === i.id); if (!x?.ativo || (x.estoque !== null && x.estoque < i.q)) throw new Error(`${x?.nome || 'Um item'} não tem essa quantidade disponível.`); return { id: x.id, nome: x.nome, preco: x.preco, q: i.q }; });
    it.forEach(i => { const x = d.produtos.find(y => y.id === i.id); if (x.estoque !== null) x.estoque -= i.q; }); const o = { ...p, itens: it, numero: (d.pedidos[0]?.numero || 0) + 1, total: it.reduce((a, i) => a + i.preco * i.q, 0), status: 'novo', criado: new Date().toISOString() }; d.pedidos.unshift(o); salva(); return copia(o);
  },
  // ---- administrador ----
  async eu() { return Loja.demo ? { ok: sessionStorage.getItem('cre-adm') === '1' } : api('admin/eu'); },
  async entrar(senha) { if (Loja.demo) { sessionStorage.setItem('cre-adm', '1'); return; } return api('admin/entrar', { m: 'POST', corpo: { senha } }); },
  async sair() { if (Loja.demo) return sessionStorage.removeItem('cre-adm'); return api('admin/sair', { m: 'POST' }); },
  async tudo() { return Loja.demo ? copia(await demo()) : api('admin/tudo'); },
  async produto(id, m) { if (!Loja.demo) return api('admin/produtos/' + id, { m: 'PATCH', corpo: m }); const d = await demo(); Object.assign(d.produtos.find(p => p.id === id), m); salva(); },
  async novo(p) { if (!Loja.demo) return api('admin/produtos', { m: 'POST', corpo: p }); const d = await demo(), id = Math.max(0, ...d.produtos.map(x => x.id)) + 1; d.produtos.push({ foto: '', ...p, id }); salva(); return { id }; },
  async apagar(id) { if (!Loja.demo) return api('admin/produtos/' + id, { m: 'DELETE' }); const d = await demo(); d.produtos = d.produtos.filter(p => p.id !== id); salva(); },
  async foto(id, blob) { if (!Loja.demo) { const f = new FormData(); f.append('foto', blob, 'foto.jpg'); return api(`admin/produtos/${id}/foto`, { m: 'POST', corpo: f }); } const u = await new Promise((r, x) => { const l = new FileReader(); l.onload = () => r(l.result); l.onerror = x; l.readAsDataURL(blob); }); const d = await demo(), p = d.produtos.find(q => q.id === id), antes = p.foto; p.foto = u; try { salva(); } catch (e) { p.foto = antes; throw e; } },
  async loja(l) { if (!Loja.demo) return api('admin/loja', { m: 'PUT', corpo: l }); const d = await demo(); Object.assign(d.loja, l); salva(); },
  async situacao(n, status) { if (!Loja.demo) return api('admin/pedidos/' + n, { m: 'PATCH', corpo: { status } }); const d = await demo(), o = d.pedidos.find(p => p.numero === n); const s = status === 'cancelado' ? 1 : o.status === 'cancelado' ? -1 : 0; if (s) for (const i of o.itens) { const p = d.produtos.find(x => x.id === i.id); if (p && p.estoque !== null) p.estoque = Math.max(0, p.estoque + s * i.q); } o.status = status; salva(); },
  async senha(atual, nova) { if (Loja.demo) throw new Error('Na demonstração não há senha para trocar.'); return api('admin/senha', { m: 'POST', corpo: { atual, nova } }); },
  async zerar() { mem = null; try { localStorage.removeItem(CH); } catch { } },
};

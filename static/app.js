// Loja Crê Delícias: vitrine, sacola, monte seu copo e jogo.
import { Loja } from './dados.js';

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const real = c => (c / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
export const imagem = p => p.foto || `img/${String(p.m || 'copo2a').replace(/[^\w.:]/g, '').replace(':', '_')}.webp`;
export const DIAS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
const guarda = { le(k, d) { try { return JSON.parse(localStorage.getItem('cre-' + k)) ?? d; } catch { return d; } }, poe(k, v) { try { localStorage.setItem('cre-' + k, JSON.stringify(v)); } catch { } } };
const calmo = matchMedia('(prefers-reduced-motion:reduce)').matches;
let tRec; export function recado(t) { const r = $('#recado'); r.textContent = t; r.classList.add('v'); clearTimeout(tRec); tRec = setTimeout(() => r.classList.remove('v'), 2600); }
const zap = t => `https://wa.me/${String(E.loja.whatsapp).replace(/\D/g, '')}?text=${encodeURIComponent(t)}`;
const https = u => /^https:\/\//.test(u) ? u : '#';

export const E = { loja: {}, categorias: [], produtos: [] };
let sacola = guarda.le('sacola', {}), cat = 'tudo', tres;
const dispo = p => p.ativo && (p.estoque === null || p.estoque > 0);
const limite = p => p.estoque === null ? 99 : p.estoque;
const FUNDO = { ofertas: '#f07f9a', bolos: '#ffdf9e', compartilhar: '#f6c6d1', combos: '#f07f9a', fatias: '#ffdf9e', copos: '#f6c6d1', doces: '#ffdf9e', brownies: '#f07f9a', bombons: '#f6c6d1', docinhos: '#ffdf9e', natal: '#f07f9a' };
const fundo = p => FUNDO[p.cat] || '#f6c6d1';
const motor = () => tres ||= import('./doces3d.js').then(async m => { await document.fonts.load('40px Vibes').catch(() => { }); return m; });

// ---------- horário ----------
function agora() { const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: 'America/Campo_Grande', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date()).map(x => [x.type, x.value])); return { d: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(p.weekday), h: p.hour + ':' + p.minute }; }
function situacao() {
  const { d, h } = agora(), H = E.loja.horarios, x = H[d]; if (x && h >= x[0] && h < x[1]) return { ok: 1, t: 'Aberto agora', s: `até ${x[1]}` };
  for (let i = 0; i < 8; i++) { const k = (d + i) % 7, y = H[k]; if (y && (i || h < y[0])) return { ok: 0, t: 'Fechado agora', s: `abre ${i ? (i === 1 ? 'amanhã' : DIAS[k].toLowerCase()) : 'hoje'} às ${y[0]}` }; }
  return { ok: 0, t: 'Fechado', s: '' };
}

// ---------- vitrine ----------
export function pinta() {
  const L = E.loja, s = situacao();
  $('#f-aberto b').textContent = s.t; $('#f-aberto span').textContent = s.s; $('#f-prazo').textContent = L.prazo; $('#f-min').textContent = real(L.minimo);
  $('#aviso').hidden = !L.aviso; $('#aviso').textContent = L.aviso; $('#v-end').textContent = L.endereco; $('#v-tel').textContent = 'Telefone e WhatsApp: ' + L.telefone;
  $('#v-mapa').href = https(L.mapa); $('#v-insta').href = https(L.instagram); $('#v-ifood').href = https(L.ifood); $('#v-zap').href = zap('Olá! Vim pelo site da Crê Delícias.');
  const hoje = agora().d; $('#v-horas').innerHTML = [1, 2, 3, 4, 5, 6, 0].map(i => `<div class="${i === hoje ? 'hoje' : ''}"><dt>${DIAS[i]}</dt><dd>${L.horarios[i] ? esc(L.horarios[i].join(' às ')) : 'Fechado'}</dd></div>`).join('');
  $('#cats').innerHTML = [{ id: 'tudo', nome: 'Tudo' }, ...E.categorias.filter(c => E.produtos.some(p => p.ativo && p.cat === c.id))].map(c => `<button data-cat="${esc(c.id)}" aria-pressed="${c.id === cat}">${esc(c.nome)}</button>`).join('');
  grade(); contaSacola();
}
const limpo = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
function grade() {
  const q = limpo($('#busca').value.trim()), nomes = Object.fromEntries(E.categorias.map(c => [c.id, c.nome])), ordem = Object.fromEntries(E.categorias.map((c, i) => [c.id, i]));
  const l = E.produtos.filter(p => p.ativo && (cat === 'tudo' || p.cat === cat) && (!q || limpo(p.nome + ' ' + p.desc + ' ' + nomes[p.cat]).includes(q))).sort((a, b) => ordem[a.cat] - ordem[b.cat]);
  $('#grade').innerHTML = l.map((p, i) => {
    const d = dispo(p), larga = p.cat === 'ofertas' && cat === 'tudo' && !q && i === 0;
    return `<article class="card ${d ? '' : 'fim'} ${larga ? 'larga' : ''}" style="--f:${fundo(p)}">${!d ? '<span class="tag">Esgotado</span>' : p.estoque !== null && p.estoque <= 3 ? `<span class="tag">${p.estoque === 1 ? 'Última unidade' : 'Últimas ' + p.estoque}</span>` : p.cat === 'ofertas' ? '<span class="tag">Oferta do dia</span>' : ''}
<button class="foto" data-ver="${p.id}" aria-label="Ver ${esc(p.nome)} de perto"><img class="${p.foto ? 'real' : ''}" src="${esc(imagem(p))}" alt="" loading="lazy" width="480" height="480"></button>
<h3>${esc(p.nome)}</h3><span class="cat">${esc(nomes[p.cat])}</span><div class="pe"><span class="preco">${real(p.preco)}</span>${d ? `<button class="mais" data-add="${p.id}" aria-label="Colocar ${esc(p.nome)} na sacola">+</button>` : ''}</div></article>`;
  }).join('') || `<p class="nada">Nenhum doce com esse nome. Tente “ninho”, “maracujá” ou “chocolate”, ou toque em Tudo.</p>`;
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-cat],[data-ver],[data-add],[data-abre],[data-fecha]'); if (!b) return; const d = b.dataset;
  if (d.cat) { cat = d.cat; if (cat === 'tudo') $('#busca').value = ''; $$('#cats button').forEach(x => x.setAttribute('aria-pressed', x.dataset.cat === cat)); grade(); const y = $('#cats').offsetTop - 80; if (scrollY > y) scrollTo({ top: y }); }
  if (d.ver) verProduto(+d.ver); if (d.add) { poe(+d.add, 1); voa(b); } if (d.abre) abreSacola(); if ('fecha' in d) b.closest('dialog').close();
});
$$('dialog').forEach(d => d.addEventListener('click', e => { if (e.target === d) { const r = d.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) d.close(); } }));
$('#busca').addEventListener('input', () => { if (cat !== 'tudo') { cat = 'tudo'; $$('#cats button').forEach(x => x.setAttribute('aria-pressed', x.dataset.cat === cat)); } grade(); });
addEventListener('scroll', () => $('#topo').classList.toggle('solida', scrollY > 40 || !$('#admin').hidden), { passive: true });

function voa(b) { // o doce salta do card até a sacola
  if (calmo) return; const im = b.closest('.card')?.querySelector('img'), al = $$('[data-abre=sacola]').find(x => x.offsetParent); if (!im || !al) return;
  const a = im.getBoundingClientRect(), z = al.getBoundingClientRect(), c = im.cloneNode(); Object.assign(c.style, { position: 'fixed', left: a.left + 'px', top: a.top + 'px', width: a.width + 'px', height: a.height + 'px', zIndex: 40, pointerEvents: 'none' }); document.body.append(c);
  const dx = z.left + z.width / 2 - a.left - a.width / 2, dy = z.top + z.height / 2 - a.top - a.height / 2;
  c.animate([{ transform: 'none' }, { transform: `translate(${dx * .5}px,${dy * .5 - 120}px) scale(.55) rotate(160deg)`, offset: .55 }, { transform: `translate(${dx}px,${dy}px) scale(.06) rotate(360deg)` }], { duration: 650, easing: 'ease-in-out' }).onfinish = () => c.remove();
}

// ---------- produto em 3D ----------
let pAtual, pQ = 1, palcoP, em3d;
async function verProduto(id) {
  const p = pAtual = E.produtos.find(x => x.id === id); if (!p) return; pQ = 1;
  $('#p-nome').textContent = p.nome; $('#p-desc').textContent = p.desc; $('#p-palco').style.setProperty('--f', fundo(p));
  const im = $('#p-img'); im.src = imagem(p); im.alt = p.nome; im.className = p.foto ? 'real' : ''; im.style.opacity = 1; $('#c-prod').style.opacity = 0; $('#p-dica').hidden = true; $('#p-troca').hidden = !p.foto;
  em3d = !p.foto; $('#p-troca').textContent = 'Ver em 3D'; atualizaP(); $('#d-prod').showModal(); if (em3d) gira3d(p);
}
async function gira3d(p) {
  try {
    const m = await motor(); if (pAtual !== p || !$('#d-prod').open || !em3d) return;
    palcoP ||= new m.Palco($('#c-prod'), { elev: .42, folga: 1.24, gira: calmo ? 0 : .45 }).arrasta(); palcoP.ang = 0; palcoP.vel = calmo ? 0 : 2.5; palcoP.elev = .42; palcoP.ajusta(); palcoP.por(m.fazer(p.m)); palcoP.passo(0); palcoP.liga(); $('#c-prod').style.opacity = 1; $('#p-img').style.opacity = 0; $('#p-dica').hidden = false;
  } catch (e) { console.warn('3D indisponível', e); }
}
$('#p-troca').onclick = () => { em3d = !em3d; $('#p-troca').textContent = em3d ? 'Ver foto' : 'Ver em 3D'; if (em3d) gira3d(pAtual); else { palcoP?.desliga(); $('#c-prod').style.opacity = 0; $('#p-img').style.opacity = 1; $('#p-dica').hidden = true; } };
$('#d-prod').addEventListener('close', () => palcoP?.desliga());
function atualizaP() { const p = pAtual, d = dispo(p), resta = limite(p) - (sacola[p.id] || 0); pQ = Math.max(1, Math.min(pQ, Math.max(1, resta))); $('#p-q').textContent = pQ; $('#p-preco').textContent = real(p.preco * pQ); $('#p-est').textContent = !d ? 'Esgotado no momento' : resta <= 0 ? 'Todas as unidades já estão na sua sacola' : p.estoque !== null && p.estoque <= 3 ? `Restam ${p.estoque}` : 'Disponível'; $('#p-add').disabled = !d || resta <= 0; }
$('#p-menos').onclick = () => { pQ--; atualizaP(); }; $('#p-mais').onclick = () => { pQ++; atualizaP(); };
$('#p-add').onclick = () => { poe(pAtual.id, pQ); $('#d-prod').close(); };

// ---------- sacola ----------
function poe(id, n) {
  const p = E.produtos.find(x => x.id === id), tem = sacola[id] || 0, novo = Math.min(tem + n, limite(p)); if (n > 0 && novo === tem) return recado('Não há mais unidades disponíveis');
  if (novo <= 0) delete sacola[id]; else sacola[id] = novo; guarda.poe('sacola', sacola); contaSacola(); if (n > 0) recado('Na sacola: ' + p.nome);
}
const itens = () => Object.entries(sacola).map(([id, q]) => ({ p: E.produtos.find(x => x.id === +id), q })).filter(i => i.p && dispo(i.p)).map(i => ({ ...i, q: Math.min(i.q, limite(i.p)) }));
function contaSacola() { const n = itens().reduce((a, i) => a + i.q, 0); $$('[data-qtd]').forEach(b => { if (b.textContent !== String(n)) { b.textContent = n; b.classList.remove('pula'); void b.offsetWidth; b.classList.add('pula'); } }); }
function abreSacola() { pintaSacola(); if (!$('#d-sacola').open) $('#d-sacola').showModal(); }
let modo = guarda.le('modo', 'Entrega');
function resumo() { const l = itens(), sub = l.reduce((a, i) => a + i.p.preco * i.q, 0); return { l, sub }; }
function pintaSacola() {
  const { l, sub } = resumo(), c = $('#s-corpo'), L = E.loja, s = situacao(), g = guarda.le('campos', {});
  if (!l.length) { c.innerHTML = '<p>Ainda está vazia. Escolha um doce no cardápio e ele aparece aqui.</p><br><a class="bt forte" href="#cardapio" data-fecha>Ver cardápio</a>'; return; }
  c.innerHTML = `<div id="s-itens"></div><div class="tot" id="s-tot"></div>
<form id="s-form"><fieldset><legend>Como você quer receber?</legend><div class="opcoes" id="s-modo">${['Entrega', 'Retirada', 'Consumo no local'].map(m => `<button type="button" data-modo="${m}" aria-pressed="${m === modo}">${m}</button>`).join('')}</div></fieldset>
<label>Seu nome<input id="s-nome" data-g required maxlength="80" autocomplete="name"></label>
<label id="s-l-end" ${modo === 'Entrega' ? '' : 'hidden'}>Endereço completo<textarea id="s-end" data-g rows="2" maxlength="240" autocomplete="street-address" placeholder="Rua, número, bairro e referência"></textarea></label>
<label>Pagamento<select id="s-pag" data-g><option>Pix</option><option>Cartão de crédito</option><option>Cartão de débito</option><option>Dinheiro</option></select></label>
<label>Observações<textarea id="s-obs" data-g rows="2" maxlength="300" placeholder="Troco, horário, recadinho no bolo…"></textarea></label>
${s.ok ? '' : `<p class="nota">A loja está fechada e ${esc(s.s)}. Você pode enviar o pedido agora, e a resposta vem quando abrir.</p>`}
<p class="erro" id="s-erro" hidden></p><button class="bt forte" id="s-ir">Finalizar pedido</button></form>`;
  c.querySelectorAll('[data-g]').forEach(i => { if (g[i.id]) i.value = g[i.id]; }); pintaItens();
}
function pintaItens() {
  const { l, sub } = resumo(), L = E.loja, falta = L.minimo - sub; if (!l.length) return pintaSacola();
  $('#s-itens').innerHTML = l.map(({ p, q }) => `<div class="it"><img src="${esc(imagem(p))}" alt=""><p>${esc(p.nome)}<br><small>${real(p.preco * q)}</small></p><div class="qtd"><button data-m="${p.id}" aria-label="Tirar um ${esc(p.nome)}">−</button><output>${q}</output><button data-p="${p.id}" aria-label="Mais um ${esc(p.nome)}">+</button></div></div>`).join('');
  $('#s-tot').innerHTML = `<div class="g"><span>Total dos doces</span><span>${real(sub)}</span></div>${modo === 'Entrega' ? `<div><span>Entrega</span><span>de ${real(L.taxaMin)} a ${real(L.taxaMax)}</span></div><small>A taxa depende do endereço e é confirmada no WhatsApp.</small>` : ''}${falta > 0 ? `<p class="erro">Faltam ${real(falta)} para o pedido mínimo.</p>` : ''}`; $('#s-ir').disabled = falta > 0;
}
$('#s-corpo').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset; if (d.m) { poe(+d.m, -1); pintaItens(); } if (d.p) { poe(+d.p, 1); pintaItens(); } if (d.modo) { modo = d.modo; guarda.poe('modo', modo); $$('#s-modo button').forEach(x => x.setAttribute('aria-pressed', x === b)); $('#s-l-end').hidden = modo !== 'Entrega'; pintaItens(); } });
document.addEventListener('input', e => { if ('g' in e.target.dataset) { const g = guarda.le('campos', {}); g[e.target.id] = e.target.value; guarda.poe('campos', g); } });
$('#s-corpo').addEventListener('submit', async e => {
  e.preventDefault(); const er = $('#s-erro'), bt = $('#s-ir'); er.hidden = true;
  const ped = { nome: $('#s-nome').value.trim(), modo, endereco: modo === 'Entrega' ? $('#s-end').value.trim() : '', pagamento: $('#s-pag').value, obs: $('#s-obs').value.trim(), itens: itens().map(i => ({ id: i.p.id, q: i.q })) };
  if (modo === 'Entrega' && ped.endereco.length < 8) { er.textContent = 'Escreva o endereço com rua, número e bairro.'; er.hidden = false; $('#s-end').focus(); return; }
  bt.disabled = true; bt.textContent = 'Reservando seus doces…';
  try {
    const r = await Loja.pedir(ped); const txt = [`Olá, Crê Delícias! Fiz o pedido nº ${r.numero} pelo site.`, '', ...r.itens.map(i => `${i.q}x ${i.nome}: ${real(i.preco * i.q)}`), '', `Total dos doces: ${real(r.total)}`, `${modo}${modo === 'Entrega' ? ': ' + ped.endereco : ''}`, `Pagamento: ${ped.pagamento}`, `Nome: ${ped.nome}`, ped.obs && `Obs.: ${ped.obs}`].filter(x => x !== '' || true).filter(x => x !== false && x !== undefined).join('\n').trim();
    sacola = {}; guarda.poe('sacola', sacola); await recarrega();
    $('#s-corpo').innerHTML = `<p class="nota">Pedido nº ${esc(r.numero)} reservado. Falta só enviar para a loja confirmar.</p><p>Toque no botão, confira a mensagem e envie. A loja responde com o prazo${modo === 'Entrega' ? ' e a taxa de entrega' : ''}.</p><br><a class="bt forte" target="_blank" rel="noopener" href="${esc(zap(txt))}">Enviar pelo WhatsApp</a>${Loja.demo ? '<br><br><p>Esta é uma prévia: o botão abre o WhatsApp verdadeiro da loja. Só envie se for para valer.</p>' : ''}`;
  } catch (x) { er.textContent = x.message; er.hidden = false; bt.disabled = false; bt.textContent = 'Finalizar pedido'; await recarrega().catch(() => { }); pintaItens(); }
});

// ---------- festas ----------
$('#f-festa').addEventListener('submit', e => {
  e.preventDefault(); const [a, m, d] = $('#fe-data').value.split('-'); const t = `Olá, Crê Delícias! Quero um orçamento para festa.\n\nOcasião: ${$('#fe-ocasiao').value}\nData: ${d}/${m}/${a}\nPessoas: ${$('#fe-pessoas').value}\nO que eu quero: ${$('#fe-texto').value.trim() || 'gostaria de sugestões'}`;
  $('#fe-ok').hidden = false; $('#fe-ok').innerHTML = `Mensagem pronta. Confira e envie para a loja.<br><a class="bt forte" target="_blank" rel="noopener" href="${esc(zap(t))}">Enviar pelo WhatsApp</a>`;
});

// ---------- hero ----------
function calda() { const s = $('#calda'), w = s.clientWidth, h = s.clientHeight, n = Math.max(6, Math.round(w / 92)), u = w / n; let d = `M0 ${h}V${h * .55}`; for (let i = 0; i < n; i++) { const t = h * (.08 + .52 * Math.abs(Math.sin(i * 2.3 + .7))), x = i * u; d += `C${x + u * .22} ${h * .55} ${x + u * .12} ${t} ${x + u * .4} ${t}S${x + u * .62} ${h * .82} ${x + u * .8} ${h * .82}S${x + u * .92} ${h * .55} ${x + u} ${h * .55}`; } s.innerHTML = `<path fill="#45190d" d="${d}V${h}Z"/>`; }
const olhaCalda = new ResizeObserver(calda); olhaCalda.observe($('#calda'));
async function hero() {
  const m = await motor(), { THREE: T } = m, el = $('#inicio'), cv = $('#c-hero'), p = new m.Palco(cv, { elev: .2, folga: 1, gira: calmo ? 0 : .35, dpr: innerWidth < 800 ? 1.75 : 2 }).arrasta(), c = m.fazer('hero'); p.por(c); p.luz.shadow.camera.top = 8; p.luz.shadow.camera.updateProjectionMatrix();
  const U = c.userData, nomes = ['Brigadeiro 50% cacau', 'Morangos frescos', 'Brigadeiro de ninho', 'Brownie da casa', 'Mais ninho', 'Chantilly e morango'], partes = [...U.camadas, U.topo], R = $('#rotulos'); R.innerHTML = nomes.map(n => `<span>${n}</span>`).join('');
  let abre = 0, alvo = 0; const vm = U.vidro.material = U.vidro.material.clone(), sm = U.selo.material = U.selo.material.clone(); sm.alphaTest = 0; $('#abre').oninput = e => alvo = e.target.value / 100;
  // granulado com física simples
  const N = 260, im = new T.InstancedMesh(new T.CapsuleGeometry(.03, .15, 3, 8), new T.MeshPhysicalMaterial({ roughness: .35, clearcoat: .6 }), N), G = [], o = new T.Object3D(), cor = new T.Color(); const cores = ['#5a2814', '#ffffff', '#f07f9a', '#c81028', '#ffdf9e']; im.frustumCulled = false; im.castShadow = true;
  for (let i = 0; i < N; i++) { G.push({ p: new T.Vector3(0, -9, 0), v: new T.Vector3(), r: new T.Euler(), w: new T.Vector3(), t: 0 }); im.setColorAt(i, cor.set(cores[i % 5])); } p.cena.add(im); let prox = 0;
  const joga = (x, y, n = 34, z = .6) => { for (let i = 0; i < n; i++) { const g = G[prox = (prox + 1) % N]; g.p.set(x + (Math.random() - .5) * .3, y, z + (Math.random() - .5) * .3); g.v.set((Math.random() - .5) * 4.4, 2 + Math.random() * 4, (Math.random() - .5) * 3); g.w.set(Math.random() * 9, Math.random() * 9, 0); g.t = 6 + Math.random() * 2; } };
  let bx, by; cv.addEventListener('pointerdown', e => { bx = e.clientX; by = e.clientY; });
  const raio = new T.Raycaster(), pl = new T.Plane(new T.Vector3(0, 0, 1), -.6), onde = new T.Vector3();
  cv.addEventListener('pointerup', e => { if (Math.hypot(e.clientX - bx, e.clientY - by) > 8) return; const b = cv.getBoundingClientRect(); raio.setFromCamera(new T.Vector2((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2), p.cam); if (raio.ray.intersectPlane(pl, onde)) joga(onde.x, onde.y); });
  const v = new T.Vector3(); let lw;
  const formato = () => { if (lw === p.w + 'x' + p.h) return; lw = p.w + 'x' + p.h; const pe = p.w <= 820 || p.w <= p.h; p.zoom = pe ? .5 : .74; p.pe = pe; p.desloca = pe ? [0, -.035] : [-.2, -.02]; };
  p.onTick = dt => {
    formato(); abre += (alvo - abre) * Math.min(1, dt * 7); partes.forEach((q, i) => { q.position.y = q.userData.y + abre * i * .52; q.rotation.y = abre * i * .25; });
    vm.opacity = .13 * (1 - abre); U.vidro.visible = abre < .97; U.vidro.position.y = abre * -1; sm.opacity = 1 - Math.min(1, abre * 3); U.selo.visible = abre < .33;
    p.alvoC = { y: 1.95 + abre * 1.2, h: 1.95 + abre * 1.35, r: 1.0 }; p.camera(); const jw = p.w;
    [...R.children].forEach((s, i) => { const y = partes[i].position.y + (i === 5 ? .7 : .2); v.set(0, y, 0).project(p.cam); const lado = i % 2 ? 1 : -1, px = (v.x + 1) / 2 * jw, py = (1 - v.y) / 2 * p.h, d = p.pe ? jw * .155 : Math.min(150, jw * .1); s.style.opacity = Math.max(0, abre * 2 - 1); s.style.transform = p.pe ? `translate(${lado > 0 ? Math.min(px + d, jw - s.offsetWidth - 6) : Math.max(px - d - s.offsetWidth, 6)}px,${py}px)` : `translate(${lado > 0 ? Math.min(px + d, jw - s.offsetWidth - 10) : px - d - s.offsetWidth}px,${py}px)`; });
    G.forEach((g, i) => { if (g.t > 0) { g.t -= dt; g.v.y -= 11 * dt; g.p.addScaledVector(g.v, dt); g.r.x += g.w.x * dt; g.r.z += g.w.y * dt; if (g.p.y < .04 && g.v.y < 0) { g.p.y = .04; g.v.y *= -.32; g.v.x *= .6; g.v.z *= .6; g.w.multiplyScalar(.45); if (Math.abs(g.v.y) < .4) { g.v.set(0, 0, 0); g.w.set(0, 0, 0); g.r.x = Math.PI / 2; } } if (g.t <= 0) g.p.y = -9; } o.position.copy(g.p); o.rotation.copy(g.r); o.scale.setScalar(Math.min(1, Math.max(.001, g.t))); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); im.instanceMatrix.needsUpdate = true;
  };
  p.ajusta(); p.passo(0); el.classList.add('v3d'); visivel(el, p); if (!calmo) setTimeout(() => joga(0, 3.6, 90, .2), 500); return p;
}
const palcos = []; function visivel(el, p) { let v = false; const f = () => v && !document.hidden && $('#admin').hidden ? p.liga() : p.desliga(); const io = new IntersectionObserver(e => { v = e.at(-1).isIntersecting; f(); }); io.observe(el); document.addEventListener('visibilitychange', f); palcos.push(f); }

// ---------- monte seu copo ----------
const MC = { c: guarda.le('copo', []), t: 'chantilly', mini: false };
async function monte() {
  const m = await motor(), p = new m.Palco($('#c-monte'), { elev: .24, folga: 1.12, gira: calmo ? 0 : .4 }).arrasta(), g = new m.THREE.Group(); let quedas = [];
  MC.c = MC.c.filter(k => m.SABORES[k]).slice(0, 5);
  $('#sabores').innerHTML = Object.entries(m.SABORES).map(([k, s]) => `<button data-s="${k}"><i style="--c:${s.cor}"></i>${s.nome}</button>`).join('');
  $('#topos').innerHTML = Object.entries(m.TOPOS).map(([k, n]) => `<button data-t="${k}">${n}</button>`).join(''); $('#tams').innerHTML = '<button data-z="">300ml</button><button data-z="1">Mini, 150ml</button>';
  const monta = novo => {
    g.clear(); quedas = []; const h = .43; MC.c.forEach((k, i) => { const c = m.camadaCopo(k, i * h, h + .02); g.add(c); if (novo === 'tudo' || (novo === 'camada' && i === MC.c.length - 1)) quedas.push({ o: c, y: i * h, v: 0, q: 2.6 + (novo === 'tudo' ? i * 1.1 : 0) }); });
    if (MC.c.length === 5) { const t = m.topoCopo(MC.t); g.add(t); if (novo) quedas.push({ o: t, y: t.userData.y, v: 0, q: novo === 'tudo' ? 8 : novo === 'camada' ? 5 : 2 }); } const v = m.vidroCopo(); g.add(v); g.scale.set(1, MC.mini ? .74 : 1, 1); if (calmo) quedas = []; quedas.forEach(q => q.o.position.y = q.y + q.q);
    $('#m-conta').textContent = `${MC.c.length} de 5`; $('#m-vazio').hidden = MC.c.length > 0; $('#m-volta').disabled = !MC.c.length; $$('#sabores button').forEach(b => b.disabled = MC.c.length >= 5);
    $$('#topos button').forEach(b => b.setAttribute('aria-pressed', b.dataset.t === MC.t)); $$('#tams button').forEach(b => b.setAttribute('aria-pressed', !!b.dataset.z === MC.mini)); guarda.poe('copo', MC.c);
    const z = $('#m-zap'); z.setAttribute('aria-disabled', !MC.c.length); if (MC.c.length) z.href = zap(`Olá, Crê Delícias! Montei um copo no site e quero um orçamento.\n\nTamanho: ${MC.mini ? '150ml' : '300ml'}\nCamadas, de baixo para cima:\n${MC.c.map((k, i) => `${i + 1}. ${m.SABORES[k].nome}`).join('\n')}\nCobertura: ${m.TOPOS[MC.t]}`); else z.removeAttribute('href');
  };
  p.por(g); p.alvoC = { y: 1.75, h: 1.95, r: 1.05 }; p.onTick = dt => { quedas = quedas.filter(q => { q.v -= 16 * dt; q.o.position.y += q.v * dt; if (q.o.position.y <= q.y) { q.o.position.y = q.y; if (q.v > -2) { q.o.scale.y = 1; return false; } q.v *= -.24; } return true; }); p.camera(); };
  $('.monte-ops').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset; if (d.s && MC.c.length < 5) { MC.c.push(d.s); monta('camada'); } if (d.t) { MC.t = d.t; monta('topo'); if (MC.c.length < 5) recado('A cobertura entra depois da 5ª camada'); } if ('z' in d) { MC.mini = !!d.z; monta(); } if (b.id === 'm-volta') { MC.c.pop(); monta(); } if (b.id === 'm-sorte') { const k = Object.keys(m.SABORES), t = Object.keys(m.TOPOS), s = a => a[Math.random() * a.length | 0]; MC.c = []; while (MC.c.length < 5) { const x = s(k); if (x !== MC.c.at(-1)) MC.c.push(x); } MC.t = s(t); monta('tudo'); } });
  monta(); p.ajusta(); p.alvoC = { y: 1.75, h: 1.95, r: 1.05 }; p.passo(0); visivel($('#monte'), p);
}

// ---------- jogo ----------
function jogo() {
  const cv = $('#c-jogo'), x = cv.getContext('2d'), I = {}; ['sBrig', 'sNinho', 'sMorango', 'sPimenta'].forEach(k => { I[k] = new Image(); I[k].src = `img/${k}.webp`; }); let W, H, on = false, cx, alvo, L = [], pts, vidas, t, ult, prox, cheio, bolhas = [], tecla = 0; $('#j-rec').textContent = guarda.le('recorde', 0);
  const tam = () => { const b = cv.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); W = b.width; H = b.height; cv.width = W * d; cv.height = H * d; x.setTransform(d, 0, 0, d, 0, 0); cx ??= W / 2; if (!on) des(); }; const ro = new ResizeObserver(tam); ro.observe(cv);
  const hud = () => { $('#j-pts').textContent = pts; $('#j-vidas').innerHTML = '<img src="img/sMorango.webp" alt="vida">'.repeat(Math.max(0, vidas)); };
  function copo() { const w = 104, h = 116, y = H - h - 14; x.save(); x.translate(cx, y); x.rotate(Math.max(-.22, Math.min(.22, (alvo - cx) * .0025))); const f = Math.min(1, cheio / 40), n = 6; x.beginPath(); x.moveTo(-w / 2, 0); x.lineTo(-w * .36, h); x.lineTo(w * .36, h); x.lineTo(w / 2, 0); x.closePath(); x.save(); x.clip(); for (let i = 0; i < n; i++) { if (i / n > f) break; x.fillStyle = ['#5a2814', '#ffdf9e', '#c81028'][i % 3]; x.fillRect(-w / 2, h - (i + 1) * h / n, w, h / n + 1); } x.restore(); x.fillStyle = '#ffffff55'; x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 5; x.lineJoin = 'round'; x.stroke(); x.fillStyle = '#fff'; x.beginPath(); x.roundRect(-w / 2 - 7, -7, w + 14, 12, 6); x.fill(); x.restore(); }
  function des() { x.clearRect(0, 0, W, H); L.forEach(o => { x.save(); x.translate(o.x, o.y); x.rotate(o.a); x.drawImage(I[o.k], -o.s / 2, -o.s / 2, o.s, o.s); x.restore(); }); if (alvo === undefined) alvo = cx; copo(); x.textAlign = 'center'; x.font = '30px Bagel,sans-serif'; bolhas.forEach(b => { x.globalAlpha = Math.max(0, b.t); x.fillStyle = b.c; x.fillText(b.s, b.x, b.y); }); x.globalAlpha = 1; }
  function passo(n) {
    if (!on) return; const dt = Math.min(.04, (n - ult) / 1000); ult = n; t += dt; alvo = Math.max(52, Math.min(W - 52, alvo + tecla * 620 * dt)); cx += (alvo - cx) * Math.min(1, dt * 16); prox -= dt;
    if (prox <= 0) { const r = Math.random(), k = r < .5 ? 'sBrig' : r < .72 ? 'sNinho' : r < .8 ? 'sMorango' : 'sPimenta'; L.push({ k, x: 40 + Math.random() * (W - 80), y: -40, v: 170 + t * 6 + Math.random() * 90, a: 0, w: (Math.random() - .5) * 5, s: 78 }); prox = Math.max(.24, .85 - t * .012); }
    L = L.filter(o => { const y0 = o.y; o.y += o.v * dt; o.a += o.w * dt; const yb = H - 130; if (y0 < yb && o.y >= yb && Math.abs(o.x - cx) < 62) { const g = { sBrig: 1, sNinho: 2, sMorango: 5 }[o.k]; if (g) { pts += g; cheio++; bolhas.push({ x: o.x, y: yb - 12, t: 1, s: '+' + g, c: '#45190d' }); } else { vidas--; navigator.vibrate?.(120); bolhas.push({ x: o.x, y: yb - 12, t: 1, s: 'Ardeu!', c: '#c81028' }); } hud(); return false; } return o.y < H + 50; });
    bolhas = bolhas.filter(b => { b.t -= dt * 1.4; b.y -= 60 * dt; return b.t > 0; }); des();
    if (vidas <= 0) { on = false; const rec = guarda.le('recorde', 0), novo = pts > rec; if (novo) guarda.poe('recorde', pts); $('#j-rec').textContent = Math.max(rec, pts); $('#j-msg').textContent = novo ? `Novo recorde: ${pts} pontos!` : `Você fez ${pts} pontos`; $('#j-ir').textContent = 'Jogar de novo'; $('#j-capa').hidden = false; return; } requestAnimationFrame(passo);
  }
  $('#j-ir').onclick = () => { L = []; bolhas = []; pts = 0; vidas = 3; t = 0; prox = .3; cheio = 0; on = true; cx = alvo = W / 2; hud(); $('#j-capa').hidden = true; cv.focus({ preventScroll: true }); ult = performance.now(); requestAnimationFrame(passo); };
  const mv = e => { if (on) alvo = e.clientX - cv.getBoundingClientRect().left; }; cv.addEventListener('pointermove', mv); cv.addEventListener('pointerdown', mv);
  cv.addEventListener('keydown', e => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); tecla = e.key === 'ArrowLeft' ? -1 : 1; } }); cv.addEventListener('keyup', () => tecla = 0); cv.addEventListener('blur', () => tecla = 0);
}

// ---------- início ----------
export async function recarrega() { Object.assign(E, await Loja.carregar()); pinta(); }
async function rota() {
  const adm = location.hash === '#admin'; $('#site').hidden = adm; $('#admin').hidden = !adm; $('.barra').hidden = adm; $('.topo nav').hidden = adm; $('.topo .sacola').hidden = adm; $('#topo').classList.toggle('solida', adm || scrollY > 40); palcos.forEach(f => f());
  if (adm) { scrollTo(0, 0); (await import('./admin.js')).abrir($('#admin')); } else if (E.produtos.length) { recarrega().catch(() => { }); const a = location.hash.slice(1); if (a) document.getElementById(a)?.scrollIntoView(); }
}
addEventListener('hashchange', e => { const v = u => u.split('#')[1] === 'admin'; if (v(e.oldURL) || v(e.newURL)) rota(); });
$$('#f-festa [data-g]').forEach(i => { const g = guarda.le('campos', {}); if (g[i.id]) i.value = g[i.id]; }); $('#fe-data').min = new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
try { await recarrega(); } catch (e) { $('#grade').innerHTML = '<p class="nada">O cardápio não carregou. Verifique a internet e atualize a página.</p>'; }
rota(); jogo();
hero().then(monte).catch(e => { console.warn('3D indisponível neste aparelho', e); $('.monte').hidden = true; $('.hero-ctl').hidden = true; });

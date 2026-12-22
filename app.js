import { PRODUTOS, LOJA, CUPOM } from './dados.js';
import { montarProvador } from './provador.js';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const P = Object.fromEntries(PRODUTOS.map(p => [p.id, p]));
const guarda = { ler(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, por(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };
const nome = p => p.marca + ' ' + p.nome;
const link = t => 'https://wa.me/' + LOJA.whatsapp + '?text=' + encodeURIComponent(t);
const WA = $('.bt[data-wa] svg').outerHTML;
const botao = (t, msg, c = 'bt') => `<a class="${c}" target="_blank" rel="noopener" href="${link(msg)}">${c.includes('bt') ? WA : ''}${t}</a>`;
$$('[data-wa]').forEach(a => a.href = link(a.dataset.wa));
$('#mapa').href = LOJA.mapa;
function aviso(t) { $('.aviso')?.remove(); const d = document.createElement('div'); d.className = 'aviso'; d.setAttribute('role', 'status'); d.textContent = t; document.body.append(d); setTimeout(() => d.remove(), 2600); }

/* ---------- cartões ---------- */
const MAIS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>', OK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.500l4.500 4.500L19 7.500"/></svg>';
let sep = guarda.ler('kairos-sep', []).filter(i => P[i]).slice(0, 3);
const relogio = p => p.tipo === 'relogio' || p.tipo === 'smartwatch';
function card(p) {
  const on = sep.includes(p.id);
  return `<article class="card ${p.daLoja ? 'foto' : ''} ${relogio(p) ? 'relog' : ''}" data-id="${p.id}"><div class="fig"><button class="ft" type="button" data-ver aria-label="Ver ${nome(p)}">${p.fotos.map((f, i) => `<img src="${f}" alt="${i ? '' : nome(p) + ', ' + p.cor}" loading="lazy">`).join('')}</button>
  ${p.fotos.length > 1 ? `<div class="seg" role="group" aria-label="Ângulo da foto"><button type="button" data-ang="0" aria-pressed="true">Frente</button><button type="button" data-ang="1" aria-pressed="false">Lado</button></div>` : ''}
  <button class="fav" type="button" data-fav aria-pressed="${on}" aria-label="Separar ${nome(p)}">${on ? OK : MAIS}</button></div>
  <div class="tx"><span class="mc">${p.marca}</span><h3>${p.nome}</h3><span class="cr">${p.cor}${p.daLoja ? ' (foto da loja)' : ''}</span><div class="pe"><button class="lk" type="button" data-ver>Ver detalhes</button>${p.prova ? `<button class="lk" type="button" data-prova="${p.id}">Provar</button>` : ''}</div></div></article>`;
}
$('#t-nova').innerHTML = PRODUTOS.filter(p => !relogio(p)).slice(0, 12).map(card).join('');
$('#t-rel').innerHTML = ['t-diver', 's-gw3', 't-brilho', 't-carbon', 's-gw', 't-open', 'c-gm2100', 't-ceramic', 's-gwb', 't-racer'].map(i => card(P[i])).join('');

/* ---------- separar até 3 ---------- */
function pintar() {
  guarda.por('kairos-sep', sep);
  $('#abreSep b').textContent = sep.length; $('#abreSep').classList.toggle('tem', !!sep.length);
  $$('[data-fav]').forEach(b => { const on = sep.includes(b.closest('[data-id]').dataset.id); b.setAttribute('aria-pressed', on); b.innerHTML = on ? OK : MAIS; });
  $$('[data-fav2]').forEach(b => b.textContent = sep.includes(b.dataset.fav2) ? 'Tirar dos separados' : 'Separar para experimentar');
  const b = $('#bandeja'); b.hidden = !sep.length; document.body.classList.toggle('com-b', !!sep.length);
  if (!sep.length) return;
  const m = `Olá! Escolhi no site e quero experimentar na loja:\n\n${sep.map((i, n) => `${n + 1}. ${nome(P[i])} (${P[i].cor})`).join('\n')}\n\nVocês conseguem separar para mim?${guarda.ler('kairos-cupom', 0) === 2 ? '\nTenho o cupom ' + CUPOM.codigo + '.' : ''}`;
  b.innerHTML = [0, 1, 2].map(n => sep[n] ? `<div class="vg ok"><img src="${P[sep[n]].fotos[0]}" alt="${nome(P[sep[n]])}"><button type="button" data-tira="${sep[n]}" aria-label="Tirar ${nome(P[sep[n]])}">×</button></div>` : `<div class="vg">vazio</div>`).join('') +
    `<p>${sep.length === 3 ? 'Bandeja completa. Agora é só avisar a loja.' : `Escolha mais ${3 - sep.length} ou mande assim.`}</p>` + botao('Separar na loja', m);
}
function alternar(id) {
  if (sep.includes(id)) sep = sep.filter(x => x !== id);
  else if (sep.length >= 3) return aviso('São até 3 modelos. Tire um para trocar.');
  else { sep.push(id); surpresa(2); }
  pintar();
}
$('#abreSep').onclick = () => sep.length ? $('#bandeja a').focus() : aviso('Toque no + dos modelos que você gostar.');

/* ---------- ficha do modelo ---------- */
const ficha = $('#ficha');
const X = '<button class="x" type="button" data-fecha aria-label="Fechar">×</button>';
function abrir(id) {
  const p = P[id], g = p.tipo === 'grau';
  ficha.innerHTML = `${X}<div class="ficha" data-id="${id}"><div class="vis ${p.daLoja ? 'foto' : ''}"><img src="${p.fotos[0]}" alt="${nome(p)}" id="fimg">${p.fotos.length > 1 ? '<div class="seg" role="group" aria-label="Ângulo da foto"><button type="button" data-fang="0" aria-pressed="true">Frente</button><button type="button" data-fang="1" aria-pressed="false">Lado</button></div>' : ''}</div>
  <div class="inf"><span class="mc" style="color:var(--ouro);font-weight:600">${p.marca}</span><h2>${p.nome}</h2><p>${p.cor}</p><p class="pq">Preço e disponibilidade pelo WhatsApp.</p>
  <button class="bt" type="button" data-fav2="${id}"></button>${p.prova ? `<button class="bt linha" type="button" data-prova="${id}">Provar pela câmera</button>` : ''}
  ${botao('Perguntar o preço', `Olá! Vi no site o ${nome(p)} (${p.cor}). Vocês têm? Qual é o valor?`, 'bt linha')}
  <div class="acoes">${g ? `<a class="lk" href="#lentes">Montar com minha receita</a>` : ''}${p.tipo === 'sol' ? '<button class="lk" type="button" data-oque="pol">Tem polarizado? O que é?</button>' : ''}<button class="lk" type="button" data-share="${id}">Pedir opinião de um amigo</button></div></div></div>`;
  pintar(); ficha.open || ficha.showModal(); ficha.scrollTop = 0; surpresa(1);
}

/* ---------- cupom surpresa: só depois de interesse real ---------- */
let pontos = 0;
function surpresa(n) { pontos += n; if (pontos >= 3 && !guarda.ler('kairos-cupom', 0)) setTimeout(() => $('#presente').hidden = false, 700); }
$('#presente').onclick = () => {
  $('#presente').hidden = true; guarda.por('kairos-cupom', 2);
  $('#cupom').innerHTML = `${X}<div class="cp"><p>Você achou o cupom surpresa</p><big>${CUPOM.valor}</big><h3>de desconto na armação</h3><code>${CUPOM.codigo}</code><p class="pq">Mostre na loja ou mande agora. A equipe confirma as condições.</p>${botao('Usar meu cupom', `Olá! Ganhei o cupom ${CUPOM.codigo} (${CUPOM.valor}) no site. Quero usar! Quais são as condições?`)}</div>`;
  $('#cupom').showModal(); pintar();
};

/* ---------- lentes: efeitos ---------- */
const EF = {
  foto: { t: 'Fotossensível', h: 'Clara em casa, escura no sol.', p: 'Um óculos só para o dia inteiro. A luz do sol ativa a lente; ao entrar, ela volta a clarear em alguns minutos.', b: 'Para quem entra e sai do sol o tempo todo.', a: ['img/trans-claro.webp', 'img/trans-escuro.webp', 'Dentro de casa', 'No sol'], real: 1 },
  pol: { t: 'Polarizada', h: 'Corta o brilho da água e do asfalto.', p: 'A luz que bate em superfícies planas volta como um clarão. A lente polarizada bloqueia esse reflexo, e você enxerga cor e contraste.', b: 'Para dirigir, pescar e ir à praia.', a: ['img/praia.webp', 'img/praia.webp', 'Sem', 'Com polarizada'] },
  ar: { t: 'Antirreflexo', h: 'Menos reflexo na sua lente.', p: 'Sem ele, faróis e lâmpadas criam brilhos na lente. Com ele, você vê melhor à noite e as pessoas veem os seus olhos, inclusive nas fotos.', b: 'Para quase todo óculos de grau.', a: ['img/noite.webp', 'img/noite.webp', 'Sem', 'Com antirreflexo'] },
  azul: { t: 'Filtro azul', h: 'Um tom mais quente nas telas.', p: 'Filtra parte da luz azul-violeta e aquece um pouco as cores. É uma questão de conforto: os estudos ainda não mostram que ele reduza o cansaço da vista.', b: 'Para quem se sente melhor com a tela menos azulada.', a: ['img/mesa.webp', 'img/mesa.webp', 'Sem', 'Com filtro azul'] },
};
const antes = k => { const [a, b, x, y] = EF[k].a; return `<div class="ad ${k}" data-ad><div class="l e"><img src="${a}" alt=""></div><div class="l d"><img src="${b}" alt=""></div><i></i><input type="range" min="0" max="100" value="50" aria-label="Arraste para comparar: ${x} e ${y}"><span class="a1">${x}</span><span class="a2">${y}</span></div>`; };
const nota = k => EF[k].real ? 'Fotos do mesmo modelo com lente clara e lente escura.' : 'Efeito simulado sobre uma foto real.';
function efeito(k) {
  $('#tabs').innerHTML = Object.entries(EF).map(([i, e]) => `<button class="ch" type="button" data-ef="${i}" aria-pressed="${i === k}">${e.t}</button>`).join('');
  $('#efeito').innerHTML = `<div>${antes(k)}<p class="pq" style="margin-top:12px">${nota(k)}</p></div><div class="tx"><h3 style="font-size:32px">${EF[k].h}</h3><p>${EF[k].p}</p><p><b>${EF[k].b}</b></p>${botao('Quero essa lente', `Olá! Quero saber mais sobre lente ${EF[k].t.toLowerCase()}. Quais opções vocês têm?`)}</div>`;
}
efeito('foto');
function oque(k) { $('#oque').innerHTML = `${X}<div class="oq"><h2>${EF[k].t}</h2>${antes(k)}<p class="pq">${nota(k)}</p><p>${EF[k].p}</p><p><b>${EF[k].b}</b></p><div class="acoes">${botao('Perguntar na loja', `Olá! Quero saber quais modelos têm lente ${EF[k].t.toLowerCase()}.`)}</div></div>`; $('#oque').showModal(); }
document.addEventListener('input', e => { const a = e.target.closest('[data-ad]'); if (a) a.style.setProperty('--x', e.target.value + '%'); });

/* ---------- lentes: receita ---------- */
const usos = new Set();
const num = v => (v > 0 ? '+' : '') + v.toFixed(2).replace('.', ',');
function receita() {
  const v = i => parseFloat($('#' + i).value) || 0, olhos = ['od', 'oe'].map(o => ({ e: v(o + 'e'), c: v(o + 'c'), x: $('#' + o + 'x').value }));
  const add = v('add'), g = Math.max(...olhos.flatMap(o => [Math.abs(o.e), Math.abs(o.e + o.c)]));
  const L = [];
  if (!g && !add && !usos.size) { $('#sai').innerHTML = '<h3 style="font-size:28px">Sua sugestão aparece aqui</h3><p style="color:var(--cinza)">Preencha o grau como está na receita. Se não souber algum campo, deixe em 0,00.</p>'; return; }
  L.push(add ? ['Multifocal', 'Sua receita tem adição: uma lente só para longe, meia distância e perto. Também dá para fazer um par só de leitura.'] : ['Visão simples', 'Um grau só em toda a lente.']);
  L.push(usos.has('crianca') || usos.has('esporte') ? ['Policarbonato ou Trivex', 'Material mais resistente a impacto.' + (g > 4 ? ' Com esse grau, pergunte também pela espessura.' : '')] :
    g <= 2 ? ['Índice 1.50 ou 1.56', 'Com esse grau, a lente comum já costuma ficar fina.'] : g <= 4 ? ['Índice 1.60', 'Mais fina que a comum, bom equilíbrio para esse grau.'] : g <= 6 ? ['Índice 1.67', 'Deixa a borda visivelmente mais fina.'] : ['Índice 1.67 ou 1.74', 'As mais finas. Uma armação menor também ajuda muito.']);
  L.push(['Antirreflexo', usos.has('noite') ? 'Ajuda com faróis e lâmpadas à noite.' : 'Vale para quase todo óculos de grau.']);
  if (usos.has('telas')) L.push(['Filtro azul, se você quiser', 'É opcional e deixa a tela mais quente.']);
  if (usos.has('sol')) L.push(['Fotossensível', 'Transitions, PhotoFusion ou Sensity: escurecem no sol.']);
  if (usos.has('agua')) L.push(['Um par de sol polarizado com grau', 'Corta o brilho da água e do asfalto.']);
  if (usos.has('crianca')) L.push(['Miopia infantil', 'Se for miopia, pergunte ao oftalmologista sobre lentes próprias para crianças.']);
  const m = `Olá! Quero um orçamento de lentes.\n\nOD: ${num(olhos[0].e)} / ${num(olhos[0].c)} x ${olhos[0].x}\nOE: ${num(olhos[1].e)} / ${num(olhos[1].c)} x ${olhos[1].x}${add ? '\nAdição: ' + num(add) : ''}\n\nSugestão do site: ${L.map(l => l[0]).join(', ')}.`;
  $('#sai').innerHTML = `<h3 style="font-size:28px">Para começar a conversa</h3><ul>${L.map(l => `<li><b>${l[0]}</b><span>${l[1]}</span></li>`).join('')}</ul>${botao('Enviar para orçamento', m)}<p class="pq">É uma sugestão automática, não substitui a avaliação de um profissional. A equipe confere sua receita antes.</p>`;
}
$('#fr').addEventListener('change', receita); $('#fr').addEventListener('submit', e => e.preventDefault()); receita();

/* ---------- lentes: comparar ---------- */
const CMP = {
  gens: ['Transitions GEN S', 'Fotossensível', 'Totalmente clara', 'Escura. Leva cerca de 25 segundos', 'Tom leve', 'Menos de 2 minutos', '8 cores', 'Quem quer uma lente para tudo'],
  xtr: ['Transitions XTRActive', 'Fotossensível', 'Leve tom', 'Muito escura', 'Escurece mais que a GEN S', 'Mais lenta que a GEN S', '3 cores', 'Quem tem sensibilidade à luz ou dirige muito'],
  zeiss: ['ZEISS PhotoFusion X', 'Fotossensível', 'Clara', 'Escura', 'Pergunte na loja', 'Rápida, segundo a ZEISS', 'Várias, também com espelhado', 'Quem já prefere lentes ZEISS'],
  sen2: ['Hoya Sensity 2', 'Fotossensível', 'Clara', 'Escura, nível de óculos de sol', 'Pergunte na loja', 'Equilíbrio entre cor e rapidez', 'Pergunte na loja', 'Uso geral, no dia a dia'],
  send: ['Hoya Sensity Dark', 'Fotossensível', 'Leve tom', 'A mais escura da linha Sensity', 'Escurece atrás da maioria dos para-brisas', 'Pergunte na loja', 'Pergunte na loja', 'Quem é sensível à luz'],
  pol: ['Polarizada de sol', 'Solar', 'Sempre escura', 'Escura e sem o brilho refletido', 'Escura e sem o brilho do asfalto', 'Não clareia', 'Várias', 'Praia, pesca e estrada'],
  clara: ['Clara com antirreflexo', 'Incolor', 'Clara', 'Continua clara', 'Clara', 'Não muda', 'Sem cor', 'Quem usa óculos de sol separado'],
};
const LIN = ['Tipo', 'Dentro de casa', 'No sol', 'No carro', 'Para clarear', 'Cores', 'Indicada para'];
let cmp = ['gens', 'xtr', 'pol'];
function comparar() { $('#comp').innerHTML = `<table><thead><tr><th></th>${cmp.map((c, i) => `<th><select data-cmp="${i}" aria-label="Lente ${i + 1}">${Object.entries(CMP).map(([k, v]) => `<option value="${k}" ${k === c ? 'selected' : ''}>${v[0]}</option>`).join('')}</select></th>`).join('')}</tr></thead><tbody><tr class="so-cel"><th>Lente</th>${cmp.map(c => `<td><b>${CMP[c][0]}</b></td>`).join('')}</tr>${LIN.map((l, n) => `<tr><th>${l}</th>${cmp.map(c => `<td>${CMP[c][n + 1]}</td>`).join('')}</tr>`).join('')}</tbody></table>`; }
comparar(); $('#comp').addEventListener('change', e => { const i = e.target.dataset.cmp; cmp[i] = e.target.value; comparar(); $(`[data-cmp="${i}"]`).focus(); });

/* ---------- quiz ---------- */
const Q = [['O que você procura?', { grau: 'Óculos de grau', sol: 'Óculos de sol' }], ['Como é o seu rosto?', { redondo: 'Mais redondo', quadrado: 'Mais quadrado', oval: 'Oval', coracao: 'Queixo mais fino', nsei: 'Não sei' }], ['E o seu estilo?', { classico: 'Clássico', marcante: 'Marcante', discreto: 'Leve e discreto' }]];
let R = [];
function quiz() {
  const n = R.length;
  if (n < 3) { $('#q').innerHTML = `<p class="pq">Pergunta ${n + 1} de 3</p><h3>${Q[n][0]}</h3><div class="ops">${Object.entries(Q[n][1]).map(([k, t]) => `<button type="button" data-q="${k}">${t}</button>`).join('')}</div>`; return; }
  const [tipo, rosto, est] = R, forma = { redondo: ['quadrado', 'retangular'], quadrado: ['redondo', 'aviador'], oval: ['quadrado', 'aviador', 'redondo'], coracao: ['redondo', 'aviador'], nsei: ['quadrado', 'redondo'] }[rosto];
  const est3 = { classico: ['rb-wayfarer', 'rb-round', 'po0649', 'po3314', 'pg3355', 'pg3007', 'pg3281', 'pg3340'], marcante: ['dg-oversize', 'po3336', 'rb-blaze', 'ax4124su', 'po0052', 'pg0091', 'pg0054', 'pg3362', 'pg0204'], discreto: ['po1019', 'rb-round', 'po3286', 'rb-general', 'pg2488', 'pg5011', 'pg3318', 'pg3007', 'pg3160'] }[est];
  const T = PRODUTOS.filter(p => p.tipo === tipo).map(p => [p, (forma.includes(p.forma) ? 2 : 0) + (est3.includes(p.id) ? 3 : 0)]).sort((a, b) => b[1] - a[1]).slice(0, 3).map(x => x[0]);
  $('#q').innerHTML = `<h3>Comece por estes três</h3><div class="res">${T.map(p => `<button type="button" data-abre="${p.id}"><img src="${p.fotos[0]}" alt=""><b>${p.marca}</b>${p.nome}</button>`).join('')}</div><div class="acoes"><button class="bt" type="button" data-tres="${T.map(p => p.id)}">Separar os três</button><button class="lk" type="button" data-refaz>Refazer</button></div>`;
}
quiz();

/* ---------- catálogo ---------- */
const TIT = { oculos: ['Todos os óculos', 'De frente e de lado. Toque no + para separar até 3 e experimentar na loja.'], sol: ['Óculos de sol', 'Toque no + para separar até 3 e experimentar na loja.'], grau: ['Óculos de grau', 'Escolha a armação e monte a lente com a sua receita.'], relogios: ['Relógios', 'Clássicos, esportivos e smartwatches.'] };
let F = { v: 'oculos', marca: '', forma: '', sub: '' };
function catalogo() {
  const rel = F.v === 'relogios', base = PRODUTOS.filter(p => rel ? relogio(p) : F.v === 'oculos' ? !relogio(p) : p.tipo === F.v);
  $('#cat-h').textContent = TIT[F.v][0]; $('#cat-s').textContent = TIT[F.v][1];
  const L = base.filter(p => (!F.marca || p.marca === F.marca) && (!F.forma || p.forma === F.forma) && (!F.sub || (F.sub === 'prova' ? p.prova : p.tipo === F.sub)));
  const op = (a, t, s) => `<option value="">${t}</option>` + [...new Set(a)].filter(Boolean).sort().map(x => `<option ${x === s ? 'selected' : ''} value="${x}">${x[0].toUpperCase() + x.slice(1)}</option>`).join('');
  const chips = rel ? [['', 'Todos'], ['relogio', 'Relógios'], ['smartwatch', 'Smartwatches']] : [['oculos', 'Todos', 1], ['sol', 'De sol', 1], ['grau', 'De grau', 1]];
  $('#fil').innerHTML = chips.map(([k, t, v]) => `<button class="ch" type="button" ${v ? `data-vai="${k}"` : `data-sub="${k}"`} aria-pressed="${v ? F.v === k : F.sub === k}">${t}</button>`).join('') + (rel ? '' : `<button class="ch" type="button" data-sub="${F.sub === 'prova' ? '' : 'prova'}" aria-pressed="${F.sub === 'prova'}">Dá para provar</button>`) +
    `<select id="f-marca" aria-label="Marca">${op(base.map(p => p.marca), 'Todas as marcas', F.marca)}</select>` + (rel ? '' : `<select id="f-forma" aria-label="Formato">${op(base.map(p => p.forma), 'Todos os formatos', F.forma)}</select>`);
  $('#grade').innerHTML = L.map(card).join('') || `<div><h3>Nenhum modelo com esses filtros</h3><p style="margin:10px 0 18px">Conte o que você procura. A loja tem mais opções do que o site.</p>${botao('Descrever o que procuro', 'Olá! Procurei no site e não achei. Estou procurando um modelo assim: ')}</div>`;
}
$('#fil').addEventListener('change', e => { F[e.target.id.slice(2)] = e.target.value; catalogo(); });

/* ---------- navegação ---------- */
const prov = montarProvador($('#prov'), PRODUTOS.filter(p => p.prova), { link, WA, nome });
function rota() {
  const h = location.hash.slice(1) || 'inicio', cat = TIT[h], len = ['lentes', 'receita', 'comparar', 'oque-e'].includes(h);
  $$('dialog[open]').forEach(d => d.close());
  if (cat) { if (F.v !== h) F = { v: h, marca: '', forma: '', sub: '' }; catalogo(); }
  $('#v-home').hidden = !!cat || len; $('#v-cat').hidden = !cat; $('#v-lentes').hidden = !len;
  if (cat || len) prov.desligar();
  $$('.topo nav a').forEach(a => a.hash === '#' + h ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  const alvo = !cat && !['inicio', 'lentes'].includes(h) && document.getElementById(h);
  requestAnimationFrame(() => { alvo ? alvo.scrollIntoView() : scrollTo(0, 0); mov(); });
}
addEventListener('hashchange', rota);
const vai = h => location.hash === '#' + h ? rota() : location.hash = h;

document.addEventListener('click', e => {
  const t = s => e.target.closest(s); let b;
  if (b = t('[data-ang]')) { const c = b.closest('.card'); c.classList.toggle('lado', b.dataset.ang === '1'); $$('[data-ang]', c).forEach(x => x.setAttribute('aria-pressed', x === b)); }
  else if (b = t('[data-fang]')) { const p = P[b.closest('[data-id]').dataset.id]; $('#fimg').src = p.fotos[b.dataset.fang]; $$('[data-fang]').forEach(x => x.setAttribute('aria-pressed', x === b)); }
  else if (b = t('[data-fav]')) alternar(b.closest('[data-id]').dataset.id);
  else if (b = t('[data-fav2]')) { const antes = sep.length; alternar(b.dataset.fav2); if (sep.length > antes) { ficha.close(); aviso('Separado. Escolha até 3.'); } }
  else if (b = t('[data-tira]')) alternar(b.dataset.tira);
  else if (b = t('[data-prova]')) { prov.escolher(b.dataset.prova); ficha.open && ficha.close(); vai('provador'); }
  else if (b = t('[data-abre]')) abrir(b.dataset.abre);
  else if (b = t('[data-ver]')) abrir(b.closest('[data-id]').dataset.id);
  else if (b = t('[data-oque]')) oque(b.dataset.oque);
  else if (b = t('[data-ef]')) { efeito(b.dataset.ef); $(`[data-ef="${b.dataset.ef}"]`).focus(); }
  else if (b = t('[data-uso]')) { const u = b.dataset.uso; usos.has(u) ? usos.delete(u) : usos.add(u); b.setAttribute('aria-pressed', usos.has(u)); b.style.background = usos.has(u) ? '' : '#fff'; receita(); }
  else if (b = t('[data-q]')) { R.push(b.dataset.q); quiz(); }
  else if (t('[data-refaz]')) { R = []; quiz(); }
  else if (b = t('[data-tres]')) { sep = b.dataset.tres.split(','); surpresa(2); pintar(); aviso('Pronto, os três estão na sua bandeja.'); }
  else if (b = t('[data-vai]')) vai(b.dataset.vai);
  else if (b = t('[data-sub]')) { F.sub = b.dataset.sub; catalogo(); }
  else if (b = t('[data-rola]')) { const r = $('#' + b.dataset.rola); r.scrollBy({ left: b.dataset.d * (r.firstElementChild.offsetWidth + 20) * Math.max(1, Math.floor(r.clientWidth / 440)), behavior: 'smooth' }); }
  else if (b = t('[data-share]')) { const p = P[b.dataset.share]; const a = document.createElement('a'); a.href = 'https://wa.me/?text=' + encodeURIComponent(`O que você acha deste óculos? ${nome(p)} (${p.cor}).${p.fotos[0].startsWith('blob:') ? '' : ' ' + new URL(p.fotos[0], location.href)}`); a.target = '_blank'; a.rel = 'noopener'; a.click(); }
  else if (t('[data-fecha]') || e.target.matches('dialog')) e.target.closest('dialog').close();
});

/* ---------- movimento ao rolar ---------- */
const vivos = $$('[data-p]'), calmo = matchMedia('(prefers-reduced-motion:reduce)').matches; let pede = 0;
function mov() { pede = 0; if (calmo) return; for (const s of vivos) { const r = s.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) continue; const p = s.classList.contains('hero') ? -r.top / r.height : (innerHeight - r.top) / (innerHeight + r.height * .4); s.style.setProperty('--p', Math.max(0, Math.min(1, p)).toFixed(3)); } }
addEventListener('scroll', () => pede ||= requestAnimationFrame(mov), { passive: true }); addEventListener('resize', mov);

/* ---------- loja aberta agora ---------- */
(() => {
  const f = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: 'America/Sao_Paulo', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date()).map(x => [x.type, x.value]));
  const D = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], d = D.indexOf(f.weekday), m = +f.hour * 60 + +f.minute, N = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
  const ag = (LOJA.horas[d] || []).find(([a, b]) => m >= a && m < b), s = $('#st');
  if (ag) { s.classList.add('ab'); s.textContent = `Aberta agora, até as ${ag[1] / 60}h`; return; }
  for (let i = 0; i < 8; i++) { const p = (LOJA.horas[(d + i) % 7] || []).find(([a]) => i || a > m); if (p) { s.textContent = `Fechada agora. Abre ${i === 0 ? 'hoje' : i === 1 ? 'amanhã' : N[(d + i) % 7]} às ${p[0] / 60}h`; return; } }
})();
pintar(); rota();

// Funções usadas no navegador: WhatsApp com código de atendimento, favoritos,
// horário da loja e registro anônimo de eventos.
import loja from '../data/loja.json';

const SITE = typeof location !== 'undefined' ? location.origin : '';

// ---------- código de atendimento (KR) ----------
// Um código curto por visita. Vai no fim de cada mensagem para a equipe
// registrar no painel e separar clique, conversa e venda.
export function codigoKR() {
  try {
    let c = sessionStorage.getItem('kr');
    if (!c) { c = novoCodigo(); sessionStorage.setItem('kr', c); }
    return c;
  } catch { return novoCodigo(); }
}
// 6 caracteres (letras e números): mais de 2 bilhões de combinações, sem repetir na prática.
function novoCodigo() {
  const n = crypto.getRandomValues(new Uint32Array(2));
  return 'KR-' + (n[0].toString(36) + n[1].toString(36)).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6).padEnd(6, '0');
}

// ---------- WhatsApp ----------
export function linkProduto(p) { return SITE + '/produto/' + p.slug + '/'; }
export function nomeProduto(p) { return [p.marca === 'Exemplo' ? 'Exemplo' : p.marca, p.nome, p.cor && !/vários/i.test(p.cor) ? '– ' + p.cor : ''].filter(Boolean).join(' '); }

export function mensagem(fluxo, dados = {}) {
  const ref = ` (ref. ${codigoKR()})`;
  switch (fluxo) {
    case 'A': {
      const itens = (dados.produtos || []).map((p, i) => `${i + 1}. ${nomeProduto(p)} – ${linkProduto(p)}`).join('\n');
      return `Olá! Estava olhando o catálogo da loja e gostaria de reservar estes modelos para experimentar:\n\n${itens}\n\nGostaria de saber se estão disponíveis!${ref}`;
    }
    case 'B': return `Olá! Tenho interesse neste modelo: ${nomeProduto(dados.produto)} – ${linkProduto(dados.produto)}\nPoderiam me passar mais informações sobre disponibilidade, valores e condições de pagamento?${ref}`;
    case 'B2': return `Olá! Quero um orçamento deste modelo com lentes de grau: ${nomeProduto(dados.produto)} – ${linkProduto(dados.produto)}\nVou mandar a foto da minha receita.${ref}`;
    case 'C': return `Olá! Preciso de assistência técnica com meus óculos${dados.servico ? ': ' + dados.servico : ''}. Posso levar na loja?${ref}`;
    case 'D': return `Olá! Tenho uma dúvida sobre ${dados.assunto || 'a loja'}.${ref}\n\nMinha dúvida: `;
    case 'receita': return `Olá! Quero fazer óculos de grau e vou mandar a foto da minha receita para um orçamento.${ref}`;
    case 'visita': return `Olá! Quero passar na loja para ver armações. Qual o melhor horário?${ref}`;
    case 'servico': return `Olá! Quero saber mais sobre ${dados.servico || 'os serviços da loja'}.${ref}`;
    case 'E': return dados.produto
      ? `Olá! Estou em dúvida se este modelo combina comigo: ${nomeProduto(dados.produto)} – ${linkProduto(dados.produto)}\nPosso mandar uma selfie para vocês me ajudarem?${ref}`
      : `Olá! Não sei qual modelo combina comigo.${dados.tipo ? ' Procuro ' + dados.tipo + '.' : ''} Posso mandar uma selfie para vocês me ajudarem?${ref}`;
    case 'avise': return `Olá! Quero ser avisado quando chegar este modelo ou um parecido: ${nomeProduto(dados.produto)} – ${linkProduto(dados.produto)}${ref}`;
    case 'promo': return `Olá! Quero saber das próximas promoções da loja.${ref}`;
    default: return `Olá! Vim pelo site da Ótica Kairós.${ref}`;
  }
}

export function abrirWhatsApp(fluxo, dados = {}) {
  const texto = mensagem(fluxo, dados);
  evento('whatsapp', { fluxo, produto: dados.produto?.slug || (dados.produtos || []).map(p => p.slug).join(',') || null });
  const url = 'https://wa.me/' + loja.whatsapp + '?text=' + encodeURIComponent(texto);
  window.open(url, '_blank', 'noopener');
}

// ---------- favoritos (só no aparelho do visitante) ----------
export const MAX_FAV = 3;
const ouvintes = new Set();
export function favoritos() { try { return JSON.parse(localStorage.getItem('fav') || '[]'); } catch { return []; } }
function salvar(l) { try { localStorage.setItem('fav', JSON.stringify(l)); } catch {} ouvintes.forEach(f => f(l)); }
// tira da lista produtos que saíram do catálogo (ou mudaram de endereço)
export function limparFavoritos(validos) { const l = favoritos(); const v = l.filter(s => validos.includes(s)); if (v.length !== l.length) salvar(v); }
export function ehFavorito(slug) { return favoritos().includes(slug); }
export function aoMudarFavoritos(f) { ouvintes.add(f); }
// devolve 'adicionado' | 'removido' | 'cheio'
export function alternarFavorito(slug) {
  const l = favoritos();
  if (l.includes(slug)) { salvar(l.filter(s => s !== slug)); return 'removido'; }
  if (l.length >= MAX_FAV) return 'cheio';
  salvar([...l, slug]); evento('favorito', { produto: slug }); return 'adicionado';
}
export function trocarFavorito(sai, entra) { salvar(favoritos().map(s => (s === sai ? entra : s))); evento('favorito', { produto: entra }); }
export function removerFavorito(slug) { salvar(favoritos().filter(s => s !== slug)); }

// ---------- horário da loja (fuso de Brasília) ----------
function agoraSP() {
  const p = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Sao_Paulo', weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(new Date());
  const g = t => p.find(x => x.type === t)?.value;
  const dia = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(g('weekday'));
  return { dia, min: (Number(g('hour')) % 24) * 60 + Number(g('minute')) };
}
const emMin = h => { const [a, b] = h.split(':').map(Number); return a * 60 + b; };
const periodosDoDia = d => loja.horarios.find(h => h.diasSemana.includes(d))?.periodos || [];
export function lojaAberta() { const { dia, min } = agoraSP(); return periodosDoDia(dia).some(([a, b]) => min >= emMin(a) && min < emMin(b)); }
export function proximaAbertura() {
  const { dia, min } = agoraSP();
  const nomes = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
  for (let i = 0; i < 8; i++) {
    const d = (dia + i) % 7;
    for (const [a] of periodosDoDia(d)) {
      if (i > 0 || emMin(a) > min) return (i === 0 ? 'hoje' : i === 1 ? 'amanhã' : nomes[d]) + ' às ' + a.replace(/^0/, '').replace(':00', 'h');
    }
  }
  return '';
}

// ---------- eventos anônimos ----------
// Vão para /api/evento. Sem dados pessoais. Se o banco ainda não estiver ligado, nada acontece.
export function evento(tipo, extra = {}) {
  try {
    let r = null; try { r = document.referrer ? new URL(document.referrer).host : null; } catch {}
    const origem = new URLSearchParams(location.search).get('utm_source') || (r && r !== location.host ? r : null);
    const corpo = JSON.stringify({ tipo, pagina: location.pathname, ref: codigoKR(), origem, ...extra });
    navigator.sendBeacon?.('/api/evento', new Blob([corpo], { type: 'application/json' }));
  } catch {}
}

// ---------- compartilhar ----------
export async function compartilhar(titulo, url) {
  try {
    if (navigator.share) { await navigator.share({ title: titulo, url }); return 'ok'; }
  } catch (e) { if (e?.name === 'AbortError') return 'cancelado'; }
  try { await navigator.clipboard.writeText(url); return 'copiado'; } catch { return 'erro'; }
}

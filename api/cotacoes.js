// Cotações da aba Cotações (lista de ativos). Cripto não passa por aqui: o app lê direto da OKX.
// - Ações, índices e câmbio dos EUA: cotação pública da CNBC (a mesma dos quadros do site deles), sem chave, num pedido só.
// - Ações e índices da B3: cotação pública do site da B3 (cotacao.b3.com.br), sem chave, com o atraso que a própria B3 aplica.
// Esta função só repassa os dados, porque esses serviços não aceitam chamadas feitas direto do navegador de outro site.
// GET /api/cotacoes.js?u=NVDA,.SPX,EUR%3D&b=WEGE3,SMLL
// Resposta: {t, q: {SIMBOLO: {p, pc, ch, tm, nome, atraso, mkt, ext: {p, ch, tm, tipo} | null}}, erros: {SIMBOLO: texto}}
//   p = último preço, pc = fechamento anterior, ch = variação % do dia, tm = horário da cotação (ms), mkt = 'aberto' | 'pre' | 'pos' | 'fechado'

const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15';
const RE_U = /^\.?[A-Z][A-Z0-9.\-]{0,11}=?$/, RE_B = /^[A-Z0-9]{4,6}$/;

async function pega(url, ms = 8000) {
  const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), ms);
  try {
    const r = await fetch(url, {headers: {'User-Agent': UA, Accept: 'application/json'}, signal: ctl.signal});
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return await r.json();
  } finally { clearTimeout(to); }
}
const n = v => { if (v == null) return null; const x = parseFloat(String(v).replace(/,/g, '').replace('%', '')); return isFinite(x) ? x : null; };
// "2026-12-02T11:40:53.472-0500" -> ms
const tempo = s => { if (!s) return null; const t = Date.parse(String(s).replace(/([+-]\d{2})(\d{2})$/, '$1:$2')); return isFinite(t) ? t : null; };
const MKT = {REG_MKT: 'aberto', PRE_MKT: 'pre', POST_MKT: 'pos'};

async function cnbc(syms, q, erros) {
  if (!syms.length) return;
  const url = 'https://quote.cnbc.com/quote-html-webservice/restQuote/symbolType/symbol?symbols=' + encodeURIComponent(syms.join('|')) +
    '&requestMethod=itv&noform=1&partnerId=2&fund=1&exthrs=1&output=json&events=1';
  let lista;
  try { const j = await pega(url); lista = j && j.FormattedQuoteResult && j.FormattedQuoteResult.FormattedQuote; if (!Array.isArray(lista)) throw new Error('sem dados'); }
  catch (e) { syms.forEach(s => { erros[s] = 'cnbc: ' + (e && e.message || e); }); return; }
  const vistos = new Set();
  lista.forEach(x => {
    const s = String(x.symbol || '').toUpperCase(); if (!syms.includes(s)) return; vistos.add(s);
    const p = n(x.last), pc = n(x.previous_day_closing);
    if (!(p > 0) || String(x.code) !== '0') { erros[s] = 'cnbc: sem cotação'; return; }
    let ch = n(x.change_pct); if (ch == null && pc > 0) ch = (p / pc - 1) * 100;
    const ex = x.ExtendedMktQuote, exP = ex && n(ex.last);
    q[s] = {p, pc, ch, tm: tempo(x.last_time), nome: x.onAirName || x.altName || x.name || s, atraso: String(x.realTime) !== 'true',
      mkt: MKT[x.curmktstatus] || 'fechado',
      ext: exP > 0 && ex.type && ex.type !== 'REG_MKT' ? {p: exP, ch: n(ex.change_pct), tm: tempo(ex.last_time), tipo: MKT[ex.type] || ex.type} : null, fonte: 'cnbc'};
  });
  syms.forEach(s => { if (!vistos.has(s) && !erros[s]) erros[s] = 'cnbc: não encontrado'; });
}

// horário da B3 (São Paulo, sem horário de verão) "2026-12-02 13:40:53" -> ms
// esse horário é o da resposta; a cotação pública da B3 vem com 15 minutos de atraso, então o horário da cotação é 15 minutos antes
const tempoB3 = s => { const m = /^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2}):(\d{2})/.exec(String(s || '')); return m ? Date.UTC(+m[1], m[2] - 1, +m[3], +m[4] + 3, +m[5], +m[6]) : null; };
async function b3(sym, q, erros) {
  try {
    const j = await pega('https://cotacao.b3.com.br/mds/api/v1/instrumentQuotation/' + encodeURIComponent(sym));
    const tr = j && Array.isArray(j.Trad) && j.Trad[0], c = tr && tr.scty && tr.scty.SctyQtn;
    const p = c && n(c.curPrc); if (!(p > 0)) throw new Error('sem cotação');
    const ch = n(c.prcFlcn);
    q['B3:' + sym] = {p, pc: ch != null ? p / (1 + ch / 100) : null, ch, tm: (t => t && t - 15 * 60000)(tempoB3(j.Msg && j.Msg.dtTm)), nome: (tr.scty.desc || sym).trim(), atraso: true, mkt: null, ext: null, fonte: 'b3'};
  } catch (e) { erros['B3:' + sym] = 'b3: ' + (e && e.message || e); }
}

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  const lista = k => [...new Set(String((req.query && req.query[k]) || '').toUpperCase().split(',').map(s => s.trim()).filter(Boolean))];
  const u = lista('u').filter(s => RE_U.test(s)).slice(0, 40), b = lista('b').filter(s => RE_B.test(s)).slice(0, 20);
  if (!u.length && !b.length) { res.statusCode = 400; return res.end(JSON.stringify({erro: 'nenhum símbolo válido'})); }
  const q = {}, erros = {};
  await Promise.all([cnbc(u, q, erros), ...b.map(s => b3(s, q, erros))]);
  res.setHeader('Cache-Control', 'public, max-age=15');
  res.setHeader('Vercel-CDN-Cache-Control', 'public, s-maxage=20, stale-while-revalidate=120');
  res.statusCode = Object.keys(q).length ? 200 : 502;
  res.end(JSON.stringify({t: Date.now(), q, erros}));
};

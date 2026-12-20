// Cotações da aba Cotações (lista de ativos). Cripto não passa por aqui: o app lê direto da OKX.
// - Ações, índices e câmbio dos EUA: cotação pública da CNBC (a mesma dos quadros do site deles), sem chave, num pedido só.
// - Ações e índices da B3: cotação pública do site da B3 (cotacao.b3.com.br), sem chave, com o atraso que a própria B3 aplica.
// Esta função só repassa os dados, porque esses serviços não aceitam chamadas feitas direto do navegador de outro site.
// GET /api/cotacoes.js?u=NVDA,.SPX,EUR%3D&b=WEGE3,SMLL
// Resposta: {t, q: {SIMBOLO: {p, pc, ch, tm, nome, atraso, mkt, ext: {p, ch, tm, tipo} | null}}, erros: {SIMBOLO: texto}}
//   p = último preço, pc = fechamento anterior, ch = variação % do dia, tm = horário da cotação (ms), mkt = 'aberto' | 'pre' | 'pos' | 'fechado'
// v203 — ficha da ação:
// GET ?u=NVDA&f=1  também devolve q.NVDA.fund = os números da CNBC (fund=1) que existirem (WEGE3 vai como WEGE3-BR). Sem f=1 a resposta não muda.
//   Conferido em 16/12: pe, fpe, eps, feps, dividendyield (%), dividend, beta, mktcapView ('2.861T'), yrhiprice/yrloprice (com vírgula de milhar), yrhidate/yrlodate,
//   ROETTM (%), NETPROFTTM (margem líquida %), DEBTEQTYQ (dívida/patrimônio em %: 12,14% = 0,12×), GROSMGNTTM (%), currencyCode. WEGE3-BR vem sem fpe/feps; MSTR sem dividendo.
// Desdobramentos: fator = fechamento não ajustado ÷ ajustado da CNBC na data de entrega do balanço (NVDA: 40 até jul/2021, 10 até jun/2024).
// GET ?q=busca&s=texto  v235: busca de símbolo (ver buscaSimbolo, mais abaixo)
// GET ?q=plh&s=NVDA (&dbg=1 mostra o lucro de 12 meses de cada trimestre)  P/L normal da ação pela SEC (lucro por ação diluído dos balanços) e fechamentos mensais da CNBC (ajustados):
//   {s, med, p25, p75, n, epsTTM, ult: {fim, entregue}, fonte} ou {s, sem: motivo}. Cache de 24 h.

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

// campos de fundamentos da CNBC (fund=1). Guardados como vêm; a ficha interpreta. Campo ausente fica fora.
const FUND = ['pe', 'fpe', 'eps', 'feps', 'dividendyield', 'dividend', 'beta', 'mktcapView', 'yrhiprice', 'yrloprice', 'yrhidate', 'yrlodate', 'ROETTM', 'NETPROFTTM', 'DEBTEQTYQ', 'GROSMGNTTM', 'currencyCode'];
const fundDe = x => { const o = {}; FUND.forEach(k => { const v = x[k]; if (v != null && String(v).trim() !== '' && !/^(-|--|N\/A|NA)$/i.test(String(v).trim())) o[k] = String(v).trim(); }); return Object.keys(o).length ? o : null; };

async function cnbc(syms, q, erros, comFund) {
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
    if (comFund) q[s].fund = fundDe(x);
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

// ---- v203: P/L normal da ação (SEC + fechamentos mensais da CNBC) ----
// A SEC pede um User-Agent que identifique o app. Sem e-mail no código (repositório público): se ela exigir contato,
// pôr na variável de ambiente SEC_UA do Vercel (ex.: "BitcoinHoje nome@dominio").
const SEC_UA = process.env.SEC_UA || 'BitcoinHoje/1.0 (app pessoal; github.com/difaffonso/bitcoin-hoje)';
async function sec(url, ms = 12000) {
  const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), ms);
  try {
    const r = await fetch(url, {headers: {'User-Agent': SEC_UA, Accept: 'application/json'}, signal: ctl.signal});
    if (!r.ok) throw new Error('sec HTTP ' + r.status);
    return await r.json();
  } finally { clearTimeout(to); }
}
let CIKS = null, CIKS_T = 0;
async function cikDe(s) {
  if (!CIKS || Date.now() - CIKS_T > 864e5) {
    const j = await sec('https://www.sec.gov/files/company_tickers.json'), m = {};
    Object.values(j || {}).forEach(x => { if (x && x.ticker) m[String(x.ticker).toUpperCase()] = x.cik_str; });
    CIKS = m; CIKS_T = Date.now();
  }
  const c = CIKS[s] || CIKS[s.replace('.', '-')];
  return c ? String(c).padStart(10, '0') : null;
}
const DIA = 864e5, dt = d => Date.parse(d + 'T00:00:00Z'), dias = (a, b) => (dt(b) - dt(a)) / DIA;
// Lucro por ação de cada trimestre em unidades de hoje (desdobramentos ajustados) e a data em que ficou conhecido.
function trimestres(fatos, fatorEm) {
  const xs = fatos.filter(x => x && x.start && x.end && x.filed && isFinite(x.val) && /^10-[QK]/.test(x.form || ''));
  // 1) desdobramentos: cada entrega (accn) ganha um fator, do mais novo para o mais antigo, comparando períodos repetidos
  const porAccn = new Map(); xs.forEach(x => { if (!porAccn.has(x.accn)) porAccn.set(x.accn, {filed: x.filed, l: []}); porAccn.get(x.accn).l.push(x); });
  const entregas = [...porAccn.values()].sort((a, b) => b.filed.localeCompare(a.filed));
  const cur = new Map(); // "início|fim" -> valor em unidades de hoje
  entregas.forEach(e => {
    const rs = e.l.map(x => { const c = cur.get(x.start + '|' + x.end); return c && x.val && Math.sign(c) === Math.sign(x.val) ? x.val / c : null; }).filter(r => r > 0).sort((a, b) => a - b);
    let f = 1; const fp = fatorEm && fatorEm(e.filed);
    if (fp) f = fp;
    else if (rs.length) { const md = rs[Math.floor(rs.length / 2)], k = Math.round(md); if (k >= 2 && Math.abs(md / k - 1) < 0.04) f = k; else { const k2 = Math.round(1 / md); if (k2 >= 2 && Math.abs(md * k2 - 1) < 0.04) f = 1 / k2; } }
    e.f = f;
    e.l.forEach(x => { const id = x.start + '|' + x.end; if (!cur.has(id)) cur.set(id, x.val / f); });
  });
  // primeira entrega de cada período (quando ficou conhecido), valor em unidades de hoje
  const per = new Map();
  xs.forEach(x => { const id = x.start + '|' + x.end, o = per.get(id); if (!o || x.filed < o.filed) per.set(id, {start: x.start, end: x.end, filed: x.filed, v: cur.get(id), d: dias(x.start, x.end)}); });
  const ps = [...per.values()];
  // 2) trimestres: diretos (80–100 dias) ou diferença de acumulados do mesmo início (6, 9 e 12 meses)
  const tri = new Map(); // fim -> {fim, v, filed}
  ps.filter(p => p.d >= 80 && p.d <= 100).forEach(p => tri.set(p.end, {fim: p.end, v: p.v, filed: p.filed}));
  const porIni = new Map(); ps.forEach(p => { if (!porIni.has(p.start)) porIni.set(p.start, []); porIni.get(p.start).push(p); });
  porIni.forEach(l => {
    l.sort((a, b) => a.end.localeCompare(b.end));
    for (let i = 1; i < l.length; i++) {
      const a = l[i - 1], b = l[i], g = dias(a.end, b.end);
      if (!(g >= 80 && g <= 100 && b.d <= 380)) continue;
      const fl = b.filed > a.filed ? b.filed : a.filed, o = tri.get(b.end);
      if (!o) tri.set(b.end, {fim: b.end, v: b.v - a.v, filed: fl}); else if (fl < o.filed) o.filed = fl; // conhecido desde o acumulado
    }
  });
  // 4º trimestre = ano − 3 trimestres (quando o ano não vem acumulado com o mesmo início dos trimestres)
  ps.filter(p => p.d >= 350 && p.d <= 380).forEach(p => {
    const q = [...tri.values()].filter(t => t.fim > p.start && t.fim < p.end), o = tri.get(p.end);
    if (o) { if (p.filed < o.filed) o.filed = p.filed; return; }
    if (q.length === 3) tri.set(p.end, {fim: p.end, v: p.v - q.reduce((s, t) => s + t.v, 0), filed: p.filed});
  });
  return [...tri.values()].sort((a, b) => a.fim.localeCompare(b.fim));
}
// lucro de 12 meses: 4 trimestres seguidos; vale a partir da entrega do último
function ttm(tri) {
  const o = [];
  for (let i = 3; i < tri.length; i++) {
    const q = tri.slice(i - 3, i + 1); let ok = true;
    for (let k = 1; k < 4; k++) { const g = dias(q[k - 1].fim, q[k].fim); if (g < 80 || g > 100) ok = false; }
    if (ok) o.push({fim: q[3].fim, eps: q.reduce((s, t) => s + t.v, 0), desde: q.map(t => t.filed).sort().pop()});
  }
  return o;
}
// velas diárias da CNBC (fechamento), 'adjusted' (desdobramentos ajustados) ou 'unadjusted' (como era no dia), ~7 anos
async function diarias(s, modo) {
  const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 10000), agora = new Date();
  const ini = new Date(Date.UTC(agora.getUTCFullYear() - 7, agora.getUTCMonth(), 1)).toISOString().slice(0, 10).replace(/-/g, '') + '000000';
  const fim = agora.toISOString().slice(0, 10).replace(/-/g, '') + '235959';
  try {
    const r = await fetch(`https://ts-api.cnbc.com/harmony/app/bars/${encodeURIComponent(s)}/1D/${ini}/${fim}/${modo}/EST5EDT.json`, {headers: {'User-Agent': UA, Accept: 'application/json'}, signal: ctl.signal});
    if (!r.ok) throw new Error('cnbc velas ' + r.status);
    const j = await r.json(), b = j && j.barData && j.barData.priceBars; if (!Array.isArray(b)) throw new Error('cnbc velas sem dados');
    return b.map(x => ({t: String(x.tradeTime), c: +x.close})).filter(x => /^\d{8}/.test(x.t) && x.c > 0)
      .map(x => ({d: x.t.slice(0, 4) + '-' + x.t.slice(4, 6) + '-' + x.t.slice(6, 8), c: x.c})).sort((a, b) => a.d.localeCompare(b.d));
  } finally { clearTimeout(to); }
}
const mensais = D => { // último fechamento de cada mês fechado
  const m = new Map(), mesHoje = new Date().toISOString().slice(0, 7);
  D.forEach(x => { const k = x.d.slice(0, 7); if (k !== mesHoje) m.set(k, x); });
  return [...m.values()];
};
// fator de desdobramento desde a data d: fechamento como era ÷ ajustado (arredondado a um desdobramento: 2, 3, 4, 10, 1,5…)
function fatorDe(A, U) {
  const mu = new Map(U.map(x => [x.d, x.c]));
  const pares = A.filter(x => mu.has(x.d)).map(x => ({d: x.d, r: mu.get(x.d) / x.c}));
  return d => { let lo = 0, hi = pares.length - 1, k = -1; while (lo <= hi) { const m = (lo + hi) >> 1; if (pares[m].d <= d) { k = m; lo = m + 1; } else hi = m - 1; }
    if (k < 0) return null; const r = pares[k].r;
    for (const c of [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10, 15, 20, 25, 30, 40, 50, 60, 80, 100, 120, 150, 200]) if (Math.abs(r / c - 1) < 0.03) return c;
    for (const c of [2, 3, 4, 5, 10, 20]) if (Math.abs(r * c - 1) < 0.03) return 1 / c; // grupamento
    return null; };
}
const quant = (a, p) => { const i = (a.length - 1) * p, lo = Math.floor(i), hi = Math.ceil(i); return a[lo] + (a[hi] - a[lo]) * (i - lo); };
const r2 = v => Math.round(v * 100) / 100;
const CONCEITOS = ['EarningsPerShareDiluted', 'EarningsPerShareBasicAndDiluted', 'IncomeLossFromContinuingOperationsPerDilutedShare'];
const VALE = 200; // dias: lucro de 12 meses entregue há mais que isso está velho (balanço novo não veio)
async function plh(s, dbg) {
  const cik = await cikDe(s);
  if (!cik) return {s, sem: 'ação fora da SEC'};
  // v204: algumas empresas mudam o nome do campo (FCX parou o EarningsPerShareDiluted em 2022). Junta os campos de lucro por ação diluído:
  // período que já veio no primeiro campo não é repetido pelos outros.
  const fatos = [], vistos = new Set(), usados = [];
  for (const c of CONCEITOS) {
    let j; try { j = await sec(`https://data.sec.gov/api/xbrl/companyconcept/CIK${cik}/us-gaap/${c}.json`); }
    catch (e) { if (/404/.test(e.message)) continue; throw e; }
    const l = (j && j.units && (j.units['USD/shares'] || Object.values(j.units)[0])) || []; let k = 0;
    const novos = new Set(l.filter(x => x && !vistos.has(x.start + '|' + x.end)).map(x => x.start + '|' + x.end));
    l.forEach(x => { if (x && novos.has(x.start + '|' + x.end)) { fatos.push(x); k++; } });
    novos.forEach(id => vistos.add(id)); if (k) usados.push(c);
  }
  if (!fatos.length) return {s, sem: 'sem lucro por ação diluído na SEC'};
  const [A, U] = await Promise.all([diarias(s, 'adjusted'), diarias(s, 'unadjusted').catch(() => null)]);
  const fat = U && U.length ? fatorDe(A, U) : null;
  const T = ttm(trimestres(fatos, fat)), M = mensais(A).slice(-60);
  if (!T.length) return {s, sem: 'sem balanços trimestrais (10-Q) na SEC'};
  const pls = [];
  M.forEach(m => { let e = null; T.forEach(t => { if (t.desde <= m.d && (!e || t.desde >= e.desde)) e = t; }); if (e && e.eps > 0 && dias(e.desde, m.d) <= VALE) pls.push(m.c / e.eps); });
  let u = T.length ? T.reduce((a, b) => (b.desde > a.desde ? b : a)) : null;
  if (u && dias(u.desde, new Date().toISOString().slice(0, 10)) > VALE) return {s, sem: 'balanço na SEC está velho (último entregue em ' + u.desde + ')', ult: {fim: u.fim, entregue: u.desde}};
  const base = {s, n: pls.length, epsTTM: u ? r2(u.eps) : null, ult: u ? {fim: u.fim, entregue: u.desde} : null, fonte: 'SEC (lucro por ação diluído) e CNBC (fechamentos mensais)'};
  if (dbg) base.dbg = {usados, ult8: fatos.slice().sort((a, b) => String(a.filed).localeCompare(String(b.filed))).slice(-8).map(x => [x.start, x.end, x.val, x.form, x.filed]), T: T.map(t => [t.fim, r2(t.eps), t.desde]), M: M.length, pls: pls.map(r2)};
  if (pls.length < 24) return {...base, sem: 'menos de 24 meses com lucro'};
  pls.sort((a, b) => a - b);
  return {...base, med: r2(quant(pls, 0.5)), p25: r2(quant(pls, 0.25)), p75: r2(quant(pls, 0.75))};
}

// ---- v235: busca de símbolo (Editar lista de Cotações) ----
// GET ?q=busca&s=pala  até 8 opções da busca de símbolos da CNBC: {t, s, r: [{c (código da lista do app), n (nome), t (tipo)}]}
// Só entram os tipos que o app sabe cotar: ação/fundo dos EUA, ação/fundo da B3 (-BR) e câmbio (BRL= → USDBRL, EUR= → EURUSD). Cache 1 dia.
const FXUSD = ['EUR', 'GBP', 'AUD', 'NZD']; // cotadas em dólar (EURUSD); as outras são dólar contra a moeda (USDBRL)
function opcaoDe(x) {
  const sym = String(x.symbolName || x.symbol || '').toUpperCase().trim(), nome = String(x.companyName || x.name || x.altName || '').trim();
  const it = String(x.issueType || x.assetType || x.type || '').toUpperCase(), ex = String(x.exchangeName || x.exchange || '').toUpperCase(), pais = String(x.countryCode || '').toUpperCase();
  if (!sym || !nome) return null;
  let m = /^([A-Z]{3})=$/.exec(sym);
  if (m) return m[1] === 'USD' ? null : {c: FXUSD.includes(m[1]) ? m[1] + 'USD' : 'USD' + m[1], n: nome, t: 'câmbio'};
  const fundo = /ETF|FUND|ETN/.test(it);
  if ((m = /^([A-Z]{4}\d{1,2})-BR$/.exec(sym))) return {c: m[1], n: nome, t: fundo ? 'fundo B3' : 'B3'};
  if (/^[A-Z]{1,5}(\.[A-Z])?$/.test(sym) && (pais === 'US' || /NYSE|NASDAQ|AMEX|ARCA|BATS|CBOE/.test(ex))) return {c: sym, n: nome, t: fundo ? 'fundo EUA' : 'ação EUA'};
  return null;
}
async function buscaSimbolo(q) {
  const url = 'https://symlookup.cnbc.com/symservice/symlookup.do?prefix=' + encodeURIComponent(q) + '&partnerid=20064&pgok=1&pgsize=30';
  const j = await pega(url, 6000), L = Array.isArray(j) ? j : (j && (j.results || j.data || j.symbols)) || [];
  if (!Array.isArray(L)) throw new Error('resposta sem lista');
  const vistos = new Set(), r = [];
  L.forEach(x => { const o = x && typeof x === 'object' ? opcaoDe(x) : null; if (o && !vistos.has(o.c)) { vistos.add(o.c); r.push(o); } });
  return r.slice(0, 8);
}

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  if (req.query && req.query.q === 'busca') {
    const s = String(req.query.s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9 .&-]/g, '').trim().slice(0, 30);
    if (s.length < 2) { res.statusCode = 400; return res.end(JSON.stringify({erro: 'busca curta'})); }
    try {
      const r = await buscaSimbolo(s);
      res.setHeader('Cache-Control', 'public, max-age=3600');
      res.setHeader('Vercel-CDN-Cache-Control', 'public, s-maxage=86400, stale-while-revalidate=86400');
      res.statusCode = 200; return res.end(JSON.stringify({t: Date.now(), s, r}));
    } catch (e) {
      res.setHeader('Cache-Control', 'no-store');
      res.statusCode = 502; return res.end(JSON.stringify({s, erro: String(e && e.message || e)}));
    }
  }
  if (req.query && req.query.q === 'plh') {
    const s = String(req.query.s || '').trim().toUpperCase();
    if (!/^[A-Z][A-Z0-9.\-]{0,9}$/.test(s)) { res.statusCode = 400; return res.end(JSON.stringify({erro: 'símbolo inválido'})); }
    try {
      const o = await plh(s, req.query.dbg === '1');
      res.setHeader('Cache-Control', 'public, max-age=3600');
      res.setHeader('Vercel-CDN-Cache-Control', 'public, s-maxage=86400, stale-while-revalidate=86400');
      res.statusCode = 200; return res.end(JSON.stringify({t: Date.now(), ...o}));
    } catch (e) {
      res.setHeader('Cache-Control', 'no-store');
      res.statusCode = 502; return res.end(JSON.stringify({s, erro: String(e && e.message || e)}));
    }
  }
  const comFund = !!(req.query && req.query.f === '1');
  const lista = k => [...new Set(String((req.query && req.query[k]) || '').toUpperCase().split(',').map(s => s.trim()).filter(Boolean))];
  const u = lista('u').filter(s => RE_U.test(s)).slice(0, 40), b = lista('b').filter(s => RE_B.test(s)).slice(0, 20);
  if (!u.length && !b.length) { res.statusCode = 400; return res.end(JSON.stringify({erro: 'nenhum símbolo válido'})); }
  const q = {}, erros = {};
  await Promise.all([cnbc(u, q, erros, comFund), ...b.map(s => b3(s, q, erros))]);
  res.setHeader('Cache-Control', 'public, max-age=15');
  res.setHeader('Vercel-CDN-Cache-Control', 'public, s-maxage=20, stale-while-revalidate=120');
  res.statusCode = Object.keys(q).length ? 200 : 502;
  res.end(JSON.stringify({t: Date.now(), q, erros}));
};
module.exports._t = {trimestres, ttm}; // para teste local

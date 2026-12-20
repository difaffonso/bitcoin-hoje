// Velas de ações americanas e do S&P 500 para o gráfico do app (o Bitcoin continua vindo da OKX, direto do navegador).
// Fonte: barras públicas da CNBC (as mesmas dos gráficos do site deles), sem chave. Esta função só repassa os dados,
// porque esse serviço não aceita chamadas feitas direto do navegador de outro site. O Yahoo recusa pedidos vindos do Vercel.
// GET /api/velas.js?s=NVDA  (s=.SPX para o S&P 500)
// GET /api/velas.js?s=.NDX&n=60  só os últimos n fechamentos diários (tópico Bolsa da Leitura geral): {s, nome, t, d: [[ms UTC da data do pregão, fechamento]]}
// GET /api/velas.js?s=NVDA&p=1  só a cotação, para a tela Minha posição: {s, nome, preco, aberto, t, et}
// Resposta: {s, nome, aberto, t, tf: {'4h': [...], '1D': [...], '3D': [...], '1W': [...], '1M': [...]}}
// Cada vela: [início em ms UTC, abertura, máxima, mínima, fechamento, volume]
// - 1D: um pregão, com a hora 00:00 UTC da data do pregão (como as velas diárias da OKX). O pregão de hoje é montado com as barras de 30 minutos.
// - Câmbio (v235, s=BRL=, EUR=…): 24 h nos dias úteis; o 4h vira 6 velas por dia no relógio de Nova York.
// - 4h: cada pregão vira duas velas, das 9h30 às 13h30 e das 13h30 às 16h de Nova York (como no TradingView), com a hora real de início.
//   A CNBC guarda só uns 3 meses de barras de 30 minutos, então o 4h tem perto de 130 velas.
// - 3D: três pregões seguidos, contados desde o primeiro pregão de 2015, para a divisão não mudar de um dia para o outro.
// - 1W: pregões da semana (segunda a sexta), com a data da segunda. 1M: pregões do mês, com o dia 1.

const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15';

async function cnbc(sym, iv, ini, fim) {
  const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 9000);
  try {
    const r = await fetch(`https://ts-api.cnbc.com/harmony/app/bars/${encodeURIComponent(sym)}/${iv}/${ini}/${fim}/adjusted/EST5EDT.json`, {headers: {'User-Agent': UA, Accept: 'application/json'}, signal: ctl.signal});
    if (!r.ok) throw new Error(`cnbc ${iv} ${r.status}`);
    const j = await r.json(), b = j && j.barData && j.barData.priceBars;
    if (!Array.isArray(b)) throw new Error(`cnbc ${iv} sem dados`);
    return {nome: j.barData.companyName, rows: b.map(x => ({et: String(x.tradeTime), ms: +x.tradeTimeinMills, o: +x.open, h: +x.high, l: +x.low, c: +x.close, v: +x.volume || 0}))
      .filter(x => /^\d{14}$/.test(x.et) && [x.ms, x.o, x.h, x.l, x.c].every(v => isFinite(v) && v > 0))};
  } finally { clearTimeout(to); }
}
const etAgora = () => { // relógio de Nova York agora, no mesmo formato AAAAMMDDhhmmss
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', {timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23'})
    .formatToParts(new Date()).map(x => [x.type, x.value]));
  return `${p.year}${p.month}${p.day}${p.hour}${p.minute}${p.second}`; };
const diaET = ms => new Date(ms).toISOString().slice(0, 10).replace(/-/g, '') + '000000';
const diaUTC = et => Date.UTC(+et.slice(0, 4), +et.slice(4, 6) - 1, +et.slice(6, 8)) / 1000;

const r4 = v => Math.round(v * 10000) / 10000;
// junta velas em grupos; chave(vela, índice) dá o grupo e tempo(grupo, primeira vela) o início em segundos
const junta = (rows, chave, tempo) => {
  const out = []; let k0 = null, cur = null;
  rows.forEach((r, i) => {
    const k = chave(r, i);
    if (k !== k0) { if (cur) out.push(cur); k0 = k; cur = [tempo(k, r), r[1], r[2], r[3], r[4], r[5]]; }
    else { cur[2] = Math.max(cur[2], r[2]); cur[3] = Math.min(cur[3], r[3]); cur[4] = r[4]; cur[5] += r[5]; }
  });
  if (cur) out.push(cur);
  return out;
};
const sai = rows => rows.map(r => [r[0] * 1000, r4(r[1]), r4(r[2]), r4(r[3]), r4(r[4]), Math.round(r[5])]);

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  const s = String((req.query && req.query.s) || '').trim().toUpperCase();
  // v235: câmbio da CNBC termina em "=" (BRL=, EUR=): aceita só três letras e um "=" no fim; o resto continua igual
  const fx = /^[A-Z]{3}=$/.test(s);
  if (!fx && !/^\.?[A-Z][A-Z0-9.\-]{0,9}$/.test(s)) { res.statusCode = 400; return res.end(JSON.stringify({erro: 'símbolo inválido'})); }
  try {
    const so = !!(req.query && req.query.p === '1'), agora = Date.now();
    const et = etAgora(), fim = et.slice(0, 8) + '235959';
    if (req.query && req.query.n) {
      const nD = Math.min(400, Math.max(10, parseInt(req.query.n, 10) || 60)), d = await cnbc(s, '1D', diaET(agora - Math.ceil(nD * 1.5 + 10) * 864e5), fim);
      const m = new Map(); d.rows.forEach(x => m.set(diaUTC(x.et) * 1000, r4(x.c)));
      const o = [...m.entries()].sort((a, b) => a[0] - b[0]).slice(-nD);
      if (o.length < 10) throw new Error('poucos dados');
      res.setHeader('Cache-Control', 'public, max-age=300');
      res.setHeader('Vercel-CDN-Cache-Control', 'public, s-maxage=900, stale-while-revalidate=3600');
      res.statusCode = 200; return res.end(JSON.stringify({s, nome: d.nome || s, t: agora, d: o}));
    }
    const [d, m30] = await Promise.all([cnbc(s, '1D', so ? diaET(agora - 20 * 864e5) : '20150101000000', fim), cnbc(s, '30M', so ? diaET(agora - 7 * 864e5) : '20250101000000', fim).catch(() => null)]);
    // barras de 30 minutos só do pregão normal (9h30 a 16h de Nova York)
    // a CNBC também devolve barras paradas em fins de semana e feriados; ficam só os dias que estão no diário, mais hoje (se for dia útil),
    // e saem as barras sem nenhum movimento e sem volume (sobras depois do fechamento nos dias de meio pregão)
    const diasD = new Set(d.rows.map(x => x.et.slice(0, 8))), hoje = et.slice(0, 8);
    const dsem = new Date(diaUTC(et) * 1000).getUTCDay(); if (dsem >= 1 && dsem <= 5) diasD.add(hoje);
    // v235: câmbio negocia 24 h nos dias úteis: vale o dia inteiro (no relógio de Nova York), não a janela da bolsa
    // B3 (WEGE3-BR, .SMLL): o pregão de São Paulo cai mais cedo no relógio de Nova York, então a janela é mais larga
    const b3 = /-BR$|^\.(SMLL|BVSP)$/.test(s), [hI, hF] = fx ? [0, 2400] : b3 ? [700, 1800] : [930, 1600];
    const reg = m30 ? m30.rows.filter(x => { const hm = +x.et.slice(8, 12); return hm >= hI && hm < hF && diasD.has(x.et.slice(0, 8)) && !(x.o === x.h && x.h === x.l && x.l === x.c && !x.v); }).sort((a, b) => a.ms - b.ms) : [];
    const hm = +et.slice(8, 12), ult = reg[reg.length - 1];
    const aberto = !!(ult && ult.et.slice(0, 8) === et.slice(0, 8) && (b3 || fx ? agora - ult.ms < 45 * 60e3 : hm >= 930 && hm < 1600));
    if (so) { // só a cotação: o último preço do pregão normal, ou o último fechamento diário se ele for mais novo
      const uD = d.rows[d.rows.length - 1], usa30 = ult && (!uD || ult.et.slice(0, 8) >= uD.et.slice(0, 8)), x = usa30 ? ult : uD;
      if (!x) throw new Error('sem cotação');
      res.setHeader('Cache-Control', 'public, max-age=30');
      res.setHeader('Vercel-CDN-Cache-Control', 'public, s-maxage=60, stale-while-revalidate=300');
      res.statusCode = 200; return res.end(JSON.stringify({s, nome: d.nome || s, preco: r4(x.c), aberto, t: agora, et: x.et}));
    }
    // diário: uma vela por data; pregões que ainda não estão no diário (hoje) saem das barras de 30 minutos
    const porDia = new Map(); d.rows.forEach(x => porDia.set(diaUTC(x.et), [diaUTC(x.et), x.o, x.h, x.l, x.c, x.v]));
    junta(reg.map(x => [diaUTC(x.et), x.o, x.h, x.l, x.c, x.v]), r => r[0], (k, r) => r[0]).forEach(r => { if (!porDia.has(r[0])) porDia.set(r[0], r); });
    const D1 = [...porDia.values()].sort((a, b) => a[0] - b[0]);
    const D3 = junta(D1, (r, i) => Math.floor(i / 3), (k, r) => r[0]);
    const W1 = junta(D1, r => { const n = r[0] / 86400; return n - ((n + 3) % 7); }, k => k * 86400);
    const M1 = junta(D1, r => { const x = new Date(r[0] * 1000); return x.getUTCFullYear() * 12 + x.getUTCMonth(); }, k => Date.UTC(Math.floor(k / 12), k % 12, 1) / 1000);
    // 4h: das 9h30 às 13h30 e das 13h30 às 16h de Nova York
    // na B3, as primeiras 4 horas do pregão e o resto
    const ini = new Map(); reg.forEach(x => { const d0 = x.et.slice(0, 8); if (!ini.has(d0)) ini.set(d0, x.ms); });
    const H4 = junta(reg.map(x => [Math.round(x.ms / 1000), x.o, x.h, x.l, x.c, x.v, x.et, x.ms]),
      r => r[6].slice(0, 8) + (fx ? String(Math.floor(+r[6].slice(8, 10) / 4)) : (b3 ? r[7] - ini.get(r[6].slice(0, 8)) < 4 * 36e5 : +r[6].slice(8, 12) < 1330) ? 'a' : 'b'), (k, r) => fx ? r[0] - ((+r[6].slice(8, 10) % 4) * 60 + +r[6].slice(10, 12)) * 60 : r[0]); // câmbio: 6 velas de 4 h por dia (0h, 4h, 8h… de Nova York), começando no início do bloco
    const corpo = {
      s, nome: d.nome || s,
      aberto,
      t: Date.now(),
      tf: {'4h': sai(H4.slice(-1000)), '1D': sai(D1.slice(-1600)), '3D': sai(D3), '1W': sai(W1), '1M': sai(M1)}};
    res.setHeader('Cache-Control', 'public, max-age=30');
    res.setHeader('Vercel-CDN-Cache-Control', 'public, s-maxage=60, stale-while-revalidate=300');
    res.statusCode = 200; res.end(JSON.stringify(corpo));
  } catch (e) {
    res.statusCode = 502; res.end(JSON.stringify({erro: 'não consegui buscar as velas agora', detalhe: String(e && e.message || e)}));
  }
};

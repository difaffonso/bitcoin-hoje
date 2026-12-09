// Repassa consultas públicas da OKX (open interest, razão de contas compradas/vendidas e volume a mercado comprado/vendido), sem chave.
// A OKX não aceita essas duas direto do navegador de outro site; as outras (velas, funding, liquidações) o app busca direto.
// GET /api/okx?q=oi&period=1D|5m   GET /api/okx?q=ls&period=1D   GET /api/okx?q=tv&period=1D   GET /api/okx?q=top&period=1D (grandes traders: posição comprada ÷ vendida)   → a mesma resposta da OKX: {code, data}
const ROTAS = {oi: 'rubik/stat/contracts/open-interest-volume', ls: 'rubik/stat/contracts/long-short-account-ratio', tv: 'rubik/stat/taker-volume', top: 'rubik/stat/contracts/long-short-position-ratio-contract-top-trader'};
const PERIODOS = new Set(['5m', '1H', '1D']);
// v159: opções de BTC na Deribit (API pública, sem chave), aqui para não passar do limite de funções do Vercel. Cache de 1 hora.
// GET /api/okx?q=opcoes  →  {fonte, t, idx, venc: [{d: AAAA-MM-DD, dias, oi (BTC), usd, calls, puts, pc (put/call), dor (dor máxima)}], grande: índice do maior em 35 dias}
const MES = {JAN: 0, FEB: 1, MAR: 2, APR: 3, MAY: 4, JUN: 5, JUL: 6, AUG: 7, SEP: 8, OCT: 9, NOV: 10, DEC: 11};
async function opcoes(res) {
  const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 9000);
  res.setHeader('Access-Control-Allow-Origin', '*');
  try {
    const r = await fetch('https://www.deribit.com/api/v2/public/get_book_summary_by_currency?currency=BTC&kind=option', {headers: {Accept: 'application/json'}, signal: ctl.signal});
    const j = r.ok ? await r.json() : null, L = j && Array.isArray(j.result) ? j.result : [];
    const G = {}; let idx = 0;
    for (const x of L) { const m = /^BTC-(\d{1,2})([A-Z]{3})(\d{2})-(\d+)-([CP])$/.exec(x.instrument_name || ''); if (!m || !(MES[m[2]] >= 0)) continue;
      const ven = Date.UTC(2000 + +m[3], MES[m[2]], +m[1], 8), oi = +x.open_interest || 0; if (ven <= Date.now() || !(oi > 0)) continue;
      if (x.estimated_delivery_price > 0) idx = +x.estimated_delivery_price;
      const g = G[ven] || (G[ven] = {ven, c: [], p: []}); (m[5] === 'C' ? g.c : g.p).push([+m[4], oi]); }
    if (!(idx > 0)) throw new Error('sem índice');
    const venc = Object.values(G).sort((a, b) => a.ven - b.ven).map(g => { const calls = g.c.reduce((s, q) => s + q[1], 0), puts = g.p.reduce((s, q) => s + q[1], 0);
      // dor máxima: o preço de vencimento em que as opções abertas valem menos para quem comprou
      const K = [...new Set(g.c.concat(g.p).map(q => q[0]))].sort((a, b) => a - b); let dor = null, min = Infinity;
      for (const S of K) { const v = g.c.reduce((s, q) => s + q[1] * Math.max(0, S - q[0]), 0) + g.p.reduce((s, q) => s + q[1] * Math.max(0, q[0] - S), 0); if (v < min) { min = v; dor = S; } }
      return {d: new Date(g.ven).toISOString().slice(0, 10), dias: Math.round((g.ven - Date.now()) / 864e5 * 10) / 10, oi: Math.round(calls + puts), usd: Math.round((calls + puts) * idx), calls: Math.round(calls), puts: Math.round(puts), pc: calls > 0 ? Math.round(puts / calls * 100) / 100 : null, dor}; });
    const perto = venc.map((v, i) => [v, i]).filter(([v]) => v.dias <= 35); if (!perto.length) throw new Error('sem vencimento');
    const grande = perto.reduce((a, b) => b[0].oi > a[0].oi ? b : a)[1];
    res.setHeader('Cache-Control', 's-maxage=3600, stale-while-revalidate=7200');
    return res.status(200).json({fonte: 'Deribit', t: Date.now(), idx: Math.round(idx), venc: venc.filter(v => v.dias <= 120), grande});
  } catch (e) { res.setHeader('Cache-Control', 'no-store'); return res.status(502).json({erro: 'Deribit não respondeu'}); }
  finally { clearTimeout(to); }
}
export default async function handler(req, res) {
  const q = String(req.query.q || ''), period = String(req.query.period || '1D');
  if (q === 'opcoes') return opcoes(res);
  if (!ROTAS[q] || !PERIODOS.has(period)) return res.status(400).json({erro: 'consulta não permitida'});
  const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 8000);
  try {
    const r = await fetch(`https://www.okx.com/api/v5/${ROTAS[q]}?${q === 'top' ? 'instId=BTC-USDT-SWAP' : 'ccy=BTC'}${q === 'tv' ? '&instType=CONTRACTS' : ''}&period=${period}`, {headers: {Accept: 'application/json'}, signal: ctl.signal});
    const j = await r.json();
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Cache-Control', r.ok && j && j.code === '0' ? `s-maxage=${period === '5m' ? 60 : 300}, stale-while-revalidate=600` : 'no-store');
    return res.status(r.ok ? 200 : 502).json(j);
  } catch (e) {
    res.setHeader('Cache-Control', 'no-store');
    return res.status(502).json({erro: e.name === 'AbortError' ? 'OKX demorou' : 'OKX não respondeu'});
  } finally { clearTimeout(to); }
}

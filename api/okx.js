// Repassa consultas públicas da OKX (open interest, razão de contas compradas/vendidas e volume a mercado comprado/vendido), sem chave.
// A OKX não aceita essas duas direto do navegador de outro site; as outras (velas, funding, liquidações) o app busca direto.
// GET /api/okx?q=oi&period=1D|5m   GET /api/okx?q=ls&period=1D   GET /api/okx?q=tv&period=1D   GET /api/okx?q=top&period=1D (grandes traders: posição comprada ÷ vendida)   → a mesma resposta da OKX: {code, data}
const ROTAS = {oi: 'rubik/stat/contracts/open-interest-volume', ls: 'rubik/stat/contracts/long-short-account-ratio', tv: 'rubik/stat/taker-volume', top: 'rubik/stat/contracts/long-short-position-ratio-contract-top-trader'};
const PERIODOS = new Set(['5m', '1H', '1D']);
export default async function handler(req, res) {
  const q = String(req.query.q || ''), period = String(req.query.period || '1D');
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

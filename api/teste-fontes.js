// diagnóstico temporário: quais fontes de velas de ações respondem a partir do Vercel
const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15';
async function tenta(nome, url, opt) { const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 8000);
  try { const r = await fetch(url, Object.assign({signal: ctl.signal, headers: {'User-Agent': UA, Accept: '*/*', 'Accept-Language': 'en-US,en;q=0.9'}}, opt || {})); const t = await r.text(); return {nome, status: r.status, ini: t.slice(0, 160)}; }
  catch (e) { return {nome, erro: String(e && e.message || e)}; } finally { clearTimeout(to); } }
module.exports = async (req, res) => {
  const out = await Promise.all([
    tenta('yahoo1', 'https://query1.finance.yahoo.com/v8/finance/chart/NVDA?interval=1d&range=5d'),
    tenta('yahoo2', 'https://query2.finance.yahoo.com/v8/finance/chart/NVDA?interval=1d&range=5d'),
    tenta('stooq', 'https://stooq.com/q/d/l/?s=nvda.us&i=d'),
    tenta('nasdaqHist', 'https://api.nasdaq.com/api/quote/NVDA/historical?assetclass=stocks&fromdate=2026-11-01&limit=5', {headers: {'User-Agent': UA, Accept: 'application/json, text/plain, */*', Origin: 'https://www.nasdaq.com', Referer: 'https://www.nasdaq.com/'}}),
    tenta('nasdaqChart', 'https://api.nasdaq.com/api/quote/NVDA/chart?assetclass=stocks', {headers: {'User-Agent': UA, Accept: 'application/json, text/plain, */*', Origin: 'https://www.nasdaq.com', Referer: 'https://www.nasdaq.com/'}}),
    tenta('cnbc', 'https://ts-api.cnbc.com/harmony/app/charts/5D.json?symbol=NVDA'),
    tenta('cnbcSpx', 'https://ts-api.cnbc.com/harmony/app/charts/1D.json?symbol=.SPX'),
  ]);
  res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.end(JSON.stringify(out, null, 1));
};

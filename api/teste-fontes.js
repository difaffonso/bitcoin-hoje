// diagnóstico temporário: quais fontes de velas de ações respondem a partir do Vercel
const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15';
const NH = {'User-Agent': UA, Accept: 'application/json, text/plain, */*', Origin: 'https://www.nasdaq.com', Referer: 'https://www.nasdaq.com/'};
async function j(url, h) { const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 9000);
  try { const r = await fetch(url, {signal: ctl.signal, headers: h || {'User-Agent': UA}}); return {status: r.status, j: await r.json().catch(() => null)}; } catch (e) { return {erro: String(e)}; } finally { clearTimeout(to); } }
module.exports = async (req, res) => {
  const sym = req.query.s || 'NVDA', out = {};
  await Promise.all(['1D', '5D', '1M', '3M', '6M', '1Y', '5Y', 'ALL'].map(async r => {
    const x = await j(`https://ts-api.cnbc.com/harmony/app/charts/${r}.json?symbol=${encodeURIComponent(sym)}`);
    const b = x.j && x.j.barData && x.j.barData.priceBars || [];
    out['cnbc' + r] = {st: x.status, n: b.length, prim: b[0] && b[0].tradeTime, ult: b.length && b[b.length - 1].tradeTime, b1: b[1] && b[1].tradeTime, b2: b[2] && b[2].tradeTime, ultBar: b[b.length - 1], chaves: x.j && Object.keys(x.j), info: x.j && x.j.barData && Object.keys(x.j.barData)}; }));
  const nh = await j(`https://api.nasdaq.com/api/quote/${encodeURIComponent(req.query.n || 'NVDA')}/historical?assetclass=${req.query.a || 'stocks'}&fromdate=2015-01-01&limit=9999`, NH);
  const rows = nh.j && nh.j.data && nh.j.data.tradesTable && nh.j.data.tradesTable.rows || [];
  out.nasdaq = {st: nh.status, n: rows.length, prim: rows[rows.length - 1], ult: rows[0], msg: nh.j && nh.j.status};
  res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.end(JSON.stringify(out, null, 1));
};

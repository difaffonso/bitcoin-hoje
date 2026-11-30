// diagnóstico temporário: quais fontes de velas de ações respondem a partir do Vercel
const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15';
async function j(url) { const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 9000);
  try { const r = await fetch(url, {signal: ctl.signal, headers: {'User-Agent': UA}}); const t = await r.text(); let x = null; try { x = JSON.parse(t); } catch (e) {} return {status: r.status, j: x, t: t.slice(0, 200)}; } catch (e) { return {erro: String(e)}; } finally { clearTimeout(to); } }
module.exports = async (req, res) => {
  const sym = req.query.s || 'NVDA', out = {};
  const ints = (req.query.i || '1D,1H,60M,30M,4H,1W').split(',');
  await Promise.all(ints.map(async iv => {
    const ini = iv === '1D' || iv === '1W' ? '20150101000000' : '20250601000000';
    const x = await j(`https://ts-api.cnbc.com/harmony/app/bars/${encodeURIComponent(sym)}/${iv}/${ini}/20261201000000/adjusted/EST5EDT.json`);
    const b = x.j && x.j.barData && x.j.barData.priceBars || [];
    out['bars' + iv] = {st: x.status, n: b.length, prim: b[0], b1: b[1] && b[1].tradeTime, ult: b[b.length - 1], txt: b.length ? undefined : x.t}; }));
  res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.end(JSON.stringify(out, null, 1));
};

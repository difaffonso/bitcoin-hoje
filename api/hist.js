// Histórico longo do Bitcoin para o gráfico de velas: velas diárias BTC/USD da Bitstamp desde 18 ago 2011
// (a exchange com o histórico mais antigo que ainda negocia). O app usa só o trecho anterior às velas da OKX
// e monta o semanal, o 3D e o mensal a partir dele. Se a Bitstamp não responder, tenta o histórico diário da CryptoCompare.
// GET /api/hist → {fonte, t, d: [[dia, abertura, máxima, mínima, fechamento, volume]]}, dia = dias desde 1970-01-01 (UTC)
const INI = 1313625600; // 2011-08-18 00:00 UTC

const comTempo = async (u, ms) => { const c = new AbortController(), t = setTimeout(() => c.abort(), ms);
  try { const r = await fetch(u, {signal: c.signal, headers: {Accept: 'application/json'}}); if (!r.ok) throw new Error('HTTP ' + r.status); return await r.json(); } finally { clearTimeout(t); } };
const r2 = v => Math.round(v * 100) / 100;

async function bitstamp() {
  const fim = Math.floor(Date.now() / 1000), m = new Map();
  for (let ini = INI, volta = 0; ini < fim && volta < 12; volta++) {
    const j = await comTempo(`https://www.bitstamp.net/api/v2/ohlc/btcusd/?step=86400&limit=1000&start=${ini}`, 12000);
    const o = (j && j.data && j.data.ohlc) || [];
    if (!o.length) break;
    let ult = ini;
    o.forEach(x => { const ts = +x.timestamp, v = [+x.open, +x.high, +x.low, +x.close, +x.volume];
      if (!(ts >= INI) || !v.slice(0, 4).every(q => q > 0)) return; m.set(Math.floor(ts / 86400), v); if (ts > ult) ult = ts; });
    if (ult <= ini) break; ini = ult + 86400;
  }
  return [...m.entries()].sort((a, b) => a[0] - b[0]).map(([d, v]) => [d, r2(v[0]), r2(v[1]), r2(v[2]), r2(v[3]), Math.round(v[4])]);
}
async function cryptocompare() {
  const j = await comTempo('https://min-api.cryptocompare.com/data/v2/histoday?fsym=BTC&tsym=USD&allData=true', 20000);
  const o = (j && j.Data && j.Data.Data) || [];
  return o.filter(x => x.time >= INI && x.open > 0 && x.high > 0 && x.low > 0 && x.close > 0)
    .map(x => [Math.floor(x.time / 86400), r2(x.open), r2(x.high), r2(x.low), r2(x.close), Math.round(x.volumefrom || 0)]);
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  let d = [], fonte = '', erro = '';
  try { d = await bitstamp(); fonte = 'Bitstamp BTC/USD'; } catch (e) { erro = String(e.message || e).slice(0, 60); }
  if (d.length < 1000) { try { const c = await cryptocompare(); if (c.length > d.length) { d = c; fonte = 'CryptoCompare BTC/USD'; } } catch (e) { erro += ' | ' + String(e.message || e).slice(0, 60); } }
  if (d.length < 1000) { res.setHeader('Cache-Control', 'no-store'); return res.status(502).json({erro: 'histórico não respondeu', det: erro}); }
  // o passado não muda: guarda por 12 horas na Vercel e serve o antigo enquanto refaz
  res.setHeader('Cache-Control', 's-maxage=43200, stale-while-revalidate=604800');
  return res.status(200).json({fonte, t: Date.now(), d});
}

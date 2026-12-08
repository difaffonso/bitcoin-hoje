// Leitura das baleias no servidor, para o aviso "dinheiro grande voltando" (v154).
// Mesmos cortes do bloco Baleias do app: prêmio da Coinbase (média de 24h; se neutra, a de 7 dias) ±0,05%,
// grandes traders da OKX com mudança de 7 dias ±5%, ETFs em 5 pregões ±US$ 300 mi. "entrando" = 2 ou mais dos 3 azuis e nenhum vermelho (v157, igual ao "Em resumo" do app).
// Arquivos que começam com _ não viram endereço no Vercel.
const BASE = 'https://bitcoin-hoje-inky.vercel.app';
// v157: cortes vêm do limiares.json da raiz (o app usa o mesmo arquivo).
const LB = require('../limiares.json').baleias;

async function pega(u, ms = 9000) {
  const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), ms);
  try { const r = await fetch(u, {headers: {Accept: 'application/json', 'User-Agent': 'bitcoin-hoje'}, signal: ctl.signal}); return r.ok ? await r.json() : null; }
  catch (e) { return null; } finally { clearTimeout(to); }
}
const med = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;
const r2 = v => Math.round(v * 100) / 100;

async function leitura() {
  const [cb, bn, top, etf] = await Promise.all([
    pega('https://api.exchange.coinbase.com/products/BTC-USD/candles?granularity=3600'),
    pega('https://data-api.binance.vision/api/v3/klines?symbol=BTCUSDT&interval=1h&limit=320'),
    pega('https://www.okx.com/api/v5/rubik/stat/contracts/long-short-position-ratio-contract-top-trader?instId=BTC-USDT-SWAP&period=1D'),
    pega(BASE + '/api/etf', 12000)]);
  const k = {pr: null, top: null, etf: null}, v = {};
  // prêmio: Coinbase contra a Binance; sem Binance, contra a OKX (BTC-USDT, velas de 1 hora)
  let ref = Array.isArray(bn) && bn.length > 48 ? new Map(bn.map(a => [+a[0], +a[4]])) : null;
  if (!ref) { const o = await pega('https://www.okx.com/api/v5/market/candles?instId=BTC-USDT&bar=1H&limit=300');
    if (o && o.code === '0' && Array.isArray(o.data) && o.data.length > 48) ref = new Map(o.data.map(a => [+a[0], +a[4]])); }
  if (Array.isArray(cb) && ref) {
    const pr = cb.map(a => [+a[0] * 1000, +a[4]]).filter(h => ref.get(h[0]) > 0).sort((a, b) => a[0] - b[0]).map(h => (h[1] / ref.get(h[0]) - 1) * 100);
    if (pr.length >= 48) { const p24 = r2(med(pr.slice(-24))), p7 = r2(med(pr.slice(-168)));
      const k24 = p24 >= LB.premio ? 'f' : p24 <= -LB.premio ? 'c' : '', k7 = p7 >= LB.premio ? 'f' : p7 <= -LB.premio ? 'c' : '';
      k.pr = k24 || k7; v.p24 = p24; v.p7 = p7; } }
  if (top && top.code === '0' && Array.isArray(top.data) && top.data.length >= 14) {
    const T = top.data.map(a => [+a[0], +a[1]]).filter(a => a[1] > 0).sort((a, b) => a[0] - b[0]), n = T.length - 1;
    const d7 = (T[n][1] / T[Math.max(0, n - 7)][1] - 1) * 100; k.top = d7 >= LB.okx7d ? 'f' : d7 <= -LB.okx7d ? 'c' : ''; v.top = T[n][1]; v.topD7 = d7; }
  if (etf && Array.isArray(etf.dias) && etf.dias.length >= 5) {
    const dd = etf.dias.slice(); while (dd.length && dd[dd.length - 1][1] === 0 && dd[dd.length - 1][2] === 0) dd.pop();
    const e5 = dd.slice(-5).reduce((q, r) => q + r[1], 0); k.etf = e5 >= LB.etf5 ? 'f' : e5 <= -LB.etf5 ? 'c' : ''; v.e5 = e5; }
  const L = Object.values(k).filter(x => x != null);
  if (L.length < 2) return null; // poucos dados: não decide nada
  const f = L.filter(x => x === 'f').length, c = L.filter(x => x === 'c').length;
  return {f, c, k, v, estado: f >= 2 && c === 0 ? 'entrando' : 'nao'};
}

const fP = (x, d = 2) => (x > 0 ? '+' : x < 0 ? '−' : '') + Math.abs(x).toLocaleString('pt-BR', {minimumFractionDigits: d, maximumFractionDigits: d});
function textoAviso(L) {
  const p = [];
  if (L.k.pr === 'f') p.push(`prêmio da Coinbase ${fP(L.v.p24)}% em 24h`);
  if (L.k.top === 'f') p.push(`grandes traders aumentando compra (${fP(L.v.topD7, 1)}% em 7 dias)`);
  if (L.k.etf === 'f') p.push(`ETFs entrando (US$ ${Math.round(L.v.e5).toLocaleString('pt-BR')} mi em 5 pregões)`);
  return {titulo: 'Baleias: dinheiro grande voltando', corpo: `${p.join('; ')}. Pelo plano, é hora de acelerar as recompras, ainda em partes.`, tag: 'baleias', url: '/#fluxos'};
}

module.exports = {leitura, textoAviso};

// Saldo das carteiras grandes (on-chain), da API grátis da BGeometrics (bitcoin-data.com), sem chave (v154).
// É o mesmo tipo de dado do gráfico "Mega Whale": quanto BTC está em endereços com mais de 10 mil BTC e com 1 mil a 10 mil.
// Inclui carteiras de corretoras e de custódia (ETFs), e o plano grátis vem com alguns dias de atraso e limite de 15 consultas
// por dia por endereço; por isso a resposta fica 12 horas no cache do Vercel (v159; v172: 4 consultas por vez, mais 1 por dia do histórico de longo prazo em ?q=lth; dentro das 15 por dia e 10 por hora).
// v159: inclui o preço realizado dos detentores de curto prazo (sth-realized-price: custo médio de quem comprou nos últimos 155 dias).
// GET /api/onchain  →  {fonte, g10k: [[AAAA-MM-DD, BTC], ...], g1k: [...], sth: [[AAAA-MM-DD, US$], ...], lth: [...] (v172: últimos 75 dias do custo de longo prazo)}
// GET /api/onchain?q=lth  →  v171: preço realizado dos detentores de longo prazo (lth-realized-price, campo lthRealizedPrice: custo médio de quem segura há 155+ dias),
//   histórico inteiro desde 2012, para a linha do Gráfico e o teste das combinações. Uma consulta só, sem tentativa extra: a BGeometrics grátis também tem
//   limite de 10 consultas por HORA por IP (429 RATE_LIMIT_HOUR_EXCEEDED) e o IP do Vercel é dividido. Cache de 24 h. {fonte, t, lth: [[AAAA-MM-DD, US$], ...]}
//   O plano grátis tem os últimos 7 dias pagos (desde set/2026): o dado chega com ~1 semana de atraso; o app mostra a data do último valor.
// GET /api/onchain?q=nrpl  →  v179: reserva do lucro/prejuízo realizado líquido (nrpl-usd, campo nrplUsd, US$, pode ser negativo), desde dez/2022 no plano grátis.
//   O app busca direto do aparelho; aqui é só a reserva: 1 consulta, sem tentativa extra, cache 24 h na CDN. {fonte, t, nrpl: [[AAAA-MM-DD, US$], ...]}
// GET /api/onchain?q=stable  →  oferta de USDT + USDC (DefiLlama, grátis, sem chave; não gasta o limite da BGeometrics), cache de 1 hora:
//   {fonte, t, agora, sem, mes, d7, d30} (US$ e variação % de 7 e 30 dias)
// GET /api/onchain?q=cex  →  BTC e stablecoins nas corretoras (veja cex() abaixo)
const SERIES = {g10k: 'coins-addr-10K-BTC', g1k: 'coins-addr-10K-1K-BTC', sth: 'sth-realized-price', lth: 'lth-realized-price'};
const ERR = [];
async function stable(res) {
  const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 9000);
  res.setHeader('Access-Control-Allow-Origin', '*');
  try {
    const r = await fetch('https://stablecoins.llama.fi/stablecoins?includePrices=false', {headers: {Accept: 'application/json'}, signal: ctl.signal});
    const j = r.ok ? await r.json() : null, A = j && Array.isArray(j.peggedAssets) ? j.peggedAssets.filter(a => a.symbol === 'USDT' || a.symbol === 'USDC') : [];
    const v = k => A.reduce((s, a) => s + (+(a[k] && a[k].peggedUSD) || 0), 0), agora = v('circulating'), sem = v('circulatingPrevWeek'), mes = v('circulatingPrevMonth');
    if (A.length < 2 || !(agora > 1e10) || !(sem > 0) || !(mes > 0)) throw new Error('sem dado');
    res.setHeader('Cache-Control', 's-maxage=3600, stale-while-revalidate=21600');
    return res.status(200).json({fonte: 'DefiLlama (USDT + USDC)', t: Date.now(), agora, sem, mes, d7: (agora / sem - 1) * 100, d30: (agora / mes - 1) * 100});
  } catch (e) { res.setHeader('Cache-Control', 'no-store'); return res.status(502).json({erro: 'DefiLlama não respondeu'}); }
  finally { clearTimeout(to); }
}
async function serie(nome, ini, ms = 9000, neg = false) {
  const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), ms);
  try {
    const r = await fetch(`https://bitcoin-data.com/v1/${nome}?startday=${ini}`, {headers: {Accept: 'application/json', 'User-Agent': 'bitcoin-hoje'}, signal: ctl.signal});
    if (!r.ok) { ERR.push(`${nome}: HTTP ${r.status}`); return null; } const j = await r.json(); if (!Array.isArray(j)) { ERR.push(`${nome}: resposta sem lista`); return null; }
    // o nome do campo do valor muda por série: pega o campo que não é a data
    return j.map(x => { const k = Object.keys(x).find(c => c !== 'd' && c !== 'unixTs' && isFinite(parseFloat(x[c]))); return [String(x.d), k ? parseFloat(x[k]) : NaN]; })
      .filter(x => /^\d{4}-\d{2}-\d{2}$/.test(x[0]) && (neg ? isFinite(x[1]) : x[1] > 0)).sort((a, b) => a[0] < b[0] ? -1 : 1);
  } catch (e) { ERR.push(`${nome}: ${e && e.name === 'AbortError' ? 'demorou demais' : 'falhou'}`); return null; } finally { clearTimeout(to); }
}
// v171: custo do longo prazo, separado (veja o topo)
async function lth(res) {
  res.setHeader('Access-Control-Allow-Origin', '*'); ERR.length = 0;
  const L = await serie(SERIES.lth, '2012-01-01', 25000);
  if (!(L && L.length > 30)) { res.setHeader('Cache-Control', 'no-store'); return res.status(502).json({erro: 'BGeometrics não respondeu (pode ser o limite do plano grátis: 10 por hora, 15 por dia)', det: ERR.slice(0, 2)}); }
  res.setHeader('Cache-Control', 's-maxage=86400, stale-while-revalidate=172800');
  return res.status(200).json({fonte: 'BGeometrics (bitcoin-data.com)', t: Date.now(), lth: L.map(x => [x[0], Math.round(x[1])])});
}
// v179: lucro/prejuízo realizado líquido (reserva; veja o topo)
async function nrpl(res) {
  res.setHeader('Access-Control-Allow-Origin', '*'); ERR.length = 0;
  const L = await serie('nrpl-usd', '2012-01-01', 25000, true);
  if (!(L && L.length > 200)) { res.setHeader('Cache-Control', 'no-store'); return res.status(502).json({erro: 'BGeometrics não respondeu (pode ser o limite do plano grátis: 10 por hora, 15 por dia)', det: ERR.slice(0, 2)}); }
  res.setHeader('Cache-Control', 's-maxage=86400, stale-while-revalidate=172800');
  return res.status(200).json({fonte: 'BGeometrics (bitcoin-data.com)', t: Date.now(), nrpl: L.map(x => [x[0], Math.round(x[1])])});
}
// v161: BTC e stablecoins (USDT + USDC) nas carteiras públicas das maiores corretoras (DefiLlama, transparência de corretoras, grátis).
// A resposta grátis de cada corretora é grande (15 a 50 MB, histórico inteiro); só a parte final (saldo dos últimos dias) é lida.
// GET /api/onchain?q=cex  →  {fonte, t, cx: [nomes], btc, btc7 (BTC), st, st7 (US$), d (data do último saldo), d7 (data de 7 dias antes)}. Cache de 6 horas.
const CEX = [['binance-cex', 'Binance'], ['okx', 'OKX'], ['bybit', 'Bybit'], ['bitfinex', 'Bitfinex']];
async function saldos(slug) {
  const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 25000);
  try {
    const r = await fetch(`https://api.llama.fi/protocol/${slug}`, {headers: {Accept: 'application/json'}, signal: ctl.signal}); if (!r.ok) return null;
    const tx = await r.text(); let T = null;
    // o "tokens" de cima fica logo antes de "currentChainTvls"; se o formato mudar, lê o JSON inteiro
    const fim = tx.lastIndexOf('],"currentChainTvls"'), ini = fim > 0 ? tx.lastIndexOf('"tokens":[', fim) : -1;
    try { T = ini > 0 ? JSON.parse(tx.slice(ini + 9, fim + 1)) : null; } catch (e) { T = null; }
    if (!Array.isArray(T)) { const j = JSON.parse(tx); T = j && j.tokens; }
    if (!Array.isArray(T) || T.length < 10) return null;
    return T.slice(-12).map(x => { const k = x.tokens || {}; return [+x.date * 1000, (+k.BTC || 0), (+k.USDT || 0) + (+k.USDC || 0)]; }).filter(x => x[0] > 0 && x[1] > 0);
  } catch (e) { return null; } finally { clearTimeout(to); }
}
async function cex(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  let btc = 0, btc7 = 0, st = 0, st7 = 0, d = 0, d7 = 0; const cx = [];
  for (const [slug, nome] of CEX) { // uma por vez, para não juntar 130 MB na memória
    const S = await saldos(slug); if (!S || S.length < 8) continue; const u = S[S.length - 1], b = S.filter(x => x[0] <= u[0] - 7 * 864e5 + 6 * 36e5).pop();
    if (!b) continue; btc += u[1]; btc7 += b[1]; st += u[2]; st7 += b[2]; d = Math.max(d, u[0]); d7 = Math.max(d7, b[0]); cx.push(nome); }
  if (cx.length < 2) { res.setHeader('Cache-Control', 'no-store'); return res.status(502).json({erro: 'DefiLlama não respondeu'}); }
  res.setHeader('Cache-Control', 's-maxage=21600, stale-while-revalidate=86400');
  return res.status(200).json({fonte: 'DefiLlama (carteiras públicas das corretoras)', t: Date.now(), cx, btc: Math.round(btc), btc7: Math.round(btc7), st: Math.round(st), st7: Math.round(st7), d, d7});
}
export default async function handler(req, res) {
  if (req.query && req.query.q === 'cex') return cex(res);
  if (req.query && req.query.q === 'stable') return stable(res);
  if (req.query && req.query.q === 'lth') return lth(res);
  if (req.query && req.query.q === 'nrpl') return nrpl(res);
  const ini = new Date(Date.now() - 75 * 864e5).toISOString().slice(0, 10);
  const [g10k, g1k, sth, lthR] = await Promise.all([serie(SERIES.g10k, ini), serie(SERIES.g1k, ini), serie(SERIES.sth, ini), serie(SERIES.lth, ini)]);
  const okL = lthR && lthR.length > 3;
  res.setHeader('Access-Control-Allow-Origin', '*');
  const okS = sth && sth.length > 3;
  if (!(g10k && g10k.length > 8) && !okS && !okL) { res.setHeader('Cache-Control', 'no-store'); return res.status(502).json({erro: 'BGeometrics não respondeu (pode ser o limite diário do plano grátis)'}); }
  res.setHeader('Cache-Control', 's-maxage=43200, stale-while-revalidate=86400');
  return res.status(200).json({fonte: 'BGeometrics (bitcoin-data.com)', g10k: g10k && g10k.length > 8 ? g10k : null, g1k: g1k && g1k.length > 8 ? g1k : null, sth: okS ? sth : null, lth: okL ? lthR.map(x => [x[0], Math.round(x[1])]) : null});
}

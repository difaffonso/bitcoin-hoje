// Velas de ações americanas e do S&P 500 para o gráfico do app (o Bitcoin continua vindo da OKX, direto do navegador).
// Fonte: API pública de gráficos do Yahoo Finance, sem chave. Esta função só repassa os dados, porque o Yahoo não aceita
// chamadas feitas direto do navegador de outro site.
// GET /api/velas?s=NVDA  (ou s=^GSPC para o S&P 500)
// Resposta: {s, nome, moeda, aberto, atraso, preco, t, tf: {'4h': [...], '1D': [...], '3D': [...], '1W': [...], '1M': [...]}}
// Cada vela: [início em ms UTC, abertura, máxima, mínima, fechamento, volume]
// - 1D: um pregão, com a hora 00:00 UTC da data do pregão (como as velas diárias da OKX).
// - 4h: cada pregão vira duas velas, das 9h30 às 13h30 e das 13h30 às 16h de Nova York (como no TradingView), com a hora real de início.
// - 3D: três pregões seguidos, contados desde o primeiro pregão de 2015, para a divisão não mudar de um dia para o outro.
// - 1W: pregões da semana (segunda a sexta), com a data da segunda. 1M: pregões do mês, com o dia 1.

const INICIO = 1420070400; // 1 jan 2015 00:00 UTC
const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15';

async function yahoo(sym, qs) {
  let ultimoErro = '';
  for (const host of ['query1.finance.yahoo.com', 'query2.finance.yahoo.com']) {
    const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 8000);
    try {
      const r = await fetch(`https://${host}/v8/finance/chart/${encodeURIComponent(sym)}?${qs}`, {headers: {'User-Agent': UA, Accept: 'application/json'}, signal: ctl.signal});
      if (!r.ok) { ultimoErro = `${host} ${r.status}`; continue; }
      const j = await r.json(), res = j && j.chart && j.chart.result && j.chart.result[0];
      if (res && Array.isArray(res.timestamp)) return res;
      ultimoErro = `${host} sem dados`;
    } catch (e) { ultimoErro = `${host} ${e.name || 'erro'}`; } finally { clearTimeout(to); }
  }
  throw new Error(ultimoErro || 'sem resposta');
}

const r4 = v => Math.round(v * 10000) / 10000;
const linhas = res => {
  const q = (res.indicators && res.indicators.quote && res.indicators.quote[0]) || {}, out = [];
  res.timestamp.forEach((t, i) => {
    const o = q.open && q.open[i], h = q.high && q.high[i], l = q.low && q.low[i], c = q.close && q.close[i], v = q.volume && q.volume[i];
    if ([o, h, l, c].every(x => typeof x === 'number' && isFinite(x) && x > 0)) out.push([t, o, h, l, c, typeof v === 'number' && isFinite(v) ? v : 0]);
  });
  return out;
};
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
  if (!/^\^?[A-Z][A-Z0-9.\-]{0,9}$/.test(s)) { res.statusCode = 400; return res.end(JSON.stringify({erro: 'símbolo inválido'})); }
  try {
    const agora = Math.floor(Date.now() / 1000);
    const [d, h] = await Promise.all([
      yahoo(s, `interval=1d&period1=${INICIO}&period2=${agora + 86400}&includePrePost=false`),
      yahoo(s, `interval=60m&period1=${agora - 700 * 86400}&period2=${agora + 3600}&includePrePost=false`).catch(() => null)]);
    const m = d.meta || {}, off = typeof m.gmtoffset === 'number' ? m.gmtoffset : -18000;
    const dia = t => Math.floor((t + off) / 86400); // data do pregão em Nova York, em dias desde 1970

    // diário: uma vela por data; se o Yahoo repetir o dia (vela de agora), fica a mais recente
    const porDia = new Map(); linhas(d).forEach(r => porDia.set(dia(r[0]), [dia(r[0]) * 86400, r[1], r[2], r[3], r[4], r[5]]));
    const D1 = [...porDia.values()].sort((a, b) => a[0] - b[0]);
    const D3 = junta(D1, (r, i) => Math.floor(i / 3), (k, r) => r[0]);
    const W1 = junta(D1, r => { const n = r[0] / 86400; return n - ((n + 3) % 7); }, k => k * 86400);
    const M1 = junta(D1, r => { const x = new Date(r[0] * 1000); return x.getUTCFullYear() * 12 + x.getUTCMonth(); }, k => Date.UTC(Math.floor(k / 12), k % 12, 1) / 1000);
    // 4h: dentro de cada pregão, as 4 primeiras velas de 1 hora (9h30 a 13h30) e o resto (13h30 a 16h)
    let H4 = [];
    if (h) {
      const hr = linhas(h).sort((a, b) => a[0] - b[0]), pos = new Map();
      H4 = junta(hr, r => { const k = dia(r[0]), n = pos.get(k) || 0; pos.set(k, n + 1); return k * 2 + (n < 4 ? 0 : 1); }, (k, r) => r[0]);
    }
    const p = m.currentTradingPeriod && m.currentTradingPeriod.regular;
    const corpo = {
      s, nome: m.longName || m.shortName || s, moeda: m.currency || 'USD',
      aberto: !!(p && agora >= p.start && agora < p.end),
      atraso: typeof m.exchangeDataDelayedBy === 'number' ? m.exchangeDataDelayedBy : null,
      preco: typeof m.regularMarketPrice === 'number' ? m.regularMarketPrice : null,
      t: Date.now(),
      tf: {'4h': sai(H4.slice(-1000)), '1D': sai(D1.slice(-1600)), '3D': sai(D3), '1W': sai(W1), '1M': sai(M1)}};
    res.setHeader('Cache-Control', 'public, max-age=30');
    res.setHeader('Vercel-CDN-Cache-Control', 'public, s-maxage=60, stale-while-revalidate=300');
    res.statusCode = 200; res.end(JSON.stringify(corpo));
  } catch (e) {
    res.statusCode = 502; res.end(JSON.stringify({erro: 'não consegui buscar as velas agora', detalhe: String(e && e.message || e)}));
  }
};

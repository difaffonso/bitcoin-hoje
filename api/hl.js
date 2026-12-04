// Mapa de liquidação do BTC na Hyperliquid, só com as maiores contas (a API pública não tem consulta de todas as posições).
// Lê a lista pública de contas (leaderboard), pega as de maior saldo e as de maior volume no mês e consulta a posição de cada uma (clearinghouseState, peso 2).
// N = 350 → 700 de peso, abaixo do limite de 1200 por minuto por IP. A resposta fica em cache na Vercel por 10 minutos.
// GET /api/hl → {t, px, contas, lidas, com_btc, passo, faixas: [[nível, compradas US$, vendidas US$]], ...}
const N = 350, N_SALDO = 150, LOTE = 25;
const INFO = 'https://api.hyperliquid.xyz/info', LISTA = 'https://stats-data.hyperliquid.xyz/Mainnet/leaderboard';
let cacheLista = null; // {t, end: [...]} guardado enquanto a função fica quente

const comTempo = async (u, opt, ms) => { const c = new AbortController(), t = setTimeout(() => c.abort(), ms);
  try { const r = await fetch(u, Object.assign({signal: c.signal}, opt)); if (!r.ok) throw new Error('HTTP ' + r.status); return await r.json(); } finally { clearTimeout(t); } };
const info = (corpo, ms = 8000) => comTempo(INFO, {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(corpo)}, ms);

async function maiores() {
  if (cacheLista && Date.now() - cacheLista.t < 3600e3) return cacheLista.end;
  const j = await comTempo(LISTA, {headers: {Accept: 'application/json'}}, 20000);
  const rows = (j && (j.leaderboardRows || j.rows)) || [];
  // metade pelo saldo (as baleias) e o resto pelo volume do mês (quem opera mais, que costuma ter perpétuo de BTC aberto)
  const vlm = r => { const w = (r.windowPerformances || []).find(x => x && x[0] === 'month'); return w ? +w[1].vlm || 0 : 0; };
  const ok = rows.map(r => ({u: r.ethAddress || r.user, v: +r.accountValue || 0, m: vlm(r)})).filter(r => /^0x[0-9a-fA-F]{40}$/.test(r.u));
  const set = new Set(ok.slice().sort((a, b) => b.v - a.v).slice(0, N_SALDO).map(r => r.u));
  for (const r of ok.slice().sort((a, b) => b.m - a.m)) { if (set.size >= N) break; set.add(r.u); }
  const end = [...set];
  if (!end.length) throw new Error('lista vazia');
  cacheLista = {t: Date.now(), end};
  return end;
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  try {
    const [end, mids] = await Promise.all([maiores(), info({type: 'allMids'})]);
    const px = +mids.BTC;
    if (!(px > 0)) throw new Error('sem preço');
    const pos = []; let lidas = 0;
    for (let i = 0; i < end.length; i += LOTE) {
      const R = await Promise.allSettled(end.slice(i, i + LOTE).map(u => info({type: 'clearinghouseState', user: u})));
      R.forEach(r => { if (r.status !== 'fulfilled' || !r.value) return; lidas++;
        (r.value.assetPositions || []).forEach(a => { const p = a && a.position; if (!p || p.coin !== 'BTC') return;
          const szi = +p.szi, lq = +p.liquidationPx, usd = Math.abs(+p.positionValue || szi * px);
          if (szi && lq > 0 && usd > 0) pos.push([lq, usd, szi > 0 ? 1 : 0, +(p.leverage && p.leverage.value) || 0]); }); });
    }
    const passo = px < 100000 ? 500 : 1000, b = new Map();
    pos.forEach(([lq, usd, lado]) => { const k = Math.floor(lq / passo) * passo, e = b.get(k) || [0, 0]; e[lado ? 0 : 1] += usd; b.set(k, e); });
    const lo = Math.floor(px * 0.5 / passo) * passo, hi = Math.ceil(px * 1.75 / passo) * passo, faixas = [];
    for (let k = lo; k <= hi; k += passo) { const e = b.get(k); if (e) faixas.push([k, Math.round(e[0]), Math.round(e[1])]); }
    const soma = (f, i) => faixas.filter(f).reduce((q, x) => q + x[i], 0);
    const lg = pos.filter(x => x[2]), sh = pos.filter(x => !x[2]);
    const out = {t: Date.now(), px, contas: end.length, lidas, com_btc: pos.length, passo, faixas,
      compradas_usd: Math.round(lg.reduce((q, x) => q + x[1], 0)), vendidas_usd: Math.round(sh.reduce((q, x) => q + x[1], 0)),
      fora_faixa: pos.filter(x => x[0] < lo || x[0] >= hi + passo).length,
      compradas_10_abaixo: soma(x => x[0] < px && x[0] >= px * 0.9, 1), vendidas_10_acima: soma(x => x[0] >= px && x[0] <= px * 1.1, 2)};
    res.setHeader('Cache-Control', lidas >= end.length * 0.6 ? 's-maxage=600, stale-while-revalidate=1200' : 's-maxage=60');
    return res.status(200).json(out);
  } catch (e) {
    res.setHeader('Cache-Control', 'no-store');
    return res.status(502).json({erro: e.name === 'AbortError' ? 'Hyperliquid demorou' : 'Hyperliquid não respondeu', det: String(e.message || e).slice(0, 80)});
  }
}

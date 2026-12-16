// Velas de 1 hora do BTC-USD na Coinbase (API pública, sem chave), para o prêmio da Coinbase no bloco Baleias.
// Passa por aqui para não depender da Coinbase aceitar chamadas direto do navegador.
// GET /api/coinbase  →  {fonte, horas: [[início da hora em ms, fechamento em US$], ...]} em ordem de tempo (~300 horas)
// v210: GET /api/coinbase?q=livro  →  ordens esperando (resumo do livro de ordens; ver api/_livro.js). Cache de 60 s.
//   Devolve só o resumo das faixas e o estado delas pelo histórico e.livro do alertas/estado.json;
//   nunca devolve aparelhos, inscrições, alertas ou chaves daquele arquivo.
const A = require('./_alertas-comum.js');
const LB = require('./_livro.js');

let VIVO = null, VIVO_T = 0, HIST = null, HIST_T = 0;
async function historico() {
  if (HIST && Date.now() - HIST_T < 10 * 60e3) return HIST; // o histórico muda 1 vez por hora; poupa leituras do Blob
  if (!A.temGuarda()) return [];
  try { const e = await A.ler(); HIST = Array.isArray(e.livro) ? e.livro : []; HIST_T = Date.now(); } catch (er) { HIST = HIST || []; }
  return HIST;
}

async function livro(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  try {
    if (!VIVO || Date.now() - VIVO_T > 60e3) {
      const [R, H] = await Promise.all([LB.leitura(8000), historico()]);
      if (R.erro) { res.setHeader('Cache-Control', 'no-store'); return res.status(502).json({erro: R.erro, faltou: Object.keys(R.erros || {}), erros: R.erros}); }
      const E = LB.estados(R, H);
      VIVO = {t: R.t, p: R.p, passo: LB.LV.passo, fontes: ['Coinbase', 'Bitstamp'].filter((x, i) => R.f & (1 << i)),
        faltou: Object.keys(R.erros || {}), erros: R.erros, hist: {n: E.n, horas: E.horas, ult: H.length ? H[H.length - 1].t : null},
        compra: E.compra, venda: E.venda, sumidas: E.sumidas, mediana: E.med, total: E.total, degraus: E.degraus, corte: E.corte, binance: LB.resumoBn(R), cortes: LB.LV};
      VIVO_T = Date.now();
    }
    res.setHeader('Cache-Control', 's-maxage=60, stale-while-revalidate=60');
    return res.status(200).json(VIVO);
  } catch (e) {
    res.setHeader('Cache-Control', 'no-store');
    return res.status(500).json({erro: 'falha no livro', detalhe: String(e && e.message || e).slice(0, 120)});
  }
}

module.exports = async (req, res) => {
  if (req.query && req.query.q === 'livro') return livro(req, res);
  const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 8000);
  try {
    const r = await fetch('https://api.exchange.coinbase.com/products/BTC-USD/candles?granularity=3600',
      {headers: {Accept: 'application/json', 'User-Agent': 'bitcoin-hoje'}, signal: ctl.signal});
    const j = r.ok ? await r.json() : null;
    if (!Array.isArray(j) || j.length < 48) throw new Error('sem velas');
    const horas = j.map(a => [+a[0] * 1000, +a[4]]).filter(a => a[0] > 0 && a[1] > 0).sort((a, b) => a[0] - b[0]);
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate=600');
    return res.status(200).json({fonte: 'Coinbase', horas});
  } catch (e) {
    res.setHeader('Cache-Control', 'no-store');
    return res.status(502).json({erro: e.name === 'AbortError' ? 'Coinbase demorou' : 'Coinbase não respondeu'});
  } finally { clearTimeout(to); }
};

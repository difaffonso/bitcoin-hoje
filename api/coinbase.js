// Velas de 1 hora do BTC-USD na Coinbase (API pública, sem chave), para o prêmio da Coinbase no bloco Baleias.
// Passa por aqui para não depender da Coinbase aceitar chamadas direto do navegador.
// GET /api/coinbase  →  {fonte, horas: [[início da hora em ms, fechamento em US$], ...]} em ordem de tempo (~300 horas)
export default async function handler(req, res) {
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
}

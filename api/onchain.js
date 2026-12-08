// Saldo das carteiras grandes (on-chain), da API grátis da BGeometrics (bitcoin-data.com), sem chave (v154).
// É o mesmo tipo de dado do gráfico "Mega Whale": quanto BTC está em endereços com mais de 10 mil BTC e com 1 mil a 10 mil.
// Inclui carteiras de corretoras e de custódia (ETFs), e o plano grátis vem com alguns dias de atraso e limite de 15 consultas
// por dia por endereço; por isso a resposta fica 6 horas no cache do Vercel.
// GET /api/onchain  →  {fonte, g10k: [[AAAA-MM-DD, BTC], ...], g1k: [[AAAA-MM-DD, BTC], ...]}
const SERIES = {g10k: 'coins-addr-10K-BTC', g1k: 'coins-addr-10K-1K-BTC'};
async function serie(nome, ini) {
  const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 9000);
  try {
    const r = await fetch(`https://bitcoin-data.com/v1/${nome}?startday=${ini}`, {headers: {Accept: 'application/json', 'User-Agent': 'bitcoin-hoje'}, signal: ctl.signal});
    if (!r.ok) return null; const j = await r.json(); if (!Array.isArray(j)) return null;
    // o nome do campo do valor muda por série: pega o campo que não é a data
    return j.map(x => { const k = Object.keys(x).find(c => c !== 'd' && c !== 'unixTs'); return [String(x.d), +x[k]]; })
      .filter(x => /^\d{4}-\d{2}-\d{2}$/.test(x[0]) && x[1] > 0).sort((a, b) => a[0] < b[0] ? -1 : 1);
  } catch (e) { return null; } finally { clearTimeout(to); }
}
export default async function handler(req, res) {
  const ini = new Date(Date.now() - 75 * 864e5).toISOString().slice(0, 10);
  const [g10k, g1k] = await Promise.all([serie(SERIES.g10k, ini), serie(SERIES.g1k, ini)]);
  res.setHeader('Access-Control-Allow-Origin', '*');
  if (!(g10k && g10k.length > 8)) { res.setHeader('Cache-Control', 'no-store'); return res.status(502).json({erro: 'BGeometrics não respondeu (pode ser o limite diário do plano grátis)'}); }
  res.setHeader('Cache-Control', 's-maxage=21600, stale-while-revalidate=86400');
  return res.status(200).json({fonte: 'BGeometrics (bitcoin-data.com)', g10k, g1k: g1k && g1k.length > 8 ? g1k : null});
}

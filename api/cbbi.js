// CBBI (Colin Talks Crypto Bitcoin Bull Run Index): a nota do site e os 9 indicadores que a compõem.
// Usa as chaves sem o "2" no fim, que são as que o site mostra por padrão (modo de regressão ligado).
const PARTES = ['PiCycle', 'RUPL', 'RHODL', 'Puell', '2YMA', 'Trolololo', 'MVRV', 'ReserveRisk', 'Woobull'];
const pts = s => Object.entries(s || {}).map(([t, v]) => [+t * 1000, +v]).filter(p => isFinite(p[0]) && isFinite(p[1])).sort((a, b) => a[0] - b[0]);
const iso = t => new Date(t).toISOString().slice(0, 10);
const r3 = v => Math.round(v * 1000) / 1000;
export default async function handler(req, res) {
  const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 9000);
  try {
    const r = await fetch('https://colintalkscrypto.com/cbbi/data/latest.json', {headers: {Accept: 'application/json'}, signal: ctl.signal});
    if (!r.ok) throw new Error('http ' + r.status);
    const j = await r.json(), conf = pts(j.Confidence), preco = new Map(pts(j.Price).map(p => [iso(p[0]), p[1]]));
    if (conf.length < 1000) throw new Error('sem série');
    const serie = conf.map(p => [iso(p[0]), r3(p[1]), Math.round(preco.get(iso(p[0])) || 0)]);
    const partes = PARTES.map(k => { const a = pts(j[k]); return a.length ? [k, r3(a[a.length - 1][1]), iso(a[a.length - 1][0])] : null; }).filter(Boolean);
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Cache-Control', 's-maxage=3600, stale-while-revalidate=21600');
    return res.status(200).json({fonte: 'colintalkscrypto.com/cbbi', data: serie[serie.length - 1][0], nota: serie[serie.length - 1][1], partes, serie});
  } catch (e) { res.setHeader('Cache-Control', 'no-store'); return res.status(502).json({erro: 'CBBI não respondeu'}); }
  finally { clearTimeout(to); }
}

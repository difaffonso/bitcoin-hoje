// Repassa o CBBI (Colin Talks Crypto Bitcoin Bull Run Index), dado público e grátis em colintalkscrypto.com/cbbi/data/latest.json.
// O arquivo original tem ~2,7 MB; aqui sai só o último valor de cada métrica e o histórico diário da nota.
export default async function handler(req, res) {
  const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 9000);
  try {
    const r = await fetch('https://colintalkscrypto.com/cbbi/data/latest.json', {headers: {Accept: 'application/json'}, signal: ctl.signal});
    if (!r.ok) throw new Error('http ' + r.status);
    const j = await r.json(), ultimos = {};
    let conf = null;
    for (const [k, serie] of Object.entries(j)) {
      if (!serie || typeof serie !== 'object') continue;
      const pts = Object.entries(serie).map(([t, v]) => [+t * 1000, +v]).filter(p => isFinite(p[0]) && isFinite(p[1])).sort((a, b) => a[0] - b[0]);
      if (!pts.length) continue;
      ultimos[k] = pts[pts.length - 1];
      if (/confidence/i.test(k)) conf = pts.map(p => [p[0], Math.round(p[1] * 1000) / 1000]);
    }
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Cache-Control', conf ? 's-maxage=3600, stale-while-revalidate=21600' : 'no-store');
    return res.status(conf ? 200 : 502).json({fonte: 'colintalkscrypto.com/cbbi', ultimos, conf});
  } catch (e) {
    res.setHeader('Cache-Control', 'no-store');
    return res.status(502).json({erro: 'CBBI não respondeu'});
  } finally { clearTimeout(to); }
}

// Fluxo diário dos ETFs à vista de Bitcoin nos EUA, da tabela pública da Farside Investors, sem chave.
// Esta função só lê a página e devolve os números, porque a Farside não aceita chamadas feitas direto do navegador de outro site.
// GET /api/etf  →  {fonte, url, dias: [[AAAA-MM-DD, total em US$ mi, IBIT em US$ mi], ...], acumulado_musd}
// Os números saem uma vez por pregão, à noite no horário de Nova York; a resposta fica 30 minutos no cache do Vercel.
const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15';
const MES = {jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12};
const URLS = ['https://farside.co.uk/bitcoin-etf-flow-all-data/', 'https://farside.co.uk/btc/'];
const limpa = h => h.replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const num = t => { t = t.replace(/,/g, '').trim(); if (t === '-' || t === '' || t === '–') return 0;
  const neg = /^\(.*\)$/.test(t); const v = parseFloat(t.replace(/[()]/g, '')); return isFinite(v) ? (neg ? -v : v) : null; };
function le(html) {
  const out = []; let cab = null;
  for (const tr of html.match(/<tr[\s\S]*?<\/tr>/gi) || []) {
    const cel = (tr.match(/<t[dh][\s\S]*?<\/t[dh]>/gi) || []).map(limpa);
    if (cel.length < 3) continue;
    if (!cab && cel.some(c => /^IBIT$/i.test(c)) && cel.some(c => /^Total$/i.test(c))) { cab = cel; continue; }
    const m = /^(\d{1,2}) ([A-Za-z]{3}) (\d{4})$/.exec(cel[0]); if (!m || !cab) continue;
    const mes = MES[m[2].toLowerCase()]; if (!mes) continue;
    const d = `${m[3]}-${String(mes).padStart(2, '0')}-${String(+m[1]).padStart(2, '0')}`;
    const iT = cab.findIndex(c => /^Total$/i.test(c)), iI = cab.findIndex(c => /^IBIT$/i.test(c));
    const tot = num(cel[iT] || ''); if (tot == null) continue;
    out.push([d, tot, num(cel[iI] || '') || 0]);
  }
  const vis = new Map(out.map(r => [r[0], r])); return [...vis.values()].sort((a, b) => a[0] < b[0] ? -1 : 1);
}
export default async function handler(req, res) {
  const erros = [];
  for (const url of URLS) {
    const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 9000);
    try {
      const r = await fetch(url, {headers: {'User-Agent': UA, Accept: 'text/html,application/xhtml+xml', 'Accept-Language': 'en-GB,en;q=0.9'}, signal: ctl.signal});
      if (!r.ok) { erros.push(`${url} ${r.status}`); continue; }
      const dias = le(await r.text());
      if (dias.length < 5) { erros.push(`${url} sem tabela`); continue; }
      res.setHeader('Cache-Control', 's-maxage=1800, stale-while-revalidate=3600');
      res.setHeader('Access-Control-Allow-Origin', '*');
      return res.status(200).json({fonte: 'Farside Investors', url, dias, acumulado_musd: Math.round(dias.reduce((a, r) => a + r[1], 0)), completo: /all-data/.test(url)});
    } catch (e) { erros.push(`${url} ${e.name === 'AbortError' ? 'demorou' : 'falhou'}`); } finally { clearTimeout(to); }
  }
  res.setHeader('Cache-Control', 'no-store');
  return res.status(502).json({erro: 'Farside não respondeu', detalhes: erros});
}

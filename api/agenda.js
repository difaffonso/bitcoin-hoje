// Agenda americana para a Leitura geral (v157): próximas reuniões do Fed (FOMC) e próximas divulgações da inflação (CPI).
// Fontes: federalreserve.gov/monetarypolicy/fomccalendars.htm e bls.gov/schedule/news_release/cpi.htm, lidas como página.
// Esta função só repassa as datas, porque essas páginas não aceitam chamadas feitas direto do navegador de outro site.
// GET /api/agenda  ->  {t, fed: ['AAAA-MM-DD' (dia da decisão)], cpi: ['AAAA-MM-DD'], erros: {fed, cpi}}
// Cache de 24 h na CDN; se uma página bloquear, a lista dela vem vazia e o app mostra "sem dado".

const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15';
const MES = {jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12};
const mesN = t => MES[String(t || '').trim().slice(0, 3).toLowerCase()] || null;
const iso = (a, m, d) => `${a}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

async function pagina(url) {
  const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 9000);
  try {
    const r = await fetch(url, {headers: {'User-Agent': UA, Accept: 'text/html,application/xhtml+xml', 'Accept-Language': 'en-US,en;q=0.9'}, signal: ctl.signal});
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return await r.text();
  } finally { clearTimeout(to); }
}

// Fed: cada ano é um bloco "2026 FOMC Meetings"; cada reunião tem o mês ("January" ou "Apr/May") e os dias ("27-28", "16-17*", "30-1")
function fed(html) {
  const out = [], partes = html.split(/(\d{4}) FOMC Meetings/);
  for (let i = 1; i < partes.length; i += 2) {
    const ano = +partes[i], bloco = partes[i + 1] || '', re = /fomc-meeting__month[^>]*>\s*(?:<strong>)?\s*([A-Za-z/]+)[\s\S]*?fomc-meeting__date[^>]*>\s*([^<]*)</g;
    let m; while ((m = re.exec(bloco))) {
      const meses = m[1].split('/').map(mesN).filter(Boolean), dias = (m[2].match(/\d{1,2}/g) || []).map(Number);
      if (!meses.length || !dias.length) continue;
      const mm = meses[meses.length - 1], dd = dias[dias.length - 1];
      if (dd >= 1 && dd <= 31) out.push(iso(ano, mm, dd));
    }
  }
  return [...new Set(out)].sort();
}
// CPI: a tabela traz o mês de referência ("November 2026", sem dia) e a data de divulgação ("Dec. 10, 2026")
function cpi(html) {
  const out = [], txt = html.replace(/<[^>]+>/g, ' '), re = /\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s+(\d{1,2}),\s+(20\d{2})\b/g;
  let m; while ((m = re.exec(txt))) out.push(iso(+m[3], mesN(m[1]), +m[2]));
  return [...new Set(out)].sort();
}

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  const erros = {};
  const [f, c] = await Promise.all([
    pagina('https://www.federalreserve.gov/monetarypolicy/fomccalendars.htm').then(fed).catch(e => { erros.fed = String(e && e.message || e); return []; }),
    pagina('https://www.bls.gov/schedule/news_release/cpi.htm').then(cpi).catch(e => { erros.cpi = String(e && e.message || e); return []; })]);
  if (!f.length && !erros.fed) erros.fed = 'página sem datas';
  if (!c.length && !erros.cpi) erros.cpi = 'página sem datas';
  const ok = f.length && c.length;
  res.setHeader('Cache-Control', 'public, max-age=3600');
  res.setHeader('Vercel-CDN-Cache-Control', ok ? 'public, s-maxage=86400, stale-while-revalidate=86400' : 'public, s-maxage=900');
  res.statusCode = 200; res.end(JSON.stringify({t: Date.now(), fed: f, cpi: c, erros}));
};

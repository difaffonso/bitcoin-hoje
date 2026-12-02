const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15';
const U = [
 'https://quote.cnbc.com/quote-html-webservice/restQuote/symbolType/symbol?symbols=NVDA%7C.SPX%7CEUR%3D%7CWEGE3-BR%7C.SMLL%7C.SMLL-BR%7CSMLL%7CGEV%7CABT%7C.BVSP&requestMethod=itv&noform=1&partnerId=2&fund=1&exthrs=1&output=json&events=1',
 'https://ts-api.cnbc.com/harmony/app/bars/WEGE3-BR/5M/20261130000000/20261202235959/adjusted/EST5EDT.json',
 'https://ts-api.cnbc.com/harmony/app/bars/EUR=/5M/20261130000000/20261202235959/adjusted/EST5EDT.json',
 'https://query1.finance.yahoo.com/v8/finance/chart/WEGE3.SA?range=1d&interval=5m',
 'https://query2.finance.yahoo.com/v7/finance/quote?symbols=WEGE3.SA',
 'https://brapi.dev/api/quote/WEGE3',
 'https://www.google.com/finance/quote/WEGE3:BVMF',
 'https://cotacao.b3.com.br/mds/api/v1/instrumentQuotation/WEGE3',
 'https://cotacao.b3.com.br/mds/api/v1/instrumentQuotation/SMLL',
 'https://api.nasdaq.com/api/quote/NVDA/info?assetclass=stocks',
];
module.exports = async (req, res) => {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  const out = await Promise.all(U.map(async u => { try { const c = new AbortController(); setTimeout(() => c.abort(), 9000);
    const r = await fetch(u, {headers: {'User-Agent': UA, Accept: 'application/json,text/html'}, signal: c.signal}); const t = await r.text();
    return {u, st: r.status, t: t.slice(0, 1500)}; } catch (e) { return {u, err: String(e)}; } }));
  res.end(JSON.stringify(out));
};

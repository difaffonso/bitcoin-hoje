// Partes comuns dos alertas de preço: guarda (Vercel Blob privado), chaves do aviso (Web Push) e preços.
// O estado fica num só arquivo privado, alertas/estado.json:
// {v: 1, vapid: {pub, priv}, devs: {<aparelho>: {h, sub, alertas: [{id, ativo, p, dir, criado, disp?, dp?, o?, rot?, rea?}], visto}}}
// - h: hash da chave secreta do aparelho (só quem tem a chave muda os alertas daquele aparelho)
// - sub: a inscrição de aviso do navegador (Web Push), ou null
// - dir: 'acima' (avisa quando o preço sobe até p) ou 'abaixo' (quando cai até p)
// - disp: quando o servidor viu o preço tocar (ms), dp: o preço naquele momento
// - v169: o: 'plano' marca os alertas automáticos dos degraus da escada; rot: rótulo curto (até 40 letras, ex. "2º degrau de venda");
//   rea: quando o servidor rearmou o alerta do plano (o preço se afastou 5% do nível depois de tocar)
// Arquivos que começam com _ não viram endereço no Vercel.

const {get, put} = require('@vercel/blob');
const webpush = require('web-push');
const crypto = require('crypto');

const ARQ = 'alertas/estado.json';
const ATIVOS = {BTC: 'BTC', NVDA: 'NVDA', CCJ: 'CCJ', VST: 'VST', MSTR: 'MSTR', MRVL: 'MRVL', SPX: 'S&P 500'};
const CNBC = {SPX: '.SPX'};
const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15';

// a guarda vem do Vercel Blob ligado ao projeto (variável BLOB_READ_WRITE_TOKEN, ou BLOB_STORE_ID com o token OIDC)
const temGuarda = () => !!(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID);
async function ler() {
  let r = null;
  try { r = await get(ARQ, {access: 'private', useCache: false}); } catch (e) { if (!/not.?found|404/i.test(String(e && (e.message || e.name)))) throw e; }
  if (!r || r.statusCode !== 200 || !r.stream) return {v: 1, devs: {}};
  const j = JSON.parse(await new Response(r.stream).text());
  if (!j.devs || typeof j.devs !== 'object') j.devs = {};
  return j;
}
async function grava(e) {
  await put(ARQ, JSON.stringify(e), {access: 'private', allowOverwrite: true, addRandomSuffix: false, contentType: 'application/json', cacheControlMaxAge: 60});
}
// chaves do aviso: criadas na primeira vez e guardadas no próprio arquivo privado
function garanteVapid(e) {
  if (e.vapid && e.vapid.pub && e.vapid.priv) return false;
  const k = webpush.generateVAPIDKeys(); e.vapid = {pub: k.publicKey, priv: k.privateKey}; return true;
}
const hash = k => crypto.createHash('sha256').update(String(k)).digest('hex');

// só serviços de aviso conhecidos (Apple, Google, Mozilla, Microsoft), para a função não mandar nada a outros endereços
const SERV = [/^web\.push\.apple\.com$/, /^fcm\.googleapis\.com$/, /^updates\.push\.services\.mozilla\.com$/, /\.notify\.windows\.com$/, /^push\.services\.mozilla\.com$/];
function subOk(s) {
  if (!s || typeof s !== 'object' || typeof s.endpoint !== 'string' || s.endpoint.length > 1000) return false;
  let u; try { u = new URL(s.endpoint); } catch (e) { return false; }
  if (u.protocol !== 'https:' || !SERV.some(r => r.test(u.hostname))) return false;
  const k = s.keys || {}; return typeof k.p256dh === 'string' && typeof k.auth === 'string' && k.p256dh.length < 200 && k.auth.length < 100;
}
const limpaSub = s => ({endpoint: s.endpoint, keys: {p256dh: s.keys.p256dh, auth: s.keys.auth}});

// motivo de um envio recusado, como o serviço de aviso devolve (ex.: "403 BadJwtToken"); sem dados do aparelho
function motivo(er) { let r = ''; try { r = JSON.parse(er.body).reason || ''; } catch (x) { r = String(er && er.body || er && er.message || '').slice(0, 60); }
  return ((er && er.statusCode ? er.statusCode + ' ' : '') + r).replace(/[^\w .:-]/g, '').trim().slice(0, 80) || 'sem resposta'; }
async function avisa(e, sub, dados) {
  return webpush.sendNotification(sub, JSON.stringify(dados), {
    vapidDetails: {subject: 'https://bitcoin-hoje-inky.vercel.app', publicKey: e.vapid.pub, privateKey: e.vapid.priv},
    TTL: 6 * 3600, urgency: 'high', topic: String(dados.tag || 'alerta').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 32) || 'alerta'});
}

async function pega(u, ms = 9000, h = {}) {
  const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), ms);
  try { const r = await fetch(u, {headers: Object.assign({Accept: 'application/json'}, h), signal: ctl.signal}); return r.ok ? await r.json() : null; }
  catch (e) { return null; } finally { clearTimeout(to); }
}
// velas de 1 minuto do Bitcoin desde "desde" (ms): máxima, mínima e último preço. OKX, e a Binance de reserva.
async function extremosBTC(desde) {
  const n = Math.max(2, Math.min(100, Math.ceil((Date.now() - desde) / 60000) + 1));
  let rows = null;
  const j = await pega(`https://www.okx.com/api/v5/market/candles?instId=BTC-USDT&bar=1m&limit=${n}`);
  if (j && j.code === '0' && Array.isArray(j.data) && j.data.length) rows = j.data.map(a => [+a[0], +a[2], +a[3], +a[4]]);
  else { const b = await pega(`https://data-api.binance.vision/api/v3/klines?symbol=BTCUSDT&interval=1m&limit=${n}`); if (Array.isArray(b) && b.length) rows = b.map(a => [+a[0], +a[2], +a[3], +a[4]]); }
  if (!rows) return null;
  rows = rows.filter(r => r.every(isFinite) && r[1] > 0).sort((a, b) => a[0] - b[0]);
  if (!rows.length) return null;
  return {barras: rows, ult: rows[rows.length - 1][3]};
}
// ações: barras de 30 minutos da CNBC (as mesmas do gráfico), dos últimos 3 dias
async function extremosAcao(k) {
  const sym = CNBC[k] || k, et = d => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', {timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit'}).formatToParts(d).map(x => [x.type, x.value])); return `${p.year}${p.month}${p.day}`; };
  const ini = et(new Date(Date.now() - 3 * 864e5)) + '000000', fim = et(new Date()) + '235959';
  const j = await pega(`https://ts-api.cnbc.com/harmony/app/bars/${encodeURIComponent(sym)}/30M/${ini}/${fim}/adjusted/EST5EDT.json`, 9000, {'User-Agent': UA});
  const b = j && j.barData && j.barData.priceBars; if (!Array.isArray(b) || !b.length) return null;
  const rows = b.map(x => [+x.tradeTimeinMills, +x.high, +x.low, +x.close]).filter(r => r.every(isFinite) && r[1] > 0).sort((a, c) => a[0] - c[0]);
  if (!rows.length) return null;
  return {barras: rows, ult: rows[rows.length - 1][3], passo: 30 * 60000};
}
// tocou? Só contam as barras que começaram depois de o alerta ser criado, mais o último preço.
function tocou(a, ex) {
  if (!ex) return null; const passo = ex.passo || 60000;
  let hi = ex.ult, lo = ex.ult;
  ex.barras.forEach(r => { if (r[0] >= a.criado && r[0] + passo > a.criado) { if (r[1] > hi) hi = r[1]; if (r[2] < lo) lo = r[2]; } });
  if (a.dir === 'acima' ? hi >= a.p : lo <= a.p) return {ult: ex.ult, ext: a.dir === 'acima' ? hi : lo};
  return null;
}
const fP = v => v >= 1000 ? Math.round(v).toLocaleString('pt-BR') : v.toLocaleString('pt-BR', {minimumFractionDigits: 2, maximumFractionDigits: 2});
// v225: rot "seu Nº nível de recompra" = recompra do Diego (pk c0..c2 no app): "Chegou no seu nível de recompra"
// alertas do plano (v169): venda a 3% abaixo do degrau (o mesmo corte LIM.degrau do app), então o degrau é p / 0,97; recompra no alvo
const DEG = 0.03;
const textoAviso = (a, ult) => Object.assign(a.o === 'plano' && a.rot ? (a.dir === 'acima'
  ? {titulo: `Bitcoin a 3% do ${a.rot} (US$ ${fP(a.p / (1 - DEG))})`, corpo: `Veja se a Venda do plano ligou. Agora: ${fP(ult)}.`}
  : {titulo: `Bitcoin no ${a.rot} (US$ ${fP(a.p)})`, corpo: /nível de recompra/.test(a.rot) ? `Chegou no seu nível de recompra. Agora: ${fP(ult)}.` : `Pelo plano, recomprar o que vendeu nesse degrau. Agora: ${fP(ult)}.`})
  : {titulo: `${ATIVOS[a.ativo] || a.ativo} ${a.dir === 'acima' ? 'subiu até' : 'caiu até'} ${fP(a.p)}`, corpo: `Seu alerta de preço tocou. Agora: ${fP(ult)}.`},
  {tag: a.id, url: '/?alerta=' + encodeURIComponent(a.ativo)});
// depois de tocar, o alerta do plano volta a armar quando o preço se afasta 5% do nível (para baixo na venda, para cima na recompra)
const rearma = (a, ult) => a.o === 'plano' && !!a.disp && ult > 0 && (a.dir === 'acima' ? ult <= a.p * 0.95 : ult >= a.p * 1.05);

function cors(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
}
const manda = (res, cod, j) => { res.statusCode = cod; res.end(JSON.stringify(j)); };
async function corpo(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') { try { return JSON.parse(req.body); } catch (e) { return null; } }
  return await new Promise(ok => { let s = ''; req.on('data', c => { s += c; if (s.length > 100000) req.destroy(); }); req.on('end', () => { try { ok(JSON.parse(s)); } catch (e) { ok(null); } }); req.on('error', () => ok(null)); });
}

module.exports = {temGuarda, ler, grava, garanteVapid, hash, subOk, limpaSub, avisa, motivo, extremosBTC, extremosAcao, tocou, textoAviso, rearma, ATIVOS, cors, manda, corpo};

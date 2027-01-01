// Partes comuns dos alertas de preço: guarda (Vercel Blob privado), chaves do aviso (Web Push) e preços.
// O estado fica num só arquivo privado, alertas/estado.json:
// {v: 1, vapid: {pub, priv}, devs: {<aparelho>: {h, sub, alertas: [{id, ativo, p, dir, criado, disp?, dp?, o?, rot?, rea?}], visto}}}
// - h: hash da chave secreta do aparelho (só quem tem a chave muda os alertas daquele aparelho)
// - sub: a inscrição de aviso do navegador (Web Push), ou null
// - dir: 'acima' (avisa quando o preço sobe até p) ou 'abaixo' (quando cai até p)
// - disp: quando o servidor viu o preço tocar (ms), dp: o preço naquele momento
// - v246: o: 'plano' marca os alertas automáticos do Repique; rot: 'Repique venda', 'Repique recompra' ou 'Repique desistir';
//   rea: quando o servidor rearmou o alerta do plano (o preço se afastou 5% do nível depois de tocar)
// - v253: av: {<chave>: false} só o que está desligado na tela "Avisos no iPhone" (baleias seguem em bal); hist: os 20 últimos avisos
//   que saíram, do mais novo para o mais velho, {t, titulo, corpo, url}. No arquivo, chec: hora da última checagem (gravada 1 vez por hora)
// - v268: r: {t1, p1, t2, p2} (horas em ms, t1 < t2) = alerta numa reta inclinada do Gráfico: vale o valor da reta na hora de cada vela, não o p
//   (p = valor da reta quando o alerta foi criado); rp: o valor da reta no toque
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
// a Apple só aceita topic que seja base64url de verdade: "teste", "regra-fim" e "regra-limpeza" (sobra 1 letra depois dos grupos de 4) davam
// 400 BadWebPushTopic e o aviso não saía. O resumo tem sempre 32 letras válidas; a mesma tag dá sempre o mesmo topic.
const topico = tag => crypto.createHash('sha256').update(String(tag || 'alerta')).digest('base64url').slice(0, 32);
async function avisa(e, sub, dados) {
  return webpush.sendNotification(sub, JSON.stringify(dados), {
    vapidDetails: {subject: 'https://bitcoin-hoje-inky.vercel.app', publicKey: e.vapid.pub, privateKey: e.vapid.priv},
    TTL: 6 * 3600, urgency: 'high', topic: topico(dados.tag)});
}

// v253: manda para o aparelho e, se saiu, guarda nos últimos avisos. Não grava: quem chama grava depois, uma vez só
async function envia(e, d, dados) {
  await avisa(e, d.sub, dados);
  d.hist = [{t: Date.now(), titulo: dados.titulo, corpo: dados.corpo, url: dados.url || '/'}].concat(Array.isArray(d.hist) ? d.hist : []).slice(0, 20);
}
// chaves da tela "Avisos no iPhone"; o que não está em TAGS (regra do Topo do ciclo e "Meio do ciclo: recomprar") sai sempre
const CHAVES = ['fases', 'queda', 'esticado', 'rsi', 'bal', 'rep', 'preco'];
const TAGS = {'regra-limpeza': 'fases', 'regra-alta': 'fases', 'regra-queda': 'queda', 'regra-fim': 'queda', 'regra-esticado': 'esticado', 'regra-alto': 'rsi', 'regra-fundo': 'rsi'};
const quer = (d, k) => !k || !(d.av && d.av[k] === false);
const querRegra = (d, tag) => quer(d, TAGS[tag]);
const querAlerta = (d, a) => quer(d, ehRepique(a) ? 'rep' : 'preco');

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
// v268: alerta em reta inclinada. Estas 3 contas são iguais no index.html (Gráfico): mudar aqui = mudar lá.
const retaV = (r, t) => r.p1 + (r.p2 - r.p1) * (t - r.t1) / (r.t2 - r.t1);
const retaOk = r => !!r && typeof r === 'object' && [r.t1, r.p1, r.t2, r.p2].every(v => typeof v === 'number' && isFinite(v)) && r.t1 < r.t2 && r.p1 > 0 && r.p2 > 0;
const retaTocou = (a, barras, ult, agora) => { const sobe = a.dir === 'acima';
  for (const b of barras.slice().sort((x, y) => x[0] - y[0])) { if (b[0] < a.criado) continue; const v = retaV(a.r, b[0]); if (sobe ? b[1] >= v : b[2] <= v) return {rp: v, ext: sobe ? b[1] : b[2]}; }
  const v = retaV(a.r, agora); return (sobe ? ult >= v : ult <= v) ? {rp: v, ext: ult} : null; };
// tocou? Só contam as barras que começaram depois de o alerta ser criado, mais o último preço.
function tocou(a, ex) {
  if (!ex) return null; const passo = ex.passo || 60000;
  if (a.r) { const q = retaTocou(a, ex.barras, ex.ult, Date.now()); return q && {ult: ex.ult, ext: q.ext, rp: q.rp}; }
  let hi = ex.ult, lo = ex.ult;
  ex.barras.forEach(r => { if (r[0] >= a.criado && r[0] + passo > a.criado) { if (r[1] > hi) hi = r[1]; if (r[2] < lo) lo = r[2]; } });
  if (a.dir === 'acima' ? hi >= a.p : lo <= a.p) return {ult: ex.ult, ext: a.dir === 'acima' ? hi : lo};
  return null;
}
const fP = v => v >= 1000 ? Math.round(v).toLocaleString('pt-BR') : v.toLocaleString('pt-BR', {minimumFractionDigits: 2, maximumFractionDigits: 2});
// v246: alertas do plano (o: 'plano') = os 3 preços do Repique; rot diz qual. Os dos degraus da escada (v169/v225) saíram
const REP = {'Repique venda': ['preço de venda', 'Se vender, anote na aba Repique.'], 'Repique recompra': ['preço de recompra', 'Hora de recomprar o que vendeu.'], 'Repique desistir': ['preço de desistir', 'Subiu até a sua saída: recomprar e anotar.']};
const ehRepique = a => a.o === 'plano' && Object.prototype.hasOwnProperty.call(REP, a.rot);
const textoAviso = (a, ult) => ehRepique(a) ? {titulo: `Repique: ${REP[a.rot][0]} (US$ ${fP(a.p)})`, corpo: `${REP[a.rot][1]} Agora: ${fP(ult)}.`, tag: a.id, url: '/?aba=rep'}
  : a.r ? {titulo: `${ATIVOS[a.ativo] || a.ativo} ${a.dir === 'acima' ? 'subiu até' : 'caiu até'} a sua reta (${fP(a.rp > 0 ? a.rp : a.p)})`, corpo: `O alerta da sua reta tocou. Agora: ${fP(ult)}.`, tag: a.id, url: '/?alerta=' + encodeURIComponent(a.ativo)}
  : {titulo: `${ATIVOS[a.ativo] || a.ativo} ${a.dir === 'acima' ? 'subiu até' : 'caiu até'} ${fP(a.p)}`, corpo: `Seu alerta de preço tocou. Agora: ${fP(ult)}.`, tag: a.id, url: '/?alerta=' + encodeURIComponent(a.ativo)};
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

module.exports = {temGuarda, ler, grava, garanteVapid, hash, subOk, limpaSub, envia, CHAVES, quer, querRegra, querAlerta, motivo, extremosBTC, extremosAcao, retaV, retaOk, retaTocou, tocou, textoAviso, ehRepique, rearma, ATIVOS, cors, manda, corpo};

// Checagem dos alertas de preço, chamada a cada 10 minutos pela tarefa agendada do GitHub (.github/workflows/alertas.yml).
// POST /api/alertas-checa.js com o token OIDC do GitHub Actions deste repositório (sem senha guardada em lugar nenhum):
// a função confere a assinatura do GitHub e que o token é do repositório difaffonso/bitcoin-hoje, no main.
// Para cada alerta ativo de um aparelho com avisos ligados, olha as velas desde a criação (Bitcoin: 1 minuto, até 100 min;
// ações: 30 minutos) e o último preço. Se tocou, manda o aviso e marca o alerta como disparado.
// v169: alertas do plano (o: 'plano', degraus da escada) que já tocaram voltam a armar quando o Bitcoin se afasta 5% do nível.
// v154: uma vez por hora lê as baleias; quando 2 dos 3 sinais viram azuis, avisa os aparelhos que pediram (d.bal),
// no máximo um aviso a cada 3 dias. Estado guardado em e.bal = {estado, av, t}; v157: lê quando e.bal.t tiver 55 min ou mais.

const crypto = require('crypto');
const A = require('./_alertas-comum.js');
const B = require('./_baleias.js');
const ISS = 'https://token.actions.githubusercontent.com', AUD = 'bitcoin-hoje-alertas', REPO = 'difaffonso/bitcoin-hoje';
let JWKS = null, JWKS_T = 0;

async function chaves(forca) {
  if (!forca && JWKS && Date.now() - JWKS_T < 3600e3) return JWKS;
  const r = await fetch(ISS + '/.well-known/jwks'); if (!r.ok) throw new Error('jwks ' + r.status);
  JWKS = (await r.json()).keys || []; JWKS_T = Date.now(); return JWKS;
}
async function confere(tok) {
  const p = String(tok || '').split('.'); if (p.length !== 3) return false;
  let h, c; try { h = JSON.parse(Buffer.from(p[0], 'base64url')); c = JSON.parse(Buffer.from(p[1], 'base64url')); } catch (e) { return false; }
  if (h.alg !== 'RS256' || !h.kid) return false;
  let k = (await chaves()).find(x => x.kid === h.kid); if (!k) k = (await chaves(true)).find(x => x.kid === h.kid); if (!k) return false;
  const ok = crypto.verify('RSA-SHA256', Buffer.from(p[0] + '.' + p[1]), crypto.createPublicKey({key: k, format: 'jwk'}), Buffer.from(p[2], 'base64url'));
  const agora = Date.now() / 1000;
  return ok && c.iss === ISS && c.aud === AUD && c.repository === REPO && c.ref === 'refs/heads/main' && c.exp > agora && (c.nbf || 0) <= agora + 60;
}

async function checaBaleias(e, agora) {
  const quem = Object.values(e.devs).filter(d => d.sub && d.bal);
  if (!quem.length || !e.vapid || (e.bal && e.bal.t > agora - 55 * 60e3)) return null; // v157: lê quando a última leitura tiver 55 min ou mais (o cron atrasa)
  const L = await B.leitura(); if (!L) { e.bal = Object.assign({estado: 'nao', av: 0}, e.bal, {t: agora}); await A.grava(e); return {sem_dados: true}; }
  const ant = e.bal || {estado: 'nao', av: 0}; let enviados = 0;
  if (L.estado === 'entrando' && ant.estado !== 'entrando' && !(ant.av > agora - 3 * 864e5)) {
    const txt = B.textoAviso(L);
    for (const d of quem) { try { await A.avisa(e, d.sub, txt); enviados++; } catch (er) { d.falha = {t: agora, m: A.motivo(er)}; if (er && (er.statusCode === 404 || er.statusCode === 410)) d.sub = null; } }
    ant.av = agora; }
  e.bal = {estado: L.estado, av: ant.av || 0, t: agora}; await A.grava(e);
  return {estado: L.estado, f: L.f, c: L.c, enviados};
}

module.exports = async (req, res) => {
  A.cors(res);
  if (req.method === 'OPTIONS') { res.statusCode = 204; return res.end(); }
  try {
    const tok = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '');
    if (!(await confere(tok))) return A.manda(res, 401, {erro: 'só a tarefa agendada do repositório pode chamar'});
    // sem guarda ligada ao projeto ainda: nada a conferir (não falha, para a tarefa agendada não acusar erro)
    if (!A.temGuarda()) return A.manda(res, 200, {ok: true, ativos: 0, sem_guarda: true});
    const e = await A.ler(), ativos = new Set(), agora = Date.now(); let nAl = 0;
    let bal = null; try { bal = await checaBaleias(e, agora); } catch (er) { bal = {erro: String(er && er.message || er).slice(0, 80)}; }
    const reaPl = [];
    Object.values(e.devs).forEach(d => { if (d.sub) (d.alertas || []).forEach(a => { if (!a.disp) { ativos.add(a.ativo); nAl++; } else if (a.o === 'plano') reaPl.push(a); }); });
    if ((!ativos.size && !reaPl.length) || !e.vapid) return A.manda(res, 200, {ok: true, ativos: 0, alertas: 0, bal});
    const busca = new Set(ativos); if (reaPl.length) busca.add('BTC');
    const ex = {}; await Promise.all([...busca].map(async k => {
      let desde = agora; Object.values(e.devs).forEach(d => (d.alertas || []).forEach(a => { if (a.ativo === k && !a.disp && a.criado < desde) desde = a.criado; }));
      ex[k] = k === 'BTC' ? await A.extremosBTC(Math.max(desde, agora - 100 * 60000)) : await A.extremosAcao(k); }));
    let mudou = false, enviados = 0; const falhas = [];
    for (const d of Object.values(e.devs)) {
      if (!d.sub) continue;
      for (const a of d.alertas || []) {
        if (a.disp) continue; const t = A.tocou(a, ex[a.ativo]); if (!t) continue;
        a.disp = agora; a.dp = t.ext; mudou = true;
        try { await A.avisa(e, d.sub, A.textoAviso(a, t.ult)); enviados++; if (d.falha) delete d.falha; }
        catch (er) { const m = A.motivo(er); falhas.push(m); d.falha = {t: agora, m}; if (er && (er.statusCode === 404 || er.statusCode === 410)) { d.sub = null; break; } }
      }
    }
    let rearmados = 0; const ub = ex.BTC && ex.BTC.ult;
    reaPl.forEach(a => { if (A.rearma(a, ub)) { delete a.disp; delete a.dp; a.criado = agora; a.rea = agora; rearmados++; mudou = true; } });
    if (mudou) await A.grava(e);
    // alertas: quantos alertas esperavam tocar nesta checagem (só a contagem; os valores não vão para o registro público)
    return A.manda(res, 200, {ok: true, ativos: ativos.size, alertas: nAl, sem_preco: Object.keys(ex).filter(k => !ex[k]), enviados, rearmados, falhas, bal});
  } catch (er) {
    return A.manda(res, 500, {erro: 'falha na checagem', detalhe: String(er && er.message || er).slice(0, 200)});
  }
};

// Checagem dos alertas de preço, chamada a cada 10 minutos pela tarefa agendada do GitHub (.github/workflows/alertas.yml).
// POST /api/alertas-checa.js com o token OIDC do GitHub Actions deste repositório (sem senha guardada em lugar nenhum):
// a função confere a assinatura do GitHub e que o token é do repositório difaffonso/bitcoin-hoje, no main.
// Para cada alerta ativo de um aparelho com avisos ligados, olha as velas desde a criação (Bitcoin: 1 minuto, até 100 min;
// ações: 30 minutos) e o último preço. Se tocou, manda o aviso e marca o alerta como disparado.
// v169: alertas do plano (o: 'plano'; desde a v246 só os do Repique, os dos degraus da escada saem) que já tocaram voltam a armar quando o Bitcoin se afasta 5% do nível.
// v154: uma vez por hora lê as baleias; quando 2 dos 3 sinais viram azuis, avisa os aparelhos que pediram (d.bal),
// no máximo um aviso a cada 3 dias. Estado guardado em e.bal = {estado, av, t}; v157: lê quando e.bal.t tiver 55 min ou mais.
// v210: uma leitura por hora do livro de ordens (resumo dos degraus, api/_livro.js) em e.livro, 7 dias, mesmo sem ninguém com aviso.
// v246: uma vez por hora, a regra do Topo do ciclo e o RSI mensal (api/_regra.js, estado em e.regra). Avisa os aparelhos que mandaram d.regra.
// v249: e as fases do ciclo, o sinal "Pode vir queda" e a venda do meio do ciclo, pelo mesmo caminho.
// v253: chave desligada em d.av = não envia, mas marca como já avisado. e.chec = hora da checagem, 1 vez por hora, na gravação do livro.
// v256: ?q=robo = Robô do Simulador (api/_robo.js): GET devolve o estado, POST com o token é do robo.yml. Não passa pelos alertas.
// Gravada junto com as baleias e os alertas (um put só por checagem). Nunca atrapalha os alertas: try/catch e tempo limite curto.

const crypto = require('crypto');
const A = require('./_alertas-comum.js');
const B = require('./_baleias.js');
const LB = require('./_livro.js');
const RG = require('./_regra.js');
const RO = require('./_robo.js');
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
  const L = await B.leitura(); if (!L) { e.bal = Object.assign({estado: 'nao', av: 0}, e.bal, {t: agora}); SUJA.add(e); return {sem_dados: true}; }
  const ant = e.bal || {estado: 'nao', av: 0}; let enviados = 0;
  if (!ant.mudo && L.estado === 'entrando' && ant.estado !== 'entrando' && !(ant.av > agora - 3 * 864e5)) {
    const txt = B.textoAviso(L);
    for (const d of quem) { try { await A.envia(e, d, txt); enviados++; } catch (er) { d.falha = {t: agora, m: A.motivo(er)}; if (er && (er.statusCode === 404 || er.statusCode === 410)) d.sub = null; } }
    ant.av = agora; }
  e.bal = {estado: L.estado, av: ant.av || 0, t: agora}; SUJA.add(e);
  return {estado: L.estado, f: L.f, c: L.c, enviados};
}

// v210: livro de ordens, 1 leitura por hora (55 min ou mais desde a última), 7 dias. Tempo limite curto: nunca segura os alertas.
const SUJA = new WeakSet();
async function checaLivro(e, agora) {
  const H = Array.isArray(e.livro) ? e.livro : [], ult = H.length ? H[H.length - 1] : null;
  if (ult && ult.t > agora - 55 * 60e3) return null;
  const tempo = new Promise(r => setTimeout(() => r({erro: 'tempo'}), 9000));
  const [R, ex] = await Promise.race([Promise.all([LB.leitura(6000), A.extremosBTC(ult ? ult.t : agora - 60 * 60e3).catch(() => null)]), tempo.then(x => [x, null])]);
  if (!R || R.erro) return {erro: R ? R.erro : 'sem leitura', faltou: R && R.erros ? Object.keys(R.erros) : undefined};
  let lo = R.p, hi = R.p; if (ex && ex.barras) ex.barras.forEach(b => { if (b[2] < lo) lo = b[2]; if (b[1] > hi) hi = b[1]; });
  e.livro = H.filter(x => x && x.t > agora - 7 * 864e5).concat([LB.paraHist(R, lo, hi)]); SUJA.add(e);
  return {n: e.livro.length, f: R.f, faltou: Object.keys(R.erros || {})};
}

// v246: regra do Topo do ciclo. A busca tem tempo limite e não mexe no estado; só depois dela o estado muda e os avisos saem. Cada aviso é marcado ao sair.
async function checaRegra(e, agora) {
  const quem = Object.values(e.devs).filter(d => d.sub && d.regra);
  if (!quem.length || !e.vapid || (e.regra && e.regra.t > agora - 55 * 60e3)) return null;
  const hoje = Math.floor(agora / 864e5), tempo = new Promise(r => setTimeout(() => r(null), 13000));
  const R = await Promise.race([Promise.all([RG.completa(e.regra, hoje), A.extremosBTC(agora - 3 * 60e3)]), tempo]);
  if (!R || !R[0] || !(R[1] && R[1].ult > 0)) return {erro: !R ? 'tempo' : !R[0] ? 'sem série' : 'sem preço'};
  const [G, ex] = R; let enviados = 0; const fx = RG.faixas(G, e.regra && e.regra.fx, Math.max(0, ...quem.map(d => d.regra.hv || 0))); // v250
  e.regra = {t: agora, fc: G.fc, S: G.S, rp: G.rp, fx}; SUJA.add(e);
  for (const d of quem) { const {L, rv} = RG.avisos(G.S, ex.ult, hoje, d.regra, d.rv, G.rp, fx); d.rv = rv;
    for (const a of L) { if (!A.querRegra(d, a.txt.tag)) { a.marca(rv); continue; }
      try { await A.envia(e, d, a.txt); a.marca(rv); enviados++; }
      catch (er) { d.falha = {t: agora, m: A.motivo(er)}; if (er && (er.statusCode === 404 || er.statusCode === 410)) d.sub = null; break; } } }
  return {dias: G.S.length, atraso: hoje - 1 - G.fc, realizado: G.rp.length ? hoje - 1 - G.rp[G.rp.length - 1][0] : null, enviados};
}

module.exports = async (req, res) => {
  A.cors(res); let eG = null;
  if (req.method === 'OPTIONS') { res.statusCode = 204; return res.end(); }
  const robo = !!(req.query && req.query.q === 'robo');
  if (robo && req.method === 'GET') { try { if (!A.temGuarda()) return A.manda(res, 503, {erro: 'sem guarda'}); const r = await RO.ler(); return A.manda(res, 200, r || {vazio: true}); } catch (er) { return A.manda(res, 500, {erro: 'falha ao ler o robô'}); } }
  try {
    const tok = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '');
    if (!(await confere(tok))) return A.manda(res, 401, {erro: 'só a tarefa agendada do repositório pode chamar'});
    if (robo) return req.method === 'POST' && A.temGuarda() ? A.manda(res, 200, await RO.roda(await A.corpo(req))) : A.manda(res, 405, {erro: 'método não permitido'});
    // sem guarda ligada ao projeto ainda: nada a conferir (não falha, para a tarefa agendada não acusar erro)
    if (!A.temGuarda()) return A.manda(res, 200, {ok: true, ativos: 0, sem_guarda: true});
    const e = await A.ler(), ativos = new Set(), agora = Date.now(); let nAl = 0; eG = e;
    // v246: os alertas dos degraus da escada antiga saem
    Object.values(e.devs).forEach(d => { const l = d.alertas || [], f = l.filter(a => a.o !== 'plano' || A.ehRepique(a)); if (f.length !== l.length) { d.alertas = f; SUJA.add(e); } });
    const [bal, livro, regra] = await Promise.all([
      checaBaleias(e, agora).catch(er => ({erro: String(er && er.message || er).slice(0, 80)})),
      checaLivro(e, agora).catch(er => ({erro: String(er && er.message || er).slice(0, 80)})),
      checaRegra(e, agora).catch(er => ({erro: String(er && er.message || er).slice(0, 80)}))]);
    // v253: vai junto da leitura do livro; se o livro falhou, grava mesmo assim quando a última tiver 55 min ou mais
    if (!e.chec || (livro && (livro.n || !(e.chec > agora - 55 * 60e3)))) { e.chec = agora; SUJA.add(e); }
    const gravaSeSuja = async () => { if (SUJA.has(e)) { SUJA.delete(e); await A.grava(e); } };
    const reaPl = [];
    Object.values(e.devs).forEach(d => { if (d.sub) (d.alertas || []).forEach(a => { if (!a.disp) { ativos.add(a.ativo); nAl++; } else if (a.o === 'plano') reaPl.push(a); }); });
    if ((!ativos.size && !reaPl.length) || !e.vapid) { await gravaSeSuja(); return A.manda(res, 200, {ok: true, ativos: 0, alertas: 0, bal, livro, regra}); }
    const busca = new Set(ativos); if (reaPl.length) busca.add('BTC');
    const ex = {}; await Promise.all([...busca].map(async k => {
      let desde = agora; Object.values(e.devs).forEach(d => (d.alertas || []).forEach(a => { if (a.ativo === k && !a.disp && a.criado < desde) desde = a.criado; }));
      ex[k] = k === 'BTC' ? await A.extremosBTC(Math.max(desde, agora - 100 * 60000)) : await A.extremosAcao(k); }));
    let mudou = false, enviados = 0; const falhas = [];
    for (const d of Object.values(e.devs)) {
      if (!d.sub) continue;
      for (const a of d.alertas || []) {
        if (a.disp) continue; const t = A.tocou(a, ex[a.ativo]); if (!t) continue;
        a.disp = agora; a.dp = t.ext; if (t.rp) a.rp = t.rp; mudou = true;
        if (!A.querAlerta(d, a)) continue; // v253: chave desligada: fica como tocado, sem aviso
        try { await A.envia(e, d, A.textoAviso(a, t.ult)); enviados++; if (d.falha) delete d.falha; }
        catch (er) { const m = A.motivo(er); falhas.push(m); d.falha = {t: agora, m}; if (er && (er.statusCode === 404 || er.statusCode === 410)) { d.sub = null; break; } }
      }
    }
    let rearmados = 0; const ub = ex.BTC && ex.BTC.ult;
    reaPl.forEach(a => { if (A.rearma(a, ub)) { delete a.disp; delete a.dp; a.criado = agora; a.rea = agora; rearmados++; mudou = true; } });
    if (mudou) SUJA.add(e);
    await gravaSeSuja();
    // alertas: quantos alertas esperavam tocar nesta checagem (só a contagem; os valores não vão para o registro público)
    return A.manda(res, 200, {ok: true, ativos: ativos.size, alertas: nAl, sem_preco: Object.keys(ex).filter(k => !ex[k]), enviados, rearmados, falhas, bal, livro, regra});
  } catch (er) {
    try { if (eG && SUJA.has(eG)) await A.grava(eG); } catch (x) { /* nada */ }
    return A.manda(res, 500, {erro: 'falha na checagem', detalhe: String(er && er.message || er).slice(0, 200)});
  }
};

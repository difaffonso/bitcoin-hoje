// Alertas de preço do gráfico: o app manda daqui a lista de alertas deste aparelho e a inscrição de aviso (Web Push).
// GET  /api/alertas.js?q=chave            → {chave}: a chave pública para o navegador se inscrever nos avisos
// POST /api/alertas.js {dev, k, sub, alertas}  → guarda; devolve {ok, disparados: [{id, disp, dp, rp?}]} (os que o servidor já viu tocar)
//   v268: alerta com r: {t1, p1, t2, p2} é de uma reta inclinada; rp = valor da reta no toque (ver _alertas-comum)
//   e rearmados: [{id, criado}] (alertas do plano que o servidor rearmou e o aparelho ainda via como tocados)
//   v246: alerta com o: 'plano' é do Repique (rot fixo, ver _alertas-comum); até 8, fora do limite de 60 dos manuais
//   regra: {N, hv, meio} = estado do Topo do ciclo (vendeu ou não, preço da venda, % do caixa recomprada, pulos) e vendas do meio do ciclo (v249: dia, preço, %),
//   nunca US$ nem quantidade; null tira
// POST /api/alertas.js {dev, k, teste: true}  → manda um aviso de teste para este aparelho
// POST /api/alertas.js {dev, k, sair: true}   → apaga este aparelho
// POST /api/alertas.js {dev, k, bal: true|false} → liga/desliga o aviso das baleias neste aparelho (v154)
// POST /api/alertas.js {dev, k, av: {<chave>: true|false}} → v253: liga/desliga tipos de aviso (A.CHAVES; bal é o mesmo d.bal)
//   as respostas trazem av (só o desligado), bal, hist (20 últimos avisos) e chec (última checagem, ms, ou null)
// dev: 32 hex, k: 64 hex, gerados no aparelho. Só quem tem k muda os alertas de dev.

const A = require('./_alertas-comum.js');
const RG = require('./_regra.js');
const MAX_DEVS = 8, MAX_AL = 60, MAX_PL = 8;

const alertaOk = a => a && typeof a === 'object' && /^[a-z0-9]{6,24}$/.test(String(a.id)) && A.ATIVOS[a.ativo] && typeof a.p === 'number' && isFinite(a.p) && a.p > 0 && a.p < 1e8
  && (a.dir === 'acima' || a.dir === 'abaixo') && typeof a.criado === 'number' && isFinite(a.criado) && a.criado > 1.6e12
  && (a.o === undefined || (a.o === 'plano' && a.ativo === 'BTC' && A.ehRepique(a) && a.r === undefined))
  && (a.r === undefined || A.retaOk(a.r));
const mesmaR = (x, y) => (!x.r && !y.r) || (!!x.r && !!y.r && ['t1', 'p1', 't2', 'p2'].every(k => x.r[k] === y.r[k]));

// v253: baleias ligadas de novo depois de um tempo sem leitura: a próxima leitura só registra, para não avisar de coisa velha
const poeBal = (e, d, v, agora) => { if (!!d.bal === v) return false; if (v) { d.bal = true; if (e.bal && !(e.bal.t > agora - 2 * 36e5)) e.bal.mudo = true; } else delete d.bal; return true; };
const estado = (e, d) => ({avisos: !!d.sub, bal: !!d.bal, av: d.av || {}, hist: d.hist || [], chec: e.chec || null});

module.exports = async (req, res) => {
  A.cors(res);
  if (req.method === 'OPTIONS') { res.statusCode = 204; return res.end(); }
  try {
    if (!A.temGuarda()) return A.manda(res, 503, {erro: 'a guarda dos alertas ainda não está ligada ao projeto'});
    if (req.method === 'GET') {
      if (req.query && req.query.q === 'chave') { const e = await A.ler(); if (A.garanteVapid(e)) await A.grava(e); return A.manda(res, 200, {chave: e.vapid.pub}); }
      return A.manda(res, 400, {erro: 'consulta não permitida'});
    }
    if (req.method !== 'POST') return A.manda(res, 405, {erro: 'método não permitido'});
    const b = await A.corpo(req);
    if (!b || !/^[a-f0-9]{32}$/.test(String(b.dev)) || !/^[a-f0-9]{64}$/.test(String(b.k))) return A.manda(res, 400, {erro: 'aparelho inválido'});
    const e = await A.ler(); let mudou = A.garanteVapid(e); const agora = Date.now();
    let d = e.devs[b.dev];
    if (d && d.h !== A.hash(b.k)) return A.manda(res, 403, {erro: 'chave errada'});
    if (b.sair) { if (d) { delete e.devs[b.dev]; await A.grava(e); } return A.manda(res, 200, {ok: true}); }
    if (!d) {
      // aparelhos sem uso há 60 dias saem; e há um limite de aparelhos
      Object.keys(e.devs).forEach(k => { if (!(e.devs[k].visto > agora - 60 * 864e5)) delete e.devs[k]; });
      if (Object.keys(e.devs).length >= MAX_DEVS) return A.manda(res, 429, {erro: 'aparelhos demais'});
      d = e.devs[b.dev] = {h: A.hash(b.k), sub: null, alertas: [], visto: agora}; mudou = true;
    }
    if (b.teste) {
      if (!d.sub) return A.manda(res, 409, {erro: 'este aparelho ainda não ativou os avisos'});
      try { await A.envia(e, d, {titulo: 'Teste do Bitcoin hoje', corpo: 'Os avisos de alerta de preço estão chegando neste aparelho.', tag: 'teste', url: '/'}); }
      catch (er) { if (er && (er.statusCode === 404 || er.statusCode === 410)) { d.sub = null; await A.grava(e); return A.manda(res, 410, {erro: 'a inscrição de aviso expirou; ative de novo'}); }
        d.falha = {t: Date.now(), m: A.motivo(er)}; await A.grava(e);
        return A.manda(res, 502, {erro: 'o serviço de aviso não aceitou', cod: er && er.statusCode, motivo: d.falha.m}); }
      delete d.falha; await A.grava(e);
      return A.manda(res, 200, Object.assign({ok: true}, estado(e, d)));
    }
    if ('av' in b) { const v = b.av, ks = v && typeof v === 'object' && !Array.isArray(v) ? Object.keys(v) : null;
      if (!ks || ks.some(k => !A.CHAVES.includes(k) || typeof v[k] !== 'boolean')) return A.manda(res, 400, {erro: 'chave de aviso inválida'});
      ks.forEach(k => { if (k === 'bal') { if (poeBal(e, d, v.bal, agora)) mudou = true; return; }
        if (A.quer(d, k) === v[k]) return; mudou = true; const x = Object.assign({}, d.av); if (v[k]) delete x[k]; else x[k] = false;
        if (Object.keys(x).length) d.av = x; else delete d.av; }); }
    if ('sub' in b) { const s = b.sub === null ? null : A.subOk(b.sub) ? A.limpaSub(b.sub) : undefined;
      if (s === undefined) return A.manda(res, 400, {erro: 'inscrição inválida'});
      if (JSON.stringify(s) !== JSON.stringify(d.sub)) { d.sub = s; mudou = true; } }
    if ('bal' in b) { if (poeBal(e, d, b.bal === true, agora)) mudou = true; }
    if ('regra' in b) { const g = RG.limpaRegra(b.regra), v = d.regra;
      if (!g) { if (v) { delete d.regra; delete d.rv; mudou = true; } }
      else if (!v || JSON.stringify(v.N) !== JSON.stringify(g.N) || JSON.stringify(v.meio || []) !== JSON.stringify(g.meio) || Math.abs((v.hv || 0) - g.hv) > 2) { d.regra = g; mudou = true; } }
    let disparados = []; const tocouNoApp = [], rearmados = [];
    if (Array.isArray(b.alertas)) {
      const ok = b.alertas.filter(alertaOk), velhos = new Map((d.alertas || []).map(a => [a.id, a]));
      const novos = ok.filter(a => !a.o).slice(0, MAX_AL).concat(ok.filter(a => a.o === 'plano').slice(0, MAX_PL));
      const lista = novos.map(a => { const v = velhos.get(a.id), x = {id: a.id, ativo: a.ativo, p: a.p, dir: a.dir, criado: a.criado};
        if (a.r) x.r = {t1: a.r.t1, p1: a.r.p1, t2: a.r.t2, p2: a.r.p2};
        if (a.o === 'plano') { x.o = 'plano'; x.rot = a.rot; }
        // o servidor rearmou o alerta do plano e o aparelho ainda o via como tocado: vale o do servidor, e devolve
        if (v && v.rea && !v.disp && a.disp && a.disp <= v.rea && v.p === a.p && v.dir === a.dir) { x.criado = v.criado; x.rea = v.rea; rearmados.push({id: a.id, criado: v.criado}); }
        // o servidor viu tocar e o aparelho ainda não sabia: devolve
        else if (v && v.disp && v.p === a.p && v.dir === a.dir && v.criado === a.criado && mesmaR(v, a)) { x.disp = v.disp; x.dp = v.dp; if (v.rp > 0) x.rp = v.rp; if (!a.disp) disparados.push(Object.assign({id: a.id, disp: v.disp, dp: v.dp}, v.rp > 0 ? {rp: v.rp} : {})); }
        else if (a.disp) { x.disp = +a.disp || agora; if (typeof a.dp === 'number') x.dp = a.dp; if (a.r && typeof a.rp === 'number' && a.rp > 0) x.rp = a.rp;
          // o app aberto viu tocar antes do servidor: manda o aviso para o iPhone também (só se tocou há pouco)
          if (d.sub && A.querAlerta(d, x) && !(v && v.disp) && x.disp > agora - 15 * 60000 && x.disp <= agora + 60000) tocouNoApp.push(x); }
        return x; });
      if (JSON.stringify(lista) !== JSON.stringify(d.alertas || [])) { d.alertas = lista; mudou = true; }
    }
    // "visto" só é regravado uma vez por dia, para não gastar gravações
    if (!(d.visto > agora - 864e5)) { d.visto = agora; mudou = true; }
    let enviados = 0; // v253: os avisos saem antes, para os últimos avisos irem na mesma gravação
    for (const x of tocouNoApp.slice(0, 5)) {
      try { await A.envia(e, d, A.textoAviso(x, typeof x.dp === 'number' ? x.dp : x.p)); enviados++; delete d.falha; }
      catch (er) { d.falha = {t: Date.now(), m: A.motivo(er)}; if (er && (er.statusCode === 404 || er.statusCode === 410)) d.sub = null; break; }
    }
    if (mudou) await A.grava(e);
    // falha: o último aviso que o serviço da Apple (ou do navegador) recusou para este aparelho, com o motivo
    return A.manda(res, 200, Object.assign({ok: true, chave: e.vapid.pub, disparados, rearmados, enviados, falha: d.falha || null}, estado(e, d)));
  } catch (er) {
    return A.manda(res, 500, {erro: 'falha ao guardar os alertas', detalhe: String(er && er.message || er).slice(0, 200)});
  }
};

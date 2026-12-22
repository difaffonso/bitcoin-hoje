// Alertas de preço do gráfico: o app manda daqui a lista de alertas deste aparelho e a inscrição de aviso (Web Push).
// GET  /api/alertas.js?q=chave            → {chave}: a chave pública para o navegador se inscrever nos avisos
// POST /api/alertas.js {dev, k, sub, alertas}  → guarda; devolve {ok, disparados: [{id, disp, dp}]} (os que o servidor já viu tocar)
//   e rearmados: [{id, criado}] (alertas do plano que o servidor rearmou e o aparelho ainda via como tocados)
//   v246: alerta com o: 'plano' é do Repique (rot fixo, ver _alertas-comum); até 8, fora do limite de 60 dos manuais
//   regra: {N, hv, meio} = estado do Topo do ciclo (vendeu ou não, preço da venda, % do caixa recomprada, pulos) e vendas do meio do ciclo (v249: dia, preço, %),
//   nunca US$ nem quantidade; null tira
// POST /api/alertas.js {dev, k, teste: true}  → manda um aviso de teste para este aparelho
// POST /api/alertas.js {dev, k, sair: true}   → apaga este aparelho
// POST /api/alertas.js {dev, k, bal: true|false} → liga/desliga o aviso das baleias neste aparelho (v154)
// dev: 32 hex, k: 64 hex, gerados no aparelho. Só quem tem k muda os alertas de dev.

const A = require('./_alertas-comum.js');
const RG = require('./_regra.js');
const MAX_DEVS = 8, MAX_AL = 60, MAX_PL = 8;

const alertaOk = a => a && typeof a === 'object' && /^[a-z0-9]{6,24}$/.test(String(a.id)) && A.ATIVOS[a.ativo] && typeof a.p === 'number' && isFinite(a.p) && a.p > 0 && a.p < 1e8
  && (a.dir === 'acima' || a.dir === 'abaixo') && typeof a.criado === 'number' && isFinite(a.criado) && a.criado > 1.6e12
  && (a.o === undefined || (a.o === 'plano' && a.ativo === 'BTC' && A.ehRepique(a)));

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
      try { await A.avisa(e, d.sub, {titulo: 'Teste do Bitcoin hoje', corpo: 'Os avisos de alerta de preço estão chegando neste aparelho.', tag: 'teste', url: '/'}); }
      catch (er) { if (er && (er.statusCode === 404 || er.statusCode === 410)) { d.sub = null; await A.grava(e); return A.manda(res, 410, {erro: 'a inscrição de aviso expirou; ative de novo'}); }
        d.falha = {t: Date.now(), m: A.motivo(er)}; await A.grava(e);
        return A.manda(res, 502, {erro: 'o serviço de aviso não aceitou', cod: er && er.statusCode, motivo: d.falha.m}); }
      if (d.falha) { delete d.falha; await A.grava(e); }
      return A.manda(res, 200, {ok: true});
    }
    if ('sub' in b) { const s = b.sub === null ? null : A.subOk(b.sub) ? A.limpaSub(b.sub) : undefined;
      if (s === undefined) return A.manda(res, 400, {erro: 'inscrição inválida'});
      if (JSON.stringify(s) !== JSON.stringify(d.sub)) { d.sub = s; mudou = true; } }
    if ('bal' in b) { const v = b.bal === true; if (!!d.bal !== v) { if (v) d.bal = true; else delete d.bal; mudou = true; } }
    if ('regra' in b) { const g = RG.limpaRegra(b.regra), v = d.regra;
      if (!g) { if (v) { delete d.regra; delete d.rv; mudou = true; } }
      else if (!v || JSON.stringify(v.N) !== JSON.stringify(g.N) || JSON.stringify(v.meio || []) !== JSON.stringify(g.meio) || Math.abs((v.hv || 0) - g.hv) > 2) { d.regra = g; mudou = true; } }
    let disparados = []; const tocouNoApp = [], rearmados = [];
    if (Array.isArray(b.alertas)) {
      const ok = b.alertas.filter(alertaOk), velhos = new Map((d.alertas || []).map(a => [a.id, a]));
      const novos = ok.filter(a => !a.o).slice(0, MAX_AL).concat(ok.filter(a => a.o === 'plano').slice(0, MAX_PL));
      const lista = novos.map(a => { const v = velhos.get(a.id), x = {id: a.id, ativo: a.ativo, p: a.p, dir: a.dir, criado: a.criado};
        if (a.o === 'plano') { x.o = 'plano'; x.rot = a.rot; }
        // o servidor rearmou o alerta do plano e o aparelho ainda o via como tocado: vale o do servidor, e devolve
        if (v && v.rea && !v.disp && a.disp && a.disp <= v.rea && v.p === a.p && v.dir === a.dir) { x.criado = v.criado; x.rea = v.rea; rearmados.push({id: a.id, criado: v.criado}); }
        // o servidor viu tocar e o aparelho ainda não sabia: devolve
        else if (v && v.disp && v.p === a.p && v.dir === a.dir && v.criado === a.criado) { x.disp = v.disp; x.dp = v.dp; if (!a.disp) disparados.push({id: a.id, disp: v.disp, dp: v.dp}); }
        else if (a.disp) { x.disp = +a.disp || agora; if (typeof a.dp === 'number') x.dp = a.dp;
          // o app aberto viu tocar antes do servidor: manda o aviso para o iPhone também (só se tocou há pouco)
          if (d.sub && !(v && v.disp) && x.disp > agora - 15 * 60000 && x.disp <= agora + 60000) tocouNoApp.push(x); }
        return x; });
      if (JSON.stringify(lista) !== JSON.stringify(d.alertas || [])) { d.alertas = lista; mudou = true; }
    }
    // "visto" só é regravado uma vez por dia, para não gastar gravações
    if (!(d.visto > agora - 864e5)) { d.visto = agora; mudou = true; }
    if (mudou) await A.grava(e);
    let enviados = 0;
    for (const x of tocouNoApp.slice(0, 5)) {
      try { await A.avisa(e, d.sub, A.textoAviso(x, typeof x.dp === 'number' ? x.dp : x.p)); enviados++; }
      catch (er) { d.falha = {t: Date.now(), m: A.motivo(er)}; if (er && (er.statusCode === 404 || er.statusCode === 410)) d.sub = null; await A.grava(e); break; }
    }
    if (enviados && d.falha) { delete d.falha; await A.grava(e); }
    // falha: o último aviso que o serviço da Apple (ou do navegador) recusou para este aparelho, com o motivo
    return A.manda(res, 200, {ok: true, chave: e.vapid.pub, avisos: !!d.sub, bal: !!d.bal, disparados, rearmados, enviados, falha: d.falha || null});
  } catch (er) {
    return A.manda(res, 500, {erro: 'falha ao guardar os alertas', detalhe: String(er && er.message || er).slice(0, 200)});
  }
};

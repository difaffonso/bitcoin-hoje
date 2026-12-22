// v245 (pedido 22): regra do Topo do ciclo e RSI mensal. Um arquivo só para o app (<script src="/regra.js">) e para o servidor
// (require('../regra.js') em api/_regra.js), para a conta ser a mesma nos dois. Só contas: não busca nada, não guarda nada, não sabe de US$ do Diego.
// Série S = [[dia, fechamento]], dia = dias desde 1970-01-01 (UTC), em ordem. O preço ao vivo entra como o fechamento provisório de hoje.
(function (raiz, fab) { if (typeof module === 'object' && module.exports) module.exports = fab(); else raiz.REGRA = fab(); })(typeof self !== 'undefined' ? self : this, function () {
  const D = 864e5, dia = iso => Math.round(Date.parse(iso + 'T00:00:00Z') / D), iso = d => new Date(d * D).toISOString().slice(0, 10);
  // cortes: os mesmos do LIM do app e da seção "regra" do limiares.json
  const CORTES = {topoDias: 365, topoFim: 900, topoQueda: 15, topoAviso: 10, topoVenda: 30, topoRec: 45, topoRecDias: 30, rsiMAlto: 70, rsiMVolta70: 60, rsiMVolta45: 52};
  const HV = ['2012-11-28', '2016-07-09', '2020-05-11', '2024-04-20'].map(dia);
  const mesDe = d => { const x = new Date(d * D); return x.getUTCFullYear() * 12 + x.getUTCMonth(); };
  const limpa = S => { const m = new Map(); (S || []).forEach(q => { if (q && isFinite(q[0]) && q[1] > 0) m.set(Math.floor(q[0]), +q[1]); }); return [...m.entries()].sort((a, b) => a[0] - b[0]); };

  // ---- RSI mensal: Wilder 14 em fechamentos mensais (UTC). Estado = só meses fechados; o mês aberto entra com o preço de agora.
  const novoRsi = () => ({n: 0, pv: null, g: 0, l: 0});
  const poeMes = (o, c) => { if (o.pv != null) { const ch = c - o.pv, a = Math.max(ch, 0), b = Math.max(-ch, 0); o.n++;
      if (o.n <= 14) { o.g += a; o.l += b; if (o.n === 14) { o.g /= 14; o.l /= 14; } } else { o.g = (o.g * 13 + a) / 14; o.l = (o.l * 13 + b) / 14; } } o.pv = c; return o; };
  const rsiCom = (o, p) => { if (!(o.n >= 14) || !(p > 0)) return null; const ch = p - o.pv, g = (o.g * 13 + Math.max(ch, 0)) / 14, l = (o.l * 13 + Math.max(-ch, 0)) / 14; return l === 0 ? 100 : 100 - 100 / (1 + g / l); };
  // fechamentos mensais [[mês (ano × 12 + mês), fechamento]] só dos meses já fechados até o dia "hoje"
  const meses = (S, hoje) => { const M = [], mh = mesDe(hoje); for (const [d, c] of S) { const m = mesDe(d); if (m >= mh) break; if (M.length && M[M.length - 1][0] === m) M[M.length - 1][1] = c; else M.push([m, c]); } return M; };
  const rsiDeMeses = (M, p) => rsiCom(M.reduce((o, q) => poeMes(o, q[1]), novoRsi()), p);
  // RSI mensal de cada dia, só com dados até ele: [[dia, rsi, fechamento]]
  const rsiSerie = S => { const o = novoRsi(), out = []; let m = null, uc = null; for (const [d, c] of S) { const k = mesDe(d); if (m != null && k !== m) poeMes(o, uc); m = k; uc = c; const r = rsiCom(o, c); if (r != null) out.push([d, r, c]); } return out; };
  const zona = (r, X) => r == null ? '' : r <= X.topoRec ? 'fundo' : r >= X.rsiMAlto ? 'alto' : 'normal';

  // ---- janela: de topoDias a topoFim dias depois do último halving; prox = dia estimado do próximo (ao vivo no app)
  const janela = (hoje, X, prox) => { const u = HV[HV.length - 1], ant = prox && prox > hoje && prox - u > 2100 ? Math.floor(prox) - 1458 : 0; // ant: já houve outro halving depois do último da lista
    const P = HV.filter(h => h <= hoje).concat(prox && prox <= hoje ? [Math.floor(prox)] : [], ant && ant <= hoje ? [ant] : []).sort((a, b) => a - b), h = P[P.length - 1];
    if (h == null) return {dentro: false, h: null, dias: null, ini: null, fim: null}; const dias = hoje - h;
    return {dentro: dias >= X.topoDias && dias <= X.topoFim, h, dias, ini: h + X.topoDias, fim: h + X.topoFim}; };

  // ---- pico: maior fechamento da janela, só se for topo histórico novo feito dentro dela. Devolve o pico e o 1º fechamento 15% abaixo dele.
  // desde/ate: dias; so olha dias fechados (o chamador não manda o dia de hoje)
  const pico = (S, J, X) => { if (!J || J.ini == null) return null; let ath = 0, P = null;
    for (const [d, c] of S) { if (d >= J.ini && d <= J.fim) { if (c > ath) P = {d, v: c, v10: null, v15: null}; else if (P) { const q = (1 - c / P.v) * 100; if (P.v10 == null && q >= X.topoAviso) P.v10 = d; if (P.v15 == null && q >= X.topoQueda) { P.v15 = d; P.c15 = c; } } } if (c > ath) ath = c; }
    return P; };

  // ---- estado da regra a partir das anotações: N = [{t: 'venda' | 'compra' | 'pula', d: dia, p: preço, pct}] (sem US$ nem quantidade)
  // venda: pct do total vendido; compra: pct do caixa da regra que estava aberto (50 = metade, 100 = tudo). Caixa = fração da venda que falta recomprar.
  const conta = N => { let v = null; const pul = []; (N || []).slice().sort((a, b) => a.d - b.d || (a.em || 0) - (b.em || 0)).forEach(n => {
      if (n.t === 'venda') v = v && v.cx > 0 ? {d: v.d, p: (v.p * v.pct + n.p * n.pct) / (v.pct + n.pct), pct: v.pct + n.pct, cx: (v.cx * v.pct + 100 * n.pct) / (v.pct + n.pct), rec: v.rec} : {d: n.d, p: n.p, pct: n.pct, cx: 100, rec: []};
      else if (n.t === 'compra' && v && v.cx > 0) { v.cx = Math.max(0, v.cx - (n.pct > 0 ? n.pct : 50)); if (v.cx < 0.5) v.cx = 0; v.rec.push({d: n.d, p: n.p}); }
      else if (n.t === 'pula') pul.push(n); });
    return {venda: v, cx: v ? v.cx : 0, pul}; };

  // momento de agora: fase + ação. S só com dias fechados; p = preço ao vivo; hoje = dia UTC; N = anotações; prox = próximo halving (dia)
  const momento = (o) => { const X = Object.assign({}, CORTES, o.X), hoje = o.hoje, S = limpa(o.S).filter(q => q[0] < hoje), p = o.p, C = conta(o.N), V = C.venda;
    const J = janela(hoje, X, o.prox), r = rsiDeMeses(o.M || meses(S, hoje), p), u = S[S.length - 1] || null;
    // com caixa da regra, o pico que vale é o da janela em que vendeu
    const Jv = V && V.cx > 0 ? janela(V.d, X, o.prox) : J, P = pico(S, Jv, X), pulou = (a, ch) => C.pul.some(n => n.a === a && n.ch === ch);
    const base = {X, J, P, rsi: r, zona: zona(r, X), ult: u, cx: C.cx, venda: V, p, acao: '', ch: ''}, qv = P && p > 0 ? Math.max(0, (1 - p / P.v) * 100) : null;
    base.queda = qv; base.pv = P ? P.v * (1 - X.topoQueda / 100) : null;
    if (V && V.cx > 0) { // vendido: espera recompra
      const antes = S.filter(q => q[0] <= V.d).reduce((m, q) => q[0] >= Jv.ini && q[1] > m ? q[1] : m, 0), pk = antes || S.reduce((m, q) => q[0] <= V.d && q[1] > m ? q[1] : m, 0) || null; // venda anotada fora da janela: vale o topo histórico até o dia
      base.pkV = pk; base.fase = 'vendido';
      const fa = pk ? S.find(q => q[0] > V.d && q[1] > pk) : null;
      if (fa) { const ch = 'fa' + V.d; base.ch = ch; base.alarme = {d: fa[0], v: fa[1]}; if (!pulou('alarme', ch)) { base.acao = 'alarme'; base.quanto = 100; return base; } }
      const n1 = V.rec.length, d2 = n1 ? V.rec[n1 - 1].d + X.topoRecDias : null; base.d2 = d2; base.parte = n1 ? 2 : 1;
      if (n1) { base.ch = 'r2-' + V.d + '-' + n1; if (hoje >= d2 && !pulou('recompra', base.ch)) { base.acao = 'recompra'; base.quanto = 100; } }
      // "Pular esta" vale enquanto o RSI não voltar acima de 52 e cair de novo
      else { base.ch = 'r1-' + V.d; if (r != null && r <= X.topoRec) { const pl = C.pul.filter(n => n.a === 'recompra' && n.ch === base.ch).pop(), voltou = pl && rsiSerie(S).some(q => q[0] >= pl.d && q[1] > X.rsiMVolta45);
          if (!pl || voltou) { base.acao = 'recompra'; base.quanto = 50; } } }
      return base; }
    if (!J.dentro) { base.fase = 'antes'; return base; }
    base.fase = 'janela';
    if (P && P.v15 != null) { base.ch = 'v' + P.d; const jaV = V && V.d > P.d; if (!jaV && !pulou('venda', base.ch)) { base.acao = 'venda'; base.fase = 'vender'; } else base.feito = true; }
    return base; };

  // ---- registro do RSI mensal: cada passagem de 70 ou queda a 45. Nova só depois de voltar abaixo de 60 (70) ou acima de 52 (45).
  const registro = (S0, X0, de) => { const X = Object.assign({}, CORTES, X0), S = limpa(S0), R = rsiSerie(S).filter(q => q[0] >= (de || dia('2012-01-01'))), mp = new Map(S), out = [], ult = S.length ? S[S.length - 1][0] : 0;
    const dep = (d, n) => { if (d + n > ult) return null; for (let k = 0; k < 5; k++) if (mp.has(d + n + k)) return mp.get(d + n + k); return null; };
    [['alto', r => r >= X.rsiMAlto, r => r < X.rsiMVolta70], ['fundo', r => r <= X.topoRec, r => r > X.rsiMVolta45]].forEach(([k, liga, solta]) => { let e = null, arm = true;
      R.forEach(([d, r, c]) => { if (e && liga(r)) { e.dias++; e.ate = d; } if (arm && liga(r)) { arm = false; e = {k, d, p: c, r, dias: 1, ate: d}; out.push(e); } else if (!arm && solta(r)) { arm = true; e = null; } });
      if (e) e.aberto = true; });
    out.forEach(e => { const a = dep(e.d, 90), b = dep(e.d, 365); e.d90 = a ? (a / e.p - 1) * 100 : null; e.d365 = b ? (b / e.p - 1) * 100 : null; });
    return out.sort((a, b) => a.d - b.d); };

  // ---- teste no passado: 1 BTC no começo, cada dia só com dados até ele. Segurar = 1. Caixa que sobra no fim conta pelo valor do dia.
  const teste = (S0, X0, de, ate) => { const X = Object.assign({}, CORTES, X0), S = limpa(S0).filter(q => q[0] <= ate), rs = new Map(rsiSerie(S).map(q => [q[0], q[1]]));
    let ath = 0, b = 1, cx = 0, pk = null, pkJ = null, vend = null, r2 = null, ev = [], fim = null;
    for (const [d, c] of S) { if (d < de) { if (c > ath) ath = c; continue; } fim = c; const J = janela(d, X);
      if (cx > 0 && vend && c > vend.pk) { b += cx / c; ev.push({t: 'alarme', d, p: c}); vend.fa = true; cx = 0; vend = null; r2 = null; }
      else if (cx > 0 && r2 == null && rs.get(d) <= X.topoRec) { b += cx / 2 / c; cx /= 2; r2 = d + X.topoRecDias; ev.push({t: 'rec1', d, p: c}); }
      else if (cx > 0 && r2 != null && d >= r2) { b += cx / c; cx = 0; r2 = null; vend = null; ev.push({t: 'rec2', d, p: c}); }
      if (J.dentro) { if (pkJ !== J.h) { pkJ = J.h; pk = null; } if (c > ath) pk = {v: c, ven: false};
        else if (pk && !pk.ven && !(cx > 0) && c <= pk.v * (1 - X.topoQueda / 100)) { pk.ven = true; const tot = b + cx / c, q = Math.min(b, tot * X.topoVenda / 100); b -= q; cx += q * c; vend = {pk: pk.v}; r2 = null; ev.push({t: 'venda', d, p: c, pk: pk.v}); } }
      if (c > ath) ath = c; }
    return {de, ate, fim: fim ? b + cx / fim : null, sobra: cx > 0, ev}; };
  return {CORTES, HV, dia, iso, mesDe, limpa, meses, rsiDeMeses, rsiSerie, zona, janela, pico, conta, momento, registro, teste};
});

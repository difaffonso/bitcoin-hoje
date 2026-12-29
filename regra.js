// v245 (pedido 22): regra do Topo do ciclo e RSI mensal. v248 (pedido 23): fases do ciclo (Virada, Alta, Topo) e o sinal "Pode vir queda". v250 (pedido 24): distância das médias. v261 (pedido 32): "Queda perdendo força". v266 (pedido 34): custo dos mineradores. Um arquivo só para o app (<script src="/regra.js">) e para o servidor
// (require('../regra.js') em api/_regra.js), para a conta ser a mesma nos dois. Só contas: não busca nada, não guarda nada, não sabe de US$ do Diego.
// Série S = [[dia, fechamento]], dia = dias desde 1970-01-01 (UTC), em ordem. O preço ao vivo entra como o fechamento provisório de hoje.
(function (raiz, fab) { if (typeof module === 'object' && module.exports) module.exports = fab(); else raiz.REGRA = fab(); })(typeof self !== 'undefined' ? self : this, function () {
  const D = 864e5, dia = iso => Math.round(Date.parse(iso + 'T00:00:00Z') / D), iso = d => new Date(d * D).toISOString().slice(0, 10);
  // cortes: os mesmos do LIM do app e da seção "regra" do limiares.json
  const CORTES = {topoDias: 365, topoFim: 900, topoQueda: 15, topoAviso: 10, topoVenda: 30, topoRec: 45, topoRecDias: 30, rsiMAlto: 70, rsiMVolta70: 60, rsiMVolta45: 52,
    virQueda: 35, virLimpa: 20, virMedia: 200, meioSemMedia: 21, meioEstica: 40, meioSem: 3, meioAlvo: 15, meioPerda: 15, meioVenda: 20,
    forcaRsi: 50, forcaSem: 8, forcaPiso: 20, forcaAlvo: 20, forcaDias: 28,
    minDias: 180, minExp: 0.41, minFator: 0.6667, minMedios: 1.41};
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

  // ---- v248 (pedido 23): fases do ciclo, só com dias fechados. RP = [[dia, preço realizado]]; dia sem dado não conta como limpeza (nunca confirma no escuro).
  // Alta → Topo: a janela da regra começa. Topo → Virada: fecha virQueda% abaixo do topo histórico feito dentro da janela; a janela acabou sem isso: volta para Alta.
  // Virada → Alta: virLimpa dias (somados desde o topo histórico) fechando abaixo do preço realizado do mesmo dia + fechamento acima da média de virMedia dias.
  // Topo histórico novo na Virada: Alta; se ainda dentro da janela, Topo (a regra dos 15% está valendo).
  const fases = (S0, RP, X0, prox) => { const X = Object.assign({}, CORTES, X0), S = limpa(S0), rp = new Map(RP || []), n = X.virMedia, ev = [], dias = []; let f = 'alta', de = null, dentro = false, som = 0, med = null, fc = null;
    let ath = {d: null, v: 0, j: false}; const vai = (nf, d, pq) => { f = nf; de = d; ev.push({f: nf, d, pq}); };
    S.forEach(([d, c], i) => { som += c; if (i >= n) som -= S[i - n][1]; med = i >= n - 1 && d - S[i - n + 1][0] < n + 10 ? som / n : null; fc = c;
      const J = janela(d, X, prox), topoN = c > ath.v; if (topoN) { ath = {d, v: c, j: J.dentro}; dias.length = 0; } else if (rp.has(d) && c < rp.get(d)) dias.push(d);
      if (f === 'virada') { if (topoN) vai(J.dentro ? 'topo' : 'alta', d, 'topo'); else if (dias.length >= X.virLimpa && med != null && c > med) vai('alta', d, 'itens'); }
      else if (f === 'alta' && J.dentro && !dentro) vai('topo', d, 'janela');
      if (f === 'topo') { if (ath.j && c <= ath.v * (1 - X.virQueda / 100)) vai('virada', d, 'queda'); else if (!J.dentro) vai('alta', d, 'fim'); }
      dentro = J.dentro; });
    let ur = null; if (RP) for (const q of RP) if (!ur || q[0] > ur[0]) ur = q;
    return {fase: f, desde: de, ev, limpeza: dias.length, limpaEm: dias.length >= X.virLimpa ? dias[X.virLimpa - 1] : null, limpou: dias.length >= X.virLimpa, media: med, forca: med != null && fc > med, fech: fc, ath, rpD: ur ? ur[0] : null, rpV: ur ? ur[1] : null,
      ult: S.length ? S[S.length - 1][0] : null, X}; };
  const faseEm = (F, d) => { let f = 'alta'; for (const e of F.ev) { if (e.d > d) break; f = e.f; } return f; };

  // ---- semanas: fechamento de domingo (UTC) e a média exponencial de meioSemMedia semanas. [{d, c, e}]
  const semanas = (S, X) => { const k = 2 / (X.meioSemMedia + 1), W = []; for (const [d, c] of S) { if ((d + 4) % 7) continue; const u = W[W.length - 1], a = u && d - u.d <= 21 ? u : null; W.push({d, c, e: a ? c * k + a.e * (1 - k) : c, n: a ? a.n + 1 : 1}); } return W; };
  // média da semana aberta, com o preço de agora no lugar do fechamento de domingo
  const semanaViva = (S0, p, X0) => { const X = Object.assign({}, CORTES, X0), W = semanas(limpa(S0), X), u = W[W.length - 1], k = 2 / (X.meioSemMedia + 1); if (!u || u.n < X.meioSemMedia || !(p > 0)) return null; const e = p * k + u.e * (1 - k); return {e, acima: (p / e - 1) * 100, linha: e * (1 + X.meioEstica / 100)}; };

  // ---- sinal "Pode vir queda" (meio do ciclo): cada semana só com dados até ela. Um por vez; termina no 1º fechamento diário meioAlvo% abaixo (certa) ou meioPerda% acima (falsa)
  const fimDe = (S, p, d, X) => { const q = S.find(q => q[0] > d && (q[1] <= p * (1 - X.meioAlvo / 100) || q[1] >= p * (1 + X.meioPerda / 100))); return q ? {d: q[0], p: q[1], ok: q[1] < p} : null; };
  const sinais = (S0, X0, de) => { const X = Object.assign({}, CORTES, X0), S = limpa(S0), n = X.virMedia, W = semanas(S, X), out = [], m = new Map(), d0 = de || dia('2012-06-01'); let som = 0, ant = false, livre = 0;
    S.forEach(([d, c], i) => { som += c; if (i >= n) som -= S[i - n][1]; if (i >= n - 1 && d - S[i - n + 1][0] < n + 10) m.set(d, som / n); });
    W.forEach((w, i) => { if (w.n < X.meioSemMedia + 1) { ant = false; return; } let est = false; for (let j = Math.max(0, i - X.meioSem + 1); j <= i; j++) if (W[j].c >= W[j].e * (1 + X.meioEstica / 100)) est = true;
      const on = est && w.c < W[i - 1].c && m.has(w.d) && w.c > m.get(w.d);
      if (on && !ant && w.d >= d0 && w.d >= livre) { const s = {d: w.d, p: w.c, fim: fimDe(S, w.c, w.d, X)}; out.push(s); livre = s.fim ? s.fim.d : Infinity; }
      ant = on; });
    return out; };
  // ---- v261 (pedido 32): "Queda perdendo força". Só semanas fechadas (domingo UTC), cada uma só com dados até ela. O widget "preço na água" copia esta conta.
  // RSI Wilder 14 semanal; estocástico RSI 14, 14, 3, 3: K = média de 3, D = média de 3 do K. Cruzou = K passou para cima do D, o menor dos dois na semana anterior abaixo de forcaPiso
  // e o menor RSI das últimas forcaSem semanas até forcaRsi. sin = os cruzamentos na fase Alta. fim = 1º fechamento diário forcaAlvo% acima (ok) ou abaixo; null = em aberto
  // tot/totOk = todas as semanas da fase Alta já resolvidas, para comparar. F = fases(...)
  const forca = (S0, F, X0, de) => { const X = Object.assign({}, CORTES, X0), S = limpa(S0), d0 = de || dia('2012-01-01'), o = novoRsi(), W = semanas(S, X).map(w => { const r = rsiCom(o, w.c); poeMes(o, w.c); return {d: w.d, c: w.c, r}; });
    const m3 = (i, k) => { let s = 0; for (let j = i - 2; j <= i; j++) { if (j < 0 || W[j][k] == null) return null; s += W[j][k]; } return s / 3; };
    const fim = w => { const q = S.find(q => q[0] > w.d && (q[1] >= w.c * (1 + X.forcaAlvo / 100) || q[1] <= w.c * (1 - X.forcaAlvo / 100))); return q ? {d: q[0], p: q[1], ok: q[1] > w.c} : null; };
    const cruz = []; let tot = 0, totOk = 0;
    W.forEach((w, i) => { const J = W.slice(Math.max(0, i - 13), i + 1).map(q => q.r); w.s = null; if (J.length === 14 && J.every(v => v != null)) { const a = Math.min(...J), b = Math.max(...J); w.s = b > a ? (w.r - a) / (b - a) * 100 : 0; }
      w.k = m3(i, 's'); w.dd = m3(i, 'k'); if (w.d < d0) return; const f = faseEm(F, w.d); if (f === 'alta') { const e = fim(w); if (e) { tot++; if (e.ok) totOk++; } }
      const u = W[i - 1]; if (!u || u.dd == null || w.dd == null || !(w.k > w.dd && u.k <= u.dd && Math.min(u.k, u.dd) < X.forcaPiso)) return;
      const mn = Math.min(...W.slice(Math.max(0, i - X.forcaSem + 1), i + 1).map(q => q.r == null ? Infinity : q.r)); if (mn <= X.forcaRsi) cruz.push({d: w.d, p: w.c, r: w.r, mn, f, fim: fim(w)}); });
    const sin = cruz.filter(s => s.f === 'alta'), T = sin.filter(s => s.fim); return {W, cruz, sin, ok: T.filter(s => s.fim.ok).length, n: T.length, tot, totOk}; };
  // placar do registro: certas, terminadas e o Bitcoin a mais ou a menos por ciclo (%), se tivesse vendido meioVenda% em cada sinal
  const CIC = ['2015-01-14', '2018-12-15', '2022-11-21'].map(dia);
  const placar = (L, X0) => { const X = Object.assign({}, CORTES, X0), F = L.filter(s => s.fim), b = CIC.concat(0).map(() => 1); F.forEach(s => { b[CIC.filter(c => s.d >= c).length] *= 1 + X.meioVenda / 100 * (s.p / s.fim.p - 1); });
    return {ok: F.filter(s => s.fim.ok).length, n: F.length, ciclos: b.map(x => (x - 1) * 100)}; };
  // venda anotada no meio do ciclo: N = [{t: 'venda' | 'compra' | 'acomp', d, p, pct, s}]. Os dois preços saem do preço de venda; a compra fecha tudo
  const meio = (N, S0, X0) => { const X = Object.assign({}, CORTES, X0); let v = null, u = null; (N || []).slice().sort((a, b) => a.d - b.d || (a.em || 0) - (b.em || 0)).forEach(n => {
      if (n.t === 'venda') v = v ? {d: n.d, p: (v.p * v.pct + n.p * n.pct) / (v.pct + n.pct), pct: v.pct + n.pct} : {d: n.d, p: n.p, pct: n.pct}; else if (n.t === 'compra' && v) { u = {v, d: n.d, p: n.p}; v = null; } });
    if (!v) return {venda: null, ult: u}; const q = limpa(S0).find(q => q[0] >= v.d && (q[1] <= v.p * (1 - X.meioAlvo / 100) || q[1] >= v.p * (1 + X.meioPerda / 100)));
    return {venda: v, ult: u, baixo: v.p * (1 - X.meioAlvo / 100), alto: v.p * (1 + X.meioPerda / 100), fim: q ? {d: q[0], p: q[1], ok: q[1] < v.p} : null}; };
  // ---- v250 (pedido 24): distância das médias (preço ÷ média − 1, em %). Médias: 200 e 50 dias = simples, em fechamentos diários; 21 semanas = a exponencial da fase Alta.
  // Faixas: alto e muito = distância que só diAlto% e diMuito% dos dias da última alta completa passaram; fundo = a menos funda entre as mais fundas de cada baixa completa.
  // RESERVA: o teste do Diego (22/12/2026), usada sem o histórico inteiro; a mesma da seção "distancia" do limiares.json. Ordem: 200 dias, 21 semanas, 50 dias.
  const DIST = {diAlto: 20, diMuito: 5, diCurta: 50, diDesde: '2013-01-01'}, RESERVA = {fundo: [-49, -44, -37], alto: [35, 21, 14], muito: [50, 33, 23]};
  // médias de agora: só dias fechados nas de dias; a de 21 semanas com a semana aberta no preço p. [{v: média, x: distância}] ou null em cada uma
  const mediasDe = (S0, p, X0) => { const X = Object.assign({}, CORTES, X0), S = limpa(S0), L = S.length, w = semanaViva(S, p, X), q = v => v > 0 && p > 0 ? {v, x: (p / v - 1) * 100} : null;
    const sma = n => L >= n && S[L - 1][0] - S[L - n][0] < n + 10 ? q(S.slice(-n).reduce((a, z) => a + z[1], 0) / n) : null; return [sma(X.virMedia), w ? {v: w.e, x: w.acima} : null, sma(DIST.diCurta)]; };
  // distância de cada dia fechado, só com dados até ele: [[dia, fechamento, 200 dias, 21 semanas, 50 dias]]
  const distDias = (S0, X0) => { const X = Object.assign({}, CORTES, X0), S = limpa(S0), W = new Map(semanas(S, X).map(w => [w.d, w])), k = 2 / (X.meioSemMedia + 1), so = {}; let u = null;
    const sma = (n, i) => { so[n] = (so[n] || 0) + S[i][1]; if (i >= n) so[n] -= S[i - n][1]; return i >= n - 1 && S[i][0] - S[i - n + 1][0] < n + 10 ? (S[i][1] * n / so[n] - 1) * 100 : null; };
    return S.map(([d, c], i) => { const e = u && u.n >= X.meioSemMedia ? c * k + u.e * (1 - k) : null, r = [d, c, sma(X.virMedia, i), e ? (c / e - 1) * 100 : null, sma(DIST.diCurta, i)]; if (W.has(d)) u = W.get(d); return r; }); };
  const pctl = (A, q) => { if (!A.length) return null; const B = A.slice().sort((a, b) => a - b), h = (B.length - 1) * q, l = Math.floor(h); return B[l] + (B[Math.min(l + 1, B.length - 1)] - B[l]) * (h - l); };
  // F = fases(...). Só mudam quando um ciclo termina: Topo → Virada fecha a alta (até o dia do topo histórico); Virada → Alta fecha a baixa. null = histórico insuficiente
  const faixas = (S0, F, X0) => { const S = limpa(S0), D = distDias(S, X0), topoAte = d => { let m = null; for (const q of S) { if (q[0] > d) break; if (!m || q[1] > m[1]) m = q; } return m ? m[0] : null; };
    let ini = null, alta = null, tp = null, ant = 'alta'; const baixas = [];
    F.ev.forEach(e => { if (e.f === 'virada') { tp = topoAte(e.d); if (ini != null && tp > ini) alta = {de: ini, ate: tp}; } else if (e.f === 'alta' && ant === 'virada') { if (tp >= dia(DIST.diDesde)) baixas.push({de: tp, ate: e.d}); ini = e.d; } ant = e.f; });
    if (!alta) return null; const da = (t, j) => D.filter(q => q[0] >= t.de && q[0] <= t.ate && q[j] != null).map(q => q[j]), J = [2, 3, 4], A = J.map(j => da(alta, j));
    const r = {de: alta.de, ate: alta.ate, alto: A.map(a => pctl(a, 1 - DIST.diAlto / 100)), muito: A.map(a => pctl(a, 1 - DIST.diMuito / 100)), fundo: baixas.length ? J.map(j => Math.max(...baixas.map(b => Math.min(0, ...da(b, j))))) : null, baixas};
    return r.alto.concat(r.muito).every(v => v > 0) ? r : null; };
  // aviso "Muito esticado": fechamentos em que a distância de 200 dias entrou no vermelho; o seguinte só depois de voltar para baixo do amarelo. rea = último dia abaixo do amarelo antes dele
  const esticadas = (S0, alto, muito, X0) => { const out = []; let on = false, rea = null; distDias(S0, X0).forEach(q => { const x = q[2]; if (x == null) return; if (x < alto) { on = false; rea = q[0]; } else if (!on && x >= muito) { on = true; out.push({d: q[0], p: q[1], x, rea}); } }); return out; };
  // ---- v266 (pedido 34): custo dos mineradores, só leitura (não entra em fase, plano nem placar). H = [[dia, HashRate em TH/s, emissão em BTC]], só dias fechados.
  // Dificuldade do dia = HashRate × 10^12 × 600 (já com o fator 2^32; com a dificuldade oficial, usar dificuldade × 2^32).
  // Eficientes = minFator × média de minDias de (dificuldade ^ minExp) ÷ soma da emissão dos mesmos dias. Devolve [[dia, eficientes]]; médios = minMedios × eficientes
  const custoMin = (H, X0) => { const X = Object.assign({}, CORTES, X0), n = X.minDias, L = (H || []).filter(q => q && q[1] > 0 && q[2] > 0), A = L.map(q => Math.pow(q[1] * 1e12 * 600, X.minExp)), out = []; let a = 0, b = 0;
    L.forEach((q, i) => { a += A[i]; b += q[2]; if (i >= n) { a -= A[i - n]; b -= L[i - n][2]; } if (i >= n - 1 && q[0] - L[i - n + 1][0] < n + 10) out.push([q[0], X.minFator * (a / n) / b]); }); return out; };
  // cada fase Virada: 1º fechamento até a linha dos médios (d, p), quanto caiu depois disso até o menor fechamento da fase (cai, %; mn, dm) e os dias até a linha dos eficientes (ef).
  // Fora da Virada as linhas também são tocadas (ago/2016 a abr/2017, depois do halving) e não querem dizer fundo. F = fases(...), C = custoMin(...)
  const mineradores = (S0, F, C, X0) => { const X = Object.assign({}, CORTES, X0), S = limpa(S0), m = new Map(C || []);
    return F.ev.map((e, i) => { if (e.f !== 'virada') return null; const pr = F.ev[i + 1], D = S.filter(q => q[0] >= e.d && (!pr || q[0] < pr.d)), t = D.find(q => m.has(q[0]) && q[1] <= m.get(q[0]) * X.minMedios), r = {de: e.d, ate: pr ? pr.d : null, d: null, ef: []}; if (!D.some(q => m.has(q[0]))) return null;
      if (t) { const b = D.filter(q => q[0] >= t[0]).reduce((x, q) => q[1] < x[1] ? q : x, t); r.d = t[0]; r.p = t[1]; r.mn = b[1]; r.dm = b[0]; r.cai = (1 - b[1] / t[1]) * 100; r.ef = D.filter(q => m.has(q[0]) && q[1] <= m.get(q[0])).map(q => q[0]); } return r; }).filter(Boolean); };
  return {CORTES, HV, DIST, RESERVA, mediasDe, distDias, faixas, esticadas, dia, iso, mesDe, limpa, meses, rsiDeMeses, rsiSerie, zona, janela, pico, conta, momento, registro, teste, fases, faseEm, semanas, semanaViva, sinais, forca, custoMin, mineradores, placar, CIC, meio};
});

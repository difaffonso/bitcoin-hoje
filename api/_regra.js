// v246 (pedido 22, parte B): avisos da regra do Topo do ciclo e do RSI mensal, com o app fechado. As contas são as de ../regra.js, o mesmo arquivo do app.
// Guardado em e.regra = {t, fc, S}: S = [[dia UTC, fechamento]] resumida: o fechamento de cada mês, o maior fechamento antes do trecho diário e os últimos
// DIAS dias; assim o RSI mensal e o pico saem iguais aos do app sem guardar tudo. fc = último dia que veio da Coin Metrics (a fonte do app).
// Só busca o que falta. Dia que a Coin Metrics ainda não tem entra pela OKX (ou Binance) e é trocado quando ela publicar.
// Por aparelho: d.regra = {N: anotações sem US$ nem quantidade, hv: dia estimado do próximo halving, meio: vendas do meio do ciclo (dia, preço, %)};
// d.rv = o que já foi avisado {j, prep, alto, fundo, ch: [...], f}. v249 (pedido 23): fases do ciclo e sinal "Pode vir queda"; e.regra.rp = [[dia, preço realizado]]
// dos últimos DRP dias, do mesmo pedido da Coin Metrics (preço ÷ MVRV); f = {lim: dia do topo com a Limpeza avisada, alta, sin, fim, rec}.

const R = require('../regra.js');
const X = Object.assign({}, R.CORTES, require('../limiares.json').regra || {});
const RES = require('../limiares.json').distancia || R.RESERVA;
const DD = 864e5, DIAS = 2000, DRP = 1500, INI = R.dia('2010-07-18');

async function pega(u, ms) {
  const c = new AbortController(), to = setTimeout(() => c.abort(), ms);
  try { const r = await fetch(u, {headers: {Accept: 'application/json'}, signal: c.signal}); return r.ok ? await r.json() : null; } catch (e) { return null; } finally { clearTimeout(to); }
}
const boa = L => L.filter(q => Number.isInteger(q[0]) && isFinite(q[1]) && q[1] > 0).map(q => [q[0], +q[1].toFixed(2)]);
async function coinMetrics(de, ms) {
  const j = await pega('https://community-api.coinmetrics.io/v4/timeseries/asset-metrics?assets=btc&metrics=PriceUSD,CapMVRVCur&frequency=1d&start_time=' + R.iso(de) + '&page_size=10000', ms);
  if (!(j && Array.isArray(j.data))) return null; const L = j.data.map(q => [R.dia(String(q.time).slice(0, 10)), +q.PriceUSD, +q.CapMVRVCur]);
  return {P: boa(L), rp: boa(L.filter(q => q[2] > 0).map(q => [q[0], q[1] / q[2]]))};
}
// reserva da primeira vez: Bitstamp, 1000 dias por consulta, desde ago/2011
async function bitstamp(de, ate, ms) {
  const P = []; for (let d = Math.max(de, R.dia('2011-08-18')); d <= ate; d += 1000) P.push(d);
  const L = await Promise.all(P.map(d => pega(`https://www.bitstamp.net/api/v2/ohlc/btcusd/?step=86400&limit=1000&start=${d * 86400}`, ms)));
  if (L.some(j => !(j && j.data && Array.isArray(j.data.ohlc)))) return null;
  return boa(L.flatMap(j => j.data.ohlc.map(q => [Math.floor(+q.timestamp / 86400), +q.close])));
}
async function recentes(ms) {
  const j = await pega('https://www.okx.com/api/v5/market/candles?instId=BTC-USDT&bar=1Dutc&limit=300', ms);
  if (j && j.code === '0' && Array.isArray(j.data) && j.data.length) return boa(j.data.map(a => [Math.floor(+a[0] / DD), +a[4]]));
  const b = await pega('https://data-api.binance.vision/api/v3/klines?symbol=BTCUSDT&interval=1d&limit=300', ms);
  return Array.isArray(b) ? boa(b.map(a => [Math.floor(+a[0] / DD), +a[4]])) : [];
}
// série completa -> resumida
function resume(S) {
  if (S.length <= DIAS) return S; const corte = S[S.length - 1][0] - DIAS, o = []; let topo = null;
  S.forEach((q, i) => { if (q[0] >= corte) { o.push(q); return; } if (!topo || q[1] > topo[1]) topo = q; const p = S[i + 1]; if (p && R.mesDe(p[0]) !== R.mesDe(q[0])) o.push(q); });
  if (topo && !o.some(q => q[0] === topo[0])) o.push(topo);
  return o.sort((a, b) => a[0] - b[0]);
}
// busca o que falta até ontem (UTC). Não mexe em G: devolve {fc, S, rp} ou null (sem série). Dia que ainda não tem preço realizado é pedido de novo na hora seguinte
async function completa(G, hoje, ms = 6000) {
  const tem = G && Array.isArray(G.S) && G.S.length > 200, ontem = hoje - 1;
  let rp = G && Array.isArray(G.rp) ? G.rp : []; const rf = rp.length ? rp[rp.length - 1][0] : hoje - DRP;
  if (tem && G.fc >= ontem && rf >= ontem) return {fc: G.fc, S: G.S, rp};
  let S = tem ? G.S.slice() : [], fc = tem ? G.fc : INI - 1;
  const CM = await coinMetrics(tem ? Math.min(fc, rf) + 1 : INI, ms), cm = CM && CM.P, por = (L, soFalta) => { const m = new Map(S); L.forEach(q => { if (q[0] <= ontem && !(soFalta && m.has(q[0]))) m.set(q[0], q[1]); }); S = [...m].sort((a, b) => a[0] - b[0]); };
  if (cm && cm.length && (tem || cm.length > 3000)) { por(cm); fc = Math.max(fc, Math.min(ontem, cm[cm.length - 1][0])); }
  else if (!tem) { const b = await bitstamp(INI, ontem, ms); if (!b || b.length < 3000) return null; por(b); }
  if (CM && CM.rp.length) { const m = new Map(rp); CM.rp.forEach(q => { if (q[0] <= ontem) m.set(q[0], Math.round(q[1])); }); rp = [...m].filter(q => q[0] >= hoje - DRP).sort((a, b) => a[0] - b[0]); }
  if (fc < ontem && !(S.length && S[S.length - 1][0] >= ontem)) { const r = await recentes(ms), u = S[S.length - 1][0]; por(r.filter(q => q[0] > Math.min(u, fc)), true); }
  return S.length > 200 ? {fc, S: resume(S), rp} : null;
}

const mil = v => Math.round(v).toLocaleString('pt-BR');
// o que avisar a este aparelho agora. rv = marcas do que já saiu (muda aqui só a cópia devolvida). Na 1ª vez, RSI e janela entram como já avisados.
function avisos(S, p, hoje, reg, rv0, RP, fx) {
  const N = reg && Array.isArray(reg.N) ? reg.N : [], prox = reg && reg.hv > 0 ? reg.hv : null, m = R.momento({S, p, hoje, N, prox, X}), L = [], r = m.rsi;
  const novo = !rv0, rv = novo ? {j: m.J.dentro ? m.J.h : 0, prep: 0, alto: r != null && r >= X.rsiMAlto, fundo: r != null && r <= X.topoRec, ch: []} : Object.assign({}, rv0, {ch: (rv0.ch || []).slice()});
  const add = (id, titulo, corpo, marca) => L.push({txt: {titulo, corpo, tag: 'regra-' + id, url: '/?aba=topo'}, marca});
  if (m.J.dentro && Math.abs(m.J.h - rv.j) > 400) add('janela', 'Topo do ciclo: a regra começou a valer', 'Passaram 12 meses do halving. Por enquanto, segurar.', v => { v.j = m.J.h; });
  const ag = `Agora: ${mil(p)}.`, ch = m.ch + (m.acao ? '/' + N.filter(n => n.t === 'pula' && n.ch === m.ch).length : '');
  if (m.acao && !rv.ch.includes(ch)) { const mk = v => { v.ch = v.ch.concat([ch]).slice(-20); if (m.acao === 'recompra') v.fundo = true; };
    if (m.acao === 'venda') add('venda', `Topo do ciclo: vender ${X.topoVenda}%`, `O dia fechou ${X.topoQueda}% abaixo do pico (US$ ${mil(m.P.v)}). Pode ser alarme falso. ${ag}`, mk);
    else if (m.acao === 'alarme') add('alarme', 'Topo do ciclo: alarme falso, recomprar', `Fechou acima do pico (US$ ${mil(m.pkV)}). Recomprar tudo o que vendeu, mesmo mais caro. ${ag}`, mk);
    else if (m.parte === 2) add('rec2', 'Topo do ciclo: recomprar o resto', `Passaram ${X.topoRecDias} dias da 1ª metade. ${ag}`, mk);
    else add('rec1', 'Topo do ciclo: recomprar metade', `RSI mensal em ${Math.round(r)}, com caixa da regra. A outra metade é ${X.topoRecDias} dias depois. ${ag}`, mk); }
  else if (!m.acao && m.fase === 'janela' && m.P && !m.feito && m.queda >= X.topoAviso && rv.prep !== m.P.d)
    add('prep', `Preparar: Bitcoin ${Math.round(m.queda)}% abaixo do pico`, `A regra vende ${X.topoVenda}% se o dia fechar ${X.topoQueda}% abaixo (US$ ${mil(m.pv)}). ${ag}`, v => { v.prep = m.P.d; });
  if (r != null) { if (rv.alto && r < X.rsiMVolta70) rv.alto = false; if (rv.fundo && r > X.rsiMVolta45) rv.fundo = false;
    if (!rv.alto && r >= X.rsiMAlto) add('alto', 'RSI mensal passou de 70', `Esticado, fique atento. A regra não manda vender. ${ag}`, v => { v.alto = true; });
    if (!rv.fundo && r <= X.topoRec && !(m.acao === 'recompra' && L.length)) add('fundo', 'RSI mensal caiu a 45', `Zona de fundo. É só informação. ${ag}`, v => { v.fundo = true; }); }
  avisosCiclo(S, p, hoje, reg, rv, RP, prox, add);
  avisoDist(S, hoje, rv, fx, add);
  return {L, rv, m};
}
// v250 (pedido 24): faixas da distância de 200 dias, guardadas em e.regra.fx = {ate: dia do topo que fechou a alta, alto, muito}. Só trocam quando outra alta termina.
// A série daqui é curta: só vale se tiver o preço realizado de antes do começo daquela alta; senão fica a guardada ou a reserva do limiares.json.
function faixas(G, fx0, prox) {
  try { const F = R.fases(G.S, G.rp, X, prox || null), f = R.faixas(G.S, F, X), i = f ? F.ev.findIndex(e => e.d === f.de) : -1, r0 = G.rp.length ? G.rp[0][0] : Infinity;
    if (i > 0 && (F.ev[i].pq === 'itens' ? r0 <= f.de - 30 : r0 <= F.ev[i - 1].d) && (!fx0 || f.ate > fx0.ate)) return {ate: f.ate, alto: f.alto[0], muito: f.muito[0]}; } catch (e) {}
  return fx0 || {ate: 0, alto: RES.alto[0], muito: RES.muito[0]};
}
// "Muito esticado": fechamento com a distância de 200 dias no vermelho. rv.est = dia do último avisado; na 1ª vez, o que já aconteceu entra como avisado.
function avisoDist(S, hoje, rv, fx, add) {
  if (!fx) return; const L = R.esticadas(S, fx.alto, fx.muito, X), u = L[L.length - 1] || null;
  if (rv.est == null) { rv.est = u ? u.d : 0; return; }
  if (!u || u.d <= rv.est || (rv.est && !(u.rea > rv.est))) return; // fechamento corrigido depois não toca de novo
  if (u.d < hoje - 3) { rv.est = u.d; return; }
  add('esticado', 'Muito esticado', `Preço ${Math.round(u.x)}% acima da média de ${X.virMedia} dias. Atenção, não é ordem de venda.`, v => { v.est = u.d; });
}
// v249 (pedido 23, parte B): Limpeza completa, Alta confirmada, "Pode vir queda" (só na fase Alta) e o fim do sinal; com venda anotada, "Recomprar" pelo preço dela.
// Na 1ª vez com dado, o que já aconteceu entra como avisado. Sem preço realizado, não avalia nada.
function avisosCiclo(S, p, hoje, reg, rv, RP, prox, add) {
  if (!Array.isArray(RP) || !RP.length) return; const F = R.fases(S, RP, X, prox), L = R.sinais(S, X), u = L[L.length - 1] || null, M = R.meio(reg && reg.meio, S, X), ag = `Agora: ${mil(p)}.`;
  const ea = F.ev.filter(e => e.f === 'alta' && e.pq !== 'fim').pop() || null, uA = u && R.faseEm(F, u.d) === 'alta', kr = M.fim ? M.venda.d + '-' + M.fim.d : '';
  if (!rv.f) { rv.f = {lim: F.limpou ? F.ath.d : 0, alta: ea ? ea.d : 0, sin: uA ? u.d : 0, fim: u && u.fim ? u.d : 0, rec: kr}; return; }
  const f = rv.f = Object.assign({}, rv.f), poe = (k, x) => v => { v.f[k] = x; };
  if (ea && ea.d > f.alta) add('alta', 'Alta confirmada', `${ea.pq === 'topo' ? 'Topo histórico novo.' : 'Limpeza e força cumpridas.'} Segurar. ${ag}`, v => { v.f.alta = ea.d; v.f.lim = F.ath.d; });
  else if (F.fase === 'virada' && F.limpou && !F.forca && f.lim !== F.ath.d) add('limpeza', `Limpeza completa: ${X.virLimpa} dias abaixo do preço realizado`, `Falta a força${F.media ? `: fechar acima da média de ${X.virMedia} dias (US$ ${mil(F.media)})` : ''}. ${ag}`, poe('lim', F.ath.d));
  if (u && !u.fim && uA && F.fase === 'alta' && u.d > f.sin && !M.venda) add('queda', 'Pode vir queda', `Esticou e a semana fechou em baixa (US$ ${mil(u.p)}). Quase cara ou coroa, não é ordem de venda. ${ag}`, poe('sin', u.d));
  if (M.venda) { if (u && u.fim) f.fim = u.d; // com venda anotada, valem os dois preços dela
    if (kr && kr !== f.rec) add('meio', 'Meio do ciclo: recomprar', `Fechou ${M.fim.ok ? X.meioAlvo + '% ou mais abaixo' : X.meioPerda + '% ou mais acima'} da sua venda (US$ ${mil(M.venda.p)})${M.fim.ok ? '' : '. Recomprar mesmo mais caro'}. ${ag}`, poe('rec', kr)); }
  else if (u && u.fim && u.d === f.sin && f.fim !== u.d) add('fim', `O sinal terminou: ${u.fim.ok ? `caiu ${X.meioAlvo}%` : `subiu ${X.meioPerda}%`}`, `Fechou em US$ ${mil(u.fim.p)}; o sinal foi em US$ ${mil(u.p)}. ${u.fim.ok ? 'Acertou.' : 'Foi alarme falso.'} ${ag}`, poe('fim', u.d));
}

// confere o que o app mandou: só tipo, dia, preço da venda, % do caixa recomprado e "pulei"; o resto é descartado
function limpaRegra(o) {
  if (!o || typeof o !== 'object' || !Array.isArray(o.N)) return null; const dOk = d => Number.isInteger(d) && d > 15000 && d < 40000;
  const N = o.N.slice(-40).map(n => { if (!n || !dOk(n.d)) return null;
    if (n.t === 'venda') return n.p > 0 && n.p < 1e8 ? {t: 'venda', d: n.d, p: +n.p, pct: 30} : null;
    if (n.t === 'compra') return n.pct > 0 && n.pct <= 100 ? {t: 'compra', d: n.d, pct: +n.pct} : null;
    if (n.t === 'pula') return ['venda', 'recompra', 'alarme'].includes(n.a) && /^[a-z0-9-]{2,30}$/.test(String(n.ch)) ? {t: 'pula', d: n.d, a: n.a, ch: n.ch} : null;
    return null; }).filter(Boolean);
  const pr = p => p > 0 && p < 1e8, meio = (Array.isArray(o.meio) ? o.meio : []).slice(-20).map(n => !n || !dOk(n.d) || !pr(n.p) ? null : n.t === 'venda' ? (n.pct > 0 && n.pct <= 100 ? {t: 'venda', d: n.d, p: +n.p, pct: +n.pct} : null) : n.t === 'compra' ? {t: 'compra', d: n.d, p: +n.p} : null).filter(Boolean);
  return {N, hv: dOk(o.hv) ? o.hv : 0, meio};
}
module.exports = {completa, resume, faixas, avisos, limpaRegra, X};

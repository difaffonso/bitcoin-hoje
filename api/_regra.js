// v246 (pedido 22, parte B): avisos da regra do Topo do ciclo e do RSI mensal, com o app fechado. As contas são as de ../regra.js, o mesmo arquivo do app.
// Guardado em e.regra = {t, fc, S}: S = [[dia UTC, fechamento]] resumida: o fechamento de cada mês, o maior fechamento antes do trecho diário e os últimos
// DIAS dias; assim o RSI mensal e o pico saem iguais aos do app sem guardar tudo. fc = último dia que veio da Coin Metrics (a fonte do app).
// Só busca o que falta. Dia que a Coin Metrics ainda não tem entra pela OKX (ou Binance) e é trocado quando ela publicar.
// Por aparelho: d.regra = {N: anotações sem US$ nem quantidade, hv: dia estimado do próximo halving}; d.rv = o que já foi avisado {j, prep, alto, fundo, ch: [...]}.

const R = require('../regra.js');
const X = Object.assign({}, R.CORTES, require('../limiares.json').regra || {});
const DD = 864e5, DIAS = 2000, INI = R.dia('2010-07-18');

async function pega(u, ms) {
  const c = new AbortController(), to = setTimeout(() => c.abort(), ms);
  try { const r = await fetch(u, {headers: {Accept: 'application/json'}, signal: c.signal}); return r.ok ? await r.json() : null; } catch (e) { return null; } finally { clearTimeout(to); }
}
const boa = L => L.filter(q => Number.isInteger(q[0]) && isFinite(q[1]) && q[1] > 0).map(q => [q[0], +q[1].toFixed(2)]);
async function coinMetrics(de, ms) {
  const j = await pega('https://community-api.coinmetrics.io/v4/timeseries/asset-metrics?assets=btc&metrics=PriceUSD&frequency=1d&start_time=' + R.iso(de) + '&page_size=10000', ms);
  return j && Array.isArray(j.data) ? boa(j.data.map(q => [R.dia(String(q.time).slice(0, 10)), +q.PriceUSD])) : null;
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
// busca o que falta até ontem (UTC). Não mexe em G: devolve {fc, S} ou null (sem série)
async function completa(G, hoje, ms = 6000) {
  const tem = G && Array.isArray(G.S) && G.S.length > 200, ontem = hoje - 1;
  if (tem && G.fc >= ontem) return {fc: G.fc, S: G.S};
  let S = tem ? G.S.slice() : [], fc = tem ? G.fc : INI - 1;
  const cm = await coinMetrics(fc + 1, ms), por = (L, soFalta) => { const m = new Map(S); L.forEach(q => { if (q[0] <= ontem && !(soFalta && m.has(q[0]))) m.set(q[0], q[1]); }); S = [...m].sort((a, b) => a[0] - b[0]); };
  if (cm && cm.length && (tem || cm.length > 3000)) { por(cm); fc = Math.max(fc, Math.min(ontem, cm[cm.length - 1][0])); }
  else if (!tem) { const b = await bitstamp(INI, ontem, ms); if (!b || b.length < 3000) return null; por(b); }
  if (fc < ontem && !(S.length && S[S.length - 1][0] >= ontem)) { const r = await recentes(ms), u = S[S.length - 1][0]; por(r.filter(q => q[0] > Math.min(u, fc)), true); }
  return S.length > 200 ? {fc, S: resume(S)} : null;
}

const mil = v => Math.round(v).toLocaleString('pt-BR');
// o que avisar a este aparelho agora. rv = marcas do que já saiu (muda aqui só a cópia devolvida). Na 1ª vez, RSI e janela entram como já avisados.
function avisos(S, p, hoje, reg, rv0) {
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
  return {L, rv, m};
}

// confere o que o app mandou: só tipo, dia, preço da venda, % do caixa recomprado e "pulei"; o resto é descartado
function limpaRegra(o) {
  if (!o || typeof o !== 'object' || !Array.isArray(o.N)) return null; const dOk = d => Number.isInteger(d) && d > 15000 && d < 40000;
  const N = o.N.slice(-40).map(n => { if (!n || !dOk(n.d)) return null;
    if (n.t === 'venda') return n.p > 0 && n.p < 1e8 ? {t: 'venda', d: n.d, p: +n.p, pct: 30} : null;
    if (n.t === 'compra') return n.pct > 0 && n.pct <= 100 ? {t: 'compra', d: n.d, pct: +n.pct} : null;
    if (n.t === 'pula') return ['venda', 'recompra', 'alarme'].includes(n.a) && /^[a-z0-9-]{2,30}$/.test(String(n.ch)) ? {t: 'pula', d: n.d, a: n.a, ch: n.ch} : null;
    return null; }).filter(Boolean);
  return {N, hv: dOk(o.hv) ? o.hv : 0};
}
module.exports = {completa, resume, avisos, limpaRegra, X};

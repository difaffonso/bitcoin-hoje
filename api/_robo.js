// v256: Robô do Simulador (dinheiro fictício). Guarda a carteira, o diário e as entradas barradas; não calcula sugestão nenhuma.
// A sugestão é a do próprio app: .github/workflows/robo.yml abre a página 1 vez por hora, lê window.__roboLe(saldo) e manda para
// POST /api/alertas-checa.js?q=robo (só com o token OIDC do repositório). A cada 30 minutos (antes 10) manda um POST sem leitura, só para conferir stop e alvos.
// GET /api/alertas-checa.js?q=robo devolve o estado (tudo fictício; nada do Diego entra aqui).
// Regras de saída = as do "Teste dos setups no passado": stop; alvo 1 realiza 50% e leva o stop para a entrada; alvo 2 fecha; 21 dias fecha no preço.
// Na mesma vela, stop antes de alvo. O mesmo setup só entra de novo no dia (UTC) seguinte ao da saída.
// Arquivo próprio e privado (robo/estado.json): nunca mexe em alertas/estado.json. Só o robo.yml grava, uma chamada por vez.
// 30/12: grava só quando algo muda (operação ou leitura da hora), para caber nas 2.000 gravações por mês do plano grátis do Vercel Blob.
// Checagem sem novidade não grava: a próxima refaz as mesmas velas desde o último e.chec gravado e chega ao mesmo resultado.
const {get, put} = require('@vercel/blob');
const ARQ = 'robo/estado.json', MIN = 60e3, HORA = 36e5, DIA = 864e5;
const GUARDA = 75 * MIN; // sem leitura da hora (navegador falhou), grava mesmo assim com 75 min ou mais
// Pausa pedida pelo Diego em 30/12: o Blob conta os últimos 30 dias e o excesso do Robô só sai da conta a partir de 22/01.
// Antes desta data não lê nem grava nada; depois volta sozinho e refaz as velas do período. Mesma data no robo.yml.
const PAUSA_ATE = Date.UTC(2027, 0, 24, 12); // 24/01/2027, 9h de Brasília
const R = {saldo0: 2000, custo: 0.0005, liq2x: 0.45, maxDias: 21, paginas: 6}; // os mesmos de LIMS no index.html

async function ler() {
  let r = null;
  try { r = await get(ARQ, {access: 'private', useCache: false}); } catch (e) { if (!/not.?found|404/i.test(String(e && (e.message || e.name)))) throw e; }
  if (!r || (r.statusCode === 404)) return null;
  // resposta estranha não vira carteira nova: melhor falhar do que apagar o diário
  if (r.statusCode !== 200 || !r.stream) throw new Error('guarda do robô ' + r.statusCode);
  return JSON.parse(await new Response(r.stream).text());
}
const grava = e => put(ARQ, JSON.stringify(e), {access: 'private', allowOverwrite: true, addRandomSuffix: false, contentType: 'application/json', cacheControlMaxAge: 60});
const novo = (p, t) => ({v: 1, saldo0: R.saldo0, saldo: R.saldo0, ini: {t, p}, pos: null, hist: [], curva: [[t, R.saldo0]], somb: [], barr: [], trava: {}, digs: [], leN: 0, lei: null, chec: t, falha: null});

async function pega(u, ms = 8000) { const c = new AbortController(), to = setTimeout(() => c.abort(), ms);
  try { const r = await fetch(u, {signal: c.signal, headers: {Accept: 'application/json'}}); return r.ok ? await r.json() : null; } catch (e) { return null; } finally { clearTimeout(to); } }
// velas de 1 minuto já fechadas, sem buraco, a partir de "de": [[t, h, l, c]]. Buraco grande: páginas da Binance; o resto fica para a próxima checagem.
async function velas(de, agora) {
  const ini = Math.ceil(de / MIN) * MIN, limpa = A => A.map(x => x.map(Number)).filter(x => x.every(isFinite) && x[3] > 0 && x[0] >= ini && x[0] + MIN <= agora).sort((a, b) => a[0] - b[0]);
  if (agora - ini < MIN) return [];
  if (agora - ini < 290 * MIN) { const n = Math.min(300, Math.ceil((agora - ini) / MIN) + 2), j = await pega(`https://www.okx.com/api/v5/market/candles?instId=BTC-USDT&bar=1m&limit=${n}`);
    const A = j && j.code === '0' && Array.isArray(j.data) ? limpa(j.data.map(a => [a[0], a[2], a[3], a[4]])) : []; if (A.length && A[0][0] <= ini + MIN) return A; }
  let O = [], t = ini;
  for (let k = 0; k < R.paginas; k++) { const j = await pega(`https://data-api.binance.vision/api/v3/klines?symbol=BTCUSDT&interval=1m&startTime=${t}&limit=1000`);
    if (!Array.isArray(j) || !j.length) break; const A = limpa(j.map(a => [a[0], a[2], a[3], a[4]])); if (!A.length) break; O = O.concat(A); t = A[A.length - 1][0] + MIN; if (j.length < 1000) break; }
  return O;
}

// ----- contas (as mesmas do Simulador do app)
const pnl = (q, px, frac) => q.valor * frac * q.alav * (px / q.ent - 1) * q.lado;
const liq = q => q.alav >= 2 ? q.ent * (1 - q.lado * R.liq2x) : null;
function fecha(q, frac, px, motivo, t) { frac = Math.min(frac, q.resto);
  q.real += motivo === 'liquidação' ? -q.valor * frac : pnl(q, px, frac) - q.valor * frac * q.alav * R.custo;
  q.saidas.push({t, px, frac, motivo}); q.resto = +(q.resto - frac).toFixed(6);
  if (motivo === 'alvo 1' && q.resto > 0) { q.stop = q.ent; q.a1 = null; } }
// quanto andou a favor e contra, em % do preço de entrada
const extremo = (q, px) => { const d = (px / q.ent - 1) * 100 * q.lado; if (d > q.fav) q.fav = d; if (-d > q.con) q.con = -d; };
// uma vela contra a posição; devolve true se fechou tudo
function vela(q, [t0, h, l, c]) { const lg = q.lado > 0, t = t0 + MIN, lq = liq(q), toca = v => v > 0 && (lg ? l <= v : h >= v), alc = v => v > 0 && (lg ? h >= v : l <= v);
  if (lq && toca(lq) && (!q.stop || (lg ? lq >= q.stop : lq <= q.stop))) { extremo(q, lq); fecha(q, q.resto, lq, 'liquidação', t); return true; }
  if (toca(q.stop)) { const mot = q.stop === q.ent ? 'stop na entrada' : 'stop'; extremo(q, q.stop); fecha(q, q.resto, q.stop, mot, t); return true; }
  extremo(q, lg ? l : h);
  if (q.a1 && alc(q.a1)) { extremo(q, q.a1); fecha(q, 0.5, q.a1, 'alvo 1', t); }
  if (!q.a1 && alc(q.alvo)) { extremo(q, q.alvo); fecha(q, q.resto, q.alvo, 'alvo 2', t); return true; }
  extremo(q, lg ? h : l);
  if (t - q.t0 >= R.maxDias * DIA) { fecha(q, q.resto, c, `prazo de ${R.maxDias} dias`, t); return true; }
  return false; }
const abre = (s, p, t, valor, alav) => ({id: s.id, nome: s.nome, lado: s.lado, t0: t, ent: p, stop: s.stop, stop0: s.stop, a1: s.a1, a10: s.a1, alvo: s.a2, alav, valor, resto: 1, real: 0, saidas: [], fav: 0, con: 0});
const resumo = q => { const res = q.real - q.custoE, risco = q.valor * q.alav * Math.abs(q.ent - q.stop0) / q.ent;
  return {id: q.id, nome: q.nome, lado: q.lado, t0: q.t0, t1: q.saidas[q.saidas.length - 1].t, ent: q.ent, stop0: q.stop0, a1: q.a10, alvo: q.alvo, alav: q.alav, valor: +q.valor.toFixed(2),
    saidas: q.saidas, motivo: q.saidas.map(x => x.motivo).join(', depois '), res: +res.toFixed(2), R: risco > 0 ? +(res / risco).toFixed(2) : null, fav: +q.fav.toFixed(2), con: +q.con.toFixed(2)}; };
const dia = t => Math.floor(t / DIA);

// anda com as velas: carteira e entradas barradas (estas valem US$ 1.000 em 1x, só para medir)
function anda(e, V) { let ev = 0;
  for (const v of V) {
    if (e.pos && v[0] >= e.pos.t0) { const q = e.pos, n0 = q.saidas.length, r0 = q.real, fim = vela(q, v);
      if (q.saidas.length > n0) { e.saldo = Math.max(0, +(e.saldo + q.real - r0).toFixed(4)); e.curva.push([v[0] + MIN, +e.saldo.toFixed(2)]); ev++; }
      if (fim) { e.hist.unshift(Object.assign(resumo(q), {pctS: +((q.real - q.custoE) / q.saldoE * 100).toFixed(2), foto: q.foto})); e.trava[q.id] = dia(v[0] + MIN); e.pos = null; } }
    e.somb = e.somb.filter(q => { if (v[0] < q.t0 || !vela(q, v)) return true; const x = resumo(q); delete x.valor; delete x.res; delete x.saidas;
      e.barr.unshift(Object.assign(x, {sai: q.saidas[q.saidas.length - 1].px, por: q.por, foto: q.foto})); e.trava['b' + q.id] = dia(v[0] + MIN); ev++; return false; });
  }
  if (V.length) e.chec = V[V.length - 1][0] + MIN;
  if (e.hist.length > 500) e.hist.length = 500; if (e.barr.length > 500) e.barr.length = 500; if (e.curva.length > 1200) e.curva.splice(1, e.curva.length - 1200);
  return ev; }

// ----- leitura vinda da página
const num = v => typeof v === 'number' && isFinite(v), txt = (v, n = 160) => typeof v === 'string' ? v.slice(0, n) : '';
const lista = (v, n, m) => Array.isArray(v) ? v.filter(x => typeof x === 'string').slice(0, n).map(x => x.slice(0, m)) : [];
function limpaS(s) { if (!s || !/^[A-F]$/.test(s.id) || (s.lado !== 1 && s.lado !== -1) || ![s.stop, s.a1, s.a2].every(v => num(v) && v > 0)) return null;
  return {id: s.id, nome: txt(s.nome, 40), lado: s.lado, stop: s.stop, a1: s.a1, a2: s.a2, rr: num(s.rr) ? +s.rr.toFixed(2) : null, sOk: s.sOk === true, ok: s.ok === true, bl: lista(s.bl, 8, 120), falta: lista(s.falta, 5, 160), por: lista(s.por, 14, 140),
    forca: Array.isArray(s.forca) && s.forca.every(num) ? s.forca.slice(0, 2) : null, valor: num(s.valor) && s.valor > 0 ? s.valor : null, alav: s.alav === 2 ? 2 : 1}; }
function limpaL(l) { if (!l || !num(l.p) || !(l.p > 0) || !Array.isArray(l.S)) return null; const f = l.foto || {};
  return {p: l.p, S: l.S.map(limpaS).filter(Boolean).slice(0, 6), dig: txt(l.dig, 16), falta: lista(l.falta, 8, 60),
    foto: {nivel: txt(f.nivel, 80), compra: txt(f.compra, 80), curto: txt(f.curto, 40), tend: txt(f.tend, 40), ciclo: txt(f.ciclo, 60), comb: lista(f.comb, 6, 60)}}; }
// o preço ainda está entre o stop e o alvo 1? (o do servidor pode ter andado desde a leitura)
const cabe = (s, p) => s.lado > 0 ? s.stop < p && p < s.a1 : s.stop > p && p > s.a1;
function decide(e, L, p, t) {
  e.leN++; e.falha = null; const livre = (s, k) => !(e.trava[k + s.id] >= dia(t));
  if (L.dig && (!e.digs.length || e.digs[e.digs.length - 1].d !== L.dig)) { e.digs.push({t, d: L.dig}); e.digs = e.digs.slice(-40); }
  e.lei = {t, p, falta: L.falta, foto: L.foto, S: L.S.map(({id, nome, lado, ok, sOk, bl, falta, forca}) => ({id, nome, lado, ok, sOk, bl, falta, forca}))};
  if (L.falta.length) return null; // sem dado não entra nem anota: nunca decide no escuro
  let entrou = null; const tinha = e.pos ? e.pos.id : '';
  if (!e.pos) { const s = L.S.find(x => x.ok && x.valor && cabe(x, p) && livre(x, ''));
    if (s) { const valor = Math.min(s.valor, e.saldo); if (valor >= 1) { const q = abre(s, p, t, valor, s.alav); q.custoE = valor * s.alav * R.custo; q.saldoE = e.saldo; e.saldo = +(e.saldo - q.custoE).toFixed(4);
      q.foto = Object.assign({}, L.foto, {por: s.por, forca: s.forca, rr: s.rr}); e.pos = q; e.curva.push([t, +e.saldo.toFixed(2)]); entrou = s.id; } } }
  // barradas: tinha todas as condições do setup e um filtro (ou a operação já aberta) não deixou
  L.S.forEach(s => { if (!s.sOk || !cabe(s, p) || (e.pos && e.pos.id === s.id) || e.somb.some(q => q.id === s.id) || !livre(s, 'b')) return;
    const por = s.bl.length ? s.bl : !livre(s, '') ? null : e.pos ? [`já havia operação aberta (${tinha || entrou})`] : null; if (!por) return;
    const q = abre(s, p, t, 1000, 1); q.custoE = 1000 * R.custo; q.por = por; q.foto = Object.assign({}, L.foto, {rr: s.rr}); e.somb.push(q); });
  return entrou; }

// uma chamada do robo.yml: confere as velas desde a última vez e, se veio leitura, decide
async function roda(corpo) { const agora = Date.now(); if (agora < PAUSA_ATE) return {ok: true, pausado: new Date(PAUSA_ATE).toISOString()};
  let e = await ler(); const chec0 = e ? e.chec : 0;
  const V = await velas(e ? e.chec : agora - 5 * MIN, agora);
  if (!V.length) return {ok: true, sem_velas: true};
  const p = V[V.length - 1][3], emDia = agora - V[V.length - 1][0] < 5 * MIN;
  if (!e) { if (!corpo || !corpo.leitura || !emDia) return {ok: true, esperando: true}; e = novo(p, agora); e.chec = V[V.length - 1][0] + MIN; }
  const ev = anda(e, V); let entrou = null, leu = null;
  if (corpo && corpo.leitura) { const L = limpaL(corpo.leitura); leu = !L ? 'inválida' : !emDia ? 'velas atrasadas' : Math.abs(L.p / p - 1) > 0.01 ? 'preço diferente' : 'ok';
    if (leu === 'ok') entrou = decide(e, L, p, agora); else e.falha = {t: agora, m: leu}; }
  else if (corpo && corpo.falha) e.falha = {t: agora, m: txt(corpo.falha, 100)};
  const gravou = ev > 0 || !!(corpo && (corpo.leitura || corpo.falha)) || agora - chec0 >= GUARDA; if (gravou) await grava(e);
  return {ok: true, gravou, eventos: ev, leu, faltou: corpo && corpo.leitura && e.lei ? e.lei.falta : undefined, entrou, aberta: !!e.pos, operacoes: e.hist.length, barradas: e.somb.length + e.barr.length}; }

module.exports = {ler, roda, _t: {novo, anda, decide, limpaL, vela, abre, R, velas}};

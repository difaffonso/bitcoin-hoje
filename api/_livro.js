// Ordens esperando (livro de ordens do Bitcoin), v210. Usado por api/coinbase.js?q=livro e por api/alertas-checa.js.
// Soma em US$ as ordens de compra e de venda em degraus de US$ 500 (LV.passo), até 25% acima e abaixo do preço.
// Faixas só com Coinbase + Bitstamp; a Binance vai separada (alcance curto, só perto do preço; somar inflaria a região perto do preço).
// Nunca devolve o livro inteiro: só o resumo dos degraus.
// Histórico (e.livro no alertas/estado.json, gravado pelo alertas-checa, 1 leitura por hora, 7 dias):
// [{t, p, lo, hi, f, bc, c, bv, v}] com c/v em US$ mil (inteiros) por degrau, a partir de bc/bv; f = 1 Coinbase + 2 Bitstamp.
// Arquivos que começam com _ não viram endereço no Vercel.
const LV = require('../limiares.json').livro;

async function pega(u, ms) {
  const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), ms);
  try { const r = await fetch(u, {headers: {Accept: 'application/json', 'User-Agent': 'bitcoin-hoje'}, signal: ctl.signal});
    return r.ok ? await r.json() : {erro: 'HTTP ' + r.status}; }
  catch (e) { return {erro: e.name === 'AbortError' ? 'demorou' : 'não respondeu'}; } finally { clearTimeout(to); }
}
const niv = a => Array.isArray(a) ? a.map(x => [+x[0], +x[1]]).filter(x => x[0] > 0 && x[1] > 0) : null;
const livroOk = j => j && niv(j.bids) && niv(j.asks) && j.bids.length > 10 && j.asks.length > 10;

// soma os níveis de um lado em degraus; ignora o que está a menos de LV.perto % do preço e além de LV.alcance %
function degraus(niveis, p, lado) {
  const m = new Map(), P = LV.passo, lim = p * LV.alcance / 100, perto = p * LV.perto / 100;
  for (const [px, q] of niveis) {
    const d = lado === 'c' ? p - px : px - p;
    if (d < perto || d > lim) continue;
    const k = Math.floor(px / P) * P; m.set(k, (m.get(k) || 0) + px * q);
  }
  return m;
}
// faixa contínua de degraus [b0, b1] de um lado, em US$ mil inteiros
function vetor(maps, b0, b1) {
  const P = LV.passo, out = [];
  for (let k = b0; k <= b1; k += P) { let s = 0; maps.forEach(m => { s += m.get(k) || 0; }); out.push(Math.round(s / 1000)); }
  return out;
}
const lados = p => { const P = LV.passo, a = LV.alcance / 100;
  return {bc: Math.floor(p * (1 - a) / P) * P, ec: Math.floor(p / P) * P, bv: Math.floor(p / P) * P, ev: Math.floor(p * (1 + a) / P) * P}; };

// leitura ao vivo das 3 fontes. ms = tempo limite de cada busca.
async function leitura(ms = 8000) {
  const [cb, bs, bn] = await Promise.all([
    pega('https://api.exchange.coinbase.com/products/BTC-USD/book?level=2', ms),
    pega('https://www.bitstamp.net/api/v2/order_book/btcusd/', ms),
    pega('https://data-api.binance.vision/api/v3/depth?symbol=BTCUSDT&limit=5000', ms)]);
  const F = {cb: livroOk(cb) ? cb : null, bs: livroOk(bs) ? bs : null, bn: livroOk(bn) ? bn : null};
  const erros = {}; if (!F.cb) erros.Coinbase = (cb && cb.erro) || 'resposta estranha'; if (!F.bs) erros.Bitstamp = (bs && bs.erro) || 'resposta estranha';
  if (!F.bn) erros.Binance = (bn && bn.erro) || 'resposta estranha';
  const ref = F.cb || F.bs; if (!ref) return {erro: 'Coinbase e Bitstamp não responderam', erros};
  const b0 = niv(ref.bids).reduce((m, x) => Math.max(m, x[0]), 0), a0 = niv(ref.asks).reduce((m, x) => Math.min(m, x[0]), Infinity);
  const p = (b0 + a0) / 2; if (!(p > 0) || a0 < b0) return {erro: 'preço do livro estranho', erros};
  const L = lados(p), src = {};
  for (const k of ['cb', 'bs']) if (F[k]) src[k] = {c: degraus(niv(F[k].bids), p, 'c'), v: degraus(niv(F[k].asks), p, 'v')};
  const ms0 = Object.values(src);
  const R = {t: Date.now(), p: Math.round(p), f: (F.cb ? 1 : 0) + (F.bs ? 2 : 0), bc: L.bc, c: vetor(ms0.map(s => s.c), L.bc, L.ec), bv: L.bv, v: vetor(ms0.map(s => s.v), L.bv, L.ev), erros};
  // por fonte (só para o detalhe ao vivo, não vai para o histórico)
  R.porFonte = {}; for (const k in src) R.porFonte[k] = {c: vetor([src[k].c], L.bc, L.ec), v: vetor([src[k].v], L.bv, L.ev)};
  if (F.bn) { // Binance: alcance dela (até onde as 5000 ordens chegam)
    const bb = niv(F.bn.bids), ba = niv(F.bn.asks), c = degraus(bb, p, 'c'), v = degraus(ba, p, 'v');
    const lo = bb.reduce((m, x) => Math.min(m, x[0]), Infinity), hi = ba.reduce((m, x) => Math.max(m, x[0]), 0);
    R.bn = {lo: Math.round(lo), hi: Math.round(hi), c: vetor([c], L.bc, L.ec), v: vetor([v], L.bv, L.ev)};
  }
  return R;
}
const paraHist = (R, lo, hi) => ({t: R.t, p: R.p, lo: Math.round(lo || R.p), hi: Math.round(hi || R.p), f: R.f, bc: R.bc, c: R.c, bv: R.bv, v: R.v});

const mediana = a => { const s = a.slice().sort((x, y) => x - y), n = s.length; return n ? (n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2) : 0; };
// faixas fortes de um lado: degrau ≥ LV.mult × mediana do lado; degraus vizinhos juntos; as LV.max maiores
function faixasLado(vet, base, p, lado) {
  const P = LV.passo, idx = vet.map((x, i) => i); // degraus() já tirou o que está perto demais e longe demais
  const med = mediana(idx.map(i => vet[i])); if (!(med > 0)) return {med: 0, fx: []};
  const corte = Math.max(med * LV.mult, (LV.minMi || 0) * 1000), fx = []; let cur = null;
  idx.forEach(i => { if (vet[i] >= corte) { if (cur && cur.i1 === i - 1) { cur.i1 = i; cur.s += vet[i]; } else { cur = {i0: i, i1: i, s: vet[i]}; fx.push(cur); } } else cur = null; });
  return {med, corte, fx: fx.sort((a, b) => b.s - a.s).slice(0, LV.max).map(f => ({lo: base + f.i0 * P, hi: base + (f.i1 + 1) * P, mil: f.s}))};
}
const faixas = R => ({c: faixasLado(R.c, R.bc, R.p, 'c'), v: faixasLado(R.v, R.bv, R.p, 'v')});
// soma de um lado de uma leitura entre lo e hi (US$ mil)
function soma(R, lado, lo, hi) {
  const P = LV.passo, base = lado === 'c' ? R.bc : R.bv, vet = lado === 'c' ? R.c : R.v; let s = 0;
  if (!vet) return 0;
  for (let k = lo; k < hi; k += P) { const i = (k - base) / P; if (i >= 0 && i < vet.length) s += vet[i] || 0; }
  return s;
}

// estado de cada faixa atual a partir do histórico; sumidas = faixas das últimas LV.sumidaH horas que não estão mais lá
function estados(R, H) {
  const agora = R.t, h = (H || []).filter(x => x && x.f === 3 && x.t < agora - 60e3).sort((a, b) => a.t - b.t);
  const horas = h.length ? (agora - h[0].t) / 36e5 : 0, F = faixas(R), out = {c: [], v: []};
  for (const lado of ['c', 'v']) for (const fx of F[lado].fx) {
    const pres = x => soma(x, lado, fx.lo, fx.hi) >= fx.mil * LV.firmeTam / 100;
    let ini = agora, falhas = 0;
    for (let i = h.length - 1; i >= 0; i--) { if (pres(h[i])) { ini = h[i].t; falhas = 0; } else if (++falhas > 2) break; }
    const idade = (agora - ini) / 36e5, h24 = h.filter(x => x.t >= agora - 24 * 36e5);
    const nP = h24.filter(pres).length, fr = h24.length ? nP / h24.length : 0;
    const max24 = h24.reduce((m, x) => Math.max(m, soma(x, lado, fx.lo, fx.hi)), fx.mil);
    const dist = lado === 'c' ? (R.p - fx.hi) / R.p * 100 : (fx.lo - R.p) / R.p * 100;
    let est;
    if (R.f !== 3) est = 'parcial';
    else if (max24 > 0 && fx.mil <= max24 * (1 - LV.encolhe / 100) && dist <= LV.encolheDist) est = 'encolhendo';
    else if (idade < LV.novaH && horas >= LV.novaH) est = 'nova'; // só dá para dizer "nova" com 6 h de histórico
    else if (horas < LV.histH) est = 'medindo';
    else if (fr * 100 >= LV.firmePres) est = 'firme';
    else est = 'instavel';
    const medL = F[lado].med, nD = Math.max(1, (fx.hi - fx.lo) / LV.passo);
    const o = {lo: fx.lo, hi: fx.hi, usd: fx.mil * 1000, mult: medL > 0 ? Math.round(fx.mil / (nD * medL) * 10) / 10 : null, dist: Math.round(dist * 100) / 100, est, idade: Math.round(idade), pres: h24.length ? Math.round(fr * 100) : null, max24: max24 * 1000};
    if (R.porFonte) { o.fontes = {}; if (R.porFonte.cb) o.fontes.Coinbase = soma({bc: R.bc, bv: R.bv, c: R.porFonte.cb.c, v: R.porFonte.cb.v}, lado, fx.lo, fx.hi) * 1000;
      if (R.porFonte.bs) o.fontes.Bitstamp = soma({bc: R.bc, bv: R.bv, c: R.porFonte.bs.c, v: R.porFonte.bs.v}, lado, fx.lo, fx.hi) * 1000; }
    if (R.bn && fx.lo >= R.bn.lo && fx.hi <= R.bn.hi + LV.passo) o.binance = soma({bc: R.bc, bv: R.bv, c: R.bn.c, v: R.bn.v}, lado, fx.lo, fx.hi) * 1000;
    out[lado].push(o);
  }
  // sumidas: faixas vistas em LV.sumidaMin+ leituras das últimas LV.sumidaH horas que hoje têm menos de 40% do tamanho
  const sum = [];
  if (R.f === 3) {
    const rec = h.filter(x => x.t >= agora - LV.sumidaH * 36e5), cand = [];
    rec.forEach(x => { const Fx = faixas(x); ['c', 'v'].forEach(l => Fx[l].fx.forEach(f => cand.push(Object.assign({lado: l, t: x.t}, f)))); });
    cand.sort((a, b) => b.mil - a.mil).forEach(f => {
      if (sum.some(s => s.lado === f.lado && s.lo < f.hi && f.lo < s.hi)) return;
      if (out[f.lado].some(s => s.lo < f.hi && f.lo < s.hi)) return;
      const vezes = rec.filter(x => soma(x, f.lado, f.lo, f.hi) >= f.mil * LV.firmeTam / 100).length;
      if (vezes < LV.sumidaMin || soma(R, f.lado, f.lo, f.hi) >= f.mil * (1 - LV.encolhe / 100)) return;
      // tocou? mínimas/máximas das leituras depois dela e o preço agora
      const dep = h.filter(x => x.t > f.t); let lo = R.p, hi = R.p; dep.forEach(x => { lo = Math.min(lo, x.lo); hi = Math.max(hi, x.hi); });
      const tocou = f.lado === 'c' ? lo <= f.hi : hi >= f.lo;
      // ainda do lado certo do preço (compra abaixo, venda acima); senão o preço passou por ela
      sum.push({lado: f.lado, lo: f.lo, hi: f.hi, usd: f.mil * 1000, est: tocou ? 'executada' : 'retirada', visto: f.t});
    });
  }
  return {horas: Math.round(horas * 10) / 10, n: h.length, compra: out.c, venda: out.v, sumidas: sum.slice(0, 4),
    med: {c: F.c.med * 1000, v: F.v.med * 1000}, total: {c: R.c.reduce((a, b) => a + b, 0) * 1000, v: R.v.reduce((a, b) => a + b, 0) * 1000},
    // v212: degraus do resumo (US$ mil por degrau de US$ 500, Coinbase + Bitstamp) para medir qualquer nível (ex.: resistência de 50 mil)
    degraus: {bc: R.bc, c: R.c, bv: R.bv, v: R.v}, corte: {c: (F.c.corte || 0) * 1000, v: (F.v.corte || 0) * 1000}};
}

// resumo da Binance para a resposta: alcance e total de cada lado dentro dele
function resumoBn(R) {
  if (!R.bn) return null; const s = a => a.reduce((x, y) => x + y, 0) * 1000;
  return {lo: R.bn.lo, hi: R.bn.hi, alcance: Math.round(Math.min(R.p - R.bn.lo, R.bn.hi - R.p) / R.p * 1000) / 10, compra: s(R.bn.c), venda: s(R.bn.v)};
}

module.exports = {LV, leitura, paraHist, faixas, estados, resumoBn, soma};

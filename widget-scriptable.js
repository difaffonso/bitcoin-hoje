// Bitcoin hoje · widget de cotações para a tela de início do iPhone (app Scriptable)
// Mostra as cotações da tela Cotações do app, ao vivo, em duas colunas: os 16 primeiros no widget grande, 6 no médio, 3 no pequeno.
// Cripto: OKX (Binance se a OKX falhar). Ações, índices, câmbio e B3: a mesma função do app no Vercel (CNBC e B3).
// Tocar num ativo abre o gráfico dele no app (os que não têm gráfico abrem Cotações). Não guarda nenhum dado pessoal: só a lista de códigos abaixo.
// Mercado fechado: lua (depois do fechamento e fim de semana) ou sol (antes da abertura). O preço fora do pregão fica só no app.
// Versão do widget: 5 (app versão 113).

// Lista de ativos, na ordem do widget (o grande mostra os 16 primeiros; o médio, 6; o pequeno, 3).
// O botão "Copiar script do widget" do app já põe aqui a sua lista, na ordem da tela Cotações.
const LISTA = ['ETHBTC', 'BTCUSDT', 'ETHUSDT', 'MSTR', 'SPX', 'CCJ', 'VST', 'NVDA', 'GEV', 'SMLL', 'CEG', 'WEGE3', 'EURUSD', 'FCX', 'ABT', 'SYK'];

const APP = 'https://bitcoin-hoje-inky.vercel.app';
const MAX = {small: 3, medium: 6, large: 16, extraLarge: 16};

// cores do app: azul = alta, vermelho = queda, nome em laranja; claro e escuro seguem o iPhone
const cor = (claro, escuro) => Color.dynamic(new Color(claro), new Color(escuro));
const C = {fundo: cor('#ffffff', '#15181f'), tinta: cor('#10131a', '#eceef2'), mudo: cor('#566070', '#a3abb8'),
  sobe: cor('#0b4f8a', '#5aa9f0'), cai: cor('#c1121f', '#ff6b72'), nome: cor('#b35900', '#ffaa4a'), atraso: new Color('#d97706'),
  linha: cor('#e3e5ea', '#2c323d'), fora: cor('#d97706', '#f5a524')};

// o que é cada código (igual à tela Cotações do app)
const CRIPTO = ['BTC', 'ETH', 'SOL', 'XRP', 'BNB', 'ADA', 'DOGE', 'LTC', 'LINK', 'DOT', 'AVAX', 'TRX', 'TON', 'SUI', 'BCH', 'XLM', 'UNI', 'AAVE', 'NEAR', 'HBAR', 'PEPE', 'SHIB'];
const IND = {SPX: '.SPX', NDX: '.NDX', IXIC: '.IXIC', DJI: '.DJI', VIX: '.VIX', RUT: '.RUT', IBOV: '.BVSP', SMLL: '.SMLL', DXY: '.DXY'};
function tipo(c) {
  let m = /^([A-Z0-9]{2,10})(USDT|USDC|BTC|ETH|USD)$/.exec(c);
  if (m && (CRIPTO.includes(m[1]) || /^USD[TC]$/.test(m[2]))) return {c, t: 'cripto', id: m[1] + '-' + (m[2] === 'USD' ? 'USDT' : m[2]), q: m[2], base: m[1]};
  if (IND[c]) return {c, t: 'cnbc', id: IND[c], b3: c === 'IBOV' || c === 'SMLL' ? c : null};
  if ((m = /^(EUR|GBP|AUD|NZD)USD$/.exec(c))) return {c, t: 'cnbc', id: m[1] + '=', fx: true};
  if ((m = /^USD(BRL|JPY|CHF|CAD|MXN|CNY|ARS|CLP|COP)$/.exec(c))) return {c, t: 'cnbc', id: m[1] + '=', fx: true};
  if (/^[A-Z]{4}\d{1,2}$/.test(c)) return {c, t: 'cnbc', id: c + '-BR', b3: c};
  return {c, t: 'cnbc', id: c};
}

// ícone: bolinha colorida com uma marca curta (sem logotipos), como no app
function hslHex(h, s, l) {
  s /= 100; l /= 100; const k = n => (n + h / 30) % 12, a = s * Math.min(l, 1 - l);
  const f = n => Math.round(255 * (l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1))))).toString(16).padStart(2, '0');
  return '#' + f(0) + f(8) + f(4);
}
const corDe = s => { let h = 0; for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) % 360; return hslHex(h, 45, 40); };
function icone(x) {
  const COR = {BTC: '#f7931a', ETH: '#627eea', SOL: '#9945ff', XRP: '#23292f', DOGE: '#c2a633'};
  if (x.t === 'cripto') { const b = x.base; return [COR[b] || corDe(b), b === 'BTC' ? '₿' : b === 'ETH' ? 'Ξ' : b.slice(0, 3)]; }
  if (x.c === 'SPX') return ['#c0262d', '500'];
  if (x.fx) { const m = {EUR: '€', GBP: '£', BRL: 'R$', JPY: '¥', CHF: '₣', AUD: 'A$', NZD: 'NZ$', CAD: 'C$', MXN: 'M$', CNY: '¥'}; return ['#1f5fae', m[x.c.slice(0, 3)] || m[x.c.slice(3)] || '$']; }
  if (x.c === 'MSTR') return ['#f26b1d', '₿'];
  return [corDe(x.c), x.c.replace(/\d+$/, '').slice(0, 4)];
}

const nf = (v, d) => new Intl.NumberFormat('pt-BR', {minimumFractionDigits: d, maximumFractionDigits: d}).format(v);
const casas = (x, p) => x.t === 'cripto' && x.q !== 'USDT' && x.q !== 'USDC' ? (p < 0.01 ? 7 : 5) : x.fx ? 4 : p < 1 ? 4 : 2;
const pct = v => v == null || !isFinite(v) ? '' : (v > 0 ? '+' : v < 0 ? '−' : '') + nf(Math.abs(v), 2) + '%';
const hoje = t => new Date(t).toDateString() === new Date().toDateString();
// fechamento sem hora vem como meia-noite UTC: mostra a data do pregão em UTC (senão no Brasil cai no dia anterior)
const soData = t => t % 864e5 === 0;
// fora do pregão: 'pre' (sol) antes da abertura em dia útil; 'pos' (lua) depois do fechamento e no fim de semana
const partes = (t, tz) => { const o = {}; new Intl.DateTimeFormat('en-US', {timeZone: tz, weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'}).formatToParts(new Date(t)).forEach(x => { o[x.type] = x.value; }); return o; };
const fds = o => o.weekday === 'Sat' || o.weekday === 'Sun', minDe = o => (+o.hour % 24) * 60 + +o.minute;
const ladoNY = t => { const o = partes(t, 'America/New_York'); return fds(o) ? 'pos' : minDe(o) < 570 ? 'pre' : 'pos'; };
function foraDoPregao(x, q) {
  if (x.t === 'cripto' || !q) return null;
  if (x.b3) { const o = partes(Date.now(), 'America/Sao_Paulo'), m = minDe(o); return fds(o) ? 'pos' : m < 600 ? 'pre' : m >= 1080 ? 'pos' : null; }
  if (!q.mkt || q.mkt === 'aberto') return null;
  if (q.ext) return q.ext.tm ? ladoNY(q.ext.tm) : q.ext.tipo === 'pre' ? 'pre' : 'pos';
  return q.mkt === 'pre' ? 'pre' : 'pos';
}
const hora = t => !t ? '' : soData(t) ? new Date(t).toLocaleDateString('pt-BR', {day: '2-digit', month: '2-digit', timeZone: 'UTC'}) : hoje(t) ? new Date(t).toLocaleTimeString('pt-BR', {hour: '2-digit', minute: '2-digit'}) : new Date(t).toLocaleDateString('pt-BR', {day: '2-digit', month: '2-digit'});

async function json(url) { const r = new Request(url); r.timeoutInterval = 10; return await r.loadJSON(); }
async function okx(x) {
  const d = (await json('https://www.okx.com/api/v5/market/ticker?instId=' + x.id)).data[0], p = +d.last, o = +d.sodUtc0;
  if (!(p > 0)) throw new Error('sem preço');
  return {p, ch: o > 0 ? (p / o - 1) * 100 : null, tm: +d.ts, atraso: false};
}
// reserva: vela diária da Binance (abre à meia-noite UTC, igual à OKX)
async function binance(x) {
  const k = (await json('https://data-api.binance.vision/api/v3/klines?interval=1d&limit=1&symbol=' + x.id.replace('-', '')))[0], p = +k[4], o = +k[1];
  if (!(p > 0)) throw new Error('sem preço');
  return {p, ch: o > 0 ? (p / o - 1) * 100 : null, tm: Date.now(), atraso: false};
}
// cotação velha (a busca falhou e ficou a última boa): o horário aparece em laranja
const velho = (x, q) => q && q.tm && !soData(q.tm) && (x.t === 'cripto' || q.mkt === 'aberto') && Date.now() - q.tm > 20 * 60000;

// última cotação boa de cada ativo, para o widget não ficar vazio se a internet falhar
const fm = FileManager.local(), ARQ = fm.joinPath(fm.documentsDirectory(), 'bitcoin-hoje-widget.json');
const ler = () => { try { return JSON.parse(fm.readString(ARQ)) || {}; } catch (e) { return {}; } };

async function busca(lista) {
  const ult = ler(), xs = lista.map(tipo), cn = xs.filter(x => x.t === 'cnbc'), b3 = cn.filter(x => x.b3).map(x => x.b3);
  const tarefas = xs.filter(x => x.t === 'cripto').map(x => okx(x).catch(() => binance(x)).then(v => { ult[x.c] = v; }).catch(() => {}));
  if (cn.length) tarefas.push((async () => {
    try {
      const j = await json(`${APP}/api/cotacoes.js?u=${encodeURIComponent(cn.map(x => x.id).join(','))}${b3.length ? '&b=' + encodeURIComponent(b3.join(',')) : ''}`);
      const q = (j && j.q) || {};
      cn.forEach(x => { const v = q[x.id] || (x.b3 && q['B3:' + x.b3]); if (v) ult[x.c] = {p: v.p, ch: v.ch, tm: v.tm, atraso: !!v.atraso, mkt: v.mkt || null, ext: v.ext && v.ext.p > 0 ? {tm: v.ext.tm, tipo: v.ext.tipo} : null}; });
    } catch (e) {}
  })());
  // o iPhone dá pouco tempo ao widget: depois de 20 s desenha com o que já chegou
  await Promise.race([Promise.all(tarefas), new Promise(ok => { try { Timer.schedule(20000, false, ok); } catch (e) {} })]);
  try { fm.writeString(ARQ, JSON.stringify(ult)); } catch (e) {}
  return ult;
}

// bloco de preço com a variação embaixo, alinhado à direita
function preco(r, x, v, larg, tam) {
  const b = r.addStack(); b.layoutVertically(); b.size = new Size(larg, 0);
  const a = b.addStack(); a.layoutHorizontally(); a.centerAlignContent(); a.addSpacer();
  const pr = a.addText(nf(v.p, casas(x, v.p))); pr.font = Font.semiboldSystemFont(tam); pr.textColor = C.tinta; pr.lineLimit = 1; pr.minimumScaleFactor = 0.6;
  const d = b.addStack(); d.layoutHorizontally(); d.addSpacer();
  const vr = d.addText(pct(v.ch)); vr.font = Font.semiboldSystemFont(tam - 2); vr.textColor = v.ch > 0 ? C.sobe : v.ch < 0 ? C.cai : C.mudo; vr.lineLimit = 1; vr.minimumScaleFactor = 0.6;
}

// uma linha: bolinha e código encostados à esquerda, preço e % alinhados à direita (todas com a mesma largura)
function linha(col, c, q, larg, fam, T) {
  const x = tipo(c), [fundoIc, marca] = icone(x), peq = fam === 'small', ic = peq ? 0 : T.ic;
  const r = col.addStack(); r.layoutHorizontally(); r.centerAlignContent(); r.size = new Size(larg, 0);
  r.url = APP + '/?g=' + encodeURIComponent(c);  // tocar na linha abre o gráfico desse ativo no app
  if (ic) {
    const b = r.addStack(); b.size = new Size(ic, ic); b.cornerRadius = ic / 2; b.backgroundColor = new Color(fundoIc); b.centerAlignContent();
    const n = [...marca].length, mk = b.addText(marca); mk.font = Font.boldSystemFont(Math.round(ic * (n <= 2 ? 0.46 : n === 3 ? 0.35 : 0.28))); mk.textColor = Color.white(); mk.lineLimit = 1; mk.minimumScaleFactor = 0.6;
    r.addSpacer(T.vao);
  }
  const t = r.addStack(); t.layoutVertically();
  const l1 = t.addStack(); l1.layoutHorizontally(); l1.bottomAlignContent();
  const nm = l1.addText(c); nm.font = Font.boldSystemFont(T.nome); nm.textColor = C.tinta; nm.lineLimit = 1; nm.minimumScaleFactor = 0.7;
  if (q && q.atraso) { l1.addSpacer(2); const d = l1.addText('D'); d.font = Font.boldSystemFont(T.sub - 1); d.textColor = C.atraso; }
  // segunda linha: horário ao vivo; fora do pregão, lua ou sol antes da data do último pregão
  const lado = foraDoPregao(x, q), l2 = t.addStack(); l2.layoutHorizontally(); l2.centerAlignContent();
  if (lado) {
    const im = l2.addImage(SFSymbol.named(lado === 'pre' ? 'sun.max.fill' : 'moon.fill').image); im.imageSize = new Size(T.sub - 1, T.sub - 1); im.tintColor = C.fora;
    l2.addSpacer(3);
  }
  const sub = l2.addText(q && q.tm ? hora(q.tm) : ''); sub.font = Font.systemFont(T.sub);
  sub.textColor = velho(x, q) ? C.fora : C.mudo; sub.lineLimit = 1; sub.minimumScaleFactor = 0.7;
  r.addSpacer();  // empurra o preço para a direita
  if (!q) { const s = r.addText('sem cotação'); s.font = Font.systemFont(10); s.textColor = C.mudo; return; }
  preco(r, x, q, T.preco, T.num);
}

function divisoria(col, larg, ic, vao) {
  const s = col.addStack(); s.layoutHorizontally(); s.size = new Size(larg, 0.5);
  if (ic) s.addSpacer(ic + vao);
  const l = s.addStack(); l.size = new Size(larg - (ic ? ic + vao : 0), 0.5); l.backgroundColor = C.linha;
}

async function monta(fam) {
  const lista = LISTA.slice(0, MAX[fam] || 16), ult = await busca(lista);
  const w = new ListWidget(); w.backgroundColor = C.fundo; w.url = APP + '/#cotacoes';
  // pedido ao iPhone: atualizar em 15 min (o iPhone decide a hora de verdade e às vezes demora bem mais)
  w.refreshAfterDate = new Date(Date.now() + 15 * 60000);
  // embaixo um pouco mais de folga: o Scriptable às vezes põe um botão de atualizar no canto de baixo
  const pad = 10, padB = fam === 'small' ? 10 : 18; w.setPadding(pad, pad, padB, pad);
  // tamanho do widget pela tela do iPhone (tabela da Apple: o grande tem ~87% da largura e altura ~1,05 vez a largura)
  let tela = 390; try { tela = Device.screenSize().width || 390; } catch (e) {}
  const W = fam === 'small' ? Math.min(170, Math.round(tela * 0.405)) : Math.min(364, Math.round(tela * 0.867));
  const H = fam === 'small' ? W : fam === 'medium' ? Math.round(W * 0.467) : Math.round(W * 1.049);
  const area = W - 2 * pad, alt = H - pad - padB - 2;
  const duas = fam !== 'small', gap = 10, larg = duas ? Math.floor((area - gap) / 2) : area;
  const porCol = duas ? Math.ceil(lista.length / 2) : lista.length;
  // letras e bolinhas crescem com a altura que sobra para cada linha
  const porLinha = alt / Math.max(porCol, 1), k = Math.max(0.85, Math.min(1.1, porLinha / 42));
  const T = {ic: Math.round(28 * k), vao: 6, nome: Math.round(15 * k * 10) / 10, sub: Math.round(12 * k * 10) / 10, num: Math.round(15 * k * 10) / 10};
  T.preco = Math.min(Math.round(T.num * 4.2), Math.floor(larg * 0.45));
  const ic = fam === 'small' ? 0 : T.ic;
  const corpo = w.addStack(); corpo.layoutHorizontally(); corpo.topAlignContent(); corpo.size = new Size(area, alt);
  [lista.slice(0, porCol), lista.slice(porCol)].filter(p => p.length).forEach((parte, i) => {
    if (i) corpo.addSpacer(gap);
    const col = corpo.addStack(); col.layoutVertically(); col.size = new Size(larg, alt);
    // as linhas se espalham pela altura toda, com divisórias no meio do vão
    parte.forEach((c, j) => { if (j) { col.addSpacer(); divisoria(col, larg, ic, T.vao); col.addSpacer(); } linha(col, c, ult[c], larg, fam, T); });
    if (parte.length < porCol) col.addSpacer();
  });
  return w;
}

const fam = config.widgetFamily || 'large';
const w = await monta(fam);
if (config.runsInWidget) Script.setWidget(w); else await w.presentLarge();
Script.complete();

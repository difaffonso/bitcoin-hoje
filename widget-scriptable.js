// Bitcoin hoje · widget de cotações para a tela de início do iPhone (app Scriptable)
// Mostra as cotações da tela Cotações do app, ao vivo, em duas colunas (até 16 ativos no widget grande).
// Cripto: OKX. Ações, índices, câmbio e B3: a mesma função do app no Vercel (CNBC e B3).
// Tocar num ativo abre o gráfico dele no app (os que não têm gráfico abrem Cotações). Não guarda nenhum dado pessoal: só a lista de códigos abaixo.

// Lista de ativos, na ordem do widget. O botão "Copiar script do widget" do app já põe aqui a sua lista.
const LISTA = ['ETHBTC', 'BTCUSDT', 'ETHUSDT', 'MSTR', 'SPX', 'CCJ', 'VST', 'NVDA', 'GEV', 'SMLL', 'CEG', 'WEGE3', 'EURUSD', 'FCX', 'ABT', 'SYK'];

const APP = 'https://bitcoin-hoje-inky.vercel.app';
const MAX = {small: 3, medium: 6, large: 16, extraLarge: 16};

// cores do app: azul = alta, vermelho = queda, nome em laranja; claro e escuro seguem o iPhone
const cor = (claro, escuro) => Color.dynamic(new Color(claro), new Color(escuro));
const C = {fundo: cor('#ffffff', '#15181f'), tinta: cor('#10131a', '#eceef2'), mudo: cor('#566070', '#a3abb8'),
  sobe: cor('#0b4f8a', '#5aa9f0'), cai: cor('#c1121f', '#ff6b72'), nome: cor('#b35900', '#ffaa4a'), atraso: new Color('#d97706'),
  linha: cor('#dcdfe5', '#2c323d')};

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
const hora = t => !t ? '' : soData(t) ? new Date(t).toLocaleDateString('pt-BR', {day: '2-digit', month: '2-digit', timeZone: 'UTC'}) : hoje(t) ? new Date(t).toLocaleTimeString('pt-BR', {hour: '2-digit', minute: '2-digit'}) : new Date(t).toLocaleDateString('pt-BR', {day: '2-digit', month: '2-digit'});

async function json(url) { const r = new Request(url); r.timeoutInterval = 10; return await r.loadJSON(); }
async function okx(x) {
  const d = (await json('https://www.okx.com/api/v5/market/ticker?instId=' + x.id)).data[0], p = +d.last, o = +d.sodUtc0;
  if (!(p > 0)) throw new Error('sem preço');
  return {p, ch: o > 0 ? (p / o - 1) * 100 : null, tm: +d.ts, atraso: false};
}

// última cotação boa de cada ativo, para o widget não ficar vazio se a internet falhar
const fm = FileManager.local(), ARQ = fm.joinPath(fm.documentsDirectory(), 'bitcoin-hoje-widget.json');
const ler = () => { try { return JSON.parse(fm.readString(ARQ)) || {}; } catch (e) { return {}; } };

async function busca(lista) {
  const ult = ler(), xs = lista.map(tipo), cn = xs.filter(x => x.t === 'cnbc'), b3 = cn.filter(x => x.b3).map(x => x.b3);
  const tarefas = xs.filter(x => x.t === 'cripto').map(x => okx(x).then(v => { ult[x.c] = v; }).catch(() => {}));
  if (cn.length) tarefas.push((async () => {
    try {
      const j = await json(`${APP}/api/cotacoes.js?u=${encodeURIComponent(cn.map(x => x.id).join(','))}${b3.length ? '&b=' + encodeURIComponent(b3.join(',')) : ''}`);
      const q = (j && j.q) || {};
      cn.forEach(x => { const v = q[x.id] || (x.b3 && q['B3:' + x.b3]); if (v) ult[x.c] = {p: v.p, ch: v.ch, tm: v.tm, atraso: !!v.atraso}; });
    } catch (e) {}
  })());
  await Promise.all(tarefas);
  try { fm.writeString(ARQ, JSON.stringify(ult)); } catch (e) {}
  return ult;
}

function linha(col, c, q, larg) {
  const x = tipo(c), [fundoIc, marca] = icone(x);
  const r = col.addStack(); r.layoutHorizontally(); r.centerAlignContent(); r.size = new Size(larg, 0);
  r.url = APP + '/?g=' + encodeURIComponent(c);  // tocar na linha abre o gráfico desse ativo no app
  const ic = r.addStack(); ic.size = new Size(26, 26); ic.cornerRadius = 13; ic.backgroundColor = new Color(fundoIc); ic.centerAlignContent();
  const mk = ic.addText(marca); mk.font = Font.boldSystemFont([...marca].length <= 2 ? 13 : [...marca].length === 3 ? 10 : 8); mk.textColor = Color.white(); mk.lineLimit = 1; mk.minimumScaleFactor = 0.6;
  r.addSpacer(7);
  const t = r.addStack(); t.layoutVertically();
  const l1 = t.addStack(); l1.layoutHorizontally(); l1.bottomAlignContent();
  const nm = l1.addText(c); nm.font = Font.boldSystemFont(13); nm.textColor = C.nome; nm.lineLimit = 1; nm.minimumScaleFactor = 0.7;
  if (q && q.atraso) { l1.addSpacer(3); const d = l1.addText('D'); d.font = Font.boldSystemFont(10); d.textColor = C.atraso; }
  l1.addSpacer();
  const hr = l1.addText(q ? hora(q.tm) : ''); hr.font = Font.systemFont(10); hr.textColor = C.mudo; hr.lineLimit = 1;
  const l2 = t.addStack(); l2.layoutHorizontally(); l2.bottomAlignContent();
  if (q) {
    const pr = l2.addText(nf(q.p, casas(x, q.p))); pr.font = Font.semiboldSystemFont(13); pr.textColor = C.tinta; pr.lineLimit = 1; pr.minimumScaleFactor = 0.7;
    l2.addSpacer(5);
    const vr = l2.addText(pct(q.ch)); vr.font = Font.semiboldSystemFont(12); vr.textColor = q.ch > 0 ? C.sobe : q.ch < 0 ? C.cai : C.mudo; vr.lineLimit = 1; vr.minimumScaleFactor = 0.7;
  } else { const s = l2.addText('sem cotação'); s.font = Font.systemFont(12); s.textColor = C.mudo; }
  l2.addSpacer();
}

async function monta(fam) {
  const lista = LISTA.slice(0, MAX[fam] || 16), ult = await busca(lista);
  const w = new ListWidget(); w.backgroundColor = C.fundo; w.url = APP + '/#cotacoes';
  w.refreshAfterDate = new Date(Date.now() + 5 * 60000);
  w.setPadding(12, 12, 12, 12);
  const duas = fam !== 'small', porCol = duas ? Math.ceil(lista.length / 2) : lista.length;
  // largura de cada coluna pela tela (widget grande ocupa ~87% da largura do iPhone)
  let tela = 390; try { tela = Device.screenSize().width || 390; } catch (e) {}
  const area = Math.min(364, Math.round(tela * 0.867)) - 24, larg = duas ? Math.floor((area - 10) / 2) : area;
  // cabeçalho: nome e hora em que o widget buscou as cotações
  const cab = w.addStack(); cab.layoutHorizontally(); cab.centerAlignContent();
  const tt = cab.addText('₿ Cotações'); tt.font = Font.boldSystemFont(13); tt.textColor = C.nome;
  cab.addSpacer();
  const at = cab.addText('atualizado ' + new Date().toLocaleTimeString('pt-BR', {hour: '2-digit', minute: '2-digit'})); at.font = Font.systemFont(10); at.textColor = C.mudo;
  w.addSpacer(fam === 'large' || fam === 'extraLarge' ? 10 : 6);
  const corpo = w.addStack(); corpo.layoutHorizontally(); corpo.topAlignContent();
  [lista.slice(0, porCol), lista.slice(porCol)].filter(p => p.length).forEach((parte, i) => {
    if (i) corpo.addSpacer(10);
    const col = corpo.addStack(); col.layoutVertically();
    parte.forEach((c, j) => { if (j) col.addSpacer(fam === 'large' || fam === 'extraLarge' ? 10 : 6); linha(col, c, ult[c], larg); });
  });
  return w;
}

const fam = config.widgetFamily || 'large';
const w = await monta(fam);
if (config.runsInWidget) Script.setWidget(w); else await w.presentLarge();
Script.complete();

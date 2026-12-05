// Bitcoin hoje · widget de cotações para a tela de início do iPhone (app Scriptable)
// Mostra as cotações da tela Cotações do app, ao vivo, numa lista de uma coluna: os 8 primeiros no widget grande, 3 no médio e no pequeno.
// Cripto: OKX. Ações, índices, câmbio e B3: a mesma função do app no Vercel (CNBC e B3).
// Tocar num ativo abre o gráfico dele no app (os que não têm gráfico abrem Cotações). Não guarda nenhum dado pessoal: só a lista de códigos abaixo.

// Lista de ativos, na ordem do widget (o grande mostra os 8 primeiros; o médio e o pequeno, os 3 primeiros).
// O botão "Copiar script do widget" do app já põe aqui a sua lista, na ordem da tela Cotações.
const LISTA = ['ETHBTC', 'BTCUSDT', 'ETHUSDT', 'MSTR', 'SPX', 'CCJ', 'VST', 'NVDA', 'GEV', 'SMLL', 'CEG', 'WEGE3', 'EURUSD', 'FCX', 'ABT', 'SYK'];

const APP = 'https://bitcoin-hoje-inky.vercel.app';
const MAX = {small: 3, medium: 3, large: 8, extraLarge: 8};

// cores do app: azul = alta, vermelho = queda, nome em laranja; claro e escuro seguem o iPhone
const cor = (claro, escuro) => Color.dynamic(new Color(claro), new Color(escuro));
const C = {fundo: cor('#ffffff', '#15181f'), tinta: cor('#10131a', '#eceef2'), mudo: cor('#566070', '#a3abb8'),
  sobe: cor('#0b4f8a', '#5aa9f0'), cai: cor('#c1121f', '#ff6b72'), nome: cor('#b35900', '#ffaa4a'), atraso: new Color('#d97706'),
  linha: cor('#e3e5ea', '#2c323d'), ext: cor('#fdf3e1', '#3a2f1c')};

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
      cn.forEach(x => { const v = q[x.id] || (x.b3 && q['B3:' + x.b3]); if (v) ult[x.c] = {p: v.p, ch: v.ch, tm: v.tm, atraso: !!v.atraso, mkt: v.mkt || null, ext: v.ext || null, nome: v.nome || null}; });
    } catch (e) {}
  })());
  await Promise.all(tarefas);
  try { fm.writeString(ARQ, JSON.stringify(ult)); } catch (e) {}
  return ult;
}

// nome de cada ativo na segunda linha (como numa lista de observação)
const NOMEC = {BTC: 'Bitcoin', ETH: 'Ethereum', SOL: 'Solana', XRP: 'XRP', BNB: 'BNB', ADA: 'Cardano', DOGE: 'Dogecoin', LTC: 'Litecoin', LINK: 'Chainlink', DOT: 'Polkadot', AVAX: 'Avalanche', TRX: 'Tron', TON: 'Toncoin', SUI: 'Sui', BCH: 'Bitcoin Cash', XLM: 'Stellar', UNI: 'Uniswap', AAVE: 'Aave', NEAR: 'Near', HBAR: 'Hedera', PEPE: 'Pepe', SHIB: 'Shiba Inu'};
const NOMES = {SPX: 'S&P 500', NDX: 'Nasdaq 100', IXIC: 'Nasdaq', DJI: 'Dow Jones', VIX: 'VIX', RUT: 'Russell 2000', IBOV: 'Ibovespa', SMLL: 'Small caps B3', DXY: 'Índice do dólar',
  MSTR: 'Strategy', CCJ: 'Cameco', VST: 'Vistra', NVDA: 'NVIDIA', GEV: 'GE Vernova', CEG: 'Constellation Energy', WEGE3: 'WEG', FCX: 'Freeport-McMoRan', ABT: 'Abbott', SYK: 'Stryker', MRVL: 'Marvell',
  AAPL: 'Apple', MSFT: 'Microsoft', GOOG: 'Alphabet', GOOGL: 'Alphabet', AMZN: 'Amazon', META: 'Meta', TSLA: 'Tesla', PETR4: 'Petrobras', VALE3: 'Vale', ITUB4: 'Itaú'};
const MOEDA = {EUR: 'Euro', GBP: 'Libra', AUD: 'Dólar australiano', NZD: 'Dólar neozelandês', USD: 'Dólar', BRL: 'Real', JPY: 'Iene', CHF: 'Franco suíço', CAD: 'Dólar canadense', MXN: 'Peso mexicano', CNY: 'Yuan', ARS: 'Peso argentino', CLP: 'Peso chileno', COP: 'Peso colombiano'};
function nomeDe(x, q) {
  if (x.t === 'cripto') return (NOMEC[x.base] || x.base) + ' / ' + (x.q === 'BTC' ? 'Bitcoin' : x.q === 'ETH' ? 'Ethereum' : x.q);
  if (x.fx) return (MOEDA[x.c.slice(0, 3)] || x.c.slice(0, 3)) + ' / ' + (MOEDA[x.c.slice(3)] || x.c.slice(3));
  return NOMES[x.c] || (q && q.nome) || x.c;
}
const EXT = q => q && q.ext && q.mkt !== 'aberto' && q.ext.p > 0 ? q.ext : null;  // preço antes da abertura ou depois do fechamento

// bloco de preço com a variação embaixo, alinhado à direita
function preco(r, x, v, larg, tam, ext) {
  const b = r.addStack(); b.layoutVertically(); b.size = new Size(larg, 0);
  if (ext) { b.backgroundColor = C.ext; b.cornerRadius = 7; b.setPadding(1, 4, 1, 5); }
  const a = b.addStack(); a.layoutHorizontally(); a.centerAlignContent(); a.addSpacer();
  if (ext) { const ic = a.addImage(SFSymbol.named(ext === 'pre' ? 'sun.max.fill' : 'moon.fill').image); ic.imageSize = new Size(10, 10); ic.tintColor = C.atraso; a.addSpacer(3); }
  const pr = a.addText(nf(v.p, casas(x, v.p))); pr.font = Font.semiboldSystemFont(tam); pr.textColor = C.tinta; pr.lineLimit = 1; pr.minimumScaleFactor = 0.6;
  const d = b.addStack(); d.layoutHorizontally(); d.addSpacer();
  const vr = d.addText(pct(v.ch)); vr.font = Font.semiboldSystemFont(tam - 2); vr.textColor = v.ch > 0 ? C.sobe : v.ch < 0 ? C.cai : C.mudo; vr.lineLimit = 1; vr.minimumScaleFactor = 0.6;
}

function linha(w, c, q, area, fam) {
  const x = tipo(c), [fundoIc, marca] = icone(x), peq = fam === 'small', ic = peq ? 0 : fam === 'medium' ? 32 : 34, tam = peq ? 13 : 15;
  const r = w.addStack(); r.layoutHorizontally(); r.centerAlignContent(); r.size = new Size(area, 0);
  r.url = APP + '/?g=' + encodeURIComponent(c);  // tocar na linha abre o gráfico desse ativo no app
  if (ic) {
    const b = r.addStack(); b.size = new Size(ic, ic); b.cornerRadius = ic / 2; b.backgroundColor = new Color(fundoIc); b.centerAlignContent();
    const n = [...marca].length, mk = b.addText(marca); mk.font = Font.boldSystemFont(n <= 2 ? 15 : n === 3 ? 11 : 9); mk.textColor = Color.white(); mk.lineLimit = 1; mk.minimumScaleFactor = 0.6;
    r.addSpacer(10);
  }
  const t = r.addStack(); t.layoutVertically();
  const l1 = t.addStack(); l1.layoutHorizontally(); l1.bottomAlignContent();
  const nm = l1.addText(c); nm.font = Font.boldSystemFont(tam); nm.textColor = C.tinta; nm.lineLimit = 1; nm.minimumScaleFactor = 0.7;
  if (q && q.atraso) { l1.addSpacer(3); const d = l1.addText('D'); d.font = Font.boldSystemFont(10); d.textColor = C.atraso; }
  const sub = t.addText(peq ? (q ? hora(q.tm) : '') : nomeDe(x, q) + (q && q.tm ? ' · ' + hora(q.tm) : ''));
  sub.font = Font.systemFont(peq ? 11 : 12); sub.textColor = C.mudo; sub.lineLimit = 1;
  r.addSpacer(6);
  if (!q) { r.addSpacer(); const s = r.addText('sem cotação'); s.font = Font.systemFont(12); s.textColor = C.mudo; return; }
  const ext = !peq && EXT(q), lp = peq ? 72 : 84;
  if (ext) { preco(r, x, ext, lp + 6, tam - 1, ext.tipo === 'pre' ? 'pre' : 'pos'); r.addSpacer(6); }
  preco(r, x, q, lp, tam, null);
}

function divisoria(w, area, ic) {
  const s = w.addStack(); s.layoutHorizontally(); s.size = new Size(area, 0.5);
  if (ic) s.addSpacer(ic + 10);
  const l = s.addStack(); l.size = new Size(area - (ic ? ic + 10 : 0), 0.5); l.backgroundColor = C.linha;
}

async function monta(fam) {
  const lista = LISTA.slice(0, MAX[fam] || 8), ult = await busca(lista);
  const w = new ListWidget(); w.backgroundColor = C.fundo; w.url = APP + '/#cotacoes';
  w.refreshAfterDate = new Date(Date.now() + 5 * 60000);
  const pad = fam === 'small' ? 12 : 14; w.setPadding(pad - 2, pad + 2, pad - 2, pad);
  // largura útil pela tela (widget médio e grande ocupam ~87% da largura do iPhone; o pequeno, ~41%)
  let tela = 390; try { tela = Device.screenSize().width || 390; } catch (e) {}
  const area = (fam === 'small' ? Math.min(170, Math.round(tela * 0.41)) : Math.min(364, Math.round(tela * 0.867))) - 2 * pad - 2;
  const ic = fam === 'small' ? 0 : fam === 'medium' ? 32 : 34;
  w.addSpacer();
  lista.forEach((c, j) => { if (j) { w.addSpacer(4); divisoria(w, area, ic); w.addSpacer(4); } linha(w, c, ult[c], area, fam); });
  w.addSpacer();
  return w;
}

const fam = config.widgetFamily || 'large';
const w = await monta(fam);
if (config.runsInWidget) Script.setWidget(w); else await w.presentLarge();
Script.complete();

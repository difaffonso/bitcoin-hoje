// v256: abre o app publicado num navegador limpo e lê a sugestão do Simulador (window.__roboLe) para o Robô.
// Uso: node .github/robo.mjs <arquivo de saída>. Escreve {leitura} ou {falha}; nunca recebe o token.
import {createRequire} from 'node:module';
import fs from 'node:fs';
const {chromium} = createRequire(process.env.ROBO_MOD || import.meta.url)('playwright-core');
const SITE = process.env.ROBO_SITE || 'https://bitcoin-hoje-inky.vercel.app', saida = process.argv[2];
let b, r;
try {
  const e = await (await fetch(SITE + '/api/alertas-checa.js?q=robo')).json(), saldo = e && e.saldo > 0 ? e.saldo : 2000;
  b = await chromium.launch(process.env.ROBO_CHROME ? {executablePath: process.env.ROBO_CHROME} : {channel: 'chrome'});
  const p = await b.newPage({viewport: {width: 430, height: 932}, locale: 'pt-BR', timezoneId: 'America/Sao_Paulo'});
  await p.goto(SITE + '/#tecnica', {waitUntil: 'domcontentloaded', timeout: 60000});
  await p.waitForFunction(s => { const l = window.__roboLe && window.__roboLe(s); return l && !l.falta.length && l.S.length; }, saldo, {timeout: 100000, polling: 3000}).catch(() => {});
  await p.waitForTimeout(+process.env.ROBO_ESPERA || 65000); // mais uma volta do faz(): fontes mais lentas (baleias, combinações, liquidação)
  const l = await p.evaluate(s => window.__roboLe ? window.__roboLe(s) : null, saldo);
  r = l ? {leitura: l} : {falha: 'o app não carregou os dados'};
} catch (er) { r = {falha: String(er && er.message || er).split('\n')[0].slice(0, 100)}; }
if (b) await b.close().catch(() => {});
fs.writeFileSync(saida, JSON.stringify(r));
console.log(r.leitura ? `leitura: preço ${r.leitura.p}; faltou: ${r.leitura.falta.join(', ') || 'nada'}` : 'falha: ' + r.falha);
process.exit(0);

# Bitcoin hoje — instruções para o Claude Code

O planejamento é feito no Projeto "Sistema Bitcoin" do Claude; aqui é execução e publicação. Dono: Diego. App de lazer e aprendizado.

## Como trabalhar
- Escrever sempre em português, de forma curta e prática.
- Publicar = commit e push direto em main, sem branch separada. O Vercel publica sozinho.
- Ler só a parte do código que a mudança toca (grep/offset). Nunca ler o index.html inteiro (~1,5 MB).
- A cada versão nova: aumentar const VERSAO e o texto "Versão N." do rodapé (os dois juntos). No fim, avisar o Diego para fechar e abrir o app e conferir a versão no rodapé.
- Antes de publicar, checar a sintaxe dos blocos <script> do index.html (node --check).
- Juntar ajustes num commit só. Evitar recalibrações finas; ajustar só quando a diferença for grande.
- Não atrapalhar o sistema da clínica, que está no mesmo Vercel (time difaffonsos-projects).

## Onde fica cada coisa
- index.html: o app inteiro. Site: bitcoin-hoje-inky.vercel.app.
- limiares.json: cortes compartilhados entre app e servidor (baleias; v182: "wyckoff", lidos pelo app em LIMW).
- api/: funções serverless (agenda, alertas, alertas-checa, cbbi, coinbase, cotacoes, etf, hist, hl, okx, onchain (v179: também ?q=nrpl), velas; partes comuns _alertas-comum e _baleias). Já são 12 (limite do plano grátis do Vercel): fonte nova entra numa função existente com ?q=, não em arquivo novo.
- .github/workflows/alertas.yml, sw.js, manifest.json.
- widget-scriptable.js: widget do iPhone (Scriptable, versão 5). Toda mudança nele precisa ser colada de novo no Scriptable; o botão "Copiar script do widget" em Cotações busca o mais novo.

## Regras do app
- Objetivo central: máxima interação entre indicadores; um indicador sozinho não diz nada. Resumo simples e claro no topo; detalhe só ao tocar.
- Tudo ao vivo, nada congelado no build. Sem fonte grátis, mostrar a data do dado.
- Ganho/variação positiva em azul, negativa em vermelho, em todas as telas.
- Não chamar de "topo" nem "virada para baixo" o que é só tendência de baixa em andamento; virada é quando perde o nível vindo de cima.
- Título do tópico diz o nível (ex.: "volume muito acima do normal"); a variação pequena fica na explicação. Dizer "zona de muito volume", nunca "nó".
- Menus enxutos e em sanfona; textos de 1 a 3 linhas, em tópicos curtos.
- Níveis (Arco-íris, liquidação, zonas de volume, preço realizado) são leitura, não alvo.

## Dados
- Números do Diego só no localStorage do iPhone, nunca no código. Credenciais de corretora nunca vão para o app.
- Cache ao vivo (fora da cópia de segurança; btc-agenda-v1 também guarda stablecoins e opções, btc-baleias-v1 o custo de curto e de longo prazo): btc-vivo-v2, btc-hist-v1, btc-hist-bc-v1, btc-parec-oos-v1, btc-mvrv-v1, btc-cbbi-v1, btc-hl-v1, btc-pressao-v1, btc-alerta-dev-v1, btc-baleias-v1, btc-comb-teste-v1, btc-agenda-v1, btc-aviso-v1, btc-aviso-ok-v1, btc-wyckoff-v1, btc-sim-teste-v1, btc-ficha-v2.
- Dados do Diego (entram na cópia de segurança): as demais btc-* e cotacoes-lista-v1.

## Plano de ciclo (o app deve respeitar)
- Vender pouco e em partes só em resistência boa e com preço esticado; a porcentagem cresce com a força da resistência.
- Recomprar com esse caixa numa queda de ~30%, guiada por sinais de fundo local; caixa máximo 25–30%; sem dinheiro de fora.
- Abaixo do preço realizado é zona para começar compras em partes (DCA).

## Telas (v159)
- Início: preço e alertas, "Atenção agora" (v163: quadro vermelho #avTop no topo, no lugar do "nada mudou"; sem nada, só a linha cinza), "O que está acontecendo" (#lgC, fechado), Plano em ação (#iniS) + Minha posição, botão "Ver todos os sinais ›".
- Sinais (data-tela="sinais", 2ª aba): #sgC com Cenário agora (#sgCn), lista de indicadores (Ciclo #sgCiclo, Tendência #sgTend…), Suporte/Resistência e "Ver os números"; #sgS com Curto e longo prazo. A mesma função faz() desenha #lgC e #sgC a cada minuto. Os quadrinhos do bloco são links data-ir="sinais" data-alvo.
- Cenário: #cenS no topo com Medidores, Divergência, Placar e Quanto está esticado (o medidor de curto/médio prazo; os "Sinais de esticado" do Cenário são outra coisa). As sanfonas de #iniS, #sgS e #cenS usam btc-ini-sanf-v1.
- Ciclos: cartão "Agora" (#cicAgora, window.__cicAgora) no topo: próximo halving por window.__halvCalc (a mesma conta do detalhe do Ciclo), dias desde o topo, menor preço (v160: mínima das velas, o pavio, via __planoIn.loC e .d1; queda contra a máxima das velas) e janela dos fundos (azul dentro, vermelho depois). A tabela e as barras seguem em fechamento diário.

## Atenção agora (v162)
Regra do Diego: tudo o que for importante aparece no Início e some quando a situação acaba; cada item leva à tela do detalhe. Montado em faz() (trecho "v162"), no máximo 8 itens; os "Perto de ligar" ficam numa linha só.
- Mudanças desde o último dia aberto (btc-aviso-v1, cache ao vivo): Ciclo, Tendência, Curto prazo, combinação que ligou ou desligou.
- Estados ao vivo: combinação de compra/venda a 1 sinal ("Perto de ligar"), níveis a ≤ LIM.nivelPerto (4%: preço realizado, custo de curto prazo, custo do longo prazo (v171), médias de 50/200/300 semanas, EMA 400/500, média de 200 dias, resistência e suporte; "testando" a ≤1%; v164: "repique rejeitado" quando a máxima do dia encosta (LIM.rejeita, 1% desde a v166) e o preço volta 1,5%), Pressão de capitulação ≥ LIM.pressao, luzes de capitulação ≥2, divergência no RSI semanal, volume muito acima do normal, liquidação a ≤3%, ETFs ≥ 2× LIMB.etf5 em 5 pregões, Corretoras com cor.
- v165: mostra os 5 mais relevantes (vermelho, depois mudanças, depois "perto de ligar"/"testando"/"rejeitado", depois o resto). × dispensa (btc-aviso-ok-v1, cache ao vivo): a chave é o texto sem os números; volta se a situação mudar, se ficar 6 h sem aparecer ou após 7 dias; "Mostrar N dispensados" desfaz.
- v168: alertas de preço que tocaram (BTC e ações) e ainda não foram vistos entram no topo, um por linha (azul se subiu, vermelho se caiu), via window.__alTocados; o toque abre o Gráfico já no ativo (data-ativo → window.__alAbre) e o alerta some (vira visto). O quadro antigo #alrIni não aparece mais. O número no ícone e na aba Gráfico continua.
- v169: alertas do plano (degraus da escada) que tocaram entram do mesmo jeito, com o texto "Alerta do plano: …".
- v182: fase do Wyckoff mudou desde ontem; "possível Spring em andamento".
- v185: Simulador: sugestão nova de entrada (sem posição), posição que bateu stop/alvo/liquidação (até ver a tela, no máximo 24 h) e gestão REALIZAR PARTE/SAIR.
- Fonte nova ou alerta novo: acrescentar aqui também.
- v167: o preço do resumo (__planoIn.p) é o fechamento da última vela semanal. Por isso as velas 1D e 1W se renovam a cada minuto (vivoTodos, junto do tempo aberto no gráfico) e ao voltar o app para a frente (visibilitychange/pageshow). Antes só eram buscadas ao abrir o app e o resumo ficava com preço velho.

## Plano em ação: escada de vendas e avisos (v169)
- A escada (função escada(), chave btc-escada-v1) sai em window.__escadaD = [{k, v, alvo, q, pct, feito, rec}]; ao recalcular, chama window.__alPlano.
- Com os avisos de preço ligados, cada degrau vira um alerta automático em btc-alertas-v1 com o:'plano', rot (rótulo curto) e pk (v0..v3 / r0..r3): degrau não vendido = "acima" a LIM.degrau (3%) abaixo dele, o mesmo corte da Venda do plano; vendido e não recomprado = "abaixo" no alvo de recompra. Avisos desligados: os do plano saem.
- Refeito (id novo) quando o nível muda mais de 1% ou o degrau é marcado vendi/recomprei; sai quando é marcado. Depois de tocar, rearma quando o preço se afasta 5% do nível: no app (alPlano) e no servidor (alertas-checa, campo rea; alertas.js devolve rearmados).
- Ficam numa parte separada da lista de alertas, fora do limite de 60 dos manuais (servidor: até 8) e fora das linhas do gráfico. Texto do aviso em _alertas-comum (textoAviso): "Bitcoin a 3% do 2º degrau de venda (US$ X)" / "Bitcoin no alvo de recompra do 1º degrau (US$ X)". O servidor usa 0,97 fixo: se LIM.degrau mudar, mudar DEG lá também.

## Fontes novas (v159)
- Custo de curto prazo (preço realizado de quem comprou nos últimos 155 dias): BGeometrics /v1/sth-realized-price, dentro de api/onchain (3 consultas por vez, cache 12 h no Vercel e no app em btc-baleias-v1, window.__sth). Nível em Suporte/Resistência, linha "Custo de curto prazo" no Gráfico (desligada), detalhe na Tendência, tópico no Cenário (fora da soma).
- Custo de longo prazo (v171–173; preço realizado de quem segura há 155+ dias, campo lthRealizedPrice): BGeometrics /v1/lth-realized-price. Os últimos 75 dias vêm na consulta principal de api/onchain junto do custo de curto prazo (4 consultas, cache 12 h; app em S.lthR). O histórico (v174: o plano grátis só tem desde dez/2022) é buscado direto do aparelho em bitcoin-data.com (libera CORS no GET; usa o limite do IP do Diego, 1 por dia; falha: de novo em 2 h; v175: lthBusca roda ao abrir o app, sem esperar a busca das baleias) e, se falhar, em api/onchain?q=lth, 1 consulta sem tentativa extra (cache 24 h na CDN; app 1 vez por dia, falha: de novo em 6 h; S.lth), para a linha do Gráfico e o teste. A BGeometrics grátis tem limite de 10 consultas por HORA e 15 por dia por IP (429 RATE_LIMIT_HOUR_EXCEEDED), e o IP do Vercel é dividido: não somar consultas. Tudo em btc-baleias-v1; window.__lth = {v, d, t, S (histórico + recentes), hist}; window.__lthEst diz o motivo quando falta (aparece na legenda do Gráfico). Plano grátis com ~1 semana de atraso: sempre mostra a data. MVRV LTH = preço ao vivo ÷ último custo (lthLe): ≤ LIM.lthFundo (1,0) azul "zona de fundo", ≤ LIM.lthPerto (1,1) "perto do empate", acima cinza. Aparece no bloco e no detalhe do Ciclo, em Suporte/Resistência e no "perto do nível" ("custo do longo prazo"), linha azul "Custo do longo prazo" no Gráfico (desligada, com histórico), tópico "lth" no Cenário (fora da soma), 1 sinal de fundo no placar (MVRV LTH ≤ 1, entra nos "2+ sinais de fundo") e apoio da Recompra do plano (±5% ou abaixo). Teste das combinações usa a série; sem ela, "teste parcial: sem custo do longo prazo" (cache btc-comb-teste-v1 agora v: 2).
- v180: fundo profundo = custo do longo prazo × LIM.lthProf (0,77, onde parou o fundo de nov/2022; lthLe dá prof e vp). Leitura, não alvo: MVRV LTH ≤ 0,77 "fundo profundo" (azul); linha tracejada "×0,77" no Gráfico junto da do custo (lthPS); nível em Suporte/Resistência e no "perto do nível"; valor e distância no detalhe do Ciclo; "✓ na faixa de fundo profundo" no detalhe da Recompra (regra igual); apelidos e val no Índice.
- v181: gráfico do MVRV LTH em Sinais (#sgLth, sanfona logo depois da linha do Ciclo; window.__lthMv, chamado por faz() e pubLth): preço diário (__PRESS.ser) ÷ custo do dia (__lth.S) desde dez/2022, faixas ≤ LIM.lthFundo e ≤ LIM.lthProf, ponto de hoje ao vivo; desenho = lineChart (agora reaproveitável: chamar de novo troca os dados).
- Stablecoins USDT + USDC: DefiLlama via api/onchain?q=stable (cache 1 h; app em btc-agenda-v1, window.__stable). Tópico "stab", peso 1 (LIM.peso.stab), azul com 30d ≥ LIM.stab30 e 7d > 0, vermelho com 30d ≤ 0. Conta como 3º sinal de "Alta com comprador de verdade".
- Opções: Deribit via api/okx?q=opcoes (cache 1 h; window.__opcoes): maior vencimento em 35 dias, US$, put/call e dor máxima. Tópico "opc" sem cor, fora da soma; chip no bloco com ≤ LIM.opDias dias.
- Corretoras (v161): BTC e USDT+USDC nas carteiras públicas de Binance, OKX, Bybit e Bitfinex (DefiLlama /protocol/{slug}, grátis; o /inflows é pago e o BGeometrics também). Via api/onchain?q=cex (lê só o fim de cada resposta de 15–50 MB, uma corretora por vez, maxDuration 60, cache 6 h; app em btc-agenda-v1, window.__cex). Tópico "cex" no Cenário com 7 dias: BTC saindo e stablecoin entrando = azul, o contrário = vermelho, trocados = sem cor; cortes LIM.cexBtc (5 mil BTC) e LIM.cexSt (US$ 1 bi). Médio prazo: fora da soma do curto prazo.

## Lucro/prejuízo realizado (v179)
- Regra: confirmação de fundo (gente vendendo no prejuízo de verdade), nunca gatilho de compra sozinho.
- BGeometrics grátis, direto do aparelho (bitcoin-data.com, junto da lthBusca ao abrir o app, 1 vez por dia; falha: de novo em 2 h): /v1/nrpl-usd (campo nrplUsd, US$, ±; startday=2012 → o plano grátis dá desde dez/2022, ~1 semana de atraso), /v1/realized_loss_lth e /v1/realized_loss_sth (realizedLossLth/Sth, US$ negativos, às vezes em texto; 2 anos). 3 consultas no IP do Diego (4 com o custo do longo prazo). Reserva: api/onchain?q=nrpl, só o nrpl-usd, 1 consulta, cache 24 h na CDN.
- Guardado em btc-baleias-v1 (S.np); window.__nrpl = {S: [[dia, líquido US$]], lth, sth (perda em US$, positiva), d, est}. Leitura em nrplLe() (logo depois do LIM).
- Cortes: "perda realizada forte" = algum dia das últimas 3 semanas com NRPL ≤ percentil LIM.nrplP (5) dos 2 anos; "longo prazo entregando no prejuízo" quando a perda LTH de 7 dias ≥ percentil LIM.nrplLth (90) das somas de 7 dias dos 2 anos, senão "prejuízo concentrado no curto prazo"; parte do longo prazo = LTH ÷ (LTH + STH) em 7 dias.
- Onde aparece: tópico "nrpl" no Cenário (azul só com perda forte; fora da soma do curto prazo); "Fundo de ciclo se formando" aceita perda forte no lugar da divergência/Pressão ≥30 (não entra no placar de sinais de fundo); "✓ capitulação confirmada on-chain" no detalhe da Recompra (regra não muda); 1 linha no detalhe do Ciclo; painel de barras no Gráfico (st.ind.nrpl, desligado; legenda com a data ou __nrpl.est); índice no tema Fundo (val e conclusão depois de Pressão ≥ LIM.pressao); teste das combinações (sinal "cap" = Pressão 30+ ou perda forte; percentil só com o passado, a partir de 180 dias de série; cache btc-comb-teste-v1 v: 3).

## Leitura geral: "O que está acontecendo" (v155–157)
Bloco no topo da Leitura geral (função faz, trecho "// v155 (pedido do Diego 08/12)"; CSS .cmX). Fechado: 1 frase, 3 quadrinhos (Ciclo, Tendência, Curto prazo), combinação ligada e "Plano:". Aberto: detalhe de cada camada e combinações com ✓ por sinal.
- Cortes no objeto LIM do index.html (junto do bloco Baleias): medidor 0,7, RSI semanal 65, ganância 70, funding 10%, queda 25%, pressão 20, capitulação 30, faixas de ±5%, degrau 3%, open interest ±5%, curto prazo ±1,5 e os pesos. ETFs usam LIMB.etf5.
- Ciclo: rótulo do bloco Ciclo; se Neutro e medidor ≥0,7 vira "Esticado" (vermelho), ≤−0,7 "Esticado p/ baixo" (azul).
- Tendência: a semanal (De alta / De baixa / Sem direção).
- Curto prazo (24h a 7 dias): tópicos do Cenário agora com peso (leitura cruzada 24h = 2; alavancagem, CVD, volume, ETFs, baleias = 1; liquidação = 0,5). ≥1,5 A favor, ≤−1,5 Contra, senão Dividido.
- Combinações (só ligam com todos os sinais juntos; "falta 1" quando falta um): Venda do plano, Recompra do plano, Fundo de ciclo se formando, Limpeza com compra à vista, Queda com venda real, Alta frágil, Alta com comprador de verdade.
- "Fundo de ciclo se formando" (v157): divergência de alta OU Pressão de capitulação ≥30 em algum dia das últimas 3 semanas (window.__PRESS.m21).
- "Plano:" (v157) é a única linha que diz a ação: ação da 1ª combinação ligada + ritmo. Combinações têm tp: compra (Recompra, Fundo, Limpeza), venda (Venda do plano, Alta frágil) ou nada.
  - Ritmo devagar: "Queda com venda real" ligada ou baleias com mais vermelho que azul → compra "…, só que pequenas e espaçadas" (Plano sem cor); venda "…; reforça vender a parte planejada".
  - Acelerar: baleias com 2+ azuis, sem vermelho → compra "…, pode acelerar, ainda em partes". Senão nada.
  - Caixa % = caixa (US$) ÷ (caixa + (ledger + qf) × preço), lido de btc-posicao-v1. Venda com caixa ≥25%: "caixa já em X% (limite 25–30%), não vender mais". Compra com caixa <2%: "sem caixa para recomprar; manter a posição". Aberto mostra "Caixa: X%". Posição vazia: ignora.
  - Sem combinação: POx.tit + ritmo. window.__PLANO guarda {plano, acao, ritmo, ciclo, tend, curto, comb, cx}.
  - "Em resumo" das Baleias e do Cenário descrevem os sinais e terminam com window.__PLANO.acao ("Plano: …" ou, sem combinação, só "Ritmo: …"). Nunca outra ação.
- Diário (v157): o.foto guarda também ciclo, tend, curto, comb, plano e cx; o item aberto mostra "Naquele dia: …". limpaD corta os textos e aceita itens antigos.
- Teste das combinações (v158, window.__combTeste, cache 24 h em btc-comb-teste-v1): episódios (dias seguidos = 1; novo só após 14 dias desligada), preço 30/90 dias depois e pior mínima no meio; <5 casos = "poucos casos". Só sinais com passado (preço e Pressão da Binance desde 2017 via __PRESS.ser, preço realizado e médias 200/300 semanas via __rp.S, RSI semanal, medo e ganância); o resto vira "teste parcial: sem …"; combinações só com preço ficam "sem teste".
- Fontes novas (v158, cache btc-agenda-v1): halving pela altura do bloco (blockchain.info/q/getblockcount e /q/interval); tópico Bolsa no Cenário (api/velas.js?s=.NDX|.DXY&n=60, correlação de 30 pregões, peso 1 no curto prazo); agenda do Fed e do CPI em api/agenda.js (páginas do Fed e do BLS, cache de 24 h na CDN), chip a ≤3 dias e aviso no "Plano:" no dia e na véspera. Tempo de ciclo (dias desde o topo × janela dos fundos) só informa.
- Próximos passos: levar camadas/combinações para Parecidos e alertas.

## Baleias (v154)
- Confirmação do ritmo do plano, não sinal de compra/venda.
- 3 sinais: prêmio da Coinbase (média 24h ±0,05%, senão 7 dias), grandes traders da OKX (mudança de 7 dias ±5%), ETFs em 5 pregões (±US$ 300 mi). Cortes no limiares.json da raiz: api/_baleias.js lê com require; o app tem os mesmos valores em LIMB e troca pelos do arquivo se a busca der certo.
- "Entrando" (aviso) só com 2+ azuis e nenhum vermelho (f>=2 && c===0), igual ao "Em resumo" do app.
- api/alertas-checa.js lê as baleias quando a última leitura (e.bal.t) tiver 55 min ou mais (o cron do GitHub atrasa).
- Carteiras on-chain (BGeometrics grátis, limite de 15 consultas/dia por IP) são só informação.
- Aviso no iPhone quando 2 dos 3 viram azuis sem nenhum vermelho; no máximo 1 a cada 3 dias.

## Pressão de capitulação (v152)
Nota diária só em dia de queda: queda do dia ÷ desvio de 30 dias (20%); queda de 7 dias contra o normal de 6 meses (15%); volume de 7 dias ÷ mediana de 6 meses, em log (20%); distância do topo de 2 anos (20%); abaixo da média de 200 dias (10%); RSI 14 (15%). Média exponencial com meia-vida de 4 dias. Faixas: <10 calma, 10–20 baixa, 20–30 alta, 30–40 muito alta, ≥40 extrema.

## Índice (v176)
- Tela "Todos os indicadores" (data-tela="indice", item logo depois de Sinais; curto "Índice"). Código no trecho "v176" logo depois da navegação, array CAT = [{tema, nome, serve, tela, alvo, apelidos, fx}].
- Regra: indicador ou bloco novo → acrescentar 1 linha no CAT (tema pode ser lista; alvo "a|b" tenta a, depois b; sem alvo visível vai só para a tela; fx: 1 = linha do Gráfico, abre o painel de indicadores sem ligar nada). Título sem id ganha id.
- Busca ignora acento e maiúscula (nome, para que serve, apelidos). Temas fechados ao abrir pelo menu. Pílula "‹ Índice" volta com a busca e os temas como estavam; some ao trocar de tela pelo menu. Nada no localStorage.
- Tópicos do Cenário agora têm id sgT-<id> (ex.: sgT-opc); a caixa das combinações é #lgCam.
- v177 — regra: índice: tema com cor própria sem azul/vermelho (--tc-<tema> no CSS, light-dark; faixa à esquerda e título na cor; texto dos indicadores neutro); val opcional no CAT.
- val: () => ({t, c: 'az'|'vm'|'ci', d}) ou null; aparece em negrito antes da tela ("7 · Sentimento ›"). Só lê o que o app já calcula: faz() grava window.__idxF (iv(nome, texto, k, data)); o resto vem de __mvZ, __nupl, __cbbi, __PRESS, __planoIn, __cicV, __baleias (vt/vd). Sem dado: nada. Dado velho (vf(nome, dias)): mostra a data curta. Atualiza ao entrar no índice e a cada faz() (window.__idxVal). Indicador novo com número: dar val também.

- v178 — regra: índice: conclusão por tema reusa as camadas do Início. Tema fechado mostra 2 a 4 palavras coloridas (CONC no trecho do índice); a descrição vira a 1ª linha (.idxD) do tema aberto; sem dado, volta a descrição. Ciclo/Tendência/Curto = __idxF ciclo/tend/curto; Juntando tudo = __idxF.planoC (ação do "Plano:" encurtada em faz(), mesmos ramos do plT); Dinheiro grande = f/c das Baleias; Esticado = __cenEst (sinais de esticado ligados) + medo ≥ LIM.ganancia; Fundo = combinação "Fundo de ciclo se formando" (__combOn) > Pressão ≥ LIM.pressao > luzes/sinais de fundo ≥2; Níveis = __idxF.nivC (suporte/resistência de faz()); Lá fora = __idxF.agC (Fed/CPI a ≤3 dias) senão bolsaC; Histórico = __par90 (Parecidos em 90 dias, calculado só nos dias com 90 dias depois). Atualiza junto com os val.

- v181 — regra: indicador com série histórica: gráfico próprio ou "no Gráfico ›". No CAT, gr: '<chave do IND do Gráfico>' cria o 2º toque "no Gráfico ›", que abre o Gráfico do Bitcoin com aquilo LIGADO (window.__grLiga; em outro ativo troca para o BTC). Hoje: lth, nrpl e wy.

## Gráfico: olho (v170)
- O olho da barra lateral (st.oculto) esconde as marcações e também as linhas de alerta manuais; os alertas continuam valendo. Criar alerta pelo campo de preço mostra tudo de novo.

## Wyckoff (v182)
- Detector no aparelho (bloco "v182" logo depois do teste das combinações): window.__wy() (memória + cache btc-wyckoff-v1), window.__wyLe(preço, tendência) monta o texto. Velas diárias: Bitstamp (btc-hist-v1) antes da Binance + __PRESS.ser (agora com h e v); volume da Bitstamp na escala da Binance pela mediana dos dias em comum; Pressão da Binance igual à do app, antes dela a mesma conta (wyPress). Cada dia usa só dados até ele.
- Cortes em limiares.json "wyckoff" = LIMW (o app troca pelos do arquivo). SC: mínima ≥20% abaixo do topo de 90 dias + volume ≥2× a média de 21 + Pressão ≥20 (janela de 5 dias); SC = menor mínima dos ±5 dias. AR: maior pivô (3 dias de cada lado) entre 3 e 30 dias; altura 10–40%. ST: até 5% do suporte, volume de 3 dias < o do SC, sem fechar abaixo de −3% → B. B: mínimo 15 dias; fechar abaixo do suporte depois disso = Spring (C), vale se voltar em 7 dias; semana abaixo de −15% ou 7 dias fora = "perdeu a faixa — queda continua". Sem Spring: 60 dias de B + 2 fundos mais altos + fechamento acima do meio, ou fechamento acima da resistência +3%, → D. D: LPS (pivô de fundo acima do suporte), SOS (fechamento acima da resistência com volume ≥1,5×). E: 2 semanas fechando acima da resistência ou recuo pós-SOS acima de −3% → etapa 2.
- Etapa (1 de 4): faixa ativa = Acumulação; lateral de 30 dias (≤20% de largura) a até 25% do topo de 1 ano, vinda de alta de 50%+ = "pode ser distribuição" (só rótulo); E há ≤180 dias ou tendência De alta = Alta; De baixa = Queda.
- "O que está acontecendo": chip "Wyckoff: fase X · dia N" (dia da fase); aberto: etapa, A ✓ B ● C ○…, faixa e H (preço e %), Próximo esperado / Confirma / Invalida com os preços, "No passado" e medidas (mediana e faixa típica; "poucos casos" com <5; com 5+ casos o Spring esperado usa a mediana em % de H, senão ~1/3 de H). Depois do E: régua mínima resistência + H (régua, não alvo).
- Combinação "Possível Spring" (tp compra, mesma ação da Recompra do plano): Spring em andamento ou confirmado há ≤10 dias + Pressão ≥20 nas últimas 3 semanas (m21) + à vista sem venda forte. No teste das combinações (cache btc-comb-teste-v1 v: 4; sem à vista).
- Gráfico: interruptor "Wyckoff" (st.ind.wy, desligado): linhas da faixa ativa (suporte verde --gc, resistência azul) e rótulos/fases das faixas (marcadores junto das divergências, divDesenha). Índice: linha "Wyckoff (acumulação)" com val e gr: 'wy'.
- Aviso no iPhone do Wyckoff: ainda não (o servidor precisaria do histórico diário inteiro e da Pressão; fica para depois).


## Simulador (v185)
- Tela data-tela="simulador" (menu logo depois de Minha posição; curto "Simulador"), linha no CAT (temas tudo e hist, val = resultado %). Código no bloco "v185", antes do último "}" do módulo (precisa enxergar LIM/LIMS; fora dele dá "LIMS is not defined" e a tela fica vazia, erro da v185 corrigido na v186). HTML #simPl (placar), #simSug (quadro + formulário), sanfonas em #simS com abre/fecha próprio em btc-ini-sanf-v1 (fora da rotina que esconde sanfona vazia).
- Chaves: btc-sim-v1 (dado do Diego, entra na cópia de segurança: saldo, pos, hist, curva, ini {t, p}, rodadas, evt) e btc-sim-teste-v1 (cache ao vivo, 24 h, fora da cópia).
- faz() chama window.__simFaz(ctx) a cada minuto dentro do bloco do "Atenção agora" (p, tS, sS, combinações ligadas, baleias f/c, Wyckoff Spring/LPS, liquidação, Fed/CPI (barulho), funding, Pressão, níveis acima/abaixo e zonas de muito volume); devolve os itens do "Atenção agora". Não mexe no Plano de ciclo, na Minha posição nem no "Plano:".
- Cortes em LIMS (logo depois do LIM). Velas diárias da Binance (__PRESS.ser), só dias fechados; preço ao vivo = __planoIn.p. Médias 9/21/50/200, RSI 14, Estocástico RSI 14 (3/3), MACD, ATR 14, volume ÷ média de 21.
- Setups A–F como no pedido (C e F contra a tendência: risco 1%, só 1x). Filtros: tendência semanal contra (só C/F), curto prazo, "Queda com venda real"/"Alta com comprador de verdade" bloqueiam; Limpeza, baleias, Wyckoff, Alta frágil e liquidação a ≤3% contam na Força; Fed/CPI no dia e na véspera, stop > 2× ATR e ganho/risco < 2 = ESPERAR.
- Stop = nível do setup (ou mínima/máxima de 5 dias) ∓ 0,5× ATR; alvo 1 = próximo nível no caminho (senão 2× o risco); alvo 2 = nível seguinte (senão 3× o risco). Tamanho = 2% do saldo ÷ distância do stop; passou do saldo: 2x só em A/B/D/E com a tendência a favor, senão o saldo em 1x.
- Posição: custo 0,05% na entrada e na saída; liquidação a 2x com 45% contra; saldo nunca negativo. Alvo 1 realiza 50% e põe o stop na entrada; alvo final fecha tudo; stop e alvo na mesma vela = stop. Ao abrir o app/tela, confere as velas de 1 h da Binance desde a última conferência (window.__v1h ou busca com startTime).
- "Criar aviso no stop e no alvo" = window.__alSimCria (alertas manuais do BTC em btc-alertas-v1, Web Push se ligado).
- Teste no passado (roda()): sem os filtros ao vivo, níveis só de pivôs diários/longos e média de 200 dias, tendência semanal aproximada; F sem funding (teste parcial). Sai no alvo 2, no stop ou em LIMS.maxDias (21) dias.
- v187 (Gráfico): barra #tvSim logo antes dos Alertas (só no BTC): Comprar/Vender abre um rascunho (mão em US$, 25/50/100%, 1x/2x; stop/alvos da sugestão se for o mesmo lado, senão 1,5× e 3× o ATR) com "se bater o stop / no alvo". Linhas no desenha() do Gráfico via window.__simLinhas (entrada, stop vermelho, alvos azuis, liquidação); stop e alvos se arrastam (pointerdown com captura, mapa travado por fixaMapa, handleScroll desligado) e gravam por window.__simMove. Abrir pelo Gráfico usa abrePos(), o mesmo do formulário. Selo .selo.simSel na aba Simulador com o resultado ao vivo (azul/vermelho); número do ícone (setAppBadge) soma 1 quando a posição bateu stop/alvo e não foi vista (window.__simEvtN). Pontes: __grDesenha, __grAtivo, __grPreco, __grY, __alSeloRefaz, __simBar.
- v188: item "Simulador com ordem aberta" (st.ind.sim, ligado por padrão) no painel de indicadores do Gráfico. Desligado e com posição simulada aberta: some a barra #tvSim e as linhas (__simLinhas devolve [], sem arraste); sem posição, a barra volta. Ponte window.__grSimOff. Fica fora da contagem de indicadores ligados. O painel tvIndC tem lista fixa de ordem: item novo precisa entrar nela também.
- v190: anel vermelho no ícone do Simulador (classe .simPerto no #lado a[data-ir="simulador"], feito em selo()) quando, sem posição aberta, há ponto de entrada perto: perto() / window.__simPerto. Pronto = sugestão COMPRAR/VENDER (anel pulsa, .simPronto). Perto = setup a 1 condição (ou com todas, preso só por ganho/risco, stop longe ou Fed/CPI) com o nível de entrada (ref) a até LIMS.pertoEnt (3%) do preço; tendência/curto prazo contra ou combinação que bloqueia não contam. O motivo vai no title do ícone e numa linha vermelha (.simPertoL) no quadro da sugestão.
- v191: com "Perto da entrada", o quadro mostra o plano sugerido se ligar (perto().pl): entrada no nível (ref), stop, alvo 1 e 2 com % e nome do nível, ganho/risco, tamanho e perda no stop, pela mesma conta da sugestão pronta (niveisDe/tamanho com entrada = ref). "Abrir do meu jeito" já vem preenchido com esse plano (lado, valor, stop, alvos).
- v192 (regra do Diego): ganho até o alvo 1 ≥ LIMS.grMin (2×) o prejuízo até o stop, medido da entrada, vale também para o "perto". Setup perto com ganho/risco menor não acende o anel nem entra no "Atenção agora" (perto() devolve {ruim}, tratado como nulo em selo/__simPerto/"meu"); no quadro vira linha cinza "não compensa: ganho X% contra prejuízo Y%". A sugestão pronta já exigia 2×.
- v193 (pedido do Diego 13/12): ordem agendada (compra/venda num preço escolhido). S.ord = {lado, alav, valor, ent, dir (−1 cair até / +1 subir até), stop, a1, alvo, setup, seg, foto, t0, chk} em btc-sim-v1. Criada por abrePos com ent ≠ preço (≥0,1%): campo "Entrada" no rascunho do Gráfico (#tsEnt) e no formulário (#simEnt; "Abrir do meu jeito" com Perto da entrada já vem com a entrada do plano); a linha branca de entrada se arrasta e leva stop e alvos junto (moveEnt). Executa no preço da ordem (executa → abreEm) a cada minuto em __simFaz e, com o app fechado, nas velas de 1 h (confereFechado; na vela da execução só conta stop/liquidação). Uma coisa por vez: com ordem agendada não abre outra posição. Botões "Avisar no iPhone" (__alSimCria no preço) e "Cancelar ordem"; quadro "ORDEM AGENDADA" no Simulador; evento "ordem executada" no Atenção agora.
- v194 (pedido do Diego 13/12): quadro #tvSim do Gráfico com × (recolhe numa linha só com stop e alvo; toque nela reabre; btc-sim-bar-min-v1, preferência do Diego). Campos Stop/Alvo (#tsStop, #tsAlvo) na posição, na ordem agendada e no rascunho, pela mesma regra do arraste (__simMove). Escala de preço inclui entrada/stop/alvos (simEscala, sem a liquidação) para nenhuma linha ficar na borda; o dedo pega a linha a até 24 px, também em cima do número dela no eixo.
- v195: no quadro #tvSim os botões vêm antes dos campos (Agendar/Abrir e Cancelar no rascunho; Cancelar ordem; Realizar 50%/Fechar). Em tela cheia o quadro tem no máximo 42% da altura e rola por dentro, para os botões nunca ficarem fora da tela; campos em 3 colunas.
- v196 (pedido do Diego 13/12): jeito das linhas de alerta manuais no Gráfico em st.alrV (btc-grafico-v1): 'disc' (padrão: linha fina pontilhada meio transparente, sem etiqueta no eixo; sino pequeno com o preço à esquerda, .tvCam .alq na camada), 'forte' (como antes) ou 'nao' (escondidas; o alerta selecionado aparece). Escolha no menu do sino/linhas horizontais da barra lateral (botões data-av). O olho segue escondendo marcações e alertas juntos.
- v197: linha de alerta se arrasta no Gráfico (toque {k:'alr'} no pointerdown, antes das marcações; sem mexer = toque, abre #alrEd). Ao soltar: dir refeito contra o preço, criado novo, tira disp; alMudou sincroniza. Quadro #alrEd também tem Discretas/Destacadas/Esconder (data-ev). Alerta escondido (alrV 'nao') não responde ao toque.
- v198: com as linhas de alerta escondidas (alrV 'nao'), botão #alrMostra no pé do painel de preço ("🔔 N alertas escondidos · mostrar"), feito em camada0; toque volta para 'disc'.
- v199 (pedido do Diego 14/12): ferramenta Retângulo (tipo 'ret', {t1,p1,t2,p2}, dois cantos, só no trecho marcado), no grupo "Zonas" da barra lateral junto da Zona (faixa de ponta a ponta). Desenho em medidas() (SVG da camada, cor pelo meio: suporte/resistência), seleção e arraste iguais aos da Régua; com ele selecionado mostra o preço de cima e de baixo.
- v200 (pedido do Diego 15/12): média editável no Gráfico. Entrada 'x' no EMAS (EMA longa, cor --s1), período em st.mmP (btc-grafico-v1, padrão 600, de 2 a 3000; per(n) dá o período); ligada uma vez por st.m600. Campo "Período da EMA" (.mmPerI) no fim dos chips de médias (#tvMm e #tvMmC); trocar liga a linha e refaz o gráfico (monta(true)). As outras médias continuam fixas.

## Abertura rápida (v201)
- Bloco "const VIVO": a regra dos 10 minutos (btc-vivo-v2 com menos de 10 min = não busca nada) continua igual.
- Essenciais (tk, vel, oi5, frN): sempre esperam a resposta.
- Não seguram a abertura se a cópia em cache.partes for recente: precos/volume/fng do mesmo dia UTC; etf até 3 h; oiD/lsD/frH até 2 h; liq até 1 h. hist não segura se btc-hist-bc-v1 já tiver mais de 4000 dias.
- Limite: se todas as que seguram (menos hist) têm cópia com menos de 24 h, 3,5 s; passou, usa a guardada. Sem cópia ou mais velha: 11 s.
- O que chega depois é gravado pelo todas.then. Cada parte mantém o "t" de quando o dado chegou (a data mostrada é a do dado, nunca a da abertura).
- ?debug=1: quadro #vivoMsDbg (VIVO_DBG.vivoMs) com limite, fontes que seguraram, ms de cada fonte, "abriu" e o que ficou para depois.
- Fonte nova no VIVO: decidir se é essencial ou qual idade de cópia basta (ESS/IDADE).

## Ordem das abas (v202)
- Pedido do Diego 15/12: ele escolhe a ordem dos ícones da barra (#lado). Segurar o dedo 0,6 s num ícone (o toque não troca de tela) ou o botão "Organizar" (.abOrg, sempre o último da barra) abre #abasEd com ↑ ↓ e "Voltar ao padrão".
- Ordem em btc-abas-v1 (dado do Diego, entra na cópia de segurança). Código logo depois de rotulosLado(). Aba nova que não está na lista guardada entra no fim; quem quiser muda de lugar.

## Ficha da ação (v203)
- Pedido do Diego 15/12. Ícone ⓘ ao lado do seletor Ativo no Gráfico (#tvFicha; vai junto do Ativo na tela cheia, poeAtvL) e na linha de cada ação em Cotações ([data-ficha], o toque não abre o gráfico). Só ações: nada em BTC, cripto, índices e câmbio.
- window.__ficha(símbolo CNBC, código, nome) — bloco "v203" antes do script do VERSAO. Quadro #fichaOv (fundo opaco, ×, Esc), posto dentro do elemento em tela cheia quando houver. Busca só ao tocar; cache btc-ficha-v2 (12 h; v205 trocou a v1, que guardava fichas da SEC recusando; erro da SEC tenta de novo após 1 h; cache ao vivo, fora da cópia de segurança).
- Dados: api/cotacoes.js?u=SIM&f=1 devolve q.SIM.fund (campos da CNBC conferidos: ver o topo do arquivo; DEBTEQTYQ vem em %). WEGE3 vai como WEGE3-BR (sem fpe/feps).
- P/L normal: api/cotacoes.js?q=plh&s=SIM (cache 24 h na CDN). SEC: CIK em company_tickers.json, lucro em companyconcept EarningsPerShareDiluted (só 10-Q/10-K). Trimestres diretos ou diferença de acumulados; 4º = ano − 3. Lucro de 12 meses vale da entrega ("filed") do último trimestre. Desdobramentos pelo preço da CNBC: não ajustado ÷ ajustado na data da entrega. P/L de cada mês fechado (60 meses) = fechamento ajustado ÷ lucro conhecido; lucro ≤ 0 fora; < 24 meses = sem histórico. Devolve med, p25, p75, n, epsTTM, ult {fim, entregue}. &dbg=1 mostra a série.
- A SEC exige User-Agent com contato: variável SEC_UA no Vercel (ex.: "BitcoinHoje nome@dominio"); nunca e-mail no código. Sem ela a SEC devolve 403 e a ficha sai sem histórico ("Sem base para comparar"). Criada pelo Diego em 16/12.
- v204: lucro por ação junta EarningsPerShareDiluted, EarningsPerShareBasicAndDiluted e IncomeLossFromContinuingOperationsPerDilutedShare (período repetido fica com o primeiro; a FCX parou o primeiro em 2022). Lucro de 12 meses entregue há mais de 200 dias não vale (nem no mês nem hoje: "balanço na SEC está velho").
- v204 (pedido do Diego 16/12): a linha do P/L diz "momento bom/neutro/ruim" pelo P/L normal da própria empresa, com os mesmos cortes do selo (≤0,8× bom, ≥1,25× ruim); sem histórico, não diz.
- P/L hoje do selo = preço ÷ lucro de 12 meses da SEC (mesma base do histórico); sem SEC, o pe da CNBC.
- v205: a 2ª linha diz "P/L esperado X × atual pela CNBC Y" (fpe e pe da CNBC, mesma base); ao tocar explica que a CNBC tira ganhos/perdas de uma vez só e por isso difere do P/L hoje da SEC (quando a diferença passa de 3%).
- Selo (cortes em FL no bloco): P/L ÷ mediana ≤0,8 +2, ≥1,25 −2; P/L esperado ÷ atual ≤0,85 +1, ≥1,1 −1; lugar na faixa de 52 semanas ≤25% +0,5, ≥90% −0,5. ≥2 Barata (azul), ≤−2 Cara (vermelho), senão Preço normal (cinza). Sem histórico "Sem base para comparar"; prejuízo "Dando prejuízo: P/L não serve"; MSTR sem selo. Avisos: FCX/CCJ ciclo; VST/CEG dívida alta comum em energia.
- Linha Empresa (fora do selo): margem ≥10%, ROE ≥15%, dívida/patrimônio ≤1 → 3 boa, 2 razoável, 0–1 atenção, diz qual falhou; faltou dado = não classifica. Pé: "Leitura, não recomendação de compra."

- v206 (pedido do Diego 16/12): cor do ⓘ pelo selo guardado (window.__fichaSelo → classe az = Barata, ci = Preço normal, vm = Cara; sem selo = cor normal), em Cotações e no Gráfico. Com Cotações aberta, window.__fichaPre busca as fichas das ações da lista uma de cada vez (só as sem cópia de 12 h; no máximo 1 rodada a cada 10 min; também a cada 15 min). Evento 'ficha-mudou' repinta lista e Gráfico.
- v206: linha "Gráfico" na ficha (fora do selo), de api/velas.js?n=260 (o.g no cache): acima da média de 200 pregões com média 50 > 200 = tendência de alta (azul); abaixo, média 50 < 200 e média 50 descendo (contra 10 pregões antes, FL.incl) = ainda caindo (vermelho); abaixo com média 50 subindo = virando para cima (cinza); senão sem direção clara. Leitura cruzada no topo: Barata + alta "os dois concordam"; Barata + caindo "preço bom, momento de entrada ainda não"; Cara + caindo "os dois contra".

## Gráfico: tela cheia sem letreiro (v207)
- Pedido do Diego 16/12: na tela cheia, sem o texto fixo "Escolha uma ferramenta…" (o gráfico ganha ~36 px). #tvDica fica .vazio (escondido); aviso de ação (ferramenta escolhida, alerta criado, apagada…) aparece flutuando sobre o gráfico, acima da barra do Simulador, e some em 7 s (fica enquanto uma ferramenta estiver ativa). Fora da tela cheia continua igual (DICA0).

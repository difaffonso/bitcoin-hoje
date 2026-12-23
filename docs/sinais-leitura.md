# Sinais e leitura geral: Cenário, combinações, "Plano:", Pressão, brigas e tempo

Nomes antigos: desde a v245 "Recompra do plano" chama "Queda em apoio", e "Venda do plano" só liga com a venda do Topo do ciclo. A escada, os degraus e a "Próxima venda" saíram (docs/historico.md). O botão da Venda do plano diz "vender 30%", não mais "vender parte". O que o "Plano:" diz: ordem em docs/plano-ciclo.md (v245 e v248).

## Telas (v159)
- Sinais (data-tela="sinais", 2ª aba): #sgC com Cenário agora (#sgCn), lista de indicadores (Ciclo #sgCiclo, Tendência #sgTend…), Suporte/Resistência e "Ver os números"; #sgS com Curto e longo prazo. A mesma função faz() desenha #lgC e #sgC a cada minuto. Os quadrinhos do bloco são links data-ir="sinais" data-alvo.
- Cenário: #cenS no topo com Medidores, Divergência, Placar e Quanto está esticado (o medidor de curto/médio prazo; os "Sinais de esticado" do Cenário são outra coisa). As sanfonas de #iniS, #sgS e #cenS usam btc-ini-sanf-v1.
- Ciclos: cartão "Agora" (#cicAgora, window.__cicAgora) no topo: próximo halving por window.__halvCalc (a mesma conta do detalhe do Ciclo), dias desde o topo, menor preço (v160: mínima das velas, o pavio, via __planoIn.loC e .d1; queda contra a máxima das velas) e janela dos fundos (azul dentro, vermelho depois). A tabela e as barras seguem em fechamento diário.

## Leitura geral: "O que está acontecendo" (v155–157)
Bloco no topo da Leitura geral (função faz, trecho "// v155 (pedido do Diego 08/12)"; CSS .cmX). Fechado: 1 frase, 3 quadrinhos (Ciclo, Tendência, Curto prazo), combinação ligada e "Plano:". Aberto: detalhe de cada camada e combinações com ✓ por sinal.
- Cortes no objeto LIM do index.html (junto do bloco Baleias): medidor 0,7, RSI semanal 65, ganância 70, funding 10%, queda 25%, pressão 20, capitulação 30, faixas de ±5%, degrau 3%, open interest ±5%, curto prazo ±1,5 e os pesos. ETFs usam LIMB.etf5.
- Ciclo: rótulo do bloco Ciclo; se Neutro e medidor ≥0,7 vira "Esticado" (vermelho), ≤−0,7 "Esticado p/ baixo" (azul).
- Tendência: a semanal (De alta / De baixa / Sem direção).
- Curto prazo (24h a 7 dias): tópicos do Cenário agora com peso (leitura cruzada 24h = 2; alavancagem, CVD, volume, ETFs, baleias = 1; liquidação = 0,5). ≥1,5 A favor, ≤−1,5 Contra, senão Dividido.
- Combinações (só ligam com todos os sinais juntos; "falta 1" quando falta um): Venda do plano, Recompra do plano, Fundo de ciclo se formando, Limpeza com compra à vista, Queda com venda real, Alta frágil, Alta com comprador de verdade.
- "Fundo de ciclo se formando" (v157): divergência de alta OU Pressão de capitulação ≥30 em algum dia das últimas 3 semanas (window.__PRESS.m21).
- Combinações têm tp: compra (Recompra, Fundo, Limpeza), venda (Venda do plano, Alta frágil) ou nada.
  - Ritmo devagar: "Queda com venda real" ligada ou baleias com mais vermelho que azul.
  - Acelerar: baleias com 2+ azuis, sem vermelho. Senão nada.
  - Caixa % = caixa (US$) ÷ (caixa + (ledger + qf) × preço), lido de btc-posicao-v1. Aberto mostra "Caixa: X%". Posição vazia: ignora.
  - Sem combinação: POx.tit + ritmo. window.__PLANO guarda {plano, acao, ritmo, ciclo, tend, curto, comb, cx}.
  - "Em resumo" das Baleias e do Cenário descrevem os sinais e terminam com window.__PLANO.acao. Nunca outra ação.
- Diário (v157): o.foto guarda também ciclo, tend, curto, comb, plano e cx; o item aberto mostra "Naquele dia: …". limpaD corta os textos e aceita itens antigos.
- Teste das combinações (v158, window.__combTeste, cache 24 h em btc-comb-teste-v1): episódios (dias seguidos = 1; novo só após 14 dias desligada), preço 30/90 dias depois e pior mínima no meio; <5 casos = "poucos casos". Só sinais com passado (preço e Pressão da Binance desde 2017 via __PRESS.ser, preço realizado e médias 200/300 semanas via __rp.S, RSI semanal, medo e ganância); o resto vira "teste parcial: sem …"; combinações só com preço ficam "sem teste".
- Fontes novas (v158, cache btc-agenda-v1): halving pela altura do bloco (blockchain.info/q/getblockcount e /q/interval); tópico Bolsa no Cenário (api/velas.js?s=.NDX|.DXY&n=60, correlação de 30 pregões, peso 1 no curto prazo); agenda do Fed e do CPI em api/agenda.js (páginas do Fed e do BLS, cache de 24 h na CDN), chip a ≤3 dias e aviso no "Plano:" no dia e na véspera. Tempo de ciclo (dias desde o topo × janela dos fundos) só informa.
- Próximos passos: levar camadas/combinações para Parecidos e alertas.

## Pressão de capitulação (v152)
Nota diária só em dia de queda: queda do dia ÷ desvio de 30 dias (20%); queda de 7 dias contra o normal de 6 meses (15%); volume de 7 dias ÷ mediana de 6 meses, em log (20%); distância do topo de 2 anos (20%); abaixo da média de 200 dias (10%); RSI 14 (15%). Média exponencial com meia-vida de 4 dias. Faixas: <10 calma, 10–20 baixa, 20–30 alta, 30–40 muito alta, ≥40 extrema.

## Pedido 12 (v229): tela Sinais com leitura completa
- Abre em "tudo junto" (sg.c e sg.s nulos): título = window.__idxF.planoC.t (o mesmo do botão do Hoje), texto = a linha do "Plano:" inteira (window.__resumo.plano = plT). Anéis e linhas de TODAS as combinações ligadas. Nenhuma regra de ação nova.
- Escolha guardada pelo nome (sg.c = n da combinação; sg.s = id da bolha); se sumir, volta para "tudo junto". Tocar de novo no mesmo botão ou bolha também volta.
- Frase #sgFr (div, 90 px fixos): título 24/800 + texto 15/20, à esquerda, até 3 linhas sem "…" (se passar: classes p2/p3 com fonte menor). Botão: "Fundo: a favor" / "Venda real: é o freio" / "Recompra: falta 1" + frase; falta 1 = "Falta: X. Se completar: …" (comb.falta e comb.pl no __resumo). Bolha: "Medo: 13" + frase + "Conta em …" (botões onde ela é participante) + "ver mais".
- Botões #sgCb: ligada e k 'f' azul --nvA1 "a favor"; ligada e k 'c' #B3261E com "é o freio" (Venda real), "vender parte" (Venda do plano), "cuidado" (Alta frágil); falta 1 transparente com borda tracejada 2 px; escolhido branco. 1 ou 2 botões dividem a largura.
- Participantes (membros()): 1º id do CBI com bolha em cada condição cumprida (de preferência na cor da combinação); na condição do dinheiro grande (DIN: Queda com venda real e Alta com comprador de verdade, condição 3) todos os da cor. A mesma lista dá o tamanho, os anéis e as linhas. Falta = anel tracejado na 1ª bolha da condição que falta, sem linha.
- Tamanho: só grande (participa de combinação ligada) e pequena. v230 (pedido do Diego 20/12: as grandes de 96 estavam boas; diminuir as pequenas para ter diferença): grande 96, pequena 72; grande 84 só se as grandes não couberem a 96 (tela muito baixa, ex. 360×640). O iPhone do Diego tem 430 de largura (área da tela Sinais ~868 px). LIM.peso não é usado aqui (segue no Curto prazo). Texto 15/18 nas grandes e 13/15 nas pequenas (exceção ao mínimo de 14 px), reduzido até 85% se não couber no círculo (cabeTxt mede com a fonte carregada; document.fonts.ready repinta).
- Arrumação (arruma()): grandes primeiro, grupo por grupo (quem está em dois grupos entra entre eles), enchendo de cima para baixo; pequenas depois, fora das linhas; o que não cabe vai para o "+N" (48–56 px; grandes nunca). Depois centraliza. Sem sorteio: mesmos sinais e combinações = mesmos lugares.
- Linhas: só entre bolhas da mesma metade e da mesma combinação; lado que passaria atrás de qualquer outra bolha não é desenhado.
- Espaço (de baixo para cima): botões 52 px, frase 90 px, "N sustentam" (22/700). hTopo: cada metade com sinais ganha 1 fileira, o resto pela área das bolhas. Legenda "Bolha maior = liga um botão" (#sgLeg, 13 px) no topo, só com bolha grande.
- Testado com window.__resumo de teste em 390×715 (área 715), 390×651, 360×576, claro e escuro: (a) Fundo + Venda real ligadas e Recompra falta 1, 9 × 9; (b) Recompra + Fundo, À vista "segurando" azul; (c) nada; (d) "Plano:" longo com Fed.

## Pedido 16 (v236): dólar (DXY)
- v236: tópico Dólar (DXY) próprio, correlação 30 pregões, cor só com correlação ≤ −0,3 (LIM.dxyInv); bolha Dólar ↑/↓ em Sinais; linha DXY no Gráfico do BTC (assunto Preço, desligada); chave dxy em btc-hoje-num-v1; item no Atenção agora; dólar vermelho tira o 'acelerar' do Plano; DXY saiu do tópico Bolsa.

## Pedido 18 (v239): sinais brigando
- Calculado em faz, logo antes do Atenção agora (usa TP, cK/cS, tK, __nivF). Briga = dois sinais do MESMO assunto, um 'f' e o outro 'c', ao mesmo tempo. Assuntos (BA): Dinheiro grande (etf × cvd), EUA (b-cb × etf), Alavancagem (av × b-top), Ciclo × custo (ciclo × sth), Medo × fluxo (medo × cex/stab, vale o 1º com lado) e Suporte/Resistência × tendência (nível médio/forte a até 4% contra a tendência semanal). Sinal "sem dado" = assunto fora (nem briga nem "sem briga").
- Só leitura: não entra no "Plano:", combinações, Curto prazo nem Simulador.
- window.__brigas {t, L (brigas: nome, fa/co {n, s}, quer, res, dias), sem, fim}; window.__brigaH = bloco #sgBr (details.lgTp, data-id briga) logo depois do Cenário agora em "Todos os sinais".
- btc-briga-v1 (estado do app, não dado do Diego): {on: começo de cada briga por chave id+lado, fim: resolvidas dos últimos 3 dias}. Só resolve se os dois lados têm dado agora; briga de menos de 1 dia some sem aviso.
- Atenção agora: "Briga nova: A × B" com 1 a 3 dias de briga; "Briga resolvida (assunto): …" por 2 dias, cor do lado que venceu.
- Hoje #hjBr (entre as camadas e #hjNv): "N sinais brigando" + até 2 assuntos e "e mais N"; bolinha meio cor('f') meio cor('c') do painel. Some sem briga.
- Folha #brF (window.__brigaAbre, abre por qualquer [data-br]): cada briga com lado azul, lado vermelho, "Costuma querer dizer", "Resolve quando" e há quantos dias; "Sem briga: N assuntos" fechado. Classes novas com prefixo br/hjBr.

## Pedido 19 (v240): há quanto tempo está assim
- Calculado em faz logo depois do Curto prazo (window.__tempo). Só leitura: não entra no "Plano:", combinações, Curto prazo nem Simulador.
- Tendência: dias desde a virada semanal (I.tdT = semana de desde.q no placar; R.tq). Ciclos passados: maior sequência de semanas de baixa nos 730 dias depois de cada topo (de alta do fundo ao próximo topo), mesma regra (fechamento × média de 50 semanas e RSI 14 semanal 50) sobre I.w1; a semente semanal começa em 2015, então hoje conta 2 ciclos (Q.n).
- Ciclo e Curto prazo: contados no aparelho desde que o estado mudou (btc-tempo-v1 = {c, t, s: {s, d, ini}}; estado do app, não dado do Diego). ini = começou a contar sem saber o antes: mostra "há N+ dias" (nada no 1º dia). Ciclo não tem comparação com ciclos passados (a regra não dá para refazer nos anos antigos).
- Tempo do ciclo (cic): dias desde o topo do ciclo atual × dias topo→fundo dos ciclos completos (C.ciclos; anos dos fundos 2015, 2018, 2022) e a mínima até agora.
- Hoje: "há N dias" embaixo de cada camada (camTx, .camH); #hjTp "Dia N depois do topo · fundos passados: entre A e B dias" só de A−90 a B+180 dias; toque abre a folha #tpF (window.__tempoAbre, [data-tp]) com a régua e cada camada.
- Sinais: os quadrinhos Ciclo/Tendência/Curto prazo do "O que está acontecendo" ganham "há N dias".
- Atenção agora: "Passou do tempo típico do fundo" (até 120 dias depois de B); "Tendência … perto da mais longa" (≥ 85%) ou "mais longa que nos ciclos passados".

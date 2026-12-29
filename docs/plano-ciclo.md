# Plano: aba Ciclo, regra do Topo, fases, Repique e Distância das médias

A 3ª aba, Níveis, está em docs/niveis.md. Os avisos no iPhone, em docs/avisos.md.

## Pedido 22, parte A (v245): Plano com 3 abas
- Onde as seções antigas falam de escada, degraus, "Mudar plano", "Minhas recompras", "Próxima venda", __escadaD/__escadaC ou "Recompra do plano", vale esta seção. btc-escada-v1 NUNCA é gravada nem apagada (fica guardada e na cópia); só window.__escAntiga() lê, para oferecer o 1º degrau não vendido na 1ª abertura do Repique.
- Quem manda: só Topo do ciclo e Repique falam em vender ou recomprar. "Plano:" e o botão do Hoje mostram a ação do Topo do ciclo (e abrem essa aba); sem ação, só leitura ("Zona de fundo: segurar"). Combinações são leitura; "Venda do plano" liga só com a venda do Topo do ciclo; "Recompra do plano" virou "Queda em apoio".
- /regra.js (UMD: window.REGRA no app, require no servidor): as contas da regra, um lugar só. Dias = inteiros UTC desde 1970. momento, registro, teste, meses, rsiDeMeses. Mudou o arquivo: mudar o ?v= do <script>. Cortes em LIM (topoDias…rsiMVolta45) = seção "regra" do limiares.json.
- Regra: janela de 365 a 900 dias depois do halving; pico = maior fechamento UTC, só topo histórico novo na janela; fechou 15% abaixo = vender 30% do total (BTC + caixa, sem ações), uma vez por pico; depois da venda, fechou acima do pico = alarme falso, recomprar tudo; RSI mensal (Wilder 14, mês aberto ao vivo) ≤ 45 com caixa da regra = metade, e a outra metade 30 dias depois. RSI ≥ 70 é só informação.
- Série: Coin Metrics PriceUSD (window.__cmP, a mesma busca do MVRV) + fechamentos da Binance nos dias que faltam; reserva btc-hist-v1. Teste conferido com o do Diego: 1,96 / 1,84 / 1,50 / 1,17.
- Script "trilhas" (antes do "telas"): abas (#trAb; #plN, #trTopo, #trRep), window.__topo() (momento), __trAvisos() (Atenção agora), __trAnota/__trTira (diário), __trEstado(). Abre sempre em Níveis; data-alvo dentro de uma aba abre nela. Classes com prefixo tr/rp (a tela é .trTl: ".tr" solto já existia na régua).
- btc-trilhas-v1 (dado do Diego): {topo: [{id, t: venda|compra|pula, d, p, pct, a, ch}], rep: {st: rasc|esperando|vendido|recomprado|desisti, u, v, r, d, pv, pc}, repH, repOf, hv (dia estimado do halving)}. O estado sai das anotações; apagar no diário tira da regra. Anotar (#psAnF, agora fora das telas) tem "Faz parte de".
- Repique: ganho = valor × (venda ÷ recompra − 1); perda = valor × (1 − venda ÷ desistência); aviso acima de 4% do total. Fora do "Plano:", combinações e Simulador.

## Pedido 23, parte A (v248): aba Ciclo com 3 fases (Virada, Alta, Topo)
- A aba "Topo do ciclo" chama "Ciclo" (#trTopo, data-aba="topo", /?aba=topo: nada disso mudou). "Topo do ciclo" continua sendo o nome da regra dos 30%, que é a fase 3, com as mesmas contas. Níveis e Repique não mudaram; o Plano abre em Níveis.
- Fases (R.fases no regra.js, só dias UTC fechados): Alta → Topo quando a janela começa (365 dias do halving). Topo → Virada: fecha virQueda (35%) abaixo do topo histórico feito dentro da janela; janela acabou sem isso = Alta. Virada → Alta: Limpeza (virLimpa = 20 dias, somados desde o topo histórico, fechando abaixo do preço realizado do mesmo dia) + Força (fechar acima da média de virMedia = 200 dias). Topo histórico novo na Virada = Alta (dentro da janela, Topo).
- Dado: __cmP (preço) e __rp.S (preço realizado), a busca que já existia da Coin Metrics. Dia sem preço realizado não conta; a tela mostra a data do último dado. Sem Coin Metrics: "Sem dado agora" (a reserva da Bitstamp dá outro registro, por isso não é usada nas fases nem no sinal; a regra do Topo segue usando).
- Sinal "Pode vir queda" (R.sinais): fechamento de domingo UTC, 1ª semana em que valem juntos: 40% ou mais acima da média exponencial de 21 semanas em uma das 3 últimas (meioEstica, meioSemMedia, meioSem), semana em baixa e preço acima da média de 200 dias. Um por vez. Termina no 1º fechamento diário 15% abaixo (certa, meioAlvo) ou 15% acima (falsa, meioPerda). Não é ordem de venda; só pede decisão na fase Alta (c.sinal / c.pede).
- Conferido com o teste do Diego (22/12/2026): as 12 datas de fase no mesmo dia; 12 certas em 23; por ciclo com 20%: −1,6%, +14,6%, −4,0%, +8,1%. Se uma mudança alterar isso, está errada.
- btc-trilhas-v1.meio (dado do Diego): [{id, t: venda|compra|acomp, d, p, pct, s (dia do sinal), em}]. Venda do meio do ciclo: separada da regra, fora de conta() e do caixa dos 30%. Os dois preços saem do preço de venda (R.meio) e valem no fechamento do dia; a compra fecha tudo; "acomp" = "Só acompanhar". Anotar: "Faz parte de" ganhou "Meio do ciclo" (aviso acima de meioVenda = 20%, não bloqueia).
- window.__ciclo() = {fase, nome, F, L, P, W, ab, sinal, pede, visto, M, acao}. Tela: pintaCiclo() (linha #trFa com trF1..3, #trRg0 = regra do Topo, #trCx = avisos curtos, #trRg2 = Virada ou Alta). Com ação da regra do Topo, #trRg0 aparece primeiro em qualquer fase. data-alvo trF1/trF2/trF3 abre naquela fase. Registro: folha #trWF ([data-trsin]).
- "Plano:" e botão do Hoje: ação do Topo > "Recomprar o que vendeu no meio do ciclo" > "Esticado: pode vir queda" > leitura de sempre, com ", alta ainda não confirmada" na Virada (POx.suf). Fora das combinações, do Curto prazo e do Simulador.

## Pedido 24 (v250): quadro "Distância das médias" na aba Ciclo
- Só leitura: fora do "Plano:", das combinações, do Curto prazo e do Simulador. Níveis, Repique, regra do Topo, fases e "Pode vir queda" não mudaram (HTML e datas conferidos iguais aos da v249).
- Linha #trDm no fim das três fases (depois do bloco azul, antes das sanfonas): distância de 200 dias com o preço ao vivo. Toque abre a folha #dmF ([data-dmab]; pintaDist). data-alvo trDm. Classes e ids com prefixo dm.
- Contas no regra.js: mediasDe (agora), distDias (dia a dia), faixas, esticadas; cortes em DIST (20%, 5%, 50 dias, desde 2013). 200 e 50 dias = simples, só dias fechados; 21 semanas = semanaViva, o mesmo número da barra da fase Alta. window.__dist() = {p, M, fx, res, z (1 fundos … 5 muito esticado)}.
- Faixas: alto/muito = percentis 80 e 95 dos dias da última alta completa (Virada → Alta até o dia do topo histórico); fundos = a menos funda entre as mais fundas de cada baixa completa. Só mudam em Topo → Virada e em Virada → Alta.
- Conferido em 22/12/2026 (Coin Metrics): alta de 13/01/2023 a 06/10/2025; 200 dias −49,3 / +34,9 / +49,6; 21 semanas −44,4 / +20,7 / +33,2; 50 dias −36,8 / +13,6 / +23,4. Picos: 13/07/2023 = 23/15/11; 13/03/2024 = 85/52/38; 17/12/2024 = 52/32/18. Se uma mudança alterar isso, está errada.
- Reserva: limiares.json "distancia" (igual a RESERVA no regra.js), usada sem Coin Metrics ou sem preço realizado; o rodapé do quadro avisa. Sem a série longa, as médias saem das velas da Binance.
- Barra: divisões fixas em 14, 35, 60 e 78%; bolinha proporcional dentro da faixa (dmPos; pontas em 1,35× o fundo e 2× o muito esticado).
- Sobre a frase do rodapé: com o corte de +50%, desde 2012 o preço estava mais alto 30/90/180 dias depois em 56/58/63% dos dias; só na alta de 2023 a 2025 foi 30/30/12%.

## Ajuste do medidor do RSI mensal (v251)
- Pedido do Diego 22/12: "zona de fundo" (do RSI de agora, 39) ficava à direita, em cima do vermelho do 70, e parecia falar dele. Agora a leitura vem junto do número ("RSI mensal 39: zona de fundo") e a barra tem "fundo" e "topo" embaixo das pontas. Cortes e regra iguais.

## Pedido 25 (v253): tela "Avisos no iPhone" e renovação automática
- Rodapé do quadro "Distância das médias": agora diz 3 de cada 10 (30% em 90 dias na alta de 2023 a 2025).

## Pedido 32 (v261): sinal "Queda perdendo força" na aba Ciclo
- Fator de atenção, não é ordem de compra. Fora do "Plano:", do botão do Hoje, das combinações, do Curto prazo e do Simulador. O título da fase Alta continua "Segurar".
- Conta: R.forca(S, F, X) no regra.js, só semanas fechadas (domingo UTC, as de semanas()). RSI semanal Wilder 14; estocástico RSI 14, 14, 3, 3 (K = média de 3, D = média de 3 do K). Sinal: K passa para cima do D, com o menor dos dois na semana anterior abaixo de forcaPiso (20), menor RSI das últimas forcaSem (8) semanas até forcaRsi (50) e fase Alta no dia (faseEm). Cada cruzamento é um sinal.
- Resultado: 1º fechamento diário forcaAlvo (20%) acima = certo; abaixo = errado; senão, em aberto (fica fora do placar). Cortes no LIM, em CORTES e na seção "regra" do limiares.json; forcaDias = 28.
- Devolve {W: semanas com r, k, dd; cruz: todos os cruzamentos com RSI baixo; sin: só os da Alta; ok, n; tot, totOk: qualquer semana da Alta já resolvida}. No app: window.__ciclo().Q, .fq (sinal de agora, só na Alta, até 28 dias) e .fqV (cruzamento recente na Virada).
- Conferido (Coin Metrics, dados até 25/12/2026): 15/04/2012, 14/07/2013, 04/10/2015, 13/10/2019, 15/12/2019, 05/04/2020, 17/09/2023, 14/07/2024, 25/08/2024, 22/09/2024 e 16/03/2025. São 11: 10 certos e 1 errado (13/10/2019). RSI em 16/03/2025: 46. Semana qualquer da Alta: 338 de 433 (78%). Se uma mudança alterar isso, está errada.
- Tela: cartão azul .fqB embaixo do "Segurar" ([data-fqab] abre a folha #fqF, pintaFq). RSI da semana do sinal; se já passou de 50, "chegou a N" (o menor das 8 semanas). Na Virada, só a linha .fqL no fim, sem toque. Na fase Topo, nada. Classes e ids com prefixo fq.
- Sem Coin Metrics ou sem preço realizado: não mostra nada.
- O widget "preço na água" copia esta conta: se ela mudar, avisar o Diego.

## Pedido 34 (v266): "Custo dos mineradores" na fase Virada
- Só leitura: diz se está barato, não se virou. Fora das fases, do "Plano:", do botão do Hoje, das combinações, do placar de sinais de fundo, do Cenário, do Simulador e do "Atenção agora"; sem aviso no iPhone. Não entra em nenhuma contagem.
- Conta no regra.js. R.custoMin(H, X): dificuldade do dia = HashRate (TH/s) × 10^12 × 600 (já com o fator 2^32; com a dificuldade oficial, usar dificuldade × 2^32). Eficientes = minFator × média de minDias de (dificuldade ^ minExp) ÷ soma da emissão dos mesmos dias. Médios = minMedios × eficientes. Só dias UTC fechados; o preço comparado na tela é o ao vivo.
- Cortes no LIM, em CORTES e na seção "regra" do limiares.json: minDias 180, minExp 0,41, minFator 0,6667, minMedios 1,41.
- R.mineradores(S, F, C, X): cada fase Virada, com o 1º fechamento até os médios, a queda até o menor fechamento da fase e os dias até os eficientes. Só vale na Virada: fora dela as linhas também foram tocadas (ago/2016 a abr/2017, depois do halving).
- Conferido em 29/12/2026 (Coin Metrics até 28/12/2026). 1º fechamento até os médios: 13/01/2015 (224), 20/11/2018 (4.318), 09/11/2022 (15.758) e 05/02/2026 (63.495). Queda depois: 22%, 26%, 0% e, na atual, 32,5% até 05/12/2026 (42.835). Até os eficientes: 14/01/2015; 14 a 16/12/2018; em 2022 não (mínimo 1,27×); na atual, 05, 15 a 17 e 21/12/2026. Em 28/12/2026: eficientes 45,4 mil e médios 64,0 mil. Se uma mudança alterar as datas de 2015 a 2022, está errada.
- Tela: window.__minr() = {p, ef, med, d, velho, n (0 normal, 1 barato, 2 raro), nome, L} ou null. Linha .mnL ([data-mnab]) no fim da fase Virada, antes da linha do RSI semanal, só se a Virada é a fase de agora. Sem dado, não aparece; dado com mais de 3 dias mostra a data. Folha #mnF (pintaMn), régua logarítmica .mnR. Classes e ids com prefixo mn.

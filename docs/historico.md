# Histórico

Nada aqui vale para mudança nova: é o que saiu do app ou foi substituído, e os commits para voltar. Só ler para desfazer algo ou entender o passado.

## Plano de ciclo (até a v244; desde a v245 vale a regra do Topo do ciclo, seção Pedido 22)
- Vender pouco e em partes só em resistência boa e com preço esticado; a porcentagem cresce com a força da resistência.
- Recomprar com esse caixa numa queda de ~30%, guiada por sinais de fundo local; caixa máximo 25–30%; sem dinheiro de fora.
- Abaixo do preço realizado é zona para começar compras em partes (DCA).

## Telas (v159)
- Início: preço e alertas, "Atenção agora" (v163: quadro vermelho #avTop no topo, no lugar do "nada mudou"; sem nada, só a linha cinza), "O que está acontecendo" (#lgC, fechado), Plano em ação (#iniS) + Minha posição, botão "Ver todos os sinais ›".

## Atenção agora (v162)
- Trecho tirado de docs/avisos.md (v165: mostra os 5 mais relevantes): «, no máximo 8 itens»
- v169: alertas do plano (degraus da escada) que tocaram entram do mesmo jeito, com o texto "Alerta do plano: …".

## Plano em ação: escada de vendas e avisos (v169) — SAIU na v245 (ver Pedido 22)
- A escada (função escada(), chave btc-escada-v1) sai em window.__escadaD = [{k, v, alvo, q, pct, feito, rec}]; ao recalcular, chama window.__alPlano.
- Com os avisos de preço ligados, cada degrau vira um alerta automático em btc-alertas-v1 com o:'plano', rot (rótulo curto) e pk (v0..v3 / r0..r3): degrau não vendido = "acima" a LIM.degrau (3%) abaixo dele, o mesmo corte da Venda do plano; vendido e não recomprado = "abaixo" no alvo de recompra. Avisos desligados: os do plano saem.
- Refeito (id novo) quando o nível muda mais de 1% ou o degrau é marcado vendi/recomprei; sai quando é marcado. Depois de tocar, rearma quando o preço se afasta 5% do nível: no app (alPlano) e no servidor (alertas-checa, campo rea; alertas.js devolve rearmados).
- Ficam numa parte separada da lista de alertas, fora do limite de 60 dos manuais (servidor: até 8) e fora das linhas do gráfico. Texto do aviso em _alertas-comum (textoAviso): "Bitcoin a 3% do 2º degrau de venda (US$ X)" / "Bitcoin no alvo de recompra do 1º degrau (US$ X)". O servidor usa 0,97 fixo: se LIM.degrau mudar, mudar DEG lá também.

## Fontes novas (v159)
- Trecho tirado de docs/fontes-dados.md (v182: v: 4): « (cache btc-comb-teste-v1 agora v: 2)»

## Lucro/prejuízo realizado (v179)
- Trecho tirado de docs/fontes-dados.md (v182: v: 4): «; cache btc-comb-teste-v1 v: 3»

## Leitura geral: "O que está acontecendo" (v155–157)
- Trecho tirado de docs/sinais-leitura.md (v245: só o Topo do ciclo manda; combinação é leitura): «"Plano:" (v157) é a única linha que diz a ação: ação da 1ª combinação ligada + ritmo. »
- Trecho tirado de docs/sinais-leitura.md (v245: o ritmo virou leitura): « → compra "…, só que pequenas e espaçadas" (Plano sem cor); venda "…; reforça vender a parte planejada"»
- Trecho tirado de docs/sinais-leitura.md (v245: o ritmo virou leitura): « → compra "…, pode acelerar, ainda em partes"»
- Trecho tirado de docs/sinais-leitura.md (v245: o "Plano:" não fala mais do caixa): « Venda com caixa ≥25%: "caixa já em X% (limite 25–30%), não vender mais". Compra com caixa <2%: "sem caixa para recomprar; manter a posição".»
- Trecho tirado de docs/sinais-leitura.md (v245: "Plano: …" só com ação do Topo do ciclo; senão, a frase do ritmo): « ("Plano: …" ou, sem combinação, só "Ritmo: …")»

## Wyckoff (v182)
- Trecho tirado de docs/wyckoff.md (v245: a Recompra do plano virou "Queda em apoio"): «, mesma ação da Recompra do plano»

## Visual novo "preço na água" (v217)
- Trecho tirado de docs/hoje-visual.md (v245: a escada saiu): «/__escadaD»
- Trecho tirado de docs/hoje-visual.md (v245: zona do topo = 90% do topo histórico): « (≥ 1º degrau não vendido, mais forte do 2º)»
- Trecho tirado de docs/hoje-visual.md (v245: a escada saiu): « degraus (vendido apagado), recompra,»
- Trecho tirado de docs/hoje-visual.md (v245: a escada saiu): «Plano em ação (#iniS) e »

## Pedido 8 (v218–v220): escuro, Gráfico novo e fichas
Commits para voltar (git revert ou checkout do index.html deste commit): v217 = b9fd59d · v218 = 5ab9e88 · v219 = ddd997a · v220 = commit "v220: fichas do ⓘ…" (o seguinte ao ddd997a).
- Trecho tirado de docs/grafico.md (v245: zona do topo = 90% do topo histórico): «, 1º degrau não vendido»
- Trecho tirado de docs/grafico.md (v221: ferramentas de volta na barra lateral): «ferramentas, »
- Trecho tirado de docs/grafico.md (v221: ferramentas de volta na barra lateral): « No celular o painel substitui #tvLado/#tvLadoBt;»

## Pedido 9 (v222): Cotações no visual novo
Commits para voltar: v221 = c74436e · v222 = 119c1c1 · v223 = 5ded961 (Minha posição, abaixo).

## Pedido 9 (v223): Minha posição no visual novo
- "Próxima venda do plano" (#psProxS): 1º degrau não vendido de __escadaD; toque abre a Escada.
- Trecho tirado de docs/posicao.md (v245: a escada saiu): «, venda = no degrau ou não por LIM.degrau»
- Trecho tirado de docs/posicao.md (v245: a folha da escada saiu): « Escada (#escEd),»
- Trecho tirado de docs/posicao.md (v245: a folha da escada saiu): «Plano "Ajustar níveis" → escEd, »
- Trecho tirado de docs/posicao.md (v245): «Escada, »
- Trecho tirado de docs/posicao.md (v245: virou "Topo do ciclo na Posição"): «Próxima venda, »

## Gráfico de todos os ativos de Cotações (v224)
- Commit: v224 = (ver git log, "v224: gráfico de todos os ativos de Cotações").

## Pedido 10 (v225): plano editável na tela Plano
Commit para voltar: v224 = e91e3de (git revert do commit "v225: …" ou checkout do index.html e do api/_alertas-comum.js do e91e3de).
- Folha "Mudar plano" = a mesma #escEd (window.__folha, btc-escada-v1), agora FORA das telas (logo depois do </main> da Posição): abre no Plano e na Posição. O handler de data-alvo abre folha fora de tela ou dentro da Posição.
- Abre por: botão "Mudar plano" (#plEd, cabeçalho da régua #plN), toque numa linha de degrau/recompra da régua (button.plL com aria-label, data-ek = k do degrau, data-ec = índice da recompra; área de toque 44 px por ::before; espaço entre rótulos continua 30 px), link "Ajustar níveis e %" do Plano em ação (button data-folha, não troca de tela), "Próxima venda" e botão da Posição. window.__escAbre({k}|{c}) abre rolado e marcado (.escSel). × e voltar do iPhone voltam para a tela de onde abriu. Editar chama __plano → __nvPinta (régua atualiza por trás).
- Folha: cada degrau mostra preço, % a vender, vendi; "mais" tem recompra (% abaixo), recomprei e a explicação da resistência. Cada campo diz "automático"/"seu"; botão por degrau volta ao automático (limpa v, pct, q; vendi/recomprei ficam). "Todos os degraus no automático" continua.
- Preço < 1.000 conta como milhares (precoU: 80 → 80.000; 87,4 → 87.400), também nas recompras; "entendido: US$ …" embaixo. Guardado como digitado.
- Avisos sem bloquear (#escAv): degraus fora de ordem, venda abaixo do preço de agora, soma acima do total do giro ou de 30%.
- escada() devolve em ordem de preço: a próxima venda é sempre o menor não vendido em todas as telas (D.find(x => !x.feito) e __escadaD). O rótulo (1º…4º) segue o k.
- Minhas recompras: btc-escada-v1.comp = [{v, pct, feito, tc}] (até 3; entra na cópia de segurança junto da escada; sem comp = como antes). compE() → window.__escadaC [{i, v, pct, feito}], window.__escadaCx0 (caixa anotado = 0). Avisos (#escCAv): soma > 100% do caixa; caixa 0 = "sem caixa para recomprar". Nunca sugere dinheiro de fora.
- Régua: linha tracejada "comprar N% do caixa" (comprada = apagada, "comprado"). Suporte e "se perder" seguem automáticos, sem toque. Rótulo na altura da etiqueta do preço termina antes dela (.plL.enc). Texto grande (acaoEm): vender primeiro; depois, preço (real ou simulado) num nível meu não comprado ou abaixo = "Comprar N% do caixa" do mais baixo atingido (caixa 0: "Sem caixa para recomprar"); sem níveis meus, a regra de antes.
- Fechar o giro guarda comp no hist e limpa; "Desfazer" devolve.
- Avisos do iPhone: cada recompra não comprada = alerta o:'plano', dir 'abaixo', pk c0..c2, rot "seu Nº nível de recompra"; rearma como a recompra dos degraus (5%). 4 + 3 = 7 ≤ MAX_PL (8) em api/alertas.js. Texto (app alCorpo e textoAviso em _alertas-comum): rot com "nível de recompra" → "Chegou no seu nível de recompra."
- Não mexe em "Plano:", combinações, Simulador nem níveis automáticos.

## Pedido 11 (v226): "você teria" e régua de 20 a 250 mil
Commit para voltar: v225 = 65da45d.
- Trecho tirado de docs/niveis.md (v245: a escada saiu): « "vender X%" menor e mais apagado (opacity .8).»
- Trecho tirado de docs/niveis.md (v247: pontas com 9% e espaço de 32 a 46 px): «: as duas pontas com 12% da altura cada; no meio, entre níveis vizinhos, pelo menos 32 px»
- Posição, "Próxima venda do plano": "você teria" à direita (#psProxT, título #psProxVc); "vender X%" e "faltam" em cinza (--psMu). Sanfona fechada "E se eu seguir a escada?" (#psEscD, só na Posição): até o degrau não vendido mais alto, vendendo cada degrau que falta (pct do BTC de hoje) → "US$ Y, com US$ Z já em caixa. Sem vender: US$ X."

## Projeção nos ativos com posição (v227)
Commit para voltar: v226 = 32dd58a.

## Pedido 12 (v229): tela Sinais com leitura completa
Commit para voltar: v228 = 3f1a522 (git revert do commit "v229: …" ou checkout do index.html do 3f1a522) · v229 = d1de1f6.

## Pedido 13 (v231): números extras na tela Hoje
Commit para voltar: v230 = b8c12b7 (git revert do commit "v231: …" ou checkout do index.html do b8c12b7).

## Pedido 14 (v232): Momento em Cotações
Commit para voltar: v231 = 01b2735 (git revert do commit "v232: …" ou checkout do index.html do 01b2735).

## Pedido 15 (v235): procurar ativo ao adicionar, câmbio no Gráfico, fichas de banco e fundo
Commit para voltar: v234 = 3ef00f8 (git revert do commit "v235: …" ou checkout do index.html e dos api/velas.js e api/cotacoes.js do 3ef00f8).

## Pedido 16 (v236): dólar (DXY)
Commit para voltar: v235 = 52f8494.

## Pedido 17b (v238): força do nível
Commit para voltar: v237 = 221d0fc.
- Trecho tirado de docs/niveis.md (v245 (até 7 linhas) e v247 (#plTeto novo)): « Plano (linha menor t2 com a força nos degraus não vendidos, "se perder" e "compra esperando"; até 3 resistências média/forte entre o preço e o 1º degrau; #plTeto "Teto mais perto… Teto forte…");»

## Pedido 18 (v239): sinais brigando
Commit para voltar: v238 = 3438d41.

## Pedido 19 (v240): há quanto tempo está assim
Commit para voltar: v239 = 2d5a617.

## Pedido 20 (v241): leituras do Hoje em sanfona
Commit para voltar: v240 = b4146b5.

## Pedido 21 (v242): resistências fortes sempre na régua
Commit para voltar: v241 = a31898c.
- Régua do Plano (pintaPlano): TODA zona forte acima do preço aparece, sem limite de número nem de degrau. Degrau não vendido que já mostra a zona (mesma zona em __nivDe) não repete. As médias entre o preço e a 1ª venda completam até 3 linhas; a mais perto sempre entra.
- Força (nivForca): "segurou" conta 4 anos de velas diárias (antes 2). 3+ vezes conta 2; LIM.segForte (6)+ conta 3 = forte sozinho (F.pas = {n, vezes, seg, dois, tres}). O 6+ usa só seg (toques contados), não o número de topos/fundos. Vale em todas as telas que usam __nivF (Plano, Sinais, Hoje, Atenção agora, brigas). Continua só leitura: não muda a escada nem o "Plano:".
- Corte conferido em 22/12 com as velas reais (BTC a 44,8 mil): 5+ dava 11 fortes (quase tudo de 55 a 85 mil); 7+ tirava 74–76 e 82–85; 6+ dá 8 fortes: 55,3 · 57,7 · 59–61 · 62,2 · 65,2 · 67–70 · 74–76 · 82–85 mil.

## Ajuste do Pedido 21 (v243): resistências fortes em faixas
Commit para voltar: v242 = e9dc528.
- Pedido do Diego 22/12: uma linha por zona forte ficou poluído (12 seguidas no iPhone). Regra: poucas linhas na régua. fxFortes(p) junta as zonas fortes vizinhas acima do preço em faixas de até 15% de largura (3 em vez de 12 no print dele), linha no começo da faixa, embaixo "mais testada: X" (a zona que segurou mais vezes); toque abre os motivos dela. Substitui "uma linha por zona" da v242; nenhuma forte fica de fora das faixas.
- Força de cada zona, folha dos motivos, Sinais e Hoje não mudaram. "Teto forte" usa a faixa.

## Força dos níveis: volta à definição de antes (v244)
Commit para voltar: v243 = e8aa8cd (v241 = a31898c).
- Trecho tirado de docs/niveis.md (v245: até 7 linhas acima do preço): « toda resistência forte acima do preço fica na régua, mesmo acima da 1ª venda; médias só entre o preço e a 1ª venda, completando até 3 linhas;»

## Pedido 22, parte A (v245): Plano com 3 abas
Commit para voltar: v244 = a4c7095.

## Pedido 22, parte B (v246): avisos da regra com o app fechado
Commit para voltar: v245 = 9d20fc5.

## Ajuste da régua (v247): mais espaço e papel que vira
Commit para voltar: v246 = 1e9c9c1.

## Pedido 23, parte A (v248): aba Ciclo com 3 fases (Virada, Alta, Topo)
Commit para voltar: v247 = 37be2bc.

## Pedido 23, parte B (v249): avisos das fases com o app fechado
Commit para voltar: v248 = 43837ec.

## Pedido 24 (v250): quadro "Distância das médias" na aba Ciclo
Commit para voltar: v249 = 944da55.

## Ajuste do medidor do RSI mensal (v251)
Commit para voltar: v250 = 72e2199.

## × nos painéis de indicador (v252)
Commit para voltar: v251 = 9be1f8a.

## Pedido 25 (v253): tela "Avisos no iPhone" e renovação automática
Commit para voltar: v252 = 6d5432b.

## Botão "Minhas" em Cotações (v254)
Commit para voltar: v253 = b31e002.

## Pedido 27 (v255): leitura cruzada no Gráfico
Commit para voltar: v254 = 64e121c.
- Saiu, só no Bitcoin, a frase de "Meus" ("Seus N indicadores e N médias ligados. Toque num assunto para ver um de cada vez."); nos outros ativos ela continua.

## Robô do Simulador (v256)
- Commit para voltar: v255 = 0dc59ec. Para parar só o Robô: apagar .github/workflows/robo.yml e cancelar o turno em andamento.

## Explorar com cartões e tela Índice (até a v256; substituídos na v257, pedido 29)
- Commit para voltar: aedb8a9 (v256).
- Explorar: 8 cartões de números + "Todas as telas" (15 links); rodapé #fresco com "Versão N." fica no fim do Explorar.
- Tela "Todos os indicadores" (data-tela="indice", item logo depois de Sinais; curto "Índice"). Código no trecho "v176" logo depois da navegação, array CAT = [{tema, nome, serve, tela, alvo, apelidos, fx}].
- Busca ignora acento e maiúscula (nome, para que serve, apelidos). Temas fechados ao abrir pelo menu. Pílula "‹ Índice" volta com a busca e os temas como estavam; some ao trocar de tela pelo menu. Nada no localStorage.
- v177 — regra: índice: tema com cor própria sem azul/vermelho (--tc-<tema> no CSS, light-dark; faixa à esquerda e título na cor; texto dos indicadores neutro); val opcional no CAT.
- Cartões (pintaExplorar, #exG): Medo e ganância, Queda do topo, Capitulação, Sinais de fundo, Arco-íris, Liquidações, Ordens esperando, ETFs em 5 pregões, cada um com um desenho pequeno. Os valores continuam nas linhas do CAT.

## Pedido 30 (v258 e v259): Gráfico abre rápido pelo widget
Commit para voltar: v257 = 0f5d36a.
- v259: a v258 só gravava a cópia se todas as fontes respondessem; com a blockchain.info lenta, nunca gravava.
- Até a v257, o ?g= esperava as fontes da tela Hoje (até 3,5 s com cópia, 11 s sem) e só depois pedia as velas.

## Pedido 31 (v260): limite por fonte na abertura normal e letras sem bloquear
Commit para voltar: v259 = 73db2ce.
- Até a v259, o limite era um só: 3,5 s se todas as que seguravam (menos hist) tinham cópia com menos de 24 h, senão 11 s. Com a blockchain.info sem responder, precos e volume passavam de 24 h e toda abertura esperava os 9 s do prazo dela.
- Medido em 430 px, até abrir (v259 → v260): tudo rápido 0,1 → 0,1 s; blockchain.info travada com cópia 9,0 → 1,5 s; travada sem cópia 11,0 → 4,0 s; tudo com 3 s de atraso 3,0 → 3,0 s com cópia e 6,0 → 4,0 s sem.

## Pedido 32 (v261): sinal "Queda perdendo força"
Commit para voltar: v260 = 57eb88e.
- Nada saiu; só entrou coisa nova.

## Pedido 33 (v262): histórico simples no Simulador
Commit para voltar: v261 = 4b506ca.
- Saíram a sanfona "Operações" (aba Eu, data-k simHist, até 60 na tela) e a sanfona "Diário do Robô" (até 80); viraram a lista sempre aberta. O 1x/2x e o setup, que ficavam na linha, foram para o detalhe.

## v263: ordem do Simulador executada com preço velho
Commit para voltar: v262 = 185d6b1.
- Até a v262, o preço gravado no app (US$ 59.236, de 27/11) valia como preço de agora enquanto o ao vivo não chegava, e executava ordem e alvo sem o mercado ter ido lá.
- Na lista de operações, só o Lucro/Prejuízo tinha cor; Entrou → Saiu era cinza.

## v264: Simulador todo em sanfona
Commit para voltar: v263 = eb15312.
- Até a v263, saldo, ordem ou posição, sugestão e Operações ficavam sempre abertos; Curva, Teste e Rodadas lembravam se estavam abertas (btc-ini-sanf-v1).

## v265: última linha não fica mais atrás do menu
Commit para voltar: v264 = 1d7156a.
- Da v217 à v264, a reserva para o menu de baixo era anulada pelo .conteudo dos cartões: o fim de quase todas as telas só aparecia puxando com o dedo e voltava para trás do menu.

## Pedido 34 (v266): "Custo dos mineradores" na fase Virada
Commit para voltar: v265 = 375635b.
- Nada saiu; só entrou coisa nova.

## Pedido 35 (v267): avisos sem pausa entre os turnos
Commit para voltar: v266 = bcdfe97.
- Até a v266, o turno seguinte do alertas.yml e do robo.yml dependia só do agendamento do GitHub: em 28 e 29/12 houve pausas de 1h20 a 2h40.
- O sino só perguntava ao servidor depois de 5 min da última vez. Na folha, o botão era "Ligar de novo" e, depois do toque: «Se aparecer Enable workflow, toque nele. Se não aparecer, o problema é outro: mande um print.»

## Robô grava menos (30/12, só servidor, sem versão nova)
Commit para voltar: v267 = 08054ec. Antes o api/_robo.js gravava no Blob em toda checagem de 10 min.
Depois, no mesmo dia, o robo.yml passou de 10 para 30 min entre checagens. Commit para voltar só isso: 8027b66.
Depois, no mesmo dia, o Robô foi pausado até 24/01/2027. Commit para voltar só a pausa: 2938065.

## Pedido 36 (v268): alerta em reta inclinada
Commit para voltar: 3152226 (v267 com o Robô em pausa).
- Nada saiu; só entrou coisa nova. Se voltar, os alertas de reta já criados passam a valer como preço fixo em a.p: apagar antes.

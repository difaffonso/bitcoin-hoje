# Todos os indicadores (CAT), na tela Explorar

## Explorar (v257, pedido 29)
- A tela Índice acabou: tudo mora em data-tela="explorar". #indice e o item "Todos os indicadores" do menu lateral abrem o Explorar (telaDe() na navegação). Visual em docs/hoje-visual.md, Pedido 29.
- TEMAS = [id, pergunta, descrição]. Cartão fechado: pergunta + conclusão do CONC; sem dado, a descrição. Um tema aberto por vez.
- Linha (linha(x, sub)): nome, val e seta; embaixo, o "serve" (no tema) ou a pergunta do 1º tema do item (na busca). gr = botão de velas à direita, que abre o Gráfico com aquilo ligado.
- Busca: monta a lista a partir do CAT (BUSCA), sem repetir item; quem tem a palavra no nome vem antes. × limpa; Enter fecha o teclado. Sem resultado: "Nada com esse nome."
- Pílula "‹ Explorar": volta com busca, tema aberto e rolagem; some ao trocar de tela pelo menu (lateral ou de baixo). Entrar pelo menu começa limpo. Nada no localStorage.
- val novos: Mapa de liquidações (faixa, o mesmo do antigo cartão) e a venda mais próxima em Ordens esperando.
- Lista "O que está acontecendo", Combinações, Teste das combinações, Wyckoff e Agenda do Fed: tela 'sinais' (o bloco está lá desde a v217; antes o toque abria o Hoje).
- As cores por tema (--tc-<tema>) ficaram só nos ícones do menu lateral.

## Regras do CAT (v176 a v181; valem no Explorar)
- Código no trecho "v176" do index.html, logo depois da navegação, array CAT = [{tema, nome, serve, tela, alvo, apelidos, fx, gr, val}].
- Regra: indicador ou bloco novo → acrescentar 1 linha no CAT (tema pode ser lista; alvo "a|b" tenta a, depois b; sem alvo visível vai só para a tela; fx: 1 = linha do Gráfico, abre o painel de indicadores sem ligar nada). Título sem id ganha id.
- Busca ignora acento e maiúscula (nome, para que serve, apelidos).
- Tópicos do Cenário agora têm id sgT-<id> (ex.: sgT-opc); a caixa das combinações é #lgCam.
- val é opcional no CAT.
- val: () => ({t, c: 'az'|'vm'|'ci', d}) ou null; aparece em negrito à direita do nome. Só lê o que o app já calcula: faz() grava window.__idxF (iv(nome, texto, k, data)); o resto vem de __mvZ, __nupl, __cbbi, __PRESS, __planoIn, __cicV, __baleias (vt/vd). Sem dado: nada. Dado velho (vf(nome, dias)): mostra a data curta. Atualiza ao entrar no Explorar e a cada faz() (window.__idxVal). Indicador novo com número: dar val também.
- v178 — regra: índice: conclusão por tema reusa as camadas do Início. Tema mostra 2 a 4 palavras (CONC no mesmo trecho); sem dado, a descrição. Ciclo/Tendência/Curto = __idxF ciclo/tend/curto; Juntando tudo = __idxF.planoC (ação do "Plano:" encurtada em faz(), mesmos ramos do plT); Dinheiro grande = f/c das Baleias; Esticado = __cenEst (sinais de esticado ligados) + medo ≥ LIM.ganancia; Fundo = combinação "Fundo de ciclo se formando" (__combOn) > Pressão ≥ LIM.pressao > luzes/sinais de fundo ≥2; Níveis = __idxF.nivC (suporte/resistência de faz()); Lá fora = __idxF.agC (Fed/CPI a ≤3 dias) senão bolsaC; Histórico = __par90 (Parecidos em 90 dias, calculado só nos dias com 90 dias depois). Atualiza junto com os val.
- v181 — regra: indicador com série histórica: gráfico próprio ou o botão de velas. No CAT, gr: '<chave do IND do Gráfico>' cria o 2º toque (botão de velas), que abre o Gráfico do Bitcoin com aquilo LIGADO (window.__grLiga; em outro ativo troca para o BTC). Hoje: lth, nrpl e wy.

## Pedido 32 (v261)
- Linha nova no CAT: "Queda perdendo força" (temas ciclo e fundo, alvo trF2), val "ligado" (azul) ou "sem sinal" (cinza); sem a série longa, nada.

## Pedido 34 (v266)
- Linha nova no CAT: "Custo dos mineradores" (temas ciclo e fundo, alvo trF1), val normal (cinza), barato ou raro (azul). Na Alta e no Topo, "só vale na Virada". Sem dado, nada.

# Plano: aba Níveis, régua, "você teria" e força do nível

As partes sobre altura e espaço da régua valem como na v247; quantas linhas aparecem, como na v245; a força, como na v244. Nomes antigos: desde a v245 "Recompra do plano" chama "Queda em apoio", e "Venda do plano" só liga com a venda do Topo do ciclo. A escada, os degraus e a "Próxima venda" saíram (docs/historico.md).

## Pedido 11 (v226): "você teria" e régua de 20 a 250 mil
- Regra do Diego: "você teria" é SEMPRE com todo o BTC de hoje (ledger + qf de btc-posicao-v1), sem descontar nenhuma venda da escada. Olho da Posição fechado (btc-pos-olho-v1) = "US$ ••••" também no Plano.
- Régua do Plano (#plN): valor à direita de cada linha (i.plV; some na linha que fica sob a etiqueta), título pequeno #plVc "você teria" em cima da coluna (some se a etiqueta passar por cima), etiqueta com preço + valor, linha #plTe "você teria US$ …" embaixo da ação. Ajudantes qBTC/numBR/olhoF no script "telas".
- Escala: de 20 mil a 250 mil (abre mais só se um nível passar disso); o controle "E se o preço mudar?" cobre a mesma faixa. Log por trechos.

## Pedido 17b (v238): força do nível
- nivForca(NV, vpN, I.d1) dentro de faz: junta em zonas (itens a até 1,5% um do outro, zona de no máximo 7%) 5 fontes: preço passado (topos/fundos do NV), médias longas, custo de quem tem (custo, fundo profundo, preço realizado), volume negociado (__vpNos) e ordens esperando (faixas 'firme' do __livro com menos de 3 h). Preço que segurou 3 vezes ou mais (d1 de 2 anos: tocou a zona ±1%, ficou 7 dias longe e saiu do mesmo lado) conta 2. Força: forte ≥ 3 motivos, média = 2, fraca = 1. "virou": piso que virou teto / teto que virou piso.
- Só leitura: não muda a escada, os degraus nem o "Plano:". Palavras: forte / média(médio) / fraca(fraco), nunca "bom"; papel por extenso ("resistência forte", "suporte médio").
- Onde aparece: folha #nfF (window.__nivAbre, abre por qualquer [data-nz]) com motivos ✓/✓✓/✗ e "Se chegar aqui, você teria" (respeita o olho); Sinais "Todos os níveis" (details.nzL, até 14 zonas a ±60%); Hoje #hjNv (zona média/forte mais forte a até 4%, LIM_NIV); Atenção agora (força no nome e "Perdeu suporte forte": fechou ontem acima e agora < 0,5% abaixo).
- Globais: window.__nivF {t, p, Z}, __nivDe(v) (zona a até 1,5%), __nivRot(z, p). Classes novas com prefixo nz/nf/fz/plTeto/hjNv.

## Pedido 21 (v242): resistências fortes sempre na régua
- Linhas demais para a altura: #plN cresce (box.__mais) e a tela rola. "você teria" e "Teto mais perto" entram antes de medir o quadro de baixo (antes o título subia por cima da régua na 1ª pintura). Ao lado da etiqueta do preço a linha mostra só "forte"/"média" (data-tc); abaixo de 400 px, "resist. forte".

## Força dos níveis: volta à definição de antes (v244)
- Pedido do Diego 22/12: na v242/v243 quase tudo de 53 a 85 mil virou "forte" ("praticamente uma super área"). REGRA QUE VALE: a da v241 — "segurou" conta 2 anos, 3+ vezes conta 2 motivos, forte = 3 ou mais motivos. Muitas seguradas sozinhas = média, nunca forte. Não existe mais LIM.segForte, F.pas.tres nem fxFortes; o que as seções v242 e v243 dizem de força (4 anos, 6+) e de faixas de 15% NÃO vale mais.
- Continua da v242: ajustes de altura e texto curto.
- Conferido com velas reais em 22/12 (BTC 44,8 mil): 2 fortes acima do preço, 59–61 e 67–70 mil. "Forte" tem que ser raro: se uma mudança der mais de 3 ou 4 seguidas, está errada.

## Pedido 22, parte A (v245): Plano com 3 abas
- Níveis: só consulta, até 7 linhas acima do preço: topo histórico, fortes, resistência mais perto, média mais alta, médias mais perto. Título "Entre X e Y mil". Zona do topo no Hoje, Plano e Gráfico = 90% do topo histórico.

## Ajuste da régua (v247): mais espaço e papel que vira
- Pedido do Diego 22/12: quadro de baixo do Plano menor (180 px em vez de 240): textos menores, "Preço de agora" (#plVolta) ao lado de "E se o preço mudar?", sem "Só simulação: nada é gravado" (#plSub saiu). A régua ganha essa altura; pontas com 9% e espaço mínimo entre níveis de 32 a 46 px, conforme a altura.
- Papel acompanha o preço mostrado, também no controle: passou da zona inteira, resistência vira suporte (e o contrário; "se perder" vira "perdido"). Dentro da zona, fica como estava. As linhas da régua não trocam ao arrastar, só os nomes.
- #plTeto: resistência e suporte fortes mais próximos do preço mostrado, com a % a partir dele; dentro de uma zona forte, "Testando nível forte". Sempre 2 linhas: a altura do quadro não pode mudar ao arrastar. A folha dos motivos também usa o preço simulado.

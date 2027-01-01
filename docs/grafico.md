# Gráfico

Linhas do Simulador no Gráfico: docs/simulador.md. Ordens no Gráfico: docs/ordens-baleias.md. Fundo do BTC: a zona do topo é 90% do topo histórico (v245).

## Gráfico: olho (v170)
- O olho da barra lateral (st.oculto) esconde as marcações e também as linhas de alerta manuais; os alertas continuam valendo. Criar alerta pelo campo de preço mostra tudo de novo.

## Simulador (v185)
- v196 (pedido do Diego 13/12): jeito das linhas de alerta manuais no Gráfico em st.alrV (btc-grafico-v1): 'disc' (padrão: linha fina pontilhada meio transparente, sem etiqueta no eixo; sino pequeno com o preço à esquerda, .tvCam .alq na camada), 'forte' (como antes) ou 'nao' (escondidas; o alerta selecionado aparece). Escolha no menu do sino/linhas horizontais da barra lateral (botões data-av). O olho segue escondendo marcações e alertas juntos.
- v197: linha de alerta se arrasta no Gráfico (toque {k:'alr'} no pointerdown, antes das marcações; sem mexer = toque, abre #alrEd). Ao soltar: dir refeito contra o preço, criado novo, tira disp; alMudou sincroniza. Quadro #alrEd também tem Discretas/Destacadas/Esconder (data-ev). Alerta escondido (alrV 'nao') não responde ao toque.
- v198: com as linhas de alerta escondidas (alrV 'nao'), botão #alrMostra no pé do painel de preço ("🔔 N alertas escondidos · mostrar"), feito em camada0; toque volta para 'disc'.
- v199 (pedido do Diego 14/12): ferramenta Retângulo (tipo 'ret', {t1,p1,t2,p2}, dois cantos, só no trecho marcado), no grupo "Zonas" da barra lateral junto da Zona (faixa de ponta a ponta). Desenho em medidas() (SVG da camada, cor pelo meio: suporte/resistência), seleção e arraste iguais aos da Régua; com ele selecionado mostra o preço de cima e de baixo.
- v200 (pedido do Diego 15/12): média editável no Gráfico. Entrada 'x' no EMAS (EMA longa, cor --s1), período em st.mmP (btc-grafico-v1, padrão 600, de 2 a 3000; per(n) dá o período); ligada uma vez por st.m600. Campo "Período da EMA" (.mmPerI) no fim dos chips de médias (#tvMm e #tvMmC); trocar liga a linha e refaz o gráfico (monta(true)). As outras médias continuam fixas.

## Gráfico: tela cheia sem letreiro (v207)
- Pedido do Diego 16/12: na tela cheia, sem o texto fixo "Escolha uma ferramenta…" (o gráfico ganha ~36 px). #tvDica fica .vazio (escondido); aviso de ação (ferramenta escolhida, alerta criado, apagada…) aparece flutuando sobre o gráfico, acima da barra do Simulador, e some em 7 s (fica enquanto uma ferramenta estiver ativa). Fora da tela cheia continua igual (DICA0).
- v208 (pedido do Diego 16/12): barra lateral da tela cheia retrátil. st.ladoF em btc-grafico-v1 (preferência do Diego; padrão recolhida). Recolhida: classe .ladoF no #tvBloco, some a .tvLado (o gráfico ganha ~48 px de largura) e aparece a aba #tvLadoBt na borda esquerda do gráfico (v209: a 22% da altura, acima do meio; lápis; com ferramenta em uso, mostra o ícone dela em destaque). Toque na aba abre a barra; botão "Recolher" (‹) no fim da barra fecha. Feito em pintaLado().
- v209 (pedido do Diego 16/12): na tela cheia some a linha "BTC agora · contra o fechamento da vela anterior de …" (small.tvAgora no #tvPreco); fora dela continua.

## Perfil de ordens no Gráfico (v214)
- Pedido do Diego 16/12: indicador "Perfil de ordens" (st.ind.lvp, desligado; só BTC), no painel de indicadores logo depois do Perfil de volume. Barras horizontais no lado direito (perfilOrd(W, H0), na mesma camada do perfilVol), uma por degrau de US$ 500 de window.__livro.degraus (Coinbase + Bitstamp, até 25% do preço): compra --up abaixo do preço, venda --dn acima, mesma escala para os dois lados (mostra qual lado tem mais), largura máx. 24% (140 px). Forte (opacidade maior) = 3×+ o degrau normal do lado (relMedia); até 6 maiores dessas levam o valor ("33 mi"). Nota "Perfil de ordens · Coinbase + Bitstamp · hora da leitura".
- Perfil de volume = o que já foi negociado; perfil de ordens = intenção agora, pode ser cancelada. Livro novo redesenha (__grLivro → agenda()). Índice: linha "Perfil de ordens (no Gráfico)" com gr: 'lvp'.

## Cor das linhas inclinadas (v216)
- Pedido do Diego 16/12: Tendência e Segmento (e a linha pontilhada enquanto se marca) saem em branco (cor do texto --ink; escura no tema claro), porque azul no app quer dizer suporte/compra. Escolha no menu "Linhas inclinadas" da barra lateral: Branca (padrão), Azul, Amarela. Guardada em st.tenCor (btc-grafico-v1); TENC logo depois do st. As horizontais seguem pela posição (suporte azul, resistência vermelha).

## Pedido 8 (v218–v220): escuro, Gráfico novo e fichas
- v219 — Gráfico: topo #tvCab (Ativo ▾, ⓘ, preço e variação do dia, #tvLin2 com a distância do topo; com o dedo no gráfico vira data + A/M/m/F e volta ao soltar), faixa #tvVar (4h/D/3D/S/M com a variação; toque troca o tempo). Etiqueta curta no eixo para cada linha visível (médias com o período). Fundo do BTC em faixas de água/venda (#tvFundo, fundoPinta: preço realizado, suporte, "se perder"; claro #CBDDFB/#B3CDF8/#9DBDF4, venda #FBD9D1, fundo #E9F0F4; escuro #15294F/#193363/#1E3E78, venda #2E1C2A, fundo #111A2E).
- Regra dos assuntos (v219): Meus (padrão, o que o Diego ligou) / Preço / Médias (EMA 9, 21, 50) / Força (MACD) / Compra (só BTC: CVD em barras de diferença + somas de 7 e 30 dias) / Níveis. Cada um tem frase ao vivo (fraseDe), inclusive o caso contrário. Trocar de assunto NUNCA altera nem grava st.ind/st.ema: REAL guarda os do Diego, salvaSt grava REAL, voltaMeus() roda antes de qualquer mudança de indicador ou média. Ao abrir o Gráfico volta para Meus.
- v219 — tela cheia: um botão embaixo "Preço D ⌃" (#tvPnBt) abre o painel #tvPn (assuntos, Linhas (olho), Indicadores, Simular, Tema); só aberto/fechado fica em btc-grafico-v1 (st.pnAb). ferramenta ativa recolhe o painel e o botão mostra a ferramenta com ×. Na deitada o painel fica por cima. Tela normal: topo, gráfico, frase, assuntos; o resto na sanfona "Mais controles" (#tvMaisBt).
- v221 (pedido do Diego 20/12): ferramentas de volta na barra lateral (#tvLado), retrátil como na v208 (aba #tvLadoBt, st.ladoF); o painel de baixo não leva mais as ferramentas (pnArruma com m = false; classe pnM nunca liga). O resto do painel fica igual.

## Gráfico de todos os ativos de Cotações (v224)
- Pedido do Diego 20/12. O Gráfico lê cotacoes-lista-v1 (só leitura) e acrescenta ao ATIVOS cada código que ainda não tem (grDe, marca lista: true; chave = o código da lista). Ativo novo em Editar lista entra na hora (window.__grTem); Cotações dá o nome (window.__grNome) e usa grafDe(c) no lugar do GRAF.
- Ações, índices (.NDX, .DJI…) e câmbio (EUR=…): /api/velas.js como antes. Cripto (ETHUSDT, ETHBTC…): velas da OKX direto do aparelho (velasOkx, 5 tempos, 300 velas). Sem ficha em índice, câmbio e cripto (sf).
- Casas decimais pelo preço (a.dec: < 1 = 6, < 20 = 4, senão 2; BTC 0), também no passo da escala (casas()).
- Alertas desses ativos: só no app (cripto pelo ticker da OKX, o resto por /api/cotacoes.js); o servidor continua só com os 7 de A.ATIVOS. preBusca não busca os da lista antes (só ao abrir).

## Pedido 15 (v235): procurar ativo ao adicionar, câmbio no Gráfico, fichas de banco e fundo
- ?g= do widget: o Gráfico é um <script type="module"> que espera a abertura rápida (await de até 11 s) antes de se montar, então window.__grTem não existia quando Cotações lia o ?g= e todo ativo só da lista caía em Cotações (e o nome não chegava ao seletor). Agora: ativo do GRAF ou da lista abre a aba Gráfico na hora, window.__gIni = código (o Gráfico troca ao se montar) e abreGraf espera até 18 s; o Gráfico dispara 'grafico-pronto' e Cotações dá os nomes/liga as linhas (posGraf). Regra: nada fora do módulo pode contar com window.__gr* na carga; usar o evento.
- api/velas.js: aceita câmbio só no formato ^[A-Z]{3}=$ (o resto da regra igual). Câmbio = 24 h nos dias úteis (barras de 30 min do dia inteiro, não 9h30–16h); 4h = 6 velas por dia no relógio de Nova York, cada uma começando no início do bloco (0h, 4h…; a CNBC não tem barras de toda hora); conferido em 20/12: BRL= e EUR= com os 5 tempos; "aberto" = barra com menos de 45 min. No app: selo "mercado aberto/fechado" e texto da fonte próprios; tempo sem velas = "sem dado neste tempo" só nele.

## × nos painéis de indicador (v252)
- Pedido do Diego 22/12: botão × (.tvTira, lista `tiras` junto das legendas) no canto direito de cada painel (RSI, Stoch RSI, MACD, CVD, Lucro/prejuízo realizado). Chama o mesmo trocaInd da lista e grava igual; para voltar, liga em Indicadores.
- Posição refeita em legenda(). Só aparece em "Meus" (nos assuntos REAL existe e a vista não é a lista dele). Painel novo: acrescentar em `tiras`, na ordem dos painéis.
- Linhas sobre o preço (médias, Bollinger etc.) seguem só pela lista.

## Pedido 27 (v255): leitura cruzada, que se esconde
- Só no Bitcoin; ações, índices e o resto ficam como antes. No lugar da frase de "Meus": conclusão (#glC) e 3 quadrinhos (#glQ: nível mais perto, Compra à vista, Curto prazo). Nos outros assuntos a conclusão fica e a frase do assunto (fraseDe) entra no lugar dos quadrinhos. Classes com prefixo gl.
- Só mostra o que o faz() já calcula: window.__nivF, __resumo.cvd (o D.s do tópico "cvd"; null = sem dado) e __resumo.curto (nf e nc = quantos sinais a favor e contra). Não entra no "Plano:", nas combinações, no Curto prazo nem no Simulador.
- Compra à vista: comprando (Compradores à vista segurando ou no comando), vendendo (Vendedores dominando), fraca (Alta sem compra à vista), neutra (o resto). Azul = comprando e a favor; vermelho = vendendo e contra; o resto na cor do texto.
- Nível = zona média ou forte mais perto do preço, a até 4% (LIM.nivelPerto). Preço dentro = "aqui": glLado() anda para trás nas velas (4h se estão em dia, senão diárias) até a que saiu da zona; veio de cima = suporte, de baixo = resistência.

| Nível | Compra à vista | Conclusão |
|---|---|---|
| Suporte | comprando e curto prazo não contra | Suporte com apoio |
| Suporte | vendendo | Suporte em risco |
| Suporte | o resto | Suporte em teste |
| Resistência | comprando e curto prazo não contra | Pode romper |
| Resistência | vendendo ou fraca | Pode travar aqui |
| Resistência | o resto | Resistência em teste |
| nenhum a até 4% | qualquer | No meio do caminho |
| qualquer | sem dado (ou sem níveis) | Sem dado agora |

- Linha do nível (glLinha): grossa, azul suporte, vermelha resistência, na borda mais perto do preço (com o preço dentro, na borda que ele precisa passar). Se outra linha já tem etiqueta no mesmo preço, ou a do assunto Níveis cai na mesma zona, fica sem 2ª etiqueta no eixo.
- Nome da linha (glNome): procura espaço livre a até 70 px, com um risco fino se ficar longe. Sem espaço, encurta as notas de rodapé da liquidação ("Liquidação na Hyper…"); em último caso, um valor escrito da liquidação sai (a barra fica). Texto novo sobre o preço: acrescentar aos obstáculos dessa função.
- Tocar na conclusão ou num quadrinho abre a folha #glF (glAbre): motivos do nível (window.__nivMot, os mesmos da folha #nfF), compra à vista, curto prazo, "Muda se" (glMuda). Fechar essa folha não refaz a tela: o popstate das folhas para ali (senão reabria a tela cheia em "Meus").
- Setinha #glX esconde e levanta: st.leitF em btc-grafico-v1 (padrão aberta). Escondida, somem conclusão, quadrinhos, frase e linha do nível, e o gráfico ganha 118 px na tela normal.
- Tela cheia: a leitura fica no alto do #tvPn; painel fechado = nada dela, nem a linha. Deitada com o painel aberto, a aba do lápis some (ficava em cima da conclusão).

## Robô no Gráfico (v256)
- Item "Robô (simulação)" nos indicadores, desligado por padrão; ver docs/simulador.md.

## Aberto pelo widget (v258, pedido 30)
- Com ?g= o Gráfico se monta sem esperar as fontes da tela Hoje, e as velas de ação dos EUA e da WEGE3 já vêm pedidas do <head>. Regras em docs/fontes-dados.md (Abertura pelo widget).
- Leitura cruzada do Bitcoin (v255): na abertura parcial, se algum dado que ela usa (todas as fontes do VIVO menos preços, volume e histórico da blockchain.info) não for de hoje, window.__gVelho esconde conclusão, quadrinhos, setinha e linha do nível até a próxima abertura. Preço e velas seguem ao vivo.
- Sair do Gráfico na abertura parcial recarrega o app na outra tela; ao voltar, o Gráfico começa no Bitcoin, como em toda abertura.

## Pedido 36 (v268): alerta em reta inclinada
- Vale para Tendência (tipo seg) e Raio (tipo tend). Com a reta selecionada: Pôr alerta / Tirar alerta / Reativar alerta (#tvAcoes). Conta, textos e servidor: docs/avisos.md.
- A marcação guarda id (o Desfazer reconhece a mesma reta) e al (id do alerta). Horas da marcação em segundos; as do alerta (a.r) em ms, sempre t1 < t2 (rDe).
- acertaRetas(antes) é a única função que acerta reta e alerta, depois de soltar o arraste, apagar e Desfazer, e só nas retas do ativo aberto. Movida = r, p, dir e criado novos, volta a esperar, 1 envio. Apagada = alerta apagado. O alerta não entra no Desfazer: reta que volta, volta sem ele. Mudança nova nas marcações: passar por muda() ou chamar acertaRetas.
- Alerta apagado na lista com outro ativo aberto: o al que sobra na reta sai em lerDes, quando o ativo abre.
- Desenho com alerta (geoAl): um ponto por vela, com o valor na hora da vela; no Segmento, do fim em diante, linha pontilhada fina, que o dedo também pega (distDe).
- Sino (retaSinos): valor de agora, na camada .camS, por cima das velas. Procura lugar livre a até 64 px, fora dos textos (glObst, os mesmos obstáculos do nome do nível) e das retas; sem lugar, não aparece. Última vela fora da tela à direita: fica na borda. O olho esconde; "Esconder" linhas de alerta (alrV) não, porque só vale para as de preço fixo.
- Alerta de reta não tem linha horizontal, não entra em alertaPerto nem na conta do botão #alrMostra.

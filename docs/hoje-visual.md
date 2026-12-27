# Tela Hoje e visual das telas novas

A zona de venda do Hoje é 90% do topo histórico (v245). Nomes antigos: desde a v245 "Recompra do plano" chama "Queda em apoio", e "Venda do plano" só liga com a venda do Topo do ciclo. A escada, os degraus e a "Próxima venda" saíram (docs/historico.md).

## Ordem das abas (v202)
- Pedido do Diego 15/12: ele escolhe a ordem dos ícones da barra (#lado). Segurar o dedo 0,6 s num ícone (o toque não troca de tela) ou o botão "Organizar" (.abOrg, sempre o último da barra) abre #abasEd com ↑ ↓ e "Voltar ao padrão".
- Ordem em btc-abas-v1 (dado do Diego, entra na cópia de segurança). Código logo depois de rotulosLado(). Aba nova que não está na lista guardada entra no fim; quem quiser muda de lugar.

## Visual novo "preço na água" (v217)
- Pedido 7 do Diego (desenhos no artifact "Bitcoin hoje: visual novo"). 4 telas novas no celular: Hoje (inicio), Sinais, Plano (data-tela="plano") e Explorar (data-tela="explorar"). Menu de baixo #menuB só ≤900px (safe-area, --mbH); nas outras telas Explorar fica marcado; some na tela cheia do gráfico (semRolar). #lado continua no HTML, escondido no celular. .bar some nas 4 telas (html.nvOn). Computador: menu lateral com Plano e Explorar, telas centralizadas em até 430px (main.nvT).
- Cores fixas (claro e escuro iguais): tinta #0B1B3F, céu #E9F0F4, venda #F6B3A6/#EE8F80, água #2F6FDE/#1B4FB3/#0B2A70, a favor sobre azul #A9CBFF, contra sobre azul #FF9C8C, caro #B3261E. Fonte Gabarito só nessas telas. Sem degradê/sombra; texto ≥14px, toque ≥44px. corTopo segue a cor do alto da tela.
- Dados: faz() monta window.__resumo {t, p, ciclo, tend, curto, planoC, sinais (TP k f/c + Ciclo + Custo médio + Capitulação, sem repetir), comb (até 3), sup, perder, res, rp, fed} e chama window.__nvPinta (script "telas" antes do "atualiza sozinho"). Nada recalculado: só lê TP/CB/níveis/__fbD/__PRESS.
- Hoje: SVG de 1 ano em log (__PRESS.ser; reserva I.d1), faixas água (< preço realizado) / céu / venda, painel na cor do Ciclo, veredito Ciclo×tendência, 3 camadas (ponto + valor, sem seta, v237) → Sinais, botão __idxF.planoC → Plano, linha Fed/CPI. Sino #hjSino (número = window.__avN) abre #hjAv com o #avTop dentro. #iniTitulo, #mudou, #iniLede, #alrIni, #iniAviso ficam num <div hidden> (o código ainda escreve neles).
- Regra (v237): seta só para direção de preço; a favor/contra usa ponto azul/vermelho.
- Sinais: #sgN com bolhas (v229: tamanho = faz parte de combinação ligada, ver Pedido 12), toque = frase + "ver mais"; botões de combinação desenham anéis e linhas. Sanfona "Ver lista" #sgVer com #lgC, #sgC, #sgLth, #sgS; data-alvo antigos abrem ela.
- Plano: régua log (#plN) com faixas, suporte, "se perder", etiqueta do preço; controle "E se o preço mudar?" (#plIn) só simula; #plVolta "Voltar ao preço de agora". Abaixo: Minha posição (#posAt), movidos do Início.
- Explorar: ver Pedido 29 (v257). Rodapé #fresco com "Versão N." fica no fim do Explorar.
- v217 também: SGID 'Preço realizado' → sgReal; corrigido iv('tend'/'curto'/'cx') que estava preso num comentário (o Índice volta a mostrar esses valores).

## Pedido 8 (v218–v220): escuro, Gráfico novo e fichas
- v218 — escuro nas 4 telas novas: seguem o tema do app (data-theme ou o do iPhone) e trocam ao vivo (tema-mudou, matchMedia). CSS: variáveis --nv* em :root com light-dark(); JS do script "telas": CL (claro) / CE (escuro), temaNv() preenche C e AGUA. Cores do escuro: céu #111A2E · venda #41202B e #5A2732 · água #2058BE, #153F92, #0A1A42 · texto e linhas #EEF4FF · fundo do Explorar #0B1222, cartões #1A2644 · a favor #73ABFF · contra #FF8072 · menu de baixo #081029 · bolhas contra #B3261E, a favor #2058BE. Botão branco continua branco com texto escuro; painel Caro #B3261E nos dois. Botão de tema no topo do Explorar (#temaBtEx).

## Pedido 9 (v222): Cotações no visual novo
- Folhas por cima (script "v222 folhas", antes do de Cotações): window.__folha.abre(el) / .fecha(); × (.nvFolhaX ou [data-fecha-folha]), Esc e o voltar do iPhone fecham (cada folha põe um passo no histórico); trocar de tela fecha. CSS .nvFolha troca --ink/--bg/--rule etc. pelas cores novas, para o conteúdo antigo ficar no visual novo. Pronto para a Posição usar.

## Pedido 13 (v231): números extras na tela Hoje
- Botão #hjNumBt (ícone de controles, "Números na tela") em #hjTopo, entre o do gráfico e o sino. Abre #hjNum (mesmo quadro do sino: .nvSino/.nvSinoC, ×, Esc, toque fora; foco volta ao botão) com 3 chaves (.hjSw, 56 px): Custo de longo prazo, Custo de curto prazo, Ordens esperando, cada uma com o valor de agora (custos com a data do dado; sem dado: "sem dado agora").
- Chave nova btc-hoje-num-v1 = {lth, sth, ord} (dado do Diego, entra na cópia de segurança; começam desligadas). Ligar/desligar repinta na hora (pintaHoje).
- Dados só de window.__lth.v, window.__sth.v e window.__livro (compra mais próxima abaixo e venda mais próxima acima do preço, texto por __livroFx). pubSth, pubLth e a busca do livro chamam __nvPinta.
- No gráfico (script "telas", pintaHoje): rótulos 600 15px na cor do texto da faixa ("longo prazo X mil", "curto prazo X mil", "compra/venda esperando A–B mil" no meio da faixa) com risquinho de 14 px na borda esquerda na altura exata. Fora da escala: "↑"/"↓" na borda de cima/baixo, sem mudar lo/hi. Desviam da linha, do preço grande, do ponto de agora e dos outros rótulos (lugar()); deslocam até 24 px; sem lugar, somem (ordem de prioridade: longo, curto, compra, venda). "custo médio" e "vender" não mudaram (livre() igual). Sem dado: nada desenhado. Ligados entram no aria-label.
- Tudo desligado = SVG idêntico à v230 (conferido). Só leitura: não entra no "Plano:", combinações, Curto prazo nem Simulador.

## Pedido 20 (v241): leituras do Hoje em sanfona
- #hjBr (brigas), #hjNv (nível) e #hjTp (tempo) ficam dentro de #hjLe/#hjLeC. Cada um continua decidindo sozinho se aparece; a sanfona só junta os visíveis.
- 2 ou mais visíveis: cabeçalho #hjLeB "N leituras" + resumo curto (brigas em minúsculas · rótulo do nível em #hjNv.dataset.cu · "dia N"), bolinha meio a favor/meio contra, seta para baixo. Classe .dois; aberta = .ab (caixa com borda, linhas separadas por filete).
- Sempre começa fechada ao abrir o app: window.__leAb só na memória da sessão, sem localStorage. Toque alterna e chama __nvPinta (o gráfico se reajusta ao novo tamanho do painel).
- 1 visível: .um, mostra a linha direto, sem cabeçalho. 0: #hjLe escondido.
- CSS prefixo hjLe.

## Pedido 29 (v257): Explorar é o lugar de achar tudo
- De cima para baixo: título e tema; busca #idxQ (17 px, para o iPhone não dar zoom; × #exQX); 4 atalhos #exA; 10 temas #idxS; link "De onde vêm os dados" (Fontes); rodapé. Digitando, atalhos e temas somem e entram os resultados (#exR ou #idxNada). Dados e regras: docs/indice.md.
- Letras: pergunta 700 18px --nvTi; conclusão 600 16px (.az --nvFavT, .vm --nvConT, neutra --nvTi); nome 600 16px; valor 700 16px; texto menor 14px --exM (claro #44506B, escuro #B4C0DA). Cartões --nvCard, linhas de 56 px ou mais.
- Regra: cor só quer dizer a favor ou contra. Em botão e link, definir color e -webkit-text-fill-color no próprio e nos textos dentro dele (o Safari do iPhone usa cor própria). Nada de opacity em texto.
- Contraste medido pela cor calculada: menor 6,1 no escuro e 6,5 no claro; perguntas 13,5 e 16,9.
- CSS com prefixo ex. A pílula .idxVolta fica acima do menu de baixo (--mbH).

## Espaço para o menu de baixo (v265)
- Só até 900 px: telas novas (html.nvOn) reservam --mbH no fim; as antigas, --mbH + 16 px; com a pílula "‹ Explorar" à vista, --mbH + 68 px.
- As regras começam com "html" de propósito: o .conteudo dos cartões vem depois no CSS e anularia a reserva.
- Conferir em tela nova: rolar até o fim e soltar; a última linha tem de parar acima do menu.

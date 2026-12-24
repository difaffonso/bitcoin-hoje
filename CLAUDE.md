# Bitcoin hoje — instruções para o Claude Code

O planejamento é feito no Projeto "Sistema Bitcoin" do Claude; aqui é execução e publicação. Dono: Diego. App de lazer e aprendizado.

**Antes de mexer num assunto, leia o arquivo dele em docs/ e só ele. Se a mudança tocar dois assuntos, leia os dois.** O índice está logo abaixo.

## Índice
| Assunto | Arquivo | Quando ler |
|---|---|---|
| Aba Ciclo do Plano | docs/plano-ciclo.md | regra do Topo do ciclo, fases (Virada, Alta, Topo), "Pode vir queda", Repique, RSI mensal, Distância das médias, regra.js, o que o "Plano:" diz |
| Aba Níveis do Plano | docs/niveis.md | régua, "você teria", suporte e resistência, força do nível |
| Sinais e leitura geral | docs/sinais-leitura.md | tela Sinais, Cenário, combinações, camadas (Ciclo, Tendência, Curto prazo), Pressão de capitulação, dólar, sinais brigando, há quanto tempo está assim, tela Ciclos |
| Todos os indicadores | docs/indice.md | CAT, temas e busca da tela Explorar; indicador ou bloco novo em qualquer tela |
| Avisos | docs/avisos.md | "Atenção agora", avisos no iPhone, checagem no servidor, alertas.yml e renova.yml |
| Hoje e visual | docs/hoje-visual.md | tela Hoje, Explorar, cores, tema escuro, menu, folhas por cima, ordem das abas |
| Gráfico | docs/grafico.md | gráfico de velas, indicadores, linhas, desenhos, tela cheia, api/velas.js |
| Cotações e fichas | docs/cotacoes-fichas.md | lista, Mapa, Momento, Minhas, procurar ativo, ficha das ações, bancos e fundos, visual das fichas |
| Minha posição | docs/posicao.md | Posição, Anotar, diário, cópia de segurança, Projeção |
| Simulador | docs/simulador.md | tela Simulador e as linhas e ordens dele no Gráfico |
| Baleias e ordens | docs/ordens-baleias.md | baleias, ordens esperando (livro), ficha do Bitcoin |
| Wyckoff | docs/wyckoff.md | fases, Spring, cortes do Wyckoff |
| Fontes de dados | docs/fontes-dados.md | on-chain, stablecoins, opções, corretoras, lucro/prejuízo realizado, abertura rápida, fonte nova |
| Histórico | docs/historico.md | só para desfazer algo ou entender o que saiu; nada dali vale para mudança nova |

## Como trabalhar
- Escrever sempre em português, de forma curta e prática.
- Publicar = commit e push direto em main, sem branch separada. O Vercel publica sozinho.
- Ler só a parte do código que a mudança toca (grep/offset). Nunca ler o index.html inteiro (~2,1 MB).
- A cada versão nova: aumentar const VERSAO e o texto "Versão N." do rodapé (os dois juntos). No fim, avisar o Diego para fechar e abrir o app e conferir a versão no rodapé.
- Antes de publicar, checar a sintaxe dos blocos <script> do index.html (node --check).
- Juntar ajustes num commit só. Evitar recalibrações finas; ajustar só quando a diferença for grande.
- Não atrapalhar o sistema da clínica, que está no mesmo Vercel (time difaffonsos-projects).

## Publicar e testar
- Antes de começar e antes do push: git pull (pode haver um commit "renova:" feito pelo GitHub).
- Mudança só de documentação ou só de servidor não aumenta VERSAO.
- Conferir no celular (430 px de largura) no claro e no escuro. Classe CSS nova sempre com prefixo do bloco; conferir com grep se o nome já existe.
- Mudou o regra.js: mudar o ?v= do <script> no index.html.
- No fim, dizer ao Diego o commit para voltar e anotar em docs/historico.md.

## Documentação daqui para a frente
- Mudança nova atualiza o arquivo do assunto em docs/, não este manual. O que ela substituir vai para docs/historico.md.
- Este manual só muda se mudar uma regra geral ou o índice, e não passa de 12 KB.
- Citar os arquivos pelo caminho simples, sem arroba na frente (com arroba eles são carregados em toda sessão).

## Não mudar sem o Diego pedir
- Regra do Topo do ciclo, fases e Virada, "Pode vir queda", Repique (docs/plano-ciclo.md).
- Níveis e força do nível (docs/niveis.md).
- Combinações, pesos do Curto prazo e o que o "Plano:" diz (docs/sinais-leitura.md, docs/plano-ciclo.md).
- Cortes: LIM, LIMS, LIMB e LIMW no index.html, DIST no regra.js e o limiares.json.
- Só Topo do ciclo e Repique mandam vender ou recomprar; o resto é leitura. Se uma mudança alterar as datas e os números conferidos em docs/plano-ciclo.md, está errada.
- btc-escada-v1 nunca é gravada nem apagada.

## Onde fica cada coisa
- index.html: o app inteiro. Site: bitcoin-hoje-inky.vercel.app.
- regra.js: contas do Topo do ciclo, do RSI mensal, das fases do ciclo (v248) e da distância das médias (v250), o mesmo arquivo no app e no servidor.
- limiares.json: cortes compartilhados entre app e servidor (baleias; v182: "wyckoff", lidos pelo app em LIMW; v210: "livro", lidos pelo servidor e devolvidos em ?q=livro → cortes; v250: "distancia", reserva das faixas).
- api/: funções serverless (agenda, alertas, alertas-checa, cbbi, coinbase (v210: também ?q=livro), cotacoes, etf, hist, hl, okx, onchain (v179: também ?q=nrpl), velas; partes comuns _alertas-comum e _baleias). Já são 12 (limite do plano grátis do Vercel): fonte nova entra numa função existente com ?q=, não em arquivo novo.
- .github/workflows/alertas.yml (checagem), robo.yml (v256: Robô do Simulador, com .github/robo.mjs) e renova.yml (v253: mantém a checagem viva), sw.js, manifest.json.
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
- Cache ao vivo (fora da cópia de segurança; btc-agenda-v1 também guarda stablecoins e opções, btc-baleias-v1 o custo de curto e de longo prazo): btc-vivo-v2, btc-hist-v1, btc-hist-bc-v1, btc-parec-oos-v1, btc-mvrv-v1, btc-cbbi-v1, btc-hl-v1, btc-pressao-v1, btc-alerta-dev-v1, btc-baleias-v1, btc-comb-teste-v1, btc-agenda-v1, btc-aviso-v1, btc-aviso-ok-v1, btc-wyckoff-v1, btc-sim-teste-v1, btc-ficha-v2, btc-livro-v1, btc-mom-v1, btc-mom-teste-v1 (v232).
- v228: btc-ath-v1 (máxima histórica das ações da Projeção) também é cache ao vivo.
- v236: btc-dxy-v1 (velas do DXY para a linha do Gráfico) também é cache ao vivo.
- v256: btc-robo-v1 (cópia da carteira do Robô, que mora no servidor) também é cache ao vivo.
- v239 e v240: btc-briga-v1 e btc-tempo-v1 são estado do app, não dado do Diego.
- Dados do Diego (entram na cópia de segurança): as demais btc-* e cotacoes-lista-v1.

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
- api/: funções serverless (alertas, alertas-checa, cbbi, coinbase, cotacoes, etf, hist, hl, okx, onchain, velas; partes comuns _alertas-comum e _baleias).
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
- Cache ao vivo (fora da cópia de segurança): btc-vivo-v2, btc-hist-v1, btc-hist-bc-v1, btc-parec-oos-v1, btc-mvrv-v1, btc-cbbi-v1, btc-hl-v1, btc-pressao-v1, btc-alerta-dev-v1, btc-baleias-v1.
- Dados do Diego (entram na cópia de segurança): as demais btc-* e cotacoes-lista-v1.

## Plano de ciclo (o app deve respeitar)
- Vender pouco e em partes só em resistência boa e com preço esticado; a porcentagem cresce com a força da resistência.
- Recomprar com esse caixa numa queda de ~30%, guiada por sinais de fundo local; caixa máximo 25–30%; sem dinheiro de fora.
- Abaixo do preço realizado é zona para começar compras em partes (DCA).

## Leitura geral: "O que está acontecendo" (v155–156)
Bloco no topo da Leitura geral (função faz, trecho "// v155 (pedido do Diego 08/12)"; CSS .cmX). Fechado: 1 frase, 3 quadrinhos (Ciclo, Tendência, Curto prazo), combinação ligada e "Plano:". Aberto: detalhe de cada camada e combinações com ✓ por sinal.
- Ciclo: rótulo do bloco Ciclo; se Neutro e medidor ≥0,7 vira "Esticado" (vermelho), ≤−0,7 "Esticado p/ baixo" (azul).
- Tendência: a semanal (De alta / De baixa / Sem direção).
- Curto prazo (24h a 7 dias): tópicos do Cenário agora com peso (leitura cruzada 24h = 2; alavancagem, CVD, volume, ETFs, baleias = 1; liquidação = 0,5). ≥1,5 A favor, ≤−1,5 Contra, senão Dividido.
- Combinações (só ligam com todos os sinais juntos; "falta 1" quando falta um): Venda do plano, Recompra do plano, Fundo de ciclo se formando, Limpeza com compra à vista, Queda com venda real, Alta frágil, Alta com comprador de verdade.
- "Plano:" usa a 1ª combinação ligada. v156: compra (azul) junto com "Queda com venda real" vira "<ação de compra>, só que pequenas e espaçadas enquanto o à vista vender", com "Plano:" sem cor.
- Próximos passos: teste histórico de cada combinação (quantas vezes, 30/90 dias depois, número de casos) e levar camadas/combinações para Parecidos e alertas.

## Baleias (v154)
- Confirmação do ritmo do plano, não sinal de compra/venda.
- 3 sinais: prêmio da Coinbase (média 24h ±0,05%, senão 7 dias), grandes traders da OKX (mudança de 7 dias ±5%), ETFs em 5 pregões (±US$ 300 mi). Mesmos cortes no app e em api/_baleias.js.
- Carteiras on-chain (BGeometrics grátis, limite de 15 consultas/dia por IP) são só informação.
- Aviso no iPhone quando 2 dos 3 viram azuis; no máximo 1 a cada 3 dias.

## Pressão de capitulação (v152)
Nota diária só em dia de queda: queda do dia ÷ desvio de 30 dias (20%); queda de 7 dias contra o normal de 6 meses (15%); volume de 7 dias ÷ mediana de 6 meses, em log (20%); distância do topo de 2 anos (20%); abaixo da média de 200 dias (10%); RSI 14 (15%). Média exponencial com meia-vida de 4 dias. Faixas: <10 calma, 10–20 baixa, 20–30 alta, 30–40 muito alta, ≥40 extrema.

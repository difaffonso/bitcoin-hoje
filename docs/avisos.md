# Atenção agora e avisos no iPhone

## Atenção agora (v162)
Regra do Diego: tudo o que for importante aparece no Início e some quando a situação acaba; cada item leva à tela do detalhe. Montado em faz() (trecho "v162"); os "Perto de ligar" ficam numa linha só.
- Mudanças desde o último dia aberto (btc-aviso-v1, cache ao vivo): Ciclo, Tendência, Curto prazo, combinação que ligou ou desligou.
- Estados ao vivo: combinação de compra/venda a 1 sinal ("Perto de ligar"), níveis a ≤ LIM.nivelPerto (4%: preço realizado, custo de curto prazo, custo do longo prazo (v171), médias de 50/200/300 semanas, EMA 400/500, média de 200 dias, resistência e suporte; "testando" a ≤1%; v164: "repique rejeitado" quando a máxima do dia encosta (LIM.rejeita, 1% desde a v166) e o preço volta 1,5%), Pressão de capitulação ≥ LIM.pressao, luzes de capitulação ≥2, divergência no RSI semanal, volume muito acima do normal, liquidação a ≤3%, ETFs ≥ 2× LIMB.etf5 em 5 pregões, Corretoras com cor.
- v165: mostra os 5 mais relevantes (vermelho, depois mudanças, depois "perto de ligar"/"testando"/"rejeitado", depois o resto). × dispensa (btc-aviso-ok-v1, cache ao vivo): a chave é o texto sem os números; volta se a situação mudar, se ficar 6 h sem aparecer ou após 7 dias; "Mostrar N dispensados" desfaz.
- v168: alertas de preço que tocaram (BTC e ações) e ainda não foram vistos entram no topo, um por linha (azul se subiu, vermelho se caiu), via window.__alTocados; o toque abre o Gráfico já no ativo (data-ativo → window.__alAbre) e o alerta some (vira visto). O quadro antigo #alrIni não aparece mais. O número no ícone e na aba Gráfico continua.
- v182: fase do Wyckoff mudou desde ontem; "possível Spring em andamento".
- v185: Simulador: sugestão nova de entrada (sem posição), posição que bateu stop/alvo/liquidação (até ver a tela, no máximo 24 h) e gestão REALIZAR PARTE/SAIR.
- v210: "Preço chegando em compra firme (X–Y mil)" a ≤ 2% e "Compra de X–Y mil foi retirada" (window.__livroAt).
- Fonte nova ou alerta novo: acrescentar aqui também.
- v167: o preço do resumo (__planoIn.p) é o fechamento da última vela semanal. Por isso as velas 1D e 1W se renovam a cada minuto (vivoTodos, junto do tempo aberto no gráfico) e ao voltar o app para a frente (visibilitychange/pageshow). Antes só eram buscadas ao abrir o app e o resumo ficava com preço velho.

## Pedido 22, parte B (v246): avisos da regra com o app fechado
- api/_regra.js (sem função nova): chamado por alertas-checa (checaRegra, 1 vez por hora, só com aparelho que mandou d.regra; limite de 13 s na busca, em paralelo, try/catch; o estado só muda depois da busca). e.regra = {t, fc, S}: série resumida (fechamento de cada mês + maior fechamento antigo + 2000 dias), Coin Metrics; dia que falta pela OKX/Binance; 1ª vez com ela fora: Bitstamp. RSI e pico saem iguais aos do app (testado).
- O app manda em /api/alertas.js o campo regra = {N, hv} (window.__trServidor): venda (dia e preço), compra (dia e % do caixa), pulos, dia estimado do halving. NUNCA US$ nem quantidade; o servidor (limpaRegra) descarta o resto.
- Avisos (d.rv = {j, prep, alto, fundo, ch}, marcados só depois que o envio deu certo): janela começou; 10% abaixo do pico (1 por pico); vender 30%; alarme falso; recomprar metade; recomprar o resto; RSI passou de 70 e caiu a 45 (só informação; rearmam abaixo de 60 e acima de 52). Na 1ª vez, janela e RSI entram como já avisados.
- Repique: alertas o:'plano' com rot fixo ('Repique venda', 'Repique recompra', 'Repique desistir'; __trPrecos → alPlano). A venda enquanto espera; recompra e desistência depois de anotar a venda. Rearmam a 5%. O servidor recusa e apaga os dos degraus antigos. Não contam no selo do Gráfico; ficam no Atenção agora até anotar.
- "Ligar avisos" nas abas Topo e Repique (window.__alAviso). O aviso abre /?aba=topo ou /?aba=rep (com o app aberto, pela mensagem do sw.js).

## Pedido 23, parte B (v249): avisos das fases com o app fechado
- Mesmo caminho da v246 (checaRegra, 1 vez por hora). O pedido da Coin Metrics traz PriceUSD e CapMVRVCur; e.regra.rp = [[dia, preço realizado]] dos últimos 1500 dias. Dia sem preço realizado é pedido de novo na hora seguinte.
- Avisos (avisosCiclo em api/_regra.js): Limpeza completa (só faltando a Força); Alta confirmada; "Pode vir queda" (só na fase Alta e sem venda do meio do ciclo aberta); o sinal terminou (só dos avisados). Com venda anotada, o fim vira "Meio do ciclo: recomprar", pelo preço da venda. Todos em fechamento diário.
- d.rv.f = {lim, alta, sin, fim, rec}: marcado só depois do envio. Na 1ª vez com dado, o que já aconteceu entra como avisado.
- O app manda também regra.meio = [{t, d, p, pct}] (dia, preço, %), nunca US$ nem quantidade; limpaRegra descarta o resto.

## Pedido 24 (v250): quadro "Distância das médias" na aba Ciclo
- Aviso "Muito esticado" (avisoDist em api/_regra.js, mesma checagem de 1 em 1 hora): fechamento com a distância de 200 dias no vermelho; rearma só abaixo do amarelo. Marca em d.rv.est (dia do último avisado); na 1ª vez, o que já aconteceu entra como avisado. Com os cortes de hoje: 27/02/2024 e 21/11/2024.
- e.regra.fx = {ate, alto, muito}: faixas guardadas no servidor, trocadas só quando outra alta termina, porque a série de lá é curta (2000 dias, preço realizado de 1500) e não refaz a alta antiga para sempre.
- "Atenção agora": o mesmo item, com o preço ao vivo, enquanto estiver no vermelho.

## Pedido 25 (v253): tela "Avisos no iPhone" e renovação automática
- Tela = folha #avF (prefixo an25), script "telas": abre pelo sino do Hoje (#hjAvI), Atenção agora e Índice (data-alvo avF). "Últimos avisos" é a 2ª vista da mesma folha, com um passo a mais no histórico. Feita pelo texto do pedido: os prints do mockup não chegaram.
- window.__alAviso ganhou teste, quer(k), poe(k, v), salvando, chec, hist, falhou, busca, recebe, esperando. Evento 'avisos-mudou' repinta a folha e o botão das baleias.
- Chaves (A.CHAVES em _alertas-comum): fases, queda, esticado, rsi, bal, rep, preco. d.av = só o que está desligado ({chave: false}); bal continua em d.bal. Regra do topo e "Meio do ciclo: recomprar" não têm chave. api/alertas recusa chave desconhecida ou valor que não seja true/false.
- Desligada: não envia, mas marca como já avisado (alerta de preço fica como tocado). Baleias religadas depois de 2 h sem leitura: a 1ª leitura só registra (e.bal.mudo).
- No aparelho, btc-alerta-dev-v1 guarda também av e bal; vão de volta ao ligar os avisos de novo.
- d.hist = 20 últimos avisos que saíram {t, titulo, corpo, url}, por A.envia (todo envio passa por ele); vai na gravação que o envio já faz. Aviso novo: usar A.envia, nunca A.avisa, e pôr a tag em TAGS se tiver chave.
- e.chec = hora da checagem, 1 vez por hora, na gravação do livro (livro falhou: grava mesmo assim). Mais de 3 h = "Parado há N horas" na tela e no Atenção agora. Sem resposta, resposta com mais de 15 min ou sem e.chec: "Sem dado agora", nunca "Parado".
- renova.yml: toda segunda; último commit do main com 30 dias ou mais = commit de .github/renovacao.txt. À mão ou quando o próprio arquivo muda, faz sempre. O GitHub desliga agendamentos de repositório público após 60 dias sem atividade. Não mexe em VERSAO; main mudou no meio = busca de novo e repete, sem forçar. Commit do GITHUB_TOKEN não dispara outra tarefa (sem círculo). Antes de publicar, dar git pull: pode haver um commit "renova:".
- Correção 22/12 (só servidor, sem mudar VERSAO): topic do Web Push = resumo da tag em base64url, 32 letras (topico em _alertas-comum). Com a tag crua, a Apple recusava "teste", "regra-fim" e "regra-limpeza" (400 BadWebPushTopic). Nunca mandar a tag crua como topic.
- alertas.yml em turnos (22/12, pedido do Diego): o GitHub só rodava a cada ~5 h. Cada execução fica ligada 5 h 45 min e checa a cada 10 min; o que chega no meio espera na fila (concurrency) e assume no fim. 3 falhas seguidas encerram o turno com erro. Mudar o alertas.yml inicia um turno novo, mas ele espera o atual acabar (para valer já: Cancel workflow no atual).
- v256: api/alertas-checa.js também atende ?q=robo (Robô do Simulador), que sai antes de ler ou gravar os avisos; ver docs/simulador.md.

## Pedido 32 (v261): "Queda perdendo força" no Atenção agora
- Item azul em avCiclo, por 28 dias depois do sinal e só na fase Alta (window.__ciclo().fq). O toque abre a aba Ciclo na fase Alta (alvo trF2). Conta em docs/plano-ciclo.md.
- Não tem aviso no iPhone.

## Pedido 35 (v267): avisos sem pausa entre os turnos
- alertas.yml e robo.yml: o último passo do turno chama o próximo (gh workflow run do próprio arquivo, em main, com o github.token, que só esse passo recebe; permissão actions: write). Roda se o turno terminou bem ou com erro, nunca se foi cancelado. Cancelar à mão para a corrente até o próximo agendamento.
- Trava: turno de menos de 20 min não chama. Com o site fora do ar, 3 falhas levam 20 min e o próximo é chamado: no máximo uns 3 turnos por hora. 3 tentativas; se falhar, só fica no log. O agendamento segue de reserva.
- Pergunta ao servidor na hora (alSincJa, no máximo 1 vez por minuto): ao abrir o sino e ao voltar ao app com a última checagem conhecida há mais de 3 h (avVelha, que não olha a idade da resposta: depois de 15 min fora o chec() já é null). Nos outros casos segue o limite de 5 min.
- window.__avPar = horas "parado" que o Atenção agora está mostrando. No evento 'avisos-mudou', se mudou, o Atenção agora e o número do sino se refazem com o quadro aberto.
- Folha parada: botão "Abrir no GitHub", com "Costuma voltar sozinho em algumas horas. Até lá, os avisos não chegam." sempre embaixo; depois do toque, como usar o Run workflow.

## Pedido 36 (v268): alerta em reta inclinada
- O alerta tem r: {t1, p1, t2, p2} (ms, t1 < t2). Valor na hora t = p1 + (p2 − p1) × (t − t1) ÷ (t2 − t1), pela hora real, também depois do 2º ponto. a.p = valor ao criar, só para registro; rp = valor no toque.
- retaV, retaOk e retaTocou são iguais em api/_alertas-comum.js e no index.html: mudar nos dois. Cada vela depois de criado é comparada com o valor da reta no início dela; o último preço, com o valor de agora. Com a bolsa fechada a reta continua andando e pode encostar no último preço.
- Servidor: alertaOk recusa r inválido; a lista do POST guarda r e rp; o toque só volta ao aparelho se r for o mesmo; rp vai em disparados. Nenhuma gravação nova por checagem.
- Textos: "BTC subiu até a sua reta (47.340)" / "BTC caiu até a sua reta (47.340)" em tudo (iPhone, aviso na tela, Atenção agora, Últimos avisos). Lista: "Bitcoin: avisa quando encostar na reta (agora em 47.340)", refeita a cada minuto sem envio.
- Chave "Meus alertas de preço" (preco) e o mesmo limite de 60. Fora dos 7 ativos do servidor, só toca com o app aberto.
- Código novo que usa a.p de um alerta: tratar a.r antes.

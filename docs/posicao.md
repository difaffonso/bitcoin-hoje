# Minha posição e Projeção

No lugar da "Próxima venda", a Posição mostra o estado do Topo do ciclo (v245). Nomes antigos: desde a v245 "Recompra do plano" chama "Queda em apoio", e "Venda do plano" só liga com a venda do Topo do ciclo. A escada, os degraus e a "Próxima venda" saíram (docs/historico.md).

## Pedido 9 (v223): Minha posição no visual novo
- Tela data-tela="posicao" virou main.nvT (NV2 = cotacoes e posicao). Só lê conta() e o que a tela já calcula; valores conferidos iguais aos de antes.
- Topo: total + olho #psOlho (btc-pos-olho-v1, '1' fechado; entra na cópia). Fechado: valores e quantidades viram "••••" (as % ficam), também em #posAtTxt, no menu e no detalhe.
- Barra #psBar e legenda #psLeg (Ledger, Quantfury, Ações, Caixa); tocar abre "Detalhe de hoje" (#psDetD com o #posRes antigo) na linha certa.
- "Quanto falta para empatar" (#psEmp, SVG em log): preço de agora, preços médios (falta = médio ÷ agora − 1; já passou = ganho em azul), ordens de BTC (compra azul, venda vermelha). Rótulos em até 2 linhas sem sobrepor (poeRot). Sem preço médio ou sem preço: some.
- "Caixa contra o plano" (#posCxD): régua 0–50% com faixa 25–30%, mesma conta do #posCx; o texto de antes abre ao tocar.
- Folhas (window.__folha, data-folha="id"): Mudar números (#psNumF, mesmos ids e salvamento; Colar, + Ordem, Apagar tudo com confirmação), Anotar (#psAnF: Comprei/Vendi, data, preço, valor ↔ quantidade, foto do dia por window.__nvVer, frase do plano: compra = __idxF.planoC; grava pelo formulário antigo do diário), Diário (#diario), Cópia (#bkS).
- data-alvo que aponta para uma folha dentro da Posição abre a folha (link do Diário → diario, Índice). CAT: Anotar, Quanto falta para empatar, Mudar números, Cópia de segurança.

## Pedido 11 (v226): "você teria" e régua de 20 a 250 mil
- Mudar números: salva() e o olho chamam __nvPinta, então a régua e os valores mudam na hora.

## Projeção nos ativos com posição (v227)
- Pedido do Diego 20/12: botão "Projeção" (#cqPnJ) no painel de baixo de Cotações (#cqPn), SÓ em ativo com posição aberta em Minha posição (window.__posAtivo(símbolo), exposto pela Posição: BTC = ledger + qf; ação = quantidade, preço médio e as ordens dela). Sem posição: o botão não aparece. A Posição dispara 'posicao-mudou' ao salvar; Cotações repinta o painel e a folha.
- BTC: o botão leva para a régua do Plano (v226). Ação: folha #pjF "Projeção · Nome": linhas preço | rótulo apagado | "você teria" (agora, suas ordens de venda/compra, preço médio "empata", +100/+50/+25/−25/−50% quando não há nível a menos de 4%); quadro com "você teria", diferença contra hoje (azul/vermelho) e controle "E se o preço mudar?" de 1/3 a 3× o preço (abre mais para incluir ordens e preço médio). Olho fechado = ••••.
- Mesma regra: "você teria" = todas as ações (ou todo o BTC) de hoje × preço, sem descontar vendas. Só simulação, nada gravado.
- Ações da Posição são as de ACOES (MSTR, NVDA, CCJ, VST, MRVL): outra ação só ganha Projeção se entrar nessa lista.
- v228 (pedido do Diego 20/12): a régua da Projeção vai até 25% acima da máxima histórica da ação (maior máxima das velas da CNBC desde 2015, /api/velas.js?s=, a mesma fonte do Gráfico; cache btc-ath-v1 por 24 h, ao vivo, fora da cópia). Linha "máxima histórica (mês/ano)" e degraus +200%/+400% quando ficam abaixo dela. Campo "Ou digite um preço, mesmo fora da régua" (#pjDig): qualquer preço (ex.: 800) dá o "você teria" na hora; mexer no controle limpa o campo.

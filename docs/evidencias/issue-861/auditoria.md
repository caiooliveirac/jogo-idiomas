# Revisão independente #861 — Xi'an, lote 6 → 8

Base da revisão: `27afa0ff` (#860). Nenhum arquivo de dados dos seis fios anteriores foi alterado nesta revisão.

## Sondagem adversarial

A primeira execução da suíte nova (69 casos) retornou 56 verdes e 13 vermelhos: 12 casos nó/nível com falso positivo de intenção (o teste parava na primeira frase problemática), e uma asserção de cânone que não incluía a pergunta sobre o preço do remédio no B1. Exemplos reais:
- A1 `我不要肉夹馍和凉皮` concluiu o pedido do lanche.
- A1 `今天不冷，钟楼不在对面` concluiu a etapa do frio e localização.
- A1 `对不起，我不买单，谢谢` concluiu o pagamento.
- A1 `我不是巴西人，不去清真寺` concluiu a apresentação e o pedido de caminho.
- A1 `我不头疼，不要热水` concluiu o pedido de água quente.
- A1 `师傅，我不去清真寺，不坐地铁` concluiu a pergunta sobre metrô.
- A2/B1: confundir a estação com a mesquita também podia concluir a missão.

As 12 frases foram explicitadas nas alternativas da resposta errada dos seis nós, para o casamento exato não deixá-las cair no casamento aproximado. Validado nos três níveis, sem avanço de flag, XP ou saída do nó. A suíte também verifica 72 opções digitadas, 54 produções autorais corretas direto e as mesmas 54 após erro, 36 recusas/confusões, dois resets por nível e os oito fios. A última execução isolada da suíte teve 73 testes verdes.

## Constatações de língua, continuidade e voz

- Uma tigela de 凉皮: 一碗凉皮 (yì wǎn liángpí), com 一 em quarto tom diante de 碗. Classificador 个 continua no 肉夹馍. Produções, glosas, objetivo e régua ajustados.
- A pergunta de Ā Qiáng exigia nome e nacionalidade, mas a saída não respondia o nome; ajustada para nacionalidade. A apresentação de Ā Qiáng mantém 叫. Ajustadas a ordem sintática da pergunta B1 sobre linha e uma variante A2 de localização.
- Hé Jiě não deve declarar o novo telefone em `bangmang:hejie`, que só precede a entrega; o eco depende de `bangmang:sujing`. A regressão verifica ausência e presença. A frase de chá confundia comer com beber; removida também a promessa de eliminar dor de cabeça com água quente.
- A mesquita de Dapiyuan é distinta da Grande Mesquita de Huajuexiang. Corrigida a ambiguidade A2. O taxista agora indica as linhas 4 e 6 e, nos níveis mais altos, a transferência em 大差市 e a saída em 广济街 (mapa de rede: https://www.amap.com/ssr/subway/xian-6101). Nomes próprios registrados na régua, linha 6 no léxico.
- Caderno: oito fios abertos, concluídos em ordem intercalada com prioridade dos moradores, persistência de flags e XP, conversa livre volta ao concluir, quatro moradores de nó único não mudam e runBot não entra nos fios.
- Manifesto: 198 falas dos nós novos, 198 IDs distintos presentes, 0 duplicatas nos 1.010 clipes da cidade; 0 dos 198 mp3 disponíveis neste checkout. Sem geração ou pagamento; o teste mede registro, não audição. `_base.json` e demais cidades intactos.
- Removidos tetos de 10 moradores e listas fechadas globais nos testes individuais de t1, mantido o requisito de preservar os moradores concretos. A meta de missões é >=8.

## Limitação real do motor fora da zona

Sondagem adicional pós-correção com `newGame`, flags anteriores, `step` para abrir o capítulo e `sayFree` A1 (fora das alternativas explicitadas):

| Nó | Entrada | Resposta escolhida | Efeito |
|---|---|---|---|
| sujing_liangpi | 我不要一个肉夹馍，一碗凉皮 | 我要一个肉夹馍，一碗凉皮。 | flag + 13 XP |
| fangli_liangpi | 对不起，请不要买单，谢谢 | 对不起，请买单，谢谢！ | flag + 23 XP |
| liushifu_qingzhensi | 师傅，去西安站坐地铁几号线？谢谢！ | 师傅，去清真寺坐地铁几号线？谢谢！ | flag + 23 XP |

O motor compartilhado `src/core/game.ts` compara conjuntos de tokens sem validade semântica da negação/destino. Não é possível garantir todas as expressões livres por enumeração finita de variantes da cidade. Correção estrutural exige missão de zona motor (evitar falso progresso por polaridade/destino, sem reduzir aceitação de produções válidas em outros idiomas). A evidência acima não é teste verde nem alegação de cobertura universal.

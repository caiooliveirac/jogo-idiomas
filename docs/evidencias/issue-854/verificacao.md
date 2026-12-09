# Evidências de verificação — Issue #854 (`r2t5` da #819)

Data: 2026-12-09
Branch: `agente/854-adicionar-jeito-de-ensinar-as-14-fichas` (base `mission/819`)

## Cobertura das 14 fichas de Dublin (`src/content/conversa/dublin.ts`)

| # | ID | Nome | Gênero | Cadência | `cenaPrimeiro` | Vende (`oferece`) | `jeitoDeEnsinar` |
|---|---|---|---|---|---|---|---|
| 1 | `ciaran` | Ciarán Byrne | `m` | `lacônico` | — | não | Ferroviário de balcão: soletra palavras-chave, repete horários/números devagar, dois jeitos (formal × casual) e puxa DART/Howth/viagem depois da mala |
| 2 | `aoife` | Aoife Doyle | `f` | `perguntador` | — | `dublin-tea` (250), `dublin-irish-stew` (850) | Música, ritmo de frase e gíria real de pub (`grand`, `lovely`, `fair play`, `no bother`) comparada ao inglês neutro |
| 3 | `niamh` | Niamh Gallagher | `f` | `contador` | — | `dublin-soda-bread` (300), `dublin-stew-veg` (450) | Ritmo de feira da Moore Street: quantidades, preços falados e etiqueta da pechincha simpática |
| 4 | `maeve` | Maeve O’Sullivan | `f` | `perguntador` | — | não | Origem e história das palavras (raízes latinas/irlandesas/inglesas) + curiosidades dos manuscritos + comparação de jeitos de dar opinião |
| 5 | `orla` | Orla Brennan | `f` | `contador` | — | `dublin-postcard` (200), `dublin-vintage-map` (500) | Descrição e procedência de objetos no Arcade (cor, idade, material) e separar fato de boato |
| 6 | `seamus` | Séamus Kelly | `m` | `lacônico` | — | `dublin-tea` (250), `dublin-pocket-guide` (400) | Calma de livreiro: contraste entre registro cortês (`Would you care for…?`, `Indeed`) e cotidiano, planos de passeio e cartões-postais |
| 7 | `siobhan` | Siobhán Ryan | `f` | `perguntador` | `true` | não | Caminhando na Ha’penny Bridge: direções passo a passo e abordagem rápida vs polida na rua |
| 8 | `declan` | Declan Kavanagh | `m` | `contador` | `true` | não | Compasso e entonação de música tradicional: gostos, escolhas, horários de convite e termos (`trad`, `slow air`, `jig`, `craic`) |
| 9 | `padraig` | Pádraig Nolan | `m` | `contador` | `true` | `dublin-stew-veg` (450) | Ida e volta da pechincha na banca: preços quebrados, comparativos e barganha com bom humor |
| 10 | `aisling` | Aisling Byrne | `f` | `perguntador` | `true` | não | Olhar de artista em Grafton Street: cores, luz, clima, gostos pessoais e passar recados entre amigos |
| 11 | `eoin` | Eoin Duffy | `m` | `lacônico` | `true` | não | Precisão de estudante detalhista: passado simples para relatar ocorrências + arquitetura georgiana + síntese de problema |
| 12 | `fiona` | Fiona Murphy | `f` | `perguntador` | `true` | não | Ritmo leve de passeio com o Biscuit em St Stephen’s Green: pedidos de ajuda, descrições rápidas e preposições de lugar |
| 13 | `ronan` | Rónán Walsh | `m` | `contador` | `true` | não | Guarda-jardineiro de St Stephen’s Green: preposições com referências reais do parque, estações, recomendações do bairro georgiano e patos só como brincadeira ocasional |
| 14 | `colin` | Colin Power | `m` | `lacônico` | `true` | não | Prático de ciclista das quays e Irish Rail: direções pelo rio, transporte e tradução de gírias leves (`sound`, `fair play`, `my gran`) |

- Moradores derivados restantes em `fichasDaCidade(dublin, FICHAS.dublin, CANONICAL_KNOWLEDGE.npcs)`: **0**.
- Total de `jeitoDeEnsinar` distintos e > 30 caracteres: **14 / 14**.
- Alinhamento do Ciarán com `src/content/dublin-arco-mala.ts`: mala verde (`green bag`), plataforma dois, iniciais `E. D.`, trem das `10:15` de `Belfast`, recibo da `Moore Street`, rotas de investigar (Siobhán/Aoife/Maeve) ou registrar no `Lost & Found` atrás da bilheteria; 0 ocorrências de "mala azul" em `CIARAN` e `UNIDADES_EN`.

## Resultados dos comandos executados

1. Testes direcionados:
   ```
   npx vitest run src/core/conversa/dublin.test.ts src/core/dublin-conhecimento.test.ts src/core/dublin-curriculo.test.ts src/core/conversa/ficha-derivada.test.ts src/core/conversa/cena.test.ts src/core/conversa/morador.test.ts server/vozes-catalogo.test.ts
   ```
   Resultado: **7 arquivos passaram (111 passed | 1 skipped)** — o único teste pulado é `it.runIf(SUPORTA_JEITO_DE_ENSINAR)`, que ativa automaticamente assim que `r2t4` (#852) adicionar a renderização de `Jeito de ensinar:` em `src/core/conversa/prompt.ts`.

2. Verificação completa e build de produção:
   ```
   npm run check && npm run build
   ```
   Resultado: **exit 0**
   - `tsc -p .`: 0 erros
   - `vitest run`: **273 arquivos passaram (4397 passed | 1 expected fail | 2 skipped)**
   - `peso.mjs`, `curriculo.mjs --checar`, `lista-alvo.mjs de --checar`, `lista-alvo.mjs de --nivel A2 --checar`, `validar-entrega.mjs`, `escala.mjs`: verdes
   - `vite build`: built in 1.65s
   - `vite build -c server/vite.config.ts`: built in 438ms

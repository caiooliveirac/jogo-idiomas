# Revisão independente de Dublin — #674 / t6 (#697)

**Estado: BLOQUEADA. Este relatório não é aceite de Dublin nem autorização para merge.**

## SHA e precondição da revisão

- SHA **realmente inspecionado**: `3112eace0ec7b798093a2516fca8ac198eb8a20b` (`#656`, motor portável), comum a `HEAD`, `mission/674` e à referência local `origin/mission/674` no início da auditoria.
- Não é o SHA final integrado de t1–t5. A árvore rastreada estava limpa; não há commits intitulados Dublin, nem histórico dos arquivos de Dublin em nenhuma referência disponível no clone. As partes #680–#683 não estão integradas e #684 consta no dossiê como **sem mudança por dependência**. A indicação `ok` de t5 não representa integração entregue.
- `git grep -in dublin HEAD -- src server scripts zonas.json public/voz docs public/modelos/CREDITOS.md public/texturas/CREDITOS.md` retornou 1 (nenhuma correspondência). Consulta por `git cat-file` e importação direta dos registros confirmam a ausência independentemente do dossiê.
- [Inventário reprodutível do clone](../issue-697/inventario-base.txt): arquivos, refs, SHA, registros ativos e sobreposições mobile. Não houve consulta remota: o ambiente da missão não tem acesso ao GitHub, vault ou produção. Não alterei as branches de outras partes.

Regras aplicadas: `AGENTS.md`, `docs/constituicao.md`, `docs/pedagogia.md`, os cinco contratos em `docs/contratos/`, `docs/oficina-visual.md` e a regra de verificação sem navegador. O vault real estava indisponível; consultei o patch/contratos locais, não uma suposta cópia atual do vault.

## Seis eixos de auditoria

| Eixo | Evidência observável neste SHA | Estado da entrega Dublin |
|---|---|---|
| 1. Portabilidade/preservação | `world.cities` ainda tem exatamente Freiburg, Strasbourg, Kyoto, Cairo e Xi'an. Nenhuma referência a Dublin no código, inclusive em `src/core/`, `src/render/scene.ts`, `src/ui/` e `src/main.ts`. Nenhum diff nos quatro arquivos sensíveis (`src/main.ts`, `index.html`, `package.json`, `vite.config.ts`) em relação a `mission/674`. | **Não avaliável**: ausência total de pacote não prova portabilidade. A rota por URL (`cidadeDaUrl` em `src/main.ts`) só aceita IDs em `world.cities`, portanto `?cidade=dublin` cai na cidade salva/Freiburg. A não-regressão após a integração não foi certificada. |
| 2. Mapa e jogabilidade | Não há `dublin-mapa.ts`, `dublin.ts`, elenco, itens, nem entrada Connolly em `PAVILHOES`/`ESTACOES_VISUAIS`; zero quests/dicas de Dublin nos registros. | **Não entregue no SHA**: não existe mapa para medir `walkingRoute`, portas, ponte, 8 locais, 3 interiores, 14 NPCs, figurantes, atividades, rotas alternativas da Mala, memória, viagem ou retomada. |
| 3. Pedagogia e cânone | Listas-alvo inglesas reaproveitáveis já existem: `en-a1.json` com 646 entradas, `en-a2.json` com 694. Mas `CURRICULOS`, `NORTE_COBRADO`, `IDIOMAS_CONVERSA`, `PERCURSOS`, `FICHAS` e `conhecimento.cities` não têm o pacote inglês/Dublin. Não existem a régua `en.json`, `curriculo/en.ts`, fichas ou manifesto desta cidade. | **Não avaliável**: não há enunciados, preços, nomes ou desafios de Dublin para cotejar, nem áudio/escuta inglesa, CEFR, `conferirNorte`, evidência, dialeto, perfil `en`, Caderno/FSRS para esta cidade. A ausência de desafios de escuta não é verificação da modalidade. |
| 4. Arte, licenças e desempenho | `public/modelos/CREDITOS.md` e `public/texturas/CREDITOS.md` existem, mas não contêm Dublin; faltam `arte-licencas-custos.md` e `integracao-e-desempenho.md` de #674. | **Não avaliável**: sem seleção de modelos/kit/texturas para verificar identidade, licença, SHA-256, triângulos, limite de 1024 px, bytes/404 ou descarte. Sem registro para confirmar gastos de Tripo/ElevenLabs de t1–t5. Gasto desta auditoria: zero; nenhuma geração paga. |
| 5. 30 experiências | Ausente `src/content/dublin-catalogo.ts` e documentação de cobertura no SHA. | **0/30 experiências demonstradas** (0 jogáveis, 0 catalogadas neste SHA; 30 sem evidência). 8 jogáveis + 22 catalogadas era a meta do plano, não um resultado. Não é possível validar as fontes institucionais, ficção/realidade ou rota de expansão sem o catálogo entregue. |
| 6. Gates | Executados contra o SHA de base; resultados abaixo. | **Não é o gate final** solicitado. `metas -- dublin` deve ser capaz de medir a cidade integrada, não apenas a base. |

### Sobreposição com #653/#654 (referências locais)

Foi feita comparação de caminhos alterados desde o ancestral comum, sem checkout, merge ou rebase de branches alheias:

- #653 (`53652892`): modifica os quatro arquivos sensíveis, enquanto a base modifica `src/main.ts` (4 inserções, 2 remoções). Interseção: `src/main.ts`.
- #654 (`f29cfab0`): modifica `index.html`, `package.json` e `src/main.ts`, enquanto a base modifica `index.html` e `src/main.ts`. Interseção: `index.html`, `src/main.ts`.

São interseções potenciais anteriores a Dublin, **não conflitos confirmados de merge**. Não há diff t1–t5 nesta branch para confrontar. O gate sobre a integração reconciliada com #653/#654 ainda precisa ser executado.

## Resultados dos comandos — somente a base #656

Todos executados uma vez, em sequência, sem abrir navegador; os logs identificam o mesmo SHA e o código de saída.

| Comando | Saída | Duração | Resultado observável |
|---|---:|---:|---|
| [`npm run check`](../issue-697/check.log) | 0 | 585 s | 217/217 arquivos de teste, 3534/3534 testes passaram; validador PASS (5 cidades, 13 quests, 14 desafios, 0 referências pagas em `src/`, 42 links sem quebra); calibração OK. |
| [`npm run build`](../issue-697/build.log) | 0 | 5 s | Cliente 337 módulos, servidor 381 módulos, com avisos de tamanho de chunk e importação dinâmica ineficaz. |
| [`npm run turista`](../issue-697/turista.log) | 0 | 13 s | 258 execuções: 222 ok, 36 observações editoriais, **0 regressões**. |
| [`npm run lexico`](../issue-697/lexico.log) | 0 | 2 s | 15 linhas cidade × nível (5 cidades × A1/A2/B1); 89,9–100% na faixa, nós novos dentro da régua. Não inclui inglês. |
| [`npm run curriculo -- --checar`](../issue-697/curriculo.log) | 0 | 2 s | Matriz em dia para os currículos existentes (6 chaves, nenhuma `en`). |
| [`npm run metas -- dublin`](../issue-697/metas-dublin.log) | **2** | < 1 s (0 s registrados) | **`cidade desconhecida: dublin`**. Bloqueador confirmado pelo comando solicitado. |
| [`npm run peso`](../issue-697/peso.log) | 0 | 1 s | `docs/vault-patch.md` **4094 / 4096 B** (2 B livres); peso fixo 7253 B (~2072 tokens). Vault não sincronizado. |

Resumo: 6/7 códigos de saída zero, mas **nenhuma validação de Dublin**. O check verde é consistente com o mundo de cinco cidades; não pode substituir o aceite que exige seis. A suíte existente inclui portabilidade/cidade sintética, Caderno, Guia, estações, viagem gratuita, save e vocabulário. O relatório de voz conta 6 MP3 em disco, 6/6425 clipes de manifesto marcados com bytes e 1/6420 MP3 no conteúdo das cinco cidades; não atribuí esses áudios a Dublin.

A build da base já tem chunks `input` (1324,42 kB / gzip 425,58 kB) e `main` (1700,53 kB / gzip 490,56 kB) acima dos 900 kB de aviso configurados em `vite.config.ts`; `three` tem 793,18 kB / gzip 224,40 kB. A importação dinâmica de `src/render/modelo.ts` em `bicicleta.ts` é ineficaz por haver imports estáticos, conforme o aviso do Vite. O Vite também avisa sobre `__dirname` em `server/vite.config.ts:4` para um futuro loader nativo; a build atual passou. São avisos preexistentes, não medidas de rede/FPS de Dublin. Reconciliar e reavaliar no SHA integrado com #653/#654; não alterar empacotamento compartilhado nesta revisão bloqueada.

## Achados e correções

1. **Bloqueador de dependência (confirmado)**: t6 foi iniciada sem a integração de t1–t5. Não recriei os entregáveis das outras frentes; isso quebraria o isolamento de zonas, duplicaria conteúdo e impediria uma revisão independente do real SHA integrado.
2. **Aceite falso potencial**: a cobertura dos checks da base não pode ser usada como prova de Dublin. O registro ativo do mundo, as listas e os logs acima tornam verificável o objeto auditado.
3. **Risco de conflitos mobile e orçamento**: os caminhos sobrepostos acima precisam de confronto quando houver diff da cidade; os avisos de chunk/importação da base permanecem e merecem reavaliação com #653/#654. Não introduzi nenhuma alteração nesses caminhos.

Não houve correção de código do produto: a cidade a corrigir não está presente. `src/core/dublin-revisao.test.ts` não foi criado como teste vazio/ignorado, nem declarado verde sem execução. Os testes que precisam ser escritos contra os dados reais são: catálogo completo e estados, preços e lugares entre cenas/fichas/Guia, escuta com mp3 no disco, caminhos/duas saídas da Mala, viagem Connolly ida/volta com `money=0`, save/retomada e perfil `en` isolado.

## Limites, próximo passo e avaliação humana

- Integrar #680–#683 em `mission/674`, reexecutar #684 e confirmar registros ativos/artefatos (inclusive relatórios, testes da API/UI e manifesto); só então reenfileirar #697 no SHA resultante. Fixar o grafo de dependências de forma que `sem-mudanca` por bloqueio não conte como integração entregue.
- Sem navegador, captura, análise de imagem, FPS WebGL ou teste em iPhone físico neste servidor. Custos e licenças das partes anteriores desconhecidos; não inferir zero gastos com base na falta de registro.
- **Preview ainda não publicado/confirmado.** Link previsto por convenção de `deploy/nginx-preview.conf` (nome a confirmar pelo orquestrador): [preview de Dublin](https://idiomas.mnrs.com.br/jogo-preview/mission-674/?cidade=dublin). Não usar o fallback da base como se fosse Dublin.
- Após a integração e a revisão real, avaliar no preview: identidade georgiana e leitura dos marcos (especialmente Connolly/Ha'penny Bridge); diversão e naturalidade do inglês irlandês nas duas rotas da Mala e nas atividades simultâneas; ergonomia, densidade e fluidez 4/8/12 NPCs animados no iPhone físico; ida e volta, Caderno e retomada. São avaliações humanas ainda não feitas.
- Nenhum push, PR, merge, deploy ou atualização externa. Evidências e handoff ficarão locais para o orquestrador.

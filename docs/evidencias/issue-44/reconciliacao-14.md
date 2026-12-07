# Compatibilidade da #44 com a #14 (PR #17 + revisão #23)

A branch mission/21 **não continha** `docs/constituicao.md`, `src/core/validar-conteudo.ts` ou o CLI da #14: esses arquivos estavam na referência local `origin/mission/14` (`df6ab59`). Por isso não os dupliquei nem fiz merge/cherry-pick de outra missão.

## Diagnóstico e solução

- O validador antigo considera produtores apenas de `Choice.set`/efeitos legados e entradas `npc.node`; ignora `consequences.setFlags/clues`, condições de storylets, perguntas, ações de profissão e pistas de outra cidade. Aplicado **sem adaptação ao conteúdo corrigido**, aponta 75 falsos órfãos (ver JSON de diagnóstico); a análise de pureza também rejeita 8 imports legítimos de JSON/loaders.
- Havia defeitos **reais** no conteúdo da #21: Hug bloqueada por margem de colisão; coleção `recado-henri` ausente; catálogo de quests incompleto; rota e memória incompletas; estes foram corrigidos no código/dados desta branch.
- A #44 entrega o validador puro `validar-storylets.ts` (ponto fixo por cidade e nível, sem allowlist artificial de pistas) e `validar-fronteiras.ts`; `mundo-integridade.test.ts` cobre a composição completa e todos os JSONs brutos. O patch faz a #14 reutilizar exatamente esses módulos, sem retirar os seus testes negativos ou relaxar o orçamento.
- A #14 foi testada em arquivo limpo extraído por `git archive`, com a árvore de código/dados da #44 sobreposta e somente o patch de reconciliação aplicado. Nada foi escrito em outra branch. Evidência em `check-compatibilidade-14.txt`: TypeScript, **29/29 testes** dos três arquivos (incluindo CLI mutante), CLI de validação **PASS**, 41 links íntegros, zero APIs pagas e pesos verdes. A verificação completa da composição (incluindo todas as suites + CLI + build sem aviso) passou **220/220 testes, 20 arquivos**, em `check-integrado-14.txt`. O patch passou também `git apply --check` sobre archive limpo da #14.

## Para a integração final do orquestrador

Quando os arquivos de mission/14 estiverem presentes, conservar a versão da #14 do roteador `docs/direcao.md` e sua base de `docs/pedagogia.md` e `docs/vault-patch.md` (o histórico já conflita em direção/vault; este patch consolida os estados finais na constituição e no vault, em vez de manter duas fontes de verdade).

Aplicar, a partir da raiz do repositório integrado:

```sh
git apply --check docs/evidencias/issue-44/reconciliar-14.patch
git apply docs/evidencias/issue-44/reconciliar-14.patch
npm run check && npm run build
```

Se a referência da #14 mudar, reconciliar os hunks correspondentes, mantendo os mesmos testes e tetos. Não aplicar agora nesta branch, pois os arquivos-base restritos à #14 ainda não existem aqui. Nenhuma publicação, fechamento de issue ou merge foi feito nesta revisão.

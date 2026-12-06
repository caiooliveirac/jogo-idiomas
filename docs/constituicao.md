# Constituição do `jogo-idiomas`

Fonte única raiz no repo (referência para o vault `~/Idiomas/Idiomas`, Mac do Caio). Consolida o mandato de 05/12 19h40 (`#14`) em regras executáveis sem duplicar texto: cada detalhe vive em um dos 6 contratos abaixo.

## 1. Direção do produto
- **Produto ativo:** `jogo-idiomas` (RPG single-player de idiomas). **MVP preservado:** Freiburg (barquinho da Lena, padaria da Frau Hug, corrida no Bächle) e esboço de Strasbourg em A1/A2/B1 **não** são reescritos.
- **Legado `idiomas`:** abandonado como produto; somente leitura/reuso autorizado de pedagogia, histórias, diálogos e áudio já pago (Mac/magalu). Não reativar suas missões.
- **Fonte de verdade:** esta raiz e seus contratos, espelhados no vault quando acessível. Memória informal de agentes (Claude Mem/chat) **nunca** sobrescreve contrato.

## 2. Roteador: 12 princípios → 6 contratos curtos
Carregue no início da sessão **só** o(s) contrato(s) pertinente(s):

| Contrato | Princípios | Escopo |
|---|---|---|
| [`docs/pedagogia.md`](pedagogia.md) | #3 | CEFR sem bloqueio, RPG ≠ proficiência, evidência, modalidade honesta, vocabulário único |
| [`docs/contratos/narrativa-estado.md`](contratos/narrativa-estado.md) | #1, #2, #12 | Alvo 6–7 opções, storylets/consequências sem hardcoding, anti-travamento e diário |
| [`docs/contratos/npc-knowledge.md`](contratos/npc-knowledge.md) | #5 (`#7`) | Base canônica multilíngue, NPCs fora de missão, FAQ flutuante, encaminhamentos |
| [`docs/contratos/mundo-cidade.md`](contratos/mundo-cidade.md) | #9 (`#8`) | Cidade = pacote, Freiburg → Strasbourg → Japão/China, 25 idiomas, densidade e FPS |
| [`docs/contratos/agenda-recompensas.md`](contratos/agenda-recompensas.md) | #4, #6, #7 | Profissões reais, viagem por pista, agenda viva sem punir ausência, inventário funcional |
| [`docs/contratos/pipeline-conteudo.md`](contratos/pipeline-conteudo.md) | #8, #10, #11 | Pesquisa + teste "fluente jogaria?", IA offline, zero API paga, check verde → produção automática |

## 3. Matriz de reconciliação (`#1`, `#4`, `#7`, `#8`, PR `#12`, `main`)
Base verificável aqui: `main` (`d31fd87` / PR `#12` e `4c204dc`), mandato `#14` (com adendos pós-fechamento da `#4`) e testes do repo. Comentários externos do GitHub, vault `~/Idiomas/Idiomas` e legado `idiomas` são inacessíveis neste servidor.

| Requisito / Origem | Status | Artefato / Quest / Teste / Issue |
|---|---|---|
| Escolha dupla, previsão antes / evidência depois, sem bloqueio CEFR (`#1`, PR `#12`) | **Feito** | [`pedagogia.ts`](../src/core/pedagogia.ts), [`desafios.ts`](../src/content/desafios.ts), `pedagogia.test.ts › percurso: dois desafios, previsão antes, evidência depois, vocabulário salvo` |
| Vocabulário único por idioma sem SRS paralelo (`#1`/`#10`, PR `#12`) | **Parcial** | [`vocab.ts`](../src/core/vocab.ts), [`ui/vocab.ts`](../src/ui/vocab.ts); seleção em qualquer texto e FSRS pendentes |
| Modalidade honesta (barco textual, escrita ≠ fala, ajuda = exposição) (`#1`, `#4` adendos) | **Feito** | [`desafios.ts`](../src/content/desafios.ts), [`validar-conteudo.ts`](../src/core/validar-conteudo.ts), `validar-conteudo.test.ts › bloqueia desafio de escuta sem .mp3 real e aprova quando todos os .mp3 existem` |
| Validador de quests/cidades/custos/orçamento no `check` (`#14`, `#16`) | **Feito** | [`validar-conteudo.ts`](../src/core/validar-conteudo.ts), [`validar-entrega.mjs`](../scripts/validar-entrega.mjs), [`peso.mjs`](../scripts/peso.mjs) |
| 6–7 opções e motor de storylets sem hardcoding (`#1`, `#4` adendos, `#14`) | **Pendente** | `src/core/game.ts` ainda tem `lostItemStep`/`reunionStep` hardcoded (Lena/barco); provar em ≥ 2 histórias |
| Profissões como ações reais e viagem por pista (`#1`, `#4`) | **Parcial** | Skills em [`rpg.ts`](../src/content/rpg.ts) e trem em [`world.ts`](../src/core/world.ts); ações e motivo narrativo pendentes |
| NPCs úteis fora de missão + base canônica + FAQ (`#7`) | **Pendente** | [`npc-knowledge.md`](contratos/npc-knowledge.md) · backlog `#7` |
| Cidade portável, densidade 12–16 NPCs e 30–60 FPS mobile (`#8`) | **Parcial** | Esboço [`strasbourg.ts`](../src/content/strasbourg.ts); pacote completo e benchmark 4/8/12 pendentes em `#8` |
| Agenda viva (3/dia + arco semanal) e inventário com procedência (`#4` adendos) | **Pendente** | [`agenda-recompensas.md`](contratos/agenda-recompensas.md) (backlog #4, após motor de storylets) |
| Áudio pré-gravado sem API paga em runtime (`#14`, `jogo-vozes`) | **Parcial** | Zero API paga em `src/`; `public/voz/` tem 1/124 clipes do mundo (105 no manifesto) (`hug-zjgggl.mp3`); auditar legado `idiomas` |

## 4. Próximas entregas jogáveis (ordem)
1. **Motor de storylets e consequências (#1, #2, #12):** tirar `lostItemStep`/`reunionStep` do core e provar com ≥ 2 histórias distintas em Freiburg + diário básico.
2. **Rede de conhecimento de NPCs e guia/FAQ (`#7`, #5):** base canônica multilíngue consultada por moradores e guia, gravando pistas no diário (fallback determinístico).
3. **Pacote de cidade e viagem por pista Freiburg ↔ Strasbourg (`#8`, #4, #9):** tornar Strasbourg recorte jogável com motivo narrativo e medir 4/8/12 NPCs animados no celular (≥ 30 FPS).
4. **Agenda viva e inventário autobiográfico (#6, #7):** 3 novidades/dia + arco semanal (simulação 30 dias sem repetição) e itens com procedência/efeito funcional.

## 5. Prestação de contas dos agentes
- Todo PR/entrega cita **qual princípio/contrato aplicou + evidência observável** (comando, teste, número ou percurso — nunca só "li o texto").
- **Prova no jogo:** listar no resumo o que exige validação humana no preview (teste "fluente jogaria?", FPS 4/8/12 no celular, diversão, ergonomia e arte).
- Check verde → merge na `main` → produção automática (decisão do Caio, 06/12/2026; `AGENTS.md`). Sem vault local, atualizar [`docs/vault-patch.md`](vault-patch.md) sem alegar sincronizado.

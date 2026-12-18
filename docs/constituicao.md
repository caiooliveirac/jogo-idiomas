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
Base verificável aqui: `main` (`d31fd87` / PR `#12` e `4c204dc`), mandato `#14` (com adendos pós-fechamento da `#4`) e testes de mission/21 revisados na #44. Comentários externos do GitHub, vault `~/Idiomas/Idiomas` e legado `idiomas` são inacessíveis neste servidor.

| Requisito / Origem | Status | Artefato / Quest / Teste / Issue |
|---|---|---|
| Escolha dupla, previsão antes / evidência depois, sem bloqueio CEFR (`#1`, PR `#12`) | **Feito** | [`pedagogia.ts`](../src/core/pedagogia.ts), [`desafios.ts`](../src/content/desafios.ts), `pedagogia.test.ts › percurso: dois desafios, previsão antes, evidência depois, vocabulário salvo` |
| Vocabulário único por idioma sem SRS paralelo (`#1`/`#10`, PR `#12`) | **Parcial** | [`src/core/vocab.ts`](../src/core/vocab.ts), [`src/ui/vocab.ts`](../src/ui/vocab.ts); seleção em qualquer texto e FSRS pendentes |
| Modalidade honesta (barco textual, escrita ≠ fala, ajuda = exposição) (`#1`, `#4` adendos) | **Feito** | [`desafios.ts`](../src/content/desafios.ts), [`validar-conteudo.ts`](../src/core/validar-conteudo.ts), `validar-conteudo.test.ts › bloqueia desafio de escuta sem .mp3 real e aprova quando todos os .mp3 existem` |
| Validador de quests/cidades/custos/orçamento no `check` (`#14`, `#16`) | **Feito** | [`validar-conteudo.ts`](../src/core/validar-conteudo.ts), [`validar-entrega.mjs`](../scripts/validar-entrega.mjs), [`peso.mjs`](../scripts/peso.mjs) |
| Escolha livre e motor de storylets (#1/#4/#21) | **Parcial** | #21 + #143/#144: 16 opções Freiburg, 4 Strasbourg, capítulos e storylets coexistem; barco/corrida legados no core |
| Profissões e viagem por pista (#1/#4) | **Parcial** | #44: avaliar, negociar, fabricar, investigar, ida/volta real; troca/transporte específicos pendentes |
| NPCs fora de missão + base canônica + FAQ (#7) | **Feito** | #44: 22 intenções, 13 perfis, diário persistente e encaminhamentos testados |
| Cidade portável, densidade 12–16 NPCs e 30–60 FPS mobile (#8) | **Parcial** | #21: portabilidade provada, 17/4 úteis; densidade e benchmark 4/8/12 pendentes |
| Agenda e inventário (#4) | **Parcial** | #44: procedência, receita e recado reais; agenda 30 dias e reparo do Schiffle pendentes |
| Áudio pré-gravado sem API paga em runtime (`#14`, `jogo-vozes`) | **Parcial** | Zero API paga em `src/`; `public/voz/` tem 1/784 clipes do mundo (manifesto atualizado) (`hug-zjgggl.mp3`); auditar legado `idiomas` |

## 4. Próximas entregas jogáveis (ordem)
1. **Revisão humana no preview:** #115 auditou escolha livre, diário, ida/volta, bis musical e save; aprovar #7.
2. **Agenda viva (#4):** 3 novidades/dia + arco semanal, simulação de 30 dias sem punição.
3. **Densidade e FPS (#8):** 12–16 úteis por cidade; medir 4/8/12 em aparelho real antes de Japão/China.
4. **Inventário legado (#19):** consultar `docs/inventario/` antes de qualquer reuso autorizado; retirar dívida do barco/corrida hardcoded.

## 5. Prestação de contas dos agentes
- Todo PR/entrega cita **qual princípio/contrato aplicou + evidência observável** (comando, teste, número ou percurso — nunca só "li o texto").
- **Prova no jogo:** listar no resumo o que exige validação humana no preview (teste "fluente jogaria?", FPS 4/8/12 no celular, diversão, ergonomia e arte).
- Check verde → merge na `main` → produção automática (decisão do Caio, 06/12/2026; `AGENTS.md`). Sem vault local, atualizar [`docs/vault-patch.md`](vault-patch.md) sem alegar sincronizado.

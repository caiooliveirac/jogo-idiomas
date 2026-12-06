# Patch do vault (`~/Idiomas/Idiomas`, só no Mac)

> Vault inacessível/não sincronizado. Reconcilie, rode `npm run peso` e remova os blocos copiados.

## `00-decisoes.md` (≤ 2,6 KB)
```markdown
- Núcleo pedagógico (#1, PR #12): missão por interesse ou habilidade; RPG ≠ proficiência; recompensa só por evidência; sem bloqueio CEFR → `docs/pedagogia.md`.
- Constituição e validador (05–06/12, #14/#16/#86): raiz `docs/constituicao.md` → 6 contratos, `AGENTS.md` (protocolo comum), `npm run validar` no `check`, check verde → produção automática.
- #21/#44 + main (#48/#76/#87–#102): 8/4 opções livres, bis do Théo (`estojo-ill`), elenco/casario/marcos/Fischerau 3D, memória única e diário.
```

## `inicio.md` (≤ 2 KB)
```markdown
- Constituição, matriz e roteador dos 6 contratos → `docs/constituicao.md` (carregar só o contrato pertinente).
- Núcleo pedagógico → `specs/pedagogia.md` · `docs/pedagogia.md`
```

## `01-pendentes.md` (≤ 3 KB) — o Caio decide jogando
```markdown
- Escala da rua: validar câmera no ombro e caminhada de 1,45 m/s no celular.
- P-26 Rigor no preview? Demonstração só na 1ª tentativa sem ajuda; ajuda/repetição = exposição; digitado ≠ fala.
- P-27 Fila única `vocab.ts`, SM-2 até auditar FSRS legado. Curva/teto diário?
- P-28 Ficha: RPG separado de 6 skills linguísticas + previsão. Nomes/ordem?
- P-29 Liberdade: meta de 6–7 opções simultâneas está boa? Quantas no primeiro pacote de Freiburg?
- P-30 Agenda: 3 novidades/dia (encontro, oportunidade, surpresa) + arco semanal; tamanho do bônus de assiduidade?
- P-31 Densidade: 12–16 NPCs úteis, 2–3 figurantes, 6–8 locais; piso 30 FPS mobile. Confirmar após medir 4/8/12 animados.
- P-32 Custo: autorizar roteador barato de intenção (#7) ou ficar só no determinístico?
- P-33 Pesquisa de design: agente com web e revisão independente por ideia nova?
- P-34 Japão/China: após densidade/FPS de Strasbourg (#8).
- P-35 Trem: retorno sem travar por saldo (regra 12); reembolso Henri (19,90 € uma vez), conferir equilíbrio no preview.
```

## `specs/pedagogia.md` (≤ 1,6 KB)
```markdown
# Spec — Núcleo pedagógico e validador
Missão por interesse/habilidade, RPG ≠ proficiência, vocabulário único, CEFR livre. Contratos: `docs/constituicao.md`, `docs/pedagogia.md`, `src/core/pedagogia.ts`, `src/core/validar-conteudo.ts`.
Regras: previsão antes e evidência depois; ajuda/nova tentativa/conclusão = exposição (P-26); leitura ≠ escuta; escrita ≠ fala; A1/A2/B1 mudam suporte, não a cena; zero API paga em `src/`.
Aceite:
- `pedagogia.test.ts › percurso: dois desafios, previsão antes, evidência depois, vocabulário salvo`
- `game.test.ts › registra separado o que ouviu, entendeu e disse`
- `rpg.test.ts › a aventura em A2 dá XP, paga a Brezel, guarda o Schiffle e a amizade da Lena`
- `validar-conteudo.test.ts › aprova o conteúdo real (Freiburg, Strasbourg, QUESTS, RPG e public/voz/) e reporta telemetria`
```

## `handoffs/2026-12-06-codex-revisao-115.md` (≤ 1 KB)
```markdown
- Estado: #115 revisa a árvore da #114; main 0a94c9d é ancestral real da branch local (sem push/deploy).
- Mudou: escala de Lena 1,65 m/coluna, ruas largas, Bächle/Fischerau, protocolo; memória única do Théo, áudio, save v3, robô e rotas.
- Verificação: matriz 384 percursos, 12 cruzamentos NPC/estojo e gates em `docs/evidencias/issue-115/`; relatório `docs/evidencias/issue-21/revisao-merge-f7639a4.md`.
- Próximo: orquestrador preservar ancestralidade no candidato #46 e publicar preview para checagem jogável.
- Pendências: vault sem acesso de escrita; arte/animações, mudo, Guia/Diário, ergonomia e FPS em aparelho real.
```

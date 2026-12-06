# Patch do vault (`~/Idiomas/Idiomas`, só no Mac)

> Vault do Mac inacessível e não sincronizado. Reconcilie os blocos, rode `npm run peso` e remova os já copiados.

## `00-decisoes.md` (≤ 2,6 KB)
```markdown
- Núcleo pedagógico (#1, PR #12): missão por interesse ou habilidade; RPG ≠ proficiência; recompensa só por evidência; sem bloqueio CEFR → `docs/pedagogia.md`.
- Constituição e validador (05/12, #14/#16): raiz `docs/constituicao.md` → 6 contratos (`docs/pedagogia.md` + `docs/contratos/*.md`), `npm run validar` no `check`, `sem-merge` e publicação só após aprovação.
- #44: 8/4 opções livres, memória por NPC e diário; não repetir barco após save.
```

## `inicio.md` (≤ 2 KB)
```markdown
- Constituição raiz, 12 princípios, matriz `#1/#4/#7/#8/#12` e próximas entregas → `docs/constituicao.md`
- Contratos temáticos (carregar só o da tarefa) → `docs/pedagogia.md` · `docs/contratos/{narrativa-estado,npc-knowledge,mundo-cidade,agenda-recompensas,pipeline-conteudo}.md`
- Núcleo pedagógico → `specs/pedagogia.md` · `docs/pedagogia.md`
```

## `01-pendentes.md` (≤ 3 KB) — o Caio decide jogando
```markdown
- Escala da rua: validar câmera no ombro e caminhada de 1,45 m/s no celular.
- P-26 Evidência: 1 demonstrado só na 1ª tentativa sem ajuda; ajuda/nova tentativa = exposição; digitado ≠ fala. Rigor ok no preview?
- P-27 Revisão: fila única em `vocab.ts`, SM-2 reduzido até auditar FSRS do legado `idiomas`. Curva e teto diário?
- P-28 Ficha: "Personagem (nível, XP, profissão)" separado de "Idioma (6 skills)" + chips de previsão. Nomes e ordem?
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

## `handoffs/2026-12-06-3-revisao-merge.md` (≤ 1 KB)
```markdown
- #83: main c59713a já incorporada no squash t7; ancestralidade reconciliada.
- Robô: 36 percursos; turista: 48 execuções, zero regressão; escala e build verdes.
- Save v3: guardas de encomenda restaurados antes de carregar cidade; Théo com estilo único e bis preservado.
- Minimap completo e stats de meshes articulados/instanciados corrigidos; provas em docs/evidencias/issue-83/.
- Pendente: vault real não sincronizado; playtest humano no preview #46, ergonomia, FPS e fluência.
```

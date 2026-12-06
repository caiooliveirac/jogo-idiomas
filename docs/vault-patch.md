# Patch do vault (`~/Idiomas/Idiomas`)

> Sem vault. Reconcilie no Mac; rode `npm run peso`; remova blocos copiados.

## `00-decisoes.md` (≤ 2,6 KB)
```markdown
- Núcleo pedagógico (#1, PR #12): missão por interesse ou habilidade; RPG ≠ proficiência; recompensa só por evidência; sem bloqueio CEFR → `docs/pedagogia.md`.
- Constituição e validador (05/12, #14/#16): raiz `docs/constituicao.md` → 6 contratos (`docs/pedagogia.md` + `docs/contratos/*.md`), `npm run validar` no `check`, `sem-merge` e publicação só após aprovação.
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
- P-34 Japão/China: escolher cidades concretas só depois de Strasbourg provar o pacote (#8).
- P-35 Trem: retorno Strasbourg → Freiburg de cortesia só quando faltar saldo, para não prender o jogador (regra 12). Confirmar no preview.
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

## `handoffs/2026-12-06-2-bis-ill-main.md` (≤ 1 KB)
```markdown
- #48 (#74/#80): escala/3ª pessoa, #60 e #47/#71 conciliados; áudio para em resposta/encomenda; save v3 mantém pistas, bis, world/diary/orders.
- Prova: `docs/evidencias/issue-48/revisao-pos-merge.txt`.
- Preview: Strasbourg (estojo Ill, mudo, dedicatória, Henri), Freiburg (Hug).
```

## `handoffs/2026-12-06-1-encomendas.md` (≤ 1 KB)
```markdown
- #47 t3: 2 encomendas por dados; pista/ajuda/erro persistem; prêmio único; escuta: MP3 em só áudio; passagem de prática no replay sem saldo.
- Prova: `docs/evidencias/issue-47/verificacao.md`; escala no check.
```

## `handoffs/2026-12-06-codex-fabrica-descobertas.md` (≤ 1 KB)
```markdown
- Estado: #93/t4 (#113), revisado para mission/93; sem merge/deploy.
- Mudou: presença física, anti-palpite/gabarito, microfone, save v3/flags #46, Kornhaus ancorado à placa.
- Verificado: check/build/turista, QA UI de/fr, mutações CLI (`docs/evidencias/issue-113/`).
- Próximo: dono valida o preview; orquestrador integra à missão.
- Pendências: MP3 Fatia 2 (escuta 0), Web Speech sem nota de pronúncia, NPCs/storylets #46, SM-2→FSRS-6 (P-27).
```

# Patch do vault (`~/Idiomas/Idiomas`)

> Sem vault. Reconcilie no Mac, rode `npm run peso` e remova blocos copiados.

## `00-decisoes.md`
```markdown
- Núcleo (#1/#12): missão por interesse/habilidade; RPG ≠ proficiência; prêmio só por evidência; CEFR livre → `docs/pedagogia.md`.
- Constituição (05/12, #14/#16): `docs/constituicao.md` → 6 contratos (`docs/pedagogia.md` + `docs/contratos/*.md`), `npm run validar` no `check`, `sem-merge`/aprovação.
- #21 (#48/#137/#454): mundo não linear; 16/4 opções livres, memória por NPC, diário, guia e viagem por pista.
- #595 Viagem: estações ligam todas as cidades; grátis/instantânea, sem nível/dinheiro/passagem; espera = dica CEFR, exposição sem evidência.
```

## `inicio.md`
```markdown
- Constituição/roteador (6 contratos sob demanda) → `docs/constituicao.md`
- Pedagogia → `specs/pedagogia.md` · `docs/pedagogia.md`
```

## `01-pendentes.md`
```markdown
- Escala: validar câmera no ombro e passo 1,45 m/s no celular.
- P-26 Rigor: 1ª tentativa sem ajuda = demonstrado; ajuda/repetição = exposição; digitado ≠ fala?
- P-27 `vocab.ts` único, SM-2 até auditar FSRS. Curva/teto diário?
- P-28 Ficha: RPG vs 6 skills + previsão. Nomes/ordem?
- P-29 Liberdade: 6–7 opções simultâneas? Quantas no 1º pacote de Freiburg?
- P-30 Agenda: 3 novidades/dia + arco semanal; bônus de assiduidade?
- P-31 Densidade: 12–16 NPCs, 2–3 figurantes, 6–8 locais; piso 30 FPS mobile (medir 4/8/12).
- P-32 Custo: roteador barato de intenção (#7) ou só determinístico?
- P-33 Pesquisa: agente web + revisão independente por ideia?
- P-34 Japão/China: escolher cidades só após Strasbourg provar pacote (#8).
```

## `specs/pedagogia.md`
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

## `handoffs/2026-12-06-2-bis-ill-main.md`
```markdown
- #48 (#74/#80): escala/3ª pessoa, #60 e #47/#71 conciliados; áudio para em resposta/encomenda; save v3 mantém pistas, bis, world/diary/orders.
- Prova: `docs/evidencias/issue-48/revisao-pos-merge.txt`.
- Preview: Strasbourg (estojo Ill, mudo, dedicatória, Henri), Freiburg (Hug).
```

## `handoffs/2026-12-06-1-encomendas.md`
```markdown
- #47 t3: 2 encomendas por dados; pista/ajuda/erro persistem; prêmio único; escuta: MP3 em só áudio; passagem de prática no replay sem saldo.
- Prova: `docs/evidencias/issue-47/verificacao.md`; escala no check.
```

## `handoffs/2026-12-06-codex-revisao-descobertas.md`
```markdown
- Estado: #93/r2t6 (#136), main f64b515 incorporada por merge real; revisão local.
- Mudou: atalhos conciliados, rotas guiadas evitam moradores e a ronda inteira; gate de âncora reforçado.
- Verificado: check/build/turista e provas em docs/evidencias/issue-136/.
- Próximo: orquestrador integra em mission/93; dono confere preview do PR #119.
- Pendências: vault inacessível, julgamento visual/áudio real, NPCs #46 e FSRS-6.
```

## `specs/elos-e-conquistas.md`
```markdown
- Anti-repetição (#203): máx. 1×/dia real por par/cena; repetir volta após 1, 3, 7, 14 dias ou (outro dia) palavra-alvo nova; bloqueio = só exposição; nunca rebaixa; saves antigos válidos. `elos.test.ts › intervalo crescente: o ritual em 5 dias seguidos soma no máximo 3 vezes; em 8 dias não chega a Prata`
```

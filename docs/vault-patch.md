# Patch do vault (`~/Idiomas/Idiomas`)

> Sem vault. Reconcilie no Mac, rode `npm run peso` e remova blocos copiados. Reconciliar também [handoffs anteriores](evidencias/issue-773/handoffs-vault-anteriores.md).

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
- P-27 `src/core/vocab.ts` único, SM-2 até auditar FSRS. Curva/teto diário?
- P-28 Ficha: RPG vs 6 skills + previsão. Nomes/ordem?
- P-29 Liberdade: 6–7 opções simultâneas? Quantas no 1º pacote de Freiburg?
- P-30 Agenda: 3 novidades/dia + arco semanal; bônus de assiduidade?
- P-31 Densidade: 12–16 NPCs, 2–3 figurantes, 6–8 locais; piso 30 FPS mobile (medir 4/8/12).
- P-32 Custo: roteador barato de intenção (#7) ou só determinístico?
- P-33 Pesquisa: agente web + revisão independente por ideia?
- P-34 Japão/China: escolher cidades só após Strasbourg provar pacote (#8).
- #737 — validar quadro sob demanda: selo; 6 moradores ou 7 opções com exploração; restante sob pedido.
- #737 — validar folha de baixo (~60%), expansível, com morador à vista.
- #737 — validar 2–3 chips à vista no A1, sob 💡 no A2/B1; tocar envia como apoio, nunca domínio.
- #737 — validar letra persistente (100/112/125%), zoom e alvos de 44 px.
- #737 — validar ponte PT na cena: reformulação no idioma local, sem erro/domínio.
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

## `specs/elos-e-conquistas.md`
```markdown
- Anti-repetição (#203): máx. 1×/dia real por par/cena; repetir volta após 1, 3, 7, 14 dias ou (outro dia) palavra-alvo nova; bloqueio = só exposição; nunca rebaixa; saves antigos válidos. `elos.test.ts › intervalo crescente: o ritual em 5 dias seguidos soma no máximo 3 vezes; em 8 dias não chega a Prata`
```

## `handoffs/2026-12-08-codex-revisao-conversa-737.md`
```markdown
- Estado: revisão t5 da #737 (#773), vault indisponível.
- Mudou: teclado da cena, chips compactos, cópia assistida, ponte PT antes de casamento aproximado, paginação de pontos e régua numérica.
- Verificado: comandos e resultados em docs/evidencias/issue-773/.
- Próximo: integrar após check do orquestrador; validar ergonomia/teclado no celular real.
- Pendências: reconciliar as cinco decisões #737 acima no vault e verificar convivência com #718 quando integrada.
```

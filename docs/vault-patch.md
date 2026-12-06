# Patch do vault (`~/Idiomas/Idiomas`, só no Mac)

O vault não está no GitHub nem no magalu: nada abaixo foi escrito nele. No Mac, aplicar os blocos, rodar `npm run peso` no repo e apagar daqui o que entrou.

## `00-decisoes.md` (≤ 2,6 KB)
```markdown
- Núcleo pedagógico (#1): missão por interesse ou habilidade; RPG ≠ proficiência; recompensa pedagógica só por evidência; sem bloqueio por CEFR → `docs/pedagogia.md`.
- Direção do jogo (05/12, #14): 12 regras com status em `docs/direcao.md` (motor de situações, NPCs com conhecimento, agenda viva, cidade = pacote, nada pago em runtime).
- Mundo não linear integrado (#21/#25/#39/#26/#27/#28, #4, coord. #18): sem história linear; 8 opções de missão em Freiburg e 4 em Strasbourg por JSON (mais Passante para consulta) (`storylets.ts`), base canônica + Guia/FAQ flutuante + Diário (`conhecimento.ts`, `diario.ts`, `guia.ts`), ações reais de profissão (`profissoes.ts`), procedência de itens (`itemProvenance`), viagem motivada (`travelMotives`) e save `world`+`diary` sem repetir o barquinho mesmo interrompido (#44).
```

## `01-pendentes.md` (≤ 3 KB) — o Caio decide jogando
```markdown
- P-26 Evidência: 1 demonstrado só na 1ª tentativa sem ajuda; ajuda/nova tentativa = exposição; digitado ≠ fala. Rigor ok no preview?
- P-27 Revisão: fila única em `vocab.ts`, SM-2 reduzido até auditar o FSRS do app antigo. Curva e teto diário?
- P-28 Ficha: "Personagem (nível, XP, profissão)" separado de "Idioma (escuta, leitura, fala, escrita, gramática, vocabulário)" + chips de previsão. Nomes e ordem?
- P-29 Liberdade: 6–7 opções simultâneas é a meta certa? Quantas no MVP de Freiburg?
- P-30 Agenda: 3 novidades/dia (encontro, oportunidade, surpresa) + arco semanal; tamanho do bônus de assiduidade?
- P-31 Densidade por recorte: 12–16 NPCs úteis, 2–3 figurantes, 6–8 locais; render 6–8 NPCs próximos, piso 30 FPS no celular. Confirmar após medir 4/8/12.
- P-32 Custo: autorizar roteador barato de intenção (#7) ou ficar só no determinístico?
- P-33 Pesquisa de design: agente com web (Grok?) e revisão independente por ideia nova?
- P-34 Japão/China: escolher as cidades concretas só depois de Strasbourg provar o pacote e o FPS.
- P-35 Volta de trem: retorno Strasbourg → Freiburg de cortesia se faltar saldo (regra 12) + reembolso único de 19,90 € do Henri; conferir no preview. Reparo com vela pendente.
```

## `specs/pedagogia.md` (≤ 1,6 KB)
```markdown
# Spec — Núcleo pedagógico
Objetivo: escolher missão por interesse ou habilidade em atraso; XP de RPG separado da proficiência por idioma; vocabulário único; sem bloqueio por CEFR. Contrato: `docs/pedagogia.md`, `src/core/pedagogia.ts`, `src/content/desafios.ts`, `src/core/vocab.ts`.
Regras: previsão antes e evidência depois; ajuda/nova tentativa/conclusão não dão crédito (P-26); A1/A2/B1 mudam suporte, não a cena; perfil por idioma (P-28); sem SRS paralelo nem API paga.
Aceite:
- `pedagogia.test.ts › percurso: dois desafios, previsão antes, evidência depois, vocabulário salvo`
- `game.test.ts › registra separado o que ouviu, entendeu e disse`
- `rpg.test.ts › a aventura em A2 dá XP, paga a Brezel, guarda o Schiffle e a amizade da Lena`
```

## `inicio.md` (≤ 2 KB)
```markdown
- Regras de produto e próximas entregas → `docs/direcao.md`
- Núcleo pedagógico → `specs/pedagogia.md` · `docs/pedagogia.md`
```


## `handoffs/2026-12-06-1-revisao-mundo.md` (≤ 1 KB)
```markdown
- Estado: revisão #44 da mission/21, sem publicação.
- Mudou: rotas caminháveis/retomada da Lena, rede de conhecimento, reencontros em Strasbourg, gate integral JSON e escape de painéis.
- Verificado: testes headless + peso + build; evidências em docs/evidencias/issue-44/.
- Próximo: aprovar preview, reconciliar #14 (patch na evidência), agenda viva e medição mobile.
- Pendências: P-29/31/35, legado #19; copiar este trecho para o vault real.
```

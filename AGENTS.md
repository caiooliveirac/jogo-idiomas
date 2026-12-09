# Protocolo comum dos agentes (ChatGPT/Codex, Claude, Gemini, Grok, Mission)

Vale para qualquer agente, de qualquer projeto ou thread, que mexa neste repositório. `CLAUDE.md`, `GEMINI.md` e `GROK.md` só apontam para cá.

## 1. Fonte de verdade: o vault
- O vault Obsidian é o repo privado [`caiooliveirac/jogo-idiomas-vault`](https://github.com/caiooliveirac/jogo-idiomas-vault) (branch `main`, o Mac sincroniza). Memória de chat ou de agente **não** é fonte de verdade.
- Abrir: `inicio.md` (roteador) → só a spec da tarefa, `00-decisoes.md`, `01-pendentes.md` e o handoff mais recente. Leitura sem clonar:
  `gh api -H 'Accept: application/vnd.github.raw+json' "repos/caiooliveirac/jogo-idiomas-vault/contents/<nota>?ref=main"`
- Regras de produto: [`docs/constituicao.md`](docs/constituicao.md) e só o contrato pertinente. Arte e movimento: [`docs/oficina-visual.md`](docs/oficina-visual.md) e `specs/identidade-visual.md` no vault.

## 2. Trabalhar sem atropelar os outros
- **Zonas (07/12/2026, [`zonas.json`](zonas.json)).** O repositório é dividido em zonas: uma por cidade (`cidade:freiburg`, `cidade:kyoto`…), `motor` (src/core, render, ui, server), `comum` (o resto) e `livre` (arquivo novo de nome único: mp3, evidência). Missões de cidades diferentes rodam em paralelo; `motor` e `comum` são uma missão por vez. Missão de cidade:
  - cria arquivo com o nome da cidade: conteúdo `src/content/<cidade>-*.ts`, teste `src/**/<cidade>-*.test.ts`, elenco `src/content/<cidade>-elenco.ts`, itens `src/content/<cidade>-itens.ts`, teste da API `server/<cidade>-api.test.ts`, prompt do idioma `src/core/conversa/idiomas/<idioma>.ts`, vozes `public/voz/manifest/<cidade>.json`, régua `scripts/dados/regua/<idioma>.json`, matriz e notas `docs/curriculo/{matriz,leitura}-<idioma>.md`;
  - **não acrescenta bloco da cidade em arquivo compartilhado** (teste geral, lista de todos os moradores, catálogo global). Precisa de teste? Arquivo com o nome da cidade. Precisa de número? Derive do conteúdo, não escreva a soma à mão;
  - só mexe em motor ou comum se for indispensável, com a menor mudança e o motivo no PR. Conferir antes do PR: `npm run zonas -- --base origin/main --zona cidade:<id>` (sai 1 e diz o que ficou fora).
  - `public/voz/manifest.json` é gerado (fora do git): `npm run check`, `build`, `dev` e `test` juntam as partes por cidade.
- Uma tarefa por branch: `<agente>/<tema>` (ex.: `codex/lena-meshy`, `claude/padaria`, `gemini/kornhaus`, `grok/...`). Missões do Mission usam `mission/<n>` e `agente/<n>-...`.
- Não faça push em branch nem PR de outro agente. Precisa mudar algo de lá? Abra outro PR por cima da `main`.
- Antes de começar, confira PRs abertos (`gh pr list`) e o último handoff para não refazer o que outro agente já fez.
- Cena, missão ou capítulo novo: releia os "Ganchos" de `roteiro/enredo-freiburg.md` na hora de escolher e abra o PR em **rascunho antes de escrever**, com morador e gancho no título. É o que torna visível o trabalho em curso (em 06/12 duas frentes escreveram a carta do Joris ao mesmo tempo).
- **Repetiu 3 vezes → vira ferramenta.** Encanação que se repete (registrar missão, cena, item) é script em `scripts/`, não prompt. Missão nova: `npm run novo -- <slug> --npc <id>` cria o arquivo, registra na cidade e gera teste que falha até as falas estarem prontas.
- **Brief de entrada** (thread nova ou missão do Mission), no lugar de colar histórico: título · passos (3–5) · spec do vault · contrato · último handoff do mesmo tema · aceite por nome de teste. Nada de GDD inteiro nem conversa anterior.
- **Metas das cidades** (07/12): `npm run metas` mostra, por cidade, o que existe × a meta (prédios realistas, fachadas, kit, ruas, área, céu/luz/chão, enfeites, interiores, moradores, conversa livre, missões, Guia, desafios). A fila do Mission abre um lote por vez a partir de `dist/metas.json`; missão de meta para quando `npm run metas -- <cidade> --eixo <e> --minimo <n>` sai 0 e nunca refaz o que já existe.
- **Nenhum ganho fica preso a uma cidade** (Caio, 09/12/2026). Melhoria feita numa cidade (formato de dado, tipo de conteúdo, regra do motor) é do motor: o tipo e a lógica vão para `src/core/` ou para uma pasta com uma parte por cidade (como `src/content/data/conhecimento/<cidade>.json` e `src/content/conversa/<cidade>.ts`), e o que cada cidade precisa produzir vira **eixo em `src/core/metas.ts`** (medida contada do conteúdo + `como` apontando a cidade-modelo). A fila do Mission então abre os lotes nas outras cidades sozinha. PR que cria algo novo numa cidade só diz no corpo qual eixo cobre isso (ou por que não precisa).
- Decisão que o jogador sente não trava a entrega: vira linha em `01-pendentes.md` no vault com a proposta usada.
- Roteiro e narrativa: comece pelo `roteiro/inicio.md` do vault. Skills em `.claude/skills/` (qualquer IA lê o `SKILL.md`): `jogo-premissa` (premissa do herói e faíscas criativas; ler antes de criar), `jogo-ideias` (ideia nova, crivo, banco), `jogo-semana` (arco/semana jogável), `jogo-morador` (NPC e consequências), `jogo-playtest` (alguém jogou), `jogo-decidir` (pendências do Caio). Todo diálogo novo passa pela `jogo-aprender` e por `npm run lexico` (régua de aquisição; o check reprova nó novo fora dela); as palavras de um capítulo se escolhem pela `jogo-vocabulario` (`npm run lexico -- --mapa`). Antes de ler conteúdo inteiro: `npm run fatia -- <npc>` e `npm run consequencias`.
- **Conversa livre com moradores** (07/12): todo NPC que conversa passa pelo mesmo motor, skill `jogo-motor-npc`, que depende de `jogo-curso` (ids do currículo) e `jogo-morador` (quem é). Criar ou mudar morador que conversa = ficha no vault + `src/content/conversa/<cidade>.ts` + teste do motor.
- **Norte pedagógico:** em cidade com currículo (`src/content/curriculo/`), toda cena declara `curriculo: [ids]` e todo morador os assuntos que puxa; o check reprova cena sem norte ou que declara item sem usar a forma dele. Escolha os itens pela lição sugerida (`npm run curriculo -- <lang> --licoes`, skill `jogo-curso`).

## 3. Entregar = produção (decisão do Caio, 06/12/2026)
- Sem `sem-merge` e sem esperar aprovação: `npm run check` verde → merge na `main` (squash) → o magalu publica sozinho em até 2 min (`deploy/auto-publicar.sh`, timer `jogo-idiomas-deploy`). Commit que falha no check não sobe; a versão anterior continua no ar.
- Conflito com a `main`: rebase do seu branch e check de novo. Nunca force push na `main`.
- Conferir no ar: `curl -s https://idiomas.mnrs.com.br/jogo/healthz` deve devolver o SHA da `main`. Log do último build: `/var/www/jogo/.auto/ultimo.log` (magalu).
- Prova visual antes do merge, quando ajudar: preview em `idiomas.mnrs.com.br/jogo-preview/<nome>/` (ver `deploy/nginx-preview.conf`). Agente não abre navegador para julgar arte; o que dá para medir vira teste (ex.: `scripts/postura.mjs`).

## 4. Fechar a tarefa
1. PR com: regra/contrato aplicado + evidência observável (comandos, testes, números) + o que só o Caio julga jogando.
2. Handoff no vault: `handoffs/AAAA-MM-DD-<agente>-<tema>.md`, até 1 KB, cinco linhas (estado, o que mudou, verificado, próximo passo, pendências). Clone isolado, commit só desse arquivo, `git pull --rebase` e push na `main` do vault; confira o arquivo no GitHub. Atualize a linha "Último handoff" do `inicio.md` se a tarefa for de arte.
3. Sem acesso de escrita ao vault: escreva o conteúdo do handoff no PR e diga qual acesso faltou.

## 5. Limites que continuam
- `src/core/` sem DOM · `src/render/` three.js · `src/ui/` HTML · `src/content/` só dados · zero API paga em `src/`. Única exceção autorizada (Caio, 07/12): a conversa livre chama o Haiku 5.5 **só pelo servidor** (`server/`, serviço `jogo-conversa` no magalu, chave em `/etc/jogo-idiomas/conversa.env`, teto diário `CONVERSA_TETO_USD_DIA`); o navegador nunca vê a chave e o jogo conversa sem ela (motor local). Mesma regra para a voz dos moradores na conversa livre (Caio, 07/12/2026): ElevenLabs **só pelo servidor** (`ELEVENLABS_API_KEY` no mesmo arquivo, teto `VOZ_TETO_CARACTERES_DIA`, uma voz de nativo por morador em `server/vozes.ts`); sem chave ou sem crédito a conversa segue em texto, nunca com a voz do navegador.
- Asset novo: procedência e sha256 em `public/modelos/CREDITOS.md`. Gasto pago (Tripo, Meshy, ElevenLabs) só com conceito aprovado pelo Caio.
- `docs/missoes/` e `docs/evidencias/` são histórico, não regra.

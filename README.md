# RPG de idiomas

RPG single-player de exploração e aprendizado de idiomas. Primeira cidade: Freiburg (Münsterplatz, padaria da Frau Hug, Bächle).

- **Jogar:** https://idiomas.mnrs.com.br/ (a raiz leva a `/jogo/`; celular e desktop). O app antigo segue em `/antigo`.
- **Wiki/decisões:** vault Obsidian `~/Idiomas/Idiomas` (no Mac do Caio) — `00 Decisões travadas`, `01 Pendentes do Caio`, `handoffs/`.
- **Constituição raiz:** [`docs/constituicao.md`](docs/constituicao.md) — direção do produto, 12 princípios roteados para 6 contratos curtos (`docs/pedagogia.md` + `docs/contratos/*.md`), matriz `#1/#4/#7/#8/#12` e ordem das próximas entregas.
- **Pedagogia:** [`docs/pedagogia.md`](docs/pedagogia.md) — contrato de desafios, previsão/evidência, honestidade de modalidade e vocabulário único.
- **Vault fora do Mac:** [`docs/vault-patch.md`](docs/vault-patch.md) — patch pronto para copiar no Obsidian (não sincronizado automaticamente).
- `docs/missoes/` e `docs/evidencias/`: relatórios e logs dos agentes por issue (histórico, não regra).

```bash
npm install
npm run check     # tsc estrito + vitest + peso de contexto + validador de entrega
npm run validar   # valida quests, cidades, modalidades, áudio/custos, links e checklist
npm run build
npm run smoke     # Chromium headless, desktop + celular, robô até o fim
npm run video     # grava videos/desktop.webm e videos/celular.webm (só marcos visuais)
deploy/auto-publicar.sh # magalu publica a main sozinho a cada 2 min (AGENTS.md)
```

Estrutura: `src/core` (lógica pura), `src/render` (Three.js em terceira pessoa), `src/ui` (HTML), `src/content/<cidade>*.ts` (só dados), `public/voz` (mp3 pré-gravados + manifesto).

## Escala da rua

O [circuito caminhável](https://idiomas.mnrs.com.br/jogo/?calibracao=1) usa o mesmo personagem, movimento, câmera, fachada e colisores das cidades. A visita de calibração é independente do progresso do jogador.

- `src/content/escala.ts` reúne as medidas, os ajustes da câmera e as faixas aceitas. Cada unidade do mundo equivale a um metro. Uma cidade declara pavimentos com `floors` e habilita um vestíbulo com `entry` no lado voltado para a rua. As duas padarias usam essa entrada. Casas com porta fechada mantêm colisão na fachada.
- A referência física é um adulto de 1,74 m. O vão livre das padarias tem 1,04 × 2,12 m. Com raio de colisão de 0,36 m, o centro do jogador tem 0,32 m para alinhar a passagem. Na rua, o passo normal percorre 1,45 m/s. A perseguição usa 4,5 m/s.
- A perspectiva tem campo vertical de 54° e braço de câmera de 3,85 m em paisagem e 4,25 m em retrato. A faixa de 33–53% de altura em tela deixa espaço para ler a postura do adulto e ver a fachada acima dele. O teste mede o resultado projetado em movimento e em repouso, incluindo giro e aproximação da parede. Tolerâncias de apoio e continuidade distinguem o movimento esperado de patinação ou saltos.
- `npm run escala` imprime valores, limites e resultados. `npm run --silent escala -- --json` gera JSON puro. Ambos retornam erro em uma regressão. `npm run check` inclui o circuito e a build publica o [relatório desta versão](https://idiomas.mnrs.com.br/jogo/escala.json).
- A simulação roda a 30 Hz. Oclusão usa três pontos do corpo e volumes da arquitetura, mobília e vegetação. O valor de tela no painel interativo projeta a altura de referência. O relatório projeta os vértices do personagem animado. A avaliação de composição, contraste e fluidez em aparelho físico continua visual.

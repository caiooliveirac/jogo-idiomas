# Zonas do repositório

Missões em paralelo só não colidem na `main` se não mexerem nos mesmos arquivos. Em 07/12 colidiam o tempo todo: 86 entregas de cidade em um dia, das quais só 10 tocaram arquivo de outra cidade, mas 20 editaram a mesma linha de `turista.test.ts` (a soma de moradores de todas as cidades), 16 os contadores vizinhos de `validar-conteudo.test.ts`, e duas missões da mesma cidade (mapa + gente) corriam juntas. O resultado era PR final caindo por "base avançou", check vermelho depois de trazer a `main` e partes inteiras de IA só para reconciliar.

`npm run zonas` mostra em que zonas a sua branch mexe (diff contra `origin/main`); `npm run zonas -- --abertos` mostra também os PRs abertos de **qualquer origem** (fila do Mission, sessão do Claude, Castro, Copilot) e avisa quem divide a sua zona. Quem abre o PR primeiro (mesmo em rascunho) ocupa a zona.

| Zona | O que é | Quem mexe |
|---|---|---|
| `cidade:<cidade>` | tudo o que é só da cidade: `src/content/<cidade>*`, `conversa/<cidade>.ts`, `curriculo/<idioma da cidade>.ts`, `contagens/<cidade>.ts`, `multidao-<cidade>.ts`, `kyoto-licoes/`, estilo visual (`render/egito.ts`, `china.ts`, `japao.ts`), modelos `public/modelos/<cidade>-*` e os testes dela (inclusive `core/<cena>.test.ts` de uma cena da cidade) | **uma missão por cidade por vez**; cidades diferentes correm em paralelo |
| `motor-npc` | motor da conversa livre e da memória dos moradores (`core/conversa/` sem nome de cidade, `comportamento.ts`, `server/`) | missão própria, uma por vez |
| `motor` | `src/core`, `src/render`, `src/ui`, `scripts`, `package.json` | missão própria, uma por vez |
| `compartilhado` | registros lidos por todas as cidades: `elenco.ts`, `rpg.ts`, `world.ts`, `interiores.ts`, índices, `public/voz/manifest.json`, `CREDITOS.md`, `regua-base.json`, os testes de varredura | acrescentar a entrada da sua cidade no bloco dela, sem reordenar nem reformatar o resto |
| `gerado` | `docs/curriculo/matriz.md` (`npm run curriculo`) | só regenerar |

Regras:
- **Contagem é por cidade.** Moradores, caminhos do turista e figurantes conferidos pelos testes ficam em `src/content/contagens/<cidade>.ts`. Nunca escreva soma de várias cidades num teste. `npm run contagens` mostra medido × registrado; `npm run contagens -- <cidade> --gravar` atualiza só a sua cidade.
- **Missão de cidade não muda motor de passagem.** Se for inevitável, faça o mínimo e explique no PR; `npm run zonas` avisa.
- **A fila de metas abre uma missão por cidade** (`grupo` = cidade em `core/metas.ts`); o Mission Control não abre a segunda enquanto a primeira estiver aberta.
- **Pausar a fila:** criar `docs/fila-pausada.md` (o `metas.json` publicado sai sem itens). Apagar retoma.

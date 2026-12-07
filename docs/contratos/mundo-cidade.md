# Contrato — Mundo, Cidade como Pacote e Desempenho (`#8`)

Princípio **#9** (raiz: [`docs/constituicao.md`](../constituicao.md); implementação acompanhada na issue `#8`).

## 1. Cidade como pacote de conteúdo
- Cada cidade é um **pacote de conteúdo e identidade** (mapa, prédios, NPCs, falas, lexicon, desafios, rotinas, eventos e áudio), nunca um novo motor.
- **Ordem obrigatória de expansão:**
  1. Consolidar **Freiburg**;
  2. Evoluir **Strasbourg** de esboço para prova completa de portabilidade (outro idioma, mapa, NPCs e cultura na mesma engine);
  3. Só depois escolher as cidades concretas de **Japão e China** (P-34).
- **Idiomas:** trabalhar dentro dos **25 idiomas existentes**, sem expandir a lista agora.
- Assets devem ser modulares e reutilizáveis, preservando geografia, arquitetura, escrita e cultura próprias de cada cidade.
- **Viagem (#595):** toda estação liga a todas as cidades; grátis e instantânea, sem nível/dinheiro/passagem; a espera técnica mostra dica CEFR (exposição, sem evidência).

## 2. Densidade antes de área
- Priorizar recortes vivos e densos em vez de mapas vazios gigantes.
- **Metas iniciais de referência por recorte** (orientação, não teto universal — confirmar em P-31):
  - **12–16** moradores úteis (com interação/serviço/conhecimento);
  - **2–3** figurantes de ambientação;
  - **6–8** locais funcionais nomeados.
- `npm run validar` reporta automaticamente a telemetria atual por cidade contra essas metas (sem falhar no MVP atual).

## 3. Orçamento de render e prova empírica
- **Piso mobile:** 30 FPS estáveis no celular; **alvo:** 60 FPS.
- **Medição empírica obrigatória** antes de travar densidade final: testar **4, 8 e 12 NPCs animados** em aparelho real (ou registrar explicitamente quando medido em WebGL por software).
- **Arquitetura de cena:** interiores segregados, carregamento regional, culling e LOD conforme a necessidade — **nunca renderizar a cidade inteira de uma vez**.

Para arte e movimento, seguir o [ciclo de produção e seu ponto de retomada](../oficina-visual.md). Ele vale para reparos na cidade atual e para as próximas cidades.

## Verificação
- Estática (`npm run validar`): estações, âncoras caminháveis, NPCs alcançáveis, idioma coerente e telemetria de densidade em [`src/core/validar-conteudo.ts`](../../src/core/validar-conteudo.ts) (`validar-conteudo.test.ts › bloqueia âncora ou NPC posicionados dentro de prédio`).
- Prova no jogo: benchmark 4/8/12 NPCs e fluidez em celular no preview.

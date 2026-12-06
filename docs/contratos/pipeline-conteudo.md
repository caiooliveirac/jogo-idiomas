# Contrato — Pipeline de Conteúdo, Custos e Qualidade

Princípios **#8, #10 e #11** (raiz: [`docs/constituicao.md`](../constituicao.md)).

## 1. Pesquisa de design antes de invenção (Princípio #8)
- Extrair padrões comprovados (Ragnarok, Tibia, Pokémon, Animal Crossing, Stardew Valley e Duolingo/Busuu/Babbel/LingQ) no formato **mecanismo → ação → aprendizagem → alternativa**.
- Checar fontes, licenças e compatibilidade; **nunca copiar** nomes, assets ou histórias. Usar pesquisa web real e crítica independente quando agregarem valor (P-33).
- **Teste criativo obrigatório:** *"uma pessoa fluente no idioma ainda teria vontade de jogar?"* Se não, refazer a proposta — nunca mascarar com XP.

## 2. IA offline e custos conscientes (Princípio #10)
- Preservar MVP aprovado e acervo antigo. **Antes de gastar novamente**, inventariar áudios ElevenLabs e narrativas Fable já pagos no legado `idiomas` (Mac/magalu).
- Transformar diálogo estático em atividade; nunca transplantar o motor antigo.
- **Zero chamada paga em runtime:** `src/` não pode conter chamadas/URLs de APIs pagas; credenciais ficam só no servidor; nenhuma geração paga sem autorização.
- Criar conteúdo em lotes (catálogo + fixtures + `npm run validar`); modelos de fronteira para criação difícil, proporcionais no resto; testes baratos, sem trabalho redundante; registrar tempo/custo quando disponível.

## 3. Qualidade, revisão e autonomia (Princípio #11)
- **Testes automatizados por padrão:** alcançabilidade, persistência, alternativas, evidências pedagógicas, desempenho, pureza e orçamento (`npm run check && npm run build`).
- **Julgamento humano nos marcos:** vídeo/capturas só em marcos visuais humanos (nunca em todo PR); sem abrir navegador no servidor para "olhar tela". O dono julga diversão, arte e ergonomia no preview; longe da tela, avançar sistemas e conteúdo testáveis.
- **Entrega real:** doc, contrato ou teste isolado **não** é entrega jogável — exigir integração e efeito observável.
- **Governança:** respeitar `sem-merge` e publicação deliberada (`jogo-publicar` só após aprovação); registrar decisões no Obsidian (ou [`docs/vault-patch.md`](../vault-patch.md)) e Claude Mem.

## Verificação
- `npm run validar` garante zero API paga em `src/` (`validar-conteudo.test.ts › fronteira: src/content/ é puro (sem DOM/rede) e nenhum arquivo em src/ chama APIs pagas`).

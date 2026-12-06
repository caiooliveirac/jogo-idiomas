# Contrato — Narrativa, Estado e Anti-travamento

Princípios **#1, #2 e #12** (raiz: [`docs/constituicao.md`](../constituicao.md)).

## 1. Liberdade real (Princípio #1)
- O jogador escolhe uma atividade por **interesse na história** ou para **fortalecer uma habilidade linguística em atraso**.
- **Alvo:** 6–7 opções significativas simultâneas no recorte jogável, sem história obrigatória nem detonado único (barco e padaria são exemplos, não trilho fixo).
- A mesma competência linguística pode ser praticada em aventuras, profissões, amizades, investigação, comércio e atividades temporárias.
- Nunca medir sucesso pelo número bruto de diálogos ou tarefas completadas.

## 2. Motor de situações e consequências (Princípio #2)
- **IA cria/critica offline; motor determinístico executa:** storylets e conteúdo entram como dados estruturados; o motor valida condições, ações, estados, efeitos, disponibilidade, rotas alternativas, falhas recuperáveis e persistência.
- **Memória real de NPCs:** ser gentil, recusar, ajudar ou negociar muda afinidade, acesso, preços e acontecimentos posteriores — não apenas uma frase cosmética.
- **Zero hardcoding de personagem no motor:** `src/core/game.ts` ainda tem `lostItemStep`/`reunionStep` específicos de Lena/barco (dívida explícita). A primeira entrega deste contrato precisa provar **≥ 2 histórias distintas** reutilizando o mesmo mecanismo de situações sem `if` para Lena, Hug ou barco.

## 3. Jogador nunca fica preso (Princípio #12)
- Toda cena/nó nos três níveis (A1/A2/B1) precisa ter:
  - mesmos IDs de nós em A1/A2/B1;
  - pelo menos uma saída alcançável sem skill obrigatória (`ok && !info && !skill` incondicional ou par complementar `flag` + `!flag`, levando a encerramento sem ciclo fechado);
  - reformulação amigável (`reply` não vazio) em toda escolha `ok: false`;
  - flags usadas em `if` sempre com produtor potencialmente alcançável (sem condição órfã).
- Rotas alternativas, dicas graduais, diário ligado a pistas/pessoas/locais (pendente), save versionado e tolerância a rede intermitente.

## Verificação
- Executável em `npm run validar`: [`src/core/validar-conteudo.ts`](../../src/core/validar-conteudo.ts).
- Provas automatizadas: `validar-conteudo.test.ts › bloqueia nó travado sem saída ou preso atrás de skill` e `validar-conteudo.test.ts › bloqueia flag órfã sem produtor em fala, escolha ou NPC`.

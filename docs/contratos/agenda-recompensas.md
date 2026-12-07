# Contrato — Profissões, Agenda Viva e Inventário

Princípios **#4, #6 e #7** (raiz: [`docs/constituicao.md`](../constituicao.md)).

## 1. Profissões como ações reais e viagem motivada (Princípio #4)
- Profissões, ferramentas, relações, conhecimento e bens abrem **ações concretas** no mundo: avaliar, fabricar, trocar, negociar, investigar e transportar — nunca apenas rótulos cosméticos ou uma linha de texto extra.
- **Viagem com motivo narrativo:** o jogador pega o trem porque surgiu uma pista, encomenda ou fornecedor em outra cidade, adaptando o idioma em cada etapa. A viagem é grátis e instantânea (#595), sem nível/dinheiro/passagem.
- CEFR: ver [pedagogia](../pedagogia.md).

## 2. Agenda viva e retenção por curiosidade (Princípio #6)
- **Cadência inicial (P-30):** 3 novidades diárias distintas (**encontro**, **oportunidade profissional** e **surpresa urbana**), **arco semanal** e **eventos culturais/sazonais**.
- **Seleção determinística (conteúdo pré-escrito):** combina seed, calendário, estado do mundo, relações, interesses, lacunas de prática por idioma, revisões FSRS, histórico e **cooldown antirrepetição** (convidando para idioma subpraticado quando houver cidade/conteúdo).
- **Sem punição nem FOMO:** ausência nunca pune; streak jamais tranca conteúdo; eventos relevantes têm reprises ou rotas alternativas; bônus de assiduidade são pequenos e comemorativos.
- **Progressões separadas:** conquistas narrativas mudam o mundo; XP geral abre projetos; profissão libera ações; **presença nunca concede proficiência linguística**.

## 3. Inventário autobiográfico e recompensas funcionais (Princípio #7)
- Todo item relevante carrega **procedência** (cidade, NPC, história ou evento), **utilidade**, pistas ou valor de coleção — em vez de ser apenas moeda/XP.
- **Referência Pokémon (topologia e identidade):** cartas abrem investigações, ferramentas liberam ações, bicicleta amplia locomoção, trem grátis liga as cidades, embarcação abre rotas, skins dão identidade e coleções alimentam exposições.
- **Sem grind nem loot compulsivo:** todo item essencial precisa ter múltiplas rotas de obtenção e zero bloqueio por idioma.

## Verificação
- Estática (`npm run validar`): `bloqueadaPorNivel === false` e integridade de `RpgCatalog` (`validar-conteudo.test.ts › bloqueia quest com bloqueio por nível CEFR`).
- Entregas futuras de agenda devem simular ≥ 30 dias determinísticos sem repetição indevida.

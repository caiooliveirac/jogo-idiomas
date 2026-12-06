# Contrato — NPCs Úteis e Rede de Conhecimento (`#7`)

Princípio **#5** (raiz: [`docs/constituicao.md`](../constituicao.md); implementação acompanhada na issue `#7`).

## 1. Base canônica compartilhada
- Uma **única base canônica multilíngue** indexada por **intenção** e **aliases** por idioma (sem duplicar fatos soltos por personagem).
- O **guia/FAQ flutuante** e os **NPCs da cidade** consultam exatamente a mesma fonte de verdade, evitando contradições de preço, endereço, horário ou pista.

## 2. Regras de filtro, voz e encaminhamento
- Cada morador responde apenas ao que cabe em seu recorte de **conhecimento, profissão, relações, localização e estado atual do mundo** (flags/eventos).
- **Estilo e voz próprios:** o mesmo fato canônico é expresso no tom e registro (A1/A2/B1) de cada NPC.
- **Encaminhamento honesto:** quando não sabe, o NPC admite que não sabe e encaminha para quem sabe (morador, placa ou local) — **nunca inventar informação**.

## 3. Descoberta espontânea e diário
- NPCs precisam ser **úteis mesmo fora de missão**: perguntas espontâneas sobre locais, pessoas, profissões ou rumores podem revelar pistas, descontos, contatos ou novas oportunidades.
- Fatos e encaminhamentos relevantes gravam entradas estruturadas no **diário**, ligadas a pessoas, objetos e locais, garantindo que o jogador nunca se perca (Princípio #12).

## 4. Roteamento e custos
- **Fallback determinístico por padrão:** normalização + intenção + aliases + regras de estado com custo zero em runtime.
- Um eventual modelo barato de roteamento de intenção só entra com **autorização explícita do dono (P-32)**, rodando exclusivamente no servidor (nunca com chave no cliente nem geração livre de fatos).

## Verificação
- Conteúdo da base permanece puro em `src/content/` (`npm run validar` bloqueia APIs pagas e DOM em `src/`).
- Entrega `#7` só é considerada jogável com testes de intenção/encaminhamento/não-invenção integrados à UI do guia + NPCs e checagem de diário.

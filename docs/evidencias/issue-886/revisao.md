# Revisão adversarial dos oito fios de Kyoto — #886 t2 / #894

Base: fc90860d (entrega t1). Contratos: pedagogia, narrativa/estado e pacote de cidade; régua jogo-aprender. Vault privado e GitHub indisponíveis por desenho do ambiente; usei o dossiê e os contratos locais. Sem navegador, áudio pago ou deploy.

## Achados e correções

- **Naoko A2:** `食べたあと、一日三回薬を飲みます。` casava a resposta certa, mas era trecho da opção visível (normalização ignora pontuação); a evidência não era autoral. Substituída por `食後に一日三回、薬を飲みます。`. Não afrouxei a regra de produção.
- **Pares mínimos:** antes da correção, 11/18 casos nó × nível falhavam no primeiro contraste introduzido: inverter funcionamento do ventilador, anunciar saída em vez de pedir, negar sintomas, trocar frequência da bula e negar hábitos saudáveis. Acrescentei contrastes de intenção como produções da opção errada em kana/kanji, incluindo frequências de 1 a 10 (exceto 3) e grafias arábicas na cena de Naoko. A reformulação agora serve também a quem diz o contraste, não apenas ao distrator visível.
- **Japonês:** luminária que “não se move” e “liga som” era pouco natural. Ventilador de mesa (扇風機, senpūki) preserva a forma-alvo 動かないんですが; eco de Sakura e objetivos atualizados. Nova glosa sincronizada com currículo, origem local jogo-kyoto. Licença do Sora é para sair um instante, não ir ao templo onde já está. Corrigido uso de 水で e a pergunta ambígua sobre o café antes de dormir.
- **Cânone:** ren:kanna marca empréstimo das plainas, não entrega posterior ao Haruto. Naoko continua vizinha que ajuda a ler a embalagem, não especialista de saúde; Mika continua amiga do Yamada e viajante. Café da Sakura em frente ao templo, Sora voluntário e Yamada zelador conferidos nas lições e Guia. Seis fios antigos, lições e mapa sem alterações em relação à main.
- **Currículo:** os 25 itens distintos can/gram/esc dos seis nós têm forma em opções corretas do jogador ou variantes nos três níveis; sete glosas sincronizadas (seis de t1 mais ventilador). A1 preserva Hepburn com mácrons, marcas de pontuação e sem kana/kanji no romaji; A2/B1 sem romaji delimitado.
- **Persistência:** 24 etapas, 24 rewardOnce, 8 gatilhos; três percursos intercalam os oito fios, salvam/restauram no meio e no fim, repetem cada etapa sem ganhar XP outra vez. O caderno tem os oito fios fechados e 24 etapas feitas; Naoko volta ao banheiro, Yamada/Mika aos capítulos de outro dia; fichas derivadas não engolem capítulos; robô fecha sem sequer visitar os nós dos fios.

## Evidência automatizada

- `src/core/kyoto-fios-8-revisao.test.ts`: 32 testes, 576 entradas válidas (6 nós × 3 níveis × 4 variantes × 4 terminações × 2 estados), além de distratores explícitos, frases fora do contexto, pares mínimos e variantes erradas, antes/depois do erro.
- Régua por nó: ren_shigoto, sora_shigoto, yamada_shigoto, sakura_genki, naoko_genki, mika_genki — todos “Nada a corrigir”. `npm run lexico -- --checar`: nós novos dentro da régua. `npm run curriculo -- --checar`: matriz em dia.
- Meta: 8/8 (exatamente kara, matsuri, michi, shiki, aji, omiyage, shigoto, genki), 18 moradores, 6 fichas autorais; todas as 12 derivadas preservadas.
- `npm run vozes` e `npm run curriculo` regenerados. Manifesto não significa clipes gravados; áudio disponível é o que já existe, sem geração paga.

## Limite residual do motor (backlog)

O casamento aproximado continua sem validação semântica geral de números em japonês. Reprodução em código, após as correções: `matchChoice('食後ですね。食べたあと、一日十二回飲みます。', GENKI.A1.naoko_genki.choices, 'ja')?.ok === true`. A lista local bloqueia as frequências usuais testadas, mas não pode garantir todas as paráfrases ou quantidades. Uma guarda geral em `src/core/casamento.ts` exige missão de motor, fora da zona cidade:kyoto, para corrigir o problema sem ampliar uma lista arbitrária. Não é evidência autoral válida, mas ainda pode avançar pela correspondência aproximada.

## Preview (a publicar pelo orquestrador)

Rota de referência: https://idiomas.mnrs.com.br/jogo-preview/mission-886/?cidade=kyoto&nivel=A1 (nome de preview a confirmar no orquestrador; A2/B1 pelo parâmetro).
1. Intercalar Ren e Sakura, depois Sora/Naoko; avaliar se os ecos cruzados soam naturais e se a licença e a leitura da embalagem fazem sentido.
2. Digitar uma variante em kana e uma resposta errada, verificar a reformulação e o caderno.
3. Voltar a Naoko, Yamada e Mika depois de fechar os fios; julgar fluidez, clareza das glosas e diversão.


## Verificação final

`npm run check && npm run build` concluído com exit 0: 288 arquivos de teste, 4938 testes verdes, 1 falha esperada e 1 skip já previstos pela suíte (4940 total). Build cliente e SSR concluídas; avisos não fatais do Vite (chunks, import dinâmico inefetivo e __dirname). Saídas resumidas em [verificação da issue #894](../issue-894/verificacao.txt).

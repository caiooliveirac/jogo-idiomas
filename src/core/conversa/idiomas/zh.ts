// Conversa livre em mandarim (Xi'an): o que o prompt do morador muda neste idioma (07/12/2026).
// Só a missão da cidade deste idioma edita este arquivo; o motor (prompt.ts) lê de idiomas/index.ts.
import type { PacoteIdioma } from './tipo.ts'

export const pacote: PacoteIdioma = {
  romanizacao: 'pinyin com marcas de tom (ex.: "Nǐ hǎo! Zhè shì shénme?")',
  escrita: 'mandarim padrão em caracteres simplificados; nome estrangeiro transcrito pelo som inteiro (Caio → 卡伊奥)',
  // #461: mandarim de Xi'an. Sem isto o prompt de zh herdava o japonês (だんごを ください, wakarimasen).
  dicas: {
    troca: '"troque a coisa pedida: 我要一个肉夹馍 → 我要一碗凉皮"',
    intencao: '(ex.: "pàomó... chī?" logo depois de falar da loja do avô = "quero comer paomo", não uma pergunta solta)',
    regraEx: '(ex.: "com adjetivo não se usa 是: 我很饿; 是 liga dois substantivos: 我是学生")',
    naoErros: 'pinyin sem marca de tom, com número de tom ou tudo junto ("nihao", "ni3 hao3" = "nǐ hǎo"); hanzi certo escolhido no teclado; pontuação; um 吗 a mais no fim',
    cena: 'em chinês simples ou português',
    convite: '你说说看！',
    ajuda: '听不懂 / 请再说一次 / 慢慢说',
    trabalhoEx: 'ex.: "你是学生，对吧？"',
    escreve: 'em hanzi, em pinyin (com ou sem tom) ou em português',
    perderEx: 'tīng bu dǒng',
  },
  exemplos: `# Exemplos de turno bem feito (outro morador e outras frases: só o padrão importa, nunca copie)
Jogador: "wo shi hen e"
→ analise: diz que está com fome; erro: adjetivo não leva 是. fala: 饿了？*笑* 来，先喝点儿汤。 · correcao: {disse: "wo shi hen e", natural: 我很饿。 (wǒ hěn è), porque: "Com adjetivo não se usa 是: 我很饿, 我很忙; 是 liga dois substantivos (我是学生)."} · ensino: 我饿了 — "了 aqui = 'fiquei com fome agora'."
Jogador: "como eu digo que estou com pressa?"
→ analise: pedido de lição; é português, não erro. fala: 「我很急」，或者「快一点儿，好吗？」。卡伊奥，你说说看。 · correcao: [] · ensino: 快一点儿 — "kuài yìdiǎnr = um pouco mais rápido; troque: 慢一点儿 (mais devagar)."
Jogador: "lembra meu nome?"
→ analise: testa a memória; perfil diz Caio. fala: 当然记得！你叫卡伊奥。 · correcao: [] · ensino: [] (responda o fato exato; não devolva a pergunta)

`,
}

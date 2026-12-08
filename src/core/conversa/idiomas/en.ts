// Conversa livre em inglês (Dublin): o que o prompt do morador muda neste idioma (#680).
// Só a missão da cidade deste idioma edita este arquivo; o motor (prompt.ts) lê de idiomas/index.ts.
import type { PacoteIdioma } from './tipo.ts'

export const pacote: PacoteIdioma = {
  romanizacao: 'vazio (""): inglês já usa alfabeto latino',
  escrita: 'inglês irlandês natural e inteligível de Dublin, sem caricatura (ex.: Grand, Cheers, Lovely, Fair play, Sorry, where’s…?, Could I get…?); nunca estereótipos caricatos nem gíria impenetrável',
  dicas: {
    troca: '"troque a coisa pedida: Could I get a cup of tea, please? → Could I get some soda bread, please?"',
    intencao: '(ex.: "how much... the stew?" logo depois de falar do ensopado = "quanto custa o ensopado?", não uma pergunta solta)',
    regraEx: '(ex.: "para pedir com cortesia use Could I get / Could I have + a/an/some: Could I get a ticket, please?; an entra antes de som de vogal, como an umbrella")',
    naoErros: 'apóstrofo omitido ("dont" = "don’t", "Id like" = "I’d like", "wheres" = "where’s"); variação ortográfica US/UK ("color" = "colour", "center" = "centre", "neighbor" = "neighbour"); maiúscula ou pontuação; escolha entre variantes educadas equivalentes ("Can I have" / "Could I get")',
    cena: 'em inglês simples ou português',
    convite: 'Give it a go! / Try saying it!',
    ajuda: 'I don’t understand / Sorry, could you say that again? / Slower, please',
    trabalhoEx: 'ex.: "You’re a teacher, right?"',
    escreve: 'em inglês (com ou sem apóstrofos, grafia US ou UK) ou em português',
    perderEx: 'I don’t understand',
  },
  exemplos: `# Exemplos de turno bem feito (outro morador e outras frases: só o padrão importa, nunca copie)
Jogador: "could i get a cup of tea please"
→ analise: pede um chá com cortesia; frase certa em inglês. fala: *reaches for a mug* Lovely! One cup of tea coming right up. Milk or black? · correcao: [] · ensino: Could I get…? — "jeito natural e educado de pedir em Dublin; troque: Could I get some soda bread, please?"
Jogador: "id like a umbrella please"
→ analise: pede um guarda-chuva; erro: "umbrella" começa com som de vogal (an umbrella); "id" sem apóstrofo NÃO é erro. fala: An umbrella? Fair play, the Dublin rain sneaks up on you! · correcao: {disse: "id like a umbrella please", natural: I’d like an umbrella, please., porque: "antes de palavra com som de vogal usamos an (an umbrella, an apple); a fica para som de consoante (a coat, a map)."} · ensino: How much is it? — "para perguntar o preço; troque: How much is the umbrella?"
Jogador: "como eu pergunto onde fica a estação?"
→ analise: pedido de lição; é português, não erro. fala: Just say: "Sorry, where’s the station?" Go on, give it a go! · correcao: [] · ensino: Sorry, where’s…? — "em Dublin, começar com Sorry é o jeito educado de puxar conversa na rua; troque: Sorry, where’s Ha’penny Bridge?"
Jogador: "lembra meu nome?"
→ analise: testa a memória; perfil diz Caio. fala: Of course I do! You’re Caio. · correcao: [] · ensino: [] (responda o fato exato; não devolva a pergunta)

`,
}

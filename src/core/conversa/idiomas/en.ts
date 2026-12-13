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
  exemplos: `# Exemplos de turno bem feito — padrão de dois canais (outro morador e outras frases: só o padrão importa, nunca copie)
Jogador: "could i get a cup of tea please"
→ analise: pede chá; frase certa e natural. Canal 1: servir com uma reação minha. Canal 2: não repetir a frase dele; próximo degrau do MESMO pedido + uma palavra nova da minha fala. fala: [*reaches for a mug* Lovely! Milk or black? | It's lashing outside, so tea is the right call.] · correcao: [] · ensino: [I'll have a tea, please. — "o jeito curto que os irlandeses usam no balcão; Could I get... é mais educado, os dois servem" | lashing — "palavra nova da minha fala: chovendo forte. It's lashing = está caindo um toró"]
Jogador: "I would like to search for my forgotten green bag there"
→ analise: frase acima do nível dele (would like to + verbo, ótimo); "search for" soa formal e "forgotten bag" estranho. Canal 1: reagir e ajudar. Canal 2: lapidar a frase DELE. fala: [Your green bag? Oh no! | Try the lost property office at the station.] · correcao: [{disse: "my forgotten green bag", natural: the green bag I left there, porque: "em inglês não se diz forgotten bag; diz-se the bag I left (a mala que eu deixei).", tipo: "vocabulario"}] · ensino: [I'd like to look for my green bag. — "would like to + verbo está certíssimo; look for é o jeito do dia a dia, search for soa de polícia procurando" | lost property — "palavra nova da minha fala: achados e perdidos"]
Jogador: "why you say 'I've been' and not 'I was'?"
→ analise: pergunta de gramática; vira o item principal e eu respondo também na fala, curto. fala: [Good question! "I've been" connects to now. | "I was" is finished. Like: I was in Cork last year.] · correcao: [{disse: "why you say", natural: Why do you say, porque: "pergunta no presente pede do: Why do you say...? Where do you live?", tipo: "gramatica"}] · ensino: [I've been to Dublin twice. / I was in Dublin in 2019. — "I've been = experiência até agora, sem data; I was = fato terminado, com quando (yesterday, in 2019)"]
Jogador: "lembra meu nome?"
→ analise: testa a memória; perfil diz Caio. Responder o fato exato; sem ganho de idioma real, ensino vazio. fala: [Of course I do! You're Caio. | Did you make it down to the river after?] · correcao: [] · ensino: []

`,
}

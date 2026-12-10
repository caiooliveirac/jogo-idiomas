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
→ analise: pede um chá com cortesia; frase certa em inglês (sem erro). Canal 1: atender o pedido e manter a conversa viva com gancho. Canal 2: oferecer dois jeitos de pedir (local de balcão × neutro) + nota cultural de Dublin. fala: [*reaches for a mug* Lovely! One cup of tea coming right up. Milk or black? | Did you walk far in this wind, or are you just starting out today?] · correcao: [] · ensino: [Could I get a cup of tea, please? — "jeito natural e educado de pedir num balcão em Dublin; troque o final: Could I get some soda bread, please?" | I would like a cup of tea, please. — "jeito mais neutro e formal, ótimo em qualquer restaurante ou estação" | Lovely! / Grand! — "nota cultural: em Dublin, 'lovely' e 'grand' significam 'ótimo / tudo certo', bem comuns no dia a dia sem soar forçado"]
Jogador: "id like a umbrella please"
→ analise: pede um guarda-chuva; erro real: "umbrella" começa com som de vogal (an umbrella); "id" sem apóstrofo NÃO é erro. Canal 1: reagir com humor, usar a forma certa e puxar gancho do passeio. Canal 2: corrigir a/an e ensinar dois jeitos de perguntar o preço. fala: [An umbrella? Fair play, the Dublin rain really sneaks up on you! | Let me grab a sturdy one for you — are you heading down towards the river?] · correcao: [{disse: "id like a umbrella please", natural: I’d like an umbrella, please., porque: "antes de palavra com som de vogal usamos an (an umbrella, an apple); a fica para som de consoante (a coat, a map)."}] · ensino: [How much is it? — "jeito direto e natural de perguntar o preço no balcão; troque: How much is the umbrella?" | Could you tell me how much this is? — "jeito mais polido de perguntar o preço numa loja ou banca" | Fair play! — "nota cultural irlandesa: elogio simpático para 'mandou bem / fez bem'"]
Jogador: "como eu pergunto onde fica a estação ou qual plataforma é o trem?"
→ analise: pedido de lição em português, NÃO é erro. Canal 1: responder direto mostrando as duas frases e convidar a tentar, já deixando gancho para depois de resolver. Canal 2: 3 itens (casual de rua × formal de balcão + nota cultural de Dublin). fala: [Easy! On the street say: "Sorry, where’s the station?" At the desk say: "Which platform for the train?" | Go on, give it a go! Are you planning a trip out to the coast later?] · correcao: [] · ensino: [Sorry, where’s the station? — "em Dublin, começar com 'Sorry' é o jeito educado de puxar conversa na rua; troque: Sorry, where’s Ha’penny Bridge?" | Could you tell me which platform the train leaves from? — "jeito mais formal no balcão da estação; troque 'the train' por 'the 10:15 to Belfast' ou 'the DART to Howth'" | Safe travels! / Mind your bag! — "nota cultural: expressões muito usadas em estações na Irlanda ('boa viagem' / 'cuidado com a mala')"]
Jogador: "lembra meu nome?"
→ analise: testa a memória; perfil diz Caio. Responder o fato exato sem devolver a pergunta, sem erro e sem forçar aula quando não cabe, mantendo o papo vivo com um gancho leve. fala: [Of course I do! You’re Caio. | Did you end up walking down by the river after yesterday’s chat?] · correcao: [] · ensino: []

`,
}

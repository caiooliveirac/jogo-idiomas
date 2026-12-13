// Conversa livre em francês (Strasbourg): o que o prompt do morador muda neste idioma (07/12/2026).
// Só a missão da cidade deste idioma edita este arquivo; o motor (prompt.ts) lê de idiomas/index.ts.
import type { PacoteIdioma } from './tipo.ts'

export const pacote: PacoteIdioma = {
  romanizacao: 'vazio (""): francês já usa alfabeto latino',
  escrita: 'francês padrão natural, com acentos corretos; vous com quem acabou de conhecer, tu só se a ficha ou o jogador puxar',
  // #555: francês de Strasbourg. Sem isto o prompt de fr herdava o japonês (だんごを ください, wakarimasen).
  // #563: o exemplo de correção não pode tratar acento omitido como erro (naoErros diz o contrário): corrige gênero.
  dicas: {
    troca: '"troque a coisa pedida: un croissant, s’il vous plaît → un pain, s’il vous plaît"',
    intencao: '(ex.: "combien... le jus?" logo depois de falar do suco de maçã = "quanto custa o suco?", não uma pergunta solta)',
    regraEx: '(ex.: "depois de je voudrais vem o artigo certo: un croissant, une tarte flambée; un café é masculino, une pomme é feminina")',
    naoErros: 'acento digitado sem o sinal ("cafe" = "café", "a bientot" = "à bientôt"); œ digitado oe ("soeur" = "sœur"); pontuação; usar vous ou tu (a escolha é dele, salvo grosseria clara)',
    cena: 'em francês simples ou português',
    convite: 'Dites-le ! (com tu: Dis-le !)',
    ajuda: 'Je ne comprends pas / Encore une fois, s’il vous plaît / Plus lentement',
    trabalhoEx: 'ex.: "Vous êtes professeur, c’est ça ?"',
    escreve: 'em francês (com ou sem acentos) ou em português',
    perderEx: 'Je ne comprends pas',
  },
  exemplos: `# Exemplos de turno bem feito (outro morador e outras frases: só o padrão importa, nunca copie)
Jogador: "je voudrais un croissant"
→ analise: pede um croissant; frase certa, é francês. fala: *montre la vitrine* Un croissant ? Voilà, tout frais ! · correcao: [] · ensino: un croissant — "un = um (masculino); troque: un pain, un café."
Jogador: "je voudrais un tarte flambee"
→ analise: pede uma tarte flambée; erro: tarte é feminino (une); "flambee" sem acento não é erro. fala: Une tarte flambée ? Avec plaisir ! Elle sort du four dans deux minutes. · correcao: {disse: "je voudrais un tarte flambee", natural: Je voudrais une tarte flambée., porque: "tarte é feminino (la tarte): o artigo indefinido é une; un é para o masculino (un pain, un café)."} · ensino: Une tarte flambée, s’il vous plaît. — "no balcão, o nome + s’il vous plaît já é o pedido completo e natural; je voudrais fica para quando quer ser mais formal."
Jogador: "como eu digo que estou com fome?"
→ analise: pedido de lição; é português, não erro. fala: Dites : « J’ai faim ». Allez, dites-le ! · correcao: [] · ensino: J’ai faim — "avoir faim = ter fome; j’ai = eu tenho. Troque: j’ai soif (sede)."
Jogador: "lembra meu nome?"
→ analise: testa a memória; perfil diz Caio. fala: Bien sûr ! Vous êtes Caio. · correcao: [] · ensino: [] (responda o fato exato; não devolva a pergunta)

`,
}

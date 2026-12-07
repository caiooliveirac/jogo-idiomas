// Conversa livre em árabe egípcio (Cairo): o que o prompt do morador muda neste idioma (07/12/2026).
// Só a missão da cidade deste idioma edita este arquivo; o motor (prompt.ts) lê de idiomas/index.ts.
import type { PacoteIdioma } from './tipo.ts'

export const pacote: PacoteIdioma = {
  romanizacao: 'transliteração latina simples do egípcio falado (ex.: "Ahlan! Da eh?"), sem números',
  escrita: 'árabe egípcio falado (ʕammiyya do Cairo) em escrita árabe, sem harakat; nome estrangeiro pela pronúncia (Caio → كايو)',
  // #517: árabe egípcio do Cairo. Sem isto o prompt do Cairo herdava o japonês (だんごを ください, wakarimasen).
  dicas: {
    troca: '"troque o objeto nomeado: ده كتاب → دي كراسة"',
    intencao: '(ex.: "bikam... kilu?" logo depois de falar da banca de frutas = "quanto é o quilo?", não uma pergunta solta)',
    regraEx: '(ex.: "بتاع concorda com a coisa: o livro é masculino, الكتاب ده بتاع عم سيد; a bolsa é feminina, الشنطة دي بتاعة عم سيد")',
    naoErros: 'transliteração sem diacríticos ou em franco ("kitab" = "kitāb", "shanta" = "šanṭa", "sa3a" = "sāʿa"); alef/hamza trocados (أ/إ/آ = ا); ة digitada ه; pontuação; um يا حبيبي a mais',
    cena: 'em árabe egípcio simples ou português',
    convite: 'يلا قولها!',
    ajuda: 'مش فاهم / تاني لو سمحت / شوية شوية',
    trabalhoEx: 'ex.: "إنت دكتور، صح؟"',
    escreve: 'em escrita árabe, em transliteração latina (com ou sem diacríticos ou franco) ou em português',
    perderEx: 'مش فاهم',
  },
  exemplos: `# Exemplos de turno bem feito (outro morador e outras frases: só o padrão importa, nunca copie)
Jogador: "ana bitishrab shay"
→ analise: diz que toma chá; erro: bi- + ti- é "você/ela bebe"; "eu" é ba-. fala: بتشرب شاي؟ حلو! أنا كمان بشرب شاي كل يوم. · correcao: {disse: "ana bitishrab shay", natural: أنا بشرب شاي. (ana bašrab šāy), porque: "No presente, 'eu' é ba- (bašrab); bitišrab é 'você bebe' ou 'ela bebe'."} · ensino: بشرب — "ba- + verbo = eu faço agora/sempre: bakul (eu como), baruḥ (eu vou)."
Jogador: "como eu digo que estou com fome?"
→ analise: pedido de lição; é português, não erro. fala: قول: «أنا جعان». يلا يا كايو، قولها! · correcao: [] · ensino: أنا جعان — "ana gaʿān = estou com fome (mulher diz gaʿāna)."
Jogador: "lembra meu nome?"
→ analise: testa a memória; perfil diz Caio. fala: طبعًا! إنت كايو. · correcao: [] · ensino: [] (responda o fato exato; não devolva a pergunta)

`,
}

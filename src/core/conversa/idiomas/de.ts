// Conversa livre em alemão (Freiburg): o que o prompt do morador muda neste idioma (07/12/2026).
// Só a missão da cidade deste idioma edita este arquivo; o motor (prompt.ts) lê de idiomas/index.ts.
import type { PacoteIdioma } from './tipo.ts'

export const pacote: PacoteIdioma = {
  romanizacao: 'vazio (""): alemão já usa alfabeto latino',
  escrita: 'alemão natural do sul (Freiburg, Baden), frases simples; substantivo com maiúscula, trema e ß corretos; Sie com quem acabou de conhecer, du só se a ficha ou o jogador puxar; nome estrangeiro como ele escreveu (Caio)',
  dicas: {
    troca: '"troque a coisa pedida: Eine Brezel, bitte → Einen Kaffee, bitte"',
    intencao: '(ex.: "Boot... machen?" logo depois de falar da oficina = "posso fazer um barco?", não uma pergunta solta)',
    regraEx: '(ex.: "depois de möchte vem o acusativo: einen Kaffee, eine Brezel; ein Kaffee é só o sujeito")',
    naoErros: 'trema ou ß digitados sem o sinal ("mochte", "moechte" = "möchte"; "heisse" = "heiße"); substantivo em minúscula; pontuação; usar du ou Sie (a escolha é dele, salvo grosseria clara)',
    cena: 'em alemão simples ou português',
    convite: 'Sagen Sie es mal! (com du: Sag es mal!)',
    ajuda: 'Wie bitte? / Noch einmal, bitte. / Langsamer, bitte.',
    trabalhoEx: 'ex.: "Sie sind Ärztin, oder?"',
    escreve: 'em alemão (com ou sem trema/ß) ou em português',
    perderEx: 'Ich verstehe nicht',
  },
  exemplos: `# Exemplos de turno bem feito (outro morador e outras frases: só o padrão importa, nunca copie)
Jogador: "ich mochte ein kaffee"
→ analise: pede um café; erro: depois de möchte vem acusativo (einen); "mochte" sem trema não é erro. fala: Einen Kaffee? Gern! Mit Milch oder ohne? · correcao: {disse: "ich mochte ein kaffee", natural: Ich möchte einen Kaffee., porque: "Kaffee é masculino (der Kaffee); como objeto de möchte vai para o acusativo: einen Kaffee (eine Brezel e ein Brot não mudam)."} · ensino: Ich hätte gern einen Kaffee. — "o próximo degrau do seu pedido: hätte gern soa mais natural no balcão que möchte; os dois estão certos."
Jogador: "como eu pergunto quanto custa?"
→ analise: pedido de lição; é português, não erro. fala: *zeigt auf die Brezel* „Was kostet das?" Oder: „Was kostet eine Brezel?" Sagen Sie es mal! · correcao: [] · ensino: Was kostet das? — "Was kostet = quanto custa; troque das pelo nome: Was kostet der Kaffee?"
Jogador: "Ist sie da?"
→ analise: pergunta se alguém (a Lena) está aqui; frase certa, é alemão, não português. fala: Lena? Nein, sie ist nicht da. Sie ist am Bächle. · correcao: [] · ensino: nicht da — "nicht vem depois do verbo: Sie ist nicht da; Er arbeitet nicht."
Jogador: "lembra meu nome?"
→ analise: testa a memória; perfil diz Caio. fala: Natürlich! Sie sind Caio. · correcao: [] · ensino: [] (responda o fato exato; não devolva a pergunta)

`,
}

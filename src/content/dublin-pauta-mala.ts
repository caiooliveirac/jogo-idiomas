// Conteúdo autoral da aula de Connolly. A ligação ao contrato PautaAula aguarda t1/t2 da #846.
// Não confundir as hipóteses de prática com os fatos da mala nem com as flags da árvore.
export const PAUTA_MALA = {
  nos: ['ciaran_mala', 'ciaran_etiqueta', 'ciaran_achados'],
  funcao: 'Oferecer ajuda com uma mala esquecida na estação, descrevê-la e decidir entre procurar o dono ou registrar nos Achados e Perdidos.',
  palavras: [
    'en.lex.suitcase', 'en.lex.green-bag', 'en.lex.luggage-tag', 'en.lex.receipt',
    'en.lex.owner', 'en.lex.lost-and-found', 'en.lex.platform', 'en.lex.timetable',
    'en.lex.train', 'en.lex.help-with', 'en.lex.left-behind', 'en.lex.collect-bag',
  ],
  gramatica: ['en.gram.can-could', 'en.gram.past-simple'],
  registros: [
    { frase: 'Can I help with the bag?', quando: 'Direto de balcão, cordial e breve.' },
    { frase: 'Could I help you find the owner?', quando: 'Mais delicado ao oferecer ajuda a um desconhecido.' },
    { frase: 'No bother, I can give you a hand with the suitcase.', quando: 'Informal e natural em Dublin, quando a outra pessoa já aceitou conversar.' },
  ],
  tentativa: {
    exemplo: 'I found a green bag on platform two.',
    reformulacao: 'I found a green bag. The train was from Belfast.',
    regra: 'Para contar o que já aconteceu, use found, left ou was, não find, leave ou is.',
    pedido: 'Agora conte de novo, incluindo o horário, sem copiar a frase.',
  },
  variacoes: [
    { cor: 'red', horario: '4:15', origem: 'Galway', plataforma: 'four' },
    { cor: 'blue', horario: '8:30', origem: 'Howth', plataforma: 'three' },
  ],
  depois: {
    assunto: 'Uma viagem de trem pela Irlanda: planejar a ida a Howth pelo DART, conferir horário e plataforma e lembrar de verificar a etiqueta.',
    pergunta: 'Which platform? What time is your train?',
    recapitulacao: 'Grand, so. You can describe a bag, read the tag and ask for the owner. Mind your own bag!',
  },
  itensCaderno: ['en.lex.luggage-tag', 'en.lex.receipt', 'en.lex.owner', 'en.lex.lost-and-found', 'en.lex.green-bag'],
  lembrancaMundo: {
    tipo: 'confirmado',
    texto: 'O viajante ajudou Ciarán com a mala verde de etiqueta E. D. do trem das 10:15 de Belfast e o recibo da Moore Street.',
    importancia: 3,
    privada: false,
  },
} as const

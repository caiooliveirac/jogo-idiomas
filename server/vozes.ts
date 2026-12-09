// Voz de cada morador na conversa livre: um voice_id estável da biblioteca da ElevenLabs por personagem,
// de falante nativo do idioma da cidade, distinto dentro da cidade e coerente com idade e persona.
// Os ids vêm de `creative_list_voices` (conector da ElevenLabs) ou do Caio, nunca de memória (skill jogo-vozes).
// Continuidade: quem já tem voz nos clipes roteirizados (`public/voz/manifest/_base.json`) usa a mesma aqui;
// o teste server/voz.test.ts confere. Escolha de 07/12/2026 feita pelos rótulos da biblioteca (idioma, sotaque,
// gênero, idade), sem ouvir: quem decide de ouvido é o Caio (P-47); trocar uma voz é trocar o id nesta tabela.
// Limites conhecidos da biblioteca: Kyoto usa japonês padrão (sem sotaque de Kansai); Xi'an, mandarim continental
// (sem sotaque de Shaanxi, e sem voz rotulada "idosa": Lǎo Zhōu e Yáng Āyí podem soar mais jovens); Cairo, só
// vozes com rótulo de árabe egípcio; Bastien usa narrador de uns 50 anos.

export interface VozMorador { id: string; nome: string }

/** cidade → morador → voz. */
export const VOZ_POR_MORADOR: Record<string, Record<string, VozMorador>> = {
  freiburg: {
    hug: { id: '2u6kiLUHZQyWv9FSjahn', nome: 'Bärbel, Seniorin mit warmer Stimme' }, // padeira, ~60 (a mesma dos clipes gravados)
    yilmaz: { id: 'otF9rqKzRHFgfwf6serQ', nome: 'Dana - Thoughtful and Interesting' }, // feirante, ~40 (a mesma dos clipes gravados)
    sommer: { id: 'coPfQIqaxowKv5u2s2bV', nome: 'Johanna – Warm, Clear & Professional Support' }, // relojoeira, meia-idade
    nico: { id: 'aTTiK3YzK3dXETpuDE2h', nome: 'Ben - Effortless and Casual' }, // rapaz do café
    seidel: { id: 'NkMe1eztMQReztnhYfeX', nome: 'Irene - Friendly and Approachable' }, // dona da Weinstube
    lenz: { id: '87AwpS6yC86wa2WglbsK', nome: 'Michael Danisch' }, // arquivista, mais velho
    lena: { id: 'N6qqKFFNwjlxdW6BXD71', nome: 'Lena (biblioteca, jovem, personagem animado)' }, // neta da Frau Hug (a mesma dos clipes gravados)
  },
  strasbourg: {
    roux: { id: 'd3AXX0BlgJHYFCuH9X88', nome: 'Emilie - Friendly podcast voice' }, // padeira
    lucie: { id: 'fBpCO0Kf0krKLYGOu65w', nome: 'Émilie - conseillère service client' }, // dona da winstub
    bastien: { id: 'fEtpdogpDkBrq53KdupV', nome: 'David - Professional Narrator' }, // ex-professor, mais velho
  },
  kyoto: {
    haruto: { id: '4oeIbMTUt5QeJy4ZX1FC', nome: 'Koichi – Deep Cinematic Japanese Voice' }, // carpinteiro, 46
    tanaka: { id: 'xE6NbKmUvY3BhBzNAYsV', nome: 'Chieko – Warm, Witty Grandma' }, // casa de chá, 72
    mei: { id: '0ptCJp0xgdabdcpVtCB5', nome: 'Yoko Honda - Soft, Kawaii, Feminine' }, // aprendiz, 19
    fumiko: { id: 'uJBDoOWkIMtQUmIa5jFV', nome: 'Hiromi - Warm Senior Narrator' }, // vizinha
    kazuo: { id: 'JOcmGzB8OFjY8MhjHHEf', nome: 'JUN(Japanese)' }, // senhorio, mais velho
    kosei: { id: '3XfTol6Yvbw47KM7ViuQ', nome: 'Masataka – Gentle Japanese Voice Actor' }, // monge
  },
  xian: {
    laoma: { id: 'YGeNjTKY1wBaKygyl4y8', nome: 'Gavin | Natural Mandarin Storyteller' }, // dono do restaurante, 58
    xiaoyun: { id: 'ByhETIclHirOlWnWKhHc', nome: 'ShanShan - Young, Energetic Female' }, // neta, 19
    laobai: { id: 'D9bZgM9Er0PhIxuW9Jqa', nome: 'Mandarin Luminous' }, // barraca de comida, ~55
    yangayi: { id: 'V3z1DARAbkkTVEx5lmEl', nome: 'Jill | Warm, Natural & Trustworthy' }, // artesã de sombras
    laozhou: { id: 'DowyQ68vDpgFYdWVGjc3', nome: 'Jason Chen - Deep, Magnetic and Calm' }, // aposentado da praça
    hejie: { id: '5eoK8NqMBsMdqUmImHNs', nome: 'Yating Lin - Relaxed & Spontaneous' }, // dona da farmácia
  },
  cairo: {
    sayyid: { id: 'Ux0xRkSKGf0cL4OB2Hds', nome: 'Mohamed Refaey - Real Egyptian Charisma' }, // dono da ahwa, 63
    salma: { id: 'NwMzeQCEU9Ecy3zXYTkV', nome: 'Asmaa - Natural & Engaging Egyptian' }, // jovem
    nadia: { id: 'UAemOXnchXgppLMPEdEe', nome: 'Walaa Sarhan' }, // banca de frutas
    karim: { id: 'B1W8tTuESCJzhOnd15nC', nome: 'Fekry | Egyptian Arabic' }, // conserta celulares
    hasan: { id: 'Y65Dz2XsznJl6gZHkXPi', nome: 'Sattar - Warm Egyptian explainer' }, // filho do Sayyid
    tarek: { id: 'Jez3JdhBInQTvlAvDOWR', nome: 'Moncellence pro' }, // farmacêutico veterano
  },  // Dublin: 08/12, os 6 primeiros via creative_list_voices. 09/12, os 8 da ficha autoral
  // (#836) saíram da biblioteca pública (rótulo Irish, prévia MP3 em storage.googleapis.com conferida
  // com HTTP 200). Sem chave no ambiente: ninguém ouviu. Quem decide de ouvido continua sendo o dono (P-47).
  dublin: {
    ciaran: { id: 'dT5SO0OPYGxTs2qJ5Cg2', nome: 'Sean - Irish Narrator (Dublin)' }, // Connolly Station, calmo e exato
    aoife: { id: 'HHgUYJWWgtxj4ev19y6l', nome: 'Sineád - Confident, Irish, warm' }, // pub, calorosa
    niamh: { id: 'SHER3iLFcTIavdtT5Lbx', nome: 'Kate - Friendly & Bubbly' }, // banca da Moore Street, falante
    maeve: { id: 'MiL1BpyB6cgn4Az2CPc8', nome: 'Ruth - Warm & Natural' }, // guia de manuscritos, didática
    orla: { id: 'VB4JW7V2WFSp1tEyWbj5', nome: 'Shauna' }, // loja da Arcade, contadora de histórias
    seamus: { id: 'Yg7BKOYPrU9JNQAHZV3V', nome: 'Jemmy | Gentle Irish Storyteller' }, // Merrion Square, calmo
    ronan: { id: '9TYDukkUVpJPDSIuv3ir', nome: 'Darren - Calm and Deep' }, // guarda do parque, calmo
    fiona: { id: '3b8fXc91YHS1i2DYAlBQ', nome: 'Laura - Natural & Grounded' }, // passeio com o Biscuit
    siobhan: { id: 'DbwWo4rVEd5NrejHYUnm', nome: 'Jessica Gallagher - Clear and Neutral' }, // guia da ponte
    declan: { id: 'eyuCA3LWMylRajljTeOo', nome: 'Gerry - Deep, Warm and Engaging' }, // fiddle, sessão
    padraig: { id: 'qwaVDEGNsBllYcZO1ZOJ', nome: 'Patrick - Engaging and Warm' }, // banca da Moore Street
    aisling: { id: 't6WJWTYTryhcQnrBHdCr', nome: 'Louisamay - Warm and Engaging' }, // canto na Grafton Street
    eoin: { id: 'B5jEZPqk2OJ2vkPw3wBM', nome: 'Cillian - Low, Calm and Authentic' }, // escritório, lacônico
    colin: { id: '73JgZZFYmivaO9TzZpzc', nome: 'Richie - Deep and Clear' }, // Irish Rail, quays
  },
}

/** Voz de quem ainda não tem uma própria, por idioma (f = feminina, m = masculina). */
export const VOZ_PADRAO: Record<string, { f: VozMorador; m: VozMorador }> = {
  de: { f: { id: 'zKHQdbB8oaQ7roNTiDTK', nome: 'Laura - Sharp and Professional' }, m: { id: 'vmVmHDKBkkCgbLVIOJRb', nome: 'Charlie Chatlin - Real & Casual' } },
  fr: { f: { id: '3C1zYzXNXNzrB66ON8rj', nome: 'Jade - Customer Service' }, m: { id: 'AfbuxQ9DVtS4azaxN1W7', nome: 'Léo - French Pro Voice Artist for Narration & More' } },
  ja: { f: { id: 'G3EZ8O36A0x9lmeOtr0f', nome: 'Kaori – Relatable & Friendly Japanese Voice' }, m: { id: 'GKDaBI8TKSBJVhsCLD6n', nome: 'Asahi - Japanese male' } },
  zh: { f: { id: 's2LjOZIlsH2Yu4p6MtAK', nome: 'Bobo - Warm, Friendly, Neutral' }, m: { id: 'R5E9sH7cGUEbuu7YE7K7', nome: 'Lucky Chan - Warm & Calm Customer Care' } },
  en: { f: { id: 'UwtFVYnvYG6hxAbc4I6T', nome: 'Louise - Neutral Irish - Sincere' }, m: { id: 'GFyWqnwcF2mv6dWlo3u1', nome: 'John - Irish Man' } },
  ar: { f: { id: 'YwQu4f7UeJh7h0uWMnEn', nome: 'Seham-Egyptian Women' }, m: { id: 'oOge1k8044i7H9hCreX6', nome: 'Mahmoud Soliman - Egyptian Story' } },
}

/** Voz do morador; sem voz própria, a padrão do idioma (árabe egípcio usa as de `ar`). */
export function vozDoMorador(cidade: string, npc: string, lang: string): string {
  const propria = VOZ_POR_MORADOR[cidade]?.[npc]?.id
  if (propria) return propria
  const padrao = VOZ_PADRAO[lang] ?? VOZ_PADRAO[lang === 'arz' ? 'ar' : lang]
  return padrao?.f.id ?? VOZ_POR_MORADOR.freiburg.hug.id
}

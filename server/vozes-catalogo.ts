// Catálogo canônico das vozes da conversa livre por voz (#673/#676): uma voz estável (voice_id) por morador
// das cidades jogáveis, para o TTS eleven_v4_turbo do servidor. Vive em server/ (zero provedor pago em src/).
//
// Regra de procedência: todo voice_id aqui saiu de um arquivo do repositório, nunca de memória:
//   - public/voz/manifest/_base.json (vozes dos clipes roteirizados já pagos: hug, yilmaz, lena, passant, kind);
//   - acervo/legado-idiomas/voz/vozes-candidatas.json (creative_list_voices do jogo antigo, 03–04/12/2026);
//   - acervo/legado-idiomas/manifesto.json (voice_id dos mp3 pagos do jogo antigo);
//   - server/vozes.ts (Dublin: 6 via creative_list_voices em 08/12/2026; 8 da ficha autoral em 09/12/2026,
//     rótulo Irish da biblioteca pública, prévia MP3 conferida, sem chave para auditar a API).
// Nada foi ouvido nem conferido ao vivo na API ao montar este arquivo (sem chave no ambiente de 07/12/2026):
// verificadaV4Turbo e ouvidaHumano começam false. `node scripts/vozes-conversa.mjs --auditar` confere na API
// e `--amostras` gera as amostras de audição (fora de public/voz/).

export const MODELO_TTS_CONVERSA = 'eleven_v4_turbo' as const

/** lang do jogo → language_code do TTS. O árabe egípcio (arz) vai como 'ar': o sotaque vem da voz, não do código. */
export const LANGUAGE_CODE_TTS: Record<string, string> = { de: 'de', fr: 'fr', ja: 'ja', zh: 'zh', en: 'en', arz: 'ar', ar: 'ar' }

/** Formato de voice_id da ElevenLabs (20 caracteres alfanuméricos). */
export const FORMATO_VOICE_ID = /^[A-Za-z0-9]{20}$/

export type FaixaEtaria = 'crianca' | 'jovem' | 'adulto' | 'maduro' | 'idoso'

export interface CandidataVoz {
  voiceId: string
  nome: string
  genero: 'f' | 'm'
  faixaEtaria: FaixaEtaria
  idiomaOriginal: string
  sotaque: string
  fonte: string
  observacao: string
  verificadaV4Turbo: boolean
  ouvidaHumano: boolean
  /** false enquanto o sotaque local (ex.: egípcio no Cairo) não foi conferido na API ou por ouvido. */
  sotaqueVerificado?: boolean
  /** true só quando o voice_id foi confirmado ao vivo em /v1/voices ou /v1/shared-voices. */
  verificadaApi?: boolean
}

export type StatusVoz = 'confirmada' | 'candidata_inicial' | 'aguardando_audicao_humana' | 'pendente_sotaque_local'

export interface RegistroVozNpc {
  cidade: string
  npc: string
  nomeNpc: string
  lang: string
  languageCodeTts: string
  modelo: 'eleven_v4_turbo'
  /** Voz em uso = candidatas[0].voiceId. */
  voiceId: string
  personaAlvo: string
  continuidadeClipe?: string
  fraseTeste: string
  fraseTestePt: string
  candidatas: CandidataVoz[]
  status: StatusVoz
  notas: string
  /** Pendência objetiva que o --auditar deve resolver ao vivo (ex.: voz compartilhada, sotaque não conferido). */
  pendencia?: string
}

// ---------- Vozes conhecidas (todas com procedência no repositório) ----------
type Base = Omit<CandidataVoz, 'observacao' | 'verificadaV4Turbo' | 'ouvidaHumano' | 'sotaqueVerificado' | 'verificadaApi'>
const BASE = 'public/voz/manifest/_base.json'
const CAND = 'acervo/legado-idiomas/voz/vozes-candidatas.json'
const MANI = 'acervo/legado-idiomas/manifesto.json'
const VOZES_SRV = 'server/vozes.ts'

const V = {
  // Alemão
  barbel: { voiceId: '2u6kiLUHZQyWv9FSjahn', nome: 'Bärbel, Seniorin mit warmer Stimme', genero: 'f', faixaEtaria: 'idoso', idiomaOriginal: 'de', sotaque: 'alemão (Alemanha)', fonte: `${BASE} (hug) · public/voz/hug-zjgggl.mp3` },
  lenaAtual: { voiceId: 'N6qqKFFNwjlxdW6BXD71', nome: '(biblioteca, jovem, personagem animado)', genero: 'f', faixaEtaria: 'crianca', idiomaOriginal: 'de', sotaque: 'alemão (não conferido)', fonte: `${BASE} (lena)` },
  ela: { voiceId: 'NE7AIW5DoJ7lUosXV2KR', nome: 'Ela', genero: 'f', faixaEtaria: 'jovem', idiomaOriginal: 'de', sotaque: 'alemão (Alemanha)', fonte: `${CAND} de.cast · ${MANI} (lena-hallo, pitch, mia-hoffmann)` },
  lucy: { voiceId: 'KXxZd16DiBqt82nbarJx', nome: 'Lucy', genero: 'f', faixaEtaria: 'jovem', idiomaOriginal: 'de', sotaque: 'alemão (Alemanha)', fonte: `${CAND} de.cast ("jovem, viva, conversa")` },
  dana: { voiceId: 'otF9rqKzRHFgfwf6serQ', nome: 'Dana', genero: 'f', faixaEtaria: 'adulto', idiomaOriginal: 'de', sotaque: 'alemão (Alemanha)', fonte: `${BASE} (yilmaz) · public/voz/yilmaz-*.mp3 · ${CAND} de.cast` },
  louisa: { voiceId: '1iF3vHdwHKuVKSPDK23Z', nome: 'Louisa', genero: 'f', faixaEtaria: 'maduro', idiomaOriginal: 'de', sotaque: 'alemão (Alemanha)', fonte: `${CAND} de.cast ("mais velha, calorosa") · ${MANI} (frau-keller, 13 clipes)` },
  leonie: { voiceId: 'uvysWDLbKpA4XvpD3GI6', nome: 'Leonie', genero: 'f', faixaEtaria: 'adulto', idiomaOriginal: 'de', sotaque: 'alemão (Alemanha)', fonte: `${CAND} de.candidates · ${MANI} (frau-hug no jogo antigo)` },
  laura: { voiceId: 'zKHQdbB8oaQ7roNTiDTK', nome: 'Laura', genero: 'f', faixaEtaria: 'adulto', idiomaOriginal: 'de', sotaque: 'alemão (Alemanha)', fonte: `${CAND} de.cast ("meia-idade, atendimento") · ${MANI} (frau-sommer)` },
  johanna: { voiceId: 'coPfQIqaxowKv5u2s2bV', nome: 'Johanna', genero: 'f', faixaEtaria: 'adulto', idiomaOriginal: 'de', sotaque: 'alemão (Alemanha)', fonte: `${CAND} de.cast ("calma, clara") · ${MANI} (dr-aydin)` },
  susi: { voiceId: 'v3V1d2rk6528UrLKRuy8', nome: 'Susi', genero: 'f', faixaEtaria: 'adulto', idiomaOriginal: 'de', sotaque: 'alemão (Alemanha)', fonte: `${CAND} de.cast ("melódica, calorosa")` },
  danaJovial: { voiceId: 'nF7t9cuYo0u3kuVI9q4B', nome: 'Dana (jovial)', genero: 'f', faixaEtaria: 'maduro', idiomaOriginal: 'de', sotaque: 'alemão (Alemanha)', fonte: `${CAND} de.cast ("madura, calorosa")` },
  david: { voiceId: 'kaGxVtjLwllv1bi2GFag', nome: 'David', genero: 'm', faixaEtaria: 'maduro', idiomaOriginal: 'de', sotaque: 'alemão (Alemanha)', fonte: `${CAND} de.cast ("maduro, grave, narrador") · ${MANI} (herr-brandt, 10 clipes)` },
  marc: { voiceId: 'gGjaVIGkCSfKUIBYtNT2', nome: 'Marc Weber', genero: 'm', faixaEtaria: 'adulto', idiomaOriginal: 'de', sotaque: 'alemão (Alemanha)', fonte: `${CAND} de.cast ("meia-idade, calmo, factual") · ${MANI}` },
  helmut: { voiceId: 'TUKJhQmz3RPYBNAgC5A1', nome: 'Helmut', genero: 'm', faixaEtaria: 'maduro', idiomaOriginal: 'de', sotaque: 'alemão (Alemanha)', fonte: `${CAND} de.candidates ("Warme, tiefe und vertrauenswürdige Stimme")` },
  ben: { voiceId: 'aTTiK3YzK3dXETpuDE2h', nome: 'Ben', genero: 'm', faixaEtaria: 'jovem', idiomaOriginal: 'de', sotaque: 'alemão (Alemanha)', fonte: `${CAND} de.cast ("jovem, animado") · ${MANI} (nico-brugger no jogo antigo)` },
  elias: { voiceId: '1h6gHcRvQugDNZgdAo9N', nome: 'Elias', genero: 'm', faixaEtaria: 'jovem', idiomaOriginal: 'de', sotaque: 'alemão (Alemanha)', fonte: `${CAND} de.cast ("jovem, suave")` },
  charlie: { voiceId: 'vmVmHDKBkkCgbLVIOJRb', nome: 'Charlie', genero: 'm', faixaEtaria: 'jovem', idiomaOriginal: 'de', sotaque: 'alemão (Alemanha)', fonte: `${CAND} de.cast ("casual, conversa de rua")` },
  // Francês (França; Jeanne Mance, franco-canadense, fica fora: ver VOZES_EVITADAS)
  emilie: { voiceId: 'd3AXX0BlgJHYFCuH9X88', nome: 'Emilie', genero: 'f', faixaEtaria: 'maduro', idiomaOriginal: 'fr', sotaque: 'francês (França, não conferido)', fonte: `${CAND} fr.cast ("meia-idade, quente", claire-roux no jogo antigo)` },
  anais: { voiceId: '5OnMHwgTFgvPVwE8jP6B', nome: 'Anaïs', genero: 'f', faixaEtaria: 'adulto', idiomaOriginal: 'fr', sotaque: 'francês (França)', fonte: `${CAND} fr.candidates ("Middle aged French female voice") · ${MANI} (mme-laurent)` },
  antoine: { voiceId: 'nbiTBaMRdSobTQJDzIWm', nome: 'Antoine', genero: 'm', faixaEtaria: 'adulto', idiomaOriginal: 'fr', sotaque: 'francês (França, não conferido)', fonte: `${CAND} fr.candidates ("male adult voice, composed and formal") · ${MANI} (theo-laurent)` },
  // Japonês
  otani: { voiceId: '3JDquces8E8bkmvbh6Bc', nome: 'Otani', genero: 'm', faixaEtaria: 'adulto', idiomaOriginal: 'ja', sotaque: 'japonês (padrão, não conferido)', fonte: `${CAND} ja.candidates ("Japanese narrative voice")` },
  sakura: { voiceId: 'RBnMinrYKeccY3vaUxlZ', nome: 'Sakura Suzuki', genero: 'f', faixaEtaria: 'adulto', idiomaOriginal: 'ja', sotaque: 'japonês (padrão, não conferido)', fonte: `${CAND} ja.candidates ("Japanese woman podcasts")` },
  kyoko: { voiceId: '4lOQ7A2l7HPuG7UIHiKA', nome: 'Kyoko', genero: 'f', faixaEtaria: 'jovem', idiomaOriginal: 'ja', sotaque: 'japonês (padrão, não conferido)', fonte: `${CAND} ja.candidates ("Calm and young Anime-friendly")` },
  // Mandarim
  evan: { voiceId: 'MI36FIkp9wRP7cpWKPTl', nome: 'Evan Zhao', genero: 'm', faixaEtaria: 'adulto', idiomaOriginal: 'zh', sotaque: 'mandarim (padrão)', fonte: `${CAND} zh.candidates ("calm and trustworthy Mandarin male")` },
  adam: { voiceId: 'hZTuv9Zqrq4yHYrEmF1r', nome: 'Adam Li', genero: 'm', faixaEtaria: 'maduro', idiomaOriginal: 'zh', sotaque: 'mandarim (padrão, não conferido)', fonte: `${CAND} zh.candidates ("略带低频质感")` },
  anna: { voiceId: '9lHjugDhwqoxA5MhX0az', nome: 'Anna Su', genero: 'f', faixaEtaria: 'jovem', idiomaOriginal: 'zh', sotaque: 'mandarim (padrão)', fonte: `${CAND} zh.candidates ("youthful and bright Chinese female")` },
  // Árabe (nenhuma marcada como egípcia na fonte)
  mazen: { voiceId: 'rPNcQ53R703tTmtue1AT', nome: 'Mazen Lawand', genero: 'm', faixaEtaria: 'adulto', idiomaOriginal: 'ar', sotaque: 'árabe (dialeto não declarado; não egípcio confirmado)', fonte: `${CAND} ar.candidates ("Arabic-English Bilingual Voice")` },
  hamid: { voiceId: 'A9ATTqUUQ6GHu0coCz8t', nome: 'Hamid', genero: 'm', faixaEtaria: 'jovem', idiomaOriginal: 'ar', sotaque: 'árabe (provável padrão/MSA de noticiário; não egípcio confirmado)', fonte: `${CAND} ar.candidates ("Young voice male, Perfect for news")` },
  echoaura: { voiceId: 'XTa3iQyMA6f1qrI4F6kZ', nome: 'EchoAura — The arabic Voice of Emotion & Clarity', genero: 'f', faixaEtaria: 'adulto', idiomaOriginal: 'ar', sotaque: 'árabe (dialeto não declarado; não egípcio confirmado)', fonte: `${CAND} ar.candidates ("Arabic warm expressive female voice")` },
  // Inglês (Irlanda / Dublin)
  seanDublin: { voiceId: 'dT5SO0OPYGxTs2qJ5Cg2', nome: 'Sean - Irish Narrator (Dublin)', genero: 'm', faixaEtaria: 'maduro', idiomaOriginal: 'en', sotaque: 'inglês (Irlanda, Dublin)', fonte: `${VOZES_SRV} (dublin.ciaran)` },
  sineadDublin: { voiceId: 'HHgUYJWWgtxj4ev19y6l', nome: 'Sineád - Confident, Irish, warm', genero: 'f', faixaEtaria: 'adulto', idiomaOriginal: 'en', sotaque: 'inglês (Irlanda)', fonte: `${VOZES_SRV} (dublin.aoife)` },
  kateDublin: { voiceId: 'SHER3iLFcTIavdtT5Lbx', nome: 'Kate - Friendly & Bubbly', genero: 'f', faixaEtaria: 'adulto', idiomaOriginal: 'en', sotaque: 'inglês (Irlanda)', fonte: `${VOZES_SRV} (dublin.niamh)` },
  ruthDublin: { voiceId: 'MiL1BpyB6cgn4Az2CPc8', nome: 'Ruth - Warm & Natural', genero: 'f', faixaEtaria: 'jovem', idiomaOriginal: 'en', sotaque: 'inglês (Irlanda)', fonte: `${VOZES_SRV} (dublin.maeve)` },
  shaunaDublin: { voiceId: 'VB4JW7V2WFSp1tEyWbj5', nome: 'Shauna', genero: 'f', faixaEtaria: 'adulto', idiomaOriginal: 'en', sotaque: 'inglês (Irlanda)', fonte: `${VOZES_SRV} (dublin.orla)` },
  jemmyDublin: { voiceId: 'Yg7BKOYPrU9JNQAHZV3V', nome: 'Jemmy | Gentle Irish Storyteller', genero: 'm', faixaEtaria: 'idoso', idiomaOriginal: 'en', sotaque: 'inglês (Irlanda)', fonte: `${VOZES_SRV} (dublin.seamus)` },
  darrenDublin: { voiceId: '9TYDukkUVpJPDSIuv3ir', nome: 'Darren - Calm and Deep', genero: 'm', faixaEtaria: 'maduro', idiomaOriginal: 'en', sotaque: 'inglês (Irlanda)', fonte: `${VOZES_SRV} (dublin.ronan)` },
  lauraDublin: { voiceId: '3b8fXc91YHS1i2DYAlBQ', nome: 'Laura - Natural & Grounded', genero: 'f', faixaEtaria: 'adulto', idiomaOriginal: 'en', sotaque: 'inglês (Irlanda)', fonte: `${VOZES_SRV} (dublin.fiona)` },
  jessicaDublin: { voiceId: 'DbwWo4rVEd5NrejHYUnm', nome: 'Jessica Gallagher - Clear and Neutral', genero: 'f', faixaEtaria: 'adulto', idiomaOriginal: 'en', sotaque: 'inglês (Irlanda)', fonte: `${VOZES_SRV} (dublin.siobhan)` },
  gerryDublin: { voiceId: 'eyuCA3LWMylRajljTeOo', nome: 'Gerry - Deep, Warm and Engaging', genero: 'm', faixaEtaria: 'maduro', idiomaOriginal: 'en', sotaque: 'inglês (Irlanda)', fonte: `${VOZES_SRV} (dublin.declan)` },
  patrickDublin: { voiceId: 'qwaVDEGNsBllYcZO1ZOJ', nome: 'Patrick - Engaging and Warm', genero: 'm', faixaEtaria: 'maduro', idiomaOriginal: 'en', sotaque: 'inglês (Irlanda)', fonte: `${VOZES_SRV} (dublin.padraig)` },
  louisamayDublin: { voiceId: 't6WJWTYTryhcQnrBHdCr', nome: 'Louisamay - Warm and Engaging', genero: 'f', faixaEtaria: 'jovem', idiomaOriginal: 'en', sotaque: 'inglês (Irlanda)', fonte: `${VOZES_SRV} (dublin.aisling)` },
  cillianDublin: { voiceId: 'B5jEZPqk2OJ2vkPw3wBM', nome: 'Cillian - Low, Calm and Authentic', genero: 'm', faixaEtaria: 'jovem', idiomaOriginal: 'en', sotaque: 'inglês (Irlanda)', fonte: `${VOZES_SRV} (dublin.eoin)` },
  richieDublin: { voiceId: '73JgZZFYmivaO9TzZpzc', nome: 'Richie - Deep and Clear', genero: 'm', faixaEtaria: 'maduro', idiomaOriginal: 'en', sotaque: 'inglês (Irlanda)', fonte: `${VOZES_SRV} (dublin.colin)` },
} satisfies Record<string, Base>

function c(base: Base, observacao: string, extra: Partial<CandidataVoz> = {}): CandidataVoz {
  return { ...base, observacao, verificadaV4Turbo: false, ouvidaHumano: false, ...extra }
}

/** Vozes que ficaram de fora de propósito, com o motivo (o teste confere que não voltam). */
export const VOZES_EVITADAS: { voiceId: string; nome: string; motivo: string }[] = [
  { voiceId: 'lzvBSKYbNWDD0a6BaJSK', nome: 'Petra PeFraVe Pro', motivo: 'Voz FEMININA usada por engano para o Dr. Lenz (dr-lenz) no jogo antigo; o Dr. Lenz é homem.' },
  { voiceId: 'K7gx0ylJdff0yjM2uVQS', nome: 'Jeanne Mance', motivo: 'Francês canadense; os moradores de Strasbourg falam francês da França (Alsácia).' },
]

/** Pendência explícita do Cairo: nenhum voice_id do repositório é egípcio confirmado. */
export const PENDENCIA_CAIRO_EGIPCIO =
  'Árabe egípcio NÃO verificado: as 3 vozes árabes do repositório (Mazen Lawand, Hamid, EchoAura) não declaram sotaque egípcio. ' +
  'Sem chave no ambiente de 07/12/2026 e a API pública recusa filtros sem login ("You must be logged in to use filters"). ' +
  'Resolver ao vivo: node scripts/vozes-conversa.mjs --auditar --cidade cairo (busca /v1/shared-voices?language=ar&accent=egyptian), ' +
  'escolher vozes egípcias distintas por idade/gênero, marcar verificadaApi/sotaqueVerificado e ouvir as frases de teste.'

const reg = (r: Omit<RegistroVozNpc, 'modelo' | 'voiceId' | 'languageCodeTts'>): RegistroVozNpc =>
  ({ ...r, modelo: MODELO_TTS_CONVERSA, voiceId: r.candidatas[0].voiceId, languageCodeTts: languageCodeParaTts(r.lang) })

const egito = { sotaqueVerificado: false } as const

export const CATALOGO_VOZES: Record<string, Record<string, RegistroVozNpc>> = {
  freiburg: {
    hug: reg({ cidade: 'freiburg', npc: 'hug', nomeNpc: 'Frau Hug', lang: 'de', personaAlvo: 'mulher ~60 anos, padeira calorosa, falante, tom de Baden ("So!", "Gell?")',
      continuidadeClipe: 'public/voz/hug-zjgggl.mp3',
      fraseTeste: 'So, guten Morgen! Eine frische Brezel aus der Bäckerei Hug, direkt am Münsterplatz – mit Tüte, gell?',
      fraseTestePt: 'Pois bem, bom dia! Uma Brezel fresquinha da Bäckerei Hug, bem na Münsterplatz – com saquinho, né?',
      candidatas: [
        c(V.barbel, 'Primeira candidata pedida pelo Caio; é a voz do clipe pago hug-zjgggl.mp3 (continuidade). Senhora de voz quente.'),
        c(V.louisa, 'Alternativa: "mais velha, calorosa"; muitos clipes pagos no jogo antigo (frau-keller).'),
        c(V.leonie, 'Voz da Frau Hug no jogo antigo; descrita como "calm and confident" e soa mais nova que ~60 anos.'),
      ],
      status: 'aguardando_audicao_humana', notas: 'Primeiro teste de Freiburg: ouvir Bärbel no v4 Turbo com a frase real antes de confirmar.' }),
    lena: reg({ cidade: 'freiburg', npc: 'lena', nomeNpc: 'Lena', lang: 'de', personaAlvo: 'menina ~7 anos, neta da Frau Hug, animada e curiosa',
      fraseTeste: 'Oma, guck mal! Da schwimmt ein Schiffle im Bächle, gleich beim Fischbrunnen!',
      fraseTestePt: 'Vó, olha! Tem um barquinho nadando no Bächle, bem do lado do Fischbrunnen!',
      candidatas: [
        c(V.lenaAtual, 'Candidata atual (_base.json: "jovem, personagem animado"); idade real do timbre ainda não ouvida — ouvir antes de manter.'),
        c(V.ela, 'Alternativa nativa alemã "jovem, leve"; já usada no clipe lena-hallo.mp3 do jogo antigo.'),
        c(V.lucy, 'Alternativa nativa alemã "jovem, viva, conversa"; mais adulta que as outras duas, a conferir.'),
      ],
      status: 'aguardando_audicao_humana', notas: 'Comparar N6qq… × Ela × Lucy com a mesma frase (`--amostras --todas-candidatas`). ouvidaHumano fica false até o Caio aprovar. Voz de criança real é rara no catálogo: o critério é soar criança sem caricatura.' }),
    yilmaz: reg({ cidade: 'freiburg', npc: 'yilmaz', nomeNpc: 'Frau Yilmaz', lang: 'de', personaAlvo: 'mulher ~40 anos, feirante esperta e curiosa, anuncia a fruta em voz alta',
      continuidadeClipe: 'public/voz/yilmaz-7qsvv6.mp3',
      fraseTeste: 'Äpfel, ganz frisch vom Münstermarkt! Und Sie? Woher kommen Sie? Äpfel oder Birnen?',
      fraseTestePt: 'Maçãs fresquinhas do Münstermarkt! E o senhor? De onde vem? Maçãs ou peras?',
      candidatas: [c(V.dana, 'Voz dos clipes pagos yilmaz-*.mp3 e da Frau Yilmaz no jogo antigo (continuidade). "meia-idade, grave, conversa".')],
      status: 'candidata_inicial', notas: 'Mantida pela continuidade com os clipes pagos; falta só conferir no v4 Turbo.' }),
    sommer: reg({ cidade: 'freiburg', npc: 'sommer', nomeNpc: 'Frau Sommer', lang: 'de', personaAlvo: 'mulher adulta, relojoeira calma, precisa, de poucas palavras',
      fraseTeste: 'Bitte ruhig. Erst messen, dann markieren. Die Uhr hinter dem Münster läuft wieder.',
      fraseTestePt: 'Calma, por favor. Primeiro medir, depois marcar. O relógio atrás do Münster voltou a andar.',
      candidatas: [
        c(V.laura, 'Voz da frau-sommer no jogo antigo (continuidade com o legado); "meia-idade, atendimento".'),
        c(V.johanna, 'Alternativa "calma, clara", talvez mais próxima do jeito seco da relojoeira.'),
      ],
      status: 'candidata_inicial', notas: '' }),
    lenz: reg({ cidade: 'freiburg', npc: 'lenz', nomeNpc: 'Dr. Lenz', lang: 'de', personaAlvo: 'homem maduro, arquivista sério e exato, humor seco',
      fraseTeste: 'Quellen zuerst, Gerüchte später. Die Akte zum Münsterplatz liegt schon im Stadtarchiv bereit.',
      fraseTestePt: 'Fontes primeiro, boatos depois. O dossiê da Münsterplatz já está pronto no Stadtarchiv.',
      candidatas: [
        c(V.david, 'Masculina, "maduro, grave, narrador" — corrige o legado, que dava ao dr-lenz a voz feminina Petra (lzvBSKYbNWDD0a6BaJSK).'),
        c(V.marc, 'Alternativa masculina "calmo, factual", bom para o lema das fontes.'),
        c(V.helmut, 'Alternativa masculina "warm, tief, vertrauenswürdig" (mais quente que seco).'),
      ],
      status: 'candidata_inicial', notas: 'Petra (lzvBSKYbNWDD0a6BaJSK) é FEMININA e fica proibida para o Dr. Lenz (VOZES_EVITADAS).' }),
    nico: reg({ cidade: 'freiburg', npc: 'nico', nomeNpc: 'Nico', lang: 'de', personaAlvo: 'rapaz jovem, animado e rápido, da bicicleta de café',
      fraseTeste: 'Hey, du! Kaffee vom Fahrrad? Ein Cappuccino für eins fünfzig, direkt am Münsterplatz!',
      fraseTestePt: 'Ei, você! Café da bicicleta? Um cappuccino por um e cinquenta, bem na Münsterplatz!',
      candidatas: [
        c(V.ben, '"jovem, animado"; era a voz do Nico (nico-brugger) no jogo antigo.'),
        c(V.charlie, 'Alternativa "casual, conversa de rua".'),
        c(V.elias, 'Alternativa "jovem, suave" (menos energia).'),
      ],
      status: 'candidata_inicial', notas: '' }),
    seidel: reg({ cidade: 'freiburg', npc: 'seidel', nomeNpc: 'Martina Seidel', lang: 'de', personaAlvo: 'mulher adulta, dona da Weinstube, acolhedora, divertida, contadora de histórias',
      fraseTeste: 'Setzen Sie sich! Hier am Bächle gibt’s Wein aus Baden, und donnerstags ist Stammtisch. Prost!',
      fraseTestePt: 'Sente-se! Aqui no Bächle tem vinho de Baden, e às quintas tem Stammtisch. Saúde!',
      candidatas: [
        c(V.susi, '"melódica, calorosa": distinta da Dana (Yilmaz) e da Bärbel (Hug).'),
        c(V.danaJovial, 'Alternativa "madura, calorosa"; conferir se não se confunde com a Dana da Yilmaz.'),
      ],
      status: 'candidata_inicial', notas: '' }),
  },
  strasbourg: {
    roux: reg({ cidade: 'strasbourg', npc: 'roux', nomeNpc: 'Madame Roux', lang: 'fr', personaAlvo: 'mulher madura, padeira da Place de la Cathédrale, herdeira da casa da mãe',
      fraseTeste: 'Bonjour ! Une baguette bien cuite ? À la Boulangerie Roux, on fait le pain depuis plus de trente ans, place de la Cathédrale.',
      fraseTestePt: 'Bom dia! Uma baguete bem assada? Na Boulangerie Roux a gente faz pão há mais de trinta anos, na Place de la Cathédrale.',
      candidatas: [
        c(V.emilie, '"meia-idade, quente"; era a Claire Roux do jogo antigo. Sotaque ainda não conferido.'),
        c(V.anais, 'Alternativa francesa "middle aged, warm and clear".'),
      ],
      status: 'candidata_inicial', notas: 'Francês da França; Jeanne Mance (canadense) evitada.' }),
    lucie: reg({ cidade: 'strasbourg', npc: 'lucie', nomeNpc: 'Lucie', lang: 'fr', personaAlvo: 'mulher adulta, dona da winstub, mãe calorosa',
      fraseTeste: 'Installez-vous ! Une tarte flambée et un jus de pomme ? Louise, apporte la carte, s’il te plaît.',
      fraseTestePt: 'Fiquem à vontade! Uma tarte flambée e um suco de maçã? Louise, traga o cardápio, por favor.',
      candidatas: [
        c(V.anais, 'Francesa "warm and clear", mais nova que a Emilie: separa Lucie da Madame Roux.'),
        c(V.emilie, 'Alternativa (já é a da Madame Roux; só se a Anaïs não servir).'),
      ],
      status: 'candidata_inicial', notas: '' }),
    bastien: reg({ cidade: 'strasbourg', npc: 'bastien', nomeNpc: 'Bastien', lang: 'fr', personaAlvo: 'homem maduro/idoso, ex-professor primário, guia paciente',
      fraseTeste: 'Suivez-moi, je connais chaque rue de Strasbourg. La Place de la Cathédrale, c’est tout droit, puis à gauche.',
      fraseTestePt: 'Me sigam, eu conheço cada rua de Estrasburgo. A Place de la Cathédrale é em frente, depois à esquerda.',
      candidatas: [c(V.antoine, 'Única voz masculina francesa no repositório; "adult, composed and formal" — soa mais novo que um professor aposentado.')],
      status: 'pendente_sotaque_local', pendencia: 'Falta voz masculina francesa (França) mais velha; buscar no --auditar (language=fr, gender=male, age=old).',
      notas: 'Coerente em gênero e idioma, mas não em idade.' }),
  },
  kyoto: {
    haruto: reg({ cidade: 'kyoto', npc: 'haruto', nomeNpc: 'Haruto', lang: 'ja', personaAlvo: 'homem 46 anos, carpinteiro de templos, firme e paciente',
      fraseTeste: 'いらっしゃい。このかんなで、木を薄く削るんだ。八坂通りのお寺の仕事だよ。',
      fraseTestePt: 'Bem-vindo. Com esta kanna (plaina) a gente desbasta a madeira bem fininho. É trabalho do templo da Yasaka-dōri.',
      candidatas: [c(V.otani, 'Única voz masculina japonesa no repositório ("narrative voice"); idade aparente adulta.')],
      status: 'candidata_inicial', notas: 'Otani fica com o Haruto; Kazuo e Kōsei precisam de vozes masculinas próprias.' }),
    tanaka: reg({ cidade: 'kyoto', npc: 'tanaka', nomeNpc: 'Tanaka-san', lang: 'ja', personaAlvo: 'mulher 72 anos, dona da casa de chá há 40 anos, gentil',
      fraseTeste: 'まあ、いらっしゃい。お茶でもどうぞ。この店は八坂通りでもう四十年なのよ。',
      fraseTestePt: 'Ora, seja bem-vindo. Tome um chá. Esta loja está na Yasaka-dōri há quarenta anos.',
      candidatas: [c(V.sakura, 'Feminina adulta; compartilhada com a Fumiko e mais nova que 72 anos.')],
      status: 'pendente_sotaque_local', pendencia: 'Falta voz feminina japonesa idosa (language=ja, gender=female, age=old).', notas: '' }),
    mei: reg({ cidade: 'kyoto', npc: 'mei', nomeNpc: 'Mei', lang: 'ja', personaAlvo: 'moça 19 anos, aprendiz animada',
      fraseTeste: 'あ、こんにちは！今、かんなの刃を研いでいるんです。町家の前の掃除もしなきゃ！',
      fraseTestePt: 'Ah, oi! Agora estou afiando a lâmina da kanna. Ainda tenho que varrer a frente da machiya!',
      candidatas: [c(V.kyoko, '"Calm and young"; idade coerente com 19 anos.')],
      status: 'candidata_inicial', notas: '' }),
    fumiko: reg({ cidade: 'kyoto', npc: 'fumiko', nomeNpc: 'Fumiko', lang: 'ja', personaAlvo: 'mulher adulta, vizinha que cozinha na porta da machiya',
      fraseTeste: 'おかえり！今日は肉じゃがを作ったの。町家の前で、ちょっと食べていかない？',
      fraseTestePt: 'Bem-vindo de volta! Hoje fiz nikujaga. Não quer comer um pouco aqui na frente da machiya?',
      candidatas: [c(V.sakura, '"Japanese woman podcasts": feminina adulta, coerente.')],
      status: 'candidata_inicial', notas: 'Compartilha voz com a Tanaka-san até a Tanaka ganhar voz idosa.' }),
    kazuo: reg({ cidade: 'kyoto', npc: 'kazuo', nomeNpc: 'Kazuo-san', lang: 'ja', personaAlvo: 'homem mais velho, senhorio e zelador das machiya',
      fraseTeste: 'この町家はね、百年以上前の木の家なんだ。八坂通りの角から三軒目だよ。',
      fraseTestePt: 'Esta machiya, sabe, é uma casa de madeira de mais de cem anos. É a terceira a partir da esquina da Yasaka-dōri.',
      candidatas: [c(V.otani, 'Provisória: mesma voz do Haruto.')],
      status: 'pendente_sotaque_local', pendencia: 'Voz compartilhada com o Haruto; falta voz masculina japonesa mais velha.', notas: '' }),
    kosei: reg({ cidade: 'kyoto', npc: 'kosei', nomeNpc: 'Kōsei', lang: 'ja', personaAlvo: 'monge sereno, fala pausada',
      fraseTeste: 'おはようございます。朝の掃除は五時からです。どうぞ、ゆっくりお参りください。',
      fraseTestePt: 'Bom dia. A limpeza da manhã começa às cinco. Fique à vontade para rezar com calma.',
      candidatas: [c(V.otani, 'Provisória: mesma voz do Haruto ("narrative" pode servir ao tom sereno).')],
      status: 'pendente_sotaque_local', pendencia: 'Voz compartilhada com o Haruto; falta voz masculina japonesa calma e distinta.', notas: '' }),
  },
  xian: {
    laoma: reg({ cidade: 'xian', npc: 'laoma', nomeNpc: 'Lǎo Mǎ', lang: 'zh', personaAlvo: 'homem 58 anos, dono do restaurante de paomo, hospitaleiro',
      fraseTeste: '来来来，坐！一碗羊肉泡馍，自己掰馍，掰得越小越好吃。我们北院门的老店！',
      fraseTestePt: 'Vem, vem, senta! Uma tigela de yángròu pàomó; você mesmo esfarela o pão, quanto menor, mais gostoso. Nossa casa antiga da Beiyuanmen!',
      candidatas: [c(V.evan, '"calm and trustworthy Mandarin male, warm tone".')],
      status: 'candidata_inicial', notas: 'Mandarim padrão (putonghua), não dialeto de Shaanxi: é o que o aluno aprende.' }),
    xiaoyun: reg({ cidade: 'xian', npc: 'xiaoyun', nomeNpc: 'Xiǎo Yún', lang: 'zh', personaAlvo: 'moça 19 anos, neta viva do Lǎo Mǎ',
      fraseTeste: '你好！欢迎来北院门！扫码付钱就行，我爷爷的羊肉泡馍就在前面。',
      fraseTestePt: 'Oi! Bem-vindo à Beiyuanmen! É só pagar escaneando o código; o yángròu pàomó do meu avô fica logo ali na frente.',
      candidatas: [c(V.anna, '"youthful and bright Chinese female": coerente com 19 anos.')],
      status: 'candidata_inicial', notas: '' }),
    laobai: reg({ cidade: 'xian', npc: 'laobai', nomeNpc: 'Lǎo Bái', lang: 'zh', personaAlvo: 'homem ~55–60 anos, dono de barraca, rival e amigo do Lǎo Mǎ',
      fraseTeste: '肉夹馍！凉皮！刚出锅的，热乎着呢！往前走就是化觉巷，鼓楼也不远。',
      fraseTestePt: 'Ròujiāmó! Liángpí! Acabou de sair, ainda quentinho! Seguindo em frente é a viela Huajue, e o Gulou também não é longe.',
      candidatas: [c(V.adam, 'Masculina com "低频质感": mais grave, separa o Lǎo Bái do Lǎo Mǎ.')],
      status: 'candidata_inicial', notas: '' }),
    yangayi: reg({ cidade: 'xian', npc: 'yangayi', nomeNpc: 'Yáng Āyí', lang: 'zh', personaAlvo: 'mulher 60+, artesã de teatro de sombras, irmã mais velha do Lǎo Bái',
      fraseTeste: '这是皮影，牛皮做的，是我们陕西的老手艺。你看，灯一亮，人就活了。',
      fraseTestePt: 'Isto é píyǐng, feito de couro de boi, um ofício antigo de Shaanxi. Olha: quando a luz acende, o boneco ganha vida.',
      candidatas: [c(V.anna, 'Provisória: única feminina chinesa no repositório; jovem demais para 60+.')],
      status: 'pendente_sotaque_local', pendencia: 'Falta voz feminina chinesa idosa (language=zh, gender=female, age=old); hoje igual à Xiǎo Yún.', notas: '' }),
    laozhou: reg({ cidade: 'xian', npc: 'laozhou', nomeNpc: 'Lǎo Zhōu', lang: 'zh', personaAlvo: 'homem idoso aposentado, conversa sem pressa na praça',
      fraseTeste: '小伙子，你看那边，那就是鼓楼。我天天在这儿下棋、喝茶。',
      fraseTestePt: 'Rapaz, olha ali: aquele é o Gulou (Torre do Tambor). Eu jogo xadrez e tomo chá aqui todo dia.',
      candidatas: [c(V.adam, 'Provisória: mesma voz do Lǎo Bái.'), c(V.evan, 'Provisória: mesma voz do Lǎo Mǎ.')],
      status: 'pendente_sotaque_local', pendencia: 'Voz compartilhada; falta voz masculina chinesa idosa.', notas: '' }),
    hejie: reg({ cidade: 'xian', npc: 'hejie', nomeNpc: 'Hé Jiě', lang: 'zh', personaAlvo: 'mulher adulta, farmacêutica há 20 anos, prática',
      fraseTeste: '哪里不舒服？这个药一天三次，饭后吃。多喝热水啊。',
      fraseTestePt: 'Onde está doendo? Este remédio é três vezes por dia, depois de comer. E beba bastante água quente, hein.',
      candidatas: [c(V.anna, 'Provisória: mesma voz da Xiǎo Yún.')],
      status: 'pendente_sotaque_local', pendencia: 'Voz compartilhada com a Xiǎo Yún; falta voz feminina chinesa adulta distinta.', notas: '' }),
  },
  cairo: {
    sayyid: reg({ cidade: 'cairo', npc: 'sayyid', nomeNpc: 'ʿAmm Sayyid', lang: 'arz', personaAlvo: 'homem 63 anos, dono da ahwa, caloroso, árabe egípcio do Cairo',
      fraseTeste: 'أهلاً يا باشا! اتفضل اقعد، تشرب شاي بالنعناع؟ القهوة دي في شارع المعز من زمان.',
      fraseTestePt: 'Olá, chefe! Pode sentar, quer um chá de hortelã? Esta ahwa está na Shari\' al-Muizz há muito tempo.',
      candidatas: [c(V.mazen, 'Provisória: masculina adulta, dialeto não declarado.', egito)],
      status: 'pendente_sotaque_local', pendencia: PENDENCIA_CAIRO_EGIPCIO, notas: 'Precisa de voz masculina egípcia madura.' }),
    salma: reg({ cidade: 'cairo', npc: 'salma', nomeNpc: 'Salma', lang: 'arz', personaAlvo: 'moça jovem, moradora da rua',
      fraseTeste: 'أنا لقيت الشنطة جنب الدكة، قدام القهوة في شارع المعز. دي بتاعة عم سيد؟',
      fraseTestePt: 'Eu achei a bolsa perto do banco, na frente da ahwa da Shari\' al-Muizz. É do ʿAmm Sayyid?',
      candidatas: [c(V.echoaura, 'Provisória: única feminina árabe no repositório.', egito)],
      status: 'pendente_sotaque_local', pendencia: PENDENCIA_CAIRO_EGIPCIO, notas: 'Precisa de voz feminina egípcia jovem.' }),
    nadia: reg({ cidade: 'cairo', npc: 'nadia', nomeNpc: 'Nadia', lang: 'arz', personaAlvo: 'mulher de meia-idade, feirante expressiva',
      fraseTeste: 'تعالى يا حبيبي! الموز حلو النهارده، والبلح مصري. الكيلو بعشرين جنيه بس!',
      fraseTestePt: 'Vem cá, querido! A banana está doce hoje, e a tâmara é egípcia. O quilo é só vinte libras!',
      candidatas: [c(V.echoaura, 'Provisória: mesma voz da Salma.', egito)],
      status: 'pendente_sotaque_local', pendencia: PENDENCIA_CAIRO_EGIPCIO, notas: 'Precisa de voz feminina egípcia de meia-idade, distinta da Salma.' }),
    karim: reg({ cidade: 'cairo', npc: 'karim', nomeNpc: 'Karim', lang: 'arz', personaAlvo: 'rapaz jovem, consertador de celulares, rápido',
      fraseTeste: 'تليفونك فيه إيه؟ سيبه معايا ساعة، وروح كل طبق كشري على ما أخلّصه.',
      fraseTestePt: 'O que tem o seu celular? Deixa comigo uma hora, e vai comer um prato de koshari enquanto eu termino.',
      candidatas: [c(V.hamid, 'Provisória: masculina jovem, estilo noticiário (provável árabe padrão).', egito)],
      status: 'pendente_sotaque_local', pendencia: PENDENCIA_CAIRO_EGIPCIO, notas: 'Precisa de voz masculina egípcia jovem e informal.' }),
    hasan: reg({ cidade: 'cairo', npc: 'hasan', nomeNpc: 'Ḥasan', lang: 'arz', personaAlvo: 'rapaz jovem, filho do ʿAmm Sayyid, recebe quem chega',
      fraseTeste: 'أهلاً بيك! أبويا عم سيد جوه في القهوة. تحب تشرب شاي بالنعناع؟',
      fraseTestePt: 'Seja bem-vindo! Meu pai, o ʿAmm Sayyid, está lá dentro na ahwa. Quer tomar um chá de hortelã?',
      candidatas: [c(V.hamid, 'Provisória: mesma voz do Karim.', egito)],
      status: 'pendente_sotaque_local', pendencia: PENDENCIA_CAIRO_EGIPCIO, notas: 'Precisa de voz masculina egípcia jovem, distinta do Karim.' }),
    tarek: reg({ cidade: 'cairo', npc: 'tarek', nomeNpc: 'Dr. Tarek', lang: 'arz', personaAlvo: 'homem maduro, farmacêutico veterano, calmo e cuidadoso',
      fraseTeste: 'خد الدوا ده بعد الأكل، مرتين في اليوم. ولو لسه تعبان، تعالى الصيدلية تاني.',
      fraseTestePt: 'Tome este remédio depois de comer, duas vezes por dia. E se ainda estiver mal, volte à farmácia.',
      candidatas: [c(V.mazen, 'Provisória: mesma voz do ʿAmm Sayyid.', egito)],
      status: 'pendente_sotaque_local', pendencia: PENDENCIA_CAIRO_EGIPCIO, notas: 'Precisa de voz masculina egípcia madura, distinta do Sayyid.' }),
  },
  dublin: {
    ciaran: reg({ cidade: 'dublin', npc: 'ciaran', nomeNpc: 'Ciarán Byrne', lang: 'en', personaAlvo: 'homem maduro, funcionário calmo e exato de Connolly Station',
      fraseTeste: 'Welcome to Connolly Station. Platform two is right ahead, no bother at all.',
      fraseTestePt: 'Bem-vindo à Connolly Station. A plataforma dois é logo à frente, sem problema algum.',
      candidatas: [c(V.seanDublin, 'Narrador irlandês de Dublin; calmo e exato para o balcão de informações.')],
      status: 'candidata_inicial', notas: 'Escolhida pelos rótulos irlandeses da biblioteca; ouvir no v4 Turbo.' }),
    aoife: reg({ cidade: 'dublin', npc: 'aoife', nomeNpc: 'Aoife Doyle', lang: 'en', personaAlvo: 'mulher adulta, dona calorosa da The Liffey Lantern à beira do Liffey',
      fraseTeste: 'Grand to see you at the Liffey Lantern! Would you like a lovely cup of tea?',
      fraseTestePt: 'Ótimo te ver na Liffey Lantern! Aceita uma xícara de chá quentinha?',
      candidatas: [c(V.sineadDublin, 'Voz irlandesa calorosa e confiante; coerente com a dona do pub-café.')],
      status: 'candidata_inicial', notas: '' }),
    niamh: reg({ cidade: 'dublin', npc: 'niamh', nomeNpc: 'Niamh Gallagher', lang: 'en', personaAlvo: 'mulher adulta, feirante animada e falante da Moore Street Market',
      fraseTeste: 'Fresh soda bread on Moore Street, three euro! Anything else today, love?',
      fraseTestePt: 'Pão de soda fresquinho na Moore Street, três euros! Mais alguma coisa hoje, querido?',
      candidatas: [c(V.kateDublin, 'Voz irlandesa amigável e animada; combina com a banca de rua.')],
      status: 'candidata_inicial', notas: '' }),
    maeve: reg({ cidade: 'dublin', npc: 'maeve', nomeNpc: 'Maeve O’Sullivan', lang: 'en', personaAlvo: 'moça jovem, estudante do Trinity College e guia na Old Library',
      fraseTeste: 'Have you seen the Book of Kells at Trinity College? The Old Library is brilliant.',
      fraseTestePt: 'Você já viu o Book of Kells no Trinity College? A Old Library é incrível.',
      candidatas: [c(V.ruthDublin, 'Voz irlandesa calorosa e natural; tom claro e didático de guia.')],
      status: 'candidata_inicial', notas: '' }),
    orla: reg({ cidade: 'dublin', npc: 'orla', nomeNpc: 'Orla Brennan', lang: 'en', personaAlvo: 'mulher adulta, dona de banca de antiguidades no George’s Street Arcade',
      fraseTeste: 'This old map of Dublin in George’s Street Arcade is from 1950, five euro.',
      fraseTestePt: 'Este mapa antigo de Dublin no George’s Street Arcade é de 1950, cinco euros.',
      candidatas: [c(V.shaunaDublin, 'Voz irlandesa distinta para a contadora de histórias do Arcade.')],
      status: 'candidata_inicial', notas: '' }),
    seamus: reg({ cidade: 'dublin', npc: 'seamus', nomeNpc: 'Séamus Kelly', lang: 'en', personaAlvo: 'homem idoso, livreiro aposentado calmo de Merrion Square',
      fraseTeste: 'Merrion Square, number one: Oscar Wilde lived there. A quiet cup of tea, indeed?',
      fraseTestePt: 'Merrion Square, número um: Oscar Wilde morou ali. Uma xícara tranquila de chá, não?',
      candidatas: [c(V.jemmyDublin, 'Contador de histórias irlandês sereno; combina com o livreiro aposentado.')],
      status: 'candidata_inicial', notas: '' }),
    ronan: reg({ cidade: 'dublin', npc: 'ronan', nomeNpc: 'Rónán Walsh', lang: 'en', personaAlvo: 'homem maduro, guarda calmo do St Stephen’s Green que conta a história do parque',
      fraseTeste: 'The bandstand looks grand in the sun, and Moore Street is the spot for lunch if you are hungry in Dublin.',
      fraseTestePt: 'O coreto fica ótimo no sol, e a Moore Street é o lugar do almoço se você estiver com fome em Dublin.',
      candidatas: [c(V.darrenDublin, 'Voz irlandesa calma e grave; combina com o guarda que conta a história do parque.')],
      status: 'candidata_inicial', notas: 'Prévia pública conferida em 09/12/2026. Sem chave: não auditada na API e não ouvida.' }),
    fiona: reg({ cidade: 'dublin', npc: 'fiona', nomeNpc: 'Fiona Murphy', lang: 'en', personaAlvo: 'mulher adulta, moradora do sul do Liffey que passeia com o cachorro no parque',
      fraseTeste: 'We walk from the square down to Merrion Square most mornings, and the dog knows the way.',
      fraseTestePt: 'A gente caminha da praça até Merrion Square quase toda manhã, e o cachorro conhece o caminho.',
      candidatas: [c(V.lauraDublin, 'Voz irlandesa natural e pé no chão; combina com a rotina do bairro.')],
      status: 'candidata_inicial', notas: 'Prévia pública conferida em 09/12/2026. Sem chave: não auditada na API e não ouvida.' }),
    siobhan: reg({ cidade: 'dublin', npc: 'siobhan', nomeNpc: 'Siobhán Ryan', lang: 'en', personaAlvo: 'mulher adulta, guia a pé prática na ponte sobre o Liffey',
      fraseTeste: 'If you are crossing on foot, the Ha’penny Bridge is the short way, right in the centre of Dublin.',
      fraseTestePt: 'Se você atravessa a pé, a Ha’penny Bridge é o caminho curto, bem no centro de Dublin.',
      candidatas: [c(V.jessicaDublin, 'Voz irlandesa clara e neutra; combina com quem orienta o caminho.')],
      status: 'candidata_inicial', notas: 'Prévia pública conferida em 09/12/2026. Sem chave: não auditada na API e não ouvida.' }),
    declan: reg({ cidade: 'dublin', npc: 'declan', nomeNpc: 'Declan Kavanagh', lang: 'en', personaAlvo: 'homem maduro, músico de fiddle em Temple Bar, firme sobre a sessão de verdade',
      fraseTeste: 'Come to the session at the Liffey Lantern on Friday, and leave the tourist pubs for another night.',
      fraseTestePt: 'Venha à sessão na Liffey Lantern na sexta, e deixe os pubs de turista para outra noite.',
      candidatas: [c(V.gerryDublin, 'Voz irlandesa grave, quente e envolvente; combina com o músico da sessão.')],
      status: 'candidata_inicial', notas: 'Prévia pública conferida em 09/12/2026. Sem chave: não auditada na API e não ouvida.' }),
    padraig: reg({ cidade: 'dublin', npc: 'padraig', nomeNpc: 'Pádraig Nolan', lang: 'en', personaAlvo: 'homem maduro, feirante animado da banca de legumes na Moore Street',
      fraseTeste: 'The bag of vegetables on Moore Street is four euro fifty, and it is enough for a stew.',
      fraseTestePt: 'O saco de legumes na Moore Street custa quatro euros e cinquenta, e dá para um ensopado.',
      candidatas: [c(V.patrickDublin, 'Voz irlandesa calorosa e envolvente; combina com a banca da feira.')],
      status: 'candidata_inicial', notas: 'Prévia pública conferida em 09/12/2026. Sem chave: não auditada na API e não ouvida.' }),
    aisling: reg({ cidade: 'dublin', npc: 'aisling', nomeNpc: 'Aisling Byrne', lang: 'en', personaAlvo: 'moça jovem, cantora de rua calorosa na Grafton Street',
      fraseTeste: 'Stay for one song on Grafton Street, and you will hear the session later at the Liffey Lantern.',
      fraseTestePt: 'Fique para uma música na Grafton Street, e você ouve a sessão mais tarde na Liffey Lantern.',
      candidatas: [c(V.louisamayDublin, 'Voz irlandesa jovem, quente e envolvente; combina com o canto de rua.')],
      status: 'candidata_inicial', notas: 'Prévia pública conferida em 09/12/2026. Sem chave: não auditada na API e não ouvida.' }),
    eoin: reg({ cidade: 'dublin', npc: 'eoin', nomeNpc: 'Eoin Duffy', lang: 'en', personaAlvo: 'rapaz jovem, trabalha perto de Merrion Square e estuda no Trinity',
      fraseTeste: 'The office is by Merrion Square, and the evening class is at Trinity College.',
      fraseTestePt: 'O escritório fica junto de Merrion Square, e a aula da noite é no Trinity College.',
      candidatas: [c(V.cillianDublin, 'Voz irlandesa jovem, baixa e calma; combina com o dublinense lacônico.')],
      status: 'candidata_inicial', notas: 'Prévia pública conferida em 09/12/2026. Sem chave: não auditada na API e não ouvida.' }),
    colin: reg({ cidade: 'dublin', npc: 'colin', nomeNpc: 'Colin Power', lang: 'en', personaAlvo: 'homem adulto, ciclista das quays e funcionário da Irish Rail',
      fraseTeste: 'The DART from Connolly Station goes to Howth and Bray, and the quays are fine on a bike until the rain.',
      fraseTestePt: 'O DART saindo de Connolly Station vai a Howth e Bray, e as quays vão bem de bicicleta até a chuva.',
      candidatas: [c(V.richieDublin, 'Voz irlandesa grave e clara; combina com quem explica o trem e a ciclovia.')],
      status: 'candidata_inicial', notas: 'Prévia pública conferida em 09/12/2026. Sem chave: não auditada na API e não ouvida.' }),
  },
}

export function languageCodeParaTts(lang: string): string {
  return LANGUAGE_CODE_TTS[lang] ?? lang
}

export function vozDoNpc(cidade: string, npc: string): RegistroVozNpc | null {
  return CATALOGO_VOZES[cidade]?.[npc] ?? null
}

export function vozesDaCidade(cidade: string): RegistroVozNpc[] {
  return Object.values(CATALOGO_VOZES[cidade] ?? {})
}

export function candidataDoNpc(cidade: string, npc: string, indice = 0): CandidataVoz | null {
  return vozDoNpc(cidade, npc)?.candidatas[indice] ?? null
}

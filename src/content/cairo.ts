// Cairo (missão #309): 4ª cidade, árabe egípcio falado (arz), greybox na Shari' al-Muizz (trecho Bayn al-Qasrayn).
// Moradores criados por `npm run novo -- <slug> --npc <id> --cidade cairo`: cada um num arquivo cairo-<slug>.ts.
// Norte: Kallimni ʿArabi Bishweesh, Módulo 1 (arz.licao.kallimni-bishweesh-01-01 e -01-02): cumprimentar, responder,
// pedir desculpas, ouvir ع/ح, ج = g e ق = hamza do Cairo; dizer de onde é, nisba (-i / -iyya), pronomes.
// #483: Salma, Nadia e Karim cobrem os Módulos 2–4 (nomear objetos e pertences, números e horário, preço e compras).
// A1 traz a romanização entre «» na glosa; A2/B1 não (é ajuda que some, como o romaji de Kyoto).
// O ʿAmm Sayyid é o mesmo da conversa livre (src/content/conversa/cairo.ts, id 'sayyid'): dono da ahwa da rua.
// Mapa: cairo-mapa.ts · interior da ahwa: cairo-interiores.ts.
import type { CityContent, Dialog, Level } from '../core/types.ts'
import { loadStoryletPack, type StoryletPackJson } from '../core/storylets.ts'
import { AHWA } from './cairo-ahwa.ts'
import { MINEN } from './cairo-minen.ts'
import { SHANTA } from './cairo-shanta.ts'
import { SOUK } from './cairo-souk.ts'
import { RAQAM } from './cairo-raqam.ts'
import { SAYDALIYYA } from './cairo-saydaliyya.ts'
import { SABIL } from './cairo-sabil.ts'
import { KUSHARI } from './cairo-kushari.ts'
import { TAKSI } from './cairo-taksi.ts'
import { ODA } from './cairo-oda.ts'
import { FANUS, FIO_FANUS } from './cairo-fanus.ts'
import { DIKKA, FIO_DIKKA } from './cairo-dikka.ts'
import { ROSHITTA, FIO_ROSHITTA } from './cairo-roshitta.ts'
import { KORA, FIO_KORA } from './cairo-kora.ts'
import { BALAH, FIO_BALAH } from './cairo-balah.ts'
import { TILIFON, FIO_TILIFON } from './cairo-tilifon.ts'
import { DAWA, FIO_DAWA } from './cairo-dawa.ts'
import { MAHATTA, FIO_MAHATTA } from './cairo-mahatta.ts'
import { DESAFIOS_CAIRO } from './cairo-desafios.ts'
import cairoPack from './cairo-storylets.json' with { type: 'json' }

/** Nós que não são de morador (por enquanto nenhum): os moradores somam os seus por spread, um por nível. */
const BASE: Record<Level, Dialog> = { A1: {}, A2: {}, B1: {} }
/** Monta o diálogo de um nível. O nível fica explícito na chamada para o `npm run novo` achar onde somar o spread. */
const nivel = (d: Dialog, _n: Level): Dialog => d

const bark = { wie_bitte: { who: 'sayyid' as const, de: 'إيه؟ تاني، لو سمحت.', pt: 'Hã? De novo, por favor.' } }

const base: CityContent = {
  id: 'cairo',
  name: "Cairo · Shari' al-Muizz",
  lang: 'arz',
  // Pacote de cidade (#620): metadados fiéis ao que já existe, sem conteúdo novo.
  pacote: {
    idioma: { nomeIdioma: 'árabe egípcio', escrita: 'arabe', direcao: 'rtl', subtituloInicio: 'Uma manhã no Cairo, em árabe egípcio.' },
    marcos: [
      { nome: 'مجموعة قلاوون · Complexo de Qalawun', at: { x: -14, z: -20 } },
      { nome: 'سبيل وكتاب كتخدا · Sabil-Kuttab de Katkhuda', at: { x: 8, z: -44 } },
      { nome: 'قهوة عم سيد · ahwa do ʿAmm Sayyid', at: { x: -8.5, z: 4 } },
      { nome: 'قوس · arco da al-Muizz', at: { x: 0, z: -52 } },
    ],
    conexoes: { ligacoes: ['freiburg'] },
    recursos: ['public/modelos/', 'public/voz/', 'public/texturas/chao_cairo.jpg'],
  },
  intro: "Cairo! Agora a língua é o árabe egípcio, escrito da direita para a esquerda. Você está na Shari' al-Muizz, a rua velha dos sultões: ao norte, o Complexo de Qalawun e o sabil-kuttab de Katkhuda. O Ḥasan está na calçada e o pai dele, o ʿAmm Sayyid, serve chá na porta da ahwa (o café).",
  npcs: [
    // Ordem = ordem do robô: o Ḥasan apresenta; o Sayyid fecha o dia com o chá da ahwa (effect 'fim').
    // Só o que as cenas dele ensinam de fato (a trilha aponta "onde praticar" por esta lista; #335).
    // #544: o Ḥasan ganhou ficha de conversa livre, mas a lista curriculo continua só o que as cenas dele ensinam.
    { id: 'hasan', curriculo: ['arz.can.apresentar-se', 'arz.can.cumprimentar', 'arz.gram.pronomes', 'arz.gram.nisba', 'arz.pron.g-e-hamza-do-cairo'], who: 'hasan', at: { x: 2, z: 13 }, node: 'hasan_minen', done: 'hasan:minen', color: '#3f5a6a', modelo: 'fig_estudante' },
    { id: 'sayyid', curriculo: ['arz.can.pedir-comida', 'arz.can.perguntar-preco', 'arz.can.oferecer-e-aceitar'], who: 'sayyid', at: { x: -3.4, z: 7.4 }, node: 'sayyid_ahwa', done: 'sayyid:ahwa', color: '#5a4a3a', apron: '#efe6d6', modelo: 'fig_trabalhador' },
    // #483: três moradores novos ao norte da ahwa (fora da reta start → hasan → sayyid → fim do robô).
    // Cada um lista só o que as suas cenas ensinam (#335). #517: ganharam ficha de conversa livre.
    { id: 'salma', curriculo: ['arz.can.nomear-objetos', 'arz.gram.da-di', 'arz.can.falar-de-pertences', 'arz.gram.bitaa'], who: 'salma', at: { x: -3.2, z: -7.5 }, node: 'salma_shanta', done: 'salma:shanta', color: '#6a5a7a', modelo: 'base_young' },
    { id: 'nadia', curriculo: ['arz.can.fazer-compras-no-mercado', 'arz.gram.aayiz', 'arz.can.perguntar-preco'], who: 'nadia', at: { x: 3.2, z: -21 }, node: 'nadia_souk', done: 'nadia:souk', color: '#7a5a3a', modelo: 'player_f' },
    { id: 'karim', curriculo: ['arz.can.dar-numeros', 'arz.can.marcar-horario', 'arz.gram.kam'], who: 'karim', at: { x: -3.2, z: -35 }, node: 'karim_raqam', done: 'karim:raqam', color: '#3a6a5a', modelo: 'player_m' },
    // #544: 6º morador, farmacêutico na calçada leste entre a banca da Nadia e o Sabil-Kuttab de Katkhuda.
    // Corpo base_old (idoso, distinto dos outros 5); fora da reta start → hasan → sayyid do robô.
    { id: 'tarek', curriculo: ['arz.can.perguntar-por-servicos', 'arz.gram.fih', 'arz.can.falar-do-trabalho'], who: 'tarek', at: { x: 3.2, z: -32 }, node: 'tarek_saydaliyya', done: 'tarek:saydaliyya', color: '#4a6a5a', modelo: 'base_old' },
    // #561: 7ª moradora, a Sitt Zeinab na calçada oeste em frente ao Sabil-Kuttab de Katkhuda; sabe o caminho da rua.
    // Corpo fig_senhora (idosa, distinto dos outros 6); fora da reta start → hasan → sayyid do robô.
    { id: 'zeinab', role: 'Moradora antiga da Shari\' al-Muizz', summary: 'Mora na rua desde menina e fica na calçada em frente ao sabil; carinhosa, trata você por habibi, sabe de tudo e ensina qualquer caminho.', curriculo: ['arz.can.perguntar-onde-fica', 'arz.gram.fen', 'arz.gram.preposicoes-de-lugar', 'arz.can.perguntar-caminho', 'arz.gram.imperativo'], who: 'zeinab', at: { x: -3.2, z: -43.5 }, node: 'zeinab_sabil', done: 'zeinab:sabil', capitulos: [{ node: 'zeinab_kora', if: 'kora:omar', done: 'kora:zeinab' }, { node: 'zeinab_roshitta', if: 'zeinab:sabil', done: 'roshitta:zeinab' }, { node: 'zeinab_tilifon', if: 'tilifon:omar', done: 'tilifon:zeinab' }, { node: 'zeinab_balah', if: 'nadia:souk', done: 'balah:zeinab' }, { node: 'zeinab_dawa', if: 'dawa:amira', done: 'dawa:zeinab' }, { node: 'zeinab_mahatta', if: 'hasan:minen', done: 'mahatta:zeinab' }], color: '#7a6a4a', modelo: 'fig_senhora' },
    // #561: 8ª moradora, a Hoda da barraca de kushari na calçada leste em frente à ahwa (o Sayyid só serve chá/café).
    // Corpo keller (mulher, distinto dos outros 7); equilibra a cidade em 4 mulheres e 4 homens.
    { id: 'hoda', role: 'Dona da barraca de kushari', summary: 'Serve kushari quente na calçada, em frente à ahwa do ʿAmm Sayyid; calorosa, ama o próprio prato, não gosta de chá e diz que a Zeinab sabe de tudo.', curriculo: ['arz.can.pedir-comida', 'arz.can.falar-de-gostos', 'arz.gram.negacao-ma-sh'], who: 'hoda', at: { x: 3.2, z: 3 }, node: 'hoda_kushari', done: 'hoda:kushari', capitulos: [{ node: 'hoda_fanus', if: 'fanus:amira', done: 'fanus:hoda' }, { node: 'hoda_roshitta', if: 'roshitta:zeinab', done: 'roshitta:hoda' }, { node: 'hoda_kora', if: 'kora:zeinab', done: 'kora:hoda' }, { node: 'hoda_dikka', if: 'hoda:kushari', done: 'dikka:hoda' }, { node: 'hoda_tilifon', if: 'tilifon:zeinab', done: 'tilifon:hoda' }, { node: 'hoda_dawa', if: 'dawa:zeinab', done: 'dawa:hoda' }], color: '#6a4a3a', modelo: 'keller' },
    // #628: 9º morador, o Omar (motorista de táxi e passagens de trem) na calçada oeste do Suq al-Sagha, perto da
    // entrada sul junto à estação Masr. Corpo base_m (homem adulto, distinto dos outros 8).
    { id: 'omar', role: 'Motorista de táxi e vendedor de passagens', summary: 'Fica perto do arco sul do Suq al-Sagha; chama o visitante de ya basha, começa cedo e conhece os trajetos até a estação Masr.', curriculo: ['arz.can.pedir-servico', 'arz.gram.futuro-ha', 'arz.can.falar-de-habitos', 'arz.gram.bi-presente'], who: 'omar', at: { x: 20.3, z: 21 }, node: 'omar_taksi', done: 'omar:taksi', capitulos: [{ node: 'omar_fanus', if: 'fanus:hoda', done: 'fanus:omar' }, { node: 'omar_dikka', if: 'dikka:hoda', done: 'dikka:omar' }, { node: 'omar_kora', if: 'omar:taksi', done: 'kora:omar' }, { node: 'omar_balah', if: 'balah:amira', done: 'balah:omar' }, { node: 'omar_tilifon', if: 'karim:raqam', done: 'tilifon:omar' }, { node: 'omar_mahatta', if: 'mahatta:zeinab', done: 'mahatta:omar' }], color: '#4a5a6a', modelo: 'base_m' },
    // #628: 10ª moradora, a Amira (artesã de lanternas) na calçada norte do Largo do Khan. Corpo fig_turista (mulher
    // adulta, distinto dos outros 9); fecha o Cairo em 10 corpos distintos (5 homens e 5 mulheres).
    { id: 'amira', role: 'Artesã de lanternas', summary: 'Trabalha na calçada norte do Largo do Khan, faz lanternas de cobre, recebe visitas com carinho e oferece chá ou água; é amiga de Zeinab.', curriculo: ['arz.can.localizar-na-casa', 'arz.can.visitar-e-convidar', 'arz.can.oferecer-e-aceitar'], who: 'amira', at: { x: 34, z: -49.5 }, node: 'amira_oda', done: 'amira:oda', capitulos: [{ node: 'amira_dikka', if: 'dikka:omar', done: 'dikka:amira' }, { node: 'amira_roshitta', if: 'roshitta:hoda', done: 'roshitta:amira' }, { node: 'amira_fanus', if: 'amira:oda', done: 'fanus:amira' }, { node: 'amira_balah', if: 'balah:zeinab', done: 'balah:amira' }, { node: 'amira_mahatta', if: 'mahatta:omar', done: 'mahatta:amira' }, { node: 'amira_dawa', if: 'tarek:saydaliyya', done: 'dawa:amira' }], color: '#7a5a6a', modelo: 'fig_turista' },
  ],
  speakers: { sayyid: 'ʿAmm Sayyid', hasan: 'Ḥasan', salma: 'Salma', nadia: 'Nadia', karim: 'Karim', tarek: 'Dr. Tarek', zeinab: 'Zeinab', hoda: 'Hoda', omar: 'Omar', amira: 'Amira' },
  memoria: ['mahatta:', 'dawa:', 'tilifon:', 'balah:', 'kora:', 'roshitta:', 'dikka:', 'fanus:', 'hasan:', 'sayyid:', 'salma:', 'nadia:', 'karim:', 'tarek:', 'zeinab:', 'hoda:', 'omar:', 'amira:'],
  fios: [FIO_FANUS, FIO_DIKKA, FIO_ROSHITTA, FIO_KORA, FIO_BALAH, FIO_TILIFON, FIO_DAWA, FIO_MAHATTA],
  challenges: DESAFIOS_CAIRO,
  dialog: {
    A1: nivel({ ...BASE.A1, ...AHWA.A1, ...MINEN.A1, ...SHANTA.A1, ...SOUK.A1, ...RAQAM.A1, ...SAYDALIYYA.A1, ...SABIL.A1, ...KUSHARI.A1, ...TAKSI.A1, ...ODA.A1, ...FANUS.A1, ...DIKKA.A1, ...ROSHITTA.A1, ...KORA.A1, ...BALAH.A1, ...TILIFON.A1, ...DAWA.A1, ...MAHATTA.A1 }, 'A1'),
    A2: nivel({ ...BASE.A2, ...AHWA.A2, ...MINEN.A2, ...SHANTA.A2, ...SOUK.A2, ...RAQAM.A2, ...SAYDALIYYA.A2, ...SABIL.A2, ...KUSHARI.A2, ...TAKSI.A2, ...ODA.A2, ...FANUS.A2, ...DIKKA.A2, ...ROSHITTA.A2, ...KORA.A2, ...BALAH.A2, ...TILIFON.A2, ...DAWA.A2, ...MAHATTA.A2 }, 'A2'),
    B1: nivel({ ...BASE.B1, ...AHWA.B1, ...MINEN.B1, ...SHANTA.B1, ...SOUK.B1, ...RAQAM.B1, ...SAYDALIYYA.B1, ...SABIL.B1, ...KUSHARI.B1, ...TAKSI.B1, ...ODA.B1, ...FANUS.B1, ...DIKKA.B1, ...ROSHITTA.B1, ...KORA.B1, ...BALAH.B1, ...TILIFON.B1, ...DAWA.B1, ...MAHATTA.B1 }, 'B1'),
  },
  barks: { A1: bark, A2: bark, B1: bark },
  tuning: {
    A1: { marker: true, gloss: 'sempre' },
    A2: { marker: false, gloss: 'toque' },
    B1: { marker: false, gloss: 'ajuda' },
  },
  // Sem \b: em árabe o artigo e as partículas (ال، و، بـ) colam na palavra.
  lexicon: [
    { de: 'السلام عليكم', pt: 'a paz esteja com vocês (issalāmu ʿalēku), cumprimento', re: 'السلام' },
    { de: 'أهلا', pt: 'olá, bem-vindo (ahlan)', re: 'أهلا' },
    { de: 'إزيك', pt: 'tudo bem com você? (izzayyak)', re: 'إزيك' },
    { de: 'صباح الخير', pt: 'bom dia (ṣabāḥ il-xēr); resposta: صباح النور', re: 'صباح' },
    { de: 'آسف', pt: 'desculpa (āsif; mulher: āsfa)', re: 'آسف' },
    { de: 'شاي', pt: 'chá (šāy)', re: 'شاي' },
    { de: 'قهوة', pt: 'café, a bebida e o lugar (ʾahwa: no Cairo ق vira hamza)', re: 'قهوة' },
    { de: 'لو سمحت', pt: 'por favor (law samaḥt)', re: 'لو سمحت' },
    { de: 'شكرا', pt: 'obrigado (šukran)', re: 'شكرا' },
    { de: 'منين', pt: 'de onde (minēn)', re: 'منين' },
    { de: 'برازيلي', pt: 'brasileiro (barazīli; mulher: barazīliyya)', re: 'برازيلي' },
    { de: 'مصري', pt: 'egípcio (maṣri; mulher: maṣriyya)', re: 'مصري' },
    { de: 'جميل', pt: 'bonito, que legal (gamīl: no Cairo ج soa g)', re: 'جميل' },
    { de: 'حبيبي', pt: 'meu querido (ḥabībi), carinho de rua', re: 'حبيبي' },
    // #483: termos dos Módulos 2–4 (posse, objetos, números, preço) que os três moradores novos ensinam.
    { de: 'بتاع', pt: 'de, pertencente a (bitāʿ; fem. بتاعة = bitāʿit; بتاعي = meu, بتاعتك = teu)', re: 'بتاع' },
    { de: 'إيه ده', pt: 'o que é isso? (ʾē da); resposta: ده كتاب = é um livro', re: 'إيه ده' },
    { de: 'عايز', pt: 'querer (ʿāyiz; mulher: عايزة = ʿayza)', re: 'عايز' },
    { de: 'كام', pt: 'quanto? (kām; بكام = por quanto?; الساعة كام = que horas?)', re: 'كام' },
    { de: 'رقم', pt: 'número (raʾam; رقمي = meu número)', re: 'رقم' },
    { de: 'جنيه', pt: 'libra egípcia (ginēh), a moeda do Egito', re: 'جنيه' },
    // #544: termos do Módulo 6.2 (serviços) e do objeto à vista do Dr. Tarek (farmácia, remédio, banco de dinheiro).
    { de: 'صيدلية', pt: 'farmácia (ṣaydaliyya); صيدلي = farmacêutico', re: 'صيدلي' },
    { de: 'دوا', pt: 'remédio (dawa)', re: 'دوا' },
    { de: 'بنك', pt: 'banco de dinheiro (bank; il-bank); o banco de sentar é دكة', re: 'بنك' },
    // #561: termos dos Módulos 5.1/6.1 (onde fica e o caminho: فين، جنب، قدام، ورا، امشي، على طول، يمين، شمال)
    // que a Sitt Zeinab ensina, e do 10.2/9.2/7.2 (pedir comida e gostos: كشري، طبق، بحب، مابحبش، الحساب) da Hoda.
    { de: 'فين', pt: 'onde? (fēn; السبيل فين = onde fica o sabil?)', re: 'فين' },
    { de: 'جنب', pt: 'ao lado de, perto de (gamb; no Cairo ج soa g)', re: 'جنب' },
    { de: 'قدام', pt: 'em frente de, diante de (ʾuddām; قدامك = à sua frente)', re: 'قدام' },
    { de: 'ورا', pt: 'atrás de, detrás de (wara)', re: 'ورا' },
    { de: 'امشي', pt: 'ande! (imši), imperativo de مشي', re: 'امشي' },
    { de: 'على طول', pt: 'reto, direto (ʿala ṭūl); امشي على طول = ande reto', re: 'على طول' },
    { de: 'يمين', pt: 'direita (yimīn); على يمينك = à sua direita', re: 'يمين' },
    { de: 'شمال', pt: 'esquerda (šimāl)', re: 'شمال' },
    { de: 'كشري', pt: 'kushari (kušari), prato egípcio de arroz, lentilha, macarrão e cebola', re: 'كشري' },
    { de: 'طبق', pt: 'prato (ṭabaʾ; طبق كشري = um prato de kushari)', re: 'طبق' },
    { de: 'بحب', pt: 'eu gosto (baḥibb); بحب الكشري = gosto de kushari', re: 'بحب' },
    { de: 'مابحبش', pt: 'eu não gosto (mabaḥibbiš), negação ما…ش do verbo حب', re: 'مابحبش' },
    { de: 'الحساب', pt: 'a conta (il-ḥisāb); الحساب لو سمحت = a conta, por favor', re: 'الحساب' },
    // #628: termos dos Módulos 10.1/7.1 (pedir serviço, futuro com حـ e rotina diária: تذكرة، تاكسي، قطر، حروح، كل يوم،
    // باصحى، بشرب، بدري) do Omar, e dos Módulos 5.2/8.2/9.1 (localizar em casa, visitar e aceitar: ترابيزة، أوضة، اتفضل،
    // نورت، مفيش مشكلة، فانوس) da Amira.
    { de: 'تذكرة', pt: 'passagem, bilhete (tazkara)', re: 'تذكر' },
    { de: 'تاكسي', pt: 'táxi (taksi)', re: 'تاكسي' },
    { de: 'قطر', pt: 'trem (ʾaṭr; no Cairo ق vira hamza)', re: 'قطر' },
    { de: 'حروح', pt: 'eu vou (ḥarūḥ), futuro com حـ + presente', re: 'حروح' },
    { de: 'كل يوم', pt: 'todo dia (kull yōm)', re: 'كل يوم' },
    { de: 'باصحى', pt: 'eu acordo (baṣḥa), rotina com بـ + presente', re: 'باصحى' },
    { de: 'بشرب', pt: 'eu bebo (bašrab), rotina com بـ + presente', re: 'بشرب' },
    { de: 'بدري', pt: 'cedo (badri)', re: 'بدري' },
    { de: 'ترابيزة', pt: 'mesa (tarabēza; على الترابيزة = sobre a mesa)', re: 'ترابيزة' },
    { de: 'أوضة', pt: 'quarto, sala (ʾōḍa; في الأوضة = na sala)', re: 'أوضة' },
    { de: 'اتفضل', pt: 'entre, fique à vontade, aqui está (itfaḍḍal; fem. اتفضلي)', re: 'اتفضل' },
    { de: 'نورت', pt: 'você iluminou, bem-vindo (nawwart)', re: 'نورت' },
    { de: 'مفيش مشكلة', pt: 'sem problema (mafīš muškila)', re: 'مفيش مشكلة' },
    { de: 'فانوس', pt: 'lanterna tradicional egípcia (fānūs; pl. فوانيس)', re: 'فانوس|فوانيس' },
    // #934: termos dos 2 primeiros fios do caderno (fanus e dikka): mesquita, bolsa, banco de madeira e pechincha no Khan.
    { de: 'جامع', pt: 'mesquita (gāmiʿ; no Cairo ج soa g)', re: 'جامع' },
    { de: 'شنطة', pt: 'bolsa, mala (šanṭa)', re: 'شنطة' },
    { de: 'دكة', pt: 'banco de madeira na rua (dikka; diferente de بنك = banco de dinheiro)', re: 'دكة' },
    { de: 'غالي أوي', pt: 'caro demais (ġāli ʾawi), expressão de pechincha', re: 'غالي أوي' },
    { de: 'آخر كلام', pt: 'última palavra, preço final (āxir kalām), expressão de pechincha', re: 'آخر كلام' },
    // #975: termos dos fios 3 e 4 do caderno (roshitta e kora): receita médica e bola de futebol.
    { de: 'روشتة', pt: 'receita médica (rōšitta)', re: 'روشتة' },
    { de: 'كورة', pt: 'bola, futebol (kōra)', re: 'كورة' },
    // #993: termos dos fios 5 e 6 do caderno (balah e tilifon): mercado de frutas, objetos e celular consertado.
    { de: 'بلح', pt: 'tâmaras (balaḥ; بلح مصري = tâmaras egípcias)', re: 'بلح' },
    { de: 'موز', pt: 'bananas (mōz)', re: 'موز' },
    { de: 'كيلو', pt: 'quilo (kīlu)', re: 'كيلو' },
    { de: 'تليفون', pt: 'celular, telefone (tilifōn)', re: 'تليفون' },
    { de: 'ساعة', pt: 'hora, relógio (sāʿa; الساعة كام = que horas?)', re: 'ساعة' },
    { de: 'كتاب', pt: 'livro (kitāb)', re: 'كتاب' },
    { de: 'كراسة', pt: 'caderno (karrāsa)', re: 'كراسة' },
    // #1006: termos dos fios 7 e 8 do caderno (dawa e mahatta): água para o remédio, estação Masr, rua e sabil.
    { de: 'مية', pt: 'água (mayya)', re: 'مية' },
    { de: 'محطة', pt: 'estação (maḥaṭṭa; محطة مصر = estação Masr)', re: 'محطة' },
    { de: 'شارع', pt: 'rua (šāriʿ; شارع المعز = Shari\' al-Muizz)', re: 'شارع' },
    { de: 'سبيل', pt: 'sabil, fonte pública de água (sabīl)', re: 'سبيل' },
  ],
  helpers: { repeat: 'تاني، لو سمحت.', slow: 'شوية شوية، لو سمحت.', bye: 'مع السلامة!', byePt: 'Tchau! (vai em paz)' },
}

export const cairo: CityContent = loadStoryletPack(base, cairoPack as StoryletPackJson)

// #683 · Dicas CEFR da tela de viagem de Dublin (Connolly Station): 3 níveis × 4 = 12 entradas, dados puros no mesmo
// formato de src/content/dicas-viagem.ts (#597), prontas para t5 espalhar no catálogo. Inglês de estação real de Dublin:
// plataforma, painel de partidas, DART para Howth, bagagem/achados e perdidos e conexões. A viagem do jogo é gratuita e
// instantânea, e as dicas dizem isso (nunca vendem bilhete). `vocab` só expõe a palavra para salvar no Caderno (não é
// evidência). Nenhuma dica declara `audioLine`: não há clipe .mp3 gravado, então a UI não habilita áudio.
import type { DicaViagem } from '../core/dicas-viagem.ts'

export const DICAS_VIAGEM_DUBLIN: readonly DicaViagem[] = [
  // ── A1 ────────────────────────────────────────────────────────────────
  { id: 'en-a1-station', cityId: 'dublin', lang: 'en', level: 'A1', phrase: 'Where is Connolly Station?', pt: 'Onde fica a Connolly Station?', context: 'Perguntar o caminho da estação.', vocab: { term: 'the station', pt: 'a estação' } },
  { id: 'en-a1-platform', cityId: 'dublin', lang: 'en', level: 'A1', phrase: 'Is this platform two?', pt: 'Esta é a plataforma dois?', context: 'Confirmar a plataforma de embarque.', vocab: { term: 'the platform', pt: 'a plataforma' } },
  { id: 'en-a1-free', cityId: 'dublin', lang: 'en', level: 'A1', phrase: 'The trip is free.', pt: 'A viagem é gratuita.', context: 'Confirmar que a viagem não custa nada.', vocab: { term: 'free', pt: 'gratuito' } },
  { id: 'en-a1-what-time', cityId: 'dublin', lang: 'en', level: 'A1', phrase: 'What time is the train?', pt: 'A que horas é o trem?', context: 'Perguntar o horário de partida.', vocab: { term: 'the train', pt: 'o trem' } },
  // ── A2 ────────────────────────────────────────────────────────────────
  { id: 'en-a2-change', cityId: 'dublin', lang: 'en', level: 'A2', phrase: 'Excuse me, where do I change for the DART?', pt: 'Com licença, onde eu troco para o DART?', context: 'Perguntar sobre conexões com o trem do litoral.', vocab: { term: 'to change trains', pt: 'trocar de trem' } },
  { id: 'en-a2-howth', cityId: 'dublin', lang: 'en', level: 'A2', phrase: 'The DART to Howth leaves from platform five.', pt: 'O DART para Howth sai da plataforma cinco.', context: 'Entender o anúncio de partida.' },
  { id: 'en-a2-lost-bag', cityId: 'dublin', lang: 'en', level: 'A2', phrase: 'I left my suitcase on the train. Where is lost property?', pt: 'Esqueci minha mala no trem. Onde fica o achados e perdidos?', context: 'Pedir ajuda com bagagem esquecida.', vocab: { term: 'lost property', pt: 'achados e perdidos' } },
  { id: 'en-a2-how-long', cityId: 'dublin', lang: 'en', level: 'A2', phrase: 'How long does the trip take?', pt: 'Quanto tempo leva a viagem?', context: 'Perguntar a duração do trajeto.', vocab: { term: 'the trip', pt: 'a viagem' } },
  // ── B1 ────────────────────────────────────────────────────────────────
  { id: 'en-b1-delayed', cityId: 'dublin', lang: 'en', level: 'B1', phrase: 'Could you tell me whether the next train is running late?', pt: 'Você poderia me dizer se o próximo trem está atrasado?', context: 'Perguntar educadamente sobre atrasos.', vocab: { term: 'running late', pt: 'atrasado' } },
  { id: 'en-b1-departures', cityId: 'dublin', lang: 'en', level: 'B1', phrase: 'The departures board shows which platform each train leaves from.', pt: 'O painel de partidas mostra de qual plataforma sai cada trem.', context: 'Ler o painel da estação.', vocab: { term: 'the departures board', pt: 'o painel de partidas' } },
  { id: 'en-b1-luggage', cityId: 'dublin', lang: 'en', level: 'B1', phrase: 'If you find a bag with no owner, hand it in at the information desk rather than leaving it on the platform.', pt: 'Se encontrar uma bolsa sem dono, entregue no balcão de informações em vez de deixá-la na plataforma.', context: 'Entender o aviso sobre bagagem desacompanhada.', vocab: { term: 'to hand in', pt: 'entregar (a um responsável)' } },
  { id: 'en-b1-why-dart', cityId: 'dublin', lang: 'en', level: 'B1', phrase: 'I’m taking the DART because it runs along the coast all the way to Howth.', pt: 'Vou pegar o DART porque ele vai pelo litoral até Howth.', context: 'Explicar a escolha do trajeto.' },
]

// Conteúdo da 2ª cidade (Strasbourg): mesma engine, idioma francês, mapa próprio.
// Mantém apenas Madame Roux em `npcs` e usa o estojo de acordeão em `spots` para não duplicar Théo com o PR #46.
import { HENRI } from './strasbourg-henri.ts'
import { comOpcoesExtras, EXTRAS_STRASBOURG } from './opcoes-extras.ts'
import { PROVA_HENRI } from './provas-elo.ts'
import type { Choice, CityContent, Dialog, FlagCond, Level, Line, MotifCue, NpcDef } from '../core/types.ts'
import { loadStoryletPack, type StoryletPackJson } from '../core/storylets.ts'
import { DESAFIO_ROUX, DESAFIO_THEO_BIS } from './desafios.ts'
import { DEDICACE, ECOS_THEO } from './strasbourg-dedicace.ts'
import { APRENDIZ, ECOS_APRENDIZ, FIOS_APRENDIZ, VOLTAM } from './strasbourg-aprendiz.ts'
import strasbourgPack from './data/strasbourg-storylets.json' with { type: 'json' }
import { FIOS_ROUX, ROUX_CAPS } from './strasbourg-roux.ts'
import { ECOS_ROUX_THEO, ESCOLHAS_THEO_POS_BIS, THEO_CAPS } from './strasbourg-theo.ts'
import { FIOS_HENRI, HENRI_CAPS, ecosHenri } from './strasbourg-henri-caps.ts'
import { FIOS_JORIS, JORIS_CAPS } from './strasbourg-joris.ts'
import { FIOS_PRACA, PRACA, ecosPraca } from './strasbourg-praca.ts'
import { ECOS_PONTS, ENTRADA_THEO_PONTS, FIO_PONTS, PONTS, SPOT_PONTS } from './strasbourg-ponts.ts'
import { ECOS_GRAVURE, FIO_GRAVURE, GRAVURE, SPOT_GRAVURE, VOLTAM_GRAVURE } from './strasbourg-gravure.ts'
import { ECOS_FENETRES, ENTRADA_THEO_FENETRES, FENETRES, FIO_FENETRES, SPOT_FENETRES, VOLTAM_FENETRES } from './strasbourg-fenetres.ts'
import { ECOS_HORLOGE, ENTRADA_THEO_HORLOGE, FIO_HORLOGE, HORLOGE, SPOT_HORLOGE, VOLTAM_HORLOGE } from './strasbourg-horloge.ts'
import { CURRICULO_MATHIS, ECOS_MATHIS, WINSTUB } from './strasbourg-winstub.ts'
import { ECOS_FOURNEE, FIO_FOURNEE, FOURNEE, VOLTAM_FOURNEE } from './strasbourg-fournee.ts'
import { CURRICULO_ODILE, ODILE } from './strasbourg-odile.ts'
import { CURRICULO_COLETTE, COLETTE } from './strasbourg-colette.ts'
import { CURRICULO_ETIENNE, ETIENNE } from './strasbourg-etienne.ts'
import { CURRICULO_MARGUERITE, ECOS_MARGUERITE, MARGUERITE } from './strasbourg-marguerite.ts'
import { TAREFAS_STRASBOURG } from './strasbourg-tarefas.ts'

const ESTREIA_MOTIFS: MotifCue[] = [
  { id: 'valsa', label: 'Prévia: valsa tranquila' },
  { id: 'alegre', label: 'Prévia: tema animado' },
]

const ESTREIA_SOM_MOTIFS: MotifCue[] = [
  { id: 'valsa', label: 'Valsa de estreia', if: 'theo:estilo-valsa' },
  { id: 'alegre', label: 'Tema animado de estreia', if: ['theo:estilo-alegre', '!theo:estilo-valsa'] },
]

const RETORNO_MOTIFS: MotifCue[] = [
  { id: 'valsa', label: 'Lembrança: valsa tranquila (seu pedido anterior)', if: 'theo:estilo-valsa' },
  { id: 'alegre', label: 'Alternativa: tema animado (surpresa)', if: 'theo:estilo-valsa' },
  { id: 'alegre', label: 'Lembrança: tema animado (seu pedido anterior)', if: ['theo:estilo-alegre', '!theo:estilo-valsa'] },
  { id: 'valsa', label: 'Alternativa: valsa tranquila (surpresa)', if: ['theo:estilo-alegre', '!theo:estilo-valsa'] },
]

const TOCAR_MOTIFS: MotifCue[] = [
  { id: 'valsa', label: '« Valse du Quai de l’Ill »', if: 'theo:bis-tocou-valsa' },
  { id: 'alegre', label: '« Danse des Ponts Couverts »', if: 'theo:bis-tocou-alegre' },
]

const POS_BIS_MOTIFS: MotifCue[] = [
  { id: 'valsa', label: '« Valse du Quai de l’Ill »' },
  { id: 'alegre', label: '« Danse des Ponts Couverts »' },
]

interface DedicationSpec {
  target: 'roux' | 'lena' | 'viajantes'
  noteTarget: string
  de: string
  pt: string
  producoes: string[]
  reply: Line[]
}

const BIS_VARIANTS: readonly { cond: FlagCond; title: string; mode: string }[] = [
  { cond: ['theo:bis-tocou-valsa', 'theo:bis-repetir'], title: '« Valse du Quai de l’Ill »', mode: 'repetido' },
  { cond: ['theo:bis-tocou-valsa', '!theo:bis-repetir'], title: '« Valse du Quai de l’Ill »', mode: 'surpresa' },
  { cond: ['!theo:bis-tocou-valsa', 'theo:bis-repetir'], title: '« Danse des Ponts Couverts »', mode: 'repetido' },
  { cond: ['!theo:bis-tocou-valsa', '!theo:bis-repetir'], title: '« Danse des Ponts Couverts »', mode: 'surpresa' },
]

function dedicationChoices(specs: readonly DedicationSpec[]): Choice[] {
  const out: Choice[] = []
  for (const v of BIS_VARIANTS) {
    for (const s of specs) {
      out.push({
        de: s.de,
        pt: s.pt,
        ok: true,
        if: v.cond,
        producoes: s.producoes,
        set: [`theo:dedicatoria:${s.target}`, 'theo:bis-concluido'],
        rewardOnce: 'theo:bis-recompensado',
        reward: {
          xp: 15,
          item: 'dedicatoria-ill',
          collect: 'cancao-alsacia',
          friend: 'Théo',
          stat: { cultura: 2 },
          provenance: {
            city: 'strasbourg',
            npc: 'Théo',
            story: `Bis à beira do Ill: ${v.title}`,
            note: `${v.mode} · dedicada ${s.noteTarget}`,
          },
        },
        reply: s.reply,
        effect: 'fechar',
      })
    }
  }
  return out
}

const A1: Dialog = {
  roux_oi: {
    curriculo: ['fr.can.cumprimentar', 'fr.can.pedir-comida'],
    lines: [{ who: 'roux', de: 'Bonjour ! Un croissant ?', pt: 'Bom dia! Um croissant?' }],
    choices: [
      { de: 'Oui, s’il vous plaît !', pt: 'Sim, por favor!', ok: true, producoes: ['Je voudrais un croissant.'], next: 'roux_pago' },
      { de: 'Ein Brezel?', pt: 'Um pretzel?', ok: false, reply: [{ who: 'roux', de: 'Ah, l’allemand ! Ici, on parle français. Un croissant ?', pt: 'Ah, alemão! Aqui se fala francês. Um croissant?' }] },
    ],
  },
  roux_pago: {
    curriculo: ['fr.can.preco'],
    lines: [{ who: 'roux', de: 'Un euro vingt, merci !', pt: 'Um euro e vinte, obrigada!' }],
    choices: [{
      de: 'Merci, au revoir !', pt: 'Obrigado, tchau!', ok: true, cost: 120,
      reward: { item: 'croissant', xp: 10 },
      consequences: { npcId: 'roux', completeStorylet: 'roux-encontro', affinityDelta: 1 },
      effect: 'fim',
    }],
  },
  theo_estreia: {
    curriculo: ['fr.can.musica', 'fr.can.preferencias', 'fr.can.apresentar-se'],
    rewardOnly: true,
    motifs: ESTREIA_MOTIFS,
    lines: [
      { who: 'theo', de: 'Salut ! Moi, c’est Théo. J’ai posé mon étui d’accordéon près de la rivière l’Ill.', pt: 'Oi! Eu sou o Théo. Deixei meu estojo de acordeão perto do rio l’Ill.' },
      { who: 'theo', de: 'Tu veux une valse calme ou une musique joyeuse ?', pt: 'Você quer uma valsa calma ou uma música alegre?' },
    ],
    choices: [
      {
        de: 'Une valse calme, s’il te plaît.',
        pt: 'Uma valsa calma, por favor.',
        ok: true,
        producoes: ['Joue une valse douce.', 'Je préfère une mélodie tranquille.'],
        set: ['theo:estilo-valsa'],
        consequences: { unsetFlags: ['theo:estilo-alegre'] },
        next: 'theo_estreia_som',
      },
      {
        de: 'Une musique joyeuse !',
        pt: 'Uma música alegre!',
        ok: true,
        producoes: ['Je veux un air entraînant.', 'Joue quelque chose de vif.'],
        set: ['theo:estilo-alegre'],
        consequences: { unsetFlags: ['theo:estilo-valsa'] },
        next: 'theo_estreia_som',
      },
      {
        de: 'C’est quoi cette rivière ?',
        pt: 'Que rio é esse?',
        ok: true,
        info: true,
        reply: [{ who: 'theo', de: 'C’est l’Ill ! Elle traverse Strasbourg près de la cathédrale.', pt: 'É o l’Ill! Ele atravessa Strasbourg perto da catedral.' }],
      },
      {
        de: 'Je veux un billet de train.',
        pt: 'Quero um bilhete de trem.',
        ok: false,
        reply: [{ who: 'theo', de: 'Je suis musicien, pas la gare ! Tu veux une valse calme ou une musique joyeuse ?', pt: 'Sou músico, não a estação! Você quer uma valsa calma ou uma música alegre?' }],
      },
    ],
  },
  theo_estreia_som: {
    curriculo: ['fr.can.agradecer'],
    rewardOnly: true,
    motifs: ESTREIA_SOM_MOTIFS,
    lines: [
      { who: 'theo', de: 'Voilà une valse calme au bord de la rivière !', pt: 'Aqui vai uma valsa calma à beira do rio!', if: 'theo:estilo-valsa' },
      { who: 'theo', de: 'Et voilà une musique joyeuse pour le quai !', pt: 'E aqui vai uma música alegre para o cais!', if: ['theo:estilo-alegre', '!theo:estilo-valsa'] },
      { who: 'theo', de: 'Tu aimes la musique ? Reviens plus tard pour un bis !', pt: 'Você gosta da música? Volte mais tarde para um bis!' },
    ],
    choices: [
      {
        de: 'Oui, bravo Théo ! Merci !',
        pt: 'Sim, bravo Théo! Obrigado!',
        ok: true,
        producoes: ['C’est super, merci beaucoup.', 'J’adore ta mélodie.'],
        set: ['theo', 'theo:ouviu'],
        consequences: {
          npcId: 'theo', completeStorylet: 'theo-encontro', affinityDelta: 1,
          clues: ['pista:freiburg-musica-alsacia'],
        },
        rewardOnce: 'theo:estreia-recompensada',
        reward: { xp: 10, collect: 'cancao-alsacia', friend: 'Théo', stat: { cultura: 1 } },
        effect: 'fechar',
      },
      {
        de: 'Où est la boulangerie ?',
        pt: 'Onde fica a padaria?',
        ok: false,
        reply: [{ who: 'theo', de: 'Juste derrière, chez Madame Roux ! Mais dis-moi : tu aimes la musique ?', pt: 'Logo atrás, na Madame Roux! Mas me diga: você gosta da música?' }],
      },
    ],
  },
  theo_bis_retorno: {
    curriculo: ['fr.can.repetir-musica', 'fr.can.surpresa'],
    rewardOnly: true,
    motifs: RETORNO_MOTIFS,
    lines: [
      { who: 'theo', de: 'Ah, te revoilà ! Je me souviens : tu as demandé une valse calme.', pt: 'Ah, você voltou! Eu me lembro: você pediu uma valsa calma.', if: 'theo:estilo-valsa' },
      { who: 'theo', de: 'Ah, te revoilà ! Je me souviens : tu as demandé une musique joyeuse.', pt: 'Ah, você voltou! Eu me lembro: você pediu uma música alegre.', if: ['theo:estilo-alegre', '!theo:estilo-valsa'] },
      { who: 'theo', de: 'Pour le bis, je répète ou je te surprends ?', pt: 'Para o bis, eu repito ou faço uma surpresa?' },
    ],
    choices: [
      {
        de: 'Répète la valse calme, s’il te plaît !',
        pt: 'Repita a valsa calma, por favor!',
        ok: true,
        if: 'theo:estilo-valsa',
        producoes: ['Encore la valse douce, merci.', 'Rejoue la mélodie tranquille.'],
        set: ['theo:bis-repetir', 'theo:bis-tocou-valsa'],
        consequences: { unsetFlags: ['theo:bis-surpreender', 'theo:bis-tocou-alegre'] },
        next: 'theo_bis_tocar',
      },
      {
        de: 'Surprends-moi avec la musique joyeuse !',
        pt: 'Me surpreenda com a música alegre!',
        ok: true,
        if: 'theo:estilo-valsa',
        producoes: ['Change pour un air vif.', 'Je veux une surprise rythmée.'],
        set: ['theo:bis-surpreender', 'theo:bis-tocou-alegre'],
        consequences: { unsetFlags: ['theo:bis-repetir', 'theo:bis-tocou-valsa'] },
        next: 'theo_bis_tocar',
      },
      {
        de: 'Répète la musique joyeuse, s’il te plaît !',
        pt: 'Repita a música alegre, por favor!',
        ok: true,
        if: '!theo:estilo-valsa',
        producoes: ['Encore l’air vif, merci.', 'Rejoue la chanson rythmée.'],
        set: ['theo:bis-repetir', 'theo:bis-tocou-alegre'],
        consequences: { unsetFlags: ['theo:bis-surpreender', 'theo:bis-tocou-valsa'] },
        next: 'theo_bis_tocar',
      },
      {
        de: 'Surprends-moi avec la valse calme !',
        pt: 'Me surpreenda com a valsa calma!',
        ok: true,
        if: '!theo:estilo-valsa',
        producoes: ['Change pour une mélodie douce.', 'Je veux une surprise tranquille.'],
        set: ['theo:bis-surpreender', 'theo:bis-tocou-valsa'],
        consequences: { unsetFlags: ['theo:bis-repetir', 'theo:bis-tocou-alegre'] },
        next: 'theo_bis_tocar',
      },
      {
        de: 'Les deux airs ont un titre ?',
        pt: 'As duas músicas têm título?',
        ok: true,
        info: true,
        reply: [{ who: 'theo', de: 'Oui ! La valse s’appelle « Valse du Quai de l’Ill » et la danse « Danse des Ponts Couverts ».', pt: 'Sim! A valsa se chama « Valse du Quai de l’Ill » e a dança « Danse des Ponts Couverts ».' }],
      },
      {
        de: 'Où est la cathédrale ?',
        pt: 'Onde fica a catedral?',
        ok: false,
        reply: [{ who: 'theo', de: 'Juste au nord de la place ! Et pour le bis : je répète ou je te surprends ?', pt: 'Logo ao norte da praça! E para o bis: eu repito ou faço uma surpresa?' }],
      },
    ],
  },
  theo_bis_tocar: {
    curriculo: ['fr.can.dedicar'],
    rewardOnly: true,
    motifs: TOCAR_MOTIFS,
    lines: [
      { who: 'theo', de: 'Tu restes fidèle à la valse calme ! Voici « Valse du Quai de l’Ill » en bis.', pt: 'Você continua fiel à valsa calma! Aqui vai « Valse du Quai de l’Ill » de bis.', if: ['theo:estilo-valsa', 'theo:bis-repetir'] },
      { who: 'theo', de: 'Tu restes fidèle à la musique joyeuse ! Voici « Danse des Ponts Couverts » en bis.', pt: 'Você continua fiel à música alegre! Aqui vai « Danse des Ponts Couverts » de bis.', if: ['theo:estilo-alegre', '!theo:estilo-valsa', 'theo:bis-repetir'] },
      { who: 'theo', de: 'Tu avais choisi la valse calme, mais tu aimes la surprise ! Voici « Danse des Ponts Couverts ».', pt: 'Você tinha escolhido a valsa calma, mas gosta de surpresa! Aqui vai « Danse des Ponts Couverts ».', if: ['theo:estilo-valsa', 'theo:bis-surpreender'] },
      { who: 'theo', de: 'Tu avais choisi la musique joyeuse, mais tu aimes la surprise ! Voici « Valse du Quai de l’Ill ».', pt: 'Você tinha escolhido a música alegre, mas gosta de surpresa! Aqui vai « Valse du Quai de l’Ill ».', if: ['theo:estilo-alegre', '!theo:estilo-valsa', 'theo:bis-surpreender'] },
      { who: 'theo', de: 'J’écris une dédicace sur une carte. Pour qui est ce bis ?', pt: 'Vou escrever uma dedicatória num cartão. Para quem é este bis?' },
    ],
    choices: [
      ...dedicationChoices([
        {
          target: 'roux',
          noteTarget: 'a Madame Roux',
          de: 'Pour Madame Roux !',
          pt: 'Para Madame Roux!',
          producoes: ['Je dédie ce morceau à la boulangère.', 'À la dame des croissants.'],
          reply: [{ who: 'theo', de: 'Noté ! « Pour Madame Roux ». Tiens ta carte de dédicace, merci !', pt: 'Anotado! « Para Madame Roux ». Fique com seu cartão de dedicatória, obrigado!' }],
        },
        {
          target: 'lena',
          noteTarget: 'a Lena (Freiburg)',
          de: 'Pour Lena, à Fribourg !',
          pt: 'Para Lena, em Freiburg!',
          producoes: ['Pour mon amie en Allemagne.', 'À la fille du petit bateau.'],
          reply: [{ who: 'theo', de: 'Super ! « Pour Lena à Fribourg ». Voici ta carte de dédicace !', pt: 'Ótimo! « Para Lena em Freiburg ». Aqui está seu cartão de dedicatória!' }],
        },
        {
          target: 'viajantes',
          noteTarget: 'aos viajantes do Ill',
          de: 'Pour les voyageurs de l’Ill !',
          pt: 'Para os viajantes do Ill!',
          producoes: ['Pour tous les passants du quai.', 'À ceux qui visitent la ville.'],
          reply: [{ who: 'theo', de: 'Belle idée ! « Pour les voyageurs de l’Ill ». Tiens ta carte !', pt: 'Bela ideia! « Para os viajantes do Ill ». Fique com o cartão!' }],
        },
      ]),
      {
        de: 'Je ne veux pas de musique.',
        pt: 'Não quero música.',
        ok: false,
        reply: [{ who: 'theo', de: 'Haha, le bis est déjà joué ! Pour qui j’écris la dédicace : Madame Roux, Lena ou les voyageurs ?', pt: 'Haha, o bis já foi tocado! Para quem escrevo a dedicatória: Madame Roux, Lena ou os viajantes?' }],
      },
    ],
  },
  theo_pos_bis: {
    curriculo: ['fr.can.dedicar'],
    rewardOnly: true,
    motifs: POS_BIS_MOTIFS,
    lines: [
      { who: 'theo', de: 'Salut, mon ami du quai ! Content de te revoir près de l’accordéon.', pt: 'Oi, meu amigo do cais! Que bom ver você de novo perto do acordeão.' },
      { who: 'theo', de: 'Ta dédicace : « Valse du Quai de l’Ill » (bis répété).', pt: 'Sua dedicatória: « Valse du Quai de l’Ill » (bis repetido).', if: ['theo:bis-tocou-valsa', 'theo:bis-repetir'] },
      { who: 'theo', de: 'Ta dédicace : « Valse du Quai de l’Ill » (bis surprise).', pt: 'Sua dedicatória: « Valse du Quai de l’Ill » (bis surpresa).', if: ['theo:bis-tocou-valsa', 'theo:bis-surpreender'] },
      { who: 'theo', de: 'Ta dédicace : « Danse des Ponts Couverts » (bis répété).', pt: 'Sua dedicatória: « Danse des Ponts Couverts » (bis repetido).', if: ['theo:bis-tocou-alegre', 'theo:bis-repetir'] },
      { who: 'theo', de: 'Ta dédicace : « Danse des Ponts Couverts » (bis surprise).', pt: 'Sua dedicatória: « Danse des Ponts Couverts » (bis surpresa).', if: ['theo:bis-tocou-alegre', 'theo:bis-surpreender'] },
      { who: 'theo', de: '« Pour Madame Roux, merci pour les croissants ! — Théo »', pt: '« Para Madame Roux, obrigado pelos croissants! — Théo »', if: 'theo:dedicatoria:roux' },
      { who: 'theo', de: '« Pour Lena à Fribourg, au bord de l’eau ! — Théo »', pt: '« Para Lena em Freiburg, à beira da água! — Théo »', if: 'theo:dedicatoria:lena' },
      { who: 'theo', de: '« Pour les voyageurs de l’Ill ! — Théo »', pt: '« Para os viajantes do Ill! — Théo »', if: 'theo:dedicatoria:viajantes' },
    ],
    choices: [
      {
        de: 'Où sont les Ponts Couverts ?',
        pt: 'Onde ficam as Ponts Couverts?',
        ok: true,
        info: true,
        reply: [{ who: 'theo', de: 'Plus loin sur l’Ill, vers la Petite France ! C’est un très joli quartier de Strasbourg.', pt: 'Mais adiante no l’Ill, rumo à Petite France! É um bairro lindo de Strasbourg.' }],
      },
      {
        de: 'Madame Roux aime ta musique ?',
        pt: 'Madame Roux gosta da sua música?',
        ok: true,
        info: true,
        reply: [{ who: 'theo', de: 'Oui ! Elle écoute l’accordéon depuis sa boulangerie.', pt: 'Sim! Ela ouve o acordeão lá da padaria dela.' }],
      },
      { de: 'Merci Théo, à bientôt !', pt: 'Obrigado Théo, até logo!', ok: true, effect: 'fechar' },
    ],
  },
}

const A2: Dialog = {
  roux_oi: {
    curriculo: ['fr.can.cumprimentar', 'fr.can.pedir-comida'],
    lines: [{ who: 'roux', de: 'Bonjour ! Vous désirez ?', pt: 'Bom dia! O que deseja?' }],
    choices: [
      { de: 'Un croissant, s’il vous plaît.', pt: 'Um croissant, por favor.', ok: true, producoes: ['Je voudrais un croissant.'], next: 'roux_pago' },
      { de: 'Où est la gare ?', pt: 'Onde fica a estação?', ok: false, reply: [{ who: 'roux', de: 'La gare ? Derrière vous ! Mais ici, c’est une boulangerie.', pt: 'A estação? Atrás do senhor! Mas aqui é uma padaria.' }] },
    ],
  },
  roux_pago: {
    curriculo: ['fr.can.preco'],
    lines: [{ who: 'roux', de: 'Voilà. Ça fait un euro vingt.', pt: 'Aqui está. Dá um euro e vinte.' }],
    choices: [{
      de: 'Merci, bonne journée !', pt: 'Obrigado, bom dia!', ok: true, cost: 120,
      reward: { item: 'croissant', xp: 10 },
      consequences: { npcId: 'roux', completeStorylet: 'roux-encontro', affinityDelta: 1 },
      effect: 'fim',
    }],
  },
  theo_estreia: {
    curriculo: ['fr.can.musica', 'fr.can.preferencias', 'fr.can.apresentar-se'],
    rewardOnly: true,
    motifs: ESTREIA_MOTIFS,
    lines: [
      { who: 'theo', de: 'Bonjour ! Je suis Théo, je viens jouer de l’accordéon au bord de la rivière l’Ill.', pt: 'Bom dia! Eu sou o Théo, venho tocar acordeão à beira do rio l’Ill.' },
      { who: 'theo', de: 'Écoute deux mesures si tu veux : tu préfères une valse calme ou un air joyeux ?', pt: 'Ouça dois compassos se quiser: você prefere uma valsa calma ou uma melodia alegre?' },
    ],
    choices: [
      {
        de: 'Je préfère une valse calme, s’il te plaît.',
        pt: 'Eu prefiro uma valsa calma, por favor.',
        ok: true,
        producoes: ['Une mélodie douce pour le quai.', 'Je voudrais une valse tranquille.'],
        set: ['theo:estilo-valsa'],
        consequences: { unsetFlags: ['theo:estilo-alegre'] },
        next: 'theo_estreia_som',
      },
      {
        de: 'Un air joyeux pour animer le quai !',
        pt: 'Uma melodia alegre para animar o cais!',
        ok: true,
        producoes: ['Je voudrais une chanson entraînante.', 'Joue une musique vive.'],
        set: ['theo:estilo-alegre'],
        consequences: { unsetFlags: ['theo:estilo-valsa'] },
        next: 'theo_estreia_som',
      },
      {
        de: 'Pourquoi joues-tu près de l’Ill ?',
        pt: 'Por que você toca perto do l’Ill?',
        ok: true,
        info: true,
        reply: [{ who: 'theo', de: 'L’eau porte bien le son de l’accordéon, et Madame Roux l’entend même de sa boulangerie !', pt: 'A água leva bem o som do acordeão, e Madame Roux escuta até lá da padaria!' }],
      },
      {
        de: 'Je voudrais acheter un croissant.',
        pt: 'Eu gostaria de comprar um croissant.',
        ok: false,
        reply: [{ who: 'theo', de: 'Les croissants sont juste derrière, chez Madame Roux ! Ici, c’est la musique : valse calme ou air joyeux ?', pt: 'Os croissants estão logo atrás, na Madame Roux! Aqui é música: valsa calma ou melodia alegre?' }],
      },
    ],
  },
  theo_estreia_som: {
    curriculo: ['fr.can.agradecer'],
    rewardOnly: true,
    motifs: ESTREIA_SOM_MOTIFS,
    lines: [
      { who: 'theo', de: 'Écoute cette valse calme : l’accordéon suit doucement le courant de l’Ill.', pt: 'Ouça esta valsa calma: o acordeão acompanha suavemente a correnteza do l’Ill.', if: 'theo:estilo-valsa' },
      { who: 'theo', de: 'Voilà un air joyeux ! Même les passants près de la cathédrale marquent le rythme.', pt: 'Aqui vai uma melodia alegre! Até os passantes perto da catedral marcam o ritmo.', if: ['theo:estilo-alegre', '!theo:estilo-valsa'] },
      { who: 'theo', de: 'Cette musique te plaît ? Si tu reviens près de mon étui, je te jouerai un bis.', pt: 'Gostou dessa música? Se voltar perto do meu estojo, eu toco um bis para você.' },
    ],
    choices: [
      {
        de: 'Bravo Théo ! Je reviendrai pour le bis.',
        pt: 'Bravo Théo! Vou voltar para o bis.',
        ok: true,
        producoes: ['C’est magnifique, à tout à l’heure.', 'Merci pour cette chanson.'],
        set: ['theo', 'theo:ouviu'],
        consequences: {
          npcId: 'theo', completeStorylet: 'theo-encontro', affinityDelta: 1,
          clues: ['pista:freiburg-musica-alsacia'],
        },
        rewardOnce: 'theo:estreia-recompensada',
        reward: { xp: 10, collect: 'cancao-alsacia', friend: 'Théo', stat: { cultura: 1 } },
        effect: 'fechar',
      },
      {
        de: 'Combien coûte le concert ?',
        pt: 'Quanto custa o concerto?',
        ok: false,
        reply: [{ who: 'theo', de: 'Rien du tout ! Un merci en français me suffit. Alors, cette musique te plaît ?', pt: 'Nada! Um obrigado em francês já basta. Então, gostou da música?' }],
      },
    ],
  },
  theo_bis_retorno: {
    curriculo: ['fr.can.repetir-musica', 'fr.can.surpresa'],
    rewardOnly: true,
    motifs: RETORNO_MOTIFS,
    lines: [
      { who: 'theo', de: 'Ah, quel plaisir de te revoir ! Je n’ai pas oublié : tu avais choisi une valse calme au bord de l’Ill.', pt: 'Ah, que prazer rever você! Não esqueci: você tinha escolhido uma valsa calma à beira do l’Ill.', if: 'theo:estilo-valsa' },
      { who: 'theo', de: 'Ah, quel plaisir de te revoir ! Je n’ai pas oublié : tu avais choisi un air joyeux près de l’accordéon.', pt: 'Ah, que prazer rever você! Não esqueci: você tinha escolhido uma melodia alegre perto do acordeão.', if: ['theo:estilo-alegre', '!theo:estilo-valsa'] },
      { who: 'theo', de: 'Pour ce bis, tu veux que je répète ton air ou que je te surprenne avec l’autre ?', pt: 'Para este bis, quer que eu repita a sua melodia ou surpreenda você com a outra?' },
    ],
    choices: [
      {
        de: 'Répète la valse calme, j’aime beaucoup cet air.',
        pt: 'Repita a valsa calma, gosto muito dessa melodia.',
        ok: true,
        if: 'theo:estilo-valsa',
        producoes: ['Je veux encore la valse douce.', 'Rejoue le même morceau tranquille.'],
        set: ['theo:bis-repetir', 'theo:bis-tocou-valsa'],
        consequences: { unsetFlags: ['theo:bis-surpreender', 'theo:bis-tocou-alegre'] },
        next: 'theo_bis_tocar',
      },
      {
        de: 'Surprends-moi ! Joue plutôt l’air joyeux.',
        pt: 'Me surpreenda! Toque a melodia alegre desta vez.',
        ok: true,
        if: 'theo:estilo-valsa',
        producoes: ['Changeons de rythme cette fois.', 'Je veux découvrir la danse vive.'],
        set: ['theo:bis-surpreender', 'theo:bis-tocou-alegre'],
        consequences: { unsetFlags: ['theo:bis-repetir', 'theo:bis-tocou-valsa'] },
        next: 'theo_bis_tocar',
      },
      {
        de: 'Répète l’air joyeux, il donne le sourire !',
        pt: 'Repita a melodia alegre, ela dá um sorriso!',
        ok: true,
        if: '!theo:estilo-valsa',
        producoes: ['Je veux encore la chanson entraînante.', 'Rejoue le même rythme vif.'],
        set: ['theo:bis-repetir', 'theo:bis-tocou-alegre'],
        consequences: { unsetFlags: ['theo:bis-surpreender', 'theo:bis-tocou-valsa'] },
        next: 'theo_bis_tocar',
      },
      {
        de: 'Surprends-moi ! Joue plutôt la valse calme.',
        pt: 'Me surpreenda! Toque a valsa calma desta vez.',
        ok: true,
        if: '!theo:estilo-valsa',
        producoes: ['Changeons de rythme avec une mélodie douce.', 'Je veux découvrir la mélodie tranquille.'],
        set: ['theo:bis-surpreender', 'theo:bis-tocou-valsa'],
        consequences: { unsetFlags: ['theo:bis-repetir', 'theo:bis-tocou-alegre'] },
        next: 'theo_bis_tocar',
      },
      {
        de: 'Comment s’appellent tes deux morceaux ?',
        pt: 'Como se chamam as suas duas peças?',
        ok: true,
        info: true,
        reply: [{ who: 'theo', de: 'La valse s’appelle « Valse du Quai de l’Ill », et l’air vif « Danse des Ponts Couverts ».', pt: 'A valsa se chama « Valse du Quai de l’Ill », e a peça animada « Danse des Ponts Couverts ».' }],
      },
      {
        de: 'Je cherche la gare de Strasbourg.',
        pt: 'Estou procurando a estação de Strasbourg.',
        ok: false,
        reply: [{ who: 'theo', de: 'La gare est à l’ouest, derrière la Maison Kammerzell. Mais avant : tu veux que je répète ou que je te surprenne ?', pt: 'A estação fica a oeste, atrás da Maison Kammerzell. Mas antes: quer que eu repita ou faça uma surpresa?' }],
      },
    ],
  },
  theo_bis_tocar: {
    curriculo: ['fr.can.dedicar'],
    rewardOnly: true,
    motifs: TOCAR_MOTIFS,
    lines: [
      { who: 'theo', de: 'Fidèle à ta première valse calme ! Voici en bis « Valse du Quai de l’Ill », rien que pour toi.', pt: 'Fiel à sua primeira valsa calma! Aqui vai de bis « Valse du Quai de l’Ill », só para você.', if: ['theo:estilo-valsa', 'theo:bis-repetir'] },
      { who: 'theo', de: 'Toujours partant pour l’air joyeux ! Voici en bis « Danse des Ponts Couverts ».', pt: 'Sempre animado para a melodia alegre! Aqui vai de bis « Danse des Ponts Couverts ».', if: ['theo:estilo-alegre', '!theo:estilo-valsa', 'theo:bis-repetir'] },
      { who: 'theo', de: 'La dernière fois tu préférais la valse calme, alors quelle belle surprise de changer de rythme ! Voici « Danse des Ponts Couverts ».', pt: 'Da última vez você preferia a valsa calma, que bela surpresa mudar de ritmo! Aqui vai « Danse des Ponts Couverts ».', if: ['theo:estilo-valsa', 'theo:bis-surpreender'] },
      { who: 'theo', de: 'La dernière fois tu adorais l’air joyeux, alors j’aime te surprendre avec la douceur ! Voici « Valse du Quai de l’Ill ».', pt: 'Da última vez você adorava a melodia alegre, então gosto de surpreender com suavidade! Aqui vai « Valse du Quai de l’Ill ».', if: ['theo:estilo-alegre', '!theo:estilo-valsa', 'theo:bis-surpreender'] },
      { who: 'theo', de: 'Je prépare une petite carte de dédicace avec le titre. À qui veux-tu dédier ce bis ?', pt: 'Estou preparando um cartão de dedicatória com o título. A quem você quer dedicar este bis?' },
    ],
    choices: [
      ...dedicationChoices([
        {
          target: 'roux',
          noteTarget: 'a Madame Roux',
          de: 'Pour Madame Roux, à la boulangerie !',
          pt: 'Para Madame Roux, na padaria!',
          producoes: ['Dédie cet air à la boulangère.', 'À notre voisine des croissants.'],
          reply: [{ who: 'theo', de: 'Quelle gentille idée ! J’écris « Pour Madame Roux » sur ta carte de dédicace.', pt: 'Que ideia gentil! Vou escrever « Para Madame Roux » no seu cartão de dedicatória.' }],
        },
        {
          target: 'lena',
          noteTarget: 'a Lena (Freiburg)',
          de: 'Pour mon amie Lena, qui vit à Fribourg.',
          pt: 'Para minha amiga Lena, que mora em Freiburg.',
          producoes: ['Dédie cet air à mon amie allemande.', 'Pour la petite joueuse de bateau.'],
          reply: [{ who: 'theo', de: 'Une dédicace qui traverse le Rhin ! Voilà ta carte pour Lena.', pt: 'Uma dedicatória que atravessa o Reno! Aqui está o seu cartão para a Lena.' }],
        },
        {
          target: 'viajantes',
          noteTarget: 'aos viajantes do Ill',
          de: 'Pour tous les voyageurs qui passent au bord de l’Ill.',
          pt: 'Para todos os viajantes que passam à beira do l’Ill.',
          producoes: ['Dédie cet air aux curieux du quai.', 'À chaque visiteur de Strasbourg.'],
          reply: [{ who: 'theo', de: 'Un bis partagé avec tout le quai ! Voici ta carte de dédicace.', pt: 'Um bis compartilhado com todo o cais! Aqui está o seu cartão de dedicatória.' }],
        },
      ]),
      {
        de: 'Je préfère un ticket de tram.',
        pt: 'Prefiro um bilhete de bonde.',
        ok: false,
        reply: [{ who: 'theo', de: 'Moi je n’ai que ma plume et mon accordéon ! Pour qui est la dédicace ?', pt: 'Eu só tenho minha caneta e meu acordeão! Para quem é a dedicatória?' }],
      },
    ],
  },
  theo_pos_bis: {
    curriculo: ['fr.can.dedicar'],
    rewardOnly: true,
    motifs: POS_BIS_MOTIFS,
    lines: [
      { who: 'theo', de: 'Salut l’habitué du Quai de l’Ill ! Tu passes toujours quand la lumière est belle sur la rivière.', pt: 'Oi, frequentador assíduo do Quai de l’Ill! Você sempre passa quando a luz está bonita no rio.' },
      { who: 'theo', de: 'Tu peux relire ta dédicace : « Valse du Quai de l’Ill » — ton bis fidèle à la valse calme.', pt: 'Pode reler sua dedicatória: « Valse du Quai de l’Ill » — seu bis fiel à valsa calma.', if: ['theo:bis-tocou-valsa', 'theo:bis-repetir'] },
      { who: 'theo', de: 'Tu peux relire ta dédicace : « Valse du Quai de l’Ill » — la belle surprise douce après l’air joyeux.', pt: 'Pode reler sua dedicatória: « Valse du Quai de l’Ill » — a bela surpresa suave depois do tema alegre.', if: ['theo:bis-tocou-valsa', 'theo:bis-surpreender'] },
      { who: 'theo', de: 'Tu peux relire ta dédicace : « Danse des Ponts Couverts » — ton bis fidèle à l’air joyeux.', pt: 'Pode reler sua dedicatória: « Danse des Ponts Couverts » — seu bis fiel ao tema alegre.', if: ['theo:bis-tocou-alegre', 'theo:bis-repetir'] },
      { who: 'theo', de: 'Tu peux relire ta dédicace : « Danse des Ponts Couverts » — la belle surprise vive après la valse calme.', pt: 'Pode reler sua dedicatória: « Danse des Ponts Couverts » — a bela surpresa animada depois da valsa calma.', if: ['theo:bis-tocou-alegre', 'theo:bis-surpreender'] },
      { who: 'theo', de: 'Signée : « Pour Madame Roux, voisine du quai et reine des croissants. — Théo »', pt: 'Assinada: « Para Madame Roux, vizinha do cais e rainha dos croissants. — Théo »', if: 'theo:dedicatoria:roux' },
      { who: 'theo', de: 'Signée : « Pour Lena à Fribourg, d’une rivière à l’autre. — Théo »', pt: 'Assinada: « Para Lena em Freiburg, de um rio a outro. — Théo »', if: 'theo:dedicatoria:lena' },
      { who: 'theo', de: 'Signée : « Pour tous les voyageurs qui s’arrêtent écouter l’Ill. — Théo »', pt: 'Assinada: « Para todos os viajantes que param para ouvir o l’Ill. — Théo »', if: 'theo:dedicatoria:viajantes' },
    ],
    choices: [
      {
        de: 'Qu’est-ce que les Ponts Couverts à Strasbourg ?',
        pt: 'O que são as Ponts Couverts em Strasbourg?',
        ok: true,
        info: true,
        reply: [{ who: 'theo', de: 'Ce sont de vieux ponts de pierre et des tours médiévales sur l’Ill, dans le quartier de la Petite France.', pt: 'São pontes antigas de pedra e torres medievais sobre o l’Ill, no bairro da Petite France.' }],
      },
      {
        de: 'Que conseilles-tu de voir près d’ici ?',
        pt: 'O que você recomenda ver perto daqui?',
        ok: true,
        info: true,
        reply: [{ who: 'theo', de: 'La cathédrale au nord, la Maison Kammerzell juste à gauche et la gare à l’ouest pour rentrer à Fribourg.', pt: 'A catedral ao norte, a Maison Kammerzell logo à esquerda e a estação a oeste para voltar a Freiburg.' }],
      },
      { de: 'Merci pour la musique, Théo. À bientôt sur le quai !', pt: 'Obrigado pela música, Théo. Até logo no cais!', ok: true, effect: 'fechar' },
    ],
  },
}

const B1: Dialog = {
  roux_oi: {
    curriculo: ['fr.can.cumprimentar', 'fr.can.pedir-comida'],
    lines: [{ who: 'roux', de: 'Bonjour ! Les croissants sortent du four, mais il ne reste plus de pains au chocolat.', pt: 'Bom dia! Os croissants estão saindo do forno, mas não sobrou pain au chocolat.' }],
    choices: [
      { de: 'Alors je prends un croissant.', pt: 'Então levo um croissant.', ok: true, producoes: ['Je voudrais un croissant.'], next: 'roux_pago' },
      { de: 'Un pain au chocolat, s’il vous plaît.', pt: 'Um pain au chocolat, por favor.', ok: false, reply: [{ who: 'roux', de: 'Je viens de vous dire qu’il n’y en a plus !', pt: 'Acabei de dizer que não tem mais!' }] },
    ],
  },
  roux_pago: {
    curriculo: ['fr.can.preco'],
    lines: [{ who: 'roux', de: 'Un euro vingt. Vous venez d’arriver ?', pt: 'Um euro e vinte. Acabou de chegar?' }],
    choices: [{
      de: 'Oui, j’arrive de Fribourg en train.', pt: 'Sim, cheguei de Freiburg de trem.', ok: true, cost: 120,
      reward: { item: 'croissant', xp: 10 },
      consequences: { npcId: 'roux', completeStorylet: 'roux-encontro', affinityDelta: 1 },
      effect: 'fim',
    }],
  },
  theo_estreia: {
    curriculo: ['fr.can.musica', 'fr.can.preferencias', 'fr.can.apresentar-se'],
    rewardOnly: true,
    motifs: ESTREIA_MOTIFS,
    lines: [
      { who: 'theo', de: 'Bonjour ! Je m’appelle Théo. Mon étui d’accordéon reste toujours ouvert sur le quai de l’Ill pour accueillir les curieux.', pt: 'Bom dia! Meu nome é Théo. Meu estojo de acordeão fica sempre aberto no cais do l’Ill para acolher os curiosos.' },
      { who: 'theo', de: 'Si je joue un premier morceau pour toi, tu penches plutôt pour une valse calme au fil de l’eau ou pour une musique joyeuse qui fait danser la place ?', pt: 'Se eu tocar uma primeira peça para você, prefere uma valsa calma ao sabor da água ou uma música alegre que faça a praça dançar?' },
    ],
    choices: [
      {
        de: 'Une valse calme ira très bien avec la rivière.',
        pt: 'Uma valsa calma vai combinar muito bem com o rio.',
        ok: true,
        producoes: ['Une mélodie paisible me plairait beaucoup.', 'Je choisis une valse douce.'],
        set: ['theo:estilo-valsa'],
        consequences: { unsetFlags: ['theo:estilo-alegre'] },
        next: 'theo_estreia_som',
      },
      {
        de: 'Allons-y pour une musique joyeuse et pleine d’entrain !',
        pt: 'Vamos de música alegre e cheia de animação!',
        ok: true,
        producoes: ['J’aimerais un air rythmé.', 'Joue une danse alsacienne vive.'],
        set: ['theo:estilo-alegre'],
        consequences: { unsetFlags: ['theo:estilo-valsa'] },
        next: 'theo_estreia_som',
      },
      {
        de: 'D’où viennent tes mélodies alsaciennes ?',
        pt: 'De onde vêm as suas melodias alsacianas?',
        ok: true,
        info: true,
        reply: [{ who: 'theo', de: 'Des bals de village et des chansons de bateliers qui naviguaient entre le Rhin et l’Ill.', pt: 'Dos bailes de vilarejo e das canções de barqueiros que navegavam entre o Reno e o l’Ill.' }],
      },
      {
        de: 'Est-ce que tu répares des bateaux en bois ?',
        pt: 'Você conserta barquinhos de madeira?',
        ok: false,
        reply: [{ who: 'theo', de: 'Ah, tu penses au Bächle de Fribourg ! Ici je manie l’accordéon : valse calme ou musique joyeuse ?', pt: 'Ah, você está pensando no Bächle de Freiburg! Aqui eu toco acordeão: valsa calma ou música alegre?' }],
      },
    ],
  },
  theo_estreia_som: {
    curriculo: ['fr.can.agradecer'],
    rewardOnly: true,
    motifs: ESTREIA_SOM_MOTIFS,
    lines: [
      { who: 'theo', de: 'Tu entends comme cette valse calme ralentit tout le quai de l’Ill ? Je m’en souviendrai si tu repasses.', pt: 'Percebe como essa valsa calma desacelera todo o cais do l’Ill? Vou me lembrar disso se você voltar.', if: 'theo:estilo-valsa' },
      { who: 'theo', de: 'Avec un tempo aussi joyeux, tout le bord de l’Ill s’anime d’un coup ! Je retiens ton goût pour ta prochaine visite.', pt: 'Com um andamento tão alegre, toda a margem do l’Ill se anima de repente! Vou guardar seu gosto para a próxima visita.', if: ['theo:estilo-alegre', '!theo:estilo-valsa'] },
      { who: 'theo', de: 'Ce premier morceau t’a plu ? Si tu reviens au bord de l’eau, je te réserve un vrai bis.', pt: 'Gostou desta primeira peça? Se voltar à beira da água, guardo um bis de verdade para você.' },
    ],
    choices: [
      {
        de: 'Superbe, merci Théo ! Je repasserai écouter ce bis au bord de l’Ill.',
        pt: 'Magnífico, obrigado Théo! Vou passar de novo para ouvir esse bis à beira do l’Ill.',
        ok: true,
        producoes: ['Bravo, ta musique est splendide.', 'J’ai vraiment aimé cette mélodie.'],
        set: ['theo', 'theo:ouviu'],
        consequences: {
          npcId: 'theo', completeStorylet: 'theo-encontro', affinityDelta: 1,
          clues: ['pista:freiburg-musica-alsacia'],
        },
        rewardOnce: 'theo:estreia-recompensada',
        reward: { xp: 10, collect: 'cancao-alsacia', friend: 'Théo', stat: { cultura: 1 } },
        effect: 'fechar',
      },
      {
        de: 'Je dois payer un billet de concert ?',
        pt: 'Preciso pagar ingresso de concerto?',
        ok: false,
        reply: [{ who: 'theo', de: 'Aucun billet ! Un mot aimable en français vaut tous les applaudissements. Alors, ce morceau t’a plu ?', pt: 'Nenhum ingresso! Uma palavra gentil em francês vale todos os aplausos. Então, gostou da peça?' }],
      },
    ],
  },
  theo_bis_retorno: {
    curriculo: ['fr.can.repetir-musica', 'fr.can.surpresa'],
    rewardOnly: true,
    motifs: RETORNO_MOTIFS,
    lines: [
      { who: 'theo', de: 'Tiens, te revoilà sur le quai ! Je me souviens très bien de ta première visite : tu avais préféré une valse calme au bord de l’Ill.', pt: 'Olha, você de volta no cais! Lembro muito bem da sua primeira visita: você tinha preferido uma valsa calma à beira do l’Ill.', if: 'theo:estilo-valsa' },
      { who: 'theo', de: 'Tiens, te revoilà sur le quai ! Je me souviens très bien de ta première visite : tu avais choisi une musique joyeuse pour animer la place.', pt: 'Olha, você de volta no cais! Lembro muito bem da sua primeira visita: você tinha escolhido uma música alegre para animar a praça.', if: ['theo:estilo-alegre', '!theo:estilo-valsa'] },
      { who: 'theo', de: 'Pour ce bis à l’accordéon, préfères-tu que je reprenne le même style ou que je te surprenne en changeant d’ambiance ?', pt: 'Para este bis no acordeão, prefere que eu retome o mesmo estilo ou que eu surpreenda você mudando o clima?' },
    ],
    choices: [
      {
        de: 'Reprends la valse calme, elle va si bien avec la rivière.',
        pt: 'Retome a valsa calma, ela combina tanto com o rio.',
        ok: true,
        if: 'theo:estilo-valsa',
        producoes: ['Je reste fidèle à la valse douce.', 'Rejoue la même ambiance paisible.'],
        set: ['theo:bis-repetir', 'theo:bis-tocou-valsa'],
        consequences: { unsetFlags: ['theo:bis-surpreender', 'theo:bis-tocou-alegre'] },
        next: 'theo_bis_tocar',
      },
      {
        de: 'Surprends-moi en passant à une musique joyeuse !',
        pt: 'Me surpreenda passando para uma música alegre!',
        ok: true,
        if: 'theo:estilo-valsa',
        producoes: ['Changeons d’atmosphère avec un air entraînant.', 'Fais-moi découvrir la danse alsacienne.'],
        set: ['theo:bis-surpreender', 'theo:bis-tocou-alegre'],
        consequences: { unsetFlags: ['theo:bis-repetir', 'theo:bis-tocou-valsa'] },
        next: 'theo_bis_tocar',
      },
      {
        de: 'Reprends la musique joyeuse, son énergie est contagieuse !',
        pt: 'Retome a música alegre, a energia dela é contagiante!',
        ok: true,
        if: '!theo:estilo-valsa',
        producoes: ['Je reste fidèle à la danse entraînante.', 'Rejoue le même tempo dynamique.'],
        set: ['theo:bis-repetir', 'theo:bis-tocou-alegre'],
        consequences: { unsetFlags: ['theo:bis-surpreender', 'theo:bis-tocou-valsa'] },
        next: 'theo_bis_tocar',
      },
      {
        de: 'Surprends-moi en passant à une valse calme au bord de l’eau !',
        pt: 'Me surpreenda passando para uma valsa calma à beira da água!',
        ok: true,
        if: '!theo:estilo-valsa',
        producoes: ['Changeons d’atmosphère avec une mélodie apaisante.', 'Fais-moi entendre la valse douce.'],
        set: ['theo:bis-surpreender', 'theo:bis-tocou-valsa'],
        consequences: { unsetFlags: ['theo:bis-repetir', 'theo:bis-tocou-alegre'] },
        next: 'theo_bis_tocar',
      },
      {
        de: 'Tu as donné un nom à chacun de ces deux airs ?',
        pt: 'Você deu um nome a cada uma dessas duas peças?',
        ok: true,
        info: true,
        reply: [{ who: 'theo', de: 'Bien sûr : la valse s’appelle « Valse du Quai de l’Ill » et la danse vive « Danse des Ponts Couverts ».', pt: 'Claro: a valsa se chama « Valse du Quai de l’Ill » e a dança animada « Danse des Ponts Couverts ».' }],
      },
      {
        de: 'Tu connais les horaires du train pour Fribourg ?',
        pt: 'Você sabe os horários do trem para Freiburg?',
        ok: false,
        reply: [{ who: 'theo', de: 'Il vaut mieux vérifier à la gare, à l’ouest ! D’ici là, pour ce bis : on répète ou tu préfères une surprise ?', pt: 'Melhor conferir na estação, a oeste! Até lá, para este bis: repetimos ou você prefere uma surpresa?' }],
      },
    ],
  },
  theo_bis_tocar: {
    curriculo: ['fr.can.dedicar'],
    rewardOnly: true,
    motifs: TOCAR_MOTIFS,
    lines: [
      { who: 'theo', de: 'Tu restes fidèle à la valse calme de ta première visite ! Écoute ce bis : « Valse du Quai de l’Ill ».', pt: 'Você continua fiel à valsa calma da sua primeira visita! Ouça este bis: « Valse du Quai de l’Ill ».', if: ['theo:estilo-valsa', 'theo:bis-repetir'] },
      { who: 'theo', de: 'Tu gardes le goût de la musique joyeuse que tu m’avais demandée ! Voici en bis « Danse des Ponts Couverts ».', pt: 'Você manteve o gosto pela música alegre que tinha me pedido! Aqui vai de bis « Danse des Ponts Couverts ».', if: ['theo:estilo-alegre', '!theo:estilo-valsa', 'theo:bis-repetir'] },
      { who: 'theo', de: 'Toi qui avais préféré la valse calme la première fois, te voilà prêt pour un virage joyeux ! Voici « Danse des Ponts Couverts ».', pt: 'Você que tinha preferido a valsa calma da primeira vez, eis que topa uma virada alegre! Aqui vai « Danse des Ponts Couverts ».', if: ['theo:estilo-valsa', 'theo:bis-surpreender'] },
      { who: 'theo', de: 'Après l’entrain joyeux de ta première visite, je te fais découvrir le versant paisible : voici « Valse du Quai de l’Ill ».', pt: 'Depois da animação alegre da sua primeira visita, deixo você descobrir o lado sereno: aqui vai « Valse du Quai de l’Ill ».', if: ['theo:estilo-alegre', '!theo:estilo-valsa', 'theo:bis-surpreender'] },
      { who: 'theo', de: 'Je signe toujours une carte de dédicace après un vrai bis. À qui souhaites-tu dédier ce morceau ?', pt: 'Eu sempre assino um cartão de dedicatória depois de um bis de verdade. A quem você deseja dedicar esta peça?' },
    ],
    choices: [
      ...dedicationChoices([
        {
          target: 'roux',
          noteTarget: 'a Madame Roux',
          de: 'Dédions-le à Madame Roux, qui parfume toute la place avec ses croissants.',
          pt: 'Vamos dedicar a Madame Roux, que perfuma toda a praça com seus croissants.',
          producoes: ['Je voudrais l’offrir à la boulangère de la place.', 'Pour la pâtissière voisine.'],
          reply: [{ who: 'theo', de: 'Elle va sourire derrière son comptoir ! Voilà ta carte de dédicace pour Madame Roux.', pt: 'Ela vai sorrir atrás do balcão! Aqui está o seu cartão de dedicatória para Madame Roux.' }],
        },
        {
          target: 'lena',
          noteTarget: 'a Lena (Freiburg)',
          de: 'Pour mon amie Lena à Fribourg, qui adore les histoires au bord de l’eau.',
          pt: 'Para minha amiga Lena em Freiburg, que adora histórias à beira da água.',
          producoes: ['J’aimerais l’offrir à mon amie du Bächle.', 'En souvenir de notre rencontre en Allemagne.'],
          reply: [{ who: 'theo', de: 'Une mélodie qui franchit le Rhin jusqu’à Fribourg ! Voici ta carte signée pour Lena.', pt: 'Uma melodia que cruza o Reno até Freiburg! Aqui está o seu cartão assinado para a Lena.' }],
        },
        {
          target: 'viajantes',
          noteTarget: 'aos viajantes do Ill',
          de: 'Pour tous les voyageurs qui s’arrêtent écouter la ville le long de l’Ill.',
          pt: 'Para todos os viajantes que param para ouvir a cidade ao longo do l’Ill.',
          producoes: ['Offrons-le aux promeneurs du quai.', 'À tous ceux qui traversent Strasbourg.'],
          reply: [{ who: 'theo', de: 'C’est l’esprit même de ce quai ! Garde cette carte de dédicace en souvenir.', pt: 'É o próprio espírito deste cais! Guarde este cartão de dedicatória como lembrança.' }],
        },
      ]),
      {
        de: 'Tu peux plutôt me vendre l’accordéon ?',
        pt: 'Você pode me vender o acordeão em vez disso?',
        ok: false,
        reply: [{ who: 'theo', de: 'Jamais ! Mais je t’offre volontiers la carte de dédicace : Madame Roux, Lena à Fribourg ou les voyageurs de l’Ill ?', pt: 'Jamais! Mas te ofereço com prazer o cartão de dedicatória: Madame Roux, Lena em Freiburg ou os viajantes do Ill?' }],
      },
    ],
  },
  theo_pos_bis: {
    curriculo: ['fr.can.dedicar'],
    rewardOnly: true,
    motifs: POS_BIS_MOTIFS,
    lines: [
      { who: 'theo', de: 'Ah, mon complice du Quai de l’Ill ! On dirait que ce coin près de l’accordéon est devenu notre rendez-vous.', pt: 'Ah, meu cúmplice do Quai de l’Ill! Parece que este canto perto do acordeão virou nosso ponto de encontro.' },
      { who: 'theo', de: 'Voici ta dédicace à relire quand tu veux : « Valse du Quai de l’Ill », ce bis répété dans la douceur.', pt: 'Aqui está sua dedicatória para reler quando quiser: « Valse du Quai de l’Ill », esse bis repetido na suavidade.', if: ['theo:bis-tocou-valsa', 'theo:bis-repetir'] },
      { who: 'theo', de: 'Voici ta dédicace à relire : « Valse du Quai de l’Ill », la surprise apaisée qui a suivi ton air joyeux.', pt: 'Aqui está sua dedicatória para reler: « Valse du Quai de l’Ill », a surpresa serena que seguiu sua melodia alegre.', if: ['theo:bis-tocou-valsa', 'theo:bis-surpreender'] },
      { who: 'theo', de: 'Voici ta dédicace à relire quand tu veux : « Danse des Ponts Couverts », ce bis joyeux repris avec entrain.', pt: 'Aqui está sua dedicatória para reler quando quiser: « Danse des Ponts Couverts », esse bis alegre retomado com animação.', if: ['theo:bis-tocou-alegre', 'theo:bis-repetir'] },
      { who: 'theo', de: 'Voici ta dédicace à relire : « Danse des Ponts Couverts », le virage joyeux qui a surpris tout le quai.', pt: 'Aqui está sua dedicatória para reler: « Danse des Ponts Couverts », a virada alegre que surpreendeu todo o cais.', if: ['theo:bis-tocou-alegre', 'theo:bis-surpreender'] },
      { who: 'theo', de: 'Signée : « Pour Madame Roux, dont la boulangerie veille sur la place et sur nos mélodies. — Théo »', pt: 'Assinada: « Para Madame Roux, cuja padaria guarda a praça e nossas melodias. — Théo »', if: 'theo:dedicatoria:roux' },
      { who: 'theo', de: 'Signée : « Pour Lena à Fribourg : des eaux du Bächle jusqu’au quai de l’Ill, la musique voyage vite. — Théo »', pt: 'Assinada: « Para Lena em Freiburg: das águas do Bächle até o cais do l’Ill, a música viaja rápido. — Théo »', if: 'theo:dedicatoria:lena' },
      { who: 'theo', de: 'Signée : « Pour les voyageurs de l’Ill, qui prennent le temps d’écouter la ville vivre. — Théo »', pt: 'Assinada: « Para os viajantes do Ill, que tiram tempo para ouvir a cidade viver. — Théo »', if: 'theo:dedicatoria:viajantes' },
    ],
    choices: [
      {
        de: 'Pourquoi as-tu choisi les Ponts Couverts pour le titre de ta danse ?',
        pt: 'Por que você escolheu as Ponts Couverts para o título da sua dança?',
        ok: true,
        info: true,
        reply: [{ who: 'theo', de: 'Parce que leurs arches au-dessus de l’Ill résonnent merveilleusement quand on joue près de la Petite France.', pt: 'Porque os arcos sobre o l’Ill ressoam maravilhosamente quando tocamos perto da Petite France.' }],
      },
      {
        de: 'Est-ce que tu joues souvent avec d’autres musiciens ici ?',
        pt: 'Você costuma tocar com outros músicos aqui?',
        ok: true,
        info: true,
        reply: [{ who: 'theo', de: 'Parfois un violoniste nous rejoint le dimanche entre la Maison Kammerzell et la boulangerie de Madame Roux.', pt: 'Às vezes um violinista se junta a nós aos domingos entre a Maison Kammerzell e a padaria da Madame Roux.' }],
      },
      { de: 'Toujours un plaisir de te retrouver au bord de l’Ill, Théo. À bientôt !', pt: 'Sempre um prazer reencontrar você à beira do l’Ill, Théo. Até logo!', ok: true, effect: 'fechar' },
    ],
  },
}

/** Junta a missão da dedicatória e os ecos do Théo (linhas a mais no estojo depois do bis). */
const comDedicatoria = (n: Level, d: Dialog): Dialog => ({
  ...d, ...DEDICACE[n], ...APRENDIZ[n], ...ROUX_CAPS[n], ...THEO_CAPS[n], ...HENRI_CAPS[n], ...JORIS_CAPS[n], ...PRACA[n],
  roux_oi: { ...d.roux_oi, lines: [...d.roux_oi.lines, ECOS_APRENDIZ[n].roux, ...VOLTAM.roux, ...ecosHenri(n).roux] },
  roux_dia: { ...ROUX_CAPS[n].roux_dia, lines: [...ROUX_CAPS[n].roux_dia.lines, ...ecosPraca(n).roux] },
  henri_dia: { ...HENRI_CAPS[n].henri_dia, lines: [...HENRI_CAPS[n].henri_dia.lines, ...ecosPraca(n).henri] },
  theo_pos_bis: {
    ...d.theo_pos_bis,
    lines: [...d.theo_pos_bis.lines, ...ECOS_THEO[n], ECOS_APRENDIZ[n].theo, ...VOLTAM.theo, ...ECOS_ROUX_THEO[n], ...ecosHenri(n).theo, ...ecosPraca(n).theo],
    choices: [...d.theo_pos_bis.choices.slice(0, -1), ...ESCOLHAS_THEO_POS_BIS(n), d.theo_pos_bis.choices[d.theo_pos_bis.choices.length - 1]],
  },
})

/**
 * Fios novos de Estrasburgo (issue #377): as missões `ponts` e `gravure` e quem passa a lembrar delas.
 * Recebe o diálogo já montado (com o Henri) e só acrescenta linhas no fim dos nós antigos.
 */
const comFiosNovos = (n: Level, d: Dialog): Dialog => ({
  ...d, ...PONTS[n], ...GRAVURE[n],
  roux_oi: { ...d.roux_oi, lines: [...d.roux_oi.lines, ECOS_PONTS[n].roux, ECOS_GRAVURE[n].roux, ...VOLTAM_GRAVURE.roux] },
  theo_pos_bis: { ...d.theo_pos_bis, lines: [...d.theo_pos_bis.lines, ECOS_PONTS[n].theo, ECOS_GRAVURE[n].theo, ...VOLTAM_GRAVURE.theo] },
  henri_c2: { ...d.henri_c2, lines: [...d.henri_c2.lines, ECOS_PONTS[n].henri] },
})

/**
 * Fios `fenetres` e `horloge` (issue #427): nós já somados pelo `npm run novo`; aqui só os ecos e as palavras que
 * voltam, no fim dos nós antigos (Madame Roux, Théo depois do bis, Henri no recado e no ofício).
 */
const comFiosCaderno = (n: Level, d: Dialog): Dialog => ({
  ...d,
  roux_oi: { ...d.roux_oi, lines: [...d.roux_oi.lines, ECOS_FENETRES[n].roux, ECOS_HORLOGE[n].roux, ...VOLTAM_HORLOGE.roux] },
  theo_pos_bis: { ...d.theo_pos_bis, lines: [...d.theo_pos_bis.lines, ...VOLTAM_FENETRES.theo] },
  henri_c2: { ...d.henri_c2, lines: [...d.henri_c2.lines, ECOS_FENETRES[n].henri, ECOS_HORLOGE[n].henri] },
  henri_metier: { ...d.henri_metier, lines: [...d.henri_metier.lines, ECOS_FENETRES[n].henri, ECOS_HORLOGE[n].henri] },
})

/**
 * Mathis, garçom da winstub (issue #453): a cena dele e quem lembra dele, no fim dos nós antigos (Madame Roux no
 * balcão; Henri no recado e no ofício). Não edita nenhuma linha antiga.
 */
const comMathis = (n: Level, d: Dialog): Dialog => ({
  ...d, ...WINSTUB[n],
  roux_oi: { ...d.roux_oi, lines: [...d.roux_oi.lines, ECOS_MATHIS[n].roux] },
  henri_c2: { ...d.henri_c2, lines: [...d.henri_c2.lines, ECOS_MATHIS[n].henri] },
  henri_metier: { ...d.henri_metier, lines: [...d.henri_metier.lines, ECOS_MATHIS[n].henri] },
})

/**
 * Fio `fournee` (issue #473): os ecos da fornada compartilhada e a palavra que volta, no fim dos nós antigos
 * (Madame Roux no balcão, Théo depois do bis, Henri no recado e no ofício). Encaixado ANTES de `comMathis`,
 * para que a última linha da Roux continue sendo o eco do Mathis (`mathis:winstub`). Não edita linha antiga.
 */
const comFioFournee = (n: Level, d: Dialog): Dialog => ({
  ...d,
  roux_oi: { ...d.roux_oi, lines: [...d.roux_oi.lines, ECOS_FOURNEE[n].roux, ...VOLTAM_FOURNEE.roux] },
  theo_pos_bis: { ...d.theo_pos_bis, lines: [...d.theo_pos_bis.lines, ECOS_FOURNEE[n].theo] },
  henri_c2: { ...d.henri_c2, lines: [...d.henri_c2.lines, ECOS_FOURNEE[n].henri] },
  henri_metier: { ...d.henri_metier, lines: [...d.henri_metier.lines, ECOS_FOURNEE[n].henri] },
})

/**
 * Três moradores de bairro novos (issue #505): Odile (farmacêutica, rua leste), Colette (feirante, rua do chevet) e
 * Étienne (estudante, descida do Quai de l’Ill). Todos `opcional`: conversam ao chegar perto, mas não roubam a seta nem
 * a dica do enredo (Roux → Estojo → Gare). Só acrescenta os nós novos; não edita nenhuma linha antiga (a última linha
 * da Roux continua sendo o eco do Mathis). As consequências vivem dentro dos próprios nós novos: cada um lembra uma
 * flag existente de Strasbourg e uma flag dos outros dois (ciclo Odile → Colette → Étienne → Odile).
 */
const comMoradores7 = (n: Level, d: Dialog): Dialog => ({ ...d, ...ODILE[n], ...COLETTE[n], ...ETIENNE[n] })

/**
 * O 10º morador com corpo do elenco (issue #540): Marguerite, projecionista aposentada na rua do chevet.
 * `opcional`: conversa ao chegar perto, mas não rouba a seta nem a dica do enredo (Roux → Estojo → Gare).
 * Só acrescenta o nó novo e o eco do Théo no FIM de `theo_pos_bis`; não edita nenhuma linha antiga (a última
 * linha da Roux continua sendo o eco do Mathis, `mathis:winstub`). A Marguerite lembra o bis do Théo
 * (`theo:bis-repetir`/`theo:bis-surpreender`) e o encontro com o Étienne (`etienne:rencontre`); o Théo lembra
 * o gosto dela pelo cinema (`marguerite:cinema`). Nunca reage a `mathis:winstub`.
 */
const comMorador10 = (n: Level, d: Dialog): Dialog => ({
  ...d, ...MARGUERITE[n],
  theo_pos_bis: { ...d.theo_pos_bis, lines: [...d.theo_pos_bis.lines, ...ECOS_MARGUERITE[n]] },
})

const bark = { wie_bitte: { who: 'roux' as const, de: 'Pardon ? Je n’ai pas compris.', pt: 'Como? Não entendi.' } }

const strasbourgBase: CityContent = {
  id: 'strasbourg',
  name: 'Strasbourg · Place de la Cathédrale',
  lang: 'fr',
  challenges: [DESAFIO_ROUX],
  // Pacote de cidade (#620): Strasbourg é a prova de portabilidade do motor — tudo que a UI e o render
  // precisam saber desta cidade está declarado aqui, sem suposições de Freiburg.
  pacote: {
    idioma: { nomeIdioma: 'francês', escrita: 'latina', direcao: 'ltr', subtituloInicio: 'Uma praça viva com vários moradores disponíveis em francês.' },
    marcos: [
      { nome: 'Cathédrale Notre-Dame', at: { x: 0, z: -55 } },
      { nome: 'Maison Kammerzell', at: { x: 17, z: -21 } },
      { nome: 'Ponts Couverts', at: { x: -31, z: 27.5 } },
      { nome: 'Boulangerie Roux', at: { x: 4, z: 16 } },
      { nome: 'Quai de l’Ill' },
    ],
    conexoes: { ligacoes: ['freiburg'] },
    recursos: ['public/modelos/', 'public/voz/', 'public/texturas/chao_strasbourg.jpg'],
    // O bis do Théo é irrepetível (#48): desafios, flags e nós dele atravessam a nova visita.
    preservarEmNovaVisita: {
      desafios: ['strasbourg-theo-bis', 'strasbourg-theo-musica'],
      flags: ['theo'],
      nos: ['theo_'],
    },
  },
  intro: 'Strasbourg! Agora a língua é francês: a banca da Madame Roux fica na praça da catedral, e o estojo de acordeão do Théo espera à beira do rio l’Ill.',
  npcs: [{
    id: 'roux', curriculo: ['fr.can.cumprimentar', 'fr.can.pedir-comida', 'fr.can.preco', 'fr.can.preferencias', 'fr.lex.croissant', 'fr.lex.pain', 'fr.lex.café', 'fr.lex.four'], who: 'roux', at: { x: 6, z: 9.6 }, node: 'roux_oi', done: 'roux', color: '#3a5f8a', apron: '#f0e6d0', work: true, modelo: 'fig_senhora',
    role: 'Padeira (Boulangerie Roux)',
    summary: 'Atende na praça da catedral com croissants quentinhos e conversas em francês.',
    storyletIds: ['roux-encontro', 'roux-retorno'],
    // A dedicatória do bis do Théo (strasbourg-dedicace.ts) passa na frente do croissant: comprar encerra o dia
    // ("fim") e a visita nova só guarda as flags `theo:*` (resetCityVisit), por isso o fio usa `theo:roux:*`.
    capitulos: [
      { node: 'roux_dedicace', if: 'theo:dedicatoria:roux', done: 'theo:roux:recu', antes: true },
      { node: 'roux_apres', if: ['theo:roux:recu', 'theo:roux:conte'], done: 'theo:roux:apres', antes: true },
      { node: 'roux_bis_autre', if: 'theo:dedicatoria:lena', done: 'theo:roux:curieuse', antes: true },
      { node: 'roux_bis_autre', if: 'theo:dedicatoria:viajantes', done: 'theo:roux:curieuse', antes: true },
      // Fios `ponts` e `gravure` (strasbourg-ponts.ts, strasbourg-gravure.ts): só abrem com a placa lida.
      { node: 'roux_ponts', if: 'ponts:placa', done: 'ponts:roux', antes: true },
      { node: 'roux_baguette', if: 'gravure:placa', done: 'gravure:baguette', antes: true },
      // Fio `horloge` (strasbourg-horloge.ts): só abre com a placa do relógio lida.
      { node: 'roux_horloge', if: 'horloge:placa', done: 'horloge:roux', antes: true },
      // Fio `fournee` (strasbourg-fournee.ts): com a tarte do Mathis, o forno assa depois do pão (fio paralelo).
      { node: 'roux_fournee', if: 'fournee:mathis', done: 'fournee:roux', antes: true },
      // Encomenda do Henri (strasbourg-henri-caps.ts): o livro de pão da mãe passa na frente do croissant.
      { node: 'roux_colis_henri', if: 'henri:colis-roux', done: 'roux:colis-henri', antes: true },
      // Pedido da Lucie (strasbourg-praca.ts): o forno de domingo para as tartes flambées passa na frente do croissant.
      { node: 'roux_lucie', if: 'lucie:commande-roux', done: 'roux:lucie', antes: true },
      // Capítulos cotidianos e ritual diário (strasbourg-roux.ts): só abrem de dia e depois do primeiro croissant (`roux`).
      { node: 'roux_four', if: ['roux', '!periodo:noite'], done: 'roux:four', outroDia: true },
      { node: 'roux_quartier', if: ['roux:four', '!periodo:noite'], done: 'roux:quartier', outroDia: true },
      { node: 'roux_weekend', if: ['roux:quartier', '!periodo:noite'], done: 'roux:weekend', outroDia: true },
      { node: 'roux_retour_theo', if: ['roux:weekend', 'theo:recado-ok', '!periodo:noite'], done: 'roux:retour-theo' },
      { node: 'roux_dia', if: '!periodo:noite', done: 'roux:dia', diario: true },
    ],
  },
  // Capítulo 5 do enredo (strasbourg-henri.ts): o bouquiniste Henri recebe a carta do Joris.
  { id: 'henri', curriculo: ['fr.can.cumprimentar', 'fr.can.levar-mensagem', 'fr.can.classificar-livro', 'fr.can.falar-do-trabalho'], who: 'henri', node: 'henri_oi', done: 'henri:c1', if: 'pista:strassburg',
    role: 'Livreiro (Bouquiniste Henri)',
    summary: 'Guarda livros raros em frente à Maison Kammerzell; recebe a carta do Joris e a encomenda de Herr Weber.',
    storyletIds: ['henri-encontro', 'henri-retorno'],
    capitulos: [{ node: 'henri_prova', if: ['elo:fr:pronto', '!periodo:noite'], done: 'henri:prova', diario: true },
    // strasbourg-gravure.ts: com a baguete da Roux, a gravura passa na frente do recado e do ofício (fio paralelo)
    { node: 'henri_gravure', if: 'gravure:baguette', done: 'gravure:henri' },
    // strasbourg-fenetres.ts: com a placa da Maison Kammerzell lida, o cartão-postal (fio paralelo, não bloqueia o recado)
    { node: 'henri_fenetres', if: 'fenetres:placa', done: 'fenetres:henri' },
    { node: 'henri_c2', if: 'henri:lettre', done: 'henri:c2' },
    // strasbourg-aprendiz.ts: depois do recado, o Henri propõe o ofício ("agora não" deixa a proposta de pé)
    { node: 'henri_metier', if: 'henri:c2', done: 'henri:apprenti' },
    // strasbourg-henri-caps.ts: um passo do ofício por dia (nunca no dia da dedicatória) e depois o ritual do aprendiz
    { node: 'henri_caisse', if: ['henri:apprenti', '!periodo:noite'], done: 'henri:caisse', outroDia: true },
    { node: 'henri_gutenberg', if: ['henri:caisse', '!periodo:noite'], done: 'henri:gutenberg', outroDia: true },
    { node: 'henri_cadeau', if: ['henri:gutenberg', '!periodo:noite'], done: 'henri:cadeau', outroDia: true },
    { node: 'henri_colis', if: ['henri:cadeau', '!periodo:noite'], done: 'henri:colis', outroDia: true },
    { node: 'henri_dia', if: ['henri:apprenti', '!periodo:noite'], done: 'henri:dia', diario: true }], at: { x: -17, z: 11.5 }, color: '#5a4a6a', modelo: 'base_old' },
  // strasbourg-joris.ts: o telhado de perto no mesmo sábado, o aprendiz do Henri e a estrada para Colmar noutro sábado.
  { id: 'joris', role: 'Carpinteiro viajante (Walz)', summary: 'Aos sábados troca a madeira de um telhado de trezentos anos diante da catedral; aprende francês como você e segue para Colmar.', curriculo: ['fr.can.falar-do-trabalho', 'fr.can.localizar', 'fr.can.opiniao', 'fr.can.viagem'], who: 'joris', node: 'joris_str', done: 'joris:str-c1', if: ['henri:rdv', 'dia:sab'], capitulos: [
    { node: 'joris_bois', if: 'joris:str-c1', done: 'joris:bois' },
    { node: 'joris_apprenti', if: ['joris:bois', 'henri:apprenti'], done: 'joris:apprenti' },
    { node: 'joris_route', if: ['joris:bois', 'pista:colmar'], done: 'joris:depart', outroDia: true },
  ], at: { x: 10, z: 6 }, color: '#2f2f2f', modelo: 'joris' },
  // Morador de bairro (strasbourg-winstub.ts, #453): Mathis, garçom da winstub na Rue du Vieux-Marché-aux-Poissons.
  // `opcional`: conversa quando o jogador chega perto, mas não rouba a seta nem a dica do enredo (Roux → Estojo → Gare).
  { id: 'mathis', role: 'Garçom da winstub', summary: 'Põe as mesas na calçada e escreve o prato do dia na lousa, a tarte flambée; acolhedor, é amigo do Henri e gosta do acordeão do Théo.', who: 'mathis', at: { x: 26, z: 8 }, node: 'mathis_winstub', done: 'mathis:winstub', color: '#7a2e2e', modelo: 'fig_trabalhador', opcional: true, curriculo: CURRICULO_MATHIS,
    // Fio `fournee` (strasbourg-fournee.ts): depois do prato do dia, a fornada compartilhada; e a partilha do midi.
    capitulos: [
      { node: 'mathis_fournee', if: 'mathis:winstub', done: 'fournee:mathis' },
      { node: 'mathis_fournee_partage', if: 'fournee:roux', done: 'fournee:partage' },
    ] },
  // strasbourg-praca.ts: moradores sempre presentes (sem `pista:strassburg`), para quem entra direto em Strasbourg.
  // O 1º encontro abre a qualquer hora; capítulos e ritual só de dia, como Roux e Henri (a seta não fica presa neles à noite).
  { id: 'lucie', curriculo: ['fr.can.cumprimentar', 'fr.can.pedir-comida', 'fr.can.preco', 'fr.can.comprar-alimentos', 'fr.lex.tarte-flambée', 'fr.lex.jus-de-pomme', 'fr.lex.dîner', 'fr.lex.table'], who: 'lucie', node: 'lucie_oi', done: 'lucie:c1', opcional: true, at: { x: 18, z: 10.5 }, color: '#7a2e3a', apron: '#f4efe4', work: true, modelo: 'player_f', capitulos: [
    { node: 'lucie_repas', if: ['lucie:c1', '!periodo:noite'], done: 'lucie:repas', outroDia: true },
    { node: 'lucie_famille', if: ['lucie:repas', '!periodo:noite'], done: 'lucie:famille', outroDia: true },
    { node: 'lucie_roux', if: ['lucie:famille', '!periodo:noite'], done: 'lucie:roux', outroDia: true },
    { node: 'lucie_merci', if: ['lucie:roux', 'roux:lucie', '!periodo:noite'], done: 'lucie:merci' },
    { node: 'lucie_dia', if: ['lucie:c1', '!periodo:noite'], done: 'lucie:dia', diario: true },
  ] },
  { id: 'bastien', curriculo: ['fr.can.cumprimentar', 'fr.can.localizar', 'fr.can.marcar-encontro', 'fr.can.horas', 'fr.lex.horloge', 'fr.lex.tram', 'fr.lex.cathédrale', 'fr.lex.apôtres'], who: 'bastien', node: 'bastien_oi', done: 'bastien:c1', opcional: true, at: { x: -5, z: -18 }, color: '#4b5d3a', modelo: 'base_m', capitulos: [
    { node: 'bastien_quartiers', if: ['bastien:c1', '!periodo:noite'], done: 'bastien:quartiers', outroDia: true },
    { node: 'bastien_ecole', if: ['bastien:quartiers', '!periodo:noite'], done: 'bastien:ecole', outroDia: true },
    { node: 'bastien_frontiere', if: ['bastien:ecole', '!periodo:noite'], done: 'bastien:frontiere', outroDia: true },
    { node: 'bastien_touriste', if: ['bastien:frontiere', '!periodo:noite'], done: 'bastien:guide', outroDia: true },
    { node: 'bastien_dia', if: ['bastien:c1', '!periodo:noite'], done: 'bastien:dia', diario: true },
  ] },
  // Moradores de bairro (#505): três corpos distintos do acervo, todos `opcional` (conversam ao chegar perto, mas a
  // seta e a dica do enredo seguem Roux → Estojo → Gare). Posições 6, 7 e 8; os seis anteriores ficam intactos.
  { id: 'odile', role: 'Farmacêutica', summary: 'Atende no balcão da pharmacie da cruz verde; cuidadosa, manda beber água com o remédio e sabe as novidades do Henri e do Étienne.', who: 'odile', at: { x: 38.5, z: -28 }, node: 'odile_pharmacie', done: 'odile:conseil', color: '#2e6b5a', modelo: 'keller', opcional: true, curriculo: CURRICULO_ODILE },
  { id: 'colette', role: 'Vendedora de frutas', summary: 'Vende maçãs da Alsácia numa banca junto à catedral; simpática e orgulhosa da cidade, fala do relógio da catedral e do mercado de Natal de 1570.', who: 'colette', at: { x: -20, z: -85 }, node: 'colette_marche', done: 'colette:pommes', color: '#8a5a2e', modelo: 'base_young', opcional: true, curriculo: CURRICULO_COLETTE },
  { id: 'etienne', role: 'Estudante, veio de Colmar', summary: 'Estuda em Strasbourg e fica no Quai de l’Ill; sociável, gosta do acordeão alegre do Théo e tem irmã morando na cidade e irmão em Colmar.', who: 'etienne', at: { x: 27.5, z: 18 }, node: 'etienne_quai', done: 'etienne:rencontre', color: '#3a4a7a', modelo: 'fig_estudante', opcional: true, curriculo: CURRICULO_ETIENNE },
  // Moradora de bairro (#540): o 10º corpo do elenco (meta final 10), fig_turista (5 mulheres / 5 homens).
  // `opcional`: conversa ao chegar perto, mas a seta e a dica do enredo seguem Roux → Estojo → Gare. Posição 9;
  // os nove anteriores ficam intactos. Metade leste da rua do chevet, atrás da Cathédrale.
  { id: 'marguerite', role: 'Projecionista aposentada', summary: 'Trabalhou no cinema e hoje vive entre filmes e pintura; bem-humorada, adora comédias e vai ver uma exposição no museu à beira do Ill.', who: 'marguerite', at: { x: 26, z: -85 }, node: 'marguerite_chevet', done: 'marguerite:cinema', color: '#6b4a7a', modelo: 'fig_turista', opcional: true, curriculo: CURRICULO_MARGUERITE },
  ],
  spots: [
    {
      id: 'estojo-ill',
      at: { x: 12.5, z: 19.6 },
      label: 'Estojo de acordeão · Théo',
      kind: 'estojo-acordeao',
      speaker: 'theo',
      doneFlag: 'theo:bis-concluido',
      entries: [
        { node: 'theo_mot', if: ['theo:roux:mot', '!theo:roux:mot-lu'] },
        { node: 'theo_surprise', if: ['theo:roux:surprise', '!theo:roux:surprise-vue'] },
        ENTRADA_THEO_PONTS,
        ENTRADA_THEO_FENETRES,
        ENTRADA_THEO_HORLOGE,
        { node: 'theo_recado_roux', if: ['roux:recado-theo', '!theo:recado-ok'] },
        { node: 'theo_pos_bis', if: 'theo:bis-concluido' },
        { node: 'theo_bis_retorno', if: ['theo:estilo-valsa', 'theo:ouviu'] },
        { node: 'theo_bis_retorno', if: ['theo:estilo-alegre', 'theo:ouviu'] },
        { node: 'theo_estreia_som', if: 'theo:estilo-valsa' },
        { node: 'theo_estreia_som', if: 'theo:estilo-alegre' },
        { node: 'theo_estreia' },
      ],
    },
    // strasbourg-praca.ts: placa do Relógio Astronômico (fato real: apóstolos às 12h30), na calçada da Rua do Cais; complementa a plaque-horloge da main (#427) com o mecanismo de 1842.
    {
      id: 'horloge-plaque',
      at: { x: 14, z: 4 },
      label: 'Plaque · Horloge de 1842',
      kind: 'placa',
      speaker: 'plaque',
      doneFlag: 'horloge:lue',
      opcional: true,
      entries: [{ node: 'horloge_plaque' }],
    },
    SPOT_PONTS,
    SPOT_GRAVURE,
    SPOT_FENETRES,
    SPOT_HORLOGE,
  ],
  speakers: { roux: 'Madame Roux', theo: 'Théo', henri: 'Henri', joris: 'Joris', lucie: 'Lucie', bastien: 'Bastien', plaque: 'Plaque', touriste: 'Turista', mathis: 'Mathis', odile: 'Odile', colette: 'Colette', etienne: 'Étienne', marguerite: 'Marguerite' },
  memoria: ['fournee:', 'horloge:', 'fenetres:', 'gravure:', 'ponts:', 'henri:', 'joris:', 'roux:', 'lucie:', 'bastien:', 'mathis:', 'odile:', 'colette:', 'etienne:', 'marguerite:'],
  provaElo: { npc: 'Henri', onde: 'na banca de livros' },
  fios: [
    ...FIOS_APRENDIZ,
    ...FIOS_ROUX,
    ...FIOS_HENRI,
    ...FIOS_JORIS,
    ...FIOS_PRACA,
    { id: 'lettre', titulo: 'A carta do Joris', abre: 'pista:strassburg', etapas: [
      { feito: 'henri:lettre', objetivo: 'Entregue a carta ao Henri, o bouquiniste', onde: 'perto da estação, junto ao balcão das encomendas' },
      { feito: 'henri:rdv', objetivo: 'Volte ao Henri: o Joris deixou um recado', onde: 'banca do Henri' },
      { feito: 'joris:strasbourg', objetivo: 'Encontre o Joris diante da catedral', onde: 'praça da catedral', quando: 'dia:sab' },
    ] },
    FIO_PONTS,
    FIO_GRAVURE,
    FIO_FENETRES,
    FIO_HORLOGE,
    FIO_FOURNEE,
  ],
  dialog: { A1: comOpcoesExtras(comMorador10('A1', comMoradores7('A1', comMathis('A1', comFioFournee('A1', comFiosCaderno('A1', comFiosNovos('A1', { ...comDedicatoria('A1', A1), ...HENRI.A1, ...PROVA_HENRI.A1, henri_prova: { ...PROVA_HENRI.A1.henri_prova, curriculo: ['fr.can.perguntar', 'fr.gram.venir-de', 'fr.can.comprar-alimentos'] }, ...FENETRES.A1, ...HORLOGE.A1, ...FOURNEE.A1 })))))), 'A1', EXTRAS_STRASBOURG), A2: comOpcoesExtras(comMorador10('A2', comMoradores7('A2', comMathis('A2', comFioFournee('A2', comFiosCaderno('A2', comFiosNovos('A2', { ...comDedicatoria('A2', A2), ...HENRI.A2, ...PROVA_HENRI.A2, henri_prova: { ...PROVA_HENRI.A2.henri_prova, curriculo: ['fr.can.perguntar', 'fr.gram.venir-de', 'fr.can.comprar-alimentos'] }, ...FENETRES.A2, ...HORLOGE.A2, ...FOURNEE.A2 })))))), 'A2', EXTRAS_STRASBOURG), B1: comOpcoesExtras(comMorador10('B1', comMoradores7('B1', comMathis('B1', comFioFournee('B1', comFiosCaderno('B1', comFiosNovos('B1', { ...comDedicatoria('B1', B1), ...HENRI.B1, ...PROVA_HENRI.B1, henri_prova: { ...PROVA_HENRI.B1.henri_prova, curriculo: ['fr.can.perguntar', 'fr.gram.venir-de', 'fr.can.comprar-alimentos'] }, ...FENETRES.B1, ...HORLOGE.B1, ...FOURNEE.B1 })))))), 'B1', EXTRAS_STRASBOURG) },
  barks: { A1: bark, A2: bark, B1: bark },
  tuning: {
    A1: { marker: true, gloss: 'sempre' },
    A2: { marker: false, gloss: 'toque' },
    B1: { marker: false, gloss: 'ajuda' },
  },
  lexicon: [
    { de: 'bonjour', pt: 'bom dia', re: 'bonjour' },
    { de: 'le croissant', pt: 'o croissant', re: 'croissant' },
    { de: 'merci', pt: 'obrigado', re: 'merci' },
    { de: 'la lettre', pt: 'a carta', re: 'lettre' },
    { de: 'le toit', pt: 'o telhado', re: '\\btoits?\\b' },
    { de: 'bienvenue', pt: 'bem-vindo', re: '[Bb]ienvenue' },
    { de: 'le cahier', pt: 'o caderno', re: 'cahier' },
    { de: 'la gravure', pt: 'a gravura', re: 'gravures?' },
    { de: 'la cathédrale', pt: 'a catedral', re: 'cathédrale' },
    { de: 'est-ce que', pt: '(marca de pergunta)', re: 'est-ce' },
    { de: 's’il vous plaît', pt: 'por favor', re: 's.il vous pla[îi]t' },
    { de: 'la gare', pt: 'a estação', re: '\\bgare\\b' },
    { de: 'la valse', pt: 'a valsa', re: '\\bvalses?\\b' },
    { de: 'l’accordéon', pt: 'o acordeão', re: 'accordéon' },
    { de: 'la musique', pt: 'a música', re: '\\bmusique\\b' },
    { de: 'la rivière', pt: 'o rio', re: '\\brivière\\b' },
    { de: 'le bis', pt: 'o bis', re: '\\bbis\\b' },
    { de: 'la dédicace', pt: 'a dedicatória', re: '\\bdédicace\\b' },
    { de: 'calme', pt: 'calma / tranquilo', re: '\\bcalmes?\\b' },
    { de: 'joyeux', pt: 'alegre / animado', re: '\\bjoyeu(?:x|se|ses)\\b' },
    { de: 'le mot', pt: 'o bilhete / o recado', re: '\\bmots?\\b' },
    { de: 'la surprise', pt: 'a surpresa', re: '\\bsurprises?\\b' },
    { de: 'le quai', pt: 'o cais', re: '\\bquai\\b' },
    { de: 'la carte', pt: 'o cartão', re: '\\bcartes?\\b' },
    { de: 'le voyageur', pt: 'o viajante', re: '\\bvoyageurs?\\b' },
    { de: 'le tampon', pt: 'o carimbo', re: '\\btampons?\\b' },
    { de: 'la boulangerie', pt: 'a padaria', re: '\\bboulangerie\\b' },
    { de: 'danser', pt: 'dançar', re: '\\bdans(?:er|é|ent|e)(?![a-zà-ÿ])' },
    { de: 'le livre', pt: 'o livro', re: '\\blivres?\\b' },
    { de: 'le métier', pt: 'o ofício', re: '\\bmétier\\b' },
    { de: 'apprendre', pt: 'aprender', re: '\\bappren(?:dre|ez|ds|d)\\b' },
    { de: 'le charpentier', pt: 'o carpinteiro', re: '\\bcharpentier\\b' },
    { de: 'le bouquiniste', pt: 'o livreiro de livros antigos', re: '\\bbouquiniste\\b' },
    { de: 'le pain', pt: 'o pão', re: '\\bpains?\\b' },
    { de: 'le matin', pt: 'a manhã', re: '\\bmatins?\\b' },
    { de: 'l’heure', pt: 'a hora', re: '\\bheures?\\b' },
    { de: 'le prix', pt: 'o preço', re: '\\bprix\\b' },
    { de: 'le temps', pt: 'o tempo / o clima', re: '\\btemps\\b' },
    { de: 'le soleil', pt: 'o sol', re: '\\bsoleil\\b' },
    { de: 'la pluie', pt: 'a chuva', re: '\\bpluie\\b' },
    { de: 'le pont', pt: 'a ponte', re: '\\bponts?\\b' },
    { de: 'la page', pt: 'a página', re: '\\bpages?\\b' },
    { de: 'le cadeau', pt: 'o presente', re: '\\bcadeaux?\\b' },
    { de: 'l’imprimerie', pt: 'a imprensa (de livros)', re: '\\bimprimerie\\b' },
    { de: 'le client', pt: 'o freguês', re: '\\bclient(?:e|s|es)?\\b' },
    { de: 'le bois', pt: 'a madeira', re: '\\bbois\\b' },
    { de: 'l’outil', pt: 'a ferramenta', re: '\\boutils?\\b' },
    { de: 'l’équipe', pt: 'a equipe', re: '(?<![\\p{L}])équipes?(?![\\p{L}])' },
    { de: 'la route', pt: 'a estrada', re: '\\broutes?\\b' },
    { de: 'la tarte flambée', pt: 'a tarte flambée (massa fina com creme e cebola, da Alsácia)', re: '\\btartes? flambées?(?![\\p{L}])' },
    { de: 'le jus de pomme', pt: 'o suco de maçã', re: '\\bjus de pommes?\\b' },
    { de: 'le dîner', pt: 'o jantar / jantar', re: '\\bdîn(?:er|ers|e|ent)(?![\\p{L}])' },
    { de: 'l’horloge', pt: 'o relógio (de torre)', re: '\\bhorloges?\\b' },
    { de: 'l’apôtre', pt: 'o apóstolo', re: '\\bapôtres?\\b' },
    { de: 'le tram', pt: 'o bonde', re: '\\btrams?\\b' },
    { de: 'le four', pt: 'o forno', re: '\\bfours?\\b' },
    { de: 'la flèche', pt: 'a flecha (torre pontuda)', re: '\\bflèches?(?![a-zà-ÿ])' },
    { de: 'la baguette', pt: 'a baguete', re: '\\bbaguettes?\\b' },
    { de: 'bien cuit', pt: 'bem assado', re: '\\bbien cuite?s?\\b' },
    { de: 'la fenêtre', pt: 'a janela', re: '\\bfenêtres?(?![a-zà-ÿ])' },
    { de: 'le musicien', pt: 'o músico', re: '\\bmusiciens?\\b' },
    { de: 'midi et demi', pt: 'meio-dia e meia', re: '\\bmidi et demi\\b' },
    { de: 'le kougelhopf', pt: 'o kougelhopf (bolo da Alsácia)', re: '\\b[Kk]ougelhopfs?\\b' },
    // #505: palavras novas dos três moradores (≥ 3 aparições por nível; (?![a-zà-ÿ]) no fim, não \\b após acento).
    { de: 'le médicament', pt: 'o medicamento', re: '\\bmédicaments?(?![a-zà-ÿ])' },
    { de: 'la pharmacie', pt: 'a farmácia', re: '\\bpharmacies?(?![a-zà-ÿ])' },
    { de: 'la pomme', pt: 'a maçã', re: '\\bpommes?(?![a-zà-ÿ])' },
    { de: 'le kilo', pt: 'o quilo', re: '\\bkilos?(?![a-zà-ÿ])' },
    // #548: « comique » (fr.can.cinema-artes: un film comique) fora da faixa A1/A2; ganha glosa e entra na revisão.
    { de: 'comique', pt: 'cômico / de comédia', re: '\\bcomiques?(?![a-zà-ÿ])' },
  ],
  helpers: { repeat: 'Encore une fois, s’il vous plaît.', slow: 'Plus lentement, s’il vous plaît.', bye: 'Au revoir, à plus tard !', byePt: 'Tchau, até mais!' },
}

const rawStrasbourgPack = strasbourgPack as unknown as StoryletPackJson
const pickExtraDialog = (d?: Dialog): Dialog => Object.fromEntries(
  Object.entries(d ?? {}).filter(([id]) => id !== 'roux_oi' && id !== 'roux_pago'),
)
const strasbourgExtras: StoryletPackJson = {
  cityId: 'strasbourg',
  speakers: rawStrasbourgPack.speakers,
  npcs: (rawStrasbourgPack.npcs ?? []).filter((n: NpcDef) => n.id !== 'roux' && n.id !== 'henri'),
  dialog: {
    A1: pickExtraDialog(rawStrasbourgPack.dialog?.A1),
    A2: pickExtraDialog(rawStrasbourgPack.dialog?.A2),
    B1: pickExtraDialog(rawStrasbourgPack.dialog?.B1),
  },
  lexicon: rawStrasbourgPack.lexicon,
  challenges: [...(rawStrasbourgPack.challenges ?? []).filter(c => c.id !== 'banca-roux'), DESAFIO_THEO_BIS],
  storylets: rawStrasbourgPack.storylets,
  travelLeads: rawStrasbourgPack.travelLeads,
  clueAliases: rawStrasbourgPack.clueAliases,
}

export const strasbourg: CityContent = loadStoryletPack(strasbourgBase, strasbourgExtras)
// Campo da instância de tarefa (o tipo entra no motor). O objeto da cidade carrega os dados sem ramo novo.
Object.assign(strasbourg, { tarefas: TAREFAS_STRASBOURG })

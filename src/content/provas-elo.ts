// Provas de elo (vault specs/elos-e-conquistas.md): quando a evidência passa do elo confirmado, um morador
// faz uma pergunta da cidade. Acertar confirma um tier (`elo:prova-ok`); errar reformula com uma pista e
// nunca rebaixa; "hoje não" fecha sem perder nada. A pergunta muda com o tier que está sendo confirmado.
import type { Dialog, FlagCond, Level } from '../core/types.ts'

interface Pergunta { se: FlagCond; pergunta: Record<Level, string>; pt: string; certa: string; ptCerta: string; producoes: string[]; errada: string; ptErrada: string; pista: Record<Level, string>; ptPista: string }

function prova(quem: string, perguntas: Pergunta[], fala: { abre: Record<Level, string>; ptAbre: string; parabens: Record<Level, string>; ptParabens: string; depois: string; ptDepois: string; sair: string; ptSair: string; tchau: string; ptTchau: string }, curriculo?: string[]) {
  return (n: Level): Dialog[string] => ({
    ...(curriculo ? { curriculo } : {}),
    lines: [
      { who: quem, de: fala.abre[n], pt: fala.ptAbre },
      ...perguntas.map(p => ({ who: quem, if: p.se, de: p.pergunta[n], pt: p.pt })),
    ],
    choices: [
      ...perguntas.map(p => ({ de: p.errada, pt: p.ptErrada, if: p.se, ok: false, reply: [{ who: quem, de: p.pista[n], pt: p.ptPista }] })),
      ...perguntas.map(p => ({
        de: p.certa, pt: p.ptCerta, if: p.se, ok: true, producoes: p.producoes, set: ['elo:prova-ok'], effect: 'fechar' as const,
        reply: [{ who: quem, de: fala.parabens[n], pt: fala.ptParabens }, { who: quem, de: fala.depois, pt: fala.ptDepois }],
      })),
      { de: fala.sair, pt: fala.ptSair, ok: true, producoes: [fala.sair], effect: 'fechar' as const, reply: [{ who: quem, de: fala.tchau, pt: fala.ptTchau }] },
    ],
  })
}

const A = (a1: string, a2: string, b1: string): Record<Level, string> => ({ A1: a1, A2: a2, B1: b1 })

/** Frau Hug, no balcão: perguntas que quem anda por Freiburg sabe responder. */
const hug = prova('hug', [
  { se: '!elo:de:bronze', pergunta: A('Was kostet eine Brezel?', 'Was kostet eine Brezel bei mir?', 'Sagen Sie mal: Was kostet bei mir eine Brezel?'), pt: 'Quanto custa um pretzel aqui?',
    certa: 'Ein Euro zehn.', ptCerta: 'Um euro e dez.', producoes: ['Einen Euro zehn.', 'Ein Euro zehn, bitte.'], errada: 'Zwei Euro.', ptErrada: 'Dois euros.',
    pista: A('Nein, weniger!', 'Nein, weniger! Schauen Sie auf das Schild.', 'Nein, so teuer bin ich nicht! Schauen Sie auf das Schild.'), ptPista: 'Não, menos! Olhe a placa.' },
  { se: ['elo:de:bronze', '!elo:de:prata'], pergunta: A('Wann ist der Stammtisch?', 'Wann ist der Stammtisch in der Weinstube?', 'Wissen Sie, wann in der Weinstube Stammtisch ist?'), pt: 'Quando é o Stammtisch na Weinstube?',
    certa: 'Am Donnerstag.', ptCerta: 'Na quinta.', producoes: ['Donnerstag am Abend.', 'Am Donnerstag, am Abend.'], errada: 'Am Sonntag.', ptErrada: 'No domingo.',
    pista: A('Nein! Fragen Sie Herrn Meier.', 'Sonntag? Nein. Fragen Sie Herrn Meier.', 'Am Sonntag ist hier alles zu. Fragen Sie doch Herrn Meier.'), ptPista: 'Não. Pergunte ao Herr Meier.' },
  { se: ['elo:de:prata', '!elo:de:ouro'], pergunta: A('Wer hat meine alte Form gemacht?', 'Wer hat meine alte Form für Brot gemacht?', 'Wer hat eigentlich meine alte Form für Brot gemacht?'), pt: 'Quem fez a minha forma antiga de pão?',
    certa: 'Herr Vogt.', ptCerta: 'O Herr Vogt.', producoes: ['Herr Vogt hat sie gemacht.', 'Der Opa von Lena.'], errada: 'Herr Meier.', ptErrada: 'O Herr Meier.',
    pista: A('Nein! Fragen Sie Dr. Lenz.', 'Herr Meier macht Käse! Fragen Sie Dr. Lenz.', 'Herr Meier macht Käse, keine Formen. Fragen Sie Dr. Lenz im Archiv.'), ptPista: 'O Meier faz queijo! Pergunte ao Dr. Lenz.' },
  { se: 'elo:de:ouro', pergunta: A('Was passiert im Bächle?', 'Was passiert, wenn man ins Bächle tritt?', 'Und was passiert, wenn man ins Bächle tritt?'), pt: 'O que acontece quando se pisa no Bächle?',
    certa: 'Man heiratet in Freiburg.', ptCerta: 'A pessoa casa em Freiburg.', producoes: ['Man heiratet jemanden aus Freiburg.', 'Dann heiratet man in Freiburg.'], errada: 'Man wird krank.', ptErrada: 'A pessoa fica doente.',
    pista: A('Nein! Das ist eine alte Geschichte.', 'Krank? Nein, es ist eine schöne Legende!', 'Krank? Aber nein, das ist eine schöne alte Legende!'), ptPista: 'Não! É uma lenda bonita.' },
], {
  abre: A('Ihr Deutsch ist besser. Eine Frage?', 'Ihr Deutsch ist besser geworden. Eine kleine Frage?', 'Ihr Deutsch ist richtig besser geworden. Darf ich Ihnen eine kleine Frage stellen?'), ptAbre: 'Seu alemão melhorou. Uma perguntinha?',
  parabens: A('Richtig! Sehr gut!', 'Richtig! Herzlichen Glückwunsch!', 'Ganz richtig! Herzlichen Glückwunsch!'), ptParabens: 'Certo! Parabéns!',
  depois: 'Das ist ein neuer Stempel für Sie.', ptDepois: 'É um carimbo novo para você.',
  sair: 'Heute nicht, danke.', ptSair: 'Hoje não, obrigado.', tchau: 'Kein Problem. Morgen wieder!', ptTchau: 'Sem problema. Amanhã de novo!',
}, ['de.can.fazer-compras-de-alimentos', 'de.can.dizer-dias-da-semana', 'de.can.falar-de-festas-e-tradicoes', 'de.gram.pronome-man'])

/** Henri, na banca: perguntas de Estrasburgo, em francês. */
const henri = prova('henri', [
  { se: '!elo:fr:bronze', pergunta: A('Qui joue au bord de l’Ill?', 'Qui joue de la musique au bord de l’Ill?', 'Tu sais qui joue de la musique au bord de l’Ill?'), pt: 'Quem toca música à beira do Ill?',
    certa: 'Théo.', ptCerta: 'O Théo.', producoes: ['C’est Théo.', 'Théo joue.'], errada: 'Madame Roux.', ptErrada: 'A Madame Roux.',
    pista: A('Non! Elle vend des croissants.', 'Non, elle vend des croissants!', 'Non, Madame Roux vend des croissants!'), ptPista: 'Não! Ela vende croissants.' },
  { se: ['elo:fr:bronze', '!elo:fr:prata'], pergunta: A('Madame Roux vend quoi?', 'Qu’est-ce que Madame Roux vend?', 'Qu’est-ce que Madame Roux vend sur la place?'), pt: 'O que a Madame Roux vende?',
    certa: 'Des croissants.', ptCerta: 'Croissants.', producoes: ['Elle vend des croissants.'], errada: 'Des livres.', ptErrada: 'Livros.',
    pista: A('Non! Les livres, c’est moi!', 'Non, les livres, c’est moi!', 'Non, non, les livres, c’est moi!'), ptPista: 'Não! Os livros sou eu!' },
  { se: 'elo:fr:prata', pergunta: A('Joris vient d’où?', 'D’où vient Joris?', 'Tu te souviens d’où vient la lettre de Joris?'), pt: 'De onde vem o Joris?',
    certa: 'De Fribourg.', ptCerta: 'De Freiburg.', producoes: ['Il vient de Fribourg.'], errada: 'De Paris.', ptErrada: 'De Paris.',
    pista: A('Non! De l’autre côté du Rhin.', 'Non, de l’autre côté du Rhin!', 'Non, de l’autre côté du Rhin, en Allemagne!'), ptPista: 'Não! Do outro lado do Reno.' },
], {
  abre: A('Ton français est meilleur. Une question?', 'Ton français est meilleur. Une petite question?', 'Ton français est vraiment meilleur. Je peux te poser une petite question?'), ptAbre: 'Seu francês melhorou. Uma perguntinha?',
  parabens: A('Oui! C’est juste!', 'Bravo, c’est juste!', 'Bravo, c’est tout à fait juste!'), ptParabens: 'Parabéns, está certo!',
  depois: 'Voilà un nouveau tampon.', ptDepois: 'Aqui, um carimbo novo.',
  sair: 'Pas aujourd’hui, merci.', ptSair: 'Hoje não, obrigado.', tchau: 'Pas de problème. À demain!', ptTchau: 'Sem problema. Até amanhã!',
})

export const PROVA_HUG: Record<Level, Dialog> = { A1: { hug_prova: hug('A1') }, A2: { hug_prova: hug('A2') }, B1: { hug_prova: hug('B1') } }
export const PROVA_HENRI: Record<Level, Dialog> = { A1: { henri_prova: henri('A1') }, A2: { henri_prova: henri('A2') }, B1: { henri_prova: henri('B1') } }

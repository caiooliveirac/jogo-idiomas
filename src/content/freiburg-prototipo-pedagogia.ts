// Dados puros da fatia jogável da missão #1070 em Freiburg: finalista #1 do crivo, "Conta da palavra"
// (lousa de fiado da Frau Hug, quitável também na banca da Frau Yilmaz).
// Zona cidade:freiburg · zero DOM, zero rede, zero áudio inexistente, zero alteração em `semGlosa`.
// Contrato e validação do manifesto: `src/core/prototipo-pedagogia.ts`; motor: `src/core/conta-palavra.ts`.
import type { ContaPalavraDef, PrototipoPedagogiaDef } from '../core/prototipo-pedagogia.ts'

export const CONTAS_FREIBURG: readonly ContaPalavraDef[] = [
  {
    id: 'freiburg-conta-tuete',
    v: 1,
    cityId: 'freiburg',
    lang: 'de',
    modalidade: 'escrita-curta',
    skill: 'escrita',
    termo: 'die Tüte',
    termoPt: 'o saquinho',
    curriculo: [
      'de.lex.Tüte',
      'de.can.fazer-compras-de-alimentos',
      'de.gram.acusativo-basico',
      'de.can.fazer-pedido-cortes',
    ],
    donoNpcId: 'hug',
    donoNome: 'Frau Hug',
    lugarNome: 'Bäckerei Hug',
    transferenciaNpcIds: ['yilmaz'],
    transferenciaNomes: {
      yilmaz: 'Frau Yilmaz · Banca da feira',
    },
    entregaCotidiana: 'Brezel no papel (mesmo sem acertar a palavra)',
    falaAberturaDe: 'Kein Problem! Nimm deine Brezel mit — der Strich bleibt an der Tafel.',
    falaAberturaPt: 'Sem problema! Leve seu pretzel — o risco de giz fica na lousa esperando por você.',
    falaQuitouDe: 'Perfekt! Eine Tüte, bitte — ich wische den Strich von der Tafel!',
    falaQuitouPt: 'Perfeito! Um saquinho, por favor — já apaguei o risco da lousa!',
    falaTransferiuDe: 'Eine Tüte! Frau Hug wird sich freuen — dein Strich in der Bäckerei ist quitt!',
    falaTransferiuPt: 'Um saquinho! A Frau Hug vai ficar feliz — sua conta na padaria está quitada!',
    falaReformaDe: 'Kein Problem! Das heißt: eine Tüte. Nimm deine Brezel mit — der Strich wartet.',
    falaReformaPt: 'Sem problema! Se diz: eine Tüte (um saquinho). Leve seu pretzel — o risco fica esperando.',
    paresErrados: [
      {
        id: 'kaese',
        producoes: ['der Käse', 'Käse', 'einen Käse', 'Käse, bitte'],
        reformulacaoDe: 'Käse? Haha, den hat Herr Meier! Hier brauchst du eine Tüte. Nimm deine Brezel ruhig mit.',
        reformulacaoPt: 'Queijo? Haha, isso é com o Herr Meier! Aqui você precisa de um saquinho (eine Tüte). Leve seu pretzel tranquilo.',
        tag: 'fiado:piada-kaese',
      },
      {
        id: 'boot',
        producoes: ['das Boot', 'Boot', 'ein Boot', 'Boot, bitte'],
        reformulacaoDe: 'Ein Boot für eine Brezel? Nein, eine Tüte! Hier, nimm die Brezel trotzdem.',
        reformulacaoPt: 'Um barco para um pretzel? Não, um saquinho (eine Tüte)! Tome o pretzel mesmo assim.',
        tag: 'fiado:piada-boot',
      },
      {
        id: 'apfel',
        producoes: ['der Apfel', 'Apfel', 'einen Apfel', 'Äpfel'],
        reformulacaoDe: 'Äpfel gibt es bei Frau Yilmaz! Für das Brot brauchst du eine Tüte.',
        reformulacaoPt: 'Maçãs tem na banca da Frau Yilmaz! Para o pão você precisa de um saquinho (eine Tüte).',
        tag: 'fiado:piada-apfel',
      },
    ],
    niveis: {
      A1: {
        situacaoDe: 'Hier ist die Brezel. Und zum Mitnehmen?',
        situacaoPt: 'Aqui está o pretzel. E para levar?',
        lousa: 'die T___ (para levar a Brezel)',
        dicaPt: 'Para pedir o saquinho em alemão: "Eine Tüte, bitte."',
        formaCerta: 'Eine Tüte, bitte.',
        producoesCertas: [
          'die Tüte',
          'Tüte',
          'eine Tüte',
          'Eine Tüte, bitte.',
          'Tüte, bitte',
        ],
        situacaoTransferenciaDe: 'Zwei Äpfel! Brauchen Sie etwas zum Tragen?',
        situacaoTransferenciaPt: 'Duas maçãs! Precisa de algo para carregar?',
        producoesTransferencia: [
          'die Tüte',
          'Tüte',
          'eine Tüte',
          'Eine Tüte, bitte.',
          'Ja, eine Tüte, bitte.',
        ],
      },
      A2: {
        situacaoDe: 'Die Brezel ist warm. Was brauchen Sie noch?',
        situacaoPt: 'O pretzel está quentinho. Do que mais você precisa?',
        lousa: 'Ich hätte gern ___.',
        dicaPt: 'Peça com acusativo: "Ich hätte gern eine Tüte." (ou "Eine Tüte, bitte.")',
        formaCerta: 'Ich hätte gern eine Tüte.',
        producoesCertas: [
          'Ich hätte gern eine Tüte.',
          'Ich brauche eine Tüte.',
          'Ich möchte eine Tüte.',
          'Eine Tüte, bitte.',
          'Haben Sie eine Tüte?',
        ],
        situacaoTransferenciaDe: 'Die Äpfel rollen sonst weg! Wie nehmen Sie sie mit?',
        situacaoTransferenciaPt: 'Senão as maçãs saem rolando! Como você vai levá-las?',
      },
      B1: {
        situacaoDe: 'Auf der Tafel steht noch ein Strich von gestern. Wie bitten Sie darum?',
        situacaoPt: 'Na lousa ainda há um risco de ontem. Como você pede isso?',
        lousa: '— (risco de giz sem legenda)',
        dicaPt: 'Formule um pedido educado completo pelo saquinho: "Könnten Sie mir bitte eine Tüte geben?"',
        formaCerta: 'Könnten Sie mir bitte eine Tüte geben?',
        producoesCertas: [
          'Könnten Sie mir bitte eine Tüte geben?',
          'Ich hätte gern eine Tüte, bitte.',
          'Kann ich bitte eine Tüte haben?',
          'Hätten Sie eine Tüte für mich?',
          'Ich brauche eine Tüte, bitte.',
        ],
        situacaoTransferenciaDe: 'Frau Hug erzählte von Ihrem Strich an der Tafel. Wie fragen Sie hier nach dem Papier?',
        situacaoTransferenciaPt: 'A Frau Hug contou do seu risco na lousa. Como você pede aqui o papel para levar?',
      },
    },
  },
]

/**
 * Manifesto da fatia em Freiburg. Para tirar a mecânica do jogo, troque `ativo` para `false`:
 * a lousa, a nota na margem do Caderno e a rota `?conta=` somem, e as contas salvas ficam intactas.
 */
export const PROTOTIPO_PEDAGOGIA_FREIBURG: PrototipoPedagogiaDef = {
  v: 1,
  id: 'freiburg-prototipo-conta-palavra',
  mecanica: 'conta-palavra',
  missao: 1070,
  finalista: 1,
  cityId: 'freiburg',
  lang: 'de',
  ativo: true,
  niveis: ['A1', 'A2', 'B1'],
  contas: CONTAS_FREIBURG,
}

/** Manifestos que o jogo lê (hoje só Freiburg; outra cidade entra com o próprio arquivo de dados). */
export const PROTOTIPOS_PEDAGOGIA: readonly PrototipoPedagogiaDef[] = [PROTOTIPO_PEDAGOGIA_FREIBURG]

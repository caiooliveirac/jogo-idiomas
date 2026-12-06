// Conversas mais ricas (pedido do Caio, 06/12: "opções muito pobres", conversa imperativa).
// Em cada nó listado entram duas opções a mais, nos três níveis:
//  - `alt`: outra resposta válida, com outra intenção (brincar, perguntar, concordar de outro jeito). Copia os
//    efeitos da resposta certa principal (flags, recompensa, próximo nó) e acrescenta a reação do morador;
//  - `info`: uma pergunta de curiosidade, que responde e some da lista.
// Na banca da Roux (desafio pedagógico de Estrasburgo) só entra a pergunta de curiosidade: a resposta certa ali
// é a evidência medida, e uma segunda saída mudaria o desafio.
// A despedida já existe para toda conversa (helpers.bye). Só dados (T-06); régua: `npm run lexico`.
import type { Choice, Dialog, Level } from '../core/types.ts'

type T = readonly [a1: string, a2: string, b1: string]
interface Fala { who: string; de: T; pt: string }
interface Extra { alt?: { de: T; pt: string; reply: Fala }; info: { de: T; pt: string; reply: Fala } }

const i = (n: Level) => (n === 'A1' ? 0 : n === 'A2' ? 1 : 2)

/** Acrescenta `alt` e `info` aos nós de um nível, sem mexer nas opções que já existem. */
export function comOpcoesExtras(dialog: Dialog, n: Level, extras: Record<string, Extra>): Dialog {
  const out: Dialog = { ...dialog }
  for (const [id, ex] of Object.entries(extras)) {
    const node = dialog[id]
    if (!node) continue
    const principal = node.choices.find(c => c.ok && !c.info)
    if (!principal) continue
    const info: Choice = { de: ex.info.de[i(n)], pt: ex.info.pt, ok: true, info: true, reply: [{ who: ex.info.reply.who, de: ex.info.reply.de[i(n)], pt: ex.info.reply.pt }] }
    if (!ex.alt) { out[id] = { ...node, choices: [...node.choices, info] }; continue }
    // A alternativa herda efeitos e recompensa da principal, mas não as `producoes` (variantes autorais são da principal).
    const { producoes: _p, ...efeitos } = principal
    const alt: Choice = {
      ...efeitos,
      de: ex.alt.de[i(n)], pt: ex.alt.pt,
      reply: [{ who: ex.alt.reply.who, de: ex.alt.reply.de[i(n)], pt: ex.alt.reply.pt }, ...(principal.reply ?? [])],
    }
    out[id] = { ...node, choices: [...node.choices, info, alt] }
  }
  return out
}

const t = (a1: string, a2: string, b1: string): T => [a1, a2, b1]

export const EXTRAS_FREIBURG: Record<string, Extra> = {
  lena_ende: {
    alt: { de: t('Ja! Und morgen gewinne ich!', 'Ja, und morgen gewinne ich!', 'Klar, und morgen gewinne ich, versprochen!'), pt: 'Sim, e amanhã eu ganho!',
      reply: { who: 'lena', de: t('Ha! Das sehen wir!', 'Ha! Das sehen wir morgen!', 'Ha! Das werden wir ja sehen!'), pt: 'Rá! Veremos!' } },
    info: { de: t('Wer hat das Boot gemacht?', 'Wer hat dein Boot gemacht?', 'Wer hat dein Boot eigentlich gemacht?'), pt: 'Quem fez o seu barco?',
      reply: { who: 'lena', de: t('Mein Opa! Aus Holz.', 'Mein Opa! Er macht alles aus Holz.', 'Mein Opa, der macht einfach alles aus Holz.'), pt: 'Meu avô! Ele faz tudo de madeira.' } },
  },
  joris_c2: {
    alt: { de: t('Ja! Aber du baust mir ein Boot!', 'Ja! Aber dafür baust du mir ein Boot!', 'Ja, aber dafür baust du mir ein Boot, okay?'), pt: 'Sim! Mas em troca você me faz um barco!',
      reply: { who: 'joris', de: t('Haha! Gut, mache ich!', 'Haha, gut, das mache ich!', 'Haha, gut, das mache ich! Frau Sommer hat also Platz?'), pt: 'Rá, combinado!' } },
    info: { de: t('Was baust du?', 'Was baust du gerade?', 'Woran arbeitest du gerade?'), pt: 'O que você está fazendo agora?',
      reply: { who: 'joris', de: t('Ein Dach. Und Holz für Mia.', 'Ein Dach für ein altes Haus.', 'Ein Dach für ein altes Haus, und nebenbei Holz für Mia.'), pt: 'Um telhado para uma casa antiga.' } },
  },
  mia_c2: {
    alt: { de: t('Ich komme! Mit Äpfeln!', 'Ich komme, und ich bringe Äpfel mit!', 'Ich komme, und ich bringe dir Äpfel mit!'), pt: 'Eu vou, e levo maçãs!',
      reply: { who: 'mia', de: t('Toll! Äpfel!', 'Toll! Äpfel mag ich!', 'Toll, Äpfel mag ich am liebsten!'), pt: 'Que legal! Adoro maçã!' } },
    info: { de: t('Ist dein Boot schnell?', 'Wie schnell ist dein Boot?', 'Wie schnell ist dein Boot eigentlich?'), pt: 'Seu barco é rápido?',
      reply: { who: 'mia', de: t('Sehr schnell!', 'Sehr schnell! Schneller als das Wasser!', 'Sehr schnell, schneller als das Wasser im Bächle!'), pt: 'Muito! Mais rápido que a água!' } },
  },
  hoffmann_c2: {
    alt: { de: t('Sie ist richtig! Der Doktor sagt es.', 'Sie ist richtig, der Doktor hat gemessen.', 'Sie ist genau richtig, der Doktor hat sie gemessen.'), pt: 'Está certa, o doutor mediu.',
      reply: { who: 'hoffmann', de: t('Gut zu wissen!', 'Gut zu wissen!', 'Gut zu wissen, das beruhigt mich.'), pt: 'Bom saber!' } },
    info: { de: t('Wer ist Herr Gruber?', 'Wer ist eigentlich Herr Gruber?', 'Wer ist dieser Herr Gruber eigentlich?'), pt: 'Quem é o Herr Gruber?',
      reply: { who: 'hoffmann', de: t('Ein Kunde. Alles ist ihm zu klein!', 'Ein Kunde. Für ihn ist alles zu klein!', 'Ein Kunde. Für ihn ist immer alles zu klein!'), pt: 'Um cliente. Para ele tudo é pequeno demais!' } },
  },
  yilmaz_c2: {
    alt: { de: t('Rufen Sie laut! Er hört nicht gut.', 'Rufen Sie laut, Herr Meier hört nicht gut!', 'Rufen Sie laut, Herr Meier hört nicht so gut!'), pt: 'Chame alto, o Herr Meier não ouve bem!',
      reply: { who: 'yilmaz', de: t('Haha, das stimmt!', 'Haha, das stimmt!', 'Haha, da haben Sie recht!'), pt: 'Rá, é verdade!' } },
    info: { de: t('Arbeiten Sie lange hier?', 'Wie lange arbeiten Sie schon hier?', 'Wie lange arbeiten Sie schon auf dem Markt?'), pt: 'Há quanto tempo você trabalha aqui?',
      reply: { who: 'yilmaz', de: t('Seit zwanzig Jahren!', 'Seit zwanzig Jahren, jeden Morgen.', 'Seit zwanzig Jahren, jeden Morgen ab sieben.'), pt: 'Há vinte anos, toda manhã.' } },
  },
  meier_c2: {
    alt: { de: t('Und Sie zahlen die Runde!', 'Und die erste Runde zahlen Sie!', 'Und die erste Runde zahlen dann Sie!'), pt: 'E a primeira rodada é sua!',
      reply: { who: 'meier', de: t('Ha! Na gut!', 'Ha! Na gut, die zahle ich.', 'Ha! Na gut, die zahle ich, versprochen.'), pt: 'Rá! Tá bom, eu pago.' } },
    info: { de: t('Wer hat das gesagt?', 'Wer hat das mit den Brezeln gesagt?', 'Wer hat das mit den Brezeln zuerst gesagt?'), pt: 'Quem falou isso dos pretzels?',
      reply: { who: 'meier', de: t('Herr Gruber. Er redet viel.', 'Herr Gruber. Er redet viel, aber misst nie.', 'Herr Gruber. Er redet viel, aber gemessen hat er nie.'), pt: 'O Herr Gruber. Fala muito, mas nunca mede.' } },
  },
  hug_lena: {
    alt: { de: t('Es war der Schieber. Sagen Sie es Lena?', 'Es war der Schieber, nicht Jonas. Sagen Sie es Lena?', 'Es war der Schieber, nicht Jonas. Können Sie es Lena sagen?'), pt: 'Foi a comporta, não o Jonas. A senhora conta à Lena?',
      reply: { who: 'hug', de: t('Natürlich!', 'Natürlich, gern!', 'Natürlich, das mache ich gern.'), pt: 'Claro!' } },
    info: { de: t('Was macht Lena an der Uni?', 'Was studiert Lena?', 'Was studiert Lena eigentlich?'), pt: 'O que a Lena estuda?',
      reply: { who: 'hug', de: t('Geschichte! Wie Dr. Lenz.', 'Geschichte, wie Dr. Lenz!', 'Geschichte, genau wie Dr. Lenz früher.'), pt: 'História, como o Dr. Lenz!' } },
  },
  hug_c2: {
    alt: { de: t('Das war Dr. Lenz, nicht ich!', 'Das war Dr. Lenz, nicht ich!', 'Eigentlich war das Dr. Lenz, nicht ich!'), pt: 'Foi o Dr. Lenz, não eu!',
      reply: { who: 'hug', de: t('Aber Sie haben gefragt!', 'Aber Sie haben gefragt!', 'Aber Sie haben gefragt, das zählt!'), pt: 'Mas foi você que perguntou!' } },
    info: { de: t('Seit wann gibt es die Bäckerei?', 'Seit wann gibt es Ihre Bäckerei?', 'Seit wann gibt es Ihre Bäckerei schon?'), pt: 'Desde quando existe a padaria?',
      reply: { who: 'hug', de: t('Seit 1954!', 'Seit 1954. Meine Oma hat angefangen.', 'Seit 1954. Meine Oma hat damals angefangen.'), pt: 'Desde 1954. Minha avó começou.' } },
  },
  lenz_c2: {
    alt: { de: t('Darf ich die Form sehen?', 'Darf ich die Form sehen?', 'Dürfte ich die Form einmal sehen?'), pt: 'Posso ver a forma?',
      reply: { who: 'lenz', de: t('Natürlich! Hier.', 'Natürlich, sie liegt hier.', 'Natürlich, sie liegt hier im Archiv.'), pt: 'Claro, está aqui.' } },
    info: { de: t('Ist 1317 sehr alt?', 'Ist 1317 sehr alt?', 'Wie alt ist 1317 eigentlich?'), pt: '1317 é muito antigo?',
      reply: { who: 'lenz', de: t('Ja! Über 700 Jahre!', 'Ja, über 700 Jahre!', 'Über 700 Jahre, älter als das Kaufhaus.'), pt: 'Mais de 700 anos!' } },
  },
  mia_c3: {
    alt: { de: t('Schneller als Papa!', 'Los, schneller als Papa!', 'Los, Freitag, schneller als Papa!'), pt: 'Vai, mais rápido que o papai!',
      reply: { who: 'mia', de: t('Haha! Papa ist langsam!', 'Haha! Papa ist ja langsam!', 'Haha, Papa ist ja auch langsam!'), pt: 'Rá! O papai é lento!' } },
    info: { de: t('Wie viele Kinder sind im Rennen?', 'Wie viele Kinder sind im Rennen?', 'Wie viele Kinder fahren heute mit?'), pt: 'Quantas crianças estão na corrida?',
      reply: { who: 'mia', de: t('Zehn!', 'Zehn Kinder aus der Altstadt!', 'Zehn Kinder aus der ganzen Altstadt!'), pt: 'Dez crianças do centro antigo!' } },
  },
  nico_c2: {
    alt: { de: t('Frag Frau Sommer!', 'Frag Frau Sommer, sie repariert alles.', 'Frag doch Frau Sommer, die repariert alles.'), pt: 'Pergunte à Frau Sommer, ela conserta tudo.',
      reply: { who: 'nico', de: t('Gute Idee!', 'Gute Idee!', 'Gute Idee, danke!'), pt: 'Boa ideia!' } },
    info: { de: t('Wie viele Lieferungen hast du?', 'Wie viele Lieferungen hast du noch?', 'Wie viele Lieferungen hast du heute noch?'), pt: 'Quantas entregas ainda tem?',
      reply: { who: 'nico', de: t('Noch drei!', 'Noch drei. Dann Kaffee!', 'Noch drei, und dann brauche ich einen Kaffee.'), pt: 'Mais três. Depois, café!' } },
  },
  ana_oi: {
    alt: { de: t('Komm, ich zeige es dir!', 'Komm, ich zeige dir den Weg!', 'Komm mit, ich zeige dir den Weg!'), pt: 'Vem, eu te mostro o caminho!',
      reply: { who: 'ana', de: t('Danke! Du bist nett!', 'Danke, du bist nett!', 'Danke, du bist wirklich nett!'), pt: 'Obrigada, você é legal!' } },
    info: { de: t('Woher kommst du?', 'Woher kommst du?', 'Woher kommst du eigentlich?'), pt: 'De onde você é?',
      reply: { who: 'ana', de: t('Aus Brasilien! Und du?', 'Aus Brasilien! Und du?', 'Aus Brasilien, und du?'), pt: 'Do Brasil! E você?' } },
  },
  ana_c2: {
    alt: { de: t('Keine Sorge! Das bringt Glück.', 'Keine Sorge, das bringt Glück!', 'Keine Sorge, in Freiburg bringt das Glück!'), pt: 'Não se preocupe, isso dá sorte!',
      reply: { who: 'ana', de: t('Glück? Wie schön!', 'Glück? Wie schön!', 'Glück? Na, wie schön!'), pt: 'Sorte? Que bom!' } },
    info: { de: t('Bleibst du lange hier?', 'Bleibst du lange in Freiburg?', 'Bleibst du lange in Freiburg?'), pt: 'Você fica muito tempo em Freiburg?',
      reply: { who: 'ana', de: t('Ein Jahr! Ich lerne hier.', 'Ein Jahr! Ich bin an der Uni.', 'Ein ganzes Jahr, ich bin hier an der Uni.'), pt: 'Um ano! Estudo aqui.' } },
  },
  hug_du: {
    alt: { de: t('Endlich! Gern!', 'Endlich! Sehr gern!', 'Endlich! Darauf habe ich gewartet.'), pt: 'Finalmente! Com prazer!',
      reply: { who: 'hug', de: t('Haha! Dann: du!', 'Haha! Dann also: du!', 'Haha! Dann also ab jetzt: du!'), pt: 'Rá! Então, de agora em diante: du!' } },
    info: { de: t('Duzen hier alle?', 'Duzen sich hier alle?', 'Duzen sich hier eigentlich alle?'), pt: 'Aqui todo mundo se trata por du?',
      reply: { who: 'hug', de: t('Nein, nur Freunde.', 'Nein, nur Freunde und Kinder.', 'Nein, nur Freunde, Familie und Kinder.'), pt: 'Não, só amigos e crianças.' } },
  },
  sommer_c2: {
    alt: { de: t('Messen! Und dann Kaffee?', 'Erst messen, und dann Kaffee?', 'Erst messen, und danach einen Kaffee?'), pt: 'Primeiro medir, e depois café?',
      reply: { who: 'sommer', de: t('Haha! Ja!', 'Haha, genau!', 'Haha, genau so!'), pt: 'Rá, isso mesmo!' } },
    info: { de: t('Wie lange dauert das?', 'Wie lange dauert das Boot?', 'Wie lange dauert so ein Boot?'), pt: 'Quanto tempo leva o barco?',
      reply: { who: 'sommer', de: t('Drei Tage.', 'Drei Tage, jeden Tag ein Schritt.', 'Drei Tage, jeden Tag ein Schritt, mit Ruhe.'), pt: 'Três dias, um passo por dia.' } },
  },
  sommer_c3: {
    alt: { de: t('Ganz langsam, wie Herr Meier!', 'Ganz langsam, wie Herr Meier!', 'Ganz langsam, so wie Herr Meier!'), pt: 'Bem devagar, igual o Herr Meier!',
      reply: { who: 'sommer', de: t('Haha! Gut so!', 'Haha! Ja, so langsam!', 'Haha! Ja, genau so langsam!'), pt: 'Rá! Isso, devagar assim!' } },
    info: { de: t('Wo haben Sie das gelernt?', 'Wo haben Sie das gelernt?', 'Wo haben Sie das alles gelernt?'), pt: 'Onde a senhora aprendeu isso?',
      reply: { who: 'sommer', de: t('Bei Herrn Vogt!', 'Bei Herrn Vogt, hier in der Werkstatt.', 'Bei Herrn Vogt, genau hier in dieser Werkstatt.'), pt: 'Com o Herr Vogt, aqui nesta oficina.' } },
  },
  vogt_c2: {
    alt: { de: t('Ja! Können Sie das?', 'Ja! Können Sie das machen?', 'Ja, könnten Sie so eine Kiste machen?'), pt: 'Sim! O senhor consegue fazer?',
      reply: { who: 'vogt', de: t('Natürlich!', 'Natürlich kann ich das!', 'Natürlich, das ist leicht!'), pt: 'Claro que consigo!' } },
    info: { de: t('Wie lange brauchen Sie?', 'Wie lange brauchen Sie dafür?', 'Wie lange brauchen Sie für so eine Kiste?'), pt: 'Quanto tempo o senhor leva?',
      reply: { who: 'vogt', de: t('Einen Tag.', 'Einen Tag. Holz braucht Ruhe.', 'Einen Tag, denn Holz braucht Ruhe.'), pt: 'Um dia. Madeira precisa de calma.' } },
  },
  nico_c4: {
    alt: { de: t('Das schönste Fahrrad in Freiburg!', 'Das ist das schönste Fahrrad in Freiburg!', 'Das ist bestimmt das schönste Fahrrad in Freiburg!'), pt: 'É a bicicleta mais bonita de Freiburg!',
      reply: { who: 'nico', de: t('Danke!', 'Danke, das finde ich auch!', 'Danke, das finde ich auch!'), pt: 'Valeu, também acho!' } },
    info: { de: t('Wer hat die Kiste gemacht?', 'Wer hat die Kiste gemacht?', 'Wer hat dir die Kiste gemacht?'), pt: 'Quem fez a caixa?',
      reply: { who: 'nico', de: t('Herr Vogt! Schön, oder?', 'Herr Vogt! Schön, oder?', 'Herr Vogt, aus altem Holz. Schön, oder?'), pt: 'O Herr Vogt! Bonita, né?' } },
  },
  hug_karte: {
    alt: { de: t('Dann komme ich jeden Tag!', 'Dann komme ich jeden Tag!', 'Dann komme ich ab jetzt jeden Tag!'), pt: 'Então venho todo dia!',
      reply: { who: 'hug', de: t('Das hoffe ich!', 'Das hoffe ich doch!', 'Das hoffe ich doch sehr!'), pt: 'Assim espero!' } },
    info: { de: t('Wie viele Stempel hat die Karte?', 'Wie viele Stempel hat die Karte?', 'Wie viele Stempel braucht man für die Karte?'), pt: 'Quantos carimbos tem o cartão?',
      reply: { who: 'hug', de: t('Zehn. Zwei schenke ich.', 'Zehn. Zwei waren schon drauf.', 'Zehn, und zwei waren von Anfang an drauf.'), pt: 'Dez, e dois já vinham nele.' } },
  },
}

export const EXTRAS_STRASBOURG: Record<string, Extra> = {
  roux_oi: {
    info: { de: t('Vous ouvrez à quelle heure ?', 'Vous ouvrez à quelle heure ?', 'Vous ouvrez à quelle heure le matin ?'), pt: 'A que horas abre?',
      reply: { who: 'roux', de: t('À six heures !', 'À six heures, tous les jours.', 'À six heures, tous les jours sauf le lundi.'), pt: 'Às seis, todo dia.' } },
  },
  roux_pago: {
    info: { de: t('C’est vous qui faites le pain ?', 'C’est vous qui faites le pain ?', 'C’est vous qui faites le pain vous-même ?'), pt: 'É a senhora que faz o pão?',
      reply: { who: 'roux', de: t('Oui, tous les matins !', 'Oui, tous les matins !', 'Oui, tous les matins, très tôt !'), pt: 'Sim, toda manhã!' } },
  },
  theo_estreia_som: {
    alt: { de: t('C’est très beau. Encore !', 'C’est très beau ! Encore !', 'C’est vraiment très beau ! Encore !'), pt: 'Muito bonito! De novo!',
      reply: { who: 'theo', de: t('Merci ! Reviens pour le bis.', 'Merci ! Reviens pour le bis.', 'Merci ! Reviens plus tard pour le bis.'), pt: 'Obrigado! Volte para o bis.' } },
    info: { de: t('Tu joues depuis longtemps ?', 'Tu joues depuis longtemps ?', 'Tu joues de l’accordéon depuis longtemps ?'), pt: 'Você toca há muito tempo?',
      reply: { who: 'theo', de: t('Depuis dix ans !', 'Depuis dix ans !', 'Depuis dix ans, depuis petit !'), pt: 'Há dez anos!' } },
  },
  theo_mot: {
    alt: { de: t('Oui ! Tu veux le lire ?', 'Oui ! Tu veux le lire ?', 'Oui, tu veux le lire tout de suite ?'), pt: 'Sim! Quer ler?',
      reply: { who: 'theo', de: t('Oui !', 'Oui, bien sûr !', 'Oui, bien sûr, donne !'), pt: 'Claro!' } },
    info: { de: t('Tu connais Madame Roux ?', 'Tu connais Madame Roux ?', 'Tu connais bien Madame Roux ?'), pt: 'Você conhece a Madame Roux?',
      reply: { who: 'theo', de: t('Oui ! Ses croissants !', 'Oui ! Elle fait les meilleurs croissants.', 'Oui, elle fait les meilleurs croissants de la place.'), pt: 'Sim! Os melhores croissants!' } },
  },
  theo_mot_lu: {
    alt: { de: t('Elle va danser, je pense !', 'Elle va danser, je pense !', 'À mon avis, elle va danser !'), pt: 'Acho que ela vai dançar!',
      reply: { who: 'theo', de: t('Danser ? On verra !', 'Danser ? On verra !', 'Danser ? On verra bien !'), pt: 'Dançar? Rá, veremos!' } },
    info: { de: t('Tu joues quoi demain ?', 'Tu joues quoi demain ?', 'Qu’est-ce que tu joues demain ?'), pt: 'O que você toca amanhã?',
      reply: { who: 'theo', de: t('Une valse !', 'Une valse, pour elle.', 'Une valse, rien que pour elle.'), pt: 'Uma valsa, para ela.' } },
  },
  theo_surprise: {
    alt: { de: t('Non, c’était son idée !', 'Non, c’était son idée !', 'Non, non, c’était son idée à elle !'), pt: 'Não, foi ideia dela!',
      reply: { who: 'theo', de: t('Ah bon ? Super !', 'Ah bon ? Quelle surprise !', 'Ah bon ? Quelle belle surprise !'), pt: 'É mesmo? Que surpresa!' } },
    info: { de: t('Elle danse bien ?', 'Elle danse bien ?', 'Elle danse bien, Madame Roux ?'), pt: 'Ela dança bem?',
      reply: { who: 'theo', de: t('Très bien !', 'Très bien ! Mieux que moi !', 'Très bien, beaucoup mieux que moi !'), pt: 'Muito bem! Melhor que eu!' } },
  },
  roux_apres: {
    alt: { de: t('Oui ! Il était très content !', 'Oui, il était très content !', 'Oui, et il était vraiment très content !'), pt: 'Sim, ele ficou muito contente!',
      reply: { who: 'roux', de: t('Très bien !', 'Très bien !', 'Ah, très bien !'), pt: 'Que ótimo!' } },
    info: { de: t('Vous aimez la musique ?', 'Vous aimez la musique ?', 'Vous aimez beaucoup la musique ?'), pt: 'A senhora gosta de música?',
      reply: { who: 'roux', de: t('Beaucoup ! Les valses.', 'Beaucoup ! Surtout les valses.', 'Beaucoup, surtout les valses.'), pt: 'Muito! Sobretudo valsas.' } },
  },
  joris_str: {
    alt: { de: t('Je peux monter ?', 'Je peux monter sur le toit ?', 'Est-ce que je peux monter sur le toit ?'), pt: 'Posso subir no telhado?',
      reply: { who: 'joris', de: t('Non ! Regarde d’ici.', 'Non, non ! Regarde d’ici.', 'Non, non, c’est trop haut ! Regarde d’ici.'), pt: 'Não! Olhe daqui.' } },
    info: { de: t('Tu restes combien de temps ?', 'Tu restes combien de temps ?', 'Tu restes combien de temps à Strasbourg ?'), pt: 'Quanto tempo você fica?',
      reply: { who: 'joris', de: t('Une semaine.', 'Une semaine. Après, Colmar.', 'Une semaine, et après, Colmar.'), pt: 'Uma semana. Depois, Colmar.' } },
  },
  henri_c2: {
    alt: { de: t('Il va bien ?', 'Il va bien, Joris ?', 'Et Joris, il va bien ?'), pt: 'O Joris está bem?',
      reply: { who: 'henri', de: t('Très bien !', 'Très bien !', 'Très bien, il travaille beaucoup.'), pt: 'Muito bem!' } },
    info: { de: t('C’est quel toit ?', 'Il travaille sur quel toit ?', 'Sur quel toit est-ce qu’il travaille ?'), pt: 'Em que telhado ele trabalha?',
      reply: { who: 'henri', de: t('Une vieille maison.', 'Une vieille maison, près de la cathédrale.', 'Une vieille maison, juste à côté de la cathédrale.'), pt: 'Uma casa antiga, perto da catedral.' } },
  },
}

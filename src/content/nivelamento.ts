// Banco do teste de nivelamento por palavras (P-42), só dados. Formato X-Lex (Meara e Milton): palavras reais de
// cinco faixas de 1000 lemas por frequência + palavras inventadas que seguem a forma do idioma.
// Origem: pacotes do jogo antigo `idiomas` (03/12/2026): frequência do wordfreq 3.1.1 (Robyn Speer, CC BY-SA 4.0),
// lemas do Universal Dependencies (CC BY-SA 4.0); palavras inventadas geradas e conferidas contra o vocabulário
// completo do wordfreq. Sorteio fixo de 24 por faixa (substantivo, verbo, adjetivo; sem nome próprio nem sigla), revisado à mão:
// saíram formas de dicionário estranhas (besonder, wirtschafts) e inventadas parecidas demais com palavra real.
import type { BancoNivelamento } from '../core/nivelamento.ts'

export const NIVELAMENTO: Record<string, BancoNivelamento> = {
  de: {
    faixas: [
      ['Monat', 'Leben', 'Kosten', 'Erde', 'gemeinsam', 'Kontakt', 'neu', 'Schaden', 'Autor', 'halb', 'Angabe', 'direkt', 'Arm', 'bekennen', 'denken', 'erwähnen', 'selten', 'verlangen', 'beginnen', 'Einsatz', 'tatsächlich', 'kommen', 'klassisch'],
      ['Statistik', 'Änderung', 'Partner', 'Verletzung', 'kümmern', 'ankommen', 'Meer', 'Umstand', 'reagieren', 'Ansicht', 'Profil', 'Zitat', 'Dorf', 'Ereignis', 'Verwaltung', 'Spitze', 'begründen', 'leiten', 'Krise', 'mitteilen', 'Gang', 'Geburtstag'],
      ['mitmachen', 'Unsinn', 'Belastung', 'Krebs', 'wandern', 'Hals', 'Format', 'Auseinandersetzung', 'Zufall', 'Chaos', 'auswählen', 'Virus', 'Tendenz', 'auflösen', 'Zigarette', 'befürchten', 'Störung', 'Zelle', 'Austausch', 'auslösen', 'Neubau', 'östlich', 'verlängern', 'scheiden'],
      ['Schiene', 'dementsprechend', 'Ortsteil', 'entnehmen', 'Steigerung', 'Rezension', 'Muskel', 'Amateur', 'letztendlich', 'Kunstwerk', 'Ausrüstung', 'Engländer', 'Apotheke', 'Staub', 'Bemühung', 'Berufung', 'Paradies', 'Erlass', 'Datenbank', 'Durchmesser', 'Schaf', 'Dieb', 'nachträglich'],
      ['Knall', 'haften', 'stärken', 'vorlesen', 'Vers', 'Antike', 'Enkel', 'Illusion', 'einordnen', 'riskieren', 'Erhaltung', 'Verlierer', 'Sensor', 'verschwenden', 'Klaue', 'verwirklichen', 'Missverständnis', 'Standpunkt', 'Landesregierung', 'Verteidiger', 'erziehen', 'Sauna', 'Arbeitskraft'],
    ],
    falsas: ['Ehrungsamm', 'erreichnung', 'abständlung', 'vorganzler', 'vergarnung', 'Bequen', 'überungend', 'Östeilung', 'phiederloch', 'vermite', 'recherufen', 'Polizierend', 'Kabar', 'hölze', 'geein', 'schiv', 'anterbeit', 'Darschnung', 'bspräsen', 'Schwedium', 'Beschrone', 'Seitiveren', 'Arbesen', 'Erhitstal'],
  },
  fr: {
    faixas: [
      ['emploi', 'préférer', 'feu', 'arrêter', 'propos', 'remarquer', 'crise', 'autorité', 'vivre', 'chemin', 'tenter', 'rentrer', 'mort', 'mesure', 'victime', 'commercial', 'politique', 'ligue', 'militaire', 'début', 'courant', 'animal', 'annoncer'],
      ['aventure', 'phrase', 'concurrence', 'moteur', 'qualifier', 'puissance', 'magasin', 'blessure', 'assurance', 'vélo', 'épouse', 'jeunesse', 'plateau', 'passion', 'familial', 'supprimer', 'contact', 'investir', 'regard', 'colère', 'positif', 'attirer', 'métro', 'structure'],
      ['exploser', 'climatique', 'cou', 'remplacement', 'exécuter', 'exigence', 'insister', 'innovation', 'historien', 'boutique', 'portugais', 'possession', 'symptôme', 'organe', 'motivation', 'géographique', 'villa', 'vigueur', 'rappel', 'exact', 'constructeur', 'introduire', 'hausse'],
      ['nerf', 'silencieux', 'privilège', 'épais', 'salade', 'prévu', 'fusil', 'féliciter', 'détention', 'cycliste', 'explorer', 'enfoncer', 'forestier', 'notable', 'rattraper', 'ressort', 'biologique', 'gravité', 'satisfaire', 'dresser', 'synthèse', 'compétent', 'massacre'],
      ['mutuelle', 'épaisseur', 'souffler', 'blocage', 'comble', 'charité', 'tchèque', 'épidémie', 'perfection', 'sida', 'botte', 'martial', 'potable', 'défaire', 'mythique', 'loger', 'téléphonique', 'proie', 'souche', 'passeport', 'bourg', 'rein', 'briller'],
    ],
    falsas: ['décédense', 'chanesse', 'alérer', 'cendant', 'litude', 'ziner', 'inflité', 'clier', 'crédate', 'péquarton', 'sélectarer', 'épostic', 'divil', 'légulier', 'prétique', 'postauré', 'délic', 'ricainte', 'phonome', 'bandangeant', 'globabitat', 'romoser', 'proxique', 'instation', 'diste'],
  },
}

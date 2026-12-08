// Strasbourg: rua do cais → Rue Mercière → Place de la Cathédrale (motor visual, vault arte/cidades/strasbourg/rua.json).
// Chega-se pela Gare (oeste) pela rua do cais; na boca da Rue Mercière dobra-se para o norte e a fachada da Cathédrale,
// com a flecha única, fecha o fim da rua ("tout droit au nord", como diz a Camille). Kammerzell na praça; Roux na fileira sul.
// Norte = -z. Moradores, a Camille e o estojo do Théo ficam onde sempre estiveram (conteúdo e testes dependem deles).
import type { MapData } from '../core/map.ts'
import { rouxInterior } from './interiores.ts'

const ROSA = '#c98c7a', ENXAIMEL = '#efe2c8', TELHA = '#7f3b2c'

export const strasbourgMapa: MapData = {
  estilo: 'europa',
  bounds: { minX: -40, maxX: 65, minZ: -112, maxZ: 34 },
  ground: '#cbbfa6',
  // Horizonte em dados: os Vosges a oeste/sudoeste (arenito rosado, sem Schlossberg — o morro com torre
  // é de Freiburg), a planície da Alsácia aberta a leste rumo ao Reno (render/horizonte.ts, t3).
  horizonte: {
    cristas: [
      { distancia: 300, cor: '#7a6a58', perfil: [{ azimute: 150, altura: 0.3 }, { azimute: 185, altura: 0.55 }, { azimute: 225, altura: 0.35 }] },
      { distancia: 650, cor: '#8a7f74', perfil: [{ azimute: 140, altura: 0.5 }, { azimute: 180, altura: 0.9 }, { azimute: 230, altura: 0.7 }, { azimute: 265, altura: 0.3 }] },
      { distancia: 1100, cor: '#a3a8b0', perfil: [{ azimute: 130, altura: 0.4 }, { azimute: 175, altura: 1 }, { azimute: 225, altura: 0.85 }, { azimute: 280, altura: 0.25 }] },
    ],
    marco: { nome: 'Grand Ballon · Vosges', azimute: 245, altura: 0.85 },
    planicie: { nome: "Plaine d'Alsace · Reno", azimute: 0 },
  },
  // Casario alsaciano do motor visual (kit próprio, nunca o de Freiburg): enxaimel, rebocos rosa e verde, vitrines.
  kitCasas: ['strasbourg-casa1', 'strasbourg-casa2', 'strasbourg-casa3', 'strasbourg-casa4', 'strasbourg-casa5', 'strasbourg-casa6'],
  boxes: [
    // Cathédrale: a fachada oeste real (aqui voltada para +z) fecha o fim da Rue Mercière. Modelo (frente +x) girado para +z; ~44 m de altura.
    { x: 0, z: -55, w: 20, d: 48, h: 44, color: ROSA, roof: '#5b4a46', name: 'Cathédrale', kind: 'muenster', modelo: { nome: 'strasbourg-cathedrale', giro: -Math.PI / 2 } },
    // Maison Kammerzell: lado da praça à direita de quem sobe a Rue Mercière, fachada para a praça (-x). Na cidade real
    // ela fica à esquerda; aqui segue a descoberta da Camille ("à droite"), que é conteúdo pedagógico já testado.
    // Modelo: lado das arcadas (medido em +z no .glb) para a rua (-x); empena do arco de entrada para o sul.
    { x: 17, z: -21, w: 8, d: 14, floors: 4, color: ENXAIMEL, roof: TELHA, name: 'Maison Kammerzell', kind: 'casa', modelo: { nome: 'strasbourg-kammerzell', giro: -Math.PI / 2 } },
    { x: -18, z: -22, w: 8, d: 12, floors: 3, color: '#e6c79a', roof: TELHA, kind: 'casa', frente: '+x' },
    // Rue Mercière (x -4..4): casario dos dois lados, de frente para a rua.
    { x: -9, z: -10, w: 10, d: 8, floors: 4, color: '#d9a89a', roof: TELHA, kind: 'casa', frente: '+x' },
    { x: 9, z: -10, w: 10, d: 8, floors: 4, color: ENXAIMEL, roof: TELHA, kind: 'casa', frente: '-x' },
    // Rua do cais (leste-oeste), onde se chega da Gare: fileira norte com a boca da Rue Mercière no meio.
    // Esquinas da Rue Mercière: a casa da ponta vira a fachada para a rua (sem empena lisa no eixo da catedral).
    { x: -22, z: -1.5, w: 24, d: 9, floors: 3, color: ENXAIMEL, roof: TELHA, kind: 'casa', frente: '+z' },
    { x: -7, z: -1.5, w: 6, d: 9, floors: 3, color: ENXAIMEL, roof: TELHA, kind: 'casa', frente: '+x' },
    { x: 16, z: -1.5, w: 12, d: 9, floors: 3, color: '#b9c6a8', roof: TELHA, kind: 'casa', frente: '+z' },
    { x: 7, z: -1.5, w: 6, d: 9, floors: 3, color: '#b9c6a8', roof: TELHA, kind: 'casa', frente: '-x' },
    // Fileira sul, com a Boulangerie Roux; o vão x 10–16 desce para o Quai de l’Ill.
    { x: 4, z: 16, w: 8, d: 6, floors: 3, color: '#e6c79a', roof: TELHA, name: 'Boulangerie Roux', entry: 'north', kind: 'casa', modelo: { nome: 'strasbourg-roux', giro: Math.PI / 2 } },
    { x: -25, z: 17, w: 14, d: 8, floors: 3, color: '#d9a89a', roof: TELHA, kind: 'casa', frente: '-z' },
    { x: -9, z: 17, w: 10, d: 8, floors: 3, color: ENXAIMEL, roof: TELHA, kind: 'casa', frente: '-z' },
    { x: 20, z: 17, w: 8, d: 8, floors: 3, color: '#d9a89a', roof: TELHA, kind: 'casa', frente: '-z' },
    // Ponts Couverts: torre medieval com a ponte sobre o Ill, no fim oeste do cais (~22 m); a torre olha para a cidade (-z).
    { x: -31, z: 27.5, w: 18, d: 11, h: 22, color: '#c98c7a', roof: TELHA, name: 'Ponts Couverts', kind: 'casa', modelo: { nome: 'strasbourg-ponts-couverts', giro: Math.PI / 2 } },
    // Flancos da Cathédrale e pontas da fileira norte do cais (fachadas figurantes do lote 24).
    { x: -23, z: -41, w: 8, d: 18, floors: 3, color: ENXAIMEL, roof: TELHA, kind: 'casa', frente: '+x' },
    { x: 23, z: -41, w: 8, d: 18, floors: 4, color: '#d9a89a', roof: TELHA, kind: 'casa', frente: '-x' },
    { x: -37, z: -1.5, w: 6, d: 9, floors: 3, color: '#e6c79a', roof: TELHA, kind: 'casa', frente: '+z' },
    { x: 25, z: -1.5, w: 6, d: 9, floors: 3, color: ENXAIMEL, roof: TELHA, kind: 'casa', frente: '+z' },
    // Leste (07/12, área 12390 m²): sempre no fim da lista, para o casario sorteado das casas antigas não mudar.
    // Costas com costas atrás do flanco leste da Cathédrale: quem anda pela rua nova (x 35–42) vê fachada, não fundo de .glb.
    { x: 31, z: -41, w: 8, d: 18, floors: 3, color: '#b9c6a8', roof: TELHA, kind: 'casa', frente: '+x' },
    // Rua nova norte-sul (x 35–42), da Rua do Cais ao chevet; o lado leste é uma fileira contínua até a borda (x 65).
    { x: 53.5, z: -66, w: 23, d: 36, floors: 4, color: ENXAIMEL, roof: TELHA, kind: 'casa', frente: '-x' },
    { x: 53.5, z: -27, w: 23, d: 42, floors: 3, color: '#d9a89a', roof: TELHA, kind: 'casa', frente: '-x' },
    // Rua do Cais continua para leste até a borda (o casario de fundo do horizonte a prolonga): fileira norte e,
    // do lado sul, o quarteirão sudeste à beira do Ill (deixa a descida x 24–31 para o cais).
    { x: 53.5, z: -1.5, w: 23, d: 9, floors: 3, color: '#e6c79a', roof: TELHA, kind: 'casa', frente: '+z' },
    { x: 48, z: 23.5, w: 34, d: 21, floors: 3, color: ENXAIMEL, roof: TELHA, kind: 'casa', frente: '-z' },
    // Norte (07/12, área 15330 m², meta final): também no fim da lista. A rua leste (x 35–42) segue até a borda norte;
    // atrás do chevet da Cathédrale (z -79) abre-se a rua do chevet (z -91..-79, 12 m), que dá a volta completa na catedral.
    // Fileira norte de frente para essa rua, costas na borda (o casario do horizonte continua atrás).
    { x: -20, z: -101.5, w: 40, d: 21, floors: 3, color: '#d9a89a', roof: TELHA, kind: 'casa', frente: '+z' },
    { x: 17.5, z: -101.5, w: 35, d: 21, floors: 4, color: ENXAIMEL, roof: TELHA, kind: 'casa', frente: '+z' },
    // A fileira leste continua até a borda norte, de frente para a rua leste.
    { x: 53.5, z: -98, w: 23, d: 28, floors: 3, color: '#b9c6a8', roof: TELHA, kind: 'casa', frente: '-x' },
  ],
  props: [
    { x: -10, z: -18, kind: 'arvore', r: 0.8 },
    { x: -20, z: 6, kind: 'arvore', r: 0.8 },
    { x: 12.5, z: 19.6, kind: 'estojo' },
  ],
  interiors: [rouxInterior],
  // O rio l'Ill de verdade, no Quai de l'Ill (curso d'água real da cidade, sem bifurcação de Freiburg).
  water: [{ x: 28, z: 24 }, { x: -38, z: 24 }],
  // Chegada pela Gare: a câmera olha para a Boulangerie Roux, como sempre (lookAt substitui a âncora falsa).
  anchors: { start: { x: -24, z: 8 }, lookAt: { x: 6, z: 9.6 } },
  labels: [
    { text: 'Cathédrale', at: { x: 0, z: -29 } },
    { text: 'Maison Kammerzell', at: { x: 11, z: -21 } },
    { text: 'Boulangerie Roux', at: { x: 4, z: 12.2 } },
    { text: 'Bouquiniste Henri', at: { x: -14, z: 12.2 } },
    { text: 'Rue Mercière', at: { x: 0, z: -4 } },
    { text: 'Quai de l’Ill · ~ l’Ill ~', at: { x: 0, z: 23 } },
  ],
  stations: [{ id: 'strasbourg', at: { x: -27, z: 10 }, label: 'Gare' }],
  // Céu, luz e chão próprios (Art Bible §4): céu leitoso da planície alsaciana com bruma do Ill
  // (mais turbidez, menos azul), sol rosado que puxa o arenito dos Vosges, rebote de chão rosa,
  // sombra de AO fria e azulada (distinta da arroxeada de Freiburg), pavés quadrados de granito.
  // A noite e os lampiões seguem o ciclo comum (core/luz.ts pesa o perfil por `1 - noite`).
  ambiente: {
    ceu: { turbidity: 7.5, rayleigh: 1.35, mieCoefficient: 0.009, mieDirectionalG: 0.78, fundoDia: '#cdd5d9', fundoNoite: '#1c2442', intensidadeAmbiente: 0.32 },
    luz: {
      corSol: '#ffd0b0', intensidadeSol: 0.95, ceuHemi: '#d2dbe4', chaoHemi: '#a7786c', intensidadeHemi: 1.12,
      corNevoa: '#e2d3cf', densidadeNevoa: 1.3, exposicao: 0.97, peso: 0.4, corAO: '#27344a', intensidadeAO: 2.2,
      azimute: -6,
    },
    chao: 'chao_strasbourg.jpg', // Poly Haven cobblestone_square (CC0), ver public/texturas/CREDITOS.md
  },
  // ruas nomeadas (core/ruas.ts): a Rue Mercière sai da boca na Rua do Cais (diante da Boulangerie Roux), sobe entre o
  // casario (fachadas em x = ±4, 1 m de folga) e para na Place de la Cathédrale, 8 m antes da fachada (#397).
  // Lote 2 (#432): a Rue du Vieux-Marché-aux-Poissons (real: corre junto ao Ill e recebe a ponta sul da Rue Mercière)
  // é a Rua do Cais: eixo z = 8,5, x −17 → 34, 4 m (z 6,5–10,5). Vem da Gare (a leste da árvore), passa diante da
  // Boulangerie Roux (porta a 3,1 m) e cruza a boca da Rue Mercière (1,5 m antes dela); 2,5 m das duas fileiras.
  ruas: [
    { nome: 'Rue Mercière', de: { x: 0, z: 5 }, ate: { x: 0, z: -23 }, largura: 6 },
    { nome: 'Rue du Vieux-Marché-aux-Poissons', de: { x: -17, z: 8.5 }, ate: { x: 34, z: 8.5 }, largura: 4 },
    // Lote 3 (#447): a Rue des Moulins (real: Petite France, junto aos moinhos do Ill, rumo às Ponts Couverts) desce do
    // cais, ao lado da Gare, até a placa e a torre das Ponts Couverts: eixo x = −36, z 5 → 20,5, 4 m (x −38..−34).
    // 2 m das casas (z 3 e x −32), 1,5 m da torre (z 22), 2 m da borda oeste; passa pela Plaque · Ponts Couverts (−35, 19).
    { nome: 'Rue des Moulins', de: { x: -36, z: 5 }, ate: { x: -36, z: 20.5 }, largura: 4 },
  ],
}

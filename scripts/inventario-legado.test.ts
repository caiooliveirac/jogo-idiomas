import { afterEach, describe, expect, it } from 'vitest'
import { execFileSync, spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  SCHEMA_VERSAO,
  gerarInventario,
  serializarManifesto,
  validarManifesto,
} from './inventario-legado.mjs'

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const SCRIPT_PATH = join(REPO_ROOT, 'scripts/inventario-legado.mjs')
const MANIFESTO_PATH = join(REPO_ROOT, 'docs/inventario/jogo-antigo.json')

const tempDirs: string[] = []

function criarDirTemp(prefixo = 'inv-legado-test-'): string {
  const dir = mkdtempSync(join(tmpdir(), prefixo))
  tempDirs.push(dir)
  return dir
}

function gravar(base: string, rel: string, conteudo: string | Buffer): void {
  const full = join(base, rel)
  mkdirSync(dirname(full), { recursive: true })
  writeFileSync(full, conteudo)
}

function gravarJson(base: string, rel: string, obj: unknown): void {
  gravar(base, rel, JSON.stringify(obj, null, 2) + '\n')
}

function montarFixtureCompleta(): string {
  const root = criarDirTemp()

  // 1. Histórias JSON (historia/1) + personas
  gravarJson(root, 'src/data/rpg/historias/cafe-carreira.json', {
    formato: 'historia/1',
    pack: 'cafe-carreira',
    lingua: 'de',
    npcs: { 'cafe-fehrenbach': { nome: 'Herr Fehrenbach', papel: 'dono', lingua: 'de' } },
    itens: [{ id: 'cafe-tamper', nome: 'Tamper' }],
    memoria: {
      'cafe-fehrenbach': {
        'cafe-samstag': { de: 'Samstag!', pt: 'Sábado!' },
      },
    },
    historias: [
      {
        id: 'cafe-aushilfe',
        diario: 'Ajudante no café',
        quest: {
          titulo: 'Um turno de ajudante no café',
          nos: [
            { id: 'n1', saidas: [{ id: 's1' }, { id: 's2' }] },
            { id: 'n2', saidas: [{ id: 's3' }] },
          ],
        },
        falas: [
          { id: 'f1', nivel: { A0: { fala: 'Hallo' }, B1: { fala: 'Guten Tag' } } },
          { id: 'f2', nivel: { A0: { de: 'Danke' }, B1: { de: 'Vielen Dank' } } },
        ],
      },
    ],
  })

  gravarJson(root, 'src/data/rpg/historias/misterio-pao.json', {
    formato: 'historia/1',
    pack: 'misterio-pao',
    lingua: 'de',
    arcos: [{ id: 'arco-pao', capitulos: ['pao-1', 'pao-2'] }],
    npcs: { 'frau-hug': { nome: 'Frau Hug' }, 'herr-gruber': { nome: 'Herr Gruber' } },
    itens: [{ id: 'forma-1317', nome: 'Forma' }],
    memoria: {
      'frau-hug': { m1: { de: 'A', pt: 'A' }, m2: { de: 'B', pt: 'B' } },
    },
    historias: [
      {
        id: 'pao-1',
        quest: { titulo: 'Cap 1', nos: [{ id: 'p1', saidas: [{ id: 'e1' }] }] },
        falas: [{ id: 'pf1', nivel: { A0: { de: 'Brot' }, B1: { de: 'Roggenbrot' } } }],
      },
      {
        id: 'pao-2',
        quest: { titulo: 'Cap 2', nos: [{ id: 'p2', saidas: [{ id: 'e2' }, { id: 'e3' }] }] },
        falas: [{ id: 'pf2', nivel: { A0: { de: 'Mehl' }, B1: { de: 'Weizenmehl' } } }],
      },
    ],
  })

  gravarJson(root, 'src/data/personas.json', {
    v: 1,
    langs: { de: [{ id: 'p1' }, { id: 'p2' }], fr: [{ id: 'p3' }] },
  })

  // 2. Revisão espaçada em enredo (revisao/1)
  gravarJson(root, 'src/data/rpg/revisao/de.json', {
    formato: 'revisao/1',
    lingua: 'de',
    modelos: {
      'pedido-falado': {
        A0: { fala: 'Bitte!', pt: 'Por favor!' },
        B1: { fala: 'Können Sie mir helfen?', pt: 'Pode me ajudar?' },
        acao: 'Diga o termo.',
      },
      escuta: {
        A0: { fala: 'Hören Sie zu.', pt: 'Escute.' },
        B1: { fala: 'Hören Sie genau zu.', pt: 'Escute bem.' },
        acao: 'Ouça.',
      },
    },
    evocacao: {
      eventos: { natal: { fala: 'Weihnachtsmarkt', pt: 'Feira' } },
      lugar: { fala: 'Dort', pt: 'Lá' },
    },
    dicas: { brot: { A0: 'x', B1: 'y' }, brezel: { A0: 'x', B1: 'y' }, salz: { A0: 'x', B1: 'y' } },
    grupos: [['Brot', 'Brezel']],
    perfis: [{ npc: 'frau-hug' }, { npc: 'astro-vogt' }],
    agendas: { 'frau-hug': {} },
  })
  gravar(root, 'src/lib/rpg/revisao/adaptador.ts', 'export const ok = true\n')

  // 3. Áudios ElevenLabs vs humanos + voices.json
  gravar(root, 'audio/de/eleven/01-test.mp3', Buffer.alloc(120, 1))
  gravar(root, 'audio/de/eleven/02-test.mp3', Buffer.alloc(180, 2))
  gravarJson(root, 'audio/de/manifest.json', {
    v: 1,
    model: 'eleven_v4',
    clips: [
      { id: '01-test', file: 'eleven/01-test.mp3', credits: 50 },
      { id: '02-test', file: 'eleven/02-test.mp3', credits: 70 },
    ],
  })
  gravar(root, 'audio/de/npc/hug-1.mp3', Buffer.alloc(200, 3))
  gravarJson(root, 'audio/de/npc/script.json', {
    v: 1,
    model: 'eleven_v4',
    clips: [
      { id: 'hug-1', file: 'hug-1.mp3', key: 'cafe-carreira/f1/A0', de: 'Hallo' },
      { id: 'hug-2', file: 'hug-2.mp3' },
    ],
  })
  gravar(root, 'audio/fr/npc/laurent-a0.mp3', Buffer.alloc(150, 4))
  gravarJson(root, 'audio/fr/npc/script.json', {
    v: 1,
    model: 'eleven_v4',
    clips: [{ id: 'laurent-a0', file: 'laurent-a0.mp3' }],
  })
  gravar(root, 'audio/de/human/100.mp3', Buffer.alloc(90, 5))
  gravar(root, 'audio/de/human/101.mp3', Buffer.alloc(110, 6))
  gravarJson(root, 'audio/de/human.json', {
    v: 1,
    source: 'tatoeba',
    clips: [
      { id: 100, file: 'human/100.mp3', lic: 'CC BY 4.0' },
      { id: 101, file: 'human/101.mp3', lic: 'CC BY-NC 4.0' },
    ],
  })
  gravarJson(root, 'src/data/voices.json', {
    v: 1,
    langs: {
      de: { candidates: [{ id: 'v1' }, { id: 'v2' }] },
      fr: { candidates: [{ id: 'v3' }] },
    },
  })

  // 4. Modelos 3D (.glb) e texturas
  gravar(root, 'public/world/kit/woman.glb', Buffer.alloc(500, 7))
  gravar(root, 'public/world/kit/tree-oak.glb', Buffer.alloc(400, 8))
  gravar(root, 'public/world/tex/brick-c.jpg', Buffer.alloc(100, 9))
  gravar(root, 'public/world/env/sky-env.hdr', Buffer.alloc(80, 10))
  gravar(root, 'public/world/CREDITS.md', '# Credits CC0\n')

  // 5. Léxico e packs de idiomas
  gravarJson(root, 'src/data/lang/lex/de.json', { sn: { brot: 1, wasser: 2 }, co: { 'frisches brot': 1 } })
  gravarJson(root, 'src/data/lang/lex/fr.json', { sn: { pain: 1 }, co: {} })
  gravarJson(root, 'src/data/lang/packs/de.json', {
    forms: ['brot', 'wasser', 'salz'],
    lemmas: ['brot', 'wasser'],
    ex: ['Das Brot ist frisch.'],
    tx: ['O pão está fresco.'],
  })
  gravarJson(root, 'src/data/lang/packs/fr.json', {
    forms: ['pain', 'eau'],
    lemmas: ['pain', 'eau'],
    ex: ['Le pain est chaud.', 'De l eau.'],
    tx: ['O pão está quente.'],
  })
  gravar(root, 'src/data/lang/vocabtest.ts', 'export const xlex = true\n')

  // 6. Flashcards / FSRS / pedagogia
  gravar(root, 'src/lib/fsrs.ts', 'export function fsrs() {}\n')
  gravar(root, 'src/lib/fsrs.test.ts', 'export {}\n')
  gravar(root, 'src/lib/schedule/agenda.ts', 'export const a = 1\n')
  gravar(root, 'src/lib/lexicon/index.ts', 'export const l = 1\n')
  gravar(root, 'src/lib/mastery/index.ts', 'export const m = 1\n')
  gravar(root, 'src/lib/mining/index.ts', 'export const mi = 1\n')
  gravar(root, 'src/lib/cefr/index.ts', 'export const c = 1\n')

  // 7. Pipeline compilador + packs TS + moradores + cultura + biblioteca + diretor + world + missões/cenas
  gravar(root, 'src/lib/rpg/conteudo/formato.ts', 'export const v = 1\n')
  gravar(root, 'src/lib/rpg/conteudo/compilar.ts', 'export const c = 1\n')
  gravar(root, 'src/lib/rpg/conteudo/conteudo.test.ts', 'export {}\n')

  gravar(root, 'src/lib/rpg/packs/padaria.ts', "import { pacoteJson } from '../conteudo/registro'\nexport const P = pacoteJson('padaria')\n")
  gravar(root, 'src/lib/rpg/packs/astronomo.ts', 'export const ASTRO = {}\n')
  gravar(root, 'src/lib/rpg/packs/luna.ts', 'export const LUNA = {}\n')
  gravar(root, 'src/lib/rpg/packs/missoes/index.ts', 'export const ALL = []\n')
  gravar(root, 'src/lib/rpg/packs/missoes/tipos.ts', 'export type M = {}\n')
  gravar(root, 'src/lib/rpg/packs/missoes/emprego.ts', 'export const emprego = {}\n')

  gravar(
    root,
    'src/data/rpg/npcs/de-freiburg.ts',
    "export const NPCS = [{ id: 'frau-hug' }, { id: 'herr-kuhn' }, { id: 'selin' }]\n",
  )
  gravar(
    root,
    'src/data/rpg/npcs/de-encontros.ts',
    "export const ENCONTROS_DE = {\n  'frau-hug': { assuntos: [{ id: 'pao' }, { id: 'massa' }] },\n  'herr-kuhn': { assuntos: [{ id: 'cafe' }] },\n}\n",
  )
  gravar(root, 'src/lib/rpg/npc/memoria.ts', 'export const mem = 1\n')

  gravarJson(root, 'src/data/rpg/cultura/de-freiburg.json', [{ id: 'baechle' }, { id: 'muenster' }])
  gravarJson(root, 'src/data/rpg/biblioteca/01-cidade.json', [{ id: 'b1' }, { id: 'b2' }, { id: 'b3' }])

  gravar(root, 'src/lib/rpg/diretor/seletor.ts', 'export const sel = 1\n')
  gravar(root, 'src/lib/rpg/diretor/familias/cotidiano-balcao.ts', 'export const f = 1\n')
  gravar(root, 'src/lib/rpg/inventario/acoes.ts', 'export const inv = 1\n')

  gravar(root, 'src/lib/world/regions/de-altstadt.ts', 'export const r1 = 1\n')
  gravar(root, 'src/lib/world/regions/fr-saint-claire.ts', 'export const r2 = 1\n')
  gravarJson(root, 'src/lib/world/kit.json', { v: 1 })

  gravar(root, 'src/data/missions/index.ts', 'export const MISSIONS = []\n')
  gravar(root, 'src/data/missions/consulta.ts', 'export const consulta = {}\n')
  gravar(root, 'src/data/missions/aluguel.ts', 'export const aluguel = {}\n')
  gravar(root, 'src/data/scenes/index.ts', 'export const SCENES: Scene[] = [kitchen, station, market]\n')

  // 8. Sync + migrations + backend legado
  gravar(root, 'server/sync.mjs', 'export function runSync() {}\n')
  gravar(root, 'server/syncMerge.mjs', 'export function resolve() {}\n')
  gravar(root, 'src/lib/sync.ts', 'export const sync = 1\n')
  gravar(root, 'db/migrations/001_bridge.sql', 'CREATE TABLE bridge_card (id text);\n')
  gravar(root, 'db/migrations/002_sync.sql', 'CREATE TABLE sync_doc (path text);\n')
  gravar(root, 'server/tts.mjs', 'export function ttsRoute() {}\n')
  gravar(root, 'server/static.mjs', 'export function serve() {}\n')

  // 9. Skills + docs/conteudo
  gravar(root, '.claude/skills/criar-historia/SKILL.md', '# Criar história\n')
  gravar(root, '.claude/skills/escrever-falas/SKILL.md', '# Escrever falas\n')
  gravar(root, 'docs/conteudo/DECISOES.md', '# Decisões\n')

  // 10. Camadas a largar
  gravar(root, 'legacy/deutschwerk.html', '<html>legacy</html>\n')
  gravar(root, 'src/views/Today.tsx', 'export const Today = () => null\n')
  gravar(root, 'src/views/World3D.tsx', 'export const World3D = () => null\n')
  gravar(root, 'src/lib/agents/run.ts', 'export const a = 1\n')
  gravar(root, 'src/sw/sw.ts', 'export const sw = 1\n')
  gravar(root, 'public/splash/750x1334-claro.png', Buffer.alloc(64, 11))
  gravar(root, 'public/manifest.webmanifest', '{}')
  gravar(root, 'docs/evidencias/run-1/log.txt', 'log\n')
  gravar(root, 'DECISIONS.md', '# Decisions\n')
  gravar(root, 'ROADMAP.md', '# Roadmap\n')
  gravar(root, 'scripts/old-script.mjs', 'console.log(1)\n')

  return root
}

afterEach(() => {
  while (tempDirs.length) {
    const dir = tempDirs.pop()!
    rmSync(dir, { recursive: true, force: true })
  }
})

describe('inventario-legado (gerador offline em fixture temporária)', () => {
  it('extrai contagens reais de todas as categorias a partir da árvore de arquivos', () => {
    const fixture = montarFixtureCompleta()
    const inv = gerarInventario(fixture)
    const check = validarManifesto(inv)
    expect(check.valido, check.erros.join('; ')).toBe(true)

    const porId = new Map(inv.itens.map((i: { id: string }) => [i.id, i]))

    // Histórias JSON (cafe-carreira + misterio-pao): 3 histórias, 1 arco, 4 nós, 6 saídas, 8 falas por faixa + 3 memória = 11 falas
    const hist = porId.get('textos-dialogo-historias-json') as any
    expect(hist.quantidade).toBe(11)
    expect(hist.detalhes.pacotesJson).toBe(2)
    expect(hist.detalhes.historias).toBe(3)
    expect(hist.detalhes.arcos).toBe(1)
    expect(hist.detalhes.nos).toBe(4)
    expect(hist.detalhes.saidasEscolhas).toBe(6)
    expect(hist.detalhes.falasPorFaixa).toBe(8)
    expect(hist.detalhes.falasMemoria).toBe(3)
    expect(hist.detalhes.personas).toBe(3)

    // Revisão em enredo: 2 perfis, 2 modelos (4 falas) + 2 evocação = 6 falas, 3 dicas
    const rev = porId.get('revisao-espacada-enredo') as any
    expect(rev.quantidade).toBe(2)
    expect(rev.detalhes.falasModelos).toBe(4)
    expect(rev.detalhes.falasEvocacao).toBe(2)
    expect(rev.detalhes.totalFalas).toBe(6)
    expect(rev.detalhes.dicasTermos).toBe(3)

    // MP3 ElevenLabs (2 de/eleven + 1 de/npc + 1 fr/npc = 4) vs Humanos (2)
    const eleven = porId.get('audios-elevenlabs-pagos') as any
    expect(eleven.quantidade).toBe(4)
    expect(eleven.detalhes.porIdioma).toEqual({ de: 3, fr: 1 })
    expect(eleven.detalhes.porPasta['audio/de/npc'].clipesRoteirizados).toBe(2)
    expect(eleven.detalhes.porPasta['audio/de/npc'].clipesSemMp3NoDisco).toBe(1)
    expect(eleven.detalhes.vozesCatalogadas).toBe(3)
    expect(eleven.detalhes.porPasta['audio/de/npc'].mp3ComChaveETextoHistoria).toEqual({ 'cafe-carreira': 1 })

    const hum = porId.get('audios-humanos-tatoeba') as any
    expect(hum.quantidade).toBe(2)
    expect(hum.detalhes.licencas).toEqual({ 'CC BY 4.0': 1, 'CC BY-NC 4.0': 1 })

    // Modelos 3D (.glb)
    const m3d = porId.get('modelos-3d-kit-cc0') as any
    expect(m3d.quantidade).toBe(2)
    expect(m3d.detalhes.texturasJpg).toBe(1)
    expect(m3d.detalhes.hdrEnv).toBe(1)

    // Léxico e packs (2 idiomas: de, fr)
    const voc = porId.get('vocabulario-lexico-packs') as any
    expect(voc.quantidade).toBe(2)
    expect(voc.detalhes.totalSentidosSn).toBe(3)
    expect(voc.detalhes.totalColocacoesCo).toBe(1)
    expect(voc.detalhes.totalFormas).toBe(5)
    expect(voc.detalhes.totalLemas).toBe(4)
    expect(voc.detalhes.totalExemplos).toBe(3)
    expect(voc.detalhes.temVocabTest).toBe(true)

    // FSRS / pedagogia (6 módulos produção, 1 teste)
    const fsrs = porId.get('flashcards-fsrs-pedagogia') as any
    expect(fsrs.quantidade).toBe(6)
    expect(fsrs.detalhes.arquivosTeste).toBe(1)

    // Pacotes TS por migrar: astronomo + luna + missoes/emprego = 3 (padaria.ts é wrapper JSON)
    const packsTs = porId.get('pacotes-historias-rpg-ts') as any
    expect(packsTs.quantidade).toBe(3)
    expect(packsTs.detalhes.wrappersJaEmJson).toEqual(['src/lib/rpg/packs/padaria.ts'])

    // Moradores e encontros
    const npcs = porId.get('moradores-elenco-memoria') as any
    expect(npcs.quantidade).toBe(3)
    expect(npcs.detalhes.npcsComEncontros).toBe(2)
    expect(npcs.detalhes.assuntosEncontros).toBe(3)

    // Cultura (2) + Biblioteca (3) = 5
    const cult = porId.get('cultura-biblioteca-narrativa') as any
    expect(cult.quantidade).toBe(5)

    // Missões (2) + cenas (3) = 5
    const mis = porId.get('missoes-cenas-legadas') as any
    expect(mis.quantidade).toBe(5)

    // Sync + migrations
    const sync = porId.get('sincronizacao-progresso-auth') as any
    expect(sync.quantidade).toBe(2)
    expect(sync.detalhes.modulosSync).toContain('server/sync.mjs')

    // Skills (2) + docs/conteudo (1)
    const sk = porId.get('skills-pipeline-conteudo') as any
    expect(sk.quantidade).toBe(2)
    expect(sk.detalhes.docsConteudo).toEqual(['docs/conteudo/DECISOES.md'])

    // Camadas a largar
    expect((porId.get('prototipo-monolitico-legacy') as any).quantidade).toBe(1)
    expect((porId.get('views-ui-legadas') as any).quantidade).toBe(2)
    expect((porId.get('camadas-sobrepostas-lib-sw') as any).quantidade).toBe(2)
    expect((porId.get('rotas-backend-legado') as any).quantidade).toBe(2)
    expect((porId.get('assets-pwa-legado') as any).quantidade).toBe(2)
    expect((porId.get('planos-docs-evidencias-scripts') as any).quantidade).toBe(4)
  })

  it('é 100% determinístico entre execuções consecutivas e suporta CLI --out / --check', () => {
    const fixture = montarFixtureCompleta()
    const s1 = serializarManifesto(gerarInventario(fixture))
    const s2 = serializarManifesto(gerarInventario(fixture))
    expect(s1).toBe(s2)

    const outDir = criarDirTemp('inv-cli-out-')
    const outFile = join(outDir, 'manifesto.json')

    execFileSync(process.execPath, [SCRIPT_PATH, '--origem', fixture, '--out', outFile], {
      stdio: 'pipe',
    })
    expect(readFileSync(outFile, 'utf8')).toBe(s1)

    // --check passa com exit 0 quando idêntico
    execFileSync(process.execPath, [SCRIPT_PATH, '--origem', fixture, '--out', outFile, '--check'], {
      stdio: 'pipe',
    })

    // --check falha com exit 1 quando arquivo diverge
    writeFileSync(outFile, s1 + '// alterado\n', 'utf8')
    let codigoFalha = 0
    try {
      execFileSync(process.execPath, [SCRIPT_PATH, '--origem', fixture, '--out', outFile, '--check'], {
        stdio: 'pipe',
      })
    } catch (err: any) {
      codigoFalha = err.status ?? 1
    }
    expect(codigoFalha).toBe(1)
  })
})

describe('validarManifesto', () => {
  it('rejeita classificação inválida, destino/caminho ausente, esforço inválido e quantidade negativa', () => {
    const base = gerarInventario(montarFixtureCompleta())
    expect(validarManifesto(base).valido).toBe(true)

    const invalidoClass = structuredClone(base)
    invalidoClass.itens[0].classificacao = 'talvez'
    expect(validarManifesto(invalidoClass).valido).toBe(false)

    const semDestinoECaminho = structuredClone(base)
    const aproveitavel = semDestinoECaminho.itens.find((i: any) => i.classificacao === 'aproveitar')
    aproveitavel.destino = ''
    aproveitavel.caminho = '   '
    aproveitavel.esforco = 'nenhum'
    const res1 = validarManifesto(semDestinoECaminho)
    expect(res1.valido).toBe(false)
    expect(res1.erros.some((e: string) => e.includes('destino'))).toBe(true)
    expect(res1.erros.some((e: string) => e.includes('caminho'))).toBe(true)
    expect(res1.erros.some((e: string) => e.includes('esforco'))).toBe(true)

    const qtdNegativa = structuredClone(base)
    qtdNegativa.itens[0].quantidade = -5
    const res2 = validarManifesto(qtdNegativa)
    expect(res2.valido).toBe(false)
    expect(res2.erros.some((e: string) => e.includes('quantidade'))).toBe(true)

    const largarComEsforco = structuredClone(base)
    const largar = largarComEsforco.itens.find((i: any) => i.classificacao === 'largar')
    largar.esforco = 'pequeno'
    largar.fatia = 2
    const res3 = validarManifesto(largarComEsforco)
    expect(res3.valido).toBe(false)
  })
})

describe('manifesto versionado docs/inventario/jogo-antigo.json', () => {
  it('é válido, contém todas as categorias obrigatórias e mantém coerência entre resumo e itens', () => {
    const manifesto = JSON.parse(readFileSync(MANIFESTO_PATH, 'utf8'))
    const check = validarManifesto(manifesto)
    expect(check.valido, check.erros.join('; ')).toBe(true)
    expect(manifesto.schema).toBe(SCHEMA_VERSAO)
    expect(manifesto.fonte.repo).toBe('caiooliveirac/idiomas')
    expect(manifesto.fonte.commit).toMatch(/^[0-9a-f]{40}$/)
    expect(manifesto.fonte.totalArquivosRepo).toBeGreaterThan(1000)

    const ids = new Set(manifesto.itens.map((i: any) => i.id))
    const obrigatorios = [
      'audios-elevenlabs-pagos',
      'audios-humanos-tatoeba',
      'modelos-3d-kit-cc0',
      'vocabulario-lexico-packs',
      'flashcards-fsrs-pedagogia',
      'revisao-espacada-enredo',
      'textos-dialogo-historias-json',
      'skills-pipeline-conteudo',
      'sincronizacao-progresso-auth',
      'compilador-pipeline-historia',
      'pacotes-historias-rpg-ts',
      'moradores-elenco-memoria',
      'nucleo-rpg-legado',
      'cultura-biblioteca-narrativa',
      'diretor-agenda-inventario-rpg',
      'cidades-regioes-mundo',
      'missoes-cenas-legadas',
      'prototipo-monolitico-legacy',
      'views-ui-legadas',
      'camadas-sobrepostas-lib-sw',
      'rotas-backend-legado',
      'assets-pwa-legado',
      'planos-docs-evidencias-scripts',
    ]
    for (const id of obrigatorios) {
      expect(ids.has(id), `categoria obrigatória ausente: ${id}`).toBe(true)
    }

    // Coerência entre resumo e itens
    const porId = new Map<string, any>(manifesto.itens.map((i: any) => [i.id, i]))
    const somaClass = manifesto.itens.reduce(
      (acc: Record<string, number>, i: any) => {
        acc[i.classificacao] = (acc[i.classificacao] || 0) + 1
        return acc
      },
      { aproveitar: 0, converter: 0, largar: 0 },
    )
    expect(manifesto.resumo.totalItens).toBe(manifesto.itens.length)
    expect(manifesto.resumo.porClassificacao).toEqual(somaClass)

    const tv = manifesto.resumo.totaisVerificados
    expect(tv.audiosMp3ElevenLabs).toBe(porId.get('audios-elevenlabs-pagos').quantidade)
    expect(tv.audiosMp3Humanos).toBe(porId.get('audios-humanos-tatoeba').quantidade)
    expect(tv.modelos3dGlb).toBe(porId.get('modelos-3d-kit-cc0').quantidade)
    expect(tv.idiomasVocabulario).toBe(porId.get('vocabulario-lexico-packs').quantidade)
    expect(tv.falasHistoriasJson).toBe(porId.get('textos-dialogo-historias-json').quantidade)
    expect(tv.reencontrosPerfisJson).toBe(porId.get('revisao-espacada-enredo').quantidade)
    expect(tv.pacotesHistoriasTsPorMigrar).toBe(porId.get('pacotes-historias-rpg-ts').quantidade)
    expect(tv.moradoresFreiburg).toBe(porId.get('moradores-elenco-memoria').quantidade)
    expect(tv.skillsPipeline).toBe(porId.get('skills-pipeline-conteudo').quantidade)
    expect(tv.migrationsBanco).toBe(porId.get('sincronizacao-progresso-auth').quantidade)

    // Presença explícita do capítulo "Ajudante no café" (cafe-carreira.json) nos detalhes reais
    const histPacotes = porId.get('textos-dialogo-historias-json').detalhes.porPacote
    expect(histPacotes['cafe-carreira'].titulos).toContain('Ajudante no café')
    expect(histPacotes['misterio-pao']).toBeDefined()
    expect(histPacotes['padaria']).toBeDefined()

    // Limites explícitos da auditoria (o que está fora do git no magalu)
    expect(manifesto.limitesAuditoria.some((l: any) => l.onde.includes('magalu'))).toBe(true)
  })
})

describe('regressões da auditoria independente', () => {
  const porId = (m: any, id: string) => m.itens.find((i: any) => i.id === id).detalhes
  const executar = (args: string[], env = process.env) =>
    spawnSync(process.execPath, [SCRIPT_PATH, ...args], { env, encoding: 'utf8' })

  it('origem vazia é explícita; origem inexistente, arquivo e JSON inválido falham', () => {
    const origem = criarDirTemp()
    const out = join(criarDirTemp(), 'out.json')
    const vazio = executar(['--origem', origem, '--out', out])
    expect(vazio.status).toBe(0)
    expect(vazio.stderr).toContain('origem vazia')
    const m = JSON.parse(readFileSync(out, 'utf8'))
    expect(m.fonte.totalArquivosRepo).toBe(0)
    expect(m.itens.every((i: any) => i.quantidade === 0)).toBe(true)
    expect(executar(['--origem', join(origem, 'ausente'), '--out', out]).status).toBe(1)
    expect(executar(['--origem', out]).status).toBe(1)
    expect(executar(['--origem', '--check']).stderr).toContain('--origem exige')
    gravar(origem, 'src/data/rpg/historias/pacote.json', '{')
    expect(executar(['--origem', origem, '--out', out]).stderr).toContain('JSON inválido')
    expect(readFileSync(out, 'utf8')).toBe(serializarManifesto(m))
  })

  it('conta encontros gerados e favores separadamente, idiomas adicionais e núcleo RPG', () => {
    const origem = montarFixtureCompleta()
    gravar(origem, 'src/data/rpg/npcs/de-encontros.ts', [
      'export const ENCONTROS_DE = {',
      "  'frau-hug': {",
      "    assuntos: [{ id: 'pao' }, { id: 'massa' }],",
      "    favor: { id: 'favor-1' },",
      '  },',
      '}',
      'Object.assign(ENCONTROS_DE, {',
      "  'selin': encontro([",
      "    ['Assunto A', ['P', 'Q'], ['R', 'S']],",
      "    ['Assunto B', ['P', 'Q'], ['R', 'S']],",
      "  ], 'lugar', 0, 'favor'),",
      '})',
    ].join('\n'))
    gravar(origem, 'audio/es/npc/novo.mp3', Buffer.alloc(12))
    gravar(origem, 'audio/es/human/1.mp3', Buffer.alloc(10))
    gravar(origem, 'audio/es/human/2.mp3', Buffer.alloc(10))
    gravarJson(origem, 'audio/es/human.json', { source: 'tatoeba', clips: [
      { file: 'human/1.mp3', lic: 'CC BY 4.0' }, { file: 'human/ausente.mp3', lic: 'CC BY-NC 4.0' },
    ] })
    gravar(origem, 'outro/sem-origem.mp3', Buffer.alloc(10))
    gravarJson(origem, 'audio/es/npc/script.json', {
      clips: [{ file: 'novo.mp3', key: 'pacote/fala/A0' }, { file: 'ausente.mp3', key: 'pacote/fala/B1' }],
    })
    gravarJson(origem, 'src/data/lang/lex/de.json', { sn: { brot: [1, 2], wasser: [3] }, co: {} })
    gravar(origem, 'server/syncExtra.mjs', '')
    gravarJson(origem, 'src/lib/corpus/sources.json', { sources: [] })
    gravar(origem, 'src/lib/corpus/client.ts', '')
    gravar(origem, 'src/lib/rpg/quest.ts', '')
    gravar(origem, 'src/lib/rpg/quest.test.ts', '')
    const m = gerarInventario(origem)
    expect(porId(m, 'moradores-elenco-memoria')).toMatchObject({ npcsComEncontros: 2, assuntosEncontros: 4, favoresEncontros: 2 })
    expect(porId(m, 'audios-elevenlabs-pagos')).toMatchObject({ totalMp3: 5, porIdioma: { de: 3, fr: 1, es: 1 } })
    expect(porId(m, 'audios-elevenlabs-pagos').porPasta['audio/es/npc'].clipesComMp3PorPacote).toEqual({ pacote: 1 })
    expect(porId(m, 'audios-humanos-tatoeba')).toMatchObject({
      totalMp3: 4, porIdioma: { de: 2, es: 2 }, registrosSemMp3: 1,
      licencas: { 'CC BY 4.0': 2, 'CC BY-NC 4.0': 1, desconhecida: 1 },
    })
    expect(m.resumo.totaisVerificados).toMatchObject({ audiosMp3Repo: 10, audiosMp3SemClassificacao: ['outro/sem-origem.mp3'] })
    expect(porId(m, 'vocabulario-lexico-packs').totalSentidosIndividuais).toBe(4)
    expect(porId(m, 'sincronizacao-progresso-auth').modulosSync).toContain('server/syncExtra.mjs')
    expect(porId(m, 'vocabulario-lexico-packs').arquivosAuxiliares).toContain('src/lib/corpus/sources.json')
    const semRegistro = gerarInventario(origem)
    expect(semRegistro.itens.find((i: any) => i.id === 'camadas-sobrepostas-lib-sw')?.origem).not.toContain('src/lib/corpus/sources.json')
    expect(semRegistro.resumo.coberturaCaminhos.arquivosComReferenciaSobreposta).not.toContain('src/lib/corpus/sources.json')
    expect(porId(m, 'rotas-backend-legado').modulosServidorMjs).not.toContain('server/syncExtra.mjs')
    expect(porId(m, 'nucleo-rpg-legado')).toMatchObject({ modulosProducao: ['src/lib/rpg/quest.ts'], arquivosTeste: 1 })
    gravarJson(origem, 'audio/de/npc/script.json', { clips: [{ file: 'hug-1.mp3', key: 'cafe-carreira/f1/A0', de: 'Texto diferente' }] })
    expect(porId(gerarInventario(origem), 'audios-elevenlabs-pagos').porPasta['audio/de/npc'].mp3ComChaveETextoHistoria).toEqual({})
  })

  it('rejeita formato incorreto e chaves de pacote/idioma repetidas', () => {
    const origem = montarFixtureCompleta()
    const pacote = JSON.parse(readFileSync(join(origem, 'src/data/rpg/historias/cafe-carreira.json'), 'utf8'))
    gravarJson(origem, 'src/data/rpg/historias/duplicado.json', pacote)
    expect(() => gerarInventario(origem)).toThrow('Pacote duplicado')
    gravarJson(origem, 'src/data/rpg/historias/duplicado.json', { ...pacote, formato: 'historia/2' })
    expect(() => gerarInventario(origem)).toThrow('Formato historia/1 inválido')
  })

  it('clone de repo local (file://) limpa TMPDIR em sucesso, divergência, falha de clone e erro após clone', () => {
    const origem = montarFixtureCompleta()
    const tmp = criarDirTemp('inv-clone-tmp-')
    const out = join(criarDirTemp(), 'out.json')
    const git = (...args: string[]) => execFileSync('git', ['-C', origem, ...args], { stdio: 'pipe' })
    git('init', '-b', 'main')
    git('add', '.')
    git('-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.invalid', 'commit', '-m', 'fixture')
    const args = ['--clone', 'file://' + origem, '--out', out]
    const env = { ...process.env, TMPDIR: tmp, GIT_ALLOW_PROTOCOL: 'file' }
    expect(executar(args, env).status).toBe(0)
    expect(readdirSync(tmp)).toEqual([])
    expect(executar([...args, '--check'], env).status).toBe(0)
    expect(readdirSync(tmp)).toEqual([])
    writeFileSync(out, 'divergente')
    expect(executar([...args, '--check'], env).status).toBe(1)
    expect(readdirSync(tmp)).toEqual([])
    expect(executar(['--clone', 'file://' + join(origem, 'ausente'), '--out', out], env).status).toBe(1)
    expect(readdirSync(tmp)).toEqual([])
    gravar(origem, 'src/data/rpg/historias/invalido.json', '{')
    expect(() => gerarInventario(origem)).toThrow('limpa')
    git('add', '.')
    git('-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.invalid', 'commit', '-m', 'JSON inválido')
    expect(executar(args, env).stderr).toContain('JSON inválido')
    expect(readdirSync(tmp)).toEqual([])
  })

  it('validador relacional rejeita resumos adulterados e tipos inválidos sem lançar', () => {
    const base = gerarInventario(montarFixtureCompleta())
    for (const adulterar of [
      (m: any) => { m.fonte.totalBytesRepo = -1 },
      (m: any) => { m.fonte.commit = { slice: 3 } },
      (m: any) => { m.resumo.totaisVerificados.historiasJson++ },
      (m: any) => { m.resumo.totaisVerificados.bytesLargar++ },
      (m: any) => { m.resumo.coberturaCaminhos.arquivosCobertos++ },
      (m: any) => { m.itens[0].quantidade = 0.5 },
      (m: any) => { m.itens[0].quantidade++ },
      (m: any) => { m.itens[0].esforco = 'constructor' },
      (m: any) => { m.itens[0] = null },
      (m: any) => { m.itens[1].id = m.itens[0].id },
      (m: any) => { m.limitesAuditoria[0] = null },
    ]) {
      const m = structuredClone(base)
      adulterar(m)
      expect(validarManifesto(m).valido).toBe(false)
    }
  })

  it('manifesto real fecha somas por pacote, áudio, licença e cobertura', () => {
    const m = JSON.parse(readFileSync(MANIFESTO_PATH, 'utf8'))
    const hist = porId(m, 'textos-dialogo-historias-json')
    const pacotes = Object.values(hist.porPacote) as any[]
    for (const campo of ['historias', 'arcos', 'nos', 'falasPorFaixa', 'falasMemoria', 'totalFalas']) {
      expect(hist[campo]).toBe(pacotes.reduce((n, p) => n + p[campo], 0))
    }
    const audio = porId(m, 'audios-elevenlabs-pagos')
    const pastas = Object.values(audio.porPasta) as any[]
    expect(audio.totalMp3).toBe(pastas.reduce((n, p) => n + p.mp3, 0))
    expect(audio.totalBytes).toBe(pastas.reduce((n, p) => n + p.bytes, 0))
    expect(audio.totalMp3).toBe(Object.values(audio.porIdioma).reduce((n: number, p) => n + Number(p), 0))
    expect(pastas.filter(p => 'clipesRoteirizados' in p).every(p => p.clipesComMp3NoDisco + p.clipesSemMp3NoDisco === p.clipesRoteirizados)).toBe(true)
    const humanos = porId(m, 'audios-humanos-tatoeba')
    expect(humanos.totalMp3).toBe(Object.values(humanos.licencas).reduce((n: number, p) => n + Number(p), 0))
    const cobertura = m.resumo.coberturaCaminhos
    expect(cobertura.arquivosSemClassificacao).toBe(Object.values(cobertura.semClassificacaoPorGrupo).reduce((n: number, p: any) => n + p.arquivos, 0))
    const guia = readFileSync(join(REPO_ROOT, 'docs/inventario/README.md'), 'utf8')
    expect(guia).toContain(`${m.resumo.totalItens} itens`)
    for (const i of m.itens) {
      const linha = guia.split('\n').find(l => l.startsWith('| \`' + i.id + '\` |'))
      expect(linha, i.id).toBeDefined()
      expect(linha).toContain('**' + i.quantidade.toLocaleString('pt-BR') + ' ')
    }
    const fmt = (n: number) => n.toLocaleString('pt-BR')
    const mib = (n: number) => (n / 1048576).toFixed(1).replace('.', ',')
    expect(guia).toContain(`${fmt(m.fonte.totalArquivosRepo)} arquivos / ${mib(m.fonte.totalBytesRepo)} MiB`)
    expect(guia).toContain(`${fmt(m.resumo.totaisVerificados.arquivosLargar)} arquivos / ${mib(m.resumo.totaisVerificados.bytesLargar)} MiB`)
    expect(guia).toContain(`${fmt(cobertura.arquivosCobertos)} de ${fmt(m.fonte.totalArquivosRepo)} arquivos`)
    expect(guia).toContain(`${audio.porPasta['audio/de/npc'].mp3ComChaveETextoHistoria['misterio-pao']} MP3 versionados`)
    const npc = porId(m, 'moradores-elenco-memoria')
    expect(guia).toContain(`${npc.npcsComEncontros} com encontros, ${npc.assuntosEncontros} assuntos e ${npc.favoresEncontros} favores`)
  })
})

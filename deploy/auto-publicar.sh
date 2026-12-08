#!/usr/bin/env bash
# Publicação contínua do RPG de idiomas, rodando NO magalu (timer jogo-idiomas-deploy, a cada 2 min).
# Todo commit novo na origin/main vai para idiomas.mnrs.com.br/jogo/ se `npm run check` e o build
# passarem. Sem aprovação manual (decisão do Caio, 06/12/2026). Um build por vez (flock + nice).
# Falhou → a versão no ar continua e o SHA vai para .auto/falhou (não tenta de novo o mesmo commit).
set -euo pipefail

ROOT="${AUTO_PUBLICAR_ROOT:-/var/www/jogo}"
ESTADO="${AUTO_PUBLICAR_ESTADO:-$ROOT/.auto}"
REPO="${AUTO_PUBLICAR_REPO:-https://github.com/caiooliveirac/jogo-idiomas.git}"
GITHUB_REPO="${AUTO_PUBLICAR_GITHUB_REPO:-caiooliveirac/jogo-idiomas}"
STATUS_URL="${AUTO_PUBLICAR_STATUS_URL:-https://idiomas.mnrs.com.br/jogo/deploy-status.json}"
SEM_GITHUB="${AUTO_PUBLICAR_SEM_GITHUB:-0}"
LOG="$ESTADO/ultimo.log"

mkdir -p "$ESTADO"
TMP=""
LOCK_DIR=""
limpar_saida() {
  [ -n "$TMP" ] && rm -rf "$TMP" 2>/dev/null || true
  [ -n "$LOCK_DIR" ] && rmdir "$LOCK_DIR" 2>/dev/null || true
}
if command -v flock >/dev/null 2>&1; then
  exec 9>"$ESTADO/lock"
  flock -n 9 || exit 0
  trap limpar_saida EXIT
else
  LOCK_DIR="$ESTADO/lock.d"
  mkdir "$LOCK_DIR" 2>/dev/null || exit 0
  trap limpar_saida EXIT
fi

SHA="$(git ls-remote "$REPO" refs/heads/main | cut -f1)"
[[ "$SHA" =~ ^[0-9a-f]{40}$ ]] || { echo "sem acesso à main"; exit 1; }
[ "$(cat "$ROOT/current/healthz" 2>/dev/null || true)" = "$SHA" ] && exit 0
[ "$(cat "$ESTADO/falhou" 2>/dev/null || true)" = "$SHA" ] && exit 0

log() { printf '[auto-publicar %s] %s\n' "${SHA:0:7}" "$*"; }

# Função autocontida: sanitiza log, grava estado.json + current/deploy-status.json (atomicamente)
# e envia commit status ao GitHub (best-effort, timeout de 10s por tentativa). Nunca falha nem derruba a publicação.
reportar_estado() {
  local status="$1" etapa="$2" conversa="$3"
  local -a executor=(node)
  # GNU timeout está disponível no magalu; também limita falhas dentro do próprio Node.
  if command -v timeout >/dev/null 2>&1; then
    executor=(timeout -k 1s 25s node)
  fi
  AP_STATUS="$status" \
  AP_ETAPA="$etapa" \
  AP_CONVERSA="$conversa" \
  AP_SHA="$SHA" \
  AP_ROOT="$ROOT" \
  AP_ESTADO="$ESTADO" \
  AP_LOG="$LOG" \
  AP_TMP="${TMP:-}" \
  AP_GITHUB_REPO="$GITHUB_REPO" \
  AP_STATUS_URL="$STATUS_URL" \
  AP_SEM_GITHUB="$SEM_GITHUB" \
  "${executor[@]}" --input-type=module <<'NODE' >/dev/null 2>&1 || true
import fs from 'node:fs'
import path from 'node:path'
import { spawnSync } from 'node:child_process'

const status = process.env.AP_STATUS === 'ok' ? 'ok' : 'falhou'
const etapa = process.env.AP_ETAPA || (status === 'ok' ? 'no_ar' : 'clone')
const conversa = process.env.AP_CONVERSA || 'nao_executada'
const sha = (process.env.AP_SHA || '').trim()
const shaCurto = sha.slice(0, 7)
const rootDir = process.env.AP_ROOT || '/var/www/jogo'
const estadoDir = process.env.AP_ESTADO || path.join(rootDir, '.auto')
const logPath = process.env.AP_LOG || path.join(estadoDir, 'ultimo.log')
const tmpDir = process.env.AP_TMP || ''
const githubRepo = (process.env.AP_GITHUB_REPO || 'caiooliveirac/jogo-idiomas').trim()
const statusUrl = (process.env.AP_STATUS_URL || 'https://idiomas.mnrs.com.br/jogo/deploy-status.json').trim()
const semGithub = process.env.AP_SEM_GITHUB === '1' || process.env.AP_SEM_GITHUB === 'true'

const VARS_CONTROLE = new Set([
  'AP_STATUS',
  'AP_ETAPA',
  'AP_CONVERSA',
  'AP_SHA',
  'AP_ROOT',
  'AP_ESTADO',
  'AP_LOG',
  'AP_TMP',
  'AP_GITHUB_REPO',
  'AP_STATUS_URL',
  'AP_SEM_GITHUB',
  'AUTO_PUBLICAR_ROOT',
  'AUTO_PUBLICAR_ESTADO',
  'AUTO_PUBLICAR_REPO',
  'AUTO_PUBLICAR_GITHUB_REPO',
  'AUTO_PUBLICAR_STATUS_URL',
  'AUTO_PUBLICAR_SEM_GITHUB',
])

const NOME_ENV_SENSIVEL = /(?:TOKEN|SECRET|KEY|(?<!BY|COM)PASS|PASSWORD|SENHA|AUTH(?!OR)|COOKIE|CREDENTIAL|CHAVE|PRIVATE|APIKEY|BEARER|JWT)/i
const VARS_NAO_SENSIVEIS_ENV = /^(?:GIT_CONFIG_KEY_\d+|GIT_AUTHOR_.*|GIT_COMMITTER_.*|SSH_AUTH_SOCK|XAUTHORITY|GPG_AGENT_INFO|LESSKEY.*|KEYMAP|KEYBOARD.*)$/i

function lerTextoSeguro(caminho) {
  try {
    if (fs.statSync(caminho).size > 128) return ''
    return fs.readFileSync(caminho, 'utf8').trim()
  } catch {
    return ''
  }
}

function lerLogSeguro(caminho, maxBytes = 256 * 1024) {
  try {
    const st = fs.statSync(caminho)
    if (!st.isFile() || st.size <= 0) return ''
    // Não começar no meio de uma credencial, bloco PEM ou dump multilinha.
    if (st.size > maxBytes) return '[REDACTED] log excede limite de leitura segura'
    const fd = fs.openSync(caminho, 'r')
    try {
      const buf = Buffer.alloc(maxBytes + 1)
      const lidos = fs.readSync(fd, buf, 0, buf.length, 0)
      if (lidos > maxBytes) return '[REDACTED] log excede limite de leitura segura'
      return buf.subarray(0, lidos).toString('utf8')
    } finally {
      fs.closeSync(fd)
    }
  } catch {
    return ''
  }
}

function coletarSegredosEnv() {
  const valores = new Set()
  for (const [k, v] of Object.entries(process.env)) {
    if (VARS_CONTROLE.has(k)) continue
    if (VARS_NAO_SENSIVEIS_ENV.test(k)) continue
    if (!NOME_ENV_SENSIVEL.test(k)) continue
    if (typeof v !== 'string') continue
    const limpo = v.trim()
    if (limpo.length > 0) {
      valores.add(limpo)
      valores.add(JSON.stringify(limpo).slice(1, -1))
      valores.add(v)
      valores.add(limpo.replace(/[\x00-\x1f\x7f-\x9f]/g, ''))
      try {
        const enc = encodeURIComponent(limpo)
        if (enc !== limpo && enc.length > 0) valores.add(enc)
      } catch {
        // Ignora valor que não puder ser codificado.
      }
      if (limpo.includes('\n')) {
        for (const linha of limpo.split(/\r?\n/)) {
          const l = linha.trim()
          if (l.length > 0) valores.add(l)
        }
      }
    }
  }
  return [...valores].filter(Boolean).sort((a, b) => b.length - a.length)
}

function normalizarCaminhosTmp(texto) {
  if (!tmpDir) return texto
  const candidatos = new Set([
    tmpDir.replace(/\/+$/, ''),
    path.resolve(tmpDir).replace(/\/+$/, ''),
  ])
  try {
    const real = fs.realpathSync(tmpDir).replace(/\/+$/, '')
    if (real) candidatos.add(real)
  } catch {
    // Diretório temporário pode não existir em testes isolados.
  }
  let res = texto
  for (const base of [...candidatos].sort((a, b) => b.length - a.length)) {
    if (!base) continue
    res = res.split(`${base}/src/`).join('<repo>/')
    res = res.split(`${base}/src`).join('<repo>')
    res = res.split(`${base}/`).join('<tmp>/')
    res = res.split(base).join('<tmp>')
  }
  return res
}

function ehCaminhoSensivel(p) {
  if (!p) return false
  const semProto = p.replace(/^file:\/\//i, '')
  if (/(?:^|:)\/etc\/jogo-idiomas(?:\/|$)/.test(semProto)) return true
  if (/(?:^|\/)(?:\.ssh|\.gnupg|\.aws)(?:\/|$)/.test(semProto)) return true
  if (/(?:^|\/)\.config\/gh(?:\/|$)/.test(semProto)) return true
  if (/(?:^|\/)(?:\.npmrc|\.netrc)(?:\/|$)/.test(semProto)) return true
  if (semProto.includes('/')) {
    for (const seg of semProto.split('/')) {
      if (seg.toLowerCase().includes('.env')) return true
    }
    return false
  }
  return /^(?!process\.env\b)(?!import\.meta\.env\b)(?!meta\.env\b)[A-Za-z0-9_.-]*\.env/i.test(semProto)
}

function mascararCaminhosSensiveis(texto) {
  return texto.replace(/[^\s"'`<>()\[\]{};,]+/g, (token) => {
    const mSufixo = token.match(/^(.+?)(:[0-9]+(?::[0-9]+)?|[:.]+)?$/)
    const corpo = mSufixo ? mSufixo[1] : token
    const sufixo = mSufixo && mSufixo[2] ? mSufixo[2] : ''
    const idxEq = corpo.indexOf('=')
    if (idxEq > 0) {
      const esquerda = corpo.slice(0, idxEq + 1)
      const direita = corpo.slice(idxEq + 1)
      if (ehCaminhoSensivel(direita)) {
        return `${esquerda}[CAMINHO_OCULTO]${sufixo}`
      }
    }
    if (ehCaminhoSensivel(corpo)) {
      return `[CAMINHO_OCULTO]${sufixo}`
    }
    return token
  })
}

const SEGREDOS_ENV = coletarSegredosEnv()

function sanitizar(entrada) {
  if (!entrada) return ''
  let t = String(entrada)

  // Dumps de ambiente podem conter credenciais sem nomes reconhecíveis,
  // valores multilinha ou objetos aninhados. Não publicar fragmentos deles.
  if (t.split('\n').some(linha => linha.length > 8192)) {
    return '[REDACTED] log contém linha extensa demais para revisão segura'
  }

  // 1. Códigos ANSI, retornos de carro e caracteres de controle invisíveis.
  t = t.replace(/\x1b\][^\x07\x1b]*(?:\x07|\x1b\\)/g, '')
  t = t.replace(/\x1b\[[0-?]*[ -/]*[@-~]/g, '')
  t = t.replace(/\x9b[0-?]*[ -/]*[@-~]/g, '')
  t = t.replace(/\x1b[@-Z\\-_]/g, '')
  t = t.replace(/\r\n/g, '\n').replace(/\r/g, '\n')
  t = t.replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f-\x9f]/g, '')

  // Um dump explícito ou uma atribuição de ambiente fora da lista de
  // segredos conhecidos não é material apropriado para um endpoint público.
  if (/\b(?:process\.env|printenv|[Ee]nvironment variables|[Vv]ariáveis de ambiente)\b|^[ \t]*(?:export[ \t]+)?[A-Za-z_][A-Za-z0-9_]*[ \t]*=|(?:^|[{,])[ \t]*["'][A-Z_][A-Z0-9_]*["'][ \t]*:/m.test(t)) {
    // Atribuições isoladas também são ocultadas: não há como saber se o
    // valor é uma credencial, nem onde termina um valor multilinha.
    return '[REDACTED] log contém dados de ambiente'
  }

  if (/(?:token|secret|key|password|senha|authorization|cookie|credential)[A-Za-z0-9_.-]*["']?[ \t]*[:=][ \t]*(?:[|>][-+]?|["'])?[ \t]*$/im.test(t)) {
    return '[REDACTED] log contém possível segredo multilinha'
  }

  // 2. Blocos PRIVATE KEY (completos ou truncados).
  if (/-----BEGIN [A-Z0-9 ]*PRIVATE KEY(?: BLOCK)?-----[^\n]*\\[nr]/.test(t)) {
    return '[REDACTED] log contém chave privada serializada'
  }
  t = t.replace(/-----BEGIN [A-Z0-9 ]*PRIVATE KEY(?: BLOCK)?-----[\s\S]*?-----END [A-Z0-9 ]*PRIVATE KEY(?: BLOCK)?-----/g, '[REDACTED]')
  t = t.replace(/-----BEGIN [A-Z0-9 ]*PRIVATE KEY(?: BLOCK)?-----[\s\S]*/g, '[REDACTED]')
  if (/-----END [A-Z0-9 ]*PRIVATE KEY(?: BLOCK)?-----/.test(t)) {
    return '[REDACTED] log contém final de chave privada sem início'
  }

  // 3. Valores conhecidos: ocultar a linha inteira evita deixar fragmentos
  // após substituições sobrepostas ou alterar os delimitadores da credencial.
  t = t.split('\n').map(linha => SEGREDOS_ENV.some(segredo => linha.includes(segredo))
    ? '[REDACTED]' : linha).join('\n')

  // 4. Credenciais em URLs (user:pass@ ou token@).
  t = t.replace(/\b([a-z][a-z0-9+.-]*:\/\/)([^\s/@"'<>]+:[^\s/@"'<>]*)@/gi, '$1[REDACTED]@')
  t = t.replace(/\b(https?:\/\/)([^\s/@"'<>]+)@/gi, '$1[REDACTED]@')

  t = t.split('\n').map(linha => /[a-z][a-z0-9+.-]*:\/\/[^\s]*@/i.test(linha.replace(/\[REDACTED\]@/g, '')) ? '[REDACTED]' : linha).join('\n')

  // 5. Headers e esquemas de autenticação: ocultar a linha inteira.
  t = t.split('\n').map(linha => /\b(?:(?:proxy-)?authorization|(?:set-)?cookie|x-api-key|xi-api-key|api-key)\s*:|\b(?:Bearer|Basic)\s+/i.test(linha) ? '[REDACTED]' : linha).join('\n')

  // 6. Tokens e chaves conhecidas.
  t = t.replace(/\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9_]{6,}/g, '[REDACTED]')
  t = t.replace(/\bgithub_pat_[A-Za-z0-9_]{6,}/g, '[REDACTED]')
  t = t.replace(/\bsk-ant-[A-Za-z0-9_-]{6,}/g, '[REDACTED]')
  t = t.replace(/\bsk-(?:proj-|live-|test-|svcacct-)?[A-Za-z0-9_-]{10,}/g, '[REDACTED]')
  t = t.replace(/\bsk_[A-Za-z0-9_-]{10,}/g, '[REDACTED]')
  t = t.replace(/\bAIza[0-9A-Za-z_-]{16,}/g, '[REDACTED]')
  t = t.replace(/\b(?:AKIA|ASIA|AIDA|AROA)[0-9A-Z]{16}(?![0-9A-Z])/g, '[REDACTED]')
  t = t.replace(/\bxox[a-zA-Z](?:\.xox[a-zA-Z])?-[0-9A-Za-z-]{8,}/g, '[REDACTED]')
  t = t.replace(/\bnpm_[A-Za-z0-9]{16,}/g, '[REDACTED]')
  t = t.replace(/\beyJ[A-Za-z0-9_-]{4,}\.[A-Za-z0-9_-]{4,}(?:\.[A-Za-z0-9_-]*)?/g, '[REDACTED]')

  // 7. A linha inteira é ocultada quando há pares/flags sensíveis:
  // aspas escapadas, vários valores e delimitadores em senhas não são
  // analisáveis de modo confiável por uma expressão regular de valor.
  t = t.split('\n').map(linha => {
    const chave = /(?:token|secret|key|(?<!by|com)pass(?!ed\b|ing\b)|senha|auth(?!or\b)|cookie|credential|chave|private|jwt|bearer)[A-Za-z0-9_.-]*["']?\s*[:=]/i
    const flag = /--(?:token|secret|password|passwd|api-key|apikey|auth-token|access-token)\b/i
    return chave.test(linha) || flag.test(linha) ? '[REDACTED]' : linha
  }).join('\n')

  // 8. Normalização do diretório temporário $TMP/src/ -> <repo>/ (antes de mascarar caminhos).
  t = normalizarCaminhosTmp(t)

  // 9. Caminhos com credenciais ou .env -> [CAMINHO_OCULTO].
  t = mascararCaminhosSensiveis(t)

  return t
}

function truncarUmaLinha(texto, max = 140) {
  const limpa = texto.replace(/\s+/g, ' ').trim()
  if (limpa.length <= max) return limpa
  return limpa.slice(0, max - 3).replace(/[\uD800-\uDBFF]$/, '').trimEnd() + '...'
}

function extrairResumoFalha(logSanitizado, nomeEtapa) {
  const marcador = `=== etapa: ${nomeEtapa} ===`
  const idx = logSanitizado.lastIndexOf(marcador)
  const trechoEtapa = idx >= 0 ? logSanitizado.slice(idx + marcador.length) : logSanitizado
  const linhas = trechoEtapa
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !/^=== etapa: .+ ===$/.test(l))

  const ignorarRuido = /^(?:npm notice|npm error A complete log|npm error Lifecycle script|at\s+\S+|[-=_~*]{3,})$/i
  const padraoErro = /(?:FAIL|ERR!|ERROR|ERRO|Error:|error TS\d+|fatal:|Exception|AssertionError|Command failed|×|SyntaxError|TypeError|ReferenceError)/

  let escolhida = ''
  for (let i = linhas.length - 1; i >= 0; i--) {
    if (!ignorarRuido.test(linhas[i]) && padraoErro.test(linhas[i])) {
      escolhida = linhas[i]
      break
    }
  }
  if (!escolhida) {
    for (let i = linhas.length - 1; i >= 0; i--) {
      if (!ignorarRuido.test(linhas[i])) {
        escolhida = linhas[i]
        break
      }
    }
  }
  const base = escolhida ? `Falha em ${nomeEtapa}: ${escolhida}` : `Falha em ${nomeEtapa}`
  return truncarUmaLinha(base, 140)
}

function extrairTrechoLog(logSanitizado) {
  const linhas = logSanitizado.split('\n')
  while (linhas.length > 0 && linhas[linhas.length - 1].trim() === '') {
    linhas.pop()
  }
  let trecho = linhas.slice(-35).join('\n').trim()
  if (trecho.length > 3500) {
    const prefixo = '...[truncado]\n'
    trecho = prefixo + trecho.slice(-(3500 - prefixo.length))
    const pos = trecho.split('\n')
    if (pos.length > 35) {
      trecho = prefixo + pos.slice(-34).join('\n')
    }
  }
  return trecho
}

function gravarAtomico(destino, conteudo) {
  const dir = path.dirname(destino)
  const tmp = path.join(dir, `.${path.basename(destino)}.tmp.${process.pid}.${Date.now()}`)
  try {
    fs.writeFileSync(tmp, conteudo, { encoding: 'utf8', mode: 0o644 })
    try {
      fs.chmodSync(tmp, 0o644)
    } catch {
      // Ignora se chmod não for permitido.
    }
    fs.renameSync(tmp, destino)
  } catch {
    try {
      fs.unlinkSync(tmp)
    } catch {
      // Ignora erro de limpeza do temporário.
    }
  }
}

const healthz = lerTextoSeguro(path.join(rootDir, 'current', 'healthz'))
const emProducao = /^[a-f0-9]{40}$/.test(healthz) ? healthz : ''
let resumo = ''
let trechoLog = ''

if (status === 'ok') {
  const baseOk = conversa === 'falhou'
    ? `Deploy ${shaCurto} no ar (conversa falhou)`
    : `Deploy ${shaCurto} no ar`
  resumo = truncarUmaLinha(sanitizar(baseOk), 140)
  trechoLog = ''
} else {
  const logSanitizado = sanitizar(lerLogSeguro(logPath))
  trechoLog = extrairTrechoLog(logSanitizado)
  resumo = extrairResumoFalha(logSanitizado, etapa)
}

const registro = {
  versao: 1,
  status,
  sha,
  sha_curto: shaCurto,
  em_producao: emProducao,
  etapa,
  resumo,
  trecho_log: trechoLog,
  conversa,
  atualizado_em: new Date().toISOString(),
}

const json = JSON.stringify(registro, null, 2) + '\n'

// 1. Gravação persistente em $ESTADO/estado.json.
try {
  fs.mkdirSync(estadoDir, { recursive: true })
  gravarAtomico(path.join(estadoDir, 'estado.json'), json)
} catch {
  // Não-bloqueante.
}

// 2. Espelho público em $ROOT/current/deploy-status.json se $ROOT/current existir.
try {
  const currentDir = path.join(rootDir, 'current')
  if (fs.statSync(currentDir).isDirectory()) {
    gravarAtomico(path.join(currentDir, 'deploy-status.json'), json)
  }
} catch {
  // Não-bloqueante: current/ ausente ou sem permissão de escrita não pode interromper a publicação.
}

function urlPublica(valor) {
  try {
    const url = new URL(valor)
    if (url.protocol === 'https:' && !url.username && !url.password && !url.search && !url.hash) return url.href
  } catch { /* configuração inválida */ }
  return 'https://idiomas.mnrs.com.br/jogo/deploy-status.json'
}

// 3. Status de commit no GitHub (best-effort, timeout de 10s por tentativa, falhas silenciadas).
if (!semGithub && /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(githubRepo) && sha) {
  try {
    const payload = JSON.stringify({
      state: status === 'ok' ? 'success' : 'failure',
      context: 'magalu/auto-publicar',
      description: resumo,
      target_url: urlPublica(statusUrl),
    })
    const token = (process.env.GH_TOKEN || process.env.GITHUB_TOKEN || '').trim()
    let enviado = false
    if (token) {
      const tokenEscapado = token.replace(/[\r\n]/g, '').replace(/\\/g, '\\\\').replace(/"/g, '\\"')
      const r = spawnSync(
        'curl',
        [
          '-q', '-fsS',
          '--connect-timeout', '5',
          '--max-time', '10',
          '-X', 'POST',
          '-H', 'Accept: application/vnd.github+json',
          '-H', 'X-GitHub-Api-Version: 2022-11-28',
          '-H', 'Content-Type: application/json',
          '-K', '-',
          '--data-binary', payload,
          `https://api.github.com/repos/${githubRepo}/statuses/${sha}`,
        ],
        {
          input: `header = "Authorization: Bearer ${tokenEscapado}"\n`,
          timeout: 10_000,
          killSignal: 'SIGKILL',
          stdio: ['pipe', 'ignore', 'ignore'],
        },
      )
      enviado = r.status === 0
    }
    if (!enviado) {
      spawnSync(
        'gh',
        ['api', '--method', 'POST', `repos/${githubRepo}/statuses/${sha}`, '--input', '-'],
        {
          input: payload,
          timeout: 10_000,
          killSignal: 'SIGKILL',
          stdio: ['pipe', 'ignore', 'ignore'],
        },
      )
    }
  } catch {
    // Best-effort: nunca impede a publicação.
  }
}
NODE
  return 0
}

falhar_etapa() {
  local etapa="$1"
  printf '%s\n' "$SHA" > "$ESTADO/falhou.tmp" && mv -f "$ESTADO/falhou.tmp" "$ESTADO/falhou"
  reportar_estado "falhou" "$etapa" "nao_executada"
  local atual
  atual="$(cat "$ROOT/current/healthz" 2>/dev/null || true)"
  log "FALHOU em $etapa (ver $LOG); no ar continua ${atual:-nenhum}"
  exit 1
}

rodar_etapa() {
  local etapa="$1"
  shift
  printf '=== etapa: %s ===\n' "$etapa" >> "$LOG"
  if ! "$@" >> "$LOG" 2>&1; then
    falhar_etapa "$etapa"
  fi
}

etapa_clone() {
  git clone -q --filter=blob:none "$REPO" "$TMP/src" \
    && git -C "$TMP/src" checkout -q "$SHA"
}

etapa_npm_ci() {
  (cd "$TMP/src" && npm ci --silent --no-audit --no-fund)
}

etapa_check() {
  (cd "$TMP/src" && npm run check --silent)
}

etapa_build() {
  (cd "$TMP/src" && npm run build --silent)
}

etapa_ativar() {
  printf '%s' "$SHA" > "$TMP/src/dist/healthz" \
    && mkdir -p "$ROOT/releases" \
    && tar -czf "$ROOT/releases/incoming.tgz" -C "$TMP/src/dist" . \
    && cp "$TMP/src/deploy/activate.sh" "$TMP/src/deploy/rollback.sh" "$TMP/src/deploy/conversa-ativar.sh" "$ROOT/" \
    && bash "$ROOT/activate.sh" "$SHA"
}

TMP_BASE="${TMPDIR:-/tmp}"
TMP_BASE="${TMP_BASE%/}"
TMP="$(mktemp -d "${TMP_BASE:-/tmp}/auto-publicar.XXXXXX")"

(umask 077; : > "$LOG")
chmod 600 "$LOG" 2>/dev/null || true
log "build"

rodar_etapa "clone" etapa_clone
rodar_etapa "npm_ci" etapa_npm_ci
rodar_etapa "check" etapa_check
rodar_etapa "build" etapa_build
rodar_etapa "ativar" etapa_ativar

log "no ar"

# Servidor da conversa livre (07/12): falhar aqui não derruba o site; o jogo cai no motor local.
CONVERSA_ESTADO="ok"
if ! bash "$ROOT/conversa-ativar.sh" "$SHA" "$TMP/src/dist-server" >> "$LOG" 2>&1; then
  CONVERSA_ESTADO="falhou"
  log "conversa: falhou (site no ar)"
fi

# A atualização precede o reporte externo; a falha de um não mascara a do outro.
# mv = inode novo; o bash em execução não é afetado.
ATUALIZACAO_OK=0
if cp "$TMP/src/deploy/auto-publicar.sh" "$ROOT/auto-publicar.sh.novo" \
  && chmod +x "$ROOT/auto-publicar.sh.novo" \
  && mv -f "$ROOT/auto-publicar.sh.novo" "$ROOT/auto-publicar.sh"; then
  ATUALIZACAO_OK=1
fi
reportar_estado "ok" "no_ar" "$CONVERSA_ESTADO"
[ "$ATUALIZACAO_OK" = 1 ]

# Preflight #802 · t1 (#805) — Tripo, oficina, vault, fila de Dublin e produção

Executado em 08/12/2026 (~19:30 BRT) no container descartável do Mission (`agente/805-…`, base `b470c696` = `origin/main` = `mission/802`).
Nenhum segredo foi lido, impresso ou procurado fora dos caminhos documentados pelo próprio repositório.

## Resultado em uma linha

**BLOQUEIO ARTÍSTICO** — este executor **não tem** cliente Tripo, oficina de conceitos nem escrita no vault, e nem permissão de escrita em `public/modelos/`. Zero gerações, zero créditos, zero compras. Produção está **em dia com a `main`** (não há deploy pendente): o que falta em Dublin é **asset**, não deploy.

## 1. Tripo (cliente MCP / saldo)

| Verificação | Comando | Resultado |
|---|---|---|
| Cliente MCP da VPS usado por `scripts/visual/baixar-tripo.mjs` | `ls -la ~/.config/tripo` | `No such file or directory` (nem `~/.config` existe) |
| Variáveis de ambiente com credencial | `env \| cut -d= -f1 \| grep -iE 'tripo\|meshy'` (só **nomes**, nunca valores) | nenhuma |
| Ferramenta MCP do Tripo nesta sessão | lista de ferramentas do agente | ausente |
| Saldo | `tripo.mjs call …` | **não verificável**: sem cliente não há como consultar a conta |
| Custo real por geração | idem | **não verificável** aqui; tem de ser lido na conta antes de gerar (multivista HD v3.5 com textura 2K para marco; imagem única v3.1 para kit) |

Conclusão: **acesso efetivo ao Tripo = NÃO**. Não houve tentativa de obter credencial por outro caminho.

## 2. Oficina de conceitos, vault e GitHub

| Verificação | Resultado |
|---|---|
| `~/bin/conceito.sh` (Codex + image_gen, passo 4 do motor visual) | ausente (`~/bin` não existe) → conceitos diorama **não** podem ser pintados aqui; ficaram só os prompts prontos |
| Escrita no vault `caiooliveirac/jogo-idiomas-vault` | `git ls-remote` → `could not read Username for 'https://github.com'` → **sem acesso** (nem leitura). Espelho no formato do vault em `docs/evidencias/issue-802/vault/arte/cidades/dublin/` |
| `gh` (PRs abertos) | não instalado. Substituto: `git ls-remote origin` → `mission/802` = `b470c696` (= `main`); ramos de Dublin vivos: `claude/dublin-no-mundo`, `claude/dublin-matriz-curriculo` (já entraram na `main` via #732/#742). Ramos de t2/t3 desta missão ainda não publicados |
| `docs/fila-pausada.md` | não existe no repositório (fila não está pausada por arquivo) |
| Escrita em `public/modelos/` | **negada a este agente** pela configuração de permissões (leitura, `stat` e escrita) → mesmo com GLB em mãos, `integrar.mjs` e `CREDITOS.md` não poderiam ser tocados daqui |

## 3. Fila de Dublin (`npm run metas -- dublin`)

```
Dublin · Liffey (dublin): 6/11 metas batidas
  · fachadas figurantes (casario com o kit da cidade)      0 / 24
  · missões (fios do caderno)                             7 / 8
  · prédios realistas (modelo próprio)                    0 / 8  (motor visual)
  · variações do kit de casario                           0 / 12  (motor visual)
  · enfeites e barracas modelados                         0 / 8  (motor visual)
  ✓ interiores visitáveis                                 3 / 3
  → próximo: dublin-missoes-8, dublin-fachadas-8, dublin-marcos-2, dublin-kit-6, dublin-enfeites-3
```

## 4. Produção: deploy × asset

| Pergunta | Evidência | Resposta |
|---|---|---|
| O que está no ar é a `main`? | `curl -s https://idiomas.mnrs.com.br/jogo/healthz` → `b470c696afc80fad16e11b9dc9df2a28f583459a`; `git rev-parse origin/main` → `b470c696afc80fad16e11b9dc9df2a28f583459a` | **Sim, idênticos.** Não há deploy atrasado |
| O manifesto/arquivos servidos podem ser lidos daqui? | `curl -I …/jogo/`, `…/jogo/modelos/kaufhaus.glb`, `…/jogo/modelos/dublin-hapenny.glb` → todos `302` para `*.cloudflareaccess.com` (Cloudflare Access); só `/jogo/healthz` é público (`deploy/nginx.conf:28`) | **Não**: o conteúdo servido fica atrás do login. A comparação arquivo a arquivo tem de ser feita no magalu (`/var/www/jogo/current/`) ou com sessão Access |
| Existe GLB arquitetônico de Dublin na `main`? | `npm run metas -- dublin` → `prédios realistas 0 / 8`, `kit 0 / 12`; #681 (`docs/evidencias/issue-681/metricas-dublin.json`) declarou 0 GLB; mapa usa `kind: 'georgiana' \| 'portico-dublin' \| 'torre-dublin' \| 'galeria-dublin'` (procedural de `src/render/irlanda.ts`) e `cascaDublin` (`src/render/estacao.ts`) | **Não.** Como o SHA no ar = `main`, a produção também não tem: **falta de asset**, não falta de deploy |

### Verificação pós-deploy (para quando houver GLB)

```sh
# 1. SHA no ar = merge da main
curl -s https://idiomas.mnrs.com.br/jogo/healthz; git rev-parse origin/main
# 2. no magalu (ou com sessão Cloudflare Access): cada GLB aprovado servido com o mesmo sha256 do CREDITOS.md
for f in /var/www/jogo/current/modelos/dublin-*.glb; do sha256sum "$f"; done
grep -A0 'dublin-' public/modelos/CREDITOS.md
```

## 5. Regra de bloqueio aplicada

O pedido proíbe fingir entrega e aceitar placeholder procedural. Sem Tripo e sem acervo licenciado fiel (curadoria em `dossie-visual-dublin.md` §3), a geração foi **interrompida antes de qualquer gasto**. O que este executor entregou é o que não depende de credencial: `rua.json` dos 8 marcos + kit, 72 referências reais licenciadas com autor/licença, pranchas por marco, prompts de conceito diorama prontos e curadoria de acervo aberto. Executor necessário para destravar: **a VPS/magalu com `~/.config/tripo/tripo.mjs` e `~/bin/conceito.sh`** (ou sessão do Caio com o MCP do Tripo), roteiro em `dossie-visual-dublin.md` §5.

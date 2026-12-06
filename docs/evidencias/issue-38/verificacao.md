# Issue #38 — revisão independente do inventário

## Fonte e método

Clone raso independente, fora de /work/repo, somente leitura:
`git clone --depth 1 https://github.com/caiooliveirac/idiomas.git "$tmp/idiomas"`.
Commit `789aaafc2720548a443c47624ec9361e149308ed`, árvore limpa. O manifesto inicial passou no --check, o que demonstrava reprodução do gerador, **não** correção independente de suas métricas.

Cruzamento adicional em Python 3 (stdlib: pathlib, json, collections, subprocess), sem importar ou executar o código antigo nem o gerador Node: enumeração de `git ls-files -z`, `stat().st_size`, listas/globs de arquivos e acesso direto aos campos dos JSONs. Asserções com o manifesto final. Para NPCs e cenas, leitura estática das declarações e contagem das duas formas de autoria. Para blocos a largar, união de conjuntos de caminhos e asserção de interseções vazias.

Comandos simples de confirmação no clone:

```sh
git rev-parse HEAD
git ls-files | wc -l                                      # 2080
git ls-files '*.mp3' | awk -F/ '{print $1"/"$2"/"$3}' | sort | uniq -c
git ls-files 'public/world/*.glb' | wc -l                   # 16
git ls-files '.claude/skills/*/SKILL.md' | wc -l             # 4
git ls-files 'server/sync*' 'db/migrations/*'                 # 2 + 3
git ls-files 'src/lib/rpg/*.ts' | grep -v /packs/            # conferir outros domínios
git status --short                                         # vazio
```

Para reproduzir as contagens de formas/sentidos/falas sem o gerador (na raiz do clone):

```python
from pathlib import Path
import json
def load(p): return json.loads(p.read_text())
hist = [load(p) for p in Path('src/data/rpg/historias').glob('*.json')]
h = [x for p in hist for x in p['historias']]
nodes = [n for x in h for n in x['quest']['nos']]
print(len(hist), len(h), len(nodes), sum(len(n['saidas']) for n in nodes))
print(sum(len(f['nivel']) for x in h for f in x['falas']),
      sum(len(m) for p in hist for m in p.get('memoria', {}).values()))
lex = [load(p) for p in Path('src/data/lang/lex').glob('*.json')]
packs = [load(p) for p in Path('src/data/lang/packs').glob('*.json')]
print(len(lex), len(packs), sum(len(x['sn']) for x in lex),
      sum(len(s) for x in lex for s in x['sn'].values()))
print({k: sum(len(x[k]) for x in packs) for k in ('forms','lemmas','ex','tx')})
```

## Saída do cruzamento independente (manifesto final)

```text
commit: 789aaafc2720548a443c47624ec9361e149308ed
arquivos rastreados: 2080
bytes rastreados: 168508668
pacotes historia/1: 3
histórias: 5
arcos: 1
nós: 24
saídas: 78
falas estruturadas: 24
variantes de faixa: 48
memória: 19
falas totais: 67
capítulo café: Ajudante no café
revisao perfisReencontro: 8
revisao modelosPedido: 6
revisao falasModelos: 12
revisao falasEvocacao: 5
revisao dicasTermos: 35
revisao gruposSemanticos: 5
revisao agendasNpc: 3
MP3 por pasta: {'audio/de/eleven': 9, 'audio/de/human': 50, 'audio/de/npc': 91, 'audio/fr/npc': 4}
MP3 ElevenLabs: 104
bytes ElevenLabs: 10970739
MP3 ElevenLabs por idioma: {'de': 100, 'fr': 4}
MP3 humanos: 50
bytes humanos: 566501
licenças de arquivos humanos: {'CC BY 4.0': 9, 'CC BY-NC 4.0': 41}
registros humanos sem arquivo: 0
audio/de/npc/script.json sem MP3: 78
audio/fr/npc/script.json sem MP3: 5
Total roteirizado sem MP3: 83
MP3 misterio-pao chave+texto+arquivo: 17
world extensões: {'.md': 1, '.hdr': 1, '.jpg': 15, '.glb': 16}
world bytes: 4192795
idiomas lex: 25
idiomas packs: 25
idiomas únicos: 25
lex sn: 81302
lex co: 21502
sentidos individuais: 134304
packs forms: 485441
packs lemmas: 329210
packs ex: 19888
packs tx: 46268
módulos top-level por converter: 27
módulos missões RPG: 11
wrappers: ['src/lib/rpg/packs/misterio-pao.ts', 'src/lib/rpg/packs/padaria.ts']
missões agnósticas: 10
cenas (enumeração SCENES): 8
moradores: 24
NPCs com encontros: 24
assuntos (33 diretos + 16 helper): 49
favores (16 diretos + 8 helper): 24
skills: 4
docs/conteudo: 3
server/sync*: 2
src/lib/sync*: 3
migrations: 3
núcleo RPG produção: 35
núcleo RPG testes: 21
fichas cultura: 56
entradas biblioteca: 48
pedagogia produção: 37
pedagogia testes: 25
compilador produção: 6
diretor produção: 33
inventário produção: 8
famílias diretor: 15
regiões: 2
world módulos: 17
planos-docs-evidencias-scripts arquivos: 1099
planos-docs-evidencias-scripts bytes: 118138738
views-ui-legadas arquivos: 153
views-ui-legadas bytes: 1613006
camadas-sobrepostas-lib-sw arquivos: 99
camadas-sobrepostas-lib-sw bytes: 529461
assets-pwa-legado arquivos: 34
assets-pwa-legado bytes: 1352913
rotas-backend-legado arquivos: 16
rotas-backend-legado bytes: 146171
prototipo-monolitico-legacy arquivos: 1
prototipo-monolitico-legacy bytes: 69379
largar união sem duplicidade: 1402
largar bytes: 121849668
Auditoria independente OK
```

## Achados e correções

| Achado | Revisão |
|---|---|
| 16 NPCs com encontros / 50 assuntos | 16 objetos diretos + 8 chamadas de encontro = 24 NPCs, 33 + 16 = 49 assuntos e 16 + 8 = 24 favores. Antes, o regex incluía IDs de favores e ignorava encontros gerados. |
| 28 MP3 de misterio-pao no guia | 18 registros com prefixo misterio-pao/ no script; 17 com arquivo e chave + texto na língua da história correspondentes, 1 sem arquivo (pao-museum/B1). O total 104 ElevenLabs estava correto; 78 + 5 ausentes = 83. Não garantir áudio para pacote sem verificar texto/arquivo. |
| 81.302 sentidos | São chaves de entradas sn, com 134.304 sentidos individuais; distinguir no JSON/guia. |
| Título de café | O título de diário é Ajudante no café; o título da quest é diferente. Preferir o diário e testar o capítulo pelo título. |
| Núcleo RPG fora de packs | 56 arquivos TS diretamente em src/lib/rpg (35 produção, 21 testes): novo item converter. Inclui Luna, piloto, quest, arcos, profissão, persistência, rotinas, economia; não confundir quantidade de módulos com quantidade de histórias. |
| Dependências do léxico e persistência | Registro de fontes/licenças (src/lib/corpus/sources.json, sources.ts, types.ts) é usado por pack.ts. Separado do runtime Corpus Engine; reduz largar de 1.405 a 1.402 arquivos (121.849.668 bytes). Auxiliares do léxico (incl. testes), store, bridge, events, import/export agora inventariados. |
| Cobertura implícita | 2.018 arquivos referenciados, 62 em grupos residuais explicitamente não classificados (incl. infra, módulos transversais e testes); kit.json tem referência compartilhada, não duplicar pesos. Os 6 grupos largar são disjuntos, ver saída acima. |
| Origem e JSON | Consultar checkout Git limpo e completo (status e índice), rejeitar arquivo em vez de diretório, JSON inválido, formato inesperado, duplicação de pack/idioma, argumentos ambíguos, tentativa de escrever na origem. Origem vazia registra zeros/aviso. Diretórios opcionais ausentes não impedem inventário. |
| Áudio e sync fixos | Descoberta de outros idiomas/pastas de áudio e server/sync*; MP3 fora das categorias aparecem no resumo. Licenças humanas contam arquivos realmente existentes, registros sem arquivo e licença desconhecida são explícitos. |
| Validação e testes | 4 → 10 testes offline, incluindo clone raso file:// local, TMPDIR vazio após sucesso, divergência, erro de clone e erro após clone; schema, totais cruzados, resumo adulterado, dependências e contagens do guia. |
| Unidades | MiB/KiB são os números binários do JSON, antes rotulados MB/KB. |
| URL / preservação do progresso | Configuração do legado faz proxy na raiz para 127.0.0.1:3160 (labctl: pm2 idiomas); novo usa base /jogo/ e alias /var/www/jogo/current/. Mesmo domínio não implica save compatível: store.ts legado com id:*, main.ts novo com freiburg-memoria-v1. Legado registra /sw.js com scope /. Checar desligamento do SW, migração/exportação de progresso, backup restaurável, rollback e rotas antes da virada. Redirect temporário primeiro, 301 depois; aprovação do dono. |
| Skills e peso | wc -c no clone: criar-historia 2584, criar-reencontro 1954, escrever-falas 1824, migrar-historia 1814. A primeira já excede por 24 bytes o teto de 2560 do novo repo; condensar na futura Fatia 1. Nenhuma skill copiada agora. |

Números principais preservados: 5 histórias, 1 arco, 24 nós, 78 saídas, 67 falas (24 estruturadas → 48 variantes + 19 memória); 8 perfis/17 falas de revisão; 104 MP3 ElevenLabs + 50 humanos = 154 de todos os MP3 versionados; 16 GLB; 25 idiomas em cada acervo; 38 módulos de packs/missões TS, 24 moradores, 4 skills, 3 SQL. A existência de arquivo não assegura licença, adequação pedagógica ou integração pronta: decisão de migração segue pendente. Licenças conferidas nos manifestos/CREDITS versionados, sem consultar servidores externos.

## Verificações finais

- `node scripts/inventario-legado.mjs --origem "$tmp/idiomas" --check` → código 0, manifesto idêntico (23 itens, 789aaaf).
- `node scripts/inventario-legado.mjs --clone --check` → código 0, manifesto idêntico (23 itens, 789aaaf). Limpeza automática do clone.
- `npx --no-install vitest run scripts/inventario-legado.test.ts` → 1 arquivo, 10 testes verdes, ~1,53s.
- `npm run check && npm run build` → código 0:
  - tsc sem erros; 10 arquivos, 114/114 testes, 3,66s.
  - peso fixo preservado: 3,5 KB ≈ 1014 tokens.
  - build Vite 8.4.1: 33 módulos, 260ms, dist/index.html 15,27 kB; dist/assets/index-ad3Iys2T.js 698,93 kB (gzip 188,30 kB).
  - aviso preexistente do Vite sobre __dirname/configLoader native; sem erro, sem alteração em vite.config.ts por fronteira de escopo.
- `git diff --check` → sem whitespace inválido.
- Sem navegador, smoke, vídeo, chamadas pagas, deploy, push, PR, merge ou acesso ao servidor. npm check/build usam dependências já instaladas, sem rede. As únicas chamadas de rede foram os clones Git rasos autorizados.
- Não existe ref local main neste checkout; comparação com `origin/main`. Somente arquivos de inventário/package.json e evidências das issues #29 e #38. Nada em src/, public/, deploy/, CLAUDE.md, docs/direcao.md, docs/pedagogia.md, skills ou vault-patch.
- Limite: análise estática de TS conforme estruturas atuais, não executar código legado. O manifesto não garante compatibilidade de assets nem inventaria cache/HD/banco/vhost ativos/vault fora do git. A URL é recomendação, não publicação. Cabe ao dono decidir; preview atual https://idiomas.mnrs.com.br/jogo/.

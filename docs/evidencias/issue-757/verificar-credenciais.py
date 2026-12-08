"""Varredura de marcadores de credencial em texto; não imprime valores encontrados."""
import pathlib
import re
import subprocess
import sys

root = pathlib.Path.cwd()
sufixos = {".ts", ".tsx", ".js", ".mjs", ".cjs", ".json", ".html", ".md", ".css", ".swift", ".plist", ".xcconfig", ".example", ".sh", ".py", ".service", ".conf", ".txt", ".yml", ".yaml", ".svg"}
tokens = re.compile(rb"\b(?:sk-(?:proj-|ant-|svcacct-)?[A-Za-z0-9_-]{32,}|cfast_[A-Za-z0-9_-]{28,}|[a-f0-9]{32}\.access|AKIA[A-Z0-9]{16}|eyJ[A-Za-z0-9_-]{12,}\.[A-Za-z0-9_-]{12,}\.[A-Za-z0-9_-]{24,})\b|-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----")
config = re.compile(rb"^\s*JOGO_ACCESS_CLIENT_(?:ID|SECRET)\s*=\s*([^\s#]+)", re.M)
email = re.compile(rb"(?i)\b[A-Z0-9._%+-]+@([A-Z0-9.-]+\.[A-Z]{2,})\b")
ignore = {"package-lock.json", "pnpm-lock.yaml", "yarn.lock", "uv.lock", "poetry.lock"}
def textual(path):
    return path.suffix.lower() in sufixos and path.name not in ignore and ".min.js" not in path.name

def verificar(rotulo, paths):
    n = 0
    suspeitas, emails = [], []
    for path in paths:
        if not textual(path) or not path.is_file():
            continue
        n += 1
        tem_token = tem_email = False
        with path.open("rb") as f:
            for linha in f:
                if tokens.search(linha):
                    tem_token = True
                if path.suffix == ".xcconfig" or path.name.endswith(".xcconfig.example"):
                    m = config.search(linha.rstrip())
                    if m and not m[1].startswith((b"$(", b"${", b"//")):
                        tem_token = True
                for m in email.finditer(linha):
                    dominio = m[1].lower()
                    if not dominio.endswith((b".invalid", b".example", b".test", b".local")) and dominio not in (b"example.com", b"example.org", b"example.net", b"exemplo.com", b"exemplo.com.br"):
                        tem_email = True
        if tem_token:
            suspeitas.append(str(path.relative_to(root)))
        if tem_email:
            emails.append(str(path.relative_to(root)))
    print(f"{rotulo}: {n} arquivos textuais; {len(suspeitas)} com marcador de credencial; {len(emails)} com candidato a e-mail não-fixture.")
    for nome in suspeitas:
        print("  marcador a revisar:", nome)
    for nome in emails:
        print("  candidato a revisar:", nome)
    return len(suspeitas), len(emails)

paths = [root / p.decode() for p in subprocess.check_output(["git", "ls-files", "-z"]).split(b"\0") if p]
local = root / "apple/Local.xcconfig"
assert not local.exists(), "Local.xcconfig deve estar ausente nesta execução"
assert subprocess.run(["git", "check-ignore", "-q", "apple/Local.xcconfig"]).returncode == 0
assert not subprocess.check_output(["git", "ls-files", "--", "apple/Local.xcconfig"])
print("Local.xcconfig: ausente, ignorado, não rastreado.")
a = verificar("Git", paths)
dist = root / "dist"
if dist.is_dir():
    b = verificar("Bundle web (somente textos)", dist.rglob("*"))
else:
    print("Bundle web ainda não construído.")
    b = (0, 0)
sys.exit(1 if a[0] or b[0] else 0)

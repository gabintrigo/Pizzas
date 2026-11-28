import re, sys, pathlib

D = pathlib.Path(__file__).parent
P = D / "compras-hoje.html"
h = P.read_text(encoding="utf-8")


def rep(old, new, count=1):
    global h
    n = h.count(old)
    if n != count:
        sys.exit("expected %d, found %d: %r" % (count, n, old[:100]))
    h = h.replace(old, new)


# letra: Geist e JetBrains Mono em todo o lado
rep("family=Inter:wght@400;500;600&family=Space+Grotesk:wght@600;700&family=IBM+Plex+Mono:wght@500&", "")


def letra(m):
    css = m.group(0)
    css = re.sub(r'(?<!Geist,)\bInter,', "Geist,Inter,", css)
    return css.replace('"Space Grotesk",', "Geist,").replace('"IBM Plex Mono",', '"JetBrains Mono",')


h = re.sub(r"<style>.*?</style>", letra, h, flags=re.S)
CSS = (D / "skin.css").read_text(encoding="utf-8")
rep('</style>\n\n<header class="band">', CSS.strip("\n") + '\n</style>\n\n<header class="band">')
rep("pilZ: {}, pilL: {}, pilJ: {}, pilS: {} };", "pilZ: {}, pilL: {}, pilJ: {}, pilS: {}, pilT: {}, pilV: {}, pv: null };")
rep('  if (tab === "lista") { agendarDica(); pilulaChips($("#lojas"), bento.pilL); }\n  pilulaTimer();\n}',
    '  if (tab === "lista") { agendarDica(); pilulaChips($("#lojas"), bento.pilL); }\n  pilulaTimer();\n  pilulaTabs();\n}')
JS = (D / "skin.js").read_text(encoding="utf-8")
ANC = 'setInterval(() => { if (tab === "pizzas" && pzVista === "passos" && !wiz) renderPassos(); }, 60000);'
rep(ANC, JS.rstrip("\n") + "\n" + ANC)
P.write_text(h, encoding="utf-8")
print("ok", len(h))

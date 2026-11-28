"""Monta a app Compras como PWA (pasta site/) a partir da mesma página da versão no Claude.

python3 montar_pwa.py  →  site/index.html, ligacao.js, supabase.js, sw.js, manifest.webmanifest, .nojekyll
"""
import hashlib, json, pathlib, re, shutil, sys

D = pathlib.Path(__file__).parent
SITE = D / "site"
SITE.mkdir(exist_ok=True)
h = (D.parent / "compras-hoje.html").read_text(encoding="utf-8")


def rep(velho, novo, n=1):
    global h
    c = h.count(velho)
    if c != n:
        sys.exit("esperava %d, encontrei %d: %r" % (n, c, velho[:90]))
    h = h.replace(velho, novo)


rep('<meta name="claude:viewport-fit-sides" content="cover">\n', "")
# textos que falavam do Claude
rep("O Claude lê a foto ou a fatura e tu confirmas tudo antes de entrar no stock.", "A app lê a foto ou a fatura e tu confirmas tudo antes de entrar no stock.")
rep("O stock guarda-se no Claude. Abre esta página na app do Claude para o ver.", "A abrir o stock…")
rep("Ler fotos e faturas só funciona com esta página aberta no Claude. Também podes mandar a fatura ao Claude no chat.", "A leitura de fotos e faturas não está disponível agora.")
rep("A sessão do Claude terminou. Entra outra vez e repete.", "A sessão terminou. Abre a app outra vez, entra e repete.")
rep("A leitura de fotos não está disponível aqui. Podes mandar a fatura ao Claude no chat.", "A leitura de fotos não está disponível agora.")
rep("Não consegui abrir o PDF. Tira uma foto à fatura ou manda-a ao Claude no chat.", "Não consegui abrir o PDF. Tira uma foto à fatura.")
rep("As sugestões vêm do stock, que se guarda no Claude. Abre esta página na app do Claude.", "A abrir…")
rep("As receitas guardam o progresso no Claude. Abre esta página na app do Claude.", "A abrir…")
rep("A fermentação guarda-se no Claude. Abre esta página na app do Claude.", "A abrir…")
rep("Esta lista guarda-se no Claude. Abre-a na app do Claude para a ver e riscar.", "A abrir a lista…")
if "Claude" in h:
    sys.exit("ainda há «Claude» na página: " + re.search(r".{40}Claude.{40}", h).group(0))

lig = (D / "ligacao.js").read_text(encoding="utf-8")
ecra = (D / "ecra.js").read_text(encoding="utf-8")
supa = (D.parent.parent / "npmdl" / "package" / "dist" / "umd" / "supabase.js").read_text(encoding="utf-8")
# sem zoom, como uma app: nem com dois dedos, nem com dois toques, nem ao tocar num campo
VIEWPORT = "width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover"
EXTRA_CSS = """
<style>
body::before{background:var(--bg)}
html{-webkit-text-size-adjust:100%}
/* dois toques seguidos (ex.: no + do stock) não fazem zoom; as regras próprias (pan-x, pan-y, none) continuam a valer */
*{touch-action:manipulation}
/* topo: o título de cada página começa abaixo da barra de estado (antes ficava por baixo da faixa de cima e não se via) */
:root{--cs-sb:env(safe-area-inset-top,0px)}
.band{margin-top:0}
/* iOS 26: a área da app começa logo abaixo da barra de estado (ecra.js marca cs-sob): não repetir esse espaço,
   a faixa de cima passa para cima da barra e as folhas cobrem-na */
html.cs-sob .band{margin-top:calc(-1*var(--cs-sb))}
html.cs-sob body::before{top:calc(-1*var(--cs-sb))}
html.cs-sob .chips{top:0}
html.cs-sob .folha,html.cs-sob .wiz,html.cs-sob .loja,html.cs-sob #csEntrar{top:calc(-1*var(--cs-sb))}
/* enquanto o teclado está aberto, a barra de baixo esconde-se (ecra.js) */
@media (max-width:760px){
  .tabs{transition:opacity .2s ease}
  html.cs-teclado .tabs,html.cs-teclado .tpill{opacity:0;pointer-events:none}
}
/* ecrã desalinhado pelo iPhone depois do teclado (ecra.js): o que está fixo vai para a parte que se vê */
html.cs-vv body::before{transform:translateY(var(--vv-t,0px))}
html.cs-vv .toast,html.cs-vv .tpill{transform:translate(-50%,var(--vv-b,0px))}
html.cs-vv .folha,html.cs-vv .wiz,html.cs-vv .loja,html.cs-vv #csEntrar{top:var(--vv-t,0px);bottom:calc(-1*var(--vv-b,0px))}
html.cs-sob.cs-vv .folha,html.cs-sob.cs-vv .wiz,html.cs-sob.cs-vv .loja,html.cs-sob.cs-vv #csEntrar{top:calc(var(--vv-t,0px) - var(--cs-sb))}
html.cs-vv .chips{top:calc(var(--cs-sb) + var(--vv-t,0px))}
html.cs-sob.cs-vv .chips{top:var(--vv-t,0px)}
@media (max-width:760px){html.cs-vv .tabs{transform:translateY(var(--vv-b,0px))}}
</style>
"""
versao = hashlib.sha1((h + lig + ecra + supa + EXTRA_CSS + VIEWPORT).encode("utf-8")).hexdigest()[:10]

CABECA = f"""<!doctype html>
<html lang="pt-PT">
<head>
<meta charset="utf-8">
<meta name="viewport" content="{VIEWPORT}">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="apple-mobile-web-app-title" content="Compras">
<meta name="application-name" content="Compras">
<meta name="format-detection" content="telephone=no">
<meta name="theme-color" content="#EDEBE7" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#0D0C0F" media="(prefers-color-scheme: dark)">
<link rel="manifest" href="manifest.webmanifest">
<link rel="apple-touch-icon" href="icone-180.png">
<link rel="icon" type="image/png" href="icone-192.png">
<script src="supabase.js?v={versao}"></script>
<script src="ligacao.js?v={versao}"></script>
</head>
<body>
"""
# no ecrã principal a barra de cima do iPhone fica por cima da app: pinta-a com o fundo (body::before);
# ecra.js corrige o ecrã quando o iPhone o deixa desalinhado depois do teclado
EXTRA = EXTRA_CSS + f"""<script src="ecra.js?v={versao}"></script>
</body>
</html>
"""
(SITE / "index.html").write_text(CABECA + h.strip() + "\n" + EXTRA, encoding="utf-8")
(SITE / "ligacao.js").write_text(lig, encoding="utf-8")
(SITE / "ecra.js").write_text(ecra, encoding="utf-8")
(SITE / "supabase.js").write_text(supa, encoding="utf-8")
(SITE / "sw.js").write_text((D / "sw.js").read_text(encoding="utf-8").replace("__VERSAO__", versao), encoding="utf-8")
(SITE / "manifest.webmanifest").write_text(json.dumps({
    "name": "Compras · Fogo & Sabor",
    "short_name": "Compras",
    "description": "Lista de compras, stock e testes de massa do Fogo & Sabor.",
    "lang": "pt-PT",
    "start_url": "./",
    "scope": "./",
    "display": "standalone",
    "orientation": "portrait",
    "background_color": "#EDEBE7",
    "theme_color": "#EDEBE7",
    "icons": [
        {"src": "icone-192.png", "sizes": "192x192", "type": "image/png"},
        {"src": "icone-512.png", "sizes": "512x512", "type": "image/png"},
        {"src": "icone-mascara-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable"},
    ],
}, ensure_ascii=False, indent=2), encoding="utf-8")
(SITE / ".nojekyll").write_text("", encoding="utf-8")
(SITE / "LEIA-ME.md").write_text(
    "# Compras · Fogo & Sabor\n\nApp do iPhone (no ecrã principal) para a lista de compras, o stock e os testes de massa.\n"
    "Os dados estão no Supabase do Fogo & Sabor (tabela `cs_docs`), com entrada pela conta da app fogo-e-sabor.\n"
    "Esta pasta é gerada: não editar à mão.\n", encoding="utf-8")
print("ok", versao, len((SITE / "index.html").read_bytes()))

import sys, pathlib

D = pathlib.Path(__file__).parent
P = D / "compras-hoje.html"
h = P.read_text(encoding="utf-8")


def rep(old, new, count=1):
    global h
    n = h.count(old)
    if n != count:
        sys.exit("expected %d, found %d: %r" % (count, n, old[:100]))
    h = h.replace(old, new)


rep("family=Geist:wght@400;500;600", "family=Geist:wght@300;400;500;600")
CSS = (D / "bento.css").read_text(encoding="utf-8")
rep("</style>\n\n<header class=\"band\">", CSS.strip("\n") + "\n</style>\n\n<header class=\"band\">")
rep('''const loja = { aberta: false, t: 0, carrinho: false, foco: null, falta: -1 }, sw = { bloq: 0, dica: false };''',
    '''const loja = { aberta: false, t: 0, carrinho: false, foco: null, falta: -1 }, sw = { bloq: 0, dica: false };
const bento = { entrou: true, entra: false, vals: {}, ate: 0, adiado: 0, agTudo: false, pilZ: {}, pilL: {}, pilJ: {}, pilS: {} };''')
rep('''  if (tab === "hoje") renderHoje();
  if (tab === "lista") agendarDica();''', '''  if (tab === "hoje") { bento.entrou = true; renderHoje(); }
  if (tab === "lista") { agendarDica(); pilulaChips($("#lojas"), bento.pilL); }''')
rep('''  $("#cont").textContent = feitos + " de " + total;''', '''  rolTexto($("#cont"), feitos + " de " + total);''')
rep('''  $("#lojas").innerHTML = LOJAS.map((l) => '<button type="button" class="chip" data-l="' + esc(l) + '" aria-pressed="' + (l === filtro) + '">' + esc(l) + "</button>").join("");''',
    '''  $("#lojas").innerHTML = LOJAS.map((l) => '<button type="button" class="chip" data-l="' + esc(l) + '" aria-pressed="' + (l === filtro) + '">' + esc(l) + "</button>").join("");
  pilulaChips($("#lojas"), bento.pilL);''')
rep('''  document.querySelectorAll(".segb").forEach((b) => b.setAttribute("aria-pressed", b.dataset.v === pzVista));''',
    '''  document.querySelectorAll(".segb").forEach((b) => b.setAttribute("aria-pressed", b.dataset.v === pzVista));
  pilulaChips($(".seg"), bento.pilS);''')
JS = (D / "bento.js").read_text(encoding="utf-8")
rep('''setInterval(() => { if (tab === "pizzas" && pzVista === "passos" && !wiz) renderPassos(); }, 60000);''', JS.rstrip("\n") + '''
setInterval(() => { if (tab === "pizzas" && pzVista === "passos" && !wiz) renderPassos(); }, 60000);''')
P.write_text(h, encoding="utf-8")
print("ok", len(h))

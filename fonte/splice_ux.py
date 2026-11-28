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


CSS = (D / "ux.css").read_text(encoding="utf-8")
rep('</style>\n\n<header class="band">', CSS.strip("\n") + '\n</style>\n\n<header class="band">')

# nomes mais claros
rep('<span class="tl">Pizzas</span>', '<span class="tl">Receitas</span>')
rep("<h1>Pizzas</h1>", "<h1>Receitas</h1>")
rep('<p class="sub">Para os testes, com o que há no stock</p>', '<p class="sub">Massas e pizzas dos testes</p>')
rep('aria-pressed="true">Passo a passo</button>', 'aria-pressed="true">Massas</button>')
rep('aria-pressed="false">Sugestões</button>', 'aria-pressed="false">Pizzas</button>')
OLHO = '<svg class="ti" viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 12s3.5-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.5 6.5-9.5 6.5S2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.6"/></svg>'
LAPIS = '<svg class="ti" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/></svg>'
rep('aria-pressed="false">Esconder o que já está no carrinho</button>', 'aria-pressed="false">' + OLHO + "Esconder feitos</button>")
rep('id="editar" aria-pressed="false">Editar lista</button>', 'id="editar" aria-pressed="false" title="Editar a lista">' + LAPIS + '<span class="vh">Editar a lista</span></button>')

# lista: juntar no topo
m = re.search(r'\n        <form class="add" id="addForm".*?</form>', h, flags=re.S)
if not m:
    sys.exit("addForm")
form = m.group(0)
h = h.replace(form, "", 1)
rep('        <div id="lista"><p class="msg" id="msg">A abrir a lista…</p></div>', form.lstrip("\n") + '\n        <div id="lista"><p class="msg" id="msg">A abrir a lista…</p></div>')
rep('placeholder="Juntar à lista… (ex.: rúcula)"', 'placeholder="Juntar… ex.: rúcula 2 sacos"')
rep('''  const nome = $("#novo").value.trim();
  if (!nome || !db || soLeitura) return;
  $("#novo").value = "";
  db.collection("itens").add({ nome, qtd: "", nota: "", cat: "outros", lojas: [], feito: false, ordem: Date.now(), extra: true }).catch(falhou);''',
    '''  const txt = $("#novo").value.trim();
  if (!txt || !db || soLeitura) return;
  $("#novo").value = "";
  const { nome, qtd } = lerArtigo(txt), g = adivinhar(nome), cat = CATS.some((c) => c[0] === g) ? g : "outros";
  const titulo = (SCAT.find((c) => c[0] === cat) || ["", "Outros"])[1];
  db.collection("itens").add({ nome, qtd, nota: "", cat, lojas: [], feito: false, ordem: Date.now(), extra: true })
    .then((ref) => avisoAcao(nome + (qtd ? " · " + qtd : "") + " → " + titulo, "Editar", () => abrirArtigo(ref.id)))
    .catch(falhou);''')
rep('''function aviso(t, fn) {
  $("#toastTx").textContent = t;''', '''function aviso(t, fn) {
  $("#undo").textContent = "Desfazer";
  $("#toastTx").textContent = t;''')
rep('''  $("#lista").innerHTML = html || '<p class="msg">' + (esconder ? "Já tens tudo o que há para esta loja." : "Nada para comprar nesta loja.") + "</p>";
  agendarDica();''', '''  $("#lista").innerHTML = html || '<p class="msg">' + (esconder ? "Já tens tudo o que há para esta loja." : "Nada para comprar nesta loja.") + "</p>";
  $("#lista").classList.toggle("ed", editar);
  agendarDica();''')

# stock: três ações compactas
rep('''  el.innerHTML = '<h2 class="h2">Juntar ao stock</h2><div class="acoes">' +
    '<button type="button" class="acao" id="lerFatura"' + (off || soLeitura ? " disabled" : "") + ">" + ICON_FAT + "Fatura ou talão<small>Lê produtos e preços</small></button>" +
    '<button type="button" class="acao" id="lerFotos"' + (off || soLeitura ? " disabled" : "") + ">" + ICON_CAM + "Fotos das compras<small>Reconhece produtos e pesos</small></button>" +
    '</div><p class="dica">' + esc(dica) + "</p>" + (lerMsg ? '<p class="erro" role="alert">' + esc(lerMsg) + "</p>" : "");''',
    '''  el.className = "ler parado";
  el.innerHTML = '<div class="acoes">' +
    '<button type="button" class="acao" id="lerFatura"' + (off || soLeitura ? " disabled" : "") + ' aria-label="Ler fatura ou talão">' + ICON_FAT + "Fatura</button>" +
    '<button type="button" class="acao" id="lerFotos"' + (off || soLeitura ? " disabled" : "") + ' aria-label="Ler fotos das compras">' + ICON_CAM + "Fotos</button>" +
    '<button type="button" class="acao" id="juntarMao"' + (soLeitura || !db ? " disabled" : "") + ' aria-label="Juntar à mão"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>À mão</button>' +
    "</div>" + (leitura !== "pronta" ? '<p class="dica">' + esc(dica) + "</p>" : "") + (lerMsg ? '<p class="erro" role="alert">' + esc(lerMsg) + "</p>" : "");''')
rep('''function renderLer() {
  const el = $("#ler");''', '''function renderLer() {
  const el = $("#ler");
  el.className = "ler";''')

# stock: tocar na quantidade abre a régua de contagem
rep('if (t.closest(".qv")) { editandoId = id; renderStock(); return; }', 'if (t.closest(".qv")) { abrirContar(id); return; }')
rep("""'. Toca para escrever a quantidade">'""", """'. Toca para contar">'""")

# stock: revisão da fatura em linhas compactas (abre ao tocar)
rep('''    if (!(qtd > 0)) qtd = 1;
    const total = num(x?.total);
    return { nome, qtd: arred(qtd), unidade: u, total: total > 0 ? Math.round(total * 100) / 100 : null, cat: CATKEYS.includes(x?.cat) ? x.cat : adivinhar(nome) };''',
    '''    const semQtd = !(qtd > 0);
    if (semQtd) qtd = 1;
    const total = num(x?.total);
    return { nome, qtd: arred(qtd), unidade: u, total: total > 0 ? Math.round(total * 100) / 100 : null, cat: CATKEYS.includes(x?.cat) ? x.cat : adivinhar(nome), semQtd };''')
rep('''    '<div class="rv" data-i="' + i + '"><label class="ck"><input type="checkbox" class="incf" checked aria-label="Juntar ' + esc(x.nome) + '"><span class="box">' + CHECK + "</span></label>" +''',
    '''    '<div class="rv' + (x.nome && x.qtd > 0 && !x.semQtd ? "" : " aberta") + '"' + (x.semQtd ? ' data-sq="1"' : "") + ' data-i="' + i + '"><label class="ck"><input type="checkbox" class="incf" checked aria-label="Juntar ' + esc(x.nome) + '"><span class="box">' + CHECK + "</span></label>" +
    '<button type="button" class="rvsum" aria-expanded="' + !(x.nome && x.qtd > 0 && !x.semQtd) + '"><span class="rvt"><b class="rvn"></b><small class="rvm"></small></span><svg class="rvch" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>' +''')
rep('''<p class="dica">Corrige o que estiver mal. Tira o visto ao que não é para o stock.</p>''', '''<p class="dica">Toca numa linha para a corrigir. Sem visto, não entra.</p>''')
rep('''  if (ok) { ok.disabled = n === 0; ok.textContent = n ? "Juntar " + n + " ao stock" : "Nada para juntar"; }
}''', '''  if (ok) { ok.disabled = n === 0; ok.textContent = n ? "Juntar " + n + " ao stock" : "Nada para juntar"; }
  rvResumos();
}''')

# receitas: textos mais curtos e sem números
rep('''    h += '<h2 class="h2 pzh"><span class="nb">1</span>Massas</h2><p class="ptxt">Toca no lote que vais fazer para abrir a receita, passo a passo.</p><ul class="sel">';''',
    '''    h += '<h2 class="h2 pzh">Lotes</h2><ul class="sel">';''')
rep('''<h2 class="h2 pzh"><span class="nb">2</span>Pizzas do teste</h2><p class="ptxt">A mesma pizza em todas as bolas do dia: meia queijo, meia pepperoni.</p>''',
    '''<h2 class="h2 pzh">Pizzas do teste</h2><p class="ptxt">Meia queijo, meia pepperoni, em todas as bolas do dia.</p>''')
rep('''    h += '<p class="ptxt">As bolas 4 (' + juntarE(mf.map((o) => o.L + "4")) + ") ficam de reserva para as pizzas lado a lado, aqui em baixo.</p>";''',
    '''    h += '<p class="ptxt">De reserva: ' + juntarE(mf.map((o) => o.L + "4")) + ".</p>";''')
rep('''<p class="ptxt" style="margin-top:14px"><b>Próximas provas</b></p>''', '''<h2 class="h2 pzh">Próximas provas</h2>''')
rep('''    h += '<h2 class="h2 pzh"><span class="nb">' + (mf.length ? 3 : 1) + "</span>Outras pizzas</h2><ul class=\\"sel\\">"''', '''    h += '<h2 class="h2 pzh">Outras pizzas</h2><ul class="sel">\'''')

# receitas: cada bloco numa secção (no computador ficam em duas colunas)
rep("""    h += '<h2 class="h2 pzh">Lotes</h2><ul class="sel">';""", """    h += '<section class="pzb"><h2 class="h2 pzh">Lotes</h2><ul class="sel">';""")
rep("""    h += '</ul><button type="button" class="btn alt novolote" data-w="novolote">＋ Novo lote</button>';""", """    h += '</ul><button type="button" class="btn alt novolote" data-w="novolote">＋ Novo lote</button></section>';""")
rep("""    h += '<h2 class="h2 pzh">Pizzas do teste</h2>""", """    h += '<section class="pzb"><h2 class="h2 pzh">Pizzas do teste</h2>""")
rep("""    h += '<p class="ptxt">De reserva: ' + juntarE(mf.map((o) => o.L + "4")) + ".</p>";""", """    h += '<p class="ptxt">De reserva: ' + juntarE(mf.map((o) => o.L + "4")) + ".</p></section>";""")
rep("""    if (outrasP.length) h += '<h2 class="h2 pzh">Próximas provas</h2>""", """    if (outrasP.length) h += '<section class="pzb"><h2 class="h2 pzh">Próximas provas</h2>""")
rep(""" + hora(g.ts) + " · " + relTempo(g.ts - Date.now()))).join("") + "</ul>";""", """ + hora(g.ts) + " · " + relTempo(g.ts - Date.now()))).join("") + "</ul></section>";""")
rep("""    h += '<h2 class="h2 pzh">Outras pizzas</h2><ul class="sel">' + outras.map((c) => {""", """    h += '<section class="pzb"><h2 class="h2 pzh">Outras pizzas</h2><ul class="sel">' + outras.map((c) => {""")
rep("""      return linhaSel('data-w="pizza" data-c="' + esc(c.id) + '"', ICON_PIZZA, "pz", c.nome, sub);
    }).join("") + "</ul>";""", """      return linhaSel('data-w="pizza" data-c="' + esc(c.id) + '"', ICON_PIZZA, "pz", c.nome, sub);
    }).join("") + "</ul></section>";""")

# custo por pizza (food cost) na lista «Outras pizzas» e nos cartões
rep("""      return linhaSel('data-w="pizza" data-c="' + esc(c.id) + '"', ICON_PIZZA, "pz", c.nome, sub);""", """      return linhaSel('data-w="pizza" data-c="' + esc(c.id) + '"', ICON_PIZZA, "pz", c.nome, sub + custoTxt(r));""")
rep("""    '<div class="ings">' + linhas + "</div>" + (acoes ? '<div class="cacoes">' + acoes + "</div>" : "") + "</article>";""", """    '<div class="ings">' + linhas + "</div>" + htmlCusto(r) + (acoes ? '<div class="cacoes">' + acoes + "</div>" : "") + "</article>";""")

# histórico de compras de cada produto (para o preço ao longo do tempo)
rep("""    const cNovo = n.total > 0 ? n.total / n.qtd : null;""", """    const cNovo = n.total > 0 ? n.total / n.qtd : null;
    const compra = { d: data, l: r.loja || null, c: cNovo ? Math.round(cNovo * 10000) / 10000 : null, q: arred(n.qtd), s: semIva };""")
rep("""semIva: semIva ?? (ex.semIva ?? null), atualizado: agora }));""", """semIva: semIva ?? (ex.semIva ?? null), atualizado: agora, hist: histMais(ex.hist, compra) }));""")
rep("""origem: r.modo, criado: agora, atualizado: agora }));""", """origem: r.modo, criado: agora, atualizado: agora, hist: [compra] }));""")

# stock à mão: aviso e primeira compra no histórico
rep("""origem: "manual", criado: Date.now(), atualizado: Date.now() }).catch(falhou);""", """origem: "manual", criado: Date.now(), atualizado: Date.now(), hist: [{ d: hojeISO(), l: null, c: null, q: qtd, s: null }] }).then(() => aviso("Juntado ao stock: " + nome + " · " + fmtQ(qtd, u), null)).catch(falhou);""")

# pizzas: «As tuas pizzas» com o construtor (custo ao vivo); «Outras pizzas» passa para o separador Pizzas
rep("""        <div class="pzsec" id="pzFeitas" hidden></div>""", """        <div class="pzsec" id="pzMinhas" hidden></div>
        <div class="pzsec" id="pzFeitas" hidden></div>""")
rep("""  $("#pzPassos").hidden = sug;""", """  $("#pzPassos").hidden = sug;
  renderMinhas();""")
rep("""  db.doc("config/gramas").onSnapshot((snap) => { gramasDb = snap.exists ? { ...snap.data() } : {}; renderGramas(); renderPizzas(); }, () => {});""",
    """  db.doc("config/gramas").onSnapshot((snap) => { gramasDb = snap.exists ? { ...snap.data() } : {}; renderGramas(); renderPizzas(); }, () => {});
  db.doc("config/pizzas").onSnapshot((snap) => { const d = snap.exists ? snap.data() : null; minhasPz = d && Array.isArray(d.lista) ? d.lista.filter((p) => p && p.id) : []; renderMinhas(); }, () => {});""")
rep("""    else acoes = '<button type="button" class="btn fiz" data-c="' + esc(c.id) + '" data-v="1"' + (r.da === 0 ? " disabled" : "") + ">Fiz uma</button>";""",
    """    else acoes = '<button type="button" class="btn alt pzpp" data-c="' + esc(c.id) + '">Passo a passo</button><button type="button" class="btn fiz" data-c="' + esc(c.id) + '" data-v="1"' + (r.da === 0 ? " disabled" : "") + ">Fiz uma</button>";""")

rep("""  const outras = cartoesAtuais.filter((c) => c.id !== "massas");
  if (outras.length) {""", """  const outras = []; // as outras pizzas vivem no separador Pizzas (cartão com «Passo a passo»)
  if (outras.length) {""")

# stock: dica única para as novidades
rep("""<div id="stockLista">""", """<div class="sdica" id="sDica" hidden></div><div id="stockLista">""")
rep("""function renderStock() { renderStockLista(); renderPizzas(); }""", """function renderStock() { renderStockLista(); renderPizzas(); dicaStock(); }""")

# stock: «A acabar» com o histórico de compras
rep("""    (zero ? '<p class="acabou"><span class="tag0">Acabou</span>' + (soLeitura ? "" : '<button type="button" class="mini plista">Pôr na lista</button>') + "</p>" : "") +""",
    """    (zero ? '<p class="acabou"><span class="tag0">Acabou</span>' + (soLeitura ? "" : '<button type="button" class="mini plista">Pôr na lista</button>') + "</p>"
      : aAcabar(s) ? '<p class="acabou"><span class="tagb">A acabar</span>' + (soLeitura ? "" : '<button type="button" class="mini plista">Pôr na lista</button>') + "</p>" : "") +""")

rep("""nota: "Acabou no stock.", cat: catDe(s)""", """nota: qtdDe(s) > 0 ? "A acabar no stock." : "Acabou no stock.", cat: catDe(s)""")

rep("""lojas: LOJAS.includes(s.loja) && s.loja !== "Todas" ? [s.loja] : [], feito: false, ordem: Date.now(), extra: true });""", """lojas: lojaSugerida(s), feito: false, ordem: Date.now(), extra: true });""")

# estados vazios: ícone, frase curta e ação
rep('''  if (!items.length) { msg("A lista está vazia. Junta o primeiro artigo aqui em baixo."); return; }''',
    '''  if (!items.length) { $("#lista").innerHTML = vazioHTML("saco", "A lista está vazia", "Junta o primeiro artigo no campo aqui em cima.", ["juntar", "Juntar artigo"]); return; }''')
rep('''  $("#lista").innerHTML = html || '<p class="msg">' + (esconder ? "Já tens tudo o que há para esta loja." : "Nada para comprar nesta loja.") + "</p>";''',
    '''  $("#lista").innerHTML = html || (esconder ? vazioHTML("ok", "Tudo no carrinho", "Não falta nada aqui.", ["esconder", "Mostrar feitos"]) : vazioHTML("saco", "Nada para comprar", "Junta o que falta no campo aqui em cima.", ["juntar", "Juntar artigo"]));''')
rep('''  if (!stock.length) { el.innerHTML = '<p class="msg">Ainda não há nada no stock. Tira uma foto à fatura ou às compras, aqui em cima.</p>'; return; }''',
    '''  if (!stock.length) { el.innerHTML = vazioHTML("caixa", "Stock vazio", "Lê uma fatura ou umas fotos, ou junta à mão, aqui em cima."); return; }''')
rep('''  } else h += '<p class="msg">Junta as farinhas ao stock para veres as receitas das massas.</p>';''',
    '''  } else h += vazioHTML("trigo", "Sem farinhas no stock", "As receitas das massas aparecem quando houver farinha.", ["stock", "Ir ao stock"]);''')
rep('''  const vazio = (t) => { el.innerHTML = '<p class="msg">' + esc(t) + "</p>";''', '''  const vazio = (t, html) => { el.innerHTML = html || '<p class="msg">' + esc(t) + "</p>";''')
rep('''  if (!stock.some((s) => qtdDe(s) > 0)) return vazio("Ainda não há nada no stock. Junta primeiro o que tens no separador Stock.");''',
    '''  if (!stock.some((s) => qtdDe(s) > 0)) return vazio("", vazioHTML("caixa", "Nada no stock", "As pizzas aparecem com o que houver no stock.", ["stock", "Ir ao stock"]));''')

JS = (D / "ux.js").read_text(encoding="utf-8")
ANC = 'setInterval(() => { if (tab === "pizzas" && pzVista === "passos" && !wiz) renderPassos(); }, 60000);'
rep(ANC, JS.rstrip("\n") + "\n" + ANC)
P.write_text(h, encoding="utf-8")
print("ok", len(h))

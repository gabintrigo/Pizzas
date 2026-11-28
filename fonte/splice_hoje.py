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


def cut(start, end):
    """Remove from `start` up to (not including) `end`; returns the removed text."""
    global h
    i = h.index(start)
    j = h.index(end, i)
    out = h[i:j]
    h = h[:i] + h[j:]
    return out


# ---------- HTML ----------
rep('''      <button type="button" class="tab" role="tab" id="tabLista"''', '''      <button type="button" class="tab" role="tab" id="tabHoje" data-t="hoje" aria-controls="pHoje" aria-selected="false" tabindex="-1"><svg class="ti" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12h4l2.5-6 5 12 2.5-6h4"/></svg><span class="tl">Hoje</span> <span class="n" id="nHoje"></span></button>
      <button type="button" class="tab" role="tab" id="tabLista"''')
rep('''    <div class="head" id="headLista">''', '''    <div class="head" id="headHoje" hidden>
      <div>
        <h1>Hoje</h1>
        <p class="sub" id="hjData"></p>
      </div>
      <div class="prog" aria-live="polite"><b id="hjCont">0</b><span id="hjContTx">lotes no frio</span></div>
    </div>
    <div class="head" id="headLista">''')
rep('''<div id="pLista" role="tabpanel" aria-labelledby="tabLista">''', '''<div id="pHoje" role="tabpanel" aria-labelledby="tabHoje" hidden>
  <main>
    <div class="wrap"><div class="hj" id="hjConteudo"><p class="msg">A abrir…</p></div></div>
  </main>
</div>

<div id="pLista" role="tabpanel" aria-labelledby="tabLista">''')
rep('''<div class="toast" id="toast" hidden role="status">''', '''<div class="folha" id="folha" role="dialog" aria-modal="true" aria-labelledby="flTit" hidden>
  <div class="flbox">
    <header class="flhd"><div><p class="flk" id="flK"></p><h2 id="flTit"></h2></div><button type="button" class="wizx" id="flFechar" aria-label="Fechar">×</button></header>
    <div class="flc" id="flC"></div>
    <footer class="flf" id="flF"></footer>
  </div>
</div>

<div class="toast" id="toast" hidden role="status">''')

# ---------- CSS ----------
CSS = (D / "hoje.css").read_text(encoding="utf-8")
rep("</style>\n\n<header class=\"band\">", CSS.strip("\n") + "\n</style>\n\n<header class=\"band\">")

# ---------- separadores ----------
rep('''let tab = "lista", stock = []''', '''let tab = "hoje", stock = []''')
rep('''  tab = ["lista", "stock", "pizzas"].includes(t) ? t : "lista";''', '''  tab = ["hoje", "lista", "stock", "pizzas"].includes(t) ? t : "hoje";
  if (!localStorage.getItem("compras.hoje1")) { tab = "hoje"; localStorage.setItem("compras.hoje1", "1"); }''')
rep('''const TABS = ["lista", "stock", "pizzas"];''', '''const TABS = ["hoje", "lista", "stock", "pizzas"];''')
rep('''  tab = TABS.includes(t) ? t : "lista";
  guardar("compras.tab", tab);''', '''  tab = TABS.includes(t) ? t : "hoje";
  guardar("compras.tab", tab);''')
rep('''  $("#bar").hidden = tab !== "lista";
  if (foco) $("#tab" + cap(tab)).focus();
}''', '''  $("#bar").hidden = tab !== "lista";
  if (foco) $("#tab" + cap(tab)).focus();
  if (tab === "hoje") renderHoje();
}''')
rep('''  $("#nPizzas").textContent = fh ? String(fh) : "";
}''', '''  $("#nPizzas").textContent = fh ? String(fh) : "";
  const nf = lotesTodos().filter((x) => x.estado === "frio").length;
  $("#nHoje").textContent = nf ? String(nf) : "";
  renderHoje();
}''')

# ---------- ilustrações com os números do lote ----------
rep('''function ilPesarFarinha(L) { return ilSvg(ilBalcao() + ilBalanca(160, "400 g")''', '''function ilPesarFarinha(L, tx) { return ilSvg(ilBalcao() + ilBalanca(160, tx || "400 g")''')
rep('''function ilAgua() {
  const cx = 160, b = 132;
  return ilSvg(ilBalcao() + ilBalanca(cx, "248 g")''', '''function ilAgua(tx) {
  const cx = 160, b = 132;
  return ilSvg(ilBalcao() + ilBalanca(cx, tx || "248 g")''')
rep('''function ilSalFermento() {''', '''function ilSalFermento(ts, tf) {''')
rep('''ilT(100, 192, "11 g sal", "tx")''', '''ilT(100, 192, (ts || "11 g") + " sal", "tx")''')
rep('''ilT(220, 192, "2 g fermento", "tx")''', '''ilT(220, 192, (tf || "2 g") + " fermento", "tx")''')
rep('''function ilDividir() {''', '''function ilDividir(tn, tp) {''')
rep('''ilBalanca(244, "160 g") + ilE(244, 120, 30, 13, "s f-massa") + ilT(92, 108, "4 × 160 g", "tx tx-ac")''', '''ilBalanca(244, tp || "160 g") + ilE(244, 120, 30, 13, "s f-massa") + ilT(92, 108, tn || "4 × 160 g", "tx tx-ac")''')
rep('''function ilCaixas(L) {
  return ilSvg(ilBalcao() + [0, 1, 2, 3].map((i) => ilSombra(52 + i * 72, 30) + ilCaixa(22 + i * 72, 124, L + (i + 1), true)).join(""));''', '''function ilCaixas(L, rot) {
  return ilSvg(ilBalcao() + [0, 1, 2, 3].slice(0, rot ? Math.max(1, Math.min(4, rot.length)) : 4).map((i) => ilSombra(52 + i * 72, 30) + ilCaixa(22 + i * 72, 124, rot && rot[i] ? rot[i] : L + (i + 1), true)).join(""));''')
rep('''function ilFrio(L) {
  return ilSvg(ilBalcao() + ilCaixa(30, 124, L + "1", true) + ilCaixa(36, 72, L + "2", true)''', '''function ilFrio(L, rot) {
  return ilSvg(ilBalcao() + ilCaixa(30, 124, (rot && rot[0]) || L + "1", true) + ilCaixa(36, 72, (rot && rot[1]) || L + "2", true)''')

# ---------- receitas: substituídas pelas versões por lote ----------
cut("function passosMassa(L, F) {", "function passosDia(")
rep('''function passosDia(n, letras, i, d) {
  const k = letras.length, bolas = letras.map((L) => L + n), lista = juntarE(bolas);
  const tom = tomatePara(i.m * k), sal = Math.max(1, Math.round(tom * 0.012));
  const nm = (s) => (s ? " " + esc(s) : "");
  const tirar = d ? mapaFarinhas().map((o) => ({ L: o.L, ts: num((passos["massa-" + o.L] || {}).frioTs) })).filter((x) => x.ts > 0)
    .map((x) => x.L + n + " às " + hora(x.ts + (Number(d) - 2) * 3600e3)) : [];''', '''function passosDia(bolas, i, tirar) {
  const k = bolas.length, lista = juntarE(bolas);
  const tom = tomatePara(i.m * k), sal = Math.max(1, Math.round(tom * 0.012));
  const nm = (s) => (s ? " " + esc(s) : "");
  tirar = tirar || [];''')
rep('''  const L = passosDia(1, ["A"], { m: 0, q: 0, p: 0 }, null), out = [];''', '''  const L = passosDia(["A1"], { m: 0, q: 0, p: 0 }, []), out = [];''')
cut("function fluxoMassa(L) {", "function fluxoPizza(cardId) {")
rep('''function fluxo(w) { return w.tipo === "massa" ? fluxoMassa(w.L) : w.tipo === "dia" ? fluxoDia(w.d) : fluxoPizza(w.c); }
const idFluxo = (w) => w.tipo + ":" + (w.L || w.d || w.c);''', '''function fluxo(w) { return w.tipo === "massa" ? fluxoMassa(w.id || "massa-" + w.L) : w.tipo === "dia" ? fluxoDia(w.d) : w.tipo === "sessao" ? fluxoSessao(w.s) : fluxoPizza(w.c); }
const idFluxo = (w) => w.tipo + ":" + (w.tipo === "massa" ? w.id || "massa-" + w.L : w.tipo === "sessao" ? w.s : w.d || w.c);''')
cut("function resumoMassa(L) {", "function resumoPizza(cardId) {")
cut("function htmlProxima(mf) {", "const fe0 = ")
rep('''const fe0 = (L) => feitosDe("massa-" + L).size > 0;''', '''const fe0 = (id) => feitosDe(id).size > 0;''')

# ---------- lista de receitas: lotes por massa ----------
rep('''  if (wiz) renderWiz();
  const el = $("#pzPassos");''', '''  if (wiz) renderWiz();
  renderHoje();
  const el = $("#pzPassos");''')
rep('''  let h = htmlProxima(mf);''', '''  let h = htmlProxima();''')
rep('''    h += '<h2 class="h2 pzh"><span class="nb">1</span>Massas</h2><p class="ptxt">Toca na massa que vais fazer para abrir a receita, passo a passo.</p><ul class="sel">';
    for (const o of mf) {
      const id = "massa-" + o.L, p = passos[id] || {}, fe = feitosDe(id), ts = num(p.frioTs), noFrio = fe.has(String(ULTIMO)) && ts > 0;
      const prox = passosMassa(o.L, o.nome).findIndex((_, i) => !fe.has(String(i)));
      const sub = noFrio ? "No frio desde " + diaHora(ts) + " · prova de 24 h " + diaHora(ts + 864e5) : fe.size ? "A meio · vais no passo " + (prox + 1) + " de 11" : "Por fazer · 4 bolas de 160 g";
      h += linhaSel('data-w="massa" data-l="' + o.L + '"', noFrio ? "✓" : o.L, noFrio ? "ok" : "", "Massa " + o.L + " · " + o.nome, sub);
    }
    h += "</ul>";''', '''    h += '<h2 class="h2 pzh"><span class="nb">1</span>Massas</h2><p class="ptxt">Toca no lote que vais fazer para abrir a receita, passo a passo.</p><ul class="sel">';
    for (const lt of lotesTodos().filter((x) => x.estado !== "arquivado")) {
      const fe = feitosDe(lt.id), noFrio = lt.estado === "frio", px = [...Array(ULTIMO + 1).keys()].find((i) => !fe.has(String(i)));
      const extra = lt.p.nota ? " · " + lt.p.nota : receitaIgual(lt.r) ? "" : " · " + fmtN.format(lt.r.h) + " % de água";
      const sub = noFrio ? "No frio desde " + diaHora(lt.frioTs) + " · " + proxProvaTxt(lt) : fe.size ? "A meio · vais no passo " + ((px === undefined ? ULTIMO : px) + 1) + " de " + (ULTIMO + 1) : "Por fazer · " + lt.r.bolas + " bolas de " + fmtG(lt.r.peso) + extra;
      h += linhaSel('data-w="massa" data-id="' + lt.id + '"' + (lt.n === 1 ? ' data-l="' + lt.L + '"' : ""), noFrio ? "✓" : esc(lt.L) + (lt.multi ? "<sub>" + lt.n + "</sub>" : ""), noFrio ? "ok" : "", lt.rotulo + " · " + lt.nome, sub);
    }
    h += '</ul><button type="button" class="btn alt novolote" data-w="novolote">＋ Novo lote</button>';''')
rep('''    h += '<p class="ptxt">As bolas 4 (' + juntarE(mf.map((o) => o.L + "4")) + ") ficam de reserva para as pizzas lado a lado, aqui em baixo.</p>";''', '''    h += '<p class="ptxt">As bolas 4 (' + juntarE(mf.map((o) => o.L + "4")) + ") ficam de reserva para as pizzas lado a lado, aqui em baixo.</p>";
    const outrasP = gruposAgenda(agendaLotes()).filter((g) => g.w.tipo === "sessao");
    if (outrasP.length) h += '<p class="ptxt" style="margin-top:14px"><b>Próximas provas</b></p><ul class="sel">' + outrasP.map((g) => linhaSel(attrsW(g.w), g.dias[0].replace(" ", ""), "sm", (g.fase === "tirar" ? "Tirar " + juntarE(g.bolas) + " do frio" : "Provar " + juntarE(g.bolas)), (g.fase === "tirar" ? "Às " : "Prova às ") + hora(g.ts) + " · " + relTempo(g.ts - Date.now()))).join("") + "</ul>";''')

# ---------- gravar passos: lote, horas de cada passo ----------
cut("function meterNoFrio(L, corpo) {", "function tirarDoFrio(corpo) {")
rep('''  if (on) fe.add(key); else fe.delete(key);
  let corpo = { ...atual, feitos: [...fe] };
  if (docId.startsWith("massa-")) {
    const L = docId.slice(6), o = mapaFarinhas().find((x) => x.L === L);
    if (!corpo.farinhaId && o && o.item) { corpo.farinhaId = o.item.id; corpo.farinhaNome = o.nome; }
    if (key === String(ULTIMO)) corpo = on ? meterNoFrio(L, corpo) : tirarDoFrio(corpo);
  }''', '''  if (on) fe.add(key); else fe.delete(key);
  const tempos = { ...(atual.tempos || {}) };
  if (on) tempos[key] = Date.now(); else delete tempos[key];
  let corpo = { ...atual, feitos: [...fe], tempos };
  const info = lerLoteId(docId);
  if (info) {
    const o = mapaFarinhas().find((x) => x.L === info.L);
    if (!corpo.farinhaId && o && o.item) { corpo.farinhaId = o.item.id; corpo.farinhaNome = o.nome; }
    if (!corpo.n) corpo.n = info.n;
    if (key === String(ULTIMO)) corpo = on ? meterNoFrio(docId, corpo) : tirarDoFrio(corpo);
  }''')
rep('''  let corpo = { ...(passos[f.docId] || {}), feitos: [] };
  if (f.docId.startsWith("massa-")) corpo = tirarDoFrio(corpo);''', '''  let corpo = { ...(passos[f.docId] || {}), feitos: [], tempos: {} };
  if (f.docId.startsWith("massa-")) { corpo = tirarDoFrio(corpo); corpo.provas = {}; }''')

# ---------- janela: lotes e sessões ----------
rep('''    if (wiz.tipo === "massa") {
      const o = mapaFarinhas().find((x) => x.L !== wiz.L && !feitosDe("massa-" + x.L).has(String(ULTIMO)));
      if (o) prox = '<button type="button" class="btn alt" data-w="prox" data-l="' + o.L + '">Massa ' + o.L + " ›</button>";
    }''', '''    if (wiz.tipo === "massa") {
      const o = lotesTodos().find((x) => x.id !== (wiz.id || "massa-" + wiz.L) && (x.estado === "fazer" || x.estado === "meio"));
      if (o) prox = '<button type="button" class="btn alt" data-w="prox" data-id="' + o.id + '">' + esc(o.rotulo) + " ›</button>";
    }''')
rep('''  if (w.tipo === "dia") fixarEscolhas("massas");''', '''  if (w.tipo === "massa") { if (!w.id) w.id = "massa-" + w.L; if (!w.L) w.L = (lerLoteId(w.id) || {}).L; }
  if (w.tipo === "dia" || w.tipo === "sessao") fixarEscolhas("massas");''')
rep('''      const [tp, ref] = timer.id.split(":"), o = tp === "massa" ? { tipo: "massa", L: ref } : tp === "dia" ? { tipo: "dia", d: ref } : { tipo: "pizza", c: ref };''', '''      const [tp, ref] = timer.id.split(":"), o = tp === "massa" ? { tipo: "massa", id: ref } : tp === "dia" ? { tipo: "dia", d: ref } : tp === "sessao" ? { tipo: "sessao", s: ref } : { tipo: "pizza", c: ref };''')
rep('''    if (w === "massa") abrirWiz({ tipo: "massa", L: sel.dataset.l }, '.selb[data-w="massa"][data-l="' + sel.dataset.l + '"]');''', '''    if (w === "massa") { const id = sel.dataset.id || "massa-" + sel.dataset.l; abrirWiz({ tipo: "massa", id }, '.selb[data-w="massa"][data-id="' + id + '"]'); }
    else if (w === "sessao") abrirWiz({ tipo: "sessao", s: sel.dataset.s }, '.selb[data-w="sessao"][data-s="' + sel.dataset.s + '"]');''')
rep('''  if (fd) { fd.disabled = true; fazerDia(fd.dataset.d); return; }''', '''  if (fd) { fd.disabled = true; fazerProva(fd.dataset.doc, Number(fd.dataset.k) || 1); return; }''')
rep('''  else if (a === "prox") { const L = b.dataset.l; fecharWiz(); abrirWiz({ tipo: "massa", L }, '.selb[data-w="massa"][data-l="' + L + '"]'); }''', '''  else if (a === "prox") { const id = b.dataset.id; fecharWiz(); abrirWiz({ tipo: "massa", id }, '.selb[data-w="massa"][data-id="' + id + '"]'); }''')

# ---------- o módulo novo (lotes, provas, página Hoje, folha) ----------
cut("async function fazerDia(d) {", "/* ---------- Eventos ---------- */")
JS = (D / "hoje.js").read_text(encoding="utf-8")
rep("/* ---------- Eventos ---------- */", JS.rstrip("\n") + "\n\n/* ---------- Eventos ---------- */")
EV = (D / "hoje-eventos.js").read_text(encoding="utf-8")
rep('''setInterval(() => { if (tab === "pizzas" && pzVista === "passos" && !wiz) renderPassos(); }, 60000);''', EV.rstrip("\n") + '''
setInterval(() => { if (tab === "pizzas" && pzVista === "passos" && !wiz) renderPassos(); }, 60000);''')

P.write_text(h, encoding="utf-8")
print("ok", len(h))

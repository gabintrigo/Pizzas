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


# ---------- HTML ----------
rep('''        <button type="button" class="tool" id="esconder" aria-pressed="false">''', '''        <button type="button" class="tool lojab" id="modoLoja"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 4h2.2l2.2 11h10.4l2-7.5H6.4"/><circle cx="9.5" cy="19" r="1.4"/><circle cx="16.5" cy="19" r="1.4"/></svg>Modo loja</button>
        <button type="button" class="tool" id="esconder" aria-pressed="false">''')
rep('''        <p class="sub">Sexta, 27 de novembro · teste das 3 massas</p>''', '''        <p class="sub" id="lsData">Teste das 3 massas</p>''')
rep('''<p class="foot">Toca num artigo para o pôr no carrinho. A lista fica guardada e é a mesma no telemóvel e no computador. As lojas são onde é mais provável encontrar.</p>''',
    '''<p class="foot">Toca num artigo ou desliza-o para a direita para o pôr no carrinho. Para a esquerda, tira-o da lista. Na loja, usa o «Modo loja»: a lista em ecrã inteiro, com letra grande. A lista é a mesma no telemóvel e no computador.</p>''')
rep('''<div class="toast" id="toast" hidden role="status">''', '''<p class="vh" id="tPillSr" role="status" aria-live="polite"></p>
<div class="tpill" id="tPill" hidden>
  <button type="button" class="tpa" id="tPillAbrir" aria-label="Temporizador">
    <span class="tpr" aria-hidden="true"><svg class="tpg" viewBox="0 0 36 36"><circle class="tpr0" cx="18" cy="18" r="15.5"/><circle class="tpr1" id="tPillArco" cx="18" cy="18" r="15.5"/></svg><svg class="tpi" id="tPillIc" viewBox="0 0 24 24"><circle cx="12" cy="13.5" r="6.5"/><path d="M12 10.6v3.2l2 1.3M10 3.5h4M12 3.5V7"/></svg><svg class="tpi" id="tPillIf" viewBox="0 0 24 24" style="display:none"><path d="M5 12.5l4.2 4L19 7"/></svg></span>
    <span class="tpt"><span class="tpk" id="tPillK">Temporizador</span><span class="tpl" id="tPillL"></span></span>
    <b class="tpv" id="tPillV">0:00</b>
  </button>
  <button type="button" class="tpok" id="tPillOk" hidden>OK</button>
</div>

<div class="loja" id="loja" role="dialog" aria-modal="true" aria-labelledby="ljTit" hidden>
  <div class="ljbox">
    <header class="ljh">
      <div class="ljtop"><p class="ljk"><i aria-hidden="true"></i>Modo loja</p><button type="button" class="ljx" id="ljFechar" aria-label="Sair do modo loja">×</button></div>
      <h2 id="ljTit">Todas as lojas</h2>
      <div class="ljp" aria-live="polite"><b id="ljN">0</b><span id="ljTx">de 0 no carrinho</span></div>
      <div class="ljbar" id="ljBarra"><i id="ljBar"></i></div>
      <div class="ljchips" id="ljLojas" role="group" aria-label="Loja onde estás"></div>
    </header>
    <div class="ljc" id="ljC"></div>
    <footer class="ljf"><button type="button" class="ljok" id="ljAcabar">Terminar</button></footer>
  </div>
</div>

<div class="toast" id="toast" hidden role="status">''')

# ---------- CSS ----------
CSS = (D / "widgets.css").read_text(encoding="utf-8")
rep("</style>\n\n<header class=\"band\">", CSS.strip("\n") + "\n</style>\n\n<header class=\"band\">")

# ---------- estado ----------
rep('''let items = [], filtro = "Todas", esconder = false, editar = false, db = null, carregado = false, soLeitura = false, desfazer = null, toastT = 0;''',
    '''let items = [], filtro = "Todas", esconder = false, editar = false, db = null, carregado = false, soLeitura = false, desfazer = null, toastT = 0;
const loja = { aberta: false, t: 0, carrinho: false, foco: null, falta: -1 }, sw = { bloq: 0, dica: false };''')

# ---------- temporizador ----------
rep('''  timer = { id: idFluxo(wiz), passo: wiz.ecra, fim: Date.now() + seg * 1000, acabou: false, rotulo: (f ? f.k + ": " : "") + (p && p.g ? p.g : "temporizador") };''',
    '''  timer = { id: idFluxo(wiz), passo: wiz.ecra, fim: Date.now() + seg * 1000, dur: seg * 1000, acabou: false, k: f ? f.k + (p && p.sec ? " · " + p.sec : "") : "", g: p ? cap(String(p.leg || p.tit || p.g || "").toLowerCase()) : "", rotulo: (f ? f.k + ": " : "") + (p && p.g ? p.g : "temporizador") };''')
rep('''function pararTimer() { if (timer) clearInterval(timer.iv); timer = null; }''', '''function pararTimer() { if (timer) clearInterval(timer.iv); timer = null; pilulaTimer(); }''')
rep('''function atualizarPill() {
  const pill = $("#wizPill");''', '''function atualizarPill() {
  pilulaTimer();
  const pill = $("#wizPill");''')
rep('''    if (wiz) renderWiz(); else { aviso("Acabou o tempo · " + timer.rotulo, null); renderPassos(); }''',
    '''    if (wiz) renderWiz(); else { renderPassos(); pilulaTimer(); avisoTimer(); }''')
rep('''  manterEcra(false);
  renderPassos();
  const b = origem && document.querySelector(origem);''', '''  manterEcra(false);
  renderPassos();
  pilulaTimer();
  const b = origem && document.querySelector(origem);''')
rep('''  $("#folha").hidden = false;
  document.body.style.overflow = "hidden";''', '''  $("#folha").hidden = false;
  document.body.style.overflow = "hidden";
  pilulaTimer();''')
rep('''  folha.item = null;
  if (!wiz) document.body.style.overflow = "";
}''', '''  folha.item = null;
  if (!wiz) document.body.style.overflow = "";
  pilulaTimer();
}''')

# ---------- lista: modo loja e dica de deslizar ----------
rep('''function render() {
  chips();
  contagem();''', '''function render() {
  chips();
  contagem();
  lojaAtualizar();
  $("#lsData").textContent = dataHoje() + " · teste das 3 massas";''')
rep('''  $("#lista").innerHTML = html || '<p class="msg">' + (esconder ? "Já tens tudo o que há para esta loja." : "Nada para comprar nesta loja.") + "</p>";
}''', '''  $("#lista").innerHTML = html || '<p class="msg">' + (esconder ? "Já tens tudo o que há para esta loja." : "Nada para comprar nesta loja.") + "</p>";
  agendarDica();
}''')
rep('''  if (tab === "hoje") renderHoje();
}''', '''  if (tab === "hoje") renderHoje();
  if (tab === "lista") agendarDica();
  pilulaTimer();
}''')

# ---------- JS ----------
JS = (D / "widgets.js").read_text(encoding="utf-8")
rep('''setInterval(() => { if (tab === "pizzas" && pzVista === "passos" && !wiz) renderPassos(); }, 60000);''', JS.rstrip("\n") + '''
setInterval(() => { if (tab === "pizzas" && pzVista === "passos" && !wiz) renderPassos(); }, 60000);''')

P.write_text(h, encoding="utf-8")
print("ok", len(h))

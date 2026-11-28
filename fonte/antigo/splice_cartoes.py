import re, sys, pathlib

D = pathlib.Path(__file__).parent
P = D / "compras-hoje.html"
h = P.read_text(encoding="utf-8")


def rep(old, new, count=1):
    global h
    n = h.count(old)
    if n != count:
        sys.exit("expected %d, found %d: %r" % (count, n, old[:90]))
    h = h.replace(old, new)


# 1) fonts
rep("family=IBM+Plex+Mono:wght@500&display=swap", "family=IBM+Plex+Mono:wght@500&family=Geist:wght@400;500;600&family=JetBrains+Mono:wght@500&display=swap")

# 2) CSS for the card window (appended before </style>)
CSS = r"""
/* ===== Janela da receita em cartões (carrossel curvo) ===== */
:root{--palco:light-dark(#E2E0DB,#262422)}
.wiz{background:rgba(12,10,9,.62)}
.wizbox{background:var(--palco);font-family:Geist,Inter,system-ui,sans-serif}
@media (min-width:700px){.wizbox{max-width:min(1040px,100%);height:min(880px,calc(100dvh - 48px));border-radius:28px}}
.wizh{padding-bottom:8px}
.wizx{border:0;border-radius:50%;background:light-dark(rgba(24,23,28,.07),rgba(242,240,235,.1));color:var(--ink);font:300 28px/1 Geist,Inter,sans-serif}
.wizx:focus-visible{outline:3px solid #FF4A3D}
.wizk{font:500 11.5px "JetBrains Mono","IBM Plex Mono",ui-monospace,monospace;letter-spacing:.08em}
.wizt h2{font:600 19px/1.2 Geist,Inter,sans-serif;letter-spacing:-.015em}
.wizpill{font:500 13px "JetBrains Mono","IBM Plex Mono",ui-monospace,monospace;background:#FF4A3D;color:#fff;padding:7px 12px}
.wizpill.fim{background:var(--basil);color:var(--paper)}
.wizc{position:relative;overflow:hidden;padding:0;touch-action:pan-y;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent;cursor:grab}
.wizc:active{cursor:grabbing}
.cvcan{position:absolute;inset:0;width:100%;height:100%;display:block;-webkit-mask-image:linear-gradient(to bottom,transparent,#000 16px,#000 calc(100% - 16px),transparent);mask-image:linear-gradient(to bottom,transparent,#000 16px,#000 calc(100% - 16px),transparent)}
.cvov{position:absolute;left:0;top:0;padding:var(--p,22px) var(--p,22px) 0;overflow-y:auto;overscroll-behavior:contain;touch-action:pan-y;background:var(--paper);color:var(--ink);opacity:0;visibility:hidden;scrollbar-width:none;cursor:auto}
.cvfade{position:sticky;bottom:0;height:calc(var(--p,22px) + 18px);margin-top:4px;background:linear-gradient(to bottom,transparent,var(--paper) 62%);pointer-events:none;opacity:0;transition:opacity .2s}
.cvov.mais .cvfade{opacity:1}
.cvov::-webkit-scrollbar{display:none}
.cvov.on{opacity:1;visibility:visible;transition:opacity .18s ease}
.cvh{display:flex;align-items:center;justify-content:space-between;gap:12px;height:26px}
.cvl{font:500 15px Geist,Inter,sans-serif;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cvc{flex:none;height:26px;padding:0 11px;border-radius:13px;border:1px solid var(--line2);font:500 11.5px/24px "JetBrains Mono","IBM Plex Mono",ui-monospace,monospace;letter-spacing:1px;color:var(--ink78)}
.cvbig{margin:18px 0 6px;font:600 var(--gs,30px)/1.1 Geist,Inter,sans-serif;letter-spacing:-.045em}
.cvov ul.prep{margin-top:12px}
.cvov ul.prep li,.cvov ul.prep li:first-child{border-top:1px solid var(--line)}
.cvov .ptexto,.cvov ul.prep .ptexto{font:400 var(--pts,16px)/1.45 Geist,Inter,sans-serif}
.cvov .ptexto b{font-weight:600}
.cvov .box{border-color:var(--muted)}
.cvov input:checked+.box svg path{stroke:var(--paper)}
.cvov input:focus-visible+.box{outline-color:#FF4A3D}
.cvov .est{font:400 13px Geist,Inter,sans-serif}
.cvov .rok{padding:22px 0 0}
.cvov .rcheck{width:56px;height:56px;font-size:26px}
.cvov .rok h3{margin:14px 0 4px;font:600 26px/1.15 Geist,Inter,sans-serif;letter-spacing:-.03em}
.cvov .ptxt{font:400 15px/1.45 Geist,Inter,sans-serif;color:var(--muted)}
.cvov .rh{margin-top:18px;font:500 11px "JetBrains Mono","IBM Plex Mono",ui-monospace,monospace;letter-spacing:.06em;color:var(--muted)}
.cvov .rhora{font-family:Geist,Inter,sans-serif}
.cvov .rhora input{font-family:"JetBrains Mono","IBM Plex Mono",ui-monospace,monospace}
.cvov ul.rprov li{border-top:1px solid var(--line)}
.cvov ul.rprov b{font:500 14px "JetBrains Mono","IBM Plex Mono",ui-monospace,monospace}
.cvov .btn{font:600 15px Geist,Inter,sans-serif;border-radius:14px}
.cvov .linkb{font:500 14px Geist,Inter,sans-serif}
.wizf{border-top:0;background:transparent;padding-top:4px}
.wizf .btn{font:600 17px Geist,Inter,sans-serif;border-radius:18px}
.wizf .btn.alt{border:0;background:light-dark(rgba(24,23,28,.08),rgba(242,240,235,.1))}
.tbtn{display:inline-flex;align-items:center;justify-content:center;gap:8px;flex:none;padding:0 18px;background:#FF4A3D;color:#fff}
.tbtn b{font:500 17px "JetBrains Mono","IBM Plex Mono",ui-monospace,monospace;letter-spacing:-.02em}
.tbtn.corre{background:light-dark(#18171C,#F2F0EB);color:light-dark(#F2F0EB,#18171C)}
.tbtn.fim{background:var(--basil);color:var(--paper)}
.tico{width:15px;height:15px;fill:currentColor;flex:none}
@media (min-width:700px){.wizf{justify-content:center}.wizf .btn.prim{flex:0 1 360px}}
@media (prefers-reduced-motion:reduce){.cvov.on,.cvfade{transition:none}}
"""
rep("</style>\n\n<header class=\"band\">", CSS.strip("\n") + "\n</style>\n\n<header class=\"band\">")

# 3) window markup
rep("""    <div class="wizbar"><i id="wizBarI"></i></div>
    <div class="wizc" id="wizC"></div>""", """    <div class="wizc" id="wizC">
      <canvas class="cvcan" id="wizCv" aria-hidden="true"></canvas>
      <div class="cvov" id="wizOv"></div>
      <p class="vh" id="wizSr" aria-live="polite"></p>
    </div>""")

# 4) step captions (sec / tit / leg)
rep('''    { g: "400 g", il: () => ilPesarFarinha(L), t:''', '''    { sec: "Pesar", g: "400 g", leg: "Farinha", il: () => ilPesarFarinha(L), t:''')
rep('''    { g: "248 g", il: ilAgua, t:''', '''    { sec: "Pesar", g: "248 g", leg: "Água fria", il: ilAgua, t:''')
rep('''    { g: "11 g + 2 g", il: ilSalFermento, t:''', '''    { sec: "Pesar", g: "11 g + 2 g", leg: "Sal · fermento fresco", il: ilSalFermento, t:''')
rep('''    { il: ilDissolver, t:''', '''    { sec: "Amassar", tit: "Dissolver", leg: "Fermento na água", il: ilDissolver, t:''')
rep('''    { g: "2 min", timer: 120, il: () => ilBatedeira''', '''    { sec: "Amassar", g: "2 min", leg: "Velocidade mínima", timer: 120, il: () => ilBatedeira''')
rep('''    { g: "8 min", timer: 480, il: () => ilBatedeira''', '''    { sec: "Amassar", g: "8 min", leg: "Velocidade 1", timer: 480, il: () => ilBatedeira''')
rep('''    { g: "20 min", timer: 1200, il: ilDescansar, t:''', '''    { sec: "Descansar", g: "20 min", leg: "Taça tapada", timer: 1200, il: ilDescansar, t:''')
rep('''    { g: "4 × 160 g", il: ilDividir, t:''', '''    { sec: "Dividir e bolear", g: "4 × 160 g", leg: "Pesados na balança", il: ilDividir, t:''')
rep('''    { il: ilBolear, t:''', '''    { sec: "Dividir e bolear", tit: "Bolear", leg: "Liso por cima", il: ilBolear, t:''')
rep('''    { g: L + "1 · " + L + "2 · " + L + "3 · " + L + "4", il:''', '''    { sec: "Guardar", g: L + "1 · " + L + "2 · " + L + "3 · " + L + "4", leg: "Caixas com etiqueta", il:''')
rep('''    { g: "Para o frio", il: () => ilFrio(L), t:''', '''    { sec: "Guardar", g: "Para o frio", leg: "Frigorífico · 4 °C", il: () => ilFrio(L), t:''')
# day
rep('''      { g: bolas.join(" · "), il: () => ilTirarFrio(bolas), t:''', '''      { g: bolas.join(" · "), leg: "2 a 3 h antes de cozer", il: () => ilTirarFrio(bolas), t:''')
rep('''      { g: "2 a 3 h", il: () => ilAmbiente(bolas), t:''', '''      { g: "2 a 3 h", leg: "Temperatura ambiente", il: () => ilAmbiente(bolas), t:''')
rep('''      { il: ilDedo, t:''', '''      { tit: "Teste do dedo", leg: "A marca volta devagar", il: ilDedo, t:''')
rep('''      { g: tom + " g", il: () => ilTriturar(tom + " g"), t:''', '''      { g: tom + " g", leg: "Tomate triturado", il: () => ilTriturar(tom + " g"), t:''')
rep('''      { g: i.q * k + " g", il: () => ilRalar''', '''      { g: i.q * k + " g", leg: "Mozzarella", il: () => ilRalar''')
rep('''      { g: i.p * k + " g", il: () => ilPepperoni''', '''      { g: i.p * k + " g", leg: "Pepperoni", il: () => ilPepperoni''')
rep('''      { g: k + " taças", il: () => ilTacas(bolas), t:''', '''      { g: k + " taças", leg: "Uma por bola", il: () => ilTacas(bolas), t:''')
rep('''      { il: ilGuardar, t:''', '''      { tit: "Guardar", leg: "Queijo e pepperoni no frio", il: ilGuardar, t:''')
rep('''      { g: "20 min", timer: 1200, il: () => ilFornoModo("Thin & Crispy"), t: "Liga o Volt 2 no modo <b>Thin &amp; Crispy</b>. Demora cerca de 20 minutos a aquecer. É o modo''', '''      { g: "20 min", leg: "Thin & Crispy", timer: 1200, il: () => ilFornoModo("Thin & Crispy"), t: "Liga o Volt 2 no modo <b>Thin &amp; Crispy</b>. Demora cerca de 20 minutos a aquecer. É o modo''')
rep('''      { il: ilIgual, t:''', '''      { tit: "Sempre igual", leg: "Mesmo modo e temperatura", il: ilIgual, t:''')
rep('''      { g: "Boost", il: ilBoost, t:''', '''      { g: "Boost", leg: "Entre pizzas", il: ilBoost, t:''')
rep('''      { il: ilSemola, t: "Polvilha a bancada e a pá com sêmola." },
      { il: ilRaspa,''', '''      { tit: "Sêmola", leg: "Bancada e pá", il: ilSemola, t: "Polvilha a bancada e a pá com sêmola." },
      { tit: "Tirar a bola", leg: "Com a raspa", il: ilRaspa,''')
rep('''      { g: "1,5 cm", il: ilAbrir, t: "Abre com as pontas dos dedos, do centro para fora, sem tocar nos últimos <b>1,5 cm</b>: é a borda." },
      { g: "25 cm", il: ilEsticar,''', '''      { g: "1,5 cm", leg: "Borda", il: ilAbrir, t: "Abre com as pontas dos dedos, do centro para fora, sem tocar nos últimos <b>1,5 cm</b>: é a borda." },
      { g: "25 cm", leg: "Sem rolo", il: ilEsticar,''')
rep('''      { g: i.m + " g", il: () => ilPizza({ espiral: true }), t:''', '''      { g: i.m + " g", leg: "Molho em espiral", il: () => ilPizza({ espiral: true }), t:''')
rep('''      { g: i.q + " g + " + i.p + " g", il: () => ilPizza(teste), t:''', '''      { g: i.q + " g + " + i.p + " g", leg: "Queijo · pepperoni à direita", il: () => ilPizza(teste), t:''')
rep('''      { g: "3 a 4 min", timer: 210, il: ilEnfornar, t: "Passa para a pá, abana para ver se desliza e mete no forno. Tira quando a borda estiver dourada e o queijo a borbulhar, normalmente <b>3 a 4 minutos</b>. Se um lado dourar mais, roda a pizza a meio." },
      { g: bolas.join(" → "), il:''', '''      { g: "3 a 4 min", leg: "No forno", timer: 210, il: ilEnfornar, t: "Passa para a pá, abana para ver se desliza e mete no forno. Tira quando a borda estiver dourada e o queijo a borbulhar, normalmente <b>3 a 4 minutos</b>. Se um lado dourar mais, roda a pizza a meio." },
      { g: bolas.join(" → "), leg: "Corta em 6 · pela ordem", il:''')
rep('''      { il: ilFoto, t:''', '''      { tit: "Fotos", leg: "De cima e da borda", il: ilFoto, t:''')
rep('''      { g: "1 a 5", il: ilEstrelas, t:''', '''      { g: "1 a 5", leg: "Crocância · sabor · aspeto", il: ilEstrelas, t:''')
rep('''      { g: "20 min", timer: 1200, il: ilCaixa20, t:''', '''      { g: "20 min", leg: "Como numa entrega", timer: 1200, il: ilCaixa20, t:''')
rep('''      { il: ilNotas, t:''', '''      { tit: "Notas", leg: "No Laboratório", il: ilNotas, t:''')
# toppings: wrap passoCobertura
rep("function passoCobertura(l) {", '''const CV_LEG = { molho: "Molho", queijo: "Mozzarella", pepperoni: "Pepperoni", calabresa: "Calabresa", chourico: "Chouriço", cherry: "Tomate cherry", seco: "Tomate seco", parmesao: "Parmesão", rucula: "Rúcula · depois do forno", manjericao: "Depois do forno" };
function passoCobertura(l) {
  const p = passoCobertura0(l);
  if (!p) return null;
  const lado = LADO[l.rotulo];
  p.leg = (CV_LEG[l.papel] || "") + (lado ? " · metade " + lado : "");
  if (!p.g) p.tit = l.papel === "manjericao" ? "Manjericão" : cap(String(l.P.nome).toLowerCase());
  return p;
}
function passoCobertura0(l) {''')
# pizza flow
rep('''  const cob = (l) => { const p = passoCobertura(l); if (p) p.il = juntar(l); return p; };''', '''  const cob = (sec) => (l) => { const p = passoCobertura(l); if (p) { p.il = juntar(l); p.sec = sec; } return p; };''')
rep('''    ? { il: () => ilTriturar("2 molhos"), t:''', '''    ? { sec: "Molho", tit: "2 molhos", leg: "Tomate triturado", il: () => ilTriturar("2 molhos"), t:''')
rep('''    : { g: tomG + " g", il: () => ilTriturar(tomG + " g"), t:''', '''    : { sec: "Molho", g: tomG + " g", leg: "Tomate triturado", il: () => ilTriturar(tomG + " g"), t:''')
rep('''    { g: "20 min", timer: 1200, il: () => ilFornoModo("Thin & Crispy"), t: "Liga o Volt 2 no modo <b>Thin &amp; Crispy</b>. Demora cerca de 20 minutos a aquecer." },
    tritura,
    { il: ilSemola, t: "Polvilha a bancada e a pá com sêmola." },
    { il: ilRaspa, t:''', '''    { sec: "Forno", g: "20 min", leg: "Thin & Crispy", timer: 1200, il: () => ilFornoModo("Thin & Crispy"), t: "Liga o Volt 2 no modo <b>Thin &amp; Crispy</b>. Demora cerca de 20 minutos a aquecer." },
    tritura,
    { sec: "Abrir a massa", tit: "Sêmola", leg: "Bancada e pá", il: ilSemola, t: "Polvilha a bancada e a pá com sêmola." },
    { sec: "Abrir a massa", tit: "Tirar a bola", leg: "Com a raspa", il: ilRaspa, t:''')
rep('''    { g: "1,5 cm", il: ilAbrir, t: "Abre com as pontas dos dedos, do centro para fora, sem tocar nos últimos <b>1,5 cm</b>: é a borda." },
    { g: "25 cm", il: ilEsticar, t: "Estica com as mãos até cerca de <b>25 cm</b>. Não uses rolo." },
    ...antes.map(cob).filter(Boolean),
    { g: "3 a 4 min", timer: 210, il: ilEnfornar,''', '''    { sec: "Abrir a massa", g: "1,5 cm", leg: "Borda", il: ilAbrir, t: "Abre com as pontas dos dedos, do centro para fora, sem tocar nos últimos <b>1,5 cm</b>: é a borda." },
    { sec: "Abrir a massa", g: "25 cm", leg: "Sem rolo", il: ilEsticar, t: "Estica com as mãos até cerca de <b>25 cm</b>. Não uses rolo." },
    ...antes.map(cob("Montar")).filter(Boolean),
    { sec: "Cozer", g: "3 a 4 min", leg: "No forno", timer: 210, il: ilEnfornar,''')
rep('''    ...depois.map(cob).filter(Boolean),
    { g: "6 fatias", il:''', '''    ...depois.map(cob("Finalizar")).filter(Boolean),
    { sec: "Provar", g: "6 fatias", leg: "Espera 1 minuto", il:''')

# 5) window logic: replace from htmlTimer up to wizAvancar
i0 = h.index("function htmlTimer(seg, e) {")
i1 = h.index("function wizAvancar() {")
NOVO = r'''const ICO_PLAY = '<svg class="tico" viewBox="0 0 16 16" aria-hidden="true"><path d="M4.5 2.6v10.8L13.2 8z"/></svg>';
const ICO_STOP = '<svg class="tico" viewBox="0 0 16 16" aria-hidden="true"><rect x="3.5" y="3.5" width="9" height="9" rx="1.8"/></svg>';
function botaoTimer(seg, e) {
  const meu = timer && timer.id === idFluxo(wiz) && timer.passo === e;
  if (meu && timer.acabou) return '<button type="button" class="btn tbtn fim" data-w="tok">OK</button>';
  if (meu) return '<button type="button" class="btn tbtn corre" data-w="tstop" aria-label="Parar o temporizador">' + ICO_STOP + "<b data-tmv>" + mmss((timer.fim - Date.now()) / 1000) + "</b></button>";
  return '<button type="button" class="btn tbtn" data-w="tgo" data-s="' + seg + '" aria-label="Iniciar o temporizador de ' + mmss(seg) + '">' + ICO_PLAY + "<b>" + mmss(seg) + "</b></button>";
}
function renderWiz(foco) {
  if (!wiz) return;
  const box = $("#wiz");
  if (box.contains(document.activeElement) && document.activeElement.classList.contains("hfrio")) return;
  const f = fluxo(wiz);
  if (!f) { fecharWiz(); return; }
  const n = f.passos.length, e = Math.max(-1, Math.min(wiz.ecra, n));
  wiz.ecra = e;
  $("#wizK").textContent = f.k;
  $("#wizTit").textContent = f.titulo;
  cvAtualizar(f, e);
  let ft;
  if (e < 0) ft = '<button type="button" class="btn prim" data-w="seg">' + (wiz.reunidos.size >= f.preparar.length ? "Tenho tudo · Começar" : "Começar") + "</button>";
  else if (e < n) {
    const p = f.passos[e];
    ft = '<button type="button" class="btn alt ant" data-w="ant" aria-label="Passo anterior">‹</button>' + (p.timer ? botaoTimer(p.timer, e) : "") + '<button type="button" class="btn prim" data-w="seg">' + (e === n - 1 ? "Concluir" : "Seguinte ›") + "</button>";
  } else {
    let prox = "";
    if (wiz.tipo === "massa") {
      const o = mapaFarinhas().find((x) => x.L !== wiz.L && !feitosDe("massa-" + x.L).has(String(ULTIMO)));
      if (o) prox = '<button type="button" class="btn alt" data-w="prox" data-l="' + o.L + '">Massa ' + o.L + " ›</button>";
    }
    ft = '<button type="button" class="btn alt ant" data-w="ant" aria-label="Voltar ao último passo">‹</button>' + prox + '<button type="button" class="btn prim" data-w="fechar">Fechar</button>';
  }
  const wf = $("#wizF");
  if (wiz.ft !== ft) {
    const a = document.activeElement, tinha = a && wf.contains(a) ? (a.classList.contains("tbtn") ? ".tbtn" : '[data-w="' + a.dataset.w + '"]') : null;
    wf.innerHTML = ft;
    wiz.ft = ft;
    if (tinha && !foco) { const b = wf.querySelector(tinha) || wf.querySelector(".prim"); if (b) b.focus({ preventScroll: true }); }
  }
  atualizarPill();
  if (foco) { const b = $("#wizF .prim"); if (b) b.focus({ preventScroll: true }); }
}
'''
h = h[:i0] + NOVO + h[i1:]

# abrir / fechar
rep('''  w.origem = origem || null;
  w.mostrado = null;
  wiz = w;''', '''  w.origem = origem || null;
  wiz = w;''')
rep('''  const origem = wiz.origem;
  wiz = null;
  $("#wiz").hidden = true;''', '''  const origem = wiz.origem;
  wiz = null;
  cvParar();
  $("#wiz").hidden = true;''')

# timer tick asks for a frame
rep('''  const r = mmss((timer.fim - Date.now()) / 1000);
  document.querySelectorAll("[data-tmv]").forEach((x) => { x.textContent = r; });
  atualizarPill();''', '''  const r = mmss((timer.fim - Date.now()) / 1000);
  document.querySelectorAll("[data-tmv]").forEach((x) => { x.textContent = r; });
  atualizarPill();
  if (wiz) cvPedir();''')

# 6) gestures: replace touch handlers with pointer handlers
i0 = h.index("let toque = null;\n$(\"#wizC\").addEventListener(\"touchstart\"")
i1 = h.index('$("#wiz").addEventListener("change", (ev) => {')
GEST = r'''const palcoWiz = $("#wizC");
palcoWiz.addEventListener("pointerdown", (ev) => {
  if (!wiz || !car || !car.L || (ev.pointerType === "mouse" && ev.button !== 0)) return;
  if (ev.target.closest("input, select, textarea")) return;
  car.ptr = { id: ev.pointerId, x0: ev.clientX, y0: ev.clientY, arr: false, hist: [[ev.clientX, performance.now()]] };
});
palcoWiz.addEventListener("pointermove", (ev) => {
  const p = car && car.ptr;
  if (!p || p.id !== ev.pointerId || !wiz) return;
  const dx = ev.clientX - p.x0, dy = ev.clientY - p.y0;
  if (!p.arr) {
    if (Math.abs(dy) > 14 && Math.abs(dy) > Math.abs(dx)) { car.ptr = null; return; }
    if (Math.abs(dx) < 9 || Math.abs(dx) < Math.abs(dy) * 1.3) return;
    Object.assign(p, { arr: true, x0: ev.clientX, base: car.alvo, o0: car.o });
    car.drag = true;
    car.anim = null;
    try { palcoWiz.setPointerCapture(ev.pointerId); } catch (e) {}
  }
  let o = p.o0 - (ev.clientX - p.x0) / car.L.D;
  if (o < -1) o = -1 - (-1 - o) * 0.3;
  else if (o > car.n) o = car.n + (o - car.n) * 0.3;
  car.o = o;
  car.sujo = true;
  p.hist.push([ev.clientX, performance.now()]);
  if (p.hist.length > 6) p.hist.shift();
  cvPedir();
});
const soltarWiz = (ev) => {
  const p = car && car.ptr;
  if (!p || p.id !== ev.pointerId) return;
  car.ptr = null;
  if (!wiz) return;
  if (!p.arr) { if (ev.type === "pointerup") cvToque(ev); return; }
  car.drag = false;
  car.engolir = performance.now();
  const hs = p.hist, a = hs[0], b = hs[hs.length - 1], v = b[1] > a[1] ? (b[0] - a[0]) / (b[1] - a[1]) : 0;
  const proj = car.o - (v * 160) / car.L.D;
  let alvo = p.base;
  if (proj > p.base + 0.28) alvo = p.base + 1;
  else if (proj < p.base - 0.28) alvo = p.base - 1;
  alvo = Math.max(-1, Math.min(car.n, alvo));
  car.soltar = true;
  if (alvo > wiz.ecra) wizAvancar();
  else if (alvo < wiz.ecra) wizRecuar();
  else { cvIrPara(wiz.ecra); cvPedir(); }
};
palcoWiz.addEventListener("pointerup", soltarWiz);
palcoWiz.addEventListener("pointercancel", soltarWiz);
$("#wiz").addEventListener("click", (ev) => { if (car && car.engolir && performance.now() - car.engolir < 450) { car.engolir = 0; ev.preventDefault(); ev.stopPropagation(); } }, true);
'''
h = h[:i0] + GEST + h[i1:]

# ticking a "preparar" box redraws the card underneath
rep('''    if (r.checked) wiz.reunidos.add(i); else wiz.reunidos.delete(i);
    if (b && f) b.textContent = wiz.reunidos.size >= f.preparar.length ? "Tenho tudo · Começar" : "Começar";''', '''    if (r.checked) wiz.reunidos.add(i); else wiz.reunidos.delete(i);
    if (b && f) b.textContent = wiz.reunidos.size >= f.preparar.length ? "Tenho tudo · Começar" : "Começar";
    if (car) { car.versao++; cvPedir(); }''')

# 7) the engine itself, right before the window section
JS = (D / "cartoes.js").read_text(encoding="utf-8")
rep("/* ---- Janela ---- */\nfunction abrirWiz(", JS.rstrip("\n") + "\n\n/* ---- Janela ---- */\nfunction abrirWiz(")

P.write_text(h, encoding="utf-8")
print("ok", len(h))

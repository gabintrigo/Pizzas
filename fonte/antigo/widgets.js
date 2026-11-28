/* ---- Pílula do temporizador: fica à vista quando a receita está fechada ---- */
function heroComTimer() {
  if (tab !== "hoje") return false;
  const b = document.querySelector('#pHoje .bwhero [data-w="timer"]');
  if (!b) return false;
  const r = b.closest(".bwhero").getBoundingClientRect();
  return r.bottom > 40 && r.top < window.innerHeight - 40;
}
function pilulaTimer() {
  const el = $("#tPill");
  if (!el) return;
  const ver = !!timer && !wiz && $("#folha").hidden && !loja.aberta && !heroComTimer();
  document.body.classList.toggle("tpon", ver);
  if (!ver) { el.hidden = true; return; }
  const C = 2 * Math.PI * 15.5, fim = !!timer.acabou, resta = Math.max(0, timer.fim - Date.now());
  const r = fim ? 1 : timer.dur > 0 ? Math.min(1, resta / timer.dur) : 1;
  el.hidden = false;
  el.classList.toggle("fim", fim);
  $("#tPillK").textContent = fim ? "Acabou o tempo" : timer.k || "Temporizador";
  $("#tPillL").textContent = timer.g || (fim ? "Já está" : "A contar");
  $("#tPillV").hidden = fim;
  if (!fim) $("#tPillV").textContent = mmss(resta / 1000);
  $("#tPillOk").hidden = !fim;
  $("#tPillIc").style.display = fim ? "none" : "";
  $("#tPillIf").style.display = fim ? "" : "none";
  $("#tPillArco").style.strokeDashoffset = (C * (1 - r)).toFixed(2);
  const nome = (timer.k ? timer.k + ", " : "") + (timer.g || "temporizador");
  const al = (fim ? "Acabou o tempo: " : "Temporizador: ") + nome + ". Abrir o passo";
  if ($("#tPillAbrir").getAttribute("aria-label") !== al) $("#tPillAbrir").setAttribute("aria-label", al);
}
function avisoTimer() {
  if (!timer) return;
  const t = "Acabou o tempo · " + timer.rotulo, sr = $("#tPillSr");
  sr.textContent = "";
  setTimeout(() => { sr.textContent = t; }, 60);
  if ($("#tPill").hidden && !heroComTimer()) aviso(t, null);
}
$("#tPillAbrir").addEventListener("click", () => { if (timer) irPara({ dataset: { w: "timer" } }); });
$("#tPillOk").addEventListener("click", () => { pararTimer(); renderPassos(); });
window.addEventListener("scroll", () => { if (timer && tab === "hoje") pilulaTimer(); }, { passive: true });

/* ---- Deslizar: para a direita põe no carrinho, para a esquerda tira da lista ---- */
const SW_OK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.2 4L19 7"/></svg>';
const SW_VOLTA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/></svg>';
const SW_LIXO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>';
const reduzido = () => { try { return matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) { return false; } };
function deslizar(cont, cfg) {
  let g = null;
  const arrumar = (s) => { s.li.classList.remove("swa"); if (s.bg) s.bg.remove(); s.mv.classList.remove("volta"); s.mv.style.transform = ""; };
  cont.addEventListener("pointerdown", (ev) => {
    if (g) { if (g.est === "h") arrumar(g); g = null; }
    if (!ev.isPrimary || (ev.pointerType === "mouse" && ev.button !== 0) || !cfg.ativo()) return;
    const li = ev.target.closest(cfg.linha);
    if (!li || !cont.contains(li) || ev.target.closest(".del")) return;
    const mv = li.querySelector(cfg.mover);
    if (mv) g = { id: ev.pointerId, x0: ev.clientX, y0: ev.clientY, li, mv, w: li.getBoundingClientRect().width, est: "?", dx: 0, passou: false, bg: null, esq: null };
  });
  cont.addEventListener("pointermove", (ev) => {
    if (!g || ev.pointerId !== g.id) return;
    const dx = ev.clientX - g.x0, dy = ev.clientY - g.y0;
    if (g.est === "?") {
      if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
      if (Math.abs(dx) <= Math.abs(dy) * 1.25 || !document.contains(g.li)) { g = null; return; }
      g.est = "h";
      try { g.li.setPointerCapture(ev.pointerId); } catch (e) {}
      try { const s = window.getSelection(); if (s && !s.isCollapsed) s.removeAllRanges(); } catch (e) {}
      const d = cfg.direita(g.li);
      g.esq = cfg.esquerda ? cfg.esquerda(g.li) : null;
      g.bg = document.createElement("span");
      g.bg.className = "swbg";
      g.bg.setAttribute("aria-hidden", "true");
      g.bg.innerHTML = '<span class="swd">' + d.icone + "<b>" + esc(d.texto) + "</b></span>" + (g.esq ? '<span class="swe"><b>' + esc(g.esq.texto) + "</b>" + g.esq.icone + "</span>" : "");
      g.li.classList.add("swa");
      g.li.insertBefore(g.bg, g.li.firstChild);
    }
    if (ev.cancelable) ev.preventDefault();
    let x = dx;
    if (x < 0 && !g.esq) x = -Math.pow(-x, 0.65);
    const maxi = g.w * 0.75;
    if (Math.abs(x) > maxi) x = Math.sign(x) * (maxi + (Math.abs(x) - maxi) * 0.2);
    g.dx = x;
    g.mv.style.transform = "translate3d(" + x.toFixed(1) + "px,0,0)";
    const lim = Math.min(118, g.w * 0.3), passou = x > 0 ? x >= lim : !!g.esq && -x >= lim;
    g.bg.classList.toggle("dir", x > 0);
    g.bg.classList.toggle("esq", x < 0);
    if (passou !== g.passou) {
      g.passou = passou;
      g.bg.classList.toggle("ok", passou);
      if (passou) try { if (navigator.vibrate) navigator.vibrate(8); } catch (e) {}
    }
  });
  const soltar = (ev, cancelou) => {
    if (!g || ev.pointerId !== g.id) return;
    const s = g;
    g = null;
    if (s.est !== "h") return;
    sw.bloq = Date.now();
    if (!cancelou && s.passou && s.dx < 0 && s.esq) {
      const h = s.li.offsetHeight;
      s.mv.classList.add("volta");
      s.mv.style.transform = "translate3d(" + (-s.w - 24) + "px,0,0)";
      setTimeout(() => {
        s.li.style.height = h + "px";
        s.li.classList.add("sai");
        void s.li.offsetHeight;
        s.li.style.height = "0px";
        s.li.style.opacity = "0";
        setTimeout(() => s.esq.fazer(), 200);
      }, 170);
      return;
    }
    s.mv.classList.add("volta");
    s.mv.style.transform = "translate3d(0,0,0)";
    const d = !cancelou && s.passou && s.dx > 0 ? cfg.direita(s.li) : null;
    setTimeout(() => { arrumar(s); if (d) d.fazer(); }, 260);
  };
  cont.addEventListener("pointerup", (ev) => soltar(ev, false));
  cont.addEventListener("pointercancel", (ev) => soltar(ev, true));
  cont.addEventListener("lostpointercapture", (ev) => { if (g && g.est === "h" && ev.pointerId === g.id) soltar(ev, true); });
  cont.addEventListener("click", (ev) => { if (Date.now() - sw.bloq < 450) { ev.preventDefault(); ev.stopPropagation(); } }, true);
}
function marcarItem(id, v) {
  const it = items.find((i) => i.id === id);
  if (!it || !db || soLeitura) return;
  it.feito = v;
  render();
  db.doc("itens/" + id).update({ feito: v }).catch((e) => { it.feito = !v; render(); falhou(e); });
}
function tirarItem(id) {
  const it = items.find((i) => i.id === id);
  if (!it || !db || soLeitura) { render(); return; }
  const { id: _x, ...corpo } = it;
  db.doc("itens/" + id).delete().then(() => aviso("Tirado da lista: " + it.nome, () => db.doc("itens/" + id).set(corpo).catch(falhou))).catch((e) => { render(); falhou(e); });
}
deslizar($("#lista"), {
  linha: "li[data-id]", mover: ".row",
  ativo: () => !!db && !soLeitura && !editar && tab === "lista",
  direita: (li) => {
    const id = li.dataset.id, it = items.find((i) => i.id === id), feito = !!(it && it.feito);
    return { icone: feito ? SW_VOLTA : SW_OK, texto: feito ? "Tirar do carrinho" : "No carrinho", fazer: () => marcarItem(id, !feito) };
  },
  esquerda: (li) => { const id = li.dataset.id; return { icone: SW_LIXO, texto: "Tirar da lista", fazer: () => tirarItem(id) }; }
});
function agendarDica() {
  if (sw.dica) return;
  try { if (localStorage.getItem("compras.deslizar1")) { sw.dica = true; return; } } catch (e) { sw.dica = true; return; }
  if (!db || soLeitura || editar || tab !== "lista" || !items.some((i) => !i.feito)) return;
  sw.dica = true;
  setTimeout(dicaDeslizar, 900);
}
function dicaDeslizar() {
  const li = document.querySelector("#lista li[data-id]:not(.done)");
  if (tab !== "lista" || editar || loja.aberta || !li) { sw.dica = false; return; }
  guardar("compras.deslizar1", "1");
  const mv = li.querySelector(".row");
  if (reduzido() || !mv || !mv.animate) return;
  const bg = document.createElement("span");
  bg.className = "swbg dir ok";
  bg.setAttribute("aria-hidden", "true");
  bg.innerHTML = '<span class="swd">' + SW_OK + "</span>";
  li.classList.add("swa");
  li.insertBefore(bg, li.firstChild);
  const a = mv.animate([{ transform: "translateX(0)", easing: "cubic-bezier(.2,.8,.2,1)" }, { transform: "translateX(76px)", offset: 0.34 }, { transform: "translateX(76px)", offset: 0.62, easing: "cubic-bezier(.4,0,.2,1)" }, { transform: "translateX(0)" }], { duration: 1500 });
  a.onfinish = a.oncancel = () => { li.classList.remove("swa"); bg.remove(); };
}

/* ---- Modo loja: a lista em ecrã inteiro, para usar no supermercado ---- */
const CHECK_LJ = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8.5l3.2 3L13 4.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const lojasDe = (i) => (Array.isArray(i.lojas) ? i.lojas : []);
const naLoja = (i, l) => l === "Todas" || !lojasDe(i).length || lojasDe(i).includes(l);
const catLista = (i) => (CATS.some((c) => c[0] === i.cat) ? i.cat : "outros");
const ordemLista = (a, b) => (a.ordem ?? 9e15) - (b.ordem ?? 9e15) || String(a.nome).localeCompare(String(b.nome), "pt");
function abrirLoja() {
  if (loja.aberta) return;
  loja.aberta = true;
  loja.carrinho = false;
  loja.falta = -1;
  loja.foco = document.activeElement;
  $("#loja").hidden = false;
  document.body.style.overflow = "hidden";
  document.body.classList.add("ljon");
  manterEcra(true);
  renderLoja();
  $("#ljC").scrollTop = 0;
  pilulaTimer();
  $("#ljFechar").focus({ preventScroll: true });
}
function fecharLoja() {
  if (!loja.aberta) return;
  loja.aberta = false;
  clearTimeout(loja.t);
  loja.t = 0;
  $("#loja").hidden = true;
  document.body.style.overflow = "";
  document.body.classList.remove("ljon");
  if (!wiz) manterEcra(false);
  render();
  pilulaTimer();
  const f = loja.foco && document.contains(loja.foco) && loja.foco !== document.body ? loja.foco : $("#modoLoja");
  if (f) f.focus({ preventScroll: true });
}
function lojaAtualizar() { if (loja.aberta && !loja.t) renderLoja(); }
function renderLoja() {
  loja.t = 0;
  if (!loja.aberta) return;
  lojaCabeca();
  lojaLista();
}
function lojaCabeca() {
  const vis = items.filter((i) => naLoja(i, filtro)), n = vis.filter((i) => i.feito).length;
  $("#ljTit").textContent = filtro === "Todas" ? "Todas as lojas" : filtro;
  rolTexto($("#ljN"), String(n));
  $("#ljTx").textContent = "de " + vis.length + " no carrinho";
  $("#ljBar").style.width = (vis.length ? Math.round((n / vis.length) * 100) : 0) + "%";
  $("#ljBarra").classList.toggle("cheio", vis.length > 0 && n === vis.length);
  const row = $("#ljLojas"), sl = row.scrollLeft, a = document.activeElement, fl = a && a.closest && a.closest("#ljLojas .ljchip") ? a.dataset.l : null;
  row.innerHTML = LOJAS.map((l) => {
    const f = items.filter((i) => !i.feito && naLoja(i, l)).length;
    return '<button type="button" class="ljchip" data-l="' + esc(l) + '" aria-pressed="' + (l === filtro) + '">' + esc(l) + (f ? "<i>" + f + "</i>" : "") + "</button>";
  }).join("");
  row.scrollLeft = sl;
  pilulaChips(row, bento.pilJ);
  if (fl) { const b = [...row.querySelectorAll(".ljchip")].find((x) => x.dataset.l === fl); if (b) b.focus({ preventScroll: true }); }
}
function linhaLj(i) {
  const tags = filtro === "Todas" && lojasDe(i).length ? '<span class="ljtags">' + lojasDe(i).map((l) => "<span>" + esc(l) + "</span>").join("") + "</span>" : "";
  return '<li class="ljl' + (i.feito ? " ok" : "") + '" data-id="' + esc(i.id) + '"><button type="button" class="ljb" aria-pressed="' + !!i.feito + '"' + (soLeitura ? " disabled" : "") + '>' +
    '<span class="ljck" aria-hidden="true">' + CHECK_LJ + '</span><span class="ljt"><span class="ljnm">' + esc(i.nome) + "</span>" + (i.nota ? '<span class="ljnt">' + esc(i.nota) + "</span>" : "") + tags + "</span>" +
    '<span class="ljq">' + esc(i.qtd || "") + "</span></button></li>";
}
function lojaLista() {
  const vis = items.filter((i) => naLoja(i, filtro)), falta = vis.filter((i) => !i.feito).sort(ordemLista), ja = vis.filter((i) => i.feito).sort(ordemLista);
  const a = document.activeElement, fli = a && a.closest && a.closest("#ljC .ljl"), fid = fli ? fli.dataset.id : null;
  const antes = fid ? [...$("#ljC").querySelectorAll(".ljg .ljl")].findIndex((x) => x.dataset.id === fid) : -1;
  const porSec = SCAT.map(([cat, tit]) => [tit, falta.filter((i) => catLista(i) === cat)]).filter((x) => x[1].length);
  let h = "";
  if (!items.length && !carregado) h = '<p class="ljvazio">A abrir a lista…</p>';
  else if (!vis.length) h = '<p class="ljvazio">' + (items.length ? "Nada para comprar nesta loja." : "A lista está vazia.") + "</p>";
  else if (!falta.length) {
    const outras = LOJAS.slice(1).filter((l) => l !== filtro).map((l) => [l, items.filter((i) => !i.feito && lojasDe(i).includes(l) && !naLoja(i, filtro)).length]).filter((x) => x[1] > 0);
    h = '<div class="ljfim' + (loja.falta > 0 ? " anim" : "") + '"><span class="ljfimi" aria-hidden="true">' + CHECK_LJ + "</span><h3>Está tudo no carrinho</h3><p>" + vis.length + (vis.length === 1 ? " artigo" : " artigos") + (filtro === "Todas" ? "" : " · " + esc(filtro)) + "</p>" +
      (outras.length ? '<div class="ljout"><p>Ainda falta noutras lojas</p>' + outras.map(([l, n]) => '<button type="button" class="ljchip" data-l="' + esc(l) + '">' + esc(l) + "<i>" + n + "</i></button>").join("") + "</div>" : "") + "</div>";
  }
  for (const [tit, arr] of porSec) h += '<section class="ljg"><h3 class="ljgh"><span>' + esc(tit) + "</span><span>" + arr.length + "</span></h3><ul>" + arr.map(linhaLj).join("") + "</ul></section>";
  if (ja.length) h += '<details class="ljcart"' + (loja.carrinho ? " open" : "") + '><summary><span>No carrinho</span><b>' + ja.length + '</b><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10l5 5 5-5"/></svg></summary><ul>' + ja.map(linhaLj).join("") + "</ul></details>";
  loja.falta = falta.length;
  $("#ljC").innerHTML = h;
  if (!fid) return;
  const igual = [...$("#ljC").querySelectorAll(".ljl")].find((x) => x.dataset.id === fid);
  const pend = [...$("#ljC").querySelectorAll(".ljg .ljl")];
  let alvo = igual && (igual.closest(".ljg") || antes < 0) ? igual : pend[Math.min(Math.max(antes, 0), pend.length - 1)];
  if (!alvo && igual && igual.offsetParent) alvo = igual;
  const b = alvo ? alvo.querySelector(".ljb") : $("#ljAcabar");
  if (b) b.focus({ preventScroll: true });
}
function lojaMarcar(id) {
  const it = items.find((i) => i.id === id);
  if (!it || !db || soLeitura) return;
  const v = !it.feito;
  it.feito = v;
  const li = [...$("#ljC").querySelectorAll(".ljl")].find((x) => x.dataset.id === id);
  if (li) {
    li.classList.toggle("ok", v);
    const b = li.querySelector(".ljb");
    if (b) b.setAttribute("aria-pressed", String(v));
    if (!reduzido()) setTimeout(() => { if (!document.contains(li)) return; li.style.height = li.offsetHeight + "px"; void li.offsetHeight; li.classList.add("vai"); li.style.height = "0px"; }, 240);
  }
  clearTimeout(loja.t);
  loja.t = setTimeout(renderLoja, reduzido() ? 0 : 620);
  render();
  lojaCabeca();
  try { if (v && navigator.vibrate) navigator.vibrate(10); } catch (e) {}
  db.doc("itens/" + id).update({ feito: v }).catch((e) => { it.feito = !v; clearTimeout(loja.t); loja.t = 0; render(); renderLoja(); falhou(e); });
}
function lojaEscolher(l) {
  if (!LOJAS.includes(l)) return;
  filtro = l;
  guardar("compras.filtro", filtro);
  loja.carrinho = false;
  loja.falta = -1;
  render();
  renderLoja();
  $("#ljC").scrollTop = 0;
  const b = [...$("#ljLojas").querySelectorAll(".ljchip")].find((x) => x.dataset.l === l);
  if (b) { b.focus({ preventScroll: true }); b.scrollIntoView({ block: "nearest", inline: "center" }); }
}
$("#modoLoja").addEventListener("click", abrirLoja);
$("#ljFechar").addEventListener("click", fecharLoja);
$("#ljAcabar").addEventListener("click", fecharLoja);
$("#loja").addEventListener("click", (ev) => { if (ev.target === $("#loja")) fecharLoja(); });
$("#ljLojas").addEventListener("click", (ev) => { const c = ev.target.closest(".ljchip"); if (c) lojaEscolher(c.dataset.l); });
$("#ljC").addEventListener("click", (ev) => {
  const c = ev.target.closest(".ljchip");
  if (c) { lojaEscolher(c.dataset.l); return; }
  const b = ev.target.closest(".ljb");
  if (b) lojaMarcar(b.closest(".ljl").dataset.id);
});
$("#ljC").addEventListener("toggle", (ev) => { if (ev.target.classList && ev.target.classList.contains("ljcart")) loja.carrinho = ev.target.open; }, true);
$("#loja").addEventListener("keydown", (ev) => {
  if (ev.key === "Escape") { ev.preventDefault(); fecharLoja(); return; }
  if (ev.key !== "Tab") return;
  const f = [...$("#loja").querySelectorAll("button, summary")].filter((x) => !x.disabled && x.getClientRects().length);
  if (!f.length) return;
  if (ev.shiftKey && document.activeElement === f[0]) { ev.preventDefault(); f[f.length - 1].focus(); }
  else if (!ev.shiftKey && document.activeElement === f[f.length - 1]) { ev.preventDefault(); f[0].focus(); }
});
document.addEventListener("visibilitychange", () => { if (loja.aberta && document.visibilityState === "visible") manterEcra(true); });
deslizar($("#ljC"), {
  linha: ".ljl", mover: ".ljb",
  ativo: () => loja.aberta && !!db && !soLeitura,
  direita: (li) => { const ok = li.classList.contains("ok"), id = li.dataset.id; return { icone: ok ? SW_VOLTA : SW_OK, texto: ok ? "Tirar do carrinho" : "No carrinho", fazer: () => lojaMarcar(id) }; }
});

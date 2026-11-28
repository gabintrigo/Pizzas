/* ---------- Lista: juntar com categoria e quantidade, e folha do artigo ---------- */
const UNI_RE = "kg|g|gr|l|lt|ml|cl|un\\.?|unid\\.?|unidades?|latas?|sacos?|pacotes?|caixas?|vasos?|frascos?|garrafas?|embalagens?|peças?|molhos?|dúzias?|cabeças?|maços?|rolos?|bolas?";
function lerArtigo(txt) {
  const t = String(txt || "").replace(/\s+/g, " ").trim();
  let m = new RegExp("^(.+?)\\s+(\\d+(?:[.,]\\d+)?\\s*(?:" + UNI_RE + ")?)$", "i").exec(t);
  if (m) return { nome: cap(m[1]), qtd: m[2] };
  m = new RegExp("^(\\d+(?:[.,]\\d+)?\\s*(?:" + UNI_RE + ")?)\\s+(?:de\\s+)?(.+)$", "i").exec(t);
  if (m) return { nome: cap(m[2]), qtd: m[1] };
  return { nome: cap(t), qtd: "" };
}
function avisoAcao(t, rot, fn) {
  aviso(t, fn);
  $("#undo").textContent = rot;
}
function abrirArtigo(id, tentativa) {
  const it = items.find((i) => i.id === id);
  if (!it) { if (!tentativa) setTimeout(() => abrirArtigo(id, 1), 400); return; }
  folha.id = null;
  folha.novo = null;
  folha.item = id;
  const cat = catLista(it), lj = lojasDe(it), dis = soLeitura || !db ? " disabled" : "";
  const h = '<div class="ifo"><label class="flcampo"><span>Nome</span><input class="fld ifn" maxlength="80" value="' + esc(it.nome) + '"' + dis + "></label>" +
    '<div class="ifl2"><label class="flcampo"><span>Quantidade</span><input class="fld ifq" maxlength="30" placeholder="ex.: 2 kg" value="' + esc(it.qtd || "") + '"' + dis + "></label>" +
    '<label class="flcampo"><span>Nota</span><input class="fld ift" maxlength="60" placeholder="ex.: em bloco" value="' + esc(it.nota || "") + '"' + dis + "></label></div>" +
    '<p class="iflab">Categoria</p><div class="ifchips" role="radiogroup" aria-label="Categoria">' + SCAT.map(([k, t]) => '<button type="button" class="ifc" role="radio" data-cat="' + k + '" aria-checked="' + (k === cat) + '"' + dis + ">" + esc(t) + "</button>").join("") + "</div>" +
    '<p class="iflab">Lojas <small>sem nenhuma, serve qualquer uma</small></p><div class="ifchips" role="group" aria-label="Lojas">' + LOJAS.slice(1).map((l) => '<button type="button" class="ifl" data-l="' + esc(l) + '" aria-pressed="' + lj.includes(l) + '"' + dis + ">" + esc(l) + "</button>").join("") + "</div>" + htmlNoStock(it) + "</div>";
  const rod = '<button type="button" class="btn prim" data-if="guardar"' + dis + '>Guardar</button><button type="button" class="btn alt" data-if="tirar"' + dis + ">Tirar da lista</button>";
  abrirFolha(h, rod, it.feito ? "No carrinho" : "Por comprar", it.nome);
}
function guardarArtigo() {
  const it = items.find((i) => i.id === folha.item), f = $("#folha");
  if (!it || !db || soLeitura) return;
  const nome = f.querySelector(".ifn").value.trim();
  if (!nome) { f.querySelector(".ifn").focus(); return; }
  const c = f.querySelector('.ifc[aria-checked="true"]');
  const novo = { nome, qtd: f.querySelector(".ifq").value.trim(), nota: f.querySelector(".ift").value.trim(), cat: c ? c.dataset.cat : "outros", lojas: [...f.querySelectorAll('.ifl[aria-pressed="true"]')].map((b) => b.dataset.l) };
  Object.assign(it, novo);
  fecharFolha();
  render();
  db.doc("itens/" + it.id).update(novo).then(() => aviso("Guardado.", null)).catch(falhou);
}
function abrirMao() {
  folha.id = null;
  folha.novo = null;
  folha.item = "mao";
  const h = '<div class="ifo mao"><label class="flcampo"><span>Produto</span><input class="fld imn" maxlength="80" placeholder="ex.: sal fino"></label>' +
    '<div class="ifl2"><label class="flcampo"><span>Quantidade</span><input class="fld num imq" inputmode="decimal" maxlength="10" placeholder="1"></label>' +
    '<div class="flcampo"><span>Unidade</span><div class="ifchips" role="radiogroup" aria-label="Unidade">' + [["kg", "kg"], ["L", "L"], ["un", "un."]].map(([v, t], i) => '<button type="button" class="ifu" role="radio" data-u="' + v + '" aria-checked="' + (i === 0) + '">' + t + "</button>").join("") + "</div></div></div>" +
    '<p class="dica">Se já houver no stock, soma à quantidade.</p></div>';
  abrirFolha(h, '<button type="button" class="btn prim" data-if="mao"' + (soLeitura || !db ? " disabled" : "") + ">Juntar ao stock</button>", "Stock", "Juntar à mão");
  setTimeout(() => { const i = $("#folha .imn"); if (i) i.focus({ preventScroll: true }); }, 80);
}
function juntarMao() {
  const f = $("#folha"), nome = f.querySelector(".imn").value.trim();
  if (!nome) { f.querySelector(".imn").focus(); return; }
  const u = f.querySelector('.ifu[aria-checked="true"]');
  $("#sNome").value = nome;
  $("#sQtd").value = f.querySelector(".imq").value.trim();
  $("#sUni").value = u ? u.dataset.u : "kg";
  fecharFolha();
  const form = $("#sAdd");
  if (form.requestSubmit) form.requestSubmit(); else form.dispatchEvent(new Event("submit", { cancelable: true }));
}
/* ---------- Stock: contar com a régua ---------- */
const RG = { id: null, v: 0, antes: 0, p: 0.1, W: 12, max: 10, u: "kg", alvo: null, prog: 0, t: 0 };
const rgF1 = new Intl.NumberFormat("pt-PT", { minimumFractionDigits: 1, maximumFractionDigits: 2 });
const rgNum = (v) => (RG.u === "un" ? fmtN.format(arred(v)) : rgF1.format(arred(v)));
const rgUni = (u) => (u === "un" ? "un." : u);
function abrirContar(id) {
  const s = stock.find((x) => x.id === id);
  if (!s || soLeitura || !db) return;
  const q = qtdDe(s), u = UNI.includes(s.unidade) ? s.unidade : "un";
  Object.assign(RG, { id, v: arred(q), antes: arred(q), u, p: passo(s), W: u === "un" ? 18 : 12, alvo: null, prog: 0 });
  folha.id = null;
  folha.novo = null;
  folha.item = "contar";
  renderContar();
}
function renderContar() {
  const s = stock.find((x) => x.id === RG.id);
  if (!s) { fecharFolha(); return; }
  const maj = RG.u === "un" ? 10 : 1;
  RG.max = Math.max(RG.u === "un" ? 30 : 10, Math.ceil((Math.max(RG.v, RG.antes) * 1.5 + maj) / maj) * maj);
  const n = Math.round(RG.max / RG.p), pt = fmtN.format(RG.p) + " " + rgUni(RG.u);
  let lab = "";
  for (let x = 0; x <= RG.max; x += maj) lab += '<span style="left:' + (Math.round(x / RG.p) * RG.W + 1) + 'px">' + fmtN.format(x) + "</span>";
  const h = '<div class="ifo rgo">' +
    '<button type="button" class="rgn" aria-label="Escrever a quantidade"><span class="rgv"></span><span class="rgu">' + rgUni(RG.u) + "</span></button>" +
    '<p class="rgd"></p>' +
    '<div class="rg" role="slider" tabindex="0" aria-label="Quantidade de ' + esc(s.nome) + '" aria-valuemin="0" aria-valuemax="' + RG.max + '">' +
    '<div class="rgf"><div class="rgt" style="width:' + (n * RG.W + 2) + "px;--w:" + RG.W + "px;--h:" + RG.W * 5 + "px;--M:" + RG.W * 10 + 'px">' + lab + "</div></div>" +
    '<i class="rga" aria-hidden="true"></i></div>' +
    '<div class="rgb"><button type="button" class="stp rgm" aria-label="Menos ' + pt + '">−</button>' +
    '<button type="button" class="mini rg0">Acabou</button>' +
    '<button type="button" class="stp rgp" aria-label="Mais ' + pt + '">+</button></div></div>';
  abrirFolha(h, '<button type="button" class="btn prim" data-if="contar">Guardar</button>', "Contar", s.nome);
  rgMostrar();
  const f = $("#folha .rgf");
  f.addEventListener("scroll", rgScroll, { passive: true });
  if ("onscrollend" in window) f.addEventListener("scrollend", rgAjustar);
  rgRato(f);
  $("#folha .rg").addEventListener("keydown", rgTecla);
  requestAnimationFrame(() => rgIr(RG.v, false));
}
function rgMostrar() {
  const f = $("#folha"), str = rgNum(RG.v), dif = arred(RG.v - RG.antes);
  rolTexto(f.querySelector(".rgv"), str);
  f.querySelector(".rgd").innerHTML = "Antes " + esc(rgNum(RG.antes) + " " + rgUni(RG.u)) + (dif ? " · <b>" + (dif > 0 ? "+" : "−") + esc(rgNum(Math.abs(dif))) + "</b>" : "");
  const sl = f.querySelector(".rg");
  sl.setAttribute("aria-valuenow", String(RG.v));
  sl.setAttribute("aria-valuetext", str + " " + (RG.u === "un" ? "unidades" : RG.u));
  const g = f.querySelector('[data-if="contar"]');
  if (g) g.textContent = dif ? "Guardar " + str + " " + rgUni(RG.u) : "Guardar";
}
/* RG.alvo: o traço onde a própria app pôs a régua (o valor exato não muda enquanto lá estiver);
   RG.prog: até quando ignorar o deslizar suave que a app pediu */
function rgIr(v, suave) {
  const f = $("#folha .rgf");
  if (!f) return;
  const k = Math.round(Math.min(RG.max, Math.max(0, v)) / RG.p + 1e-9);
  RG.alvo = k;
  const x = k * RG.W;
  if (Math.abs(f.scrollLeft - x) < 1) { RG.prog = 0; return; }
  RG.prog = Date.now() + (suave && !cvReduz.matches ? 1200 : 250);
  if (suave && !cvReduz.matches && f.scrollTo) f.scrollTo({ left: x, behavior: "smooth" });
  else f.scrollLeft = x;
}
function rgScroll(ev) {
  const f = ev.currentTarget, n = Math.round(RG.max / RG.p);
  const k = Math.max(0, Math.min(n, Math.round(f.scrollLeft / RG.W)));
  if (RG.prog && Date.now() < RG.prog) { if (k === RG.alvo) RG.prog = 0; }
  else if (k !== RG.alvo) {
    RG.prog = 0;
    RG.alvo = null;
    const v = arred(k * RG.p);
    if (v !== RG.v) { RG.v = v; rgMostrar(); }
  }
  if (!("onscrollend" in window)) { clearTimeout(RG.t); RG.t = setTimeout(rgAjustar, 140); }
}
function rgAjustar() {
  const f = $("#folha .rgf");
  if (!f || f.classList.contains("arr")) return;
  const k = Math.round(f.scrollLeft / RG.W);
  if (Math.abs(f.scrollLeft - k * RG.W) < 1) return;
  if (RG.alvo === null) RG.alvo = k;
  if (f.scrollTo && !cvReduz.matches) f.scrollTo({ left: k * RG.W, behavior: "smooth" }); else f.scrollLeft = k * RG.W;
}
function rgPor(v) {
  RG.v = arred(Math.max(0, Math.min(RG.max, v)));
  rgMostrar();
  rgIr(RG.v, true);
}
function rgPasso(d) {
  const k = d > 0 ? Math.floor(RG.v / RG.p + 1e-6) + d : Math.ceil(RG.v / RG.p - 1e-6) + d;
  rgPor(k * RG.p);
}
function rgTecla(ev) {
  const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 10, PageDown: -10 }[ev.key];
  if (d) { ev.preventDefault(); rgPasso(d); }
  else if (ev.key === "Home") { ev.preventDefault(); rgPor(0); }
  else if (ev.key === "End") { ev.preventDefault(); rgPor(RG.max); }
}
function rgRato(f) {
  let x0 = 0, s0 = 0, on = false;
  const solta = () => { RG.prog = 0; };
  f.addEventListener("touchstart", solta, { passive: true });
  f.addEventListener("pointerdown", (e) => { solta(); if (e.pointerType !== "mouse" || e.button !== 0) return; on = true; x0 = e.clientX; s0 = f.scrollLeft; f.classList.add("arr"); try { f.setPointerCapture(e.pointerId); } catch (_) {} });
  f.addEventListener("pointermove", (e) => { if (on) f.scrollLeft = s0 - (e.clientX - x0); });
  const fim = () => { if (!on) return; on = false; f.classList.remove("arr"); rgAjustar(); };
  f.addEventListener("pointerup", fim);
  f.addEventListener("pointercancel", fim);
  f.addEventListener("wheel", (e) => { solta(); if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return; e.preventDefault(); f.scrollLeft += e.deltaY * 0.6; }, { passive: false });
}
function rgEscrever() {
  const b = $("#folha .rgn");
  if (!b || b.hidden) return;
  const inp = document.createElement("input");
  inp.className = "rgi";
  inp.inputMode = "decimal";
  inp.maxLength = 10;
  inp.value = paraInput(RG.v);
  inp.setAttribute("aria-label", "Quantidade em " + (RG.u === "un" ? "unidades" : RG.u));
  b.hidden = true;
  b.after(inp);
  inp.focus();
  inp.select();
  let feito = false;
  const fim = (ok, refazer) => {
    if (feito) return;
    feito = true;
    const v = num(inp.value);
    b.hidden = false;
    inp.remove();
    if (!ok || !Number.isFinite(v) || v < 0) return;
    RG.v = arred(v);
    if (refazer && RG.v > RG.max * 0.8) { renderContar(); return; }
    rgMostrar();
    rgIr(RG.v, true);
  };
  inp.addEventListener("keydown", (e) => {
    if (e.key === "Enter") { e.preventDefault(); e.stopPropagation(); fim(true, true); b.focus({ preventScroll: true }); }
    else if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); fim(false); b.focus({ preventScroll: true }); }
  });
  inp.addEventListener("blur", () => fim(true, false));
}
function guardarContar() {
  const inp = $("#folha .rgi");
  if (inp) { const v = num(inp.value); if (Number.isFinite(v) && v >= 0) RG.v = arred(v); }
  const id = RG.id, s = stock.find((x) => x.id === id), u = RG.u;
  fecharFolha();
  if (!s || soLeitura || !db) return;
  const antes = qtdDe(s), v = arred(RG.v);
  if (v === arred(antes)) return;
  definirQtd(id, v);
  aviso(s.nome + " · " + fmtQ(v, u), () => definirQtd(id, antes));
}

/* ---------- Stock: revisão da fatura em linhas compactas ---------- */
function rvResumo(row) {
  const nome = row.querySelector(".nmf").value.trim(), q = num(row.querySelector(".qf").value), u = row.querySelector(".uf").value;
  const t = num(row.querySelector(".tf").value), c = row.querySelector(".cf");
  const falta = !nome ? "falta o nome" : !(q > 0) ? "falta a quantidade" : row.dataset.sq ? "confirma a quantidade" : "";
  const resto = esc([q > 0 ? fmtQ(q, u) : "", t > 0 ? fmtE.format(t) : "", c.options[c.selectedIndex] ? c.options[c.selectedIndex].text : ""].filter(Boolean).join(" · "));
  row.querySelector(".rvn").textContent = nome || "Sem nome";
  row.querySelector(".rvm").innerHTML = falta ? "<em>" + falta + "</em>" + (row.dataset.sq && q > 0 ? " · " + resto : "") : resto;
  row.classList.toggle("falta", !!falta);
}
$("#ler").addEventListener("input", (ev) => { if (ev.target.matches && ev.target.matches(".qf")) { const r = ev.target.closest(".rv"); if (r) r.removeAttribute("data-sq"); } }, true);
function rvResumos() { document.querySelectorAll("#ler .rv").forEach((row) => { if (row.querySelector(".rvn")) rvResumo(row); }); }
$("#ler").addEventListener("click", (ev) => {
  const b = ev.target.closest(".rvsum");
  if (!b) return;
  const row = b.closest(".rv"), ab = !row.classList.contains("aberta");
  row.classList.toggle("aberta", ab);
  b.setAttribute("aria-expanded", String(ab));
  if (ab) { const i = row.querySelector(".nmf"); if (i) setTimeout(() => i.focus({ preventScroll: true }), 30); }
});

$("#folha").addEventListener("click", (ev) => {
  if (!folha.item || !$("#folha .ifo")) return;
  const t = ev.target;
  if (folha.item === "contar") {
    if (t.closest(".rgm")) { rgPasso(-1); return; }
    if (t.closest(".rgp")) { rgPasso(1); return; }
    if (t.closest(".rg0")) { rgPor(0); return; }
    if (t.closest(".rgn")) { rgEscrever(); return; }
  }
  const c = t.closest(".ifc, .ifu");
  if (c && !c.disabled) { c.parentElement.querySelectorAll("[role=radio]").forEach((x) => x.setAttribute("aria-checked", x === c)); return; }
  const l = t.closest(".ifl");
  if (l && !l.disabled) { l.setAttribute("aria-pressed", l.getAttribute("aria-pressed") !== "true"); return; }
  const b = t.closest("[data-if]");
  if (!b || b.disabled) return;
  if (b.dataset.if === "guardar") guardarArtigo();
  else if (b.dataset.if === "tirar") { const id = folha.item; fecharFolha(); tirarItem(id); }
  else if (b.dataset.if === "mao") juntarMao();
  else if (b.dataset.if === "contar") guardarContar();
});
$("#folha").addEventListener("keydown", (ev) => {
  if (ev.key !== "Enter" || !folha.item || !ev.target.matches || !ev.target.matches(".ifo input")) return;
  ev.preventDefault();
  if (folha.item === "mao") juntarMao();
  else if (folha.item === "contar") guardarContar();
  else if (String(folha.item).startsWith("produto:")) guardarProduto();
  else if (folha.item === "montar") mpGuardar();
  else guardarArtigo();
});
$("#lista").addEventListener("click", (ev) => {
  if (!editar) return;
  const li = ev.target.closest("li[data-id]");
  if (!li || ev.target.closest(".del")) return;
  ev.preventDefault();
  ev.stopPropagation();
  abrirArtigo(li.dataset.id);
}, true);
$("#ler").addEventListener("click", (ev) => { if (ev.target.closest("#juntarMao")) abrirMao(); });

/* ---------- Estados vazios: ícone, frase curta e ação ---------- */
function vzIco(k) {
  return {
    saco: '<path d="M5.5 8h13l-1.1 11.2a1 1 0 0 1-1 .8H7.6a1 1 0 0 1-1-.8z"/><path d="M9 10V7a3 3 0 0 1 6 0v3"/>',
    ok: '<circle cx="12" cy="12" r="8.5"/><path d="M8.3 12.4l2.6 2.6 5-5.2"/>',
    caixa: '<path d="M12 3.2l8 4.4v8.8L12 20.8l-8-4.4V7.6z"/><path d="M4.3 7.8L12 12l7.7-4.2M12 12v8.6"/>',
    trigo: '<path d="M12 21V8.5"/><path d="M12 8.5C9.6 8.5 8 6.8 8 4.6c2.4 0 4 1.7 4 3.9zm0 0c2.4 0 4-1.7 4-3.9-2.4 0-4 1.7-4 3.9zM12 13.5c-2.4 0-4-1.7-4-3.9 2.4 0 4 1.7 4 3.9zm0 0c2.4 0 4-1.7 4-3.9-2.4 0-4 1.7-4 3.9zM12 18.5c-2.4 0-4-1.7-4-3.9 2.4 0 4 1.7 4 3.9zm0 0c2.4 0 4-1.7 4-3.9-2.4 0-4 1.7-4 3.9z"/>'
  }[k] || "";
}
function vazioHTML(ico, tit, sub, acao) {
  return '<div class="vz"><span class="vzi" aria-hidden="true"><svg viewBox="0 0 24 24">' + vzIco(ico) + '</svg></span><p class="vzt">' + esc(tit) + "</p>" +
    (sub ? '<p class="vzs">' + esc(sub) + "</p>" : "") + (acao ? '<button type="button" class="mini vzb" data-vz="' + acao[0] + '">' + esc(acao[1]) + "</button>" : "") + "</div>";
}
document.addEventListener("click", (ev) => {
  const b = ev.target.closest && ev.target.closest(".vzb");
  if (!b) return;
  const k = b.dataset.vz;
  if (k === "esconder") $("#esconder").click();
  else if (k === "juntar") { const i = $("#novo"); if (i) { i.scrollIntoView({ block: "center", behavior: cvReduz.matches ? "auto" : "smooth" }); i.focus({ preventScroll: true }); } }
  else if (k === "stock") mostrarTab("stock");
});

/* ---------- Custo por pizza: ingredientes do stock × preço por kg ---------- */
function custoKg(s) { const c = num(s && s.custo); return c > 0 && s.unidade !== "un" ? c : null; }
function custoMassa() {
  const P = PAPEIS.farinha, fs = stock.filter((s) => { const n = norm(s.nome); return P.re.test(n) && !(P.nao && P.nao.test(n)) && custoKg(s); });
  if (!fs.length) return null;
  const g = gramasReceita(RECEITA_BASE), media = fs.reduce((t, s) => t + custoKg(s), 0) / fs.length;
  return (g.far / g.bolas / 1000) * media;
}
function custoPizza(r) {
  let recheio = 0;
  const sem = [];
  for (const l of r.linhas) {
    if (!l.item || !(l.g > 0)) continue;
    const c = custoKg(l.item);
    if (c === null) sem.push(curto(l.item, l.papel));
    else recheio += (l.g / 1000) * c;
  }
  const massa = custoMassa();
  return { total: recheio + (massa || 0), recheio, massa, sem };
}
function custoTxt(r) {
  if (r.falta.length) return "";
  const k = custoPizza(r);
  return k.total > 0 ? " · custo " + (k.sem.length ? "≥ " : "") + fmtE.format(k.total) : "";
}
function htmlCusto(r) {
  if (r.falta.length) return "";
  const k = custoPizza(r);
  if (!(k.total > 0)) return "";
  return '<div class="ccusto"><p><span>Custo por pizza</span><b>' + (k.sem.length ? "≥ " : "") + esc(fmtE.format(k.total)) + "</b></p>" +
    '<p class="ccsub">' + esc([k.massa ? "massa " + fmtE.format(k.massa) : "", "cobertura " + fmtE.format(k.recheio), k.sem.length ? "sem preço: " + k.sem.join(", ") : ""].filter(Boolean).join(" · ")) + "</p></div>";
}

/* ---------- Stock: folha do produto (nível, preço e compras) ---------- */
function histMais(h, c) { return [...(Array.isArray(h) ? h.filter((x) => x && typeof x === "object") : []), c].slice(-24); }
function histDe(s) {
  const h = Array.isArray(s.hist) ? s.hist.filter((x) => x && typeof x === "object") : [];
  if (!h.length && num(s.custo) > 0) h.push({ d: s.data || null, l: s.loja || null, c: num(s.custo), q: null, s: s.semIva ?? null });
  return h;
}
function sparkPrecos(ps) {
  const v = ps.map((x) => x.c), mn = Math.min(...v), mx = Math.max(...v), W = 300, H = 64, n = v.length;
  const X = (i) => (n === 1 ? W / 2 : 10 + (i * (W - 20)) / (n - 1)), Y = (c) => (mx === mn ? H / 2 : 10 + (1 - (c - mn) / (mx - mn)) * (H - 20));
  const d = v.map((c, i) => (i ? "L" : "M") + X(i).toFixed(1) + " " + Y(c).toFixed(1)).join("");
  const pts = v.map((c, i) => '<circle cx="' + X(i).toFixed(1) + '" cy="' + Y(c).toFixed(1) + '" r="' + (i === n - 1 ? 5 : 3.2) + '"' + (i === n - 1 ? ' class="ult"' : "") + "/>").join("");
  const iMin = v.indexOf(mn), iMax = v.lastIndexOf(mx);
  return '<svg class="pdsp" viewBox="0 0 ' + W + " " + H + '" aria-hidden="true"><path d="' + d + '"/>' + pts + "</svg>" +
    '<p class="pdmm"><span>Mais barato <b>' + esc(fmtE.format(mn)) + "</b>" + (ps[iMin].l ? " · " + esc(ps[iMin].l) : "") + "</span><span>Mais caro <b>" + esc(fmtE.format(mx)) + "</b>" + (ps[iMax].l ? " · " + esc(ps[iMax].l) : "") + "</span></p>";
}
function abrirProduto(id) {
  if (!stock.find((x) => x.id === id)) return;
  folha.id = null;
  folha.novo = null;
  folha.item = "produto:" + id;
  renderProduto();
}
function renderProduto() {
  const id = String(folha.item).slice(8), s = stock.find((x) => x.id === id);
  if (!s) { fecharFolha(); return; }
  const u = UNI.includes(s.unidade) ? s.unidade : "un", uu = u === "un" ? "un." : u, q = qtdDe(s), h = histDe(s), dis = soLeitura || !db ? " disabled" : "";
  const ult = h[h.length - 1], uq = ult && ult.q > 0 ? ult.q : null, nivel = uq ? Math.max(0, Math.min(1, q / uq)) : null;
  const precos = h.filter((x) => x.c > 0).slice(-12), cat = catDe(s);
  let x = '<div class="ifo pdo"><div class="pdq"><p class="pdqv"><span class="pdn">' + esc(fmtN.format(arred(q))) + '</span><span class="pdu">' + uu + "</span></p>" +
    (dis ? "" : '<button type="button" class="mini pdct" data-if="pcontar">Contar</button>') + "</div>";
  if (nivel !== null) x += '<div class="pdbar"><i style="width:' + (nivel * 100).toFixed(1) + '%"></i></div><p class="pdbl">' + esc((q <= 0 ? "Acabou" : Math.round(nivel * 100) + " %") + " da última compra (" + fmtQ(uq, u) + ")") + "</p>";
  if (precos.length) {
    const p = precos[precos.length - 1];
    x += '<p class="iflab">Preço</p><p class="pdp"><b>' + esc(fmtE.format(p.c)) + "</b><span>/" + uu + (p.s === true ? " s/IVA" : p.s === false ? " c/IVA" : "") + "</span></p>" + (precos.length > 1 ? sparkPrecos(precos) : "");
  }
  if (h.length) x += '<p class="iflab">Compras</p><ul class="pdh">' + h.slice(-6).reverse().map((c) => "<li><span>" + esc([dataCurta(c.d), c.l].filter(Boolean).join(" · ") || "Sem data") + "</span><span>" +
    esc([c.q > 0 ? fmtQ(c.q, u) : "", c.c > 0 ? fmtE.format(c.c) + "/" + uu : ""].filter(Boolean).join(" · ")) + "</span></li>").join("") + "</ul>";
  const c0 = num(s.custo) > 0 ? String(Math.round(num(s.custo) * 100) / 100).replace(".", ",") : "";
  x += '<label class="flcampo"><span>Nome</span><input class="fld pdnome" maxlength="80" value="' + esc(s.nome) + '"' + dis + "></label>" +
    '<label class="flcampo"><span>Preço por ' + uu + "</span><span class=\"eur\"><input class=\"fld num pdpreco\" inputmode=\"decimal\" maxlength=\"9\" placeholder=\"ex.: 7,49\" value=\"" + c0 + '"' + dis + "><i>€</i></span></label>" +
    '<p class="iflab">Categoria</p><div class="ifchips" role="radiogroup" aria-label="Categoria">' + SCAT.map(([k, t]) => '<button type="button" class="ifc" role="radio" data-cat="' + k + '" aria-checked="' + (k === cat) + '"' + dis + ">" + esc(t) + "</button>").join("") + "</div>" +
    (dis ? "" : '<button type="button" class="pdapagar" data-if="papagar">Apagar do stock</button>') + "</div>";
  const rod = '<button type="button" class="btn prim" data-if="pguardar"' + dis + '>Guardar</button><button type="button" class="btn alt" data-if="plista"' + dis + ">Pôr na lista</button>";
  abrirFolha(x, rod, (SCAT.find((c) => c[0] === cat) || ["", "Stock"])[1], s.nome);
}
function guardarProduto() {
  const id = String(folha.item).slice(8), s = stock.find((x) => x.id === id), f = $("#folha");
  if (!s || !db || soLeitura) return;
  const nome = f.querySelector(".pdnome").value.trim(), c = f.querySelector('.ifc[aria-checked="true"]'), cat = c ? c.dataset.cat : catDe(s);
  if (!nome) { f.querySelector(".pdnome").focus(); return; }
  const pt = f.querySelector(".pdpreco").value.trim(), pv = num(pt), c0 = num(s.custo) > 0 ? Math.round(num(s.custo) * 10000) / 10000 : null;
  if (pt && !(pv > 0)) { f.querySelector(".pdpreco").focus(); return; }
  const upd = {};
  if (nome !== s.nome) upd.nome = nome;
  if (cat !== catDe(s)) upd.cat = cat;
  if (pt && Math.abs(pv - (c0 || 0)) >= 0.005) { upd.custo = Math.round(pv * 10000) / 10000; upd.hist = histMais(s.hist, { d: hojeISO(), l: s.loja || null, c: upd.custo, q: null, s: s.semIva ?? null }); }
  else if (!pt && c0) upd.custo = null;
  fecharFolha();
  if (!Object.keys(upd).length) return;
  upd.atualizado = Date.now();
  db.doc("stock/" + id).update(upd).then(() => aviso("Guardado.", null)).catch(falhou);
}
function porNaLista(s) {
  if (!db || soLeitura) return;
  const k = norm(s.nome), ja = items.find((i) => norm(i.nome) === k);
  if (ja && !ja.feito) { aviso("Já está na lista de compras.", null); return; }
  const p = ja ? db.doc("itens/" + ja.id).update({ feito: false })
    : db.collection("itens").add({ nome: s.nome, qtd: "", nota: qtdDe(s) > 0 ? (aAcabar(s) ? "A acabar no stock." : "") : "Acabou no stock.", cat: catDe(s), lojas: lojaSugerida(s), feito: false, ordem: Date.now(), extra: true });
  p.then(() => aviso("Na lista de compras: " + s.nome, null)).catch(falhou);
}
$("#stockLista").addEventListener("click", (ev) => {
  if (sEditar) return;
  const info = ev.target.closest("li.srow > div:first-child");
  if (!info || ev.target.closest("button")) return;
  abrirProduto(info.parentElement.dataset.id);
});
$("#folha").addEventListener("click", (ev) => {
  if (!String(folha.item || "").startsWith("produto:")) return;
  const b = ev.target.closest("[data-if]");
  if (!b || b.disabled) return;
  const id = String(folha.item).slice(8), s = stock.find((x) => x.id === id);
  if (b.dataset.if === "pcontar") abrirContar(id);
  else if (b.dataset.if === "pguardar") guardarProduto();
  else if (b.dataset.if === "plista" && s) { fecharFolha(); porNaLista(s); }
  else if (b.dataset.if === "papagar" && s && db && !soLeitura) {
    const { id: _x, ...corpo } = s;
    fecharFolha();
    db.doc("stock/" + id).delete().then(() => aviso("Apagado do stock: " + s.nome, () => db.doc("stock/" + id).set(corpo).catch(falhou))).catch(falhou);
  }
});

/* ---------- Pizzas: montar uma pizza e ver o custo ao vivo ---------- */
let minhasPz = [];
const MP = { id: null, nome: "", ing: [] };
const mpItem = (id) => stock.find((x) => x.id === id) || null;
function mpPapel(s) {
  const n = norm(s.nome);
  for (const [k, P] of Object.entries(PAPEIS)) if (k !== "farinha" && P.re.test(n) && !(P.nao && P.nao.test(n))) return k;
  return null;
}
function mpGramaDe(s) {
  const k = mpPapel(s);
  return !k ? 30 : PAPEIS[k].qb ? 0 : Math.round(grama(k));
}
/* nome curto com o tipo à frente: «Pepperoni · Porminho Linha», «Mozzarella · Bufala Campana» */
function mpNome(s) {
  const k = mpPapel(s);
  if (!k) return curto(s, "");
  const tipo = k === "molho" ? "Tomate" : PAPEIS[k].nome, marca = curto(s, k).split(" ").slice(0, 2).join(" ");
  const a = norm(tipo), b = norm(marca);
  return !b || a.includes(b) || b.includes(a) ? tipo : tipo + " · " + marca;
}
function mpCalc(ing) {
  let recheio = 0, da = null;
  const sem = [], falta = [];
  for (const x of ing) {
    const s = mpItem(x.s);
    if (!s) { falta.push(x.n || "um ingrediente"); continue; }
    if (s.unidade === "un" || !(x.g > 0)) continue;
    const c = custoKg(s);
    if (c === null) sem.push(mpNome(s)); else recheio += (x.g / 1000) * c;
    const n = Math.floor((Math.max(0, qtdDe(s)) * 1000 + 1e-6) / x.g);
    da = da === null ? n : Math.min(da, n);
  }
  const massa = custoMassa();
  return { total: recheio + (massa || 0), recheio, massa, sem, falta, da: falta.length ? 0 : da };
}
function mpResumo(p) {
  const k = mpCalc(p.ing || []);
  if (k.falta.length) return "Falta " + juntarE(k.falta.map((x) => curto({ nome: x }, "").toLowerCase()));
  return [k.da === null ? "" : k.da === 0 ? "Não chega o stock" : "Dá para " + k.da, k.total > 0 ? "custo " + (k.sem.length ? "≥ " : "") + fmtE.format(k.total) : ""].filter(Boolean).join(" · ") || (p.ing || []).length + " ingredientes";
}
function renderMinhas() {
  const el = $("#pzMinhas"), dg = $("#dGramas");
  if (dg) dg.hidden = pzVista !== "sug";
  if (!el) return;
  el.hidden = pzVista !== "sug" || !db;
  if (el.hidden) return;
  let h = '<h2 class="h2 pzh">As tuas pizzas</h2>';
  if (minhasPz.length) h += '<ul class="sel">' + minhasPz.map((p) => linhaSel('data-mp="' + esc(p.id) + '"', ICON_PIZZA, "pz", p.nome || "Pizza", mpResumo(p))).join("") + "</ul>";
  else h += '<p class="ptxt">Junta ingredientes do stock e vê logo quanto custa cada pizza.</p>';
  el.innerHTML = h + '<button type="button" class="btn alt novolote mpnova"' + (soLeitura ? " disabled" : "") + ">＋ Montar pizza</button>";
}
function abrirMontar(id) {
  const p = id ? minhasPz.find((x) => x.id === id) : null;
  if (id && !p) return;
  MP.id = p ? p.id : null;
  MP.nome = p ? p.nome || "" : "";
  MP.ing = p ? (p.ing || []).map((x) => ({ s: x.s, n: x.n, g: Number(x.g) || 0 })) : [];
  folha.id = null;
  folha.novo = null;
  folha.item = "montar";
  renderMontar();
}
function mpLinha(x, i) {
  const s = mpItem(x.s), nome = s ? mpNome(s) : curto({ nome: x.n || "?" }, "");
  const meio = !s ? '<span class="mpg">—</span>' : s.unidade === "un" ? '<span class="mpg">q.b.</span>'
    : '<span class="mpst"><button type="button" class="stp mpm" aria-label="Menos ' + esc(nome) + '">−</button><b class="mpgv">' + x.g + ' g</b><button type="button" class="stp mpp" aria-label="Mais ' + esc(nome) + '">+</button></span>';
  return '<li data-i="' + i + '"><span class="mpn">' + esc(nome) + (s ? "" : " <em>já não há</em>") + "</span>" + meio + '<span class="mpe"></span><button type="button" class="del mpx" aria-label="Tirar ' + esc(nome) + '">×</button></li>';
}
function mpChips() {
  const usados = new Set(MP.ing.map((x) => x.s));
  const grupos = SCAT.filter(([k]) => k !== "massa" && k !== "material").map(([k, t]) => [t, stock.filter((s) => catDe(s) === k && qtdDe(s) > 0 && !usados.has(s.id))]).filter((g) => g[1].length);
  if (!grupos.length) return '<p class="mpvz">Não há mais nada no stock para juntar.</p>';
  return grupos.map(([t, ss]) => '<p class="mpgr">' + esc(t) + '</p><div class="ifchips">' + ss.map((s) => '<button type="button" class="ifc mpadd" data-s="' + esc(s.id) + '" title="' + esc(s.nome) + '">' + esc(mpNome(s)) + "</button>").join("") + "</div>").join("");
}
function renderMontar() {
  const dis = soLeitura || !db ? " disabled" : "";
  let h = '<div class="ifo mpo"><div class="mph"><p class="mpk">Custo por pizza</p><p class="mpv"><span class="mpc"></span></p><p class="mps"></p></div>' +
    '<label class="flcampo"><span>Nome</span><input class="fld mpnome" maxlength="40" placeholder="ex.: Diavola" value="' + esc(MP.nome) + '"' + dis + "></label>" +
    '<p class="iflab">Ingredientes</p>' + (MP.ing.length ? '<ul class="mpl">' + MP.ing.map(mpLinha).join("") + "</ul>" : '<p class="mpvz">Ainda sem ingredientes: escolhe em baixo. A massa entra sempre.</p>') +
    '<p class="iflab">Juntar do stock</p>' + mpChips() + "</div>";
  const rod = '<button type="button" class="btn prim" data-if="mpguardar"' + dis + ">Guardar</button>" + (MP.id ? '<button type="button" class="btn alt" data-if="mpapagar"' + dis + ">Apagar</button>" : "");
  abrirFolha(h, rod, "Montar pizza", MP.nome || "Pizza nova");
  mpMostrar();
}
function mpMostrar() {
  const f = $("#folha"), k = mpCalc(MP.ing), tem = k.total > 0;
  rolTexto(f.querySelector(".mpc"), tem ? (k.sem.length ? "≥ " : "") + fmtE.format(k.total) : "—");
  f.querySelector(".mps").textContent = !tem ? (MP.ing.length ? "Ainda não há preços destes produtos. Lê uma fatura ou escreve o preço no produto, no Stock." : "Escolhe os ingredientes em baixo.") + (k.da ? " Dá para " + k.da + "." : "")
    : [k.massa ? "massa " + fmtE.format(k.massa) : "sem preço da farinha", "cobertura " + fmtE.format(k.recheio), k.da === null ? "" : k.da === 0 ? "não chega o stock" : "dá para " + k.da, k.sem.length ? "sem preço: " + k.sem.join(", ") : ""].filter(Boolean).join(" · ");
  f.querySelectorAll(".mpl li").forEach((li) => {
    const x = MP.ing[Number(li.dataset.i)], s = x && mpItem(x.s), c = s ? custoKg(s) : null;
    const e = li.querySelector(".mpe");
    if (e) e.textContent = c !== null && x.g > 0 ? fmtE.format((x.g / 1000) * c) : "";
    const g = li.querySelector(".mpgv");
    if (g) g.textContent = x.g + " g";
  });
}
function mpGuardar() {
  if (!db || soLeitura) return;
  const f = $("#folha"), nome = (f.querySelector(".mpnome").value.trim() || "Pizza " + (minhasPz.length + (MP.id ? 0 : 1))).slice(0, 40);
  if (!MP.ing.length) { aviso("Junta pelo menos um ingrediente.", null); return; }
  const p = { id: MP.id || "p" + Date.now().toString(36), nome, ing: MP.ing.map(({ s, n, g }) => ({ s, n: n || "", g })) };
  const antes = minhasPz, lista = MP.id ? minhasPz.map((x) => (x.id === MP.id ? p : x)) : [...minhasPz, p];
  minhasPz = lista;
  fecharFolha();
  renderMinhas();
  db.doc("config/pizzas").set({ lista }).then(() => aviso("Guardada: " + nome, null)).catch((e) => { minhasPz = antes; renderMinhas(); falhou(e); });
}
function mpApagar() {
  if (!db || soLeitura || !MP.id) return;
  const antes = minhasPz, p = antes.find((x) => x.id === MP.id), lista = antes.filter((x) => x.id !== MP.id);
  minhasPz = lista;
  fecharFolha();
  renderMinhas();
  db.doc("config/pizzas").set({ lista }).then(() => aviso("Apagada: " + (p ? p.nome : "pizza"), () => { minhasPz = antes; renderMinhas(); db.doc("config/pizzas").set({ lista: antes }).catch(falhou); })).catch((e) => { minhasPz = antes; renderMinhas(); falhou(e); });
}
document.addEventListener("click", (ev) => {
  const t = ev.target;
  if (!t.closest) return;
  const m = t.closest("[data-mp]");
  if (m) { abrirMontar(m.dataset.mp); return; }
  if (t.closest(".mpnova")) { abrirMontar(null); return; }
  const pp = t.closest(".pzpp");
  if (pp) abrirWiz({ tipo: "pizza", c: pp.dataset.c }, '.pzpp[data-c="' + pp.dataset.c + '"]');
});
$("#folha").addEventListener("click", (ev) => {
  if (folha.item !== "montar") return;
  const t = ev.target, li = t.closest(".mpl li"), x = li ? MP.ing[Number(li.dataset.i)] : null;
  if (x && t.closest(".mpm")) { x.g = Math.max(1, x.g - (x.g <= 20 ? 1 : 5)); mpMostrar(); return; }
  if (x && t.closest(".mpp")) { x.g = Math.min(999, x.g + (x.g < 20 ? 1 : 5)); mpMostrar(); return; }
  if (x && t.closest(".mpx")) { MP.ing.splice(Number(li.dataset.i), 1); renderMontar(); return; }
  const a = t.closest(".mpadd");
  if (a) { const s = mpItem(a.dataset.s); if (s) { MP.ing.push({ s: s.id, n: s.nome, g: s.unidade === "un" ? 0 : mpGramaDe(s) }); renderMontar(); } return; }
  const b = t.closest("[data-if]");
  if (!b || b.disabled) return;
  if (b.dataset.if === "mpguardar") mpGuardar();
  else if (b.dataset.if === "mpapagar") mpApagar();
}, true);
$("#folha").addEventListener("input", (ev) => { if (folha.item === "montar" && ev.target.matches(".mpnome")) { MP.nome = ev.target.value; $("#flTit").textContent = MP.nome.trim() || "Pizza nova"; } });

/* ---------- Folhas: sobem ao abrir, descem ao fechar e fecham a puxar para baixo ---------- */
function fecharFolhaAnim(de) {
  const f = $("#folha"), box = f.querySelector(".flbox");
  if (f.hidden || f.classList.contains("sai")) return;
  if (cvReduz.matches || !box.animate) { box.style.transform = ""; fecharFolha(); return; }
  const desk = window.innerWidth >= 700, ini = de ? "translateY(" + de + "px)" : "none";
  f.classList.add("sai");
  const a = box.animate([{ transform: ini, opacity: 1 }, { transform: desk ? "translateY(18px) scale(.98)" : "translateY(105%)", opacity: desk ? 0 : 1 }], { duration: de ? 200 : 240, easing: "cubic-bezier(.4,0,.9,.6)" });
  f.animate([{ backgroundColor: "rgba(12,10,9,.55)" }, { backgroundColor: "rgba(12,10,9,0)" }], { duration: de ? 200 : 240 });
  a.onfinish = a.oncancel = () => { f.classList.remove("sai"); box.style.transform = ""; fecharFolha(); };
}
document.addEventListener("click", (ev) => {
  const f = $("#folha");
  if (f.hidden) return;
  if (ev.target === f || (ev.target.closest && ev.target.closest("#flFechar"))) { ev.preventDefault(); ev.stopImmediatePropagation(); fecharFolhaAnim(); }
}, true);
(function puxarFolha() {
  const f = $("#folha"), box = f.querySelector(".flbox");
  let y0 = 0, t0 = 0, dy = 0, on = false, id = null;
  box.addEventListener("pointerdown", (e) => {
    if (window.innerWidth >= 700 || e.button > 0 || f.classList.contains("sai")) return;
    const c = $("#flC").getBoundingClientRect();
    if (e.clientY > c.top || (e.target.closest && e.target.closest("button, input, a"))) return;
    on = true; id = e.pointerId; y0 = e.clientY; t0 = performance.now(); dy = 0;
    try { box.setPointerCapture(id); } catch (_) {}
  });
  box.addEventListener("pointermove", (e) => {
    if (!on || e.pointerId !== id) return;
    dy = e.clientY - y0;
    box.style.transform = "translateY(" + (dy > 0 ? dy : dy / 6).toFixed(1) + "px)";
  });
  const solta = (e) => {
    if (!on || (e && e.pointerId !== id)) return;
    on = false;
    const v = dy / Math.max(1, performance.now() - t0);
    if (dy > 110 || (dy > 30 && v > 0.55)) { fecharFolhaAnim(dy); return; }
    if (box.animate && dy) { const a = box.animate([{ transform: box.style.transform }, { transform: "none" }], { duration: 260, easing: "cubic-bezier(.2,.9,.25,1)" }); box.style.transform = ""; a.onfinish = null; }
    else box.style.transform = "";
  };
  box.addEventListener("pointerup", solta);
  box.addEventListener("pointercancel", solta);
})();

/* ---------- Stock: dica única para as novidades (contar e folha do produto) ---------- */
function dicaStock() {
  const el = $("#sDica");
  if (!el) return;
  let visto = false;
  try { visto = localStorage.getItem("compras.dicaStock1") === "1"; } catch (e) {}
  const mostra = !visto && stock.length > 0 && !soLeitura && !!db;
  el.hidden = !mostra;
  if (mostra && !el.firstChild) el.innerHTML = '<span class="sdi" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 3.5l2.2 5.3 5.8.5-4.4 3.8 1.3 5.6L12 15.8l-4.9 2.9 1.3-5.6L4 9.3l5.8-.5z"/></svg></span><p>Toca na <b>quantidade</b> para contar com a régua e no <b>nome</b> para ver o preço e as compras.</p><button type="button" class="mini">Percebi</button>';
}
$("#sDica").addEventListener("click", (ev) => {
  if (!ev.target.closest("button")) return;
  try { localStorage.setItem("compras.dicaStock1", "1"); } catch (e) {}
  $("#sDica").hidden = true;
});

/* ---------- Stock: «A acabar» quando resta ¼ ou menos da última compra ---------- */
function aAcabar(s) {
  const h = histDe(s), u = h[h.length - 1], q = qtdDe(s);
  return !!(u && u.q > 0 && q > 0 && q / u.q <= 0.25);
}

/* ---------- Lista: na folha do artigo, o que há no stock e os preços (se o nome for o mesmo) ---------- */
function htmlNoStock(it) {
  const k = norm(it.nome), sx = k ? stock.find((s) => norm(s.nome) === k) : null;
  if (!sx) return "";
  const u = UNI.includes(sx.unidade) ? sx.unidade : "un", uu = u === "un" ? "un." : u, h = histDe(sx).filter((x) => x.c > 0);
  const linhas = [["No stock", fmtQ(Math.max(0, qtdDe(sx)), u)]];
  if (h.length) {
    const ult = h[h.length - 1], mn = h.reduce((a, b) => (b.c < a.c ? b : a));
    linhas.push(["Último preço", fmtE.format(ult.c) + "/" + uu + (ult.l ? " · " + ult.l : "")]);
    if (h.length > 1 && mn.c < ult.c) linhas.push(["Mais barato", fmtE.format(mn.c) + "/" + uu + (mn.l ? " · " + mn.l : "")]);
  }
  return '<div class="ifst">' + linhas.map(([a, b]) => "<p><span>" + esc(a) + "</span><b>" + esc(b) + "</b></p>").join("") + "</div>";
}

/* loja para a lista: a da compra mais barata que se conhece, senão a última */
function lojaSugerida(s) {
  const h = histDe(s).filter((x) => x.c > 0 && LOJAS.includes(x.l) && x.l !== "Todas");
  const mn = h.length ? h.reduce((a, b) => (b.c < a.c ? b : a)) : null, l = mn ? mn.l : s.loja;
  return LOJAS.includes(l) && l !== "Todas" ? [l] : [];
}

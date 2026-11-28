/* ---- Página Hoje, folha do lote e linha do tempo ---- */
function irPara(b) {
  const w = b.dataset.w;
  if (w === "novolote") { abrirNovoLote(b.dataset.l); return true; }
  if (w === "massa") { fecharFolha(); const id = b.dataset.id || "massa-" + b.dataset.l; abrirWiz({ tipo: "massa", id }, '[data-lote="' + id + '"]'); return true; }
  if (w === "dia") { fecharFolha(); abrirWiz({ tipo: "dia", d: b.dataset.d }, null); return true; }
  if (w === "sessao") { fecharFolha(); abrirWiz({ tipo: "sessao", s: b.dataset.s }, null); return true; }
  if (w === "timer" && timer) {
    const [tp, ref] = timer.id.split(":");
    abrirWiz(tp === "massa" ? { tipo: "massa", id: ref } : tp === "dia" ? { tipo: "dia", d: ref } : tp === "sessao" ? { tipo: "sessao", s: ref } : { tipo: "pizza", c: ref }, null, timer.passo);
    return true;
  }
  return false;
}
$("#pHoje").addEventListener("click", (ev) => {
  const t = ev.target;
  const ja = t.closest(".hjja");
  if (ja) {
    let pares = [];
    try { pares = JSON.parse(ja.dataset.pares || "[]"); } catch (e) {}
    if (!pares.length || !db || soLeitura) return;
    for (const p of pares) marcarProva(p.id, p.d, "tirada", true);
    const bolas = pares.map((p) => { const lt = loteDe(p.id), idx = DIAS.findIndex((x) => x[0] === p.d); return lt ? lt.bolas[idx] : ""; }).filter(Boolean);
    aviso(juntarE(bolas) + (bolas.length > 1 ? " estão" : " está") + " fora do frio.", () => { for (const p of pares) marcarProva(p.id, p.d, "tirada", false); });
    return;
  }
  const b = t.closest("[data-w]");
  if (b && irPara(b)) return;
  if (t.closest("#hjAgora")) { linhaT.off = 0; desenharLinha(); return; }
  const m = t.closest(".hjm");
  if (m) { mostrarTab(m.dataset.tab); window.scrollTo(0, 0); return; }
  const c = t.closest(".lcard");
  if (c) abrirLote(c.dataset.lote);
});
$("#pHoje").addEventListener("keydown", (ev) => {
  const c = ev.target.closest && ev.target.closest(".lcard");
  if (c && ev.target === c && (ev.key === "Enter" || ev.key === " ")) { ev.preventDefault(); abrirLote(c.dataset.lote); }
});
document.addEventListener("click", (ev) => {
  const b = ev.target.closest('[data-w="novolote"]');
  if (b && !b.closest("#pHoje") && !b.closest("#folha")) abrirNovoLote(b.dataset.l);
});
$("#folha").addEventListener("click", (ev) => {
  const t = ev.target;
  if (t === $("#folha") || t.closest("#flFechar")) { fecharFolha(); return; }
  const b = t.closest("[data-w]");
  if (b && irPara(b)) return;
  const nv = folha.novo;
  const m = t.closest(".flm");
  if (m && nv) { nv.L = m.dataset.l; renderFolhaNovo(); return; }
  const st = t.closest(".flst");
  if (st && nv) {
    const k = st.dataset.k, [passo, min, max, , dec] = PASSOS_R[k];
    nv.r[k] = Math.max(min, Math.min(max, Number((nv.r[k] + passo * Number(st.dataset.s)).toFixed(dec))));
    renderFolhaNovo();
    const nb = $('#folha .flst[data-k="' + k + '"][data-s="' + st.dataset.s + '"]');
    if (nb) nb.focus({ preventScroll: true });
    return;
  }
  const f = t.closest("[data-f]");
  if (!f) return;
  if (f.dataset.f === "criar" && nv) {
    const id = criarLote(nv.L, { ...nv.r }, nv.nota.trim());
    if (!id) return;
    fecharFolha();
    abrirWiz({ tipo: "massa", id }, null);
    return;
  }
  if (f.dataset.f === "arquivar" && folha.id) {
    const id = folha.id, p = passos[id] || {};
    gravarPasso(id, { ...p, arquivado: true });
    fecharFolha();
    aviso(rotuloLote(id) + " arquivado.", () => gravarPasso(id, { ...(passos[id] || {}), arquivado: false }));
    return;
  }
  if (f.dataset.f === "apagar" && folha.id) {
    const id = folha.id, corpo = { ...(passos[id] || {}) };
    fecharFolha();
    delete passos[id];
    db.doc("passos/" + id).delete().then(() => aviso("Lote apagado.", () => gravarPasso(id, corpo))).catch(falhou);
    renderPizzas();
  }
});
$("#folha").addEventListener("change", (ev) => {
  const t = ev.target;
  if (t.classList.contains("flpv") && folha.id) { marcarProva(folha.id, t.dataset.d, t.dataset.c, t.checked); return; }
  if (t.classList.contains("hfrio")) { mudarHoraFrio(t.dataset.doc, t.value); return; }
  if (t.classList.contains("flnota") && folha.id) {
    const p = passos[folha.id] || {}, v = t.value.trim();
    if (v !== (p.nota || "")) gravarPasso(folha.id, { ...p, nota: v });
  }
});
$("#folha").addEventListener("input", (ev) => { if (ev.target.classList.contains("flnovanota") && folha.novo) folha.novo.nota = ev.target.value; });
$("#folha").addEventListener("keydown", (ev) => { if (ev.key === "Enter" && ev.target.classList.contains("flnota")) { ev.preventDefault(); ev.target.blur(); } });
document.addEventListener("keydown", (ev) => { if (ev.key === "Escape" && !$("#folha").hidden && !wiz) { ev.preventDefault(); fecharFolha(); } });
document.addEventListener("pointerdown", (ev) => {
  const cv = ev.target.closest && ev.target.closest("#hjCv");
  if (cv) linhaT.arr = { id: ev.pointerId, x: ev.clientX, off: linhaT.off, mov: false };
});
document.addEventListener("pointermove", (ev) => {
  const a = linhaT.arr;
  if (!a || a.id !== ev.pointerId || !linhaT.pxh) return;
  const dx = ev.clientX - a.x;
  if (!a.mov && Math.abs(dx) < 6) return;
  if (!a.mov) { a.mov = true; try { $("#hjCv").setPointerCapture(ev.pointerId); } catch (e) {} }
  linhaT.off = Math.max(-72, Math.min(120, a.off - dx / linhaT.pxh));
  desenharLinha();
});
const soltaLinha = (ev) => { if (linhaT.arr && linhaT.arr.id === ev.pointerId) linhaT.arr = null; };
document.addEventListener("pointerup", soltaLinha);
document.addEventListener("pointercancel", soltaLinha);

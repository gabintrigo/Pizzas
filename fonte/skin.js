/* ---- pílula que desliza entre os separadores ---- */
function pilulaTabs() { pilulaChips($(".tabs"), bento.pilT, '[aria-selected="true"]'); }
function pilulasDeNovo() {
  bento.pilT = {};
  bento.pilL = {};
  document.querySelectorAll(".tabs .chpill, #lojas .chpill").forEach((p) => delete p.dataset.pos);
  pilulaTabs();
  pilulaChips($("#lojas"), bento.pilL);
}
let skinRz = 0;
window.addEventListener("resize", () => { clearTimeout(skinRz); skinRz = setTimeout(pilulasDeNovo, 120); });
if (document.fonts && document.fonts.ready) document.fonts.ready.then(pilulasDeNovo);
pilulaTabs();

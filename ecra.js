/* Compras · ecrã do iPhone.

   Desde o iOS 26 o iPhone às vezes fica com o ecrã desalinhado depois de o teclado fechar (erro da Apple,
   FB19889436 / WebKit 297779, que voltou no iOS 27): tudo o que está fixo — a barra de baixo, a faixa de cima,
   as folhas — fica deslocado, muitas vezes com a barra a meio do ecrã. Aqui:
   1) enquanto o teclado está aberto, a barra de baixo esconde-se (o teclado tapa-a de qualquer forma);
   2) quando o teclado fecha ou a app volta a abrir, pede ao iPhone para medir o ecrã outra vez;
   3) se continuar desalinhado, põe o que está fixo onde o iPhone diz que está a parte visível (visualViewport);
   4) guarda um registo pequeno (config/_ecra) do que o iPhone reportou, para se perceber o que fez se voltar a acontecer.
   Também tira o zoom com dois dedos (o resto do zoom sai pelo viewport e pelo touch-action do index.html),
   acerta o topo quando a área da app começa abaixo da barra de estado (cs-sob) e faz cada separador
   lembrar-se de onde estava. O CSS que usa as classes cs-teclado, cs-vv e cs-sob está no fim do index.html. */
(function () {
  "use strict";
  if (window.top !== window) return;
  var raiz = document.documentElement;
  // sem zoom com dois dedos: o iPhone às vezes ignora o user-scalable=no do index.html
  ["gesturestart", "gesturechange"].forEach(function (t) {
    document.addEventListener(t, function (e) { e.preventDefault(); }, { passive: false });
  });

  /* topo: no iOS 26 a área da app pode começar logo abaixo da barra de estado (innerHeight = ecrã − barra).
     Nesse caso marca cs-sob: o CSS não repete o espaço da barra e põe a faixa de cima por cima dela.
     Antes, essa faixa ficava por cima do título de cada página, que não se via. */
  var topoInfo = null;
  function topo() {
    var sb = 0;
    try {
      var d = document.createElement("div");
      d.style.cssText = "position:absolute;top:0;left:0;width:1px;visibility:hidden;pointer-events:none;height:var(--cs-sb,0px)";
      document.body.appendChild(d);
      sb = d.getBoundingClientRect().height;
      d.remove();
    } catch (e) {}
    var w = window.innerWidth, h = window.innerHeight;
    var app = navigator.standalone === true || !!(window.matchMedia && window.matchMedia("(display-mode: standalone)").matches);
    var retrato = h > w && Math.abs(screen.width - w) <= 2;
    var fora = Math.round(screen.height - h);
    var sob = app && retrato && sb > 0 && Math.abs(fora - sb) <= 3;
    raiz.classList.toggle("cs-sob", sob);
    topoInfo = { sb: Math.round(sb), fora: fora, sob: sob };
  }
  topo();
  window.addEventListener("orientationchange", function () { setTimeout(topo, 650); });

  /* separadores: cada um guarda onde estava. Antes, ao mudar de separador com a página a meio, a nova abria
     também a meio e o título ficava fora do ecrã. Tocar no separador onde já se está volta ao início. */
  // (o código da app está dentro de um bloco, por isso não dá para embrulhar o mostrarTab: segue-se o toque)
  (function () {
    var pos = {};
    function atual() { var b = document.querySelector('.tab[aria-selected="true"]'); return b ? b.id.replace(/^tab/, "").toLowerCase() : ""; }
    document.addEventListener("click", function (e) {
      var b = e.target.closest && e.target.closest(".tab");
      if (!b) return;
      var antes = atual();
      if (antes) pos[antes] = window.scrollY;
      requestAnimationFrame(function () { // depois de a app trocar de separador, antes de pintar
        var depois = atual();
        if (!depois) return;
        if (depois === antes) window.scrollTo({ top: 0, behavior: "smooth" });
        else window.scrollTo(0, pos[depois] || 0);
      });
    }, true);
  })();

  var vv = window.visualViewport;
  if (!vv) return;

  var LIMIAR = 3; // px de diferença que já contam como desalinhado
  var FORCA = { teclado: 4, volta: 3, rodar: 3, inicio: 2, vv: 1, scroll: 0 };
  var EMPURRA = { teclado: 1, volta: 1, rodar: 1, inicio: 1 }; // só nestes casos se mexe no scroll
  var comp = { t: 0, b: 0 }, ativo = false, base = null;
  var escrevendo = false, tFoco = 0, tentou = false, quadro = 0;
  var tVer = 0, motivoVer = "", tMostrar = 0, tVigia = 0;
  var maxAlt = {}; // maior altura vista para cada largura de ecrã

  var SEM_TECLADO = /^(button|checkbox|radio|range|color|file|image|reset|submit|hidden)$/i;
  function escreve(el) {
    if (!el || el === document.body || el === raiz || !el.tagName) return false;
    if (el.isContentEditable) return true;
    var t = el.tagName;
    if (t === "SELECT") return !el.disabled;
    if (t !== "INPUT" && t !== "TEXTAREA") return false;
    if (el.readOnly || el.disabled) return false;
    return t === "TEXTAREA" || !SEM_TECLADO.test(el.type || "");
  }
  function medir() {
    var ih = window.innerHeight, h = vv.height, t = vv.offsetTop;
    return { t: t, b: t + h - ih, ih: ih, vh: h, w: window.innerWidth, s: vv.scale || 1 };
  }
  function comZoom(m) { return Math.abs(m.s - 1) > 0.01; }
  // diferença em relação ao normal deste iPhone (medido quando a app abriu, sem teclado)
  function desvio(m) { var o = base || { t: 0, b: 0 }; return { t: m.t - o.t, b: m.b - o.b }; }
  function torto(m) { var d = desvio(m); return Math.abs(d.t) > LIMIAR || Math.abs(d.b) > LIMIAR; }
  function tecladoVisivel() { return vv.height < Math.max(maxAlt[window.innerWidth] || 0, window.innerHeight) - 100; }

  /* compensação: --vv-t (o que está preso em cima) e --vv-b (o que está preso em baixo) */
  function aplicar(m) {
    var d = desvio(m), t = Math.round(d.t), b = Math.round(d.b);
    if (ativo && t === comp.t && b === comp.b) return;
    comp.t = t;
    comp.b = b;
    raiz.style.setProperty("--vv-t", t + "px");
    raiz.style.setProperty("--vv-b", b + "px");
    if (!ativo) { ativo = true; raiz.classList.add("cs-vv"); }
  }
  function limpar() {
    if (!ativo) return;
    ativo = false;
    comp.t = comp.b = 0;
    raiz.classList.remove("cs-vv");
    raiz.style.removeProperty("--vv-t");
    raiz.style.removeProperty("--vv-b");
  }
  // com a compensação ligada, acompanha o que o iPhone diz a cada momento (ao fazer scroll ele costuma corrigir-se)
  function seguir() {
    quadro = 0;
    if (escrevendo || !ativo) return;
    var m = medir();
    if (comZoom(m) || !torto(m)) limpar(); else aplicar(m);
  }
  function pedirSeguir() { if (ativo && !escrevendo && !quadro) quadro = requestAnimationFrame(seguir); }

  /* pedir ao iPhone para medir o ecrã outra vez */
  var sonda = null;
  function recalcular() {
    if (!sonda && document.body) {
      sonda = document.createElement("div");
      sonda.setAttribute("aria-hidden", "true");
      sonda.style.cssText = "position:fixed;left:0;top:0;width:1px;height:100vh;height:100dvh;opacity:0;pointer-events:none;z-index:-1";
      document.body.appendChild(sonda);
    }
    if (sonda) {
      sonda.style.display = "none";
      void sonda.offsetHeight;
      sonda.style.display = "";
      void sonda.offsetHeight;
    }
    // empurrão de 1 px no scroll, para o ponto que se está a ver: o iPhone volta a alinhar o que está fixo
    var x = window.scrollX, y = Math.max(0, Math.round(typeof vv.pageTop === "number" ? vv.pageTop : window.scrollY + vv.offsetTop));
    window.scrollTo(x, y > 0 ? y - 1 : y + 1);
    window.scrollTo(x, y);
  }

  function mostrarBarra() {
    clearTimeout(tMostrar);
    tMostrar = 0;
    if (!escrevendo) raiz.classList.remove("cs-teclado");
  }
  function agendar(ms, motivo) {
    if (motivoVer && (FORCA[motivoVer] || 0) > (FORCA[motivo] || 0)) motivo = motivoVer;
    motivoVer = motivo;
    clearTimeout(tVer);
    tVer = setTimeout(verificar, ms);
  }
  function verificar() {
    var motivo = motivoVer;
    motivoVer = "";
    tVer = 0;
    if (escrevendo || document.hidden) return;
    var m = medir();
    if (comZoom(m)) { limpar(); if (motivo === "teclado") mostrarBarra(); return; }
    if (!base) base = Math.abs(m.t) <= 40 && Math.abs(m.b) <= 40 ? { t: m.t, b: m.b } : { t: 0, b: 0 };
    var encolheu = (maxAlt[m.w] || 0) - m.ih > 4; // a app ficou mais baixa do que já foi (outro erro do iPhone)
    maxAlt[m.w] = Math.max(maxAlt[m.w] || 0, m.ih);
    if (!torto(m) && !encolheu) {
      limpar();
      tentou = false;
      if (motivo === "teclado") mostrarBarra();
      registar(motivo, m, "ok");
      return;
    }
    if (!tentou && EMPURRA[motivo]) {
      tentou = true;
      recalcular();
      requestAnimationFrame(function () {
        requestAnimationFrame(function () {
          if (escrevendo) return;
          var m2 = medir(), mal = torto(m2) && !comZoom(m2);
          if (mal) aplicar(m2); else limpar();
          if (motivo === "teclado") mostrarBarra();
          registar(motivo, m, mal ? "compensa" : encolheu && (maxAlt[m2.w] || 0) - m2.ih > 4 ? "encolheu" : "recalculou", m2);
        });
      });
      return;
    }
    if (torto(m)) aplicar(m);
    if (motivo === "teclado") mostrarBarra();
    registar(motivo, m, torto(m) ? "compensa" : "encolheu");
  }

  /* teclado */
  function vigiar() {
    clearInterval(tVigia);
    tVigia = setInterval(function () {
      if (!escrevendo) { clearInterval(tVigia); return; }
      if (!escreve(document.activeElement)) fechouTeclado(); // o campo desapareceu sem avisar
    }, 700);
  }
  function abriuTeclado() {
    escrevendo = true;
    tFoco = Date.now();
    tentou = false;
    clearTimeout(tVer);
    tVer = 0;
    motivoVer = "";
    raiz.classList.add("cs-teclado");
    clearTimeout(tMostrar);
    // se o teclado não aparecer (teclado físico, foco sem toque), a barra volta
    tMostrar = setTimeout(function () { tMostrar = 0; raiz.classList.toggle("cs-teclado", escrevendo && tecladoVisivel()); }, 800);
    limpar();
    vigiar();
  }
  function fechouTeclado() {
    if (!escrevendo) return;
    escrevendo = false;
    clearInterval(tVigia);
    agendar(320, "teclado");
    clearTimeout(tMostrar);
    tMostrar = setTimeout(mostrarBarra, 900); // por segurança, se a verificação não chegar a correr
  }
  document.addEventListener("focusin", function (e) { if (escreve(e.target)) abriuTeclado(); }, true);
  document.addEventListener("focusout", function (e) {
    if (!escreve(e.target)) return;
    setTimeout(function () { if (!escreve(document.activeElement)) fechouTeclado(); }, 80); // passou para outro campo: continua aberto
  }, true);

  function mexeu() {
    if (escrevendo) {
      if (!escreve(document.activeElement)) fechouTeclado();
      else if (Date.now() - tFoco > 800) raiz.classList.toggle("cs-teclado", tecladoVisivel());
      return;
    }
    pedirSeguir();
    agendar(260, "vv");
  }
  vv.addEventListener("resize", mexeu);
  vv.addEventListener("scroll", mexeu);
  window.addEventListener("resize", mexeu);
  window.addEventListener("scroll", function () {
    if (escrevendo) return;
    pedirSeguir();
    agendar(300, "scroll");
  }, { passive: true });
  document.addEventListener("visibilitychange", function () { if (!document.hidden) { tentou = false; agendar(350, "volta"); } });
  window.addEventListener("pageshow", function (e) { if (e.persisted) { tentou = false; agendar(350, "volta"); } });
  window.addEventListener("orientationchange", function () { tentou = false; agendar(650, "rodar"); });

  /* registo pequeno no Supabase (config/_ecra): só a primeira medição de cada abertura e quando o ecrã se desalinha */
  var ESPERA = window.__csEcraEspera || 20000;
  var reg = { lista: [], ok: 0, comp: 0, estado: "", tEnv: 0, t: 0 };
  function r1(x) { return Math.round(x * 10) / 10; }
  function foto(m) { return { ih: r1(m.ih), vh: r1(m.vh), vt: r1(m.t), w: m.w }; }
  function registar(motivo, m, acao, m2) {
    var estado = acao === "ok" || acao === "recalculou" ? "ok" : acao === "encolheu" ? "encolheu" : "torto";
    if (acao === "ok") reg.ok++;
    if (acao === "compensa") reg.comp++;
    var primeiro = reg.estado === "";
    var novo = primeiro || estado !== reg.estado || acao === "recalculou" || (acao === "compensa" && EMPURRA[motivo]);
    reg.estado = estado;
    if (!novo) return;
    var e = { q: new Date().toISOString(), m: motivo || "?", a: acao === "ok" && !primeiro ? "normal" : acao, antes: foto(m) };
    if (m2) e.depois = foto(m2);
    if (primeiro && base) e.base = { t: r1(base.t), b: r1(base.b) };
    reg.lista.push(e);
    if (reg.lista.length > 20) reg.lista.splice(0, reg.lista.length - 20);
    enviar();
  }
  function seguros() {
    try {
      var d = document.createElement("div");
      d.style.cssText = "position:fixed;left:0;top:0;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top,0px) 0 env(safe-area-inset-bottom,0px)";
      document.body.appendChild(d);
      var cs = getComputedStyle(d), s = { cima: parseFloat(cs.paddingTop) || 0, baixo: parseFloat(cs.paddingBottom) || 0 };
      d.remove();
      return s;
    } catch (e) { return null; }
  }
  function enviar() {
    if (typeof window.__csEcra !== "function") return;
    var falta = reg.tEnv + ESPERA - Date.now();
    if (falta > 0) {
      if (!reg.t) reg.t = setTimeout(function () { reg.t = 0; enviar(); }, falta);
      return;
    }
    reg.tEnv = Date.now();
    var app = navigator.standalone === true || !!(window.matchMedia && window.matchMedia("(display-mode: standalone)").matches);
    window.__csEcra({
      ecra: { largura: screen.width, altura: screen.height, dpr: window.devicePixelRatio, app: app, seguro: seguros(), topo: topoInfo },
      contas: { ok: reg.ok, compensa: reg.comp },
      ua: navigator.userAgent,
      eventos: reg.lista.slice(),
    });
  }

  maxAlt[window.innerWidth] = window.innerHeight;
  agendar(900, "inicio");
  window.__csEcraEstado = function () { return { ativo: ativo, comp: comp, base: base, escrevendo: escrevendo, maxAlt: maxAlt, reg: reg }; };
})();

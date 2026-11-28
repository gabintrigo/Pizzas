/* ---------- Hoje em widgets: anéis, arcos, barras, pontos e números a rolar ---------- */
const BW_INI = ["D", "S", "T", "Q", "Q", "S", "S"];
const BW_SETA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';
const BW_PREV = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 5h2.2v14H6zM19 5.6v12.8L9.8 12z"/></svg>';
const BW_NEXT = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15.8 5H18v14h-2.2zM5 5.6v12.8l9.2-6.4z"/></svg>';
const BW_PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z"/></svg>';
const BW_OKP = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.2 4L19 7"/></svg>';
const BW_CARRO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 4h2.2l2.2 11h10.4l2-7.5H6.4"/><circle cx="9.5" cy="19" r="1.4"/><circle cx="16.5" cy="19" r="1.4"/></svg>';
const bwFmtD = new Intl.DateTimeFormat("pt-PT", { weekday: "long" }), bwFmtM = new Intl.DateTimeFormat("pt-PT", { month: "long" });
const hmsC = (ms) => { const x = Math.max(0, Math.floor(ms / 1000)); return x >= 3600 ? hms(ms) : Math.floor(x / 60) + ":" + String(x % 60).padStart(2, "0"); };
const bwRel = (ms) => relTempo(ms).replace("daqui a ", "em ");
const bwCab = (rot, dir, cor) => '<div class="bwh"><span class="bwl"><i' + (cor ? ' style="background:' + cor + '"' : "") + "></i>" + rot + '</span><span class="bwr">' + (dir || "") + "</span></div>";
const bwKg = (q) => fmtN.format(Math.round(q * 10) / 10) + " kg";

/* números a rolar (como um conta-quilómetros) */
function rolCels(str) {
  let h = "";
  for (const ch of String(str)) h += /\d/.test(ch) ? '<span class="od"><span class="odc" style="--i:' + (Number(ch) + 1) + '">' + ODO_COL + "</span></span>" : '<span class="ods">' + (ch === " " ? "&nbsp;" : esc(ch)) + "</span>";
  return h;
}
function rolar(key, str) {
  str = String(str);
  const ant = bento.vals[key];
  bento.vals[key] = str;
  let ini = ant !== undefined && ant.length === str.length ? ant : str;
  if (bento.entra && !cvReduz.matches) ini = str.replace(/\d/g, "0");
  return '<span class="odo rol' + (bento.entra ? " lento" : "") + '" data-k="' + esc(key) + '" data-v="' + esc(ini) + '"' + (ini !== str ? ' data-alvo="' + esc(str) + '"' : "") + ' aria-hidden="true">' + rolCels(ini) + '</span><span class="vh">' + esc(str) + "</span>";
}
function rolTexto(el, str) {
  if (!el) return;
  str = String(str);
  const o = el.querySelector(":scope > .odo.rol");
  if (!o) { el.innerHTML = '<span class="odo rol" data-v="' + esc(str) + '" aria-hidden="true">' + rolCels(str) + '</span><span class="vh">' + esc(str) + "</span>"; return; }
  odoSet(o, str);
  const vh = el.querySelector(":scope > .vh");
  if (vh) vh.textContent = str;
}

/* anel com marcas (temporizador) */
function bwAnel(frac, cls, centro, extra) {
  const n = 60, on = Math.max(0, Math.min(n, Math.round(frac * n)));
  let s = '<div class="bwanel ' + (cls || "") + '"' + (extra || "") + ' data-on="' + on + '"><span class="bwglow" aria-hidden="true"></span><svg viewBox="0 0 120 120" aria-hidden="true">';
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 2 * Math.PI - Math.PI / 2, mj = i % 5 === 0, r1 = mj ? 43.5 : 46.5, r2 = 53;
    s += '<line class="tk' + (i < on ? " on" : "") + '" style="--d:' + i + '" x1="' + (60 + r1 * Math.cos(a)).toFixed(2) + '" y1="' + (60 + r1 * Math.sin(a)).toFixed(2) + '" x2="' + (60 + r2 * Math.cos(a)).toFixed(2) + '" y2="' + (60 + r2 * Math.sin(a)).toFixed(2) + '"/>';
  }
  const rot = (on / n) * 360;
  return s + '<g class="knob" data-rot="' + rot + '" style="transform:rotate(' + (bento.entra ? 0 : rot) + 'deg)"><circle cx="60" cy="10" r="4.6"/></g></svg><div class="bwac">' + centro + "</div></div>";
}
function bwAnelSet(el, frac) {
  const n = 60, on = Math.max(0, Math.min(n, Math.round(frac * n)));
  if (Number(el.dataset.on) === on) return;
  el.dataset.on = on;
  el.querySelectorAll(".tk").forEach((t, i) => t.classList.toggle("on", i < on));
  const k = el.querySelector(".knob");
  if (k) k.style.transform = "rotate(" + (on / n) * 360 + "deg)";
}

/* arco das horas no frio (como o arco do sol) */
function bwArcoPts(t) {
  const P0 = [8, 58], P1 = [80, -14], P2 = [152, 58], l = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
  const Q0 = l(P0, P1, t), Q1 = l(P1, P2, t);
  return { Q0, B: l(Q0, Q1, t) };
}
function bwArcoD(t) { const { Q0, B } = bwArcoPts(t); return "M8 58Q" + Q0[0].toFixed(1) + " " + Q0[1].toFixed(1) + " " + B[0].toFixed(1) + " " + B[1].toFixed(1); }
function bwArcoPor(s, t) {
  const { B } = bwArcoPts(t), a = s.querySelector(".a1"), d = s.querySelector(".dot");
  if (a) a.setAttribute("d", bwArcoD(t));
  if (d) d.setAttribute("transform", "translate(" + B[0].toFixed(1) + " " + B[1].toFixed(1) + ")");
}
const bwArcoT = (s, agora) => Math.max(0, Math.min(1, (agora - Number(s.dataset.frio)) / 3600e3 / Number(s.dataset.h)));
function bwArcos(agora) { document.querySelectorAll("#hjConteudo .bwarco").forEach((s) => { if (!s.dataset.tw) bwArcoPor(s, bwArcoT(s, agora)); }); }
function bwArcosEntrar() {
  const els = [...document.querySelectorAll("#hjConteudo .bwarco")];
  if (!els.length) return;
  const agora = Date.now(), alvo = els.map((s) => bwArcoT(s, agora)), t0 = performance.now(), dur = 1250;
  els.forEach((s) => { s.dataset.tw = "1"; });
  const passo = (now) => {
    let fim = true;
    els.forEach((s, i) => { const k = Math.max(0, Math.min(1, (now - t0 - i * 90) / dur)); if (k < 1) fim = false; bwArcoPor(s, alvo[i] * (1 - Math.pow(1 - k, 3))); });
    if (!fim) requestAnimationFrame(passo); else els.forEach((s) => delete s.dataset.tw);
  };
  requestAnimationFrame(passo);
}

/* ---- os widgets ---- */
function bwHero(a, agora) {
  if (!a) return '<section class="bwhero" style="--gc:#FF4A3D">' + bwAnel(0, "", '<span class="bwact">0</span><small>lotes</small>') + '<div class="bwht">' + bwCab("Fermentação", "VAZIO", "#FF4A3D") + "<h2>Sem massas no frio</h2><p>Começa um lote e o tempo aparece aqui.</p></div>" + '<div class="bwhb"><button type="button" class="bwbtn" data-w="novolote">＋ Novo lote</button></div></section>';
  let frac = 0, cls = "", centro = "", extra = "", gc = "#FF4A3D", dir = "", tit = esc(a.tit), sub = "", btns = "", tarde = false;
  if (a.tipo === "timer") {
    dir = esc((a.tp === "massa" ? rotuloLote(a.ref) : a.tp === "pizza" ? "Pizza" : "Prova").toUpperCase());
    tit = esc(timer.g || timer.rotulo);
    sub = esc(timer.k || "");
    if (a.acabou) { frac = 1; cls = "pulsa"; centro = '<span class="bwact">Já está</span>'; tarde = true; }
    else { frac = timer.dur ? (timer.fim - agora) / timer.dur : 1; centro = '<span class="bwacn">' + odoHTML(hmsC(timer.fim - agora), 'data-ate="' + timer.fim + '"') + "</span><small>falta</small>"; extra = ' data-ini="' + (timer.fim - (timer.dur || 0)) + '" data-fim="' + timer.fim + '"'; }
    btns = '<button type="button" class="bwbtn" data-w="timer">Abrir o passo</button>';
  } else if (a.ts) {
    const g = a.g;
    tarde = a.ts <= agora;
    dir = hora(a.ts);
    sub = "Prova de " + esc(g.dias.join(" e ")) + " · " + a.sub;
    if (tarde) { frac = 1; cls = "pulsa"; centro = '<span class="bwact">Agora</span>'; }
    else {
      const ini = g.fase === "provar" ? Math.min(...g.itens.map((e) => e.tirada || e.lt.frioTs)) : Math.min(...g.itens.map((e) => e.lt.frioTs));
      frac = (a.ts - agora) / Math.max(1, a.ts - ini);
      centro = '<span class="bwacn">' + odoHTML(hmsC(a.ts - agora), 'data-ate="' + a.ts + '"') + "</span><small>" + (g.fase === "tirar" ? "até tirar" : "até provar") + "</small>";
      extra = ' data-ini="' + ini + '" data-fim="' + a.ts + '"';
    }
    btns = '<button type="button" class="bwbtn" ' + a.attrs + ">" + esc(a.btn) + "</button>" + (a.tipo === "tirar" ? '<button type="button" class="bwbtn alt hjja" data-pares="' + esc(JSON.stringify(g.pares)) + '">Já tirei do frio</button>' : "");
  } else if (a.tipo === "meio" || a.tipo === "fazer") {
    const lt = a.lt, fe = feitosDe(lt.id), total = ULTIMO + 1;
    gc = lt.linha;
    frac = fe.size / total;
    dir = a.tipo === "meio" ? "A MEIO" : "POR FAZER";
    centro = a.tipo === "meio" ? '<span class="bwacn">' + rolar("hero-p", Math.min(total, fe.size + 1) + "/" + total) + "</span><small>passo</small>" : '<span class="bwacp">' + BW_PLAY + "</span>";
    sub = a.sub;
    btns = '<button type="button" class="bwbtn" ' + a.attrs + ">" + esc(a.btn) + "</button>";
  } else { gc = "#6FBF83"; frac = 1; dir = "FEITO"; centro = '<span class="bwacp ok">' + BW_OKP + "</span>"; sub = esc(a.sub); }
  return '<section class="bwhero' + (tarde ? " tarde" : "") + '" style="--gc:' + gc + '" aria-live="polite">' + bwAnel(frac, cls, centro, extra) +
    '<div class="bwht">' + bwCab(esc(a.k.split(" · ")[0]), dir, gc) + "<h2>" + tit + "</h2>" + (sub ? "<p>" + sub + "</p>" : "") + "</div>" + (btns ? '<div class="bwhb">' + btns + "</div>" : "") + "</section>";
}
function bwLote(lt, agora) {
  const rot = esc(lt.L + (lt.multi ? " · lote " + lt.n : "")), nota = lt.p.nota ? esc(lt.p.nota) : esc(lt.nome);
  if (lt.estado === "meio") {
    const fe = feitosDe(lt.id), total = ULTIMO + 1, px = [...Array(total).keys()].find((i) => !fe.has(String(i))), at = px === undefined ? ULTIMO : px;
    const p = passosMassa(lt.L, lt.nome, lt.g, lt.bolas)[at] || {};
    let seg = "";
    for (let i = 0; i < total; i++) seg += '<i class="' + (fe.has(String(i)) ? "on" : i === at ? "px" : "") + '" style="--k:' + i + '"></i>';
    return '<article class="bw1 bwlote meio" data-lote="' + lt.id + '" tabindex="0" role="button" style="--lc:' + lt.linha + '" aria-label="' + esc(lt.rotulo + ", a meio, passo " + (at + 1) + " de " + total) + '">' + bwCab(rot, "A FAZER", lt.linha) +
      '<div class="bwbig">' + rolar("lp:" + lt.id, (at + 1) + "/" + total) + "</div><p class=\"bwsub\">" + nota + '</p><div class="bwseg">' + seg + '</div><p class="bwnx"><b>' + esc(p.g || p.tit || "") + "</b> · " + esc(p.leg || "") + '</p><button type="button" class="bwbtn sm" ' + attrsW({ tipo: "massa", id: lt.id }) + ">Continuar</button></article>";
  }
  const idade = Math.max(0, agora - lt.frioTs), ih = idade / 3600e3, H = Math.max(72, Math.ceil(ih / 12) * 12);
  const ev = DIAS.map(([d, , r], idx) => ({ d, r, bola: lt.bolas[idx], st: estadoProva(lt, d), t: lt.frioTs + Number(d) * 3600e3 }));
  const prox = ev.find((e) => e.bola && !e.st.provada), fora = ev.find((e) => e.bola && e.st.tirada && !e.st.provada);
  let arco = '<svg class="bwarco" viewBox="0 0 160 66" data-frio="' + lt.frioTs + '" data-h="' + H + '" aria-hidden="true"><path class="a0" d="M8 58Q80 -14 152 58"/><path class="a1" d="' + bwArcoD(bento.entra ? 0 : Math.min(1, ih / H)) + '"/>';
  for (const e of ev) {
    if (!e.bola) continue;
    const q = bwArcoPts(Math.min(1, Number(e.d) / H)).B;
    arco += '<circle class="mk' + (e.st.provada ? " ok" : e === prox ? " px" : "") + '" cx="' + q[0].toFixed(1) + '" cy="' + q[1].toFixed(1) + '" r="' + (e.st.provada ? 4.4 : 3.8) + '"/>';
  }
  const p0 = bwArcoPts(bento.entra ? 0 : Math.min(1, ih / H)).B;
  arco += '<g class="dot" transform="translate(' + p0[0].toFixed(1) + " " + p0[1].toFixed(1) + ')"><circle class="dg" r="9"/><circle class="dc" r="4.4"/></g></svg>';
  let nx = "Todas as provas feitas.";
  if (prox) { const tirar = prox.t - 2 * 3600e3, q = prox.st.tirada ? prox.t : tirar; nx = (prox.st.tirada ? "Provar " : "Tirar ") + prox.bola + " às " + hora(q) + ' · <b data-rel="' + q + '" data-relc="1">' + bwRel(q - agora) + "</b>"; }
  return '<article class="bw1 bwlote" data-lote="' + lt.id + '" tabindex="0" role="button" style="--lc:' + lt.linha + '" aria-label="' + esc(lt.rotulo + ", " + Math.floor(ih) + " horas no frio") + '">' + bwCab(rot, prox ? prox.d + " H" : "✓", lt.linha) +
    '<div class="bwbig"><span data-dh="' + lt.frioTs + '">' + rolar("lh:" + lt.id, String(Math.floor(ih))) + "</span><small>h</small></div>" +
    '<p class="bwsub">' + (fora ? "Fora do frio" : prox ? "No frio" : "Feitas") + ' · <span class="bwms" data-dms="' + lt.frioTs + '">' + odoHTML(hms(idade).split(":").slice(1).join(":")) + "</span></p>" + arco +
    '<div class="bwarcl"><span>' + esc(diaHora(lt.frioTs).replace(",", "")) + "</span><span>" + H + ' h</span></div><p class="bwnx">' + nx + "</p></article>";
}
function bwTocar(lts, agora) {
  let rot = "", tit = "", sub = "", cor = VERM, vivo = false, pct = 0, ta = "", tb = "", play = "", prev = "", next = "", k = "";
  const lbl = (tp, ref) => (tp === "massa" ? rotuloLote(ref) : tp === "pizza" ? "Pizza" : "Prova");
  if (timer) {
    const [tp, ref] = timer.id.split(":"), lt = tp === "massa" ? loteDe(ref) : null;
    vivo = !timer.acabou;
    cor = lt ? lt.linha : VERM;
    rot = timer.acabou ? "Acabou o tempo" : "A decorrer";
    tit = esc(timer.g || timer.rotulo);
    sub = esc(timer.k || lbl(tp, ref));
    const dur = timer.dur || 1, el = Math.min(dur, Math.max(0, dur - (timer.fim - agora)));
    pct = timer.acabou ? 100 : (el / dur) * 100;
    ta = '<span data-tel>' + mmss(el / 1000) + "</span>";
    tb = "<span>" + mmss(dur / 1000) + "</span>";
    play = 'data-w="timer"';
    k = timer.id;
    prev = timer.passo > 0 ? timer.passo - 1 : "";
    next = timer.passo + 1;
  } else {
    const meio = lts.find((x) => x.estado === "meio"), faz = lts.find((x) => x.estado === "fazer");
    const lt = meio || faz;
    if (!lt) return "";
    const fe = feitosDe(lt.id), total = ULTIMO + 1, px = [...Array(total).keys()].find((i) => !fe.has(String(i))), at = px === undefined ? ULTIMO : px;
    const p = passosMassa(lt.L, lt.nome, lt.g, lt.bolas)[at] || {};
    cor = lt.linha;
    rot = meio ? "A meio" : "A seguir";
    tit = esc(lt.rotulo);
    sub = meio ? "Passo " + (at + 1) + " · " + esc(p.leg || p.sec || "") : esc(lt.nome) + " · " + total + " passos";
    pct = (fe.size / total) * 100;
    ta = "<span>" + fe.size + "/" + total + "</span>";
    tb = "<span>" + (meio ? esc(p.g || "") : "por começar") + "</span>";
    play = attrsW({ tipo: "massa", id: lt.id });
    k = "massa:" + lt.id;
    prev = meio && at > 0 ? at - 1 : "";
    next = meio ? Math.min(at + 1, ULTIMO) : "";
  }
  let onda = "";
  for (let i = 0; i < 26; i++) onda += '<i style="--a:' + (0.35 + 0.65 * Math.abs(Math.sin(i * 1.7 + 0.6))).toFixed(2) + ";--d:" + (-((i * 137) % 1000) / 1000).toFixed(2) + 's"></i>';
  const bt = (cls, ico, rotulo, passo) => '<button type="button" class="' + cls + '" aria-label="' + rotulo + '"' + (passo === "" ? " disabled" : ' data-bw="passo" data-f="' + esc(k) + '" data-p="' + passo + '"') + ">" + ico + "</button>";
  return '<section class="bw2 bwtoc" style="--lc:' + cor + '"><div class="bwart' + (vivo ? " vivo" : "") + '" aria-hidden="true"><span class="bola"></span><span class="sq"></span></div><div class="bwti">' +
    bwCab(rot, '<span class="bwwave' + (vivo ? " vivo" : "") + '" aria-hidden="true">' + onda + "</span>", cor) + "<h3>" + tit + "</h3><p>" + sub + '</p><div class="bwprog"><i data-tbar style="width:' + pct.toFixed(1) + '%"></i></div><div class="bwtimes">' + ta + tb + "</div>" +
    '<div class="bwctl">' + bt("", BW_PREV, "Passo anterior", prev) + '<button type="button" class="play" aria-label="Abrir" ' + play + ">" + BW_PLAY + "</button>" + bt("", BW_NEXT, "Passo seguinte", next) + "</div></div></section>";
}
function bwAgenda(gs, agora) {
  const d = new Date(agora), hojeN = gs.filter((g) => new Date(g.ts).toDateString() === d.toDateString()).length;
  const lista = gs.slice(0, bento.agTudo ? 10 : 4);
  const rows = lista.map((g, i) => {
    const tarde = g.ts <= agora, dia = new Date(g.ts).toDateString() === d.toDateString();
    const txt = g.fase === "tirar" ? "Tirar " + juntarE(g.bolas) + " do frio" : "Provar " + juntarE(g.bolas);
    const cores = [...new Set(g.itens.map((e) => e.lt.linha))];
    const barra = cores.length > 1 ? "linear-gradient(" + cores.map((c, j) => c + " " + ((j * 100) / cores.length).toFixed(0) + "% " + (((j + 1) * 100) / cores.length).toFixed(0) + "%").join(",") + ")" : cores[0];
    const btn = g.fase === "tirar" ? '<button type="button" class="bwmini hjja" data-pares="' + esc(JSON.stringify(g.pares)) + '">Já tirei</button>' : '<button type="button" class="bwmini" ' + attrsW(g.w) + ">Começar</button>";
    return '<li style="--k:' + i + '"><time>' + (dia ? "" : "<small>" + cap(SEMANA[new Date(g.ts).getDay()]) + "</small>") + hora(g.ts) + '</time><i class="bwbar" style="background:' + barra + '"></i><span class="bwat"><b>' + esc(txt) + "</b><small>prova de " + esc(g.dias.join(" e ")) + (g.fase === "tirar" ? " às " + hora(g.provar) : "") + '</small></span><span class="bwad"><span class="bwpill' + (i === 0 ? " um" : "") + (tarde ? " tarde" : "") + '" data-rel="' + g.ts + '" data-relc="1">' + bwRel(g.ts - agora) + "</span>" + btn + "</span></li>";
  }).join("");
  return '<section class="bw2 bwag"><div class="bwdia">' + bwCab(esc(cap(bwFmtD.format(d).replace("-feira", ""))), "", VERM) + '<div class="bwdn">' + rolar("dia", String(d.getDate())) + '</div><div class="bwdt"><p class="bwdm">' + esc(cap(bwFmtM.format(d))) + '</p><p class="bwds">' + (hojeN ? hojeN + (hojeN === 1 ? " ação hoje" : " ações hoje") : gs.length ? "nada para hoje" : "sem provas marcadas") + "</p></div></div>" +
    '<div class="bwagl">' + (rows ? "<ul>" + rows + "</ul>" : '<p class="bwvazio">As horas aparecem quando um lote vai para o frio.</p>') + (gs.length > 4 ? '<button type="button" class="bwmais" data-bw="agenda">' + (bento.agTudo ? "Mostrar menos" : "Mais " + (gs.length - 4)) + "</button>" : "") + "</div></section>";
}
function bwProvas(frio, agora) {
  if (!frio.length) return "";
  let tot = 0, ok = 0, n = 0, rows = "";
  for (const lt of frio) {
    const ev = DIAS.map(([d, , r], idx) => ({ d, r, bola: lt.bolas[idx], st: estadoProva(lt, d), t: lt.frioTs + Number(d) * 3600e3 }));
    const prox = ev.find((e) => e.bola && !e.st.provada);
    let dots = "";
    lt.bolas.forEach((b, i) => {
      const e = ev[i] && ev[i].bola ? ev[i] : null;
      if (e) { tot++; if (e.st.provada) ok++; }
      dots += '<i class="pd' + (!e ? " res" : e.st.provada ? " ok" : e.st.tirada ? " fora" : e === prox ? " px" : "") + '" style="--k:' + n++ + '" title="' + esc(b + (e ? " · " + e.r + (e.st.provada ? " · provada" : e.st.tirada ? " · fora do frio" : "") : " · reserva")) + '"></i>';
    });
    let nx = "feitas";
    if (prox) { const q = prox.st.tirada ? prox.t : prox.t - 2 * 3600e3; nx = (prox.st.tirada ? "provar " : "tirar ") + prox.bola + ' · <span data-rel="' + q + '" data-relc="1">' + bwRel(q - agora) + "</span>"; }
    rows += '<div class="bwrow" data-lote="' + lt.id + '" role="button" tabindex="0" style="--lc:' + lt.linha + '" aria-label="' + esc(lt.rotulo + ": " + ev.filter((e) => e.bola && e.st.provada).length + " de " + ev.filter((e) => e.bola).length + " provas feitas") + '"><span class="bwrl"><i></i>' + esc(lt.L + (lt.multi ? "·" + lt.n : "")) + '</span><span class="bwdots">' + dots + '</span><span class="bwrn">' + nx + "</span></div>";
  }
  if (!bento.pv) { try { bento.pv = localStorage.getItem("compras.pv") || "pontos"; } catch (e) { bento.pv = "pontos"; } }
  const v = bento.pv === "linha" ? "linha" : "pontos", z = linhaT.zoom || (window.innerWidth < 560 ? 36 : 72);
  const seg = (rot, op) => '<span class="bwsegc" role="group" aria-label="' + rot + '"><i class="bwsegp"></i>' + op + "</span>";
  return '<section class="bw2 bwprov hjpap" data-pv="' + v + '">' +
    bwCab("Provas", seg("Vista", '<button type="button" data-bw="pv" data-v="pontos" aria-pressed="' + (v === "pontos") + '">Pontos</button><button type="button" data-bw="pv" data-v="linha" aria-pressed="' + (v === "linha") + '">Linha</button>'), VERM) +
    '<div class="bwbig md">' + rolar("prov", ok + "/" + tot) + "<small>provadas · " + (tot ? Math.round((ok / tot) * 100) : 0) + " %</small></div>" +
    '<div class="bwpv bwpv-p"><div class="bwrack">' + rows + '</div><p class="bwleg"><span><i class="pd ok"></i>provada</span><span><i class="pd fora"></i>fora do frio</span><span><i class="pd px"></i>a seguir</span><span><i class="pd"></i>por provar</span></p></div>' +
    '<div class="bwpv bwpv-l"><div class="bwlz">' + seg("Escala", '<button type="button" data-bw="zoom" data-z="36" aria-pressed="' + (z === 36) + '">36 h</button><button type="button" data-bw="zoom" data-z="72" aria-pressed="' + (z === 72) + '">3 dias</button>') + '<button type="button" class="bwmini" id="hjAgora">Agora</button></div>' +
    '<div class="hjcv"><canvas id="hjCv" aria-label="Linha do tempo das provas de todos os lotes" role="img"></canvas></div><p class="hjleg"><span><i class="lg1"></i>no frio</span><span><i class="lg2"></i>fora do frio</span><span><i class="lg3"></i>prova</span><span><i class="lg4"></i>dá para provar juntas</span></p></div></section>';
}
function bwCompras() {
  const tot = items.length, ok = items.filter((i) => i.feito).length;
  const lj = LOJAS.slice(1).map((l) => { const its = items.filter((i) => lojasDe(i).includes(l)); return { l, t: its.length, f: its.filter((i) => i.feito).length }; }).filter((x) => x.t).sort((a, b) => b.t - b.f - (a.t - a.f) || b.t - a.t).slice(0, 3);
  return '<section class="bw1 bwcomp" data-ir="lista" role="button" tabindex="0" aria-label="Compras: ' + ok + " de " + tot + ' no carrinho">' + bwCab("Compras", BW_SETA, "#E0563B") + '<div class="bwbig md">' + rolar("comp", ok + "/" + tot) + '</div><p class="bwsub">no carrinho</p>' +
    lj.map((x, i) => '<div class="bwbat" style="--k:' + i + '"><span>' + esc(x.l) + "</span><b>" + x.f + "/" + x.t + '</b><i><em style="--p:' + Math.round((x.f / x.t) * 100) + '%"></em></i></div>').join("") + "</section>";
}
function bwLoja() {
  const falta = items.filter((i) => !i.feito && naLoja(i, filtro)).length;
  return '<section class="bw1 bwfoco' + (loja.aberta ? " on" : "") + '">' + bwCab("Modo loja", "", "#FF6A5E") + '<span class="bwic">' + BW_CARRO + '</span><p class="bwft">' + (loja.aberta ? "Ligado" : "Desligado") + '</p><p class="bwfs">' + (falta ? falta + " por apanhar" : "Nada por apanhar") + (filtro !== "Todas" ? " · " + esc(filtro) : "") +
    '</p><button type="button" class="bwsw" role="switch" aria-checked="' + loja.aberta + '" aria-label="Modo loja" data-bw="loja"><i></i></button></section>';
}
function bwStock() {
  const comS = stock.filter((s) => qtdDe(s) > 0).length, esg = stock.filter((s) => s.unidade !== "un" && qtdDe(s) <= 0).length;
  const fs = mapaFarinhas().map((o) => ({ o, q: o.item ? qtdDe(o.item) : 0 })), topo = Math.max(10, ...fs.map((x) => x.q));
  const rows = fs.map(({ o, q }, i) => '<div class="bwbat' + (q * 1000 < 800 ? " baixo" : "") + '" style="--k:' + i + '"><span>' + esc(o.L + " · " + o.nome) + "</span><b>" + bwKg(q) + '</b><i><em style="--p:' + Math.round((q / topo) * 100) + '%"></em></i></div>').join("");
  return '<section class="bw1 bwstock" data-ir="stock" role="button" tabindex="0" aria-label="Stock: ' + comS + ' produtos">' + bwCab("Stock", esg ? '<span class="bwal">' + esg + (esg === 1 ? " esgotado" : " esgotados") + "</span>" : BW_SETA, "#6A9F55") +
    '<div class="bwbig md">' + rolar("stock", String(comS)) + '<small>produtos</small></div><p class="bwsub">farinhas dos testes</p>' + rows + "</section>";
}
function bwFeitas(agora) {
  const dias = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(agora - i * 864e5), iso = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
    dias.push({ d, n: feitas.filter((f) => f.data === iso).reduce((a, f) => a + (Number(f.vezes) || 1), 0), hoje: i === 0 });
  }
  const tot = dias.reduce((a, x) => a + x.n, 0), max = Math.max(4, ...dias.map((x) => x.n)), hoje = dias[6].n;
  return '<section class="bw1 bwfeitas" data-ir="pizzas" role="button" tabindex="0" aria-label="Pizzas feitas: ' + tot + ' esta semana">' + bwCab("Pizzas feitas", BW_SETA, "#C99A2E") + '<div class="bwbig md">' + rolar("feitas", String(tot)) + '</div><p class="bwsub">esta semana · ' + hoje + ' hoje</p><div class="bwbars">' +
    dias.map((x, k) => '<span class="bwb' + (x.hoje ? " hoje" : "") + '" style="--h:' + Math.max(x.n ? 8 : 0, Math.round((x.n / max) * 100)) + "%;--k:" + k + '"><i></i><small>' + BW_INI[x.d.getDay()] + "</small></span>").join("") + "</div></section>";
}
function renderBento(el, agora) {
  const lts = lotesTodos(), frio = lts.filter((x) => x.estado === "frio"), ativos = lts.filter((x) => x.estado === "frio" || x.estado === "meio");
  bento.entra = bento.entrou && !cvReduz.matches;
  bento.entrou = false;
  const gs = gruposAgenda(agendaLotes());
  const acao = proximaAcao(), heroLote = acao && (acao.tipo === "meio" || acao.tipo === "fazer") && acao.lt ? acao.lt.id : null;
  const tocar = acao && (acao.tipo === "timer" || heroLote) ? "" : bwTocar(lts, agora), emCurso = timer ? null : (lts.find((x) => x.estado === "meio") || {}).id;
  let h = '<div class="bw' + (bento.entra ? " entra" : "") + '">' + bwHero(acao, agora) + tocar + bwAgenda(gs, agora);
  h += ativos.filter((lt) => !(lt.estado === "meio" && (lt.id === heroLote || (tocar && lt.id === emCurso)))).map((lt) => bwLote(lt, agora)).join("");
  if (acao) h += '<button type="button" class="bw1 bwnovo" data-w="novolote"><span class="bwplus" aria-hidden="true">+</span><b>Novo lote</b><small>Receita própria, etiquetas seguidas</small></button>';
  h += bwProvas(frio, agora) + bwCompras() + bwLoja() + bwStock() + bwFeitas(agora) + "</div>";
  el.innerHTML = h;
  const grid = el.firstChild;
  [...grid.children].forEach((c, i) => c.style.setProperty("--n", i));
  desenharLinha();
  grid.querySelectorAll(".bwsegc").forEach((sg) => pilulaChips(sg, sg.closest(".bwlz") ? bento.pilZ : bento.pilV));
  requestAnimationFrame(() => requestAnimationFrame(() => {
    grid.querySelectorAll("[data-alvo]").forEach((o) => { const v = o.dataset.alvo; o.removeAttribute("data-alvo"); odoSet(o, v); });
    grid.querySelectorAll(".knob[data-rot]").forEach((k) => { k.style.transform = "rotate(" + k.dataset.rot + "deg)"; });
  }));
  if (bento.entra) { bwArcosEntrar(); bento.ate = Date.now() + 1400; setTimeout(() => grid.classList.remove("entra"), 1500); }
  bento.entra = false;
}
function tickBento(agora) {
  const r = $("#hjConteudo");
  if (!r) return;
  r.querySelectorAll("[data-dh]").forEach((el) => { const o = el.querySelector(".odo"); if (o && !o.dataset.alvo) { const v = String(Math.floor((agora - Number(el.dataset.dh)) / 3600e3)); odoSet(o, v); if (o.dataset.k) bento.vals[o.dataset.k] = v; } });
  r.querySelectorAll("[data-dms]").forEach((el) => { const o = el.querySelector(".odo"); if (o) odoSet(o, hms(agora - Number(el.dataset.dms)).split(":").slice(1).join(":")); });
  r.querySelectorAll(".bwanel[data-fim]").forEach((el) => { const ini = Number(el.dataset.ini), fim = Number(el.dataset.fim); bwAnelSet(el, fim > ini ? (fim - agora) / (fim - ini) : 0); });
  if (timer && timer.dur) {
    const el = Math.min(timer.dur, Math.max(0, timer.dur - (timer.fim - agora)));
    r.querySelectorAll("[data-tbar]").forEach((b) => { b.style.width = (timer.acabou ? 100 : (el / timer.dur) * 100).toFixed(1) + "%"; });
    r.querySelectorAll("[data-tel]").forEach((t) => { t.textContent = mmss(el / 1000); });
  }
}
function pilulaChips(row, mem, sel) {
  if (!row) return;
  let p = row.querySelector(":scope > .chpill, :scope > .bwsegp");
  if (!p) { p = document.createElement("i"); p.className = "chpill"; p.setAttribute("aria-hidden", "true"); row.insertBefore(p, row.firstChild); }
  const b = row.querySelector(sel || '[aria-pressed="true"]');
  if (!b || !b.offsetWidth) { p.style.opacity = "0"; row.classList.remove("compil"); return; }
  const x = b.offsetLeft, y = b.offsetTop, w = b.offsetWidth, hh = b.offsetHeight;
  const por = (px, pw) => { p.style.transform = "translate(" + px + "px," + y + "px)"; p.style.width = pw + "px"; p.style.height = hh + "px"; };
  if (!p.dataset.pos) {
    const ant = mem.x !== undefined && !cvReduz.matches;
    p.style.transition = "none";
    por(ant ? mem.x : x, ant ? mem.w : w);
    p.style.opacity = "1";
    void p.offsetWidth;
    p.style.transition = "";
    p.dataset.pos = "1";
  }
  p.style.opacity = "1";
  por(x, w);
  mem.x = x;
  mem.w = w;
  row.classList.add("compil");
}
function abrirLoteDe(el, id) {
  const r = el.getBoundingClientRect(), f = $("#folha");
  f.classList.add("flip");
  abrirLote(id);
  const box = f.querySelector(".flbox"), b = box.getBoundingClientRect();
  if (!cvReduz.matches && box.animate && b.width && r.width) {
    const a = box.animate([{ transformOrigin: "0 0", transform: "translate(" + (r.left - b.left).toFixed(1) + "px," + (r.top - b.top).toFixed(1) + "px) scale(" + (r.width / b.width).toFixed(3) + "," + (r.height / b.height).toFixed(3) + ")", opacity: 0.35 }, { transformOrigin: "0 0", transform: "none", opacity: 1 }], { duration: 460, easing: "cubic-bezier(.2,.85,.2,1)" });
    a.onfinish = a.oncancel = () => f.classList.remove("flip");
  } else f.classList.remove("flip");
}
function zoomLinha(z) {
  const de = linhaT.zoom || (window.innerWidth < 560 ? 36 : 72);
  if (de === z) return;
  const t0 = performance.now();
  const passo = (now) => {
    const k = Math.min(1, (now - t0) / 380), e = 1 - Math.pow(1 - k, 3);
    linhaT.zoom = de + (z - de) * e;
    desenharLinha();
    if (k < 1) requestAnimationFrame(passo); else { linhaT.zoom = z; desenharLinha(); }
  };
  if (cvReduz.matches) { linhaT.zoom = z; desenharLinha(); } else requestAnimationFrame(passo);
}
$("#pHoje").addEventListener("click", (ev) => {
  const t = ev.target;
  if (t.closest("[data-w], .hjja, #hjAgora")) return;
  const b = t.closest("[data-bw]");
  if (b) {
    const w = b.dataset.bw;
    if (w === "agenda") { bento.agTudo = !bento.agTudo; renderHoje(); }
    else if (w === "pv") {
      const v = b.dataset.v, sec = b.closest(".bwprov");
      bento.pv = v;
      guardar("compras.pv", v);
      b.parentElement.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", x === b));
      pilulaChips(b.parentElement, bento.pilV);
      sec.dataset.pv = v;
      if (v === "linha") { desenharLinha(); pilulaChips(sec.querySelector(".bwlz .bwsegc"), bento.pilZ); }
    }
    else if (w === "zoom") { const z = Number(b.dataset.z); b.parentElement.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", x === b)); pilulaChips(b.parentElement, bento.pilZ); zoomLinha(z); }
    else if (w === "loja") { b.setAttribute("aria-checked", "true"); b.closest(".bwfoco").classList.add("on"); setTimeout(abrirLoja, cvReduz.matches ? 0 : 260); }
    else if (w === "passo") {
      const [tp, ref] = b.dataset.f.split(":"), p = Number(b.dataset.p);
      abrirWiz(tp === "massa" ? { tipo: "massa", id: ref } : tp === "dia" ? { tipo: "dia", d: ref } : tp === "sessao" ? { tipo: "sessao", s: ref } : { tipo: "pizza", c: ref }, null, p);
    }
    return;
  }
  const l = t.closest("[data-lote]");
  if (l) { abrirLoteDe(l, l.dataset.lote); return; }
  const ir = t.closest("[data-ir]");
  if (ir) { mostrarTab(ir.dataset.ir); window.scrollTo(0, 0); return; }
  if (t.closest(".bwfoco")) { const s = $("#pHoje .bwsw"); if (s) s.click(); }
});
$("#pHoje").addEventListener("keydown", (ev) => {
  if (ev.key !== "Enter" && ev.key !== " ") return;
  const el = ev.target;
  if (!el.matches || !el.matches("[data-lote][role=button], [data-ir][role=button]")) return;
  ev.preventDefault();
  el.click();
});

/* ---- Água do lote novo: anel como um termóstato ---- */
const HD = { min: 55, max: 80, a0: 135, arco: 270, r: 86 };
function hdCor(v) {
  const st = [[55, [47, 179, 154]], [67, [240, 163, 58]], [80, [255, 90, 61]]];
  let i = 0;
  while (i < st.length - 2 && v > st[i + 1][0]) i++;
  const [a, ca] = st[i], [b, cb] = st[i + 1], u = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return "rgb(" + ca.map((c, k) => Math.round(c + (cb[k] - c) * u)).join(",") + ")";
}
const hdAng = (v) => HD.a0 + ((v - HD.min) / (HD.max - HD.min)) * HD.arco;
const hdPt = (ang, r) => { const a = (ang * Math.PI) / 180; return [110 + r * Math.cos(a), 110 + r * Math.sin(a)]; };
function hdArco(v) {
  const [x0, y0] = hdPt(HD.a0, HD.r), ang = hdAng(v), [x1, y1] = hdPt(ang, HD.r);
  return "M" + x0.toFixed(1) + " " + y0.toFixed(1) + "A" + HD.r + " " + HD.r + " 0 " + (ang - HD.a0 > 180 ? 1 : 0) + " 1 " + x1.toFixed(1) + " " + y1.toFixed(1);
}
function htmlDial(v) {
  let tk = "";
  for (let i = HD.min; i <= HD.max; i++) {
    const a = hdAng(i), [x1, y1] = hdPt(a, 98), [x2, y2] = hdPt(a, i % 5 === 0 ? 108 : 104);
    tk += '<line class="hdtk' + (i <= v ? " on" : "") + '" x1="' + x1.toFixed(1) + '" y1="' + y1.toFixed(1) + '" x2="' + x2.toFixed(1) + '" y2="' + y2.toFixed(1) + '"/>';
  }
  const [kx, ky] = hdPt(hdAng(v), HD.r), dif = Math.round(v - RECEITA_BASE.h);
  return '<div class="hdial" style="--hc:' + hdCor(v) + '"><div class="hdw" role="slider" tabindex="0" aria-label="Água" aria-valuemin="' + HD.min + '" aria-valuemax="' + HD.max + '" aria-valuenow="' + v + '" aria-valuetext="' + v + ' % de água"><span class="hdglow" aria-hidden="true"></span>' +
    '<svg viewBox="0 0 220 220" aria-hidden="true"><path class="hdtr" d="' + hdArco(HD.max) + '"/><path class="hdv" d="' + hdArco(v) + '"/>' + tk + '<circle class="hdk" r="10" cx="' + kx.toFixed(1) + '" cy="' + ky.toFixed(1) + '"/></svg>' +
    '<div class="hdc"><b class="hdn">' + rolar("hd", String(v)) + '</b><small>% de água</small><span class="hdd">' + (dif ? (dif > 0 ? "+" : "−") + Math.abs(dif) + " % que a base" : "Igual à base") + "</span></div></div></div>";
}
function hdMostrar(w, v, fim) {
  const nv = folha.novo;
  if (!nv) return;
  const d = w.closest(".hdial");
  d.style.setProperty("--hc", hdCor(v));
  w.setAttribute("aria-valuenow", v);
  w.setAttribute("aria-valuetext", v + " % de água");
  w.querySelector(".hdv").setAttribute("d", hdArco(v));
  const [kx, ky] = hdPt(hdAng(v), HD.r), k = w.querySelector(".hdk");
  k.setAttribute("cx", kx.toFixed(1));
  k.setAttribute("cy", ky.toFixed(1));
  w.querySelectorAll(".hdtk").forEach((t, i) => t.classList.toggle("on", HD.min + i <= v));
  const o = w.querySelector(".hdn .odo");
  if (o) { odoSet(o, String(v)); bento.vals.hd = String(v); }
  const dif = Math.round(v - RECEITA_BASE.h);
  w.querySelector(".hdd").textContent = dif ? (dif > 0 ? "+" : "−") + Math.abs(dif) + " % que a base" : "Igual à base";
  const g = gramasReceita({ ...nv.r, h: v }), rec = $("#folha .flrec");
  if (rec) rec.textContent = fmtG(g.far) + " de farinha · " + fmtG(g.agua) + " de água · " + fmtG(g.sal) + " de sal · " + fmtG(g.fer) + " de fermento";
  if (fim && nv.r.h !== v) { nv.r.h = v; renderFolhaNovo(); const nw = $("#folha .hdw"); if (nw && document.activeElement !== nw && fim === "tecla") nw.focus({ preventScroll: true }); }
}
function hdValor(w, ev) {
  const r = w.getBoundingClientRect(), s = r.width / 220, x = (ev.clientX - r.left) / s - 110, y = (ev.clientY - r.top) / s - 110;
  let a = (Math.atan2(y, x) * 180) / Math.PI;
  if (a < 0) a += 360;
  let rel = (a - HD.a0 + 360) % 360;
  if (rel > HD.arco) rel = rel < HD.arco + (360 - HD.arco) / 2 ? HD.arco : 0;
  return Math.round(HD.min + (rel / HD.arco) * (HD.max - HD.min));
}
const hdArr = { id: null, v: null };
$("#folha").addEventListener("pointerdown", (ev) => {
  const w = ev.target.closest && ev.target.closest(".hdw");
  if (!w || !folha.novo) return;
  ev.preventDefault();
  hdArr.id = ev.pointerId;
  try { w.setPointerCapture(ev.pointerId); } catch (e) {}
  w.classList.add("arr");
  hdArr.v = hdValor(w, ev);
  hdMostrar(w, hdArr.v);
});
$("#folha").addEventListener("pointermove", (ev) => {
  if (hdArr.id !== ev.pointerId) return;
  const w = $("#folha .hdw");
  if (!w) return;
  const v = hdValor(w, ev);
  if (v !== hdArr.v) { hdArr.v = v; hdMostrar(w, v); try { if (navigator.vibrate && v % 5 === 0) navigator.vibrate(4); } catch (e) {} }
});
const hdSolta = (ev) => {
  if (hdArr.id !== ev.pointerId) return;
  hdArr.id = null;
  const w = $("#folha .hdw");
  if (w) { w.classList.remove("arr"); hdMostrar(w, hdArr.v, "arrasto"); }
};
$("#folha").addEventListener("pointerup", hdSolta);
$("#folha").addEventListener("pointercancel", hdSolta);
$("#folha").addEventListener("keydown", (ev) => {
  const w = ev.target.closest && ev.target.closest(".hdw");
  if (!w || !folha.novo) return;
  const v = folha.novo.r.h, m = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 5, PageDown: -5 };
  let nv = null;
  if (ev.key in m) nv = v + m[ev.key];
  else if (ev.key === "Home") nv = HD.min;
  else if (ev.key === "End") nv = HD.max;
  if (nv === null) return;
  ev.preventDefault();
  hdMostrar(w, Math.max(HD.min, Math.min(HD.max, nv)), "tecla");
});

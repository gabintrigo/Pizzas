/* ---------- Lotes: várias massas e vários lotes da mesma massa ---------- */
const RECEITA_BASE = { bolas: 4, peso: 160, h: 62, sal: 2.75, fer: 0.5 };
const COR_MASSA = { A: CARTAS[0], B: CARTAS[2], C: CARTAS[4], D: CARTAS[3] };
const COR_LINHA = { A: "#E0563B", B: "#6A9F55", C: "#3F86BD", D: "#C99A2E" };
const loteId = (L, n) => "massa-" + L + (n > 1 ? "-" + n : "");
function lerLoteId(id) { const m = /^massa-([A-Z])(?:-(\d+))?$/.exec(String(id || "")); return m ? { L: m[1], n: m[2] ? Number(m[2]) : 1 } : null; }
function receitaDe(p) {
  const r = { ...RECEITA_BASE }, x = (p && p.receita) || {};
  for (const k in r) { const v = num(x[k]); if (Number.isFinite(v) && v > 0) r[k] = v; }
  r.bolas = Math.max(1, Math.min(12, Math.round(r.bolas)));
  return r;
}
function gramasReceita(r) {
  const far = Math.max(50, Math.round((((r.bolas * r.peso) / (1 + r.h / 100 + r.sal / 100 + r.fer / 100)) * 1.033) / 5) * 5);
  const meio = (v) => Math.max(0.5, Math.round(v * 2) / 2);
  return { far, agua: Math.round((far * r.h) / 100), sal: meio((far * r.sal) / 100), fer: meio((far * r.fer) / 100), peso: r.peso, bolas: r.bolas };
}
const receitaIgual = (r) => Object.keys(RECEITA_BASE).every((k) => Math.abs(r[k] - RECEITA_BASE[k]) < 1e-9);
function lotesTodos() {
  const out = [];
  for (const o of mapaFarinhas()) {
    const ids = new Set(["massa-" + o.L]);
    for (const k of Object.keys(passos)) { const x = lerLoteId(k); if (x && x.L === o.L) ids.add(k); }
    const ls = [...ids].map((id) => ({ id, ...lerLoteId(id) })).sort((a, b) => a.n - b.n);
    let off = 0;
    for (const x of ls) {
      const p = passos[x.id] || {}, r = receitaDe(p), g = gramasReceita(r);
      const bolas = Array.from({ length: r.bolas }, (_, i) => o.L + (off + i + 1));
      off += r.bolas;
      const fe = feitosDe(x.id), ts = num(p.frioTs);
      const estado = p.arquivado ? "arquivado" : ts > 0 && fe.has(String(ULTIMO)) ? "frio" : fe.size ? "meio" : "fazer";
      out.push({ id: x.id, L: o.L, n: x.n, nome: o.nome, item: o.item, p, r, g, bolas, frioTs: ts > 0 ? ts : 0, estado, multi: ls.length > 1, cor: COR_MASSA[o.L] || CARTAS[1], linha: COR_LINHA[o.L] || "#E0563B" });
    }
  }
  for (const x of out) x.rotulo = "Massa " + x.L + (x.multi ? " · lote " + x.n : "");
  return out;
}
const loteDe = (id) => lotesTodos().find((x) => x.id === id) || null;
const rotuloLote = (id) => { const lt = loteDe(id); return lt ? lt.rotulo : "Massa"; };
function criarLote(L, receita, nota) {
  if (!db || soLeitura) return null;
  const o = mapaFarinhas().find((x) => x.L === L);
  if (!o) return null;
  const l1 = passos["massa-" + L];
  let n = Math.max(1, ...lotesTodos().filter((x) => x.L === L).map((x) => x.n)) + 1;
  if (!feitosDe("massa-" + L).size && !(l1 && num(l1.frioTs) > 0)) n = 1;
  const id = loteId(L, n), atual = passos[id] || {};
  gravarPasso(id, { ...atual, n, nota: nota || "", receita, criado: Date.now(), feitos: Array.isArray(atual.feitos) ? atual.feitos : [], farinhaId: atual.farinhaId || (o.item ? o.item.id : null), farinhaNome: atual.farinhaNome || o.nome });
  return id;
}
function marcarProva(id, d, campo, on) {
  if (!db || soLeitura) return;
  const p = passos[id] || {}, pv = { ...((p.provas || {})[d] || {}) };
  pv[campo] = on ? Date.now() : null;
  if (campo === "provada" && on && !(num(pv.tirada) > 0)) pv.tirada = pv.provada;
  if (campo === "tirada" && !on) pv.provada = null;
  gravarPasso(id, { ...p, provas: { ...(p.provas || {}), [d]: pv } });
}
let chavesDiaM = null;
const todasChavesDia = () => chavesDiaM || (chavesDiaM = chavesDia());
function docsDeProva(lt, d) {
  const out = [], cod = lt.L + lt.n + "h" + d;
  if (lt.n === 1) out.push("prova-" + d);
  for (const k of Object.keys(passos)) if (k.startsWith("sessao-") && k.slice(7).split("-").includes(cod)) out.push(k);
  return out;
}
function estadoProva(lt, d) {
  const pv = (lt.p.provas || {})[d] || {};
  let tirada = num(pv.tirada) > 0 ? num(pv.tirada) : 0, provada = num(pv.provada) > 0 ? num(pv.provada) : 0;
  for (const docId of docsDeProva(lt, d)) {
    const doc = passos[docId] || {}, fe = feitosDe(docId), tp = doc.tempos || {};
    if (!tirada && fe.has("frio.0")) tirada = num(tp["frio.0"]) || 1;
    if (!provada && (doc.feitaId || (fe.size && todasChavesDia().every((k) => fe.has(k))))) provada = num(tp["provar.3"]) || 1;
  }
  return { tirada, provada };
}
function agendaLotes() {
  const ev = [];
  for (const lt of lotesTodos()) {
    if (lt.estado !== "frio") continue;
    DIAS.forEach(([d, , rot], idx) => {
      const bola = lt.bolas[idx];
      if (!bola) return;
      const st = estadoProva(lt, d);
      if (st.provada) return;
      const tirar = lt.frioTs + (Number(d) - 2) * 3600e3, provar = lt.frioTs + Number(d) * 3600e3;
      ev.push({ lt, d, rot, bola, tirar, provar, tirada: st.tirada, fase: st.tirada ? "provar" : "tirar", ts: st.tirada ? provar : tirar });
    });
  }
  return ev.sort((a, b) => a.ts - b.ts || a.lt.L.localeCompare(b.lt.L) || a.lt.n - b.lt.n);
}
const chaveSessao = (pares) => pares.map((p) => { const x = lerLoteId(p.id); return x.L + x.n + "h" + p.d; }).sort().join("-");
function paresDaSessao(s) {
  return String(s || "").split("-").map((c) => { const m = /^([A-Z])(\d+)h(\d+)$/.exec(c); return m ? { id: loteId(m[1], Number(m[2])), d: m[3] } : null; }).filter(Boolean);
}
function gruposAgenda(ev) {
  const gs = [];
  for (const e of ev) {
    const g = gs.find((x) => x.fase === e.fase && Math.abs(x.ts - e.ts) <= 90 * 60e3 && !x.itens.some((y) => y.lt.id === e.lt.id));
    if (g) { g.itens.push(e); g.ts = Math.min(g.ts, e.ts); } else gs.push({ fase: e.fase, ts: e.ts, itens: [e] });
  }
  for (const g of gs) {
    g.bolas = g.itens.map((e) => e.bola);
    g.pares = g.itens.map((e) => ({ id: e.lt.id, d: e.d }));
    g.provar = Math.min(...g.itens.map((e) => e.provar));
    const legado = g.itens.every((e) => e.lt.n === 1) && new Set(g.itens.map((e) => e.d)).size === 1 && g.itens.length === mapaFarinhas().length;
    g.w = legado ? { tipo: "dia", d: g.itens[0].d } : { tipo: "sessao", s: chaveSessao(g.pares) };
    g.dias = [...new Set(g.itens.map((e) => e.rot))];
  }
  return gs.sort((a, b) => a.ts - b.ts);
}
const attrsW = (w) => 'data-w="' + w.tipo + '"' + (w.tipo === "dia" ? ' data-d="' + w.d + '"' : w.tipo === "sessao" ? ' data-s="' + esc(w.s) + '"' : w.tipo === "massa" ? ' data-id="' + esc(w.id) + '"' : "");

/* ---- Provas: as mesmas pizzas do teste, para qualquer conjunto de bolas ---- */
function fluxoProva(pares, docId, k) {
  const lts = lotesTodos(), i = infoDia();
  const itens = pares.map((pr) => { const lt = lts.find((x) => x.id === pr.id), idx = DIAS.findIndex((x) => x[0] === pr.d); return lt && idx >= 0 ? { lt, d: pr.d, bola: lt.bolas[idx] || lt.L + "?" } : null; }).filter(Boolean);
  if (!itens.length) return null;
  const bolas = itens.map((x) => x.bola), n = bolas.length;
  const tirar = itens.filter((x) => x.lt.frioTs).map((x) => x.bola + " às " + hora(x.lt.frioTs + (Number(x.d) - 2) * 3600e3));
  const sec = passosDia(bolas, i, tirar), ps = [], chaves = [];
  for (const [t, titulo] of TAREFAS_DIA) sec[t].forEach((p, j) => { ps.push({ ...p, sec: titulo }); chaves.push(t + "." + j); });
  const tom = tomatePara(i.m * n), sal = Math.max(1, Math.round(tom * 0.012)), sem = stock.find((s) => /semola/.test(norm(s.nome)));
  const nm = (s) => (s ? " · " + esc(s) : "");
  return {
    k, titulo: juntarE(bolas), docId, chaves, passos: ps,
    preparar: [
      { t: "Bolas <b>" + juntarE(bolas) + "</b>, no frigorífico" },
      { t: "<b>" + tom + " g</b> de tomate e <b>" + sal + " g</b> de sal" + nm(i.molho), s: estadoStock(i.item("molho"), tom / 1000) },
      { t: "<b>" + i.q * n + " g</b> de mozzarella" + nm(i.queijo), s: estadoStock(i.item("queijo"), (i.q * n) / 1000) },
      { t: "<b>" + i.p * n + " g</b> de pepperoni" + nm(i.pep), s: estadoStock(i.item("pepperoni"), (i.p * n) / 1000) },
      { t: "Sêmola para polvilhar", s: estadoStock(sem, 0.05) },
      { t: "Volt 2, pá, raspa, varinha e balança" },
      { t: n + " taças, cortador de pizza e uma caixa para a prova dos 20 minutos" }
    ],
    resumo: () => resumoProva(pares, docId, n, k)
  };
}
function fluxoDia(d) {
  const mf = mapaFarinhas();
  if (!mf.length) return null;
  return fluxoProva(mf.map((o) => ({ id: "massa-" + o.L, d })), "prova-" + d, "Pizzas do teste · " + d + " h");
}
function fluxoSessao(s) {
  const pares = paresDaSessao(s);
  if (!pares.length) return null;
  return fluxoProva(pares, "sessao-" + s, "Prova · " + [...new Set(pares.map((p) => p.d + " h"))].join(" e "));
}
function resumoProva(pares, docId, n, k) {
  const lts = lotesTodos(), bolas = pares.map((pr) => { const lt = lts.find((x) => x.id === pr.id), idx = DIAS.findIndex((x) => x[0] === pr.d); return lt ? lt.bolas[idx] : ""; }).filter(Boolean);
  const lista = juntarE(bolas), p = passos[docId] || {}, feita = p.feitaId && feitas.some((f) => f.id === p.feitaId);
  const ids = new Set(pares.map((x) => x.id));
  const prox = gruposAgenda(agendaLotes().filter((e) => ids.has(e.lt.id) && !pares.some((x) => x.id === e.lt.id && x.d === e.d)))[0];
  const proxTxt = prox ? '<h4 class="rh">Próxima prova · ' + prox.dias.join(" e ") + ", " + esc(SEMANA[new Date(prox.provar).getDay()]) + "</h4>" +
    '<p class="ptxt">' + (prox.fase === "tirar" ? "Tira do frio " + esc(juntarE(prox.bolas)) + " às " + hora(prox.ts) : "Prova " + esc(juntarE(prox.bolas)) + " às " + hora(prox.ts)) + ".</p>" : "";
  const podeDescontar = cartoesAtuais.some((x) => x.id === "massas") && !soLeitura && db;
  return '<div class="rok"><span class="rcheck">✓</span><h3>' + esc(k) + '</h3><p class="ptxt">' + esc(lista) + "</p></div>" +
    '<div class="rbloco">' + (feita ? '<p class="okmsg">✓ As ' + n + " pizzas já saíram do stock.</p>" : podeDescontar ? '<button type="button" class="btn fizdia" data-doc="' + esc(docId) + '" data-k="' + n + '">Descontar as ' + n + " pizzas do stock</button>" : "") + "</div>" +
    '<h4 class="rh">Agora</h4><p class="ptxt">Regista as notas de ' + esc(lista) + " no Laboratório: à saída e aos 20 minutos.</p>" + proxTxt + btnRecomecar(docId);
}
async function fazerProva(docId, k) {
  const id = await fazer("massas", k);
  if (id) gravarPasso(docId, { ...(passos[docId] || {}), feitaId: id });
  else renderPizzas();
}

/* ---- A massa de um lote, com a receita desse lote ---- */
function passosMassa(L, F, g, bolas) {
  g = g || gramasReceita(RECEITA_BASE);
  bolas = bolas || [1, 2, 3, 4].map((k) => L + k);
  const nb = bolas.length, lista = juntarE(bolas);
  return [
    { sec: "Pesar", g: fmtG(g.far), leg: "Farinha", il: () => ilPesarFarinha(L, fmtG(g.far)), t: "Pesa <b>" + fmtG(g.far) + "</b> de farinha " + esc(F) + "." },
    { sec: "Pesar", g: fmtG(g.agua), leg: "Água fria", il: () => ilAgua(fmtG(g.agua)), t: "Pesa <b>" + fmtG(g.agua) + "</b> de água fria, do frigorífico." },
    { sec: "Pesar", g: fmtG(g.sal) + " + " + fmtG(g.fer), leg: "Sal · fermento fresco", il: () => ilSalFermento(fmtG(g.sal), fmtG(g.fer)), t: "Pesa <b>" + fmtG(g.sal) + "</b> de sal e <b>" + fmtG(g.fer) + "</b> de fermento fresco, em taças separadas. O sal não pode tocar no fermento." },
    { sec: "Amassar", tit: "Dissolver", leg: "Fermento na água", il: ilDissolver, t: "Na taça da batedeira, desfaz o fermento na água com uma colher, até não haver grumos." },
    { sec: "Amassar", g: "2 min", leg: "Velocidade mínima", timer: 120, il: () => ilBatedeira("mín · 2 min", false), t: "Junta a farinha. Com o gancho na velocidade mínima, mistura <b>2 minutos</b>, até não haver farinha seca." },
    { sec: "Amassar", g: "8 min", leg: "Velocidade 1", timer: 480, il: () => ilBatedeira("vel. 1 · 8 min", true), t: "Junta o sal. Amassa <b>8 minutos</b> na velocidade 1, até a massa descolar da taça e ficar lisa. Usa o mesmo tempo em todas as massas." },
    { sec: "Descansar", g: "20 min", leg: "Taça tapada", timer: 1200, il: ilDescansar, t: "Tapa a taça e deixa descansar <b>20 minutos</b>." },
    { sec: "Dividir e bolear", g: nb + " × " + fmtG(g.peso), leg: "Pesados na balança", il: () => ilDividir(nb + " × " + fmtG(g.peso), fmtG(g.peso)), t: "Divide em <b>" + nb + " pedaços de " + fmtG(g.peso) + "</b>, pesados na balança. O que sobrar fica de fora." },
    { sec: "Dividir e bolear", tit: "Bolear", leg: "Liso por cima", il: ilBolear, t: "Boleia cada pedaço: dobra as pontas para o centro, vira e roda na bancada até ficar liso por cima." },
    { sec: "Guardar", g: nb > 4 ? bolas[0] + " a " + bolas[nb - 1] : bolas.join(" · "), leg: "Caixas com etiqueta", il: () => ilCaixas(L, bolas), t: "Põe cada bola numa caixa com tampa, untada com um fio de azeite. Etiqueta <b>" + lista + "</b>." },
    { sec: "Guardar", g: "Para o frio", leg: "Frigorífico · 4 °C", il: () => ilFrio(L, bolas), t: "Leva as " + nb + " caixas para o frigorífico. Ao concluíres, a hora fica guardada para contar as 24, 48 e 72 horas." }
  ];
}
function fluxoMassa(id) {
  const lt = loteDe(id);
  if (!lt) return null;
  const g = lt.g, ps = passosMassa(lt.L, lt.nome, g, lt.bolas), fer = stock.find((s) => /fermento/.test(norm(s.nome)) && s.unidade === "kg");
  return {
    k: lt.rotulo, titulo: lt.nome + (lt.p.nota ? " · " + lt.p.nota : ""), docId: id, chaves: ps.map((_, i) => String(i)), passos: ps,
    preparar: [
      { t: "<b>" + fmtG(g.far) + "</b> de farinha " + esc(lt.nome), s: estadoStock(lt.item, g.far / 1000) },
      { t: "<b>" + fmtG(g.agua) + "</b> de água fria, do frigorífico" },
      { t: "<b>" + fmtG(g.sal) + "</b> de sal fino" },
      { t: "<b>" + fmtG(g.fer) + "</b> de fermento fresco", s: estadoStock(fer, g.fer / 1000) },
      { t: "Batedeira com gancho" },
      { t: "Balança, de preferência de 0,1 g para o fermento" },
      { t: lt.bolas.length + " caixas com tampa e um fio de azeite" },
      { t: "Etiquetas, marcador e raspa" }
    ],
    resumo: () => resumoMassa(id)
  };
}
function resumoMassa(id) {
  const p = passos[id] || {}, ts = num(p.frioTs), lt = loteDe(id);
  if (!lt) return "";
  if (!(ts > 0)) return '<div class="rok"><span class="rcheck aviso">!</span><h3>Falta concluir</h3><p class="ptxt">Volta ao último passo e carrega em Concluir, para a massa ficar registada no frio.</p></div>';
  const usados = (Array.isArray(p.usados) ? p.usados : []).map((u) => {
    const s = stock.find((x) => x.id === u.id), nome = u.id === p.farinhaId ? "farinha " + lt.nome : s && /fermento/.test(norm(s.nome)) ? "fermento" : s && /^sal\b/.test(norm(s.nome)) ? "sal" : s ? s.nome : "";
    return fmtQ(num(u.kg), "kg") + " de " + nome;
  });
  const provas = DIAS.map(([d, , rot], idx) => (lt.bolas[idx] ? "<li><b>" + rot + "</b><span>" + esc(diaHora(ts + Number(d) * 3600e3)) + "</span><small>tira " + lt.bolas[idx] + " às " + hora(ts + (Number(d) - 2) * 3600e3) + "</small></li>" : "")).join("");
  const res = lt.bolas.slice(DIAS.length), g = lt.g;
  return '<div class="rok"><span class="rcheck">✓</span><h3>' + esc(lt.rotulo) + ' no frio</h3><p class="ptxt">' + esc(lt.nome + (p.nota ? " · " + p.nota : "")) + "</p></div>" +
    '<label class="rhora">Foi para o frio às<input type="time" class="hfrio" data-doc="' + id + '" value="' + hora(ts) + '"' + (soLeitura ? " disabled" : "") + "></label>" +
    '<h4 class="rh">Provas</h4><ul class="rprov">' + provas + "</ul>" + (res.length ? '<p class="ptxt">' + (res.length > 1 ? "As bolas " + juntarE(res) + " ficam" : "A bola " + res[0] + " fica") + " de reserva.</p>" : "") +
    (usados.length ? '<h4 class="rh">Saiu do stock</h4><p class="ptxt">' + esc(juntarE(usados)) + ".</p>" : "") +
    '<h4 class="rh">Receita usada</h4><p class="ptxt">' + fmtG(g.far) + " de farinha · " + fmtG(g.agua) + " de água · " + fmtG(g.sal) + " de sal · " + fmtG(g.fer) + " de fermento · 2 + 8 minutos a amassar · 20 minutos de descanso · " + g.bolas + " bolas de " + fmtG(g.peso) + ".</p>" +
    btnRecomecar(id);
}
function meterNoFrio(id, corpo) {
  corpo.frioTs = num(corpo.frioTs) > 0 ? corpo.frioTs : Date.now();
  if (corpo.descontado) return corpo;
  const g = gramasReceita(receitaDe(corpo)), usados = [], partes = [];
  const far = stock.find((s) => s.id === corpo.farinhaId && s.unidade !== "un");
  if (far) { usados.push({ id: far.id, kg: g.far / 1000 }); partes.push(fmtG(g.far) + " de farinha"); }
  const fer = stock.find((s) => /fermento/.test(norm(s.nome)) && s.unidade === "kg" && qtdDe(s) > 0);
  if (fer) { usados.push({ id: fer.id, kg: g.fer / 1000 }); partes.push(fmtG(g.fer) + " de fermento"); }
  const sal = stock.find((s) => /^sal\b/.test(norm(s.nome)) && s.unidade === "kg" && qtdDe(s) > 0);
  if (sal) { usados.push({ id: sal.id, kg: g.sal / 1000 }); partes.push(fmtG(g.sal) + " de sal"); }
  for (const u of usados) { const s = stock.find((x) => x.id === u.id); if (s) definirQtd(u.id, qtdDe(s) - u.kg); }
  corpo.descontado = true;
  corpo.usados = usados;
  aviso(rotuloLote(id) + " no frio." + (partes.length ? " Saíram do stock " + juntarE(partes) + "." : ""), null);
  return corpo;
}

/* ---- O que vem a seguir (cartão «A seguir» e página Hoje) ---- */
function proximaAcao() {
  const agora = Date.now();
  if (timer && !wiz) {
    const [tp, ref] = timer.id.split(":");
    return { tipo: "timer", k: "Temporizador", tit: timer.rotulo, sub: timer.acabou ? "Já está!" : "Faltam <b data-tmv>" + mmss((timer.fim - agora) / 1000) + "</b>", btn: "Abrir", attrs: 'data-w="timer"', ts: timer.fim, acabou: timer.acabou, ref, tp };
  }
  const lts = lotesTodos().filter((x) => x.estado !== "arquivado"), g = gruposAgenda(agendaLotes())[0];
  const meio = lts.find((x) => x.estado === "meio"), porFazer = lts.filter((x) => x.estado === "fazer");
  const deGrupo = () => {
    const dia = new Date(g.ts).toDateString() === new Date(agora).toDateString(), tarde = g.ts <= agora;
    const tit = g.fase === "tirar" ? "Tirar " + juntarE(g.bolas) + " do frio" : "Provar " + juntarE(g.bolas);
    return { tipo: g.fase, g, k: (tarde ? (agora - g.ts > 30 * 60e3 ? "Em atraso" : "Agora") + " · prova de " + g.dias.join(" e ") : "A seguir · " + (dia ? "hoje" : cap(SEMANA[new Date(g.ts).getDay()]))), tit,
      sub: (tarde ? "desde as " : "às ") + "<b>" + hora(g.ts) + "</b> · " + relTempo(g.ts - agora), btn: "Ver os passos", attrs: attrsW(g.w), ts: g.ts };
  };
  if (g && (g.ts - agora < 3 * 3600e3 || (!meio && !porFazer.length))) return deGrupo();
  if (meio) {
    const fe = feitosDe(meio.id), px = [...Array(ULTIMO + 1).keys()].find((i) => !fe.has(String(i)));
    return { tipo: "meio", lt: meio, k: "A meio", tit: meio.rotulo, sub: esc(meio.nome) + " · vais no passo " + ((px === undefined ? ULTIMO : px) + 1) + " de " + (ULTIMO + 1), btn: "Continuar", attrs: attrsW({ tipo: "massa", id: meio.id }) };
  }
  if (porFazer.length) {
    const o = porFazer[0];
    return { tipo: "fazer", lt: o, k: "A seguir", tit: "Fazer a " + o.rotulo.replace("Massa", "massa"), sub: esc(o.nome) + (porFazer.length > 1 ? " · faltam " + porFazer.length + " massas" : " · é a última"), btn: "Começar", attrs: attrsW({ tipo: "massa", id: o.id }) };
  }
  if (g) return deGrupo();
  if (lts.some((x) => x.estado === "frio")) return { tipo: "fim", k: "Teste concluído", tit: "As provas estão feitas", sub: "Compara as notas no Laboratório.", btn: "", attrs: "" };
  return null;
}
function relTempo(ms) {
  if (ms >= 0) return falta(ms);
  const m = Math.round(-ms / 60000);
  if (m < 1) return "agora";
  if (m < 60) return "há " + m + " min";
  const h = Math.floor(m / 60), r = m % 60;
  return h < 24 ? "há " + h + " h" + (h < 6 && r ? " " + r + " min" : "") : "há " + Math.round(h / 24) + (Math.round(h / 24) === 1 ? " dia" : " dias");
}
function htmlProxima() {
  const a = proximaAcao();
  if (!a) return "";
  return '<div class="prox" role="status">' + PDEC + '<p class="pk">' + esc(a.k) + "</p><h3>" + esc(a.tit) + '</h3><p class="ps">' + a.sub + "</p>" + (a.btn ? '<button type="button" class="btn pxb" ' + a.attrs + ">" + esc(a.btn) + "</button>" : "") + "</div>";
}
function proxProvaTxt(lt) {
  const ev = agendaLotes().find((e) => e.lt.id === lt.id);
  if (!ev) return "provas feitas";
  return "prova de " + ev.rot + " " + diaHora(ev.provar);
}

/* ---------- Página Hoje ---------- */
const ODO_COL = "9 0 1 2 3 4 5 6 7 8 9 0".split(" ").map((c) => "<span>" + c + "</span>").join("");
function hms(ms) { const s = Math.max(0, Math.floor(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60; return h + ":" + String(m).padStart(2, "0") + ":" + String(x).padStart(2, "0"); }
function odoCels(str) {
  let n = 0, h = "";
  for (const ch of str) {
    if (ch === ":") { n++; h += '<span class="ods' + (n >= 2 ? " pq" : "") + '">:</span>'; continue; }
    h += '<span class="od' + (n >= 2 ? " pq" : "") + '"><span class="odc" style="--i:' + (Number(ch) + 1) + '">' + ODO_COL + "</span></span>";
  }
  return h;
}
const odoHTML = (str, attrs) => '<span class="odo" ' + (attrs || "") + ' data-v="' + str + '" aria-hidden="true">' + odoCels(str) + "</span>";
function odoSet(el, str) {
  const v = el.dataset.v;
  if (v === str) return;
  el.dataset.v = str;
  if (!v || v.length !== str.length || cvReduz.matches || document.hidden || v.replace(/\d/g, "") !== str.replace(/\d/g, "")) { el.innerHTML = el.classList.contains("rol") ? rolCels(str) : odoCels(str); return; }
  const cols = el.querySelectorAll(".odc");
  let k = 0;
  for (let i = 0; i < str.length; i++) {
    if (!/\d/.test(str[i])) continue;
    const col = cols[k++], a = Number(v[i]), b = Number(str[i]);
    if (!col || a === b) continue;
    const atual = Number(col.style.getPropertyValue("--i"));
    if (atual === 11 || atual === 0) { col.style.transition = "none"; col.style.setProperty("--i", atual === 11 ? 1 : 10); void col.offsetWidth; col.style.transition = ""; }
    const alvo = a === 9 && b === 0 ? 11 : a === 0 && b === 9 ? 0 : b + 1;
    col.style.setProperty("--i", alvo);
    if (alvo === 11 || alvo === 0) col.addEventListener("transitionend", () => { col.style.transition = "none"; col.style.setProperty("--i", alvo === 11 ? 1 : 10); void col.offsetWidth; col.style.transition = ""; }, { once: true });
  }
}
function dataHoje() {
  const d = new Date(), s = new Intl.DateTimeFormat("pt-PT", { weekday: "long", day: "numeric", month: "long" }).format(d).replace("-feira", "");
  return cap(s);
}
const linhaT = { off: 0, arr: null, ro: null };
let hjRaf = 0;
function renderHoje() {
  if (hjRaf) return;
  const falta = bento.ate - Date.now();
  if (falta > 0 && tab === "hoje") { if (!bento.adiado) bento.adiado = setTimeout(() => { bento.adiado = 0; renderHoje(); }, falta + 30); return; }
  hjRaf = requestAnimationFrame(() => { hjRaf = 0; renderHojeJa(); });
}
function renderHojeJa() {
  const el = $("#hjConteudo");
  if (!el) return;
  const agora = Date.now(), frio = lotesTodos().filter((x) => x.estado === "frio");
  $("#hjData").textContent = dataHoje();
  rolTexto($("#hjCont"), String(frio.length));
  $("#hjContTx").textContent = frio.length === 1 ? "lote no frio" : "lotes no frio";
  $("#nHoje").textContent = frio.length ? String(frio.length) : "";
  if (tab !== "hoje") return;
  if (!db) { el.innerHTML = '<p class="msg">A fermentação guarda-se no Claude. Abre esta página na app do Claude.</p>'; return; }
  if (!sCarregado && !stock.length) { el.innerHTML = '<p class="msg">A abrir…</p>'; return; }
  renderBento(el, agora);
  if (folha.id && !$("#folha").hidden) renderFolhaLote();
}
let hjMin = 0;
function tickHoje() {
  if (tab !== "hoje" || document.hidden || !$("#hjConteudo")) return;
  const agora = Date.now();
  let refazer = false;
  document.querySelectorAll("#hjConteudo [data-desde]").forEach((el) => odoSet(el, hms(agora - Number(el.dataset.desde))));
  document.querySelectorAll("#hjConteudo [data-ate]").forEach((el) => { const ms = Number(el.dataset.ate) - agora; if (ms <= 0) refazer = true; else odoSet(el, hmsC(ms)); });
  if (refazer) { renderHoje(); return; }
  tickBento(agora);
  if (agora - hjMin > 20000) {
    hjMin = agora;
    document.querySelectorAll("#hjConteudo [data-rel]").forEach((el) => { el.textContent = (el.dataset.relc ? bwRel : relTempo)(Number(el.dataset.rel) - agora); });
    bwArcos(agora);
    desenharLinha();
  }
}
setInterval(tickHoje, 1000);
document.addEventListener("visibilitychange", () => { if (!document.hidden && tab === "hoje") renderHoje(); });

/* Linha do tempo de todos os lotes: arrasta para os lados; «Agora» volta ao momento atual. */
function desenharLinha() {
  const cv = $("#hjCv");
  if (!cv || tab !== "hoje") return;
  const wrap = cv.parentElement, w = Math.round(wrap.clientWidth);
  if (!w) return;
  if (!linhaT.ro && window.ResizeObserver) { linhaT.ro = new ResizeObserver(() => desenharLinha()); }
  if (linhaT.ro && linhaT.obs !== wrap) { linhaT.ro.disconnect(); linhaT.ro.observe(wrap); linhaT.obs = wrap; }
  const lts = lotesTodos().filter((x) => x.estado === "frio"), rowH = 36, top = 52, h = top + lts.length * rowH + 6, dpr = Math.min(window.devicePixelRatio || 1, 2);
  if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
  cv.style.height = h + "px";
  const c = cv.getContext("2d"), cs = getComputedStyle(wrap.closest(".hjpap") || wrap), ink = cs.color || "#1E1A17", papel = cs.backgroundColor && cs.backgroundColor !== "rgba(0, 0, 0, 0)" ? cs.backgroundColor : "#FFFFFF";
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.clearRect(0, 0, w, h);
  const agora = Date.now(), lab = 54, spanH = linhaT.zoom || (w < 560 ? 36 : 72), pxh = (w - lab - 10) / spanH;
  const t0 = agora - spanH * 0.22 * 3600e3 + linhaT.off * 3600e3, X = (t) => lab + ((t - t0) / 3600e3) * pxh, tFim = t0 + (spanH + 2) * 3600e3;
  const mix = (a) => { c.globalAlpha = a; };
  c.font = CVF.mono(10);
  c.textBaseline = "alphabetic";
  // dias e horas
  const d0 = new Date(t0);
  d0.setMinutes(0, 0, 0);
  for (let t = d0.getTime(); t < tFim; t += 3600e3) {
    const d = new Date(t), hr = d.getHours(), x = X(t);
    if (x < lab) continue;
    if (hr === 0) {
      c.fillStyle = ink; mix(0.12); c.fillRect(Math.round(x), 4, 1, h - 4); mix(0.8);
      c.font = CVF.txb(11.5); c.fillText(cap(SEMANA[d.getDay()]) + " " + d.getDate(), x + 5, 13); c.font = CVF.mono(10);
    } else if (hr % (pxh * 3 >= 26 ? 3 : 6) === 0 && Math.abs(x - X(agora)) > 22) {
      c.fillStyle = ink; mix(0.22); c.fillRect(Math.round(x), 32, 1, 5); mix(0.5); c.textAlign = "center"; c.fillText(String(hr).padStart(2, "0"), x, 29); c.textAlign = "left";
    }
  }
  mix(1);
  // provas que dá para fazer juntas
  const pend = [];
  lts.forEach((lt, r) => DIAS.forEach(([d], idx) => { if (lt.bolas[idx] && !estadoProva(lt, d).provada) pend.push({ r, t: lt.frioTs + Number(d) * 3600e3 }); }));
  pend.sort((a, b) => a.t - b.t);
  for (let i = 0; i < pend.length; i++) {
    const grupo = pend.filter((p) => Math.abs(p.t - pend[i].t) <= 60 * 60e3);
    if (new Set(grupo.map((p) => p.r)).size < 2) continue;
    const a = Math.min(...grupo.map((p) => p.t)), b = Math.max(...grupo.map((p) => p.t));
    c.fillStyle = VERM; mix(0.09);
    cvRR(c, X(a) - 10, top - 4, X(b) - X(a) + 20, lts.length * rowH + 4, 8); c.fill(); mix(1);
  }
  // filas
  lts.forEach((lt, r) => {
    const y = top + r * rowH + rowH / 2, cor = lt.linha;
    c.save();
    c.beginPath(); c.rect(lab, 0, w - lab, h); c.clip();
    c.strokeStyle = cor; c.lineWidth = 3; c.lineCap = "round"; mix(0.35);
    c.beginPath(); c.moveTo(X(lt.frioTs), y); c.lineTo(X(lt.frioTs + 74 * 3600e3), y); c.stroke(); mix(1);
    c.fillStyle = cor; c.beginPath(); c.arc(X(lt.frioTs), y, 3, 0, 7); c.fill();
    DIAS.forEach(([d, , rot], idx) => {
      if (!lt.bolas[idx]) return;
      const tp = lt.frioTs + Number(d) * 3600e3, st = estadoProva(lt, d), xa = X(tp - 2 * 3600e3), xb = X(tp);
      c.fillStyle = cor; mix(st.provada ? 0.35 : 0.8); cvRR(c, xa, y - 5, Math.max(4, xb - xa), 10, 5); c.fill(); mix(1);
      c.beginPath(); c.arc(xb, y, 6, 0, 7);
      if (st.provada) { c.fillStyle = cor; c.fill(); c.strokeStyle = papel; c.lineWidth = 1.8; c.beginPath(); c.moveTo(xb - 2.8, y + 0.2); c.lineTo(xb - 0.8, y + 2.2); c.lineTo(xb + 3, y - 2); c.stroke(); }
      else { c.fillStyle = papel; c.fill(); c.strokeStyle = cor; c.lineWidth = 2.2; c.stroke(); c.fillStyle = ink; mix(0.7); c.font = CVF.mono(9.5); c.textAlign = "center"; c.fillText(lt.bolas[idx] + " · " + d + "h", xb, y - 10); c.textAlign = "left"; mix(1); }
    });
    c.restore();
    c.fillStyle = papel; c.fillRect(0, y - rowH / 2, lab - 2, rowH);
    c.fillStyle = cor; c.beginPath(); c.arc(9, y, 4.5, 0, 7); c.fill();
    c.fillStyle = ink; c.font = CVF.txb(13); c.fillText(lt.L + (lt.multi ? "·" + lt.n : ""), 19, y + 4.5);
  });
  // agora
  const xa = X(agora);
  if (xa >= lab) {
    c.fillStyle = VERM; c.fillRect(Math.round(xa) - 1, 34, 2, h - 36);
    c.font = CVF.mono(9.5); const tw = c.measureText("AGORA").width + 10;
    cvRR(c, xa - tw / 2, 19, tw, 15, 7.5); c.fill(); c.fillStyle = "#fff"; c.textAlign = "center"; c.fillText("AGORA", xa, 30); c.textAlign = "left";
  }
  linhaT.pxh = pxh;
}

/* ---------- Folha de um lote e lote novo ---------- */
const folha = { id: null, novo: null };
function abrirFolha(html, rodape, k, tit) {
  const fechada = $("#folha").hidden, sc = $("#flC").scrollTop;
  $("#flK").textContent = k;
  $("#flTit").textContent = tit;
  $("#flC").innerHTML = html;
  $("#flF").innerHTML = rodape;
  $("#folha").hidden = false;
  document.body.style.overflow = "hidden";
  if (fechada) {
    $("#flC").scrollTop = 0;
    const fl = $("#folha");
    fl.classList.remove("abre");
    void fl.offsetWidth;
    fl.classList.add("abre");
    clearTimeout(folha.tAbre);
    folha.tAbre = setTimeout(() => fl.classList.remove("abre"), 520);
    const b = $("#flF .prim") || $("#flFechar");
    if (b) b.focus({ preventScroll: true });
  }
  else $("#flC").scrollTop = sc;
}
function fecharFolha() {
  if ($("#folha").hidden) return;
  $("#folha").hidden = true;
  folha.id = null;
  folha.novo = null;
  folha.item = null;
  if (!wiz) document.body.style.overflow = "";
}
function abrirLote(id) {
  const lt = loteDe(id);
  if (!lt) return;
  folha.id = id;
  folha.novo = null;
  renderFolhaLote();
}
function renderFolhaLote() {
  const lt = loteDe(folha.id);
  if (!lt) { fecharFolha(); return; }
  const ae = document.activeElement;
  if (!$("#folha").hidden && $("#folha").contains(ae) && ae.matches("input:not([type=checkbox]), textarea")) return;
  const g = lt.g, dis = soLeitura || !db ? " disabled" : "";
  let h = '<label class="flcampo"><span>O que muda neste lote</span><input class="fld flnota" maxlength="60" placeholder="Ex.: mais água, fermento de outra marca" value="' + esc(lt.p.nota || "") + '"' + dis + "></label>";
  if (lt.estado === "frio") h += '<label class="flcampo flhora"><span>Foi para o frio às</span><input type="time" class="hfrio" data-doc="' + lt.id + '" value="' + hora(lt.frioTs) + '"' + dis + "></label>";
  h += '<h3 class="flh3">Receita</h3><p class="flrec">' + fmtG(g.far) + " de farinha · " + fmtG(g.agua) + " de água · " + fmtG(g.sal) + " de sal · " + fmtG(g.fer) + " de fermento</p><p class=\"flsub\">" + g.bolas + " bolas de " + fmtG(g.peso) + " · " + fmtN.format(lt.r.h) + " % de água · etiquetas " + esc(juntarE([lt.bolas[0], lt.bolas[lt.bolas.length - 1]]).replace(" e ", " a ")) + "</p>";
  if (lt.estado === "frio") {
    h += '<h3 class="flh3">Provas</h3><ul class="flprov">' + DIAS.map(([d, , rot], idx) => {
      const b = lt.bolas[idx];
      if (!b) return "";
      const st = estadoProva(lt, d), t = lt.frioTs + Number(d) * 3600e3;
      return '<li><span class="flb"><b>' + b + " · " + rot + "</b><small>" + esc(diaHora(t)) + "<br>tira às " + hora(t - 2 * 3600e3) + '</small></span><label class="flt"><input type="checkbox" class="flpv" data-d="' + d + '" data-c="tirada"' + (st.tirada ? " checked" : "") + dis + '>Fora do frio</label><label class="flt"><input type="checkbox" class="flpv" data-d="' + d + '" data-c="provada"' + (st.provada ? " checked" : "") + dis + ">Provada</label></li>";
    }).join("") + "</ul>";
    const res = lt.bolas.slice(DIAS.length);
    if (res.length) h += '<p class="flsub">' + (res.length > 1 ? "As bolas " + juntarE(res) + " ficam" : "A bola " + res[0] + " fica") + " de reserva.</p>";
  }
  const rod = '<button type="button" class="btn prim" ' + attrsW({ tipo: "massa", id: lt.id }) + ">" + (lt.estado === "frio" ? "Ver a receita" : lt.estado === "meio" ? "Continuar a receita" : "Começar a receita") + "</button>" +
    (soLeitura || !db ? "" : lt.estado === "frio" ? '<button type="button" class="btn alt" data-f="arquivar">Arquivar</button>' : lt.n > 1 && lt.estado === "fazer" ? '<button type="button" class="btn alt" data-f="apagar">Apagar lote</button>' : "");
  abrirFolha(h, rod, lt.estado === "frio" ? "No frio há " + Math.floor((Date.now() - lt.frioTs) / 3600e3) + " h" : lt.estado === "meio" ? "A meio" : "Por fazer", lt.rotulo + " · " + lt.nome);
}
function abrirNovoLote(L) {
  const mf = mapaFarinhas();
  if (!mf.length) { aviso("Junta primeiro as farinhas ao stock.", null); return; }
  folha.id = null;
  folha.novo = { L: mf.some((o) => o.L === L) ? L : mf[0].L, r: { ...RECEITA_BASE }, nota: "" };
  renderFolhaNovo();
}
const PASSOS_R = { bolas: [1, 1, 12, "", 0], peso: [10, 100, 300, " g", 0], h: [1, 55, 80, " %", 0], sal: [0.25, 1, 4, " %", 2], fer: [0.1, 0.1, 3, " %", 1] };
const NOMES_R = { bolas: "Bolas", peso: "Peso de cada bola", h: "Água", sal: "Sal", fer: "Fermento" };
function renderFolhaNovo() {
  const nv = folha.novo, mf = mapaFarinhas(), g = gramasReceita(nv.r), lts = lotesTodos();
  const proxN = (L) => { const l1 = passos["massa-" + L]; return !feitosDe("massa-" + L).size && !(l1 && num(l1.frioTs) > 0) ? 1 : Math.max(1, ...lts.filter((x) => x.L === L).map((x) => x.n)) + 1; };
  const n = proxN(nv.L), ja = n === 1 ? 0 : lts.filter((x) => x.L === nv.L).reduce((t, x) => t + x.r.bolas, 0);
  const et = nv.L + (ja + 1) + " a " + nv.L + (ja + nv.r.bolas);
  let h = '<p class="flsub">Escolhe a massa e, se quiseres testar uma diferença, muda a receita. As etiquetas continuam a numeração: este lote fica com <b>' + et + "</b>.</p>";
  h += '<div class="flmassas" role="group" aria-label="Massa">' + mf.map((o) => '<button type="button" class="flm" data-l="' + o.L + '" aria-pressed="' + (o.L === nv.L) + '"><i style="background:' + (COR_LINHA[o.L] || "#999") + '"></i><b>Massa ' + o.L + "</b><small>" + esc(o.nome) + "</small></button>").join("") + "</div>";
  h += htmlDial(nv.r.h);
  h += '<div class="flrs">' + Object.keys(PASSOS_R).filter((k) => k !== "h").map((k) => {
    const [, , , un, dec] = PASSOS_R[k], v = nv.r[k], igual = Math.abs(v - RECEITA_BASE[k]) < 1e-9;
    return '<div class="flr' + (igual ? "" : " mud") + '"><span>' + NOMES_R[k] + '</span><button type="button" class="flst" data-k="' + k + '" data-s="-1" aria-label="Menos ' + NOMES_R[k].toLowerCase() + '">−</button><b>' + fmtN.format(Number(v.toFixed(dec))) + un + '</b><button type="button" class="flst" data-k="' + k + '" data-s="1" aria-label="Mais ' + NOMES_R[k].toLowerCase() + '">+</button></div>';
  }).join("") + "</div>";
  h += '<p class="flrec">' + fmtG(g.far) + " de farinha · " + fmtG(g.agua) + " de água · " + fmtG(g.sal) + " de sal · " + fmtG(g.fer) + " de fermento</p>";
  h += '<label class="flcampo"><span>O que muda neste lote</span><input class="fld flnovanota" maxlength="60" placeholder="Ex.: mais água, fermentação mais longa" value="' + esc(nv.nota) + '"></label>';
  const rod = '<button type="button" class="btn prim" data-f="criar"' + (soLeitura || !db ? " disabled" : "") + ">Criar " + (n === 1 ? "a massa " + nv.L : "o lote " + n + " da massa " + nv.L) + "</button>";
  const foco = document.activeElement && document.activeElement.classList.contains("flnovanota");
  abrirFolha(h, rod, "Novo lote", "Massa " + nv.L + (n > 1 ? " · lote " + n : ""));
  if (foco) { const i = $("#folha .flnovanota"); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }
}

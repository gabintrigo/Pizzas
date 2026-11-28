/* ---------- Passo a passo ---------- */
const DIAS = [["24", 1, "24 h"], ["48", 2, "48 h"], ["72", 3, "72 h"]];
const SEMANA = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
const TAREFAS_DIA = [["frio", "Tirar do frio"], ["molho", "Molho, queijo e pepperoni"], ["forno", "Forno"], ["cozer", "Abrir, montar e cozer"], ["provar", "Provar e registar"]];
const ULTIMO = 10;
const LADO = { "Metade 1": "esquerda", "Metade 2": "direita" };
const ICON_PIZZA = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="9.3" cy="9.8" r="1.4" fill="currentColor"/><circle cx="14.8" cy="10.2" r="1.2" fill="currentColor"/><circle cx="12.2" cy="14.8" r="1.4" fill="currentColor"/></svg>';
let pzVista = "passos", pzDia = null, passos = {}, passosPend = {}, filaP = {}, passosCarregado = false;
let wiz = null, timer = null, actx = null, wl = null;
const abertos = new Set(), pizzaFeitas = {}, pizzaProg = {};
try {
  pzVista = localStorage.getItem("compras.pzvista") === "sug" ? "sug" : "passos";
  const d = localStorage.getItem("compras.pzdia");
  if (DIAS.some((x) => x[0] === d)) pzDia = d;
} catch (e) {}
const diaHora = (ts) => { const d = new Date(num(ts)); return isNaN(d) ? "" : SEMANA[d.getDay()] + " " + d.getDate() + ", " + hora(ts); };
const feitosDe = (id) => new Set(Array.isArray((passos[id] || {}).feitos) ? passos[id].feitos : []);
const fmtG = (g) => fmtN.format(g) + " g";
const mmss = (s) => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };
const tomatePara = (g) => Math.ceil((g * 1.4) / 10) * 10;
function farinhasTeste() {
  return stock.filter((s) => { const n = norm(s.nome); return PAPEIS.farinha.re.test(n) && !PAPEIS.farinha.nao.test(n) && s.unidade !== "un"; })
    .sort((a, b) => pesoW(a) - pesoW(b) || String(a.nome).localeCompare(String(b.nome), "pt"));
}
/* As letras ficam presas à farinha a partir do primeiro passo marcado. */
function mapaFarinhas() {
  const usadas = new Set(), out = [];
  for (const L of "ABCD") {
    const p = passos["massa-" + L];
    if (p && p.farinhaId) {
      const it = stock.find((s) => s.id === p.farinhaId);
      out.push({ L, item: it || null, nome: it ? curto(it, "farinha") : p.farinhaNome || "" });
      usadas.add(p.farinhaId);
    } else out.push({ L, item: null, nome: "" });
  }
  const livres = farinhasTeste().filter((s) => !usadas.has(s.id));
  for (const o of out) if (!o.nome && livres.length) { o.item = livres.shift(); o.nome = curto(o.item, "farinha"); }
  return out.filter((o) => o.nome);
}
function estadoStock(item, kg) {
  if (!item) return { cls: "falta", txt: "Não está no stock" };
  if (item.unidade === "un") return { cls: "ok", txt: "Tens no stock" };
  const q = qtdDe(item);
  return q + 1e-9 >= kg ? { cls: "ok", txt: "Tens " + fmtQ(q, item.unidade) } : { cls: "pouco", txt: "Só tens " + fmtQ(Math.max(0, q), item.unidade) };
}
function infoDia() {
  const c = cartoesAtuais.find((x) => x.id === "massas"), r = c ? resolver(c) : null;
  const linha = (p) => (r && r.linhas.find((x) => x.papel === p)) || null;
  const nomeDe = (p) => { const l = linha(p); return l && l.item ? curto(l.item, p) : ""; };
  return { m: grama("molho"), q: grama("queijo"), p: Math.round(grama("pepperoni") * 0.5), molho: nomeDe("molho"), queijo: nomeDe("queijo"), pep: nomeDe("pepperoni"), item: (p) => (linha(p) || {}).item || null };
}

/* ---- Receitas ---- */
function passosMassa(L, F) {
  return [
    { g: "400 g", t: "Pesa <b>400 g</b> de farinha " + esc(F) + "." },
    { g: "248 g", t: "Pesa <b>248 g</b> de água fria, do frigorífico." },
    { g: "11 g + 2 g", t: "Pesa <b>11 g</b> de sal e <b>2 g</b> de fermento fresco, em taças separadas. O sal não pode tocar no fermento." },
    { t: "Na taça da batedeira, desfaz o fermento na água com uma colher, até não haver grumos." },
    { g: "2 min", timer: 120, t: "Junta a farinha. Com o gancho na velocidade mínima, mistura <b>2 minutos</b>, até não haver farinha seca." },
    { g: "8 min", timer: 480, t: "Junta o sal. Amassa <b>8 minutos</b> na velocidade 1, até a massa descolar da taça e ficar lisa. Usa o mesmo tempo nas três massas." },
    { g: "20 min", timer: 1200, t: "Tapa a taça e deixa descansar <b>20 minutos</b>." },
    { g: "4 × 160 g", t: "Divide em <b>4 pedaços de 160 g</b>, pesados na balança. O que sobrar fica de fora." },
    { t: "Boleia cada pedaço: dobra as pontas para o centro, vira e roda na bancada até ficar liso por cima." },
    { g: L + "1 · " + L + "2 · " + L + "3 · " + L + "4", t: "Põe cada bola numa caixa com tampa, untada com um fio de azeite. Etiqueta <b>" + L + "1, " + L + "2, " + L + "3 e " + L + "4</b>." },
    { g: "Para o frio", t: "Leva as 4 caixas para o frigorífico. Ao concluíres, a hora fica guardada para contar as 24, 48 e 72 horas." }
  ];
}
function passosDia(n, letras, i, d) {
  const k = letras.length, bolas = letras.map((L) => L + n), lista = juntarE(bolas);
  const tom = tomatePara(i.m * k), sal = Math.max(1, Math.round(tom * 0.012));
  const nm = (s) => (s ? " " + esc(s) : "");
  const tirar = d ? mapaFarinhas().map((o) => ({ L: o.L, ts: num((passos["massa-" + o.L] || {}).frioTs) })).filter((x) => x.ts > 0)
    .map((x) => x.L + n + " às " + hora(x.ts + (Number(d) - 2) * 3600e3)) : [];
  return {
    frio: [
      { g: bolas.join(" · "), t: "Tira do frigorífico as bolas <b>" + lista + "</b>, 2 a 3 horas antes de cozer." + (tirar.length ? " Horas: " + esc(juntarE(tirar)) + "." : "") },
      { g: "2 a 3 h", t: "Deixa-as nas caixas fechadas, à temperatura ambiente e longe do forno." },
      { t: "Estão prontas quando cresceram e estão macias: ao carregar com o dedo, a marca volta devagar." }
    ],
    molho: [
      { g: tom + " g", t: "Tritura <b>" + tom + " g</b> de tomate" + nm(i.molho) + " com a varinha e junta <b>" + sal + " g</b> de sal. Não vai ao lume." },
      { g: i.q * k + " g", t: "Corta ou rala <b>" + i.q * k + " g</b> de mozzarella" + nm(i.queijo) + "." },
      { g: i.p * k + " g", t: "Separa <b>" + i.p * k + " g</b> de pepperoni" + nm(i.pep) + "." },
      { g: k + " taças", t: "Pesa tudo em " + k + " taças, uma por bola: <b>" + i.m + " g</b> de molho, <b>" + i.q + " g</b> de queijo e <b>" + i.p + " g</b> de pepperoni em cada." },
      { t: "Guarda o queijo e o pepperoni no frigorífico até montares." }
    ],
    forno: [
      { g: "20 min", timer: 1200, t: "Liga o Volt 2 no modo <b>Thin &amp; Crispy</b>. Demora cerca de 20 minutos a aquecer. É o modo mais parecido com as pizzas de queijo e pepperoni que conheces." },
      { t: "Usa o mesmo modo e a mesma temperatura em todas as pizzas do teste." },
      { g: "Boost", t: "Entre pizzas, carrega no <b>Boost</b> enquanto montas a seguinte, para a pedra recuperar o calor." }
    ],
    cozer: [
      { t: "Polvilha a bancada e a pá com sêmola." },
      { t: "Com a raspa, tira a bola da caixa sem a rasgar, põe-na na sêmola e vira-a uma vez." },
      { g: "1,5 cm", t: "Abre com as pontas dos dedos, do centro para fora, sem tocar nos últimos <b>1,5 cm</b>: é a borda." },
      { g: "25 cm", t: "Estica com as mãos até cerca de <b>25 cm</b>. Não uses rolo." },
      { g: i.m + " g", t: "Espalha <b>" + i.m + " g</b> de molho do centro para fora, em espiral, até 1,5 cm da borda." },
      { g: i.q + " g + " + i.p + " g", t: "Põe <b>" + i.q + " g</b> de queijo por igual e <b>" + i.p + " g</b> de pepperoni só na metade direita." },
      { g: "3 a 4 min", timer: 210, t: "Passa para a pá, abana para ver se desliza e mete no forno. Tira quando a borda estiver dourada e o queijo a borbulhar, normalmente <b>3 a 4 minutos</b>. Se um lado dourar mais, roda a pizza a meio." },
      { g: bolas.join(" → "), t: "Anota o tempo, espera 1 minuto e corta em 6. Faz as outras pela mesma ordem: <b>" + bolas.join(", ") + "</b>." }
    ],
    provar: [
      { t: "Tira uma foto de cima e outra da borda cortada de cada pizza, com a etiqueta ao lado." },
      { g: "1 a 5", t: "Prova logo à saída e dá nota de 1 a 5 à crocância, ao sabor e ao aspeto." },
      { g: "20 min", timer: 1200, t: "Fecha uma fatia de cada numa caixa durante <b>20 minutos</b>, como numa entrega, e prova outra vez." },
      { t: "Regista as notas de <b>" + lista + "</b> no Laboratório." }
    ]
  };
}
function chavesDia() {
  const L = passosDia(1, ["A"], { m: 0, q: 0, p: 0 }, null), out = [];
  for (const [t] of TAREFAS_DIA) L[t].forEach((_, i) => out.push(t + "." + i));
  return out;
}
function diaCompleto(d) { const fe = feitosDe("prova-" + d); return chavesDia().every((k) => fe.has(k)); }
function passoCobertura(l) {
  const lado = LADO[l.rotulo], so = lado ? " só na metade " + lado : "", nome = l.item ? " " + esc(curto(l.item, l.papel)) : "";
  const g = "<b>" + fmtG(l.g) + "</b>";
  switch (l.papel) {
    case "molho": return { g: fmtG(l.g), t: "Espalha " + g + " de molho" + (lado ? nome + so : " do centro para fora, em espiral") + ", até 1,5 cm da borda." };
    case "queijo": return { g: fmtG(l.g), t: "Põe " + g + " de mozzarella" + nome + (so || " por igual") + "." };
    case "pepperoni": return { g: fmtG(l.g), t: "Espalha " + g + " de pepperoni" + nome + (so || " por cima do queijo") + "." };
    case "calabresa": return { g: fmtG(l.g), t: "Espalha " + g + " de calabresa" + nome + ", às rodelas finas." };
    case "chourico": return { g: fmtG(l.g), t: "Espalha " + g + " de chouriço" + nome + ", às rodelas finas." };
    case "cherry": return { g: fmtG(l.g), t: "Corta " + g + " de tomate cherry ao meio e espalha." };
    case "seco": return { g: fmtG(l.g), t: "Corta " + g + " de tomate seco às tiras e espalha." };
    case "parmesao": return { g: fmtG(l.g), t: "Polvilha " + g + " de parmesão por cima." };
    case "rucula": return { g: fmtG(l.g), t: "Quando sair do forno, põe " + g + " de rúcula por cima." };
    case "manjericao": return { t: "Quando sair do forno, põe umas folhas de manjericão." };
    default: return null;
  }
}

/* ---- Fluxos da janela ---- */
function fluxoMassa(L) {
  const o = mapaFarinhas().find((x) => x.L === L);
  if (!o) return null;
  const ps = passosMassa(L, o.nome), fer = stock.find((s) => /fermento/.test(norm(s.nome)) && s.unidade === "kg");
  return {
    k: "Massa " + L, titulo: o.nome, docId: "massa-" + L, chaves: ps.map((_, i) => String(i)), passos: ps,
    preparar: [
      { t: "<b>400 g</b> de farinha " + esc(o.nome), s: estadoStock(o.item, 0.4) },
      { t: "<b>248 g</b> de água fria, do frigorífico" },
      { t: "<b>11 g</b> de sal fino" },
      { t: "<b>2 g</b> de fermento fresco", s: estadoStock(fer, 0.002) },
      { t: "Batedeira com gancho" },
      { t: "Balança, de preferência de 0,1 g para o fermento" },
      { t: "4 caixas com tampa e um fio de azeite" },
      { t: "Etiquetas, marcador e raspa" }
    ],
    resumo: () => resumoMassa(L)
  };
}
function fluxoDia(d) {
  const mf = mapaFarinhas();
  if (!mf.length) return null;
  const n = DIAS.find((x) => x[0] === d)[1], letras = mf.map((o) => o.L), k = letras.length, i = infoDia(), sec = passosDia(n, letras, i, d);
  const ps = [], chaves = [];
  for (const [t, titulo] of TAREFAS_DIA) sec[t].forEach((p, j) => { ps.push({ ...p, sec: titulo }); chaves.push(t + "." + j); });
  const tom = tomatePara(i.m * k), sal = Math.max(1, Math.round(tom * 0.012)), sem = stock.find((s) => /semola/.test(norm(s.nome)));
  const nm = (s) => (s ? " · " + esc(s) : "");
  return {
    k: "Pizzas do teste · " + d + " h", titulo: juntarE(letras.map((L) => L + n)), docId: "prova-" + d, chaves, passos: ps,
    preparar: [
      { t: "Bolas <b>" + juntarE(letras.map((L) => L + n)) + "</b>, no frigorífico" },
      { t: "<b>" + tom + " g</b> de tomate e <b>" + sal + " g</b> de sal" + nm(i.molho), s: estadoStock(i.item("molho"), tom / 1000) },
      { t: "<b>" + i.q * k + " g</b> de mozzarella" + nm(i.queijo), s: estadoStock(i.item("queijo"), (i.q * k) / 1000) },
      { t: "<b>" + i.p * k + " g</b> de pepperoni" + nm(i.pep), s: estadoStock(i.item("pepperoni"), (i.p * k) / 1000) },
      { t: "Sêmola para polvilhar", s: estadoStock(sem, 0.05) },
      { t: "Volt 2, pá, raspa, varinha e balança" },
      { t: k + " taças, cortador de pizza e uma caixa para a prova dos 20 minutos" }
    ],
    resumo: () => resumoDia(d)
  };
}
function fluxoPizza(cardId) {
  const c = cartoesAtuais.find((x) => x.id === cardId);
  if (!c) return null;
  const r = resolver(c), mol = r.linhas.filter((l) => l.papel === "molho");
  const antes = r.linhas.filter((l) => l.papel !== "rucula" && l.papel !== "manjericao"), depois = r.linhas.filter((l) => l.papel === "rucula" || l.papel === "manjericao");
  const tritura = mol.length > 1
    ? { t: "Tritura cada tomate em separado com a varinha, com uma pitada de sal: " + mol.map((l) => "<b>" + tomatePara(l.g) + " g</b>" + (l.item ? " de " + esc(curto(l.item, "molho")) : "")).join(" e ") + ". Não vai ao lume." }
    : { g: tomatePara(mol[0] ? mol[0].g : grama("molho")) + " g", t: "Tritura <b>" + tomatePara(mol[0] ? mol[0].g : grama("molho")) + " g</b> de tomate" + (mol[0] && mol[0].item ? " " + esc(curto(mol[0].item, "molho")) : "") + " com a varinha e junta uma pitada de sal. Não vai ao lume." };
  const ps = [
    { g: "20 min", timer: 1200, t: "Liga o Volt 2 no modo <b>Thin &amp; Crispy</b>. Demora cerca de 20 minutos a aquecer." },
    tritura,
    { t: "Polvilha a bancada e a pá com sêmola." },
    { t: "Com a raspa, tira a bola da caixa sem a rasgar, põe-na na sêmola e vira-a uma vez." },
    { g: "1,5 cm", t: "Abre com as pontas dos dedos, do centro para fora, sem tocar nos últimos <b>1,5 cm</b>: é a borda." },
    { g: "25 cm", t: "Estica com as mãos até cerca de <b>25 cm</b>. Não uses rolo." },
    ...antes.map(passoCobertura).filter(Boolean),
    { g: "3 a 4 min", timer: 210, t: "Passa para a pá, abana para ver se desliza e mete no forno. Tira quando a borda estiver dourada e o queijo a borbulhar, normalmente <b>3 a 4 minutos</b>. Se um lado dourar mais, roda a pizza a meio." },
    ...depois.map(passoCobertura).filter(Boolean),
    { g: "6 fatias", t: "Espera 1 minuto, corta em 6 e prova." + (cardId.startsWith("cmp-") ? " Compara as duas metades à saída e outra vez passados 20 minutos." : "") }
  ];
  const sem = stock.find((s) => /semola/.test(norm(s.nome)));
  const prep = [{ t: "1 bola de massa, tirada do frio 2 a 3 horas antes" }].concat(r.linhas.map((l) => {
    const lado = LADO[l.rotulo] ? " (metade " + LADO[l.rotulo] + ")" : "", nome = l.item ? " · " + esc(curto(l.item, l.papel)) : "";
    if (l.P.qb) return { t: "Manjericão fresco" + nome, s: estadoStock(l.item, 0) };
    if (l.papel === "molho") return { t: "<b>" + tomatePara(l.g) + " g</b> de tomate" + nome + lado, s: estadoStock(l.item, tomatePara(l.g) / 1000) };
    return { t: "<b>" + fmtG(l.g) + "</b> de " + esc(l.P.nome.toLowerCase()) + nome + lado, s: estadoStock(l.item, l.g / 1000) };
  })).concat([{ t: "Sêmola para polvilhar", s: estadoStock(sem, 0.03) }, { t: "Volt 2, pá, raspa, varinha e balança" }]);
  return { k: "Pizza", titulo: c.nome, docId: null, chaves: ps.map((_, i) => String(i)), passos: ps, preparar: prep, resumo: () => resumoPizza(cardId) };
}
function fluxo(w) { return w.tipo === "massa" ? fluxoMassa(w.L) : w.tipo === "dia" ? fluxoDia(w.d) : fluxoPizza(w.c); }
const idFluxo = (w) => w.tipo + ":" + (w.L || w.d || w.c);
function feitosFluxo(w, f) { return f.docId ? feitosDe(f.docId) : pizzaProg[w.c] || new Set(); }

/* ---- Resumos ---- */
function btnRecomecar(docId) {
  if (!docId || soLeitura) return "";
  const conf = wiz && wiz.conf && Date.now() - wiz.conf < 4000;
  return '<button type="button" class="linkb" data-w="reset">' + (conf ? "Toca outra vez para recomeçar do início" : "Recomeçar do início") + "</button>";
}
function resumoMassa(L) {
  const id = "massa-" + L, p = passos[id] || {}, ts = num(p.frioTs), o = mapaFarinhas().find((x) => x.L === L);
  if (!(ts > 0)) return '<div class="rok"><span class="rcheck aviso">!</span><h3>Falta concluir</h3><p class="ptxt">Volta ao último passo e carrega em Concluir, para a massa ficar registada no frio.</p></div>';
  const usados = (Array.isArray(p.usados) ? p.usados : []).map((u) => {
    const s = stock.find((x) => x.id === u.id), nome = u.id === p.farinhaId ? "farinha " + (o ? o.nome : "") : s && /fermento/.test(norm(s.nome)) ? "fermento" : s && /^sal\b/.test(norm(s.nome)) ? "sal" : s ? s.nome : "";
    return fmtQ(num(u.kg), "kg") + " de " + nome;
  });
  const provas = DIAS.map(([d, n, rot]) => "<li><b>" + rot + "</b><span>" + esc(diaHora(ts + Number(d) * 3600e3)) + "</span><small>tira " + L + n + " às " + hora(ts + (Number(d) - 2) * 3600e3) + "</small></li>").join("");
  return '<div class="rok"><span class="rcheck">✓</span><h3>Massa ' + L + " no frio</h3><p class=\"ptxt\">" + esc(o ? o.nome : "") + "</p></div>" +
    '<label class="rhora">Foi para o frio às<input type="time" class="hfrio" data-doc="' + id + '" value="' + hora(ts) + '"' + (soLeitura ? " disabled" : "") + "></label>" +
    '<h4 class="rh">Provas</h4><ul class="rprov">' + provas + '</ul><p class="ptxt">A bola ' + L + "4 fica de reserva.</p>" +
    (usados.length ? '<h4 class="rh">Saiu do stock</h4><p class="ptxt">' + esc(juntarE(usados)) + ".</p>" : "") +
    '<h4 class="rh">Receita usada</h4><p class="ptxt">400 g de farinha · 248 g de água · 11 g de sal · 2 g de fermento · 2 + 8 minutos a amassar · 20 minutos de descanso · 4 bolas de 160 g.</p>' +
    btnRecomecar(id);
}
function resumoDia(d) {
  const mf = mapaFarinhas(), n = DIAS.find((x) => x[0] === d)[1], letras = mf.map((o) => o.L), k = letras.length, bolas = juntarE(letras.map((L) => L + n));
  const p = passos["prova-" + d] || {}, feita = p.feitaId && feitas.some((f) => f.id === p.feitaId);
  const prox = DIAS.find(([dd]) => Number(dd) > Number(d));
  let proxTxt = "";
  if (prox) {
    const [pd, pn, prot] = prox;
    const tir = mf.map((o) => ({ L: o.L, ts: num((passos["massa-" + o.L] || {}).frioTs) })).filter((x) => x.ts > 0).map((x) => x.L + pn + " às " + hora(x.ts + (Number(pd) - 2) * 3600e3));
    const quando = mf.map((o) => num((passos["massa-" + o.L] || {}).frioTs)).filter((x) => x > 0);
    proxTxt = '<h4 class="rh">Próxima prova · ' + prot + (quando.length ? ", " + esc(SEMANA[new Date(Math.min(...quando) + Number(pd) * 3600e3).getDay()]) : "") + "</h4>" +
      '<p class="ptxt">' + (tir.length ? "Tira do frio " + esc(juntarE(tir)) + "." : "Bolas " + esc(juntarE(letras.map((L) => L + pn))) + ".") + "</p>";
  }
  const podeDescontar = cartoesAtuais.some((x) => x.id === "massas") && !soLeitura && db;
  return '<div class="rok"><span class="rcheck">✓</span><h3>Pizzas do teste · ' + d + ' h</h3><p class="ptxt">' + esc(bolas) + "</p></div>" +
    '<div class="rbloco">' + (feita ? '<p class="okmsg">✓ As ' + k + " pizzas já saíram do stock.</p>" : podeDescontar ? '<button type="button" class="btn fizdia" data-d="' + d + '">Descontar as ' + k + " pizzas do stock</button>" : "") + "</div>" +
    '<h4 class="rh">Agora</h4><p class="ptxt">Regista as notas de ' + esc(bolas) + " no Laboratório: à saída e aos 20 minutos.</p>" + proxTxt + btnRecomecar("prova-" + d);
}
function resumoPizza(cardId) {
  const c = cartoesAtuais.find((x) => x.id === cardId);
  if (!c) return "";
  const r = resolver(c), fid = pizzaFeitas[cardId], feita = fid && feitas.some((f) => f.id === fid);
  const usados = r.linhas.filter((l) => l.item && l.g > 0).map((l) => fmtG(l.g) + " de " + curto(l.item, l.papel));
  return '<div class="rok"><span class="rcheck">✓</span><h3>' + esc(c.nome) + " feita</h3></div>" +
    (usados.length ? '<h4 class="rh">Usaste</h4><p class="ptxt">' + esc(juntarE(usados)) + ".</p>" : "") +
    '<div class="rbloco">' + (feita ? '<p class="okmsg">✓ Já saiu do stock.</p>' : !soLeitura && db ? '<button type="button" class="btn" data-w="descontar">Descontar do stock</button>' : "") + "</div>" +
    (cardId.startsWith("cmp-") ? '<p class="ptxt">Regista qual das metades ganhou, à saída e aos 20 minutos, no Laboratório.</p>' : "");
}

/* ---- Lista para escolher ---- */
function linhaSel(attrs, badge, badgeCls, titulo, sub) {
  return '<li><button type="button" class="selb" ' + attrs + '><span class="lt ' + badgeCls + '">' + badge + '</span><span class="sx"><span class="tt">' + esc(titulo) + '</span><span class="ss">' + esc(sub) + '</span></span><span class="chev" aria-hidden="true"></span></button></li>';
}
function renderPassos() {
  if (wiz) renderWiz();
  const el = $("#pzPassos");
  if (!db) { el.innerHTML = '<p class="msg">As receitas guardam o progresso no Claude. Abre esta página na app do Claude.</p>'; return; }
  if (!sCarregado && !stock.length) { el.innerHTML = '<p class="msg">A abrir…</p>'; return; }
  const mf = mapaFarinhas();
  let h = "";
  if (mf.length) {
    h += '<h2 class="h2 pzh"><span class="nb">1</span>Massas</h2><p class="ptxt">Toca na massa que vais fazer para abrir a receita, passo a passo.</p><ul class="sel">';
    for (const o of mf) {
      const id = "massa-" + o.L, p = passos[id] || {}, fe = feitosDe(id), ts = num(p.frioTs), noFrio = fe.has(String(ULTIMO)) && ts > 0;
      const prox = passosMassa(o.L, o.nome).findIndex((_, i) => !fe.has(String(i)));
      const sub = noFrio ? "No frio desde " + diaHora(ts) + " · prova de 24 h " + diaHora(ts + 864e5) : fe.size ? "A meio · vais no passo " + (prox + 1) + " de 11" : "Por fazer · 4 bolas de 160 g";
      h += linhaSel('data-w="massa" data-l="' + o.L + '"', noFrio ? "✓" : o.L, noFrio ? "ok" : "", "Massa " + o.L + " · " + o.nome, sub);
    }
    h += "</ul>";
    if (!pzDia || !DIAS.some((x) => x[0] === pzDia)) pzDia = (DIAS.find(([d]) => !diaCompleto(d)) || DIAS[0])[0];
    const frios = mf.map((o) => ({ L: o.L, ts: num((passos["massa-" + o.L] || {}).frioTs) })).filter((f) => f.ts > 0);
    const t0 = frios.length ? Math.min(...frios.map((f) => f.ts)) : 0;
    h += '<h2 class="h2 pzh"><span class="nb">2</span>Pizzas do teste</h2><p class="ptxt">A mesma pizza em todas as bolas do dia: meia queijo, meia pepperoni.</p><div class="dias" role="group" aria-label="Dia da prova">' + DIAS.map(([d, , rot]) =>
      '<button type="button" class="dia" data-d="' + d + '" aria-pressed="' + (d === pzDia) + '">' + (t0 ? cap(SEMANA[new Date(t0 + Number(d) * 3600e3).getDay()]) + " · " : "") + rot + (diaCompleto(d) ? ' <span class="ok">✓</span>' : "") + "</button>").join("") + "</div>";
    const n = DIAS.find((x) => x[0] === pzDia)[1], horas = Number(pzDia), bolas = mf.map((o) => o.L + n);
    const tirar = frios.map((f) => f.L + n + " às " + hora(f.ts + (horas - 2) * 3600e3));
    const fe = feitosDe("prova-" + pzDia), tot = chavesDia().length, feitosN = chavesDia().filter((k) => fe.has(k)).length;
    const sub = diaCompleto(pzDia) ? "Feito" : (tirar.length ? "Tira do frio " + juntarE(tirar) : "As horas aparecem quando as massas forem para o frio") + (feitosN ? " · passo " + Math.min(tot, feitosN + 1) + " de " + tot : "");
    h += '<ul class="sel">' + linhaSel('data-w="dia" data-d="' + pzDia + '"', pzDia + "h", diaCompleto(pzDia) ? "ok sm" : "sm", "Bolas " + juntarE(bolas), sub) + "</ul>";
    h += '<p class="ptxt">As bolas 4 (' + juntarE(mf.map((o) => o.L + "4")) + ") ficam de reserva para as pizzas lado a lado, aqui em baixo.</p>";
  } else h += '<p class="msg">Junta as farinhas ao stock para veres as receitas das massas.</p>';
  const outras = cartoesAtuais.filter((c) => c.id !== "massas");
  if (outras.length) {
    h += '<h2 class="h2 pzh"><span class="nb">' + (mf.length ? 3 : 1) + "</span>Outras pizzas</h2><ul class=\"sel\">" + outras.map((c) => {
      const r = resolver(c), sub = r.falta.length ? "Falta " + juntarE(r.falta.map((l) => l.P.nome.toLowerCase())) : r.da === null ? "Tens tudo" : r.da === 0 ? "Não chega o stock" : "Dá para " + r.da;
      return linhaSel('data-w="pizza" data-c="' + esc(c.id) + '"', ICON_PIZZA, "pz", c.nome, sub);
    }).join("") + "</ul>";
  }
  el.innerHTML = h;
}

/* ---- Janela ---- */
function abrirWiz(w, origem) {
  const f = fluxo(w);
  if (!f) return;
  const fe = feitosFluxo(w, f), prox = f.chaves.findIndex((k) => !fe.has(k));
  w.ecra = fe.size === 0 ? -1 : prox === -1 ? f.passos.length : prox;
  w.reunidos = new Set();
  w.origem = origem || null;
  w.mostrado = null;
  wiz = w;
  $("#wiz").hidden = false;
  document.body.style.overflow = "hidden";
  manterEcra(true);
  renderWiz(true);
}
function fecharWiz() {
  if (!wiz) return;
  const origem = wiz.origem;
  wiz = null;
  $("#wiz").hidden = true;
  document.body.style.overflow = "";
  manterEcra(false);
  renderPassos();
  const b = origem && document.querySelector(origem);
  if (b) b.focus();
}
function htmlTimer(seg, e) {
  const meu = timer && timer.id === idFluxo(wiz) && timer.passo === e;
  if (meu && timer.acabou) return '<div class="etimer fim" role="status"><b>0:00</b><span>Já está!</span><button type="button" class="btn alt" data-w="tok">OK</button></div>';
  if (meu) return '<div class="etimer corre"><b data-tmv>' + mmss((timer.fim - Date.now()) / 1000) + '</b><span>a contar</span><button type="button" class="btn alt" data-w="tstop">Parar</button></div>';
  return '<div class="etimer"><b>' + mmss(seg) + '</b><span>temporizador</span><button type="button" class="btn" data-w="tgo" data-s="' + seg + '">Iniciar</button></div>';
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
  $("#wizBarI").style.width = Math.round(((e + 1) / (n + 1)) * 100) + "%";
  let c, ft;
  if (e < 0) {
    c = '<p class="esec">Antes de começar</p><h3 class="eh">O que vais precisar</h3><ul class="prep">' + f.preparar.map((p, i) =>
      '<li><label class="prow"><input type="checkbox" class="reun" data-i="' + i + '"' + (wiz.reunidos.has(i) ? " checked" : "") + '><span class="box">' + CHECK + '</span><span class="ptexto">' + p.t +
      (p.s ? '<small class="est ' + p.s.cls + '">' + esc(p.s.txt) + "</small>" : "") + "</span></label></li>").join("") + "</ul>";
    const tudo = wiz.reunidos.size >= f.preparar.length;
    ft = '<button type="button" class="btn prim" data-w="seg">' + (tudo ? "Tenho tudo · Começar" : "Começar") + "</button>";
  } else if (e < n) {
    const p = f.passos[e];
    c = (p.sec ? '<p class="esec">' + esc(p.sec) + "</p>" : "") + '<p class="enum">Passo ' + (e + 1) + " de " + n + "</p>" +
      (p.g ? '<p class="egrande">' + esc(p.g) + "</p>" : "") + '<p class="etxt">' + p.t + "</p>" + (p.timer ? htmlTimer(p.timer, e) : "");
    ft = '<button type="button" class="btn alt ant" data-w="ant" aria-label="Passo anterior">‹</button><button type="button" class="btn prim" data-w="seg">' + (e === n - 1 ? "Concluir" : "Seguinte ›") + "</button>";
  } else {
    c = f.resumo();
    let prox = "";
    if (wiz.tipo === "massa") {
      const o = mapaFarinhas().find((x) => x.L !== wiz.L && !feitosDe("massa-" + x.L).has(String(ULTIMO)));
      if (o) prox = '<button type="button" class="btn alt" data-w="prox" data-l="' + o.L + '">Massa ' + o.L + " ›</button>";
    }
    ft = '<button type="button" class="btn alt ant" data-w="ant" aria-label="Voltar ao último passo">‹</button>' + prox + '<button type="button" class="btn prim" data-w="fechar">Fechar</button>';
  }
  $("#wizC").innerHTML = c;
  $("#wizF").innerHTML = ft;
  if (wiz.mostrado !== e) { $("#wizC").scrollTop = 0; wiz.mostrado = e; }
  atualizarPill();
  if (foco) { const b = $("#wizF .prim"); if (b) b.focus({ preventScroll: true }); }
}
function wizAvancar() {
  const f = fluxo(wiz);
  if (!f) return;
  const n = f.passos.length, e = wiz.ecra;
  if (e >= 0 && e < n) {
    const k = f.chaves[e];
    if (f.docId) { if (!feitosDe(f.docId).has(k)) alternarPasso(f.docId, k, true); }
    else (pizzaProg[wiz.c] = pizzaProg[wiz.c] || new Set()).add(k);
  }
  wiz.ecra = Math.min(n, e + 1);
  renderWiz(true);
}
function wizRecuar() { wiz.ecra = Math.max(-1, wiz.ecra - 1); renderWiz(true); }
function recomecar() {
  const f = fluxo(wiz);
  if (!f || !f.docId) return;
  if (!(wiz.conf && Date.now() - wiz.conf < 4000)) { wiz.conf = Date.now(); renderWiz(); return; }
  wiz.conf = 0;
  let corpo = { ...(passos[f.docId] || {}), feitos: [] };
  if (f.docId.startsWith("massa-")) corpo = tirarDoFrio(corpo);
  wiz.ecra = -1;
  wiz.reunidos = new Set();
  gravarPasso(f.docId, corpo);
  renderWiz(true);
}

/* ---- Temporizador, som e ecrã ligado ---- */
function prepararSom() {
  try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === "suspended") actx.resume(); } catch (e) { actx = null; }
}
function apito() {
  try {
    if (actx) {
      const t = actx.currentTime;
      for (let i = 0; i < 3; i++) {
        const o = actx.createOscillator(), g = actx.createGain(), t1 = t + i * 0.38;
        o.frequency.value = 880;
        o.connect(g); g.connect(actx.destination);
        g.gain.setValueAtTime(0.0001, t1);
        g.gain.exponentialRampToValueAtTime(0.35, t1 + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t1 + 0.28);
        o.start(t1); o.stop(t1 + 0.3);
      }
    }
  } catch (e) {}
  try { if (navigator.vibrate) navigator.vibrate([300, 150, 300, 150, 300]); } catch (e) {}
}
function iniciarTimer(seg) {
  pararTimer();
  prepararSom();
  const f = fluxo(wiz), p = f && f.passos[wiz.ecra];
  timer = { id: idFluxo(wiz), passo: wiz.ecra, fim: Date.now() + seg * 1000, acabou: false, rotulo: (f ? f.k + ": " : "") + (p && p.g ? p.g : "temporizador") };
  timer.iv = setInterval(tiqueTimer, 250);
  renderWiz();
}
function pararTimer() { if (timer) clearInterval(timer.iv); timer = null; }
function tiqueTimer() {
  if (!timer) return;
  if (!timer.acabou && Date.now() >= timer.fim) {
    timer.acabou = true;
    clearInterval(timer.iv);
    apito();
    if (wiz) renderWiz(); else aviso("Acabou o tempo · " + timer.rotulo, null);
    return;
  }
  const r = mmss((timer.fim - Date.now()) / 1000);
  document.querySelectorAll("[data-tmv]").forEach((x) => { x.textContent = r; });
  atualizarPill();
}
function atualizarPill() {
  const pill = $("#wizPill");
  if (!timer || !wiz) { pill.hidden = true; return; }
  const aqui = timer.id === idFluxo(wiz) && timer.passo === wiz.ecra;
  pill.hidden = aqui;
  pill.textContent = timer.acabou ? "Já está!" : mmss((timer.fim - Date.now()) / 1000);
  pill.classList.toggle("fim", timer.acabou);
}
async function manterEcra(ligar) {
  try {
    if (ligar && !wl && navigator.wakeLock && document.visibilityState === "visible") {
      wl = await navigator.wakeLock.request("screen");
      wl.addEventListener("release", () => { wl = null; });
    } else if (!ligar && wl) { const x = wl; wl = null; await x.release(); }
  } catch (e) { wl = null; }
}
document.addEventListener("visibilitychange", () => { if (wiz && document.visibilityState === "visible") manterEcra(true); });

/* ---- Gravar passos e stock ---- */
function gravarPasso(id, corpo) {
  passos[id] = corpo;
  passosPend[id] = (passosPend[id] || 0) + 1;
  filaP[id] = (filaP[id] || Promise.resolve()).then(() => db.doc("passos/" + id).set(corpo)).catch(falhou).finally(() => { passosPend[id]--; });
  renderPizzas();
}
function meterNoFrio(L, corpo) {
  corpo.frioTs = num(corpo.frioTs) > 0 ? corpo.frioTs : Date.now();
  if (corpo.descontado) return corpo;
  const usados = [], partes = [];
  const far = stock.find((s) => s.id === corpo.farinhaId && s.unidade !== "un");
  if (far) { usados.push({ id: far.id, kg: 0.4 }); partes.push("400 g de farinha"); }
  const fer = stock.find((s) => /fermento/.test(norm(s.nome)) && s.unidade === "kg" && qtdDe(s) > 0);
  if (fer) { usados.push({ id: fer.id, kg: 0.002 }); partes.push("2 g de fermento"); }
  const sal = stock.find((s) => /^sal\b/.test(norm(s.nome)) && s.unidade === "kg" && qtdDe(s) > 0);
  if (sal) { usados.push({ id: sal.id, kg: 0.011 }); partes.push("11 g de sal"); }
  for (const u of usados) { const s = stock.find((x) => x.id === u.id); if (s) definirQtd(u.id, qtdDe(s) - u.kg); }
  corpo.descontado = true;
  corpo.usados = usados;
  aviso("Massa " + L + " no frio." + (partes.length ? " Saíram do stock " + juntarE(partes) + "." : ""), null);
  return corpo;
}
function tirarDoFrio(corpo) {
  if (corpo.descontado) for (const u of Array.isArray(corpo.usados) ? corpo.usados : []) {
    const s = stock.find((x) => x.id === u.id);
    if (s && num(u.kg) > 0) definirQtd(u.id, qtdDe(s) + num(u.kg));
  }
  corpo.descontado = false;
  corpo.usados = [];
  corpo.frioTs = null;
  return corpo;
}
function alternarPasso(docId, key, on) {
  if (!db || soLeitura) return;
  const atual = passos[docId] || {}, fe = new Set(Array.isArray(atual.feitos) ? atual.feitos : []);
  if (on) fe.add(key); else fe.delete(key);
  let corpo = { ...atual, feitos: [...fe] };
  if (docId.startsWith("massa-")) {
    const L = docId.slice(6), o = mapaFarinhas().find((x) => x.L === L);
    if (!corpo.farinhaId && o && o.item) { corpo.farinhaId = o.item.id; corpo.farinhaNome = o.nome; }
    if (key === String(ULTIMO)) corpo = on ? meterNoFrio(L, corpo) : tirarDoFrio(corpo);
  }
  gravarPasso(docId, corpo);
}
function mudarHoraFrio(docId, v) {
  const m = /^(\d{1,2}):(\d{2})/.exec(v || ""), p = passos[docId];
  if (!m || !p || !(num(p.frioTs) > 0)) return;
  const d = new Date(num(p.frioTs));
  d.setHours(Number(m[1]), Number(m[2]), 0, 0);
  if (d.getTime() > Date.now() + 60e3) d.setDate(d.getDate() - 1);
  gravarPasso(docId, { ...p, frioTs: d.getTime() });
}
async function fazerDia(d) {
  const k = mapaFarinhas().length, id = await fazer("massas", k);
  if (id) gravarPasso("prova-" + d, { ...(passos["prova-" + d] || {}), feitaId: id });
  else renderPizzas();
}


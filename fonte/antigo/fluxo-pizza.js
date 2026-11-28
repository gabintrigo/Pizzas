function fluxoPizza(cardId) {
  const c = cartoesAtuais.find((x) => x.id === cardId);
  if (!c) return null;
  const r = resolver(c), mol = r.linhas.filter((l) => l.papel === "molho");
  const antes = r.linhas.filter((l) => l.papel !== "rucula" && l.papel !== "manjericao"), depois = r.linhas.filter((l) => l.papel === "rucula" || l.papel === "manjericao");
  const est = {};
  const juntar = (l) => {
    const lado = LADO[l.rotulo] === "esquerda" ? "esq" : LADO[l.rotulo] === "direita" ? "dir" : "tudo";
    const k = { molho: "molho", queijo: "queijo", pepperoni: "pep" }[l.papel];
    if (k) { est[k] = lado === "tudo" ? "tudo" : est[k] && est[k] !== lado ? "ambas" : lado; if (lado !== "tudo") est.metades = true; }
    else est[l.papel] = true;
    const snap = { ...est };
    return () => ilPizza(snap);
  };
  const cob = (l) => { const p = passoCobertura(l); if (p) p.il = juntar(l); return p; };
  const tomG = tomatePara(mol[0] ? mol[0].g : grama("molho"));
  const tritura = mol.length > 1
    ? { il: () => ilTriturar("2 molhos"), t: "Tritura cada tomate em separado com a varinha, com uma pitada de sal: " + mol.map((l) => "<b>" + tomatePara(l.g) + " g</b>" + (l.item ? " de " + esc(curto(l.item, "molho")) : "")).join(" e ") + ". Não vai ao lume." }
    : { g: tomG + " g", il: () => ilTriturar(tomG + " g"), t: "Tritura <b>" + tomG + " g</b> de tomate" + (mol[0] && mol[0].item ? " " + esc(curto(mol[0].item, "molho")) : "") + " com a varinha e junta uma pitada de sal. Não vai ao lume." };
  const ps = [
    { g: "20 min", timer: 1200, il: () => ilFornoModo("Thin & Crispy"), t: "Liga o Volt 2 no modo <b>Thin &amp; Crispy</b>. Demora cerca de 20 minutos a aquecer." },
    tritura,
    { il: ilSemola, t: "Polvilha a bancada e a pá com sêmola." },
    { il: ilRaspa, t: "Com a raspa, tira a bola da caixa sem a rasgar, põe-na na sêmola e vira-a uma vez." },
    { g: "1,5 cm", il: ilAbrir, t: "Abre com as pontas dos dedos, do centro para fora, sem tocar nos últimos <b>1,5 cm</b>: é a borda." },
    { g: "25 cm", il: ilEsticar, t: "Estica com as mãos até cerca de <b>25 cm</b>. Não uses rolo." },
    ...antes.map(cob).filter(Boolean),
    { g: "3 a 4 min", timer: 210, il: ilEnfornar, t: "Passa para a pá, abana para ver se desliza e mete no forno. Tira quando a borda estiver dourada e o queijo a borbulhar, normalmente <b>3 a 4 minutos</b>. Se um lado dourar mais, roda a pizza a meio." },
    ...depois.map(cob).filter(Boolean),
    { g: "6 fatias", il: ((snap) => () => ilCortar(snap))({ ...est }), t: "Espera 1 minuto, corta em 6 e prova." + (cardId.startsWith("cmp-") ? " Compara as duas metades à saída e outra vez passados 20 minutos." : "") }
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

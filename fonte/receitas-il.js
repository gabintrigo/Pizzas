function passosMassa(L, F) {
  return [
    { g: "400 g", il: () => ilPesarFarinha(L), t: "Pesa <b>400 g</b> de farinha " + esc(F) + "." },
    { g: "248 g", il: ilAgua, t: "Pesa <b>248 g</b> de água fria, do frigorífico." },
    { g: "11 g + 2 g", il: ilSalFermento, t: "Pesa <b>11 g</b> de sal e <b>2 g</b> de fermento fresco, em taças separadas. O sal não pode tocar no fermento." },
    { il: ilDissolver, t: "Na taça da batedeira, desfaz o fermento na água com uma colher, até não haver grumos." },
    { g: "2 min", timer: 120, il: () => ilBatedeira("mín · 2 min", false), t: "Junta a farinha. Com o gancho na velocidade mínima, mistura <b>2 minutos</b>, até não haver farinha seca." },
    { g: "8 min", timer: 480, il: () => ilBatedeira("vel. 1 · 8 min", true), t: "Junta o sal. Amassa <b>8 minutos</b> na velocidade 1, até a massa descolar da taça e ficar lisa. Usa o mesmo tempo nas três massas." },
    { g: "20 min", timer: 1200, il: ilDescansar, t: "Tapa a taça e deixa descansar <b>20 minutos</b>." },
    { g: "4 × 160 g", il: ilDividir, t: "Divide em <b>4 pedaços de 160 g</b>, pesados na balança. O que sobrar fica de fora." },
    { il: ilBolear, t: "Boleia cada pedaço: dobra as pontas para o centro, vira e roda na bancada até ficar liso por cima." },
    { g: L + "1 · " + L + "2 · " + L + "3 · " + L + "4", il: () => ilCaixas(L), t: "Põe cada bola numa caixa com tampa, untada com um fio de azeite. Etiqueta <b>" + L + "1, " + L + "2, " + L + "3 e " + L + "4</b>." },
    { g: "Para o frio", il: () => ilFrio(L), t: "Leva as 4 caixas para o frigorífico. Ao concluíres, a hora fica guardada para contar as 24, 48 e 72 horas." }
  ];
}
function passosDia(n, letras, i, d) {
  const k = letras.length, bolas = letras.map((L) => L + n), lista = juntarE(bolas);
  const tom = tomatePara(i.m * k), sal = Math.max(1, Math.round(tom * 0.012));
  const nm = (s) => (s ? " " + esc(s) : "");
  const tirar = d ? mapaFarinhas().map((o) => ({ L: o.L, ts: num((passos["massa-" + o.L] || {}).frioTs) })).filter((x) => x.ts > 0)
    .map((x) => x.L + n + " às " + hora(x.ts + (Number(d) - 2) * 3600e3)) : [];
  const teste = { molho: "tudo", queijo: "tudo", pep: "dir", metades: true };
  return {
    frio: [
      { g: bolas.join(" · "), il: () => ilTirarFrio(bolas), t: "Tira do frigorífico as bolas <b>" + lista + "</b>, 2 a 3 horas antes de cozer." + (tirar.length ? " Horas: " + esc(juntarE(tirar)) + "." : "") },
      { g: "2 a 3 h", il: () => ilAmbiente(bolas), t: "Deixa-as nas caixas fechadas, à temperatura ambiente e longe do forno." },
      { il: ilDedo, t: "Estão prontas quando cresceram e estão macias: ao carregar com o dedo, a marca volta devagar." }
    ],
    molho: [
      { g: tom + " g", il: () => ilTriturar(tom + " g"), t: "Tritura <b>" + tom + " g</b> de tomate" + nm(i.molho) + " com a varinha e junta <b>" + sal + " g</b> de sal. Não vai ao lume." },
      { g: i.q * k + " g", il: () => ilRalar(i.q * k + " g"), t: "Corta ou rala <b>" + i.q * k + " g</b> de mozzarella" + nm(i.queijo) + "." },
      { g: i.p * k + " g", il: () => ilPepperoni(i.p * k + " g"), t: "Separa <b>" + i.p * k + " g</b> de pepperoni" + nm(i.pep) + "." },
      { g: k + " taças", il: () => ilTacas(bolas), t: "Pesa tudo em " + k + " taças, uma por bola: <b>" + i.m + " g</b> de molho, <b>" + i.q + " g</b> de queijo e <b>" + i.p + " g</b> de pepperoni em cada." },
      { il: ilGuardar, t: "Guarda o queijo e o pepperoni no frigorífico até montares." }
    ],
    forno: [
      { g: "20 min", timer: 1200, il: () => ilFornoModo("Thin & Crispy"), t: "Liga o Volt 2 no modo <b>Thin &amp; Crispy</b>. Demora cerca de 20 minutos a aquecer. É o modo mais parecido com as pizzas de queijo e pepperoni que conheces." },
      { il: ilIgual, t: "Usa o mesmo modo e a mesma temperatura em todas as pizzas do teste." },
      { g: "Boost", il: ilBoost, t: "Entre pizzas, carrega no <b>Boost</b> enquanto montas a seguinte, para a pedra recuperar o calor." }
    ],
    cozer: [
      { il: ilSemola, t: "Polvilha a bancada e a pá com sêmola." },
      { il: ilRaspa, t: "Com a raspa, tira a bola da caixa sem a rasgar, põe-na na sêmola e vira-a uma vez." },
      { g: "1,5 cm", il: ilAbrir, t: "Abre com as pontas dos dedos, do centro para fora, sem tocar nos últimos <b>1,5 cm</b>: é a borda." },
      { g: "25 cm", il: ilEsticar, t: "Estica com as mãos até cerca de <b>25 cm</b>. Não uses rolo." },
      { g: i.m + " g", il: () => ilPizza({ espiral: true }), t: "Espalha <b>" + i.m + " g</b> de molho do centro para fora, em espiral, até 1,5 cm da borda." },
      { g: i.q + " g + " + i.p + " g", il: () => ilPizza(teste), t: "Põe <b>" + i.q + " g</b> de queijo por igual e <b>" + i.p + " g</b> de pepperoni só na metade direita." },
      { g: "3 a 4 min", timer: 210, il: ilEnfornar, t: "Passa para a pá, abana para ver se desliza e mete no forno. Tira quando a borda estiver dourada e o queijo a borbulhar, normalmente <b>3 a 4 minutos</b>. Se um lado dourar mais, roda a pizza a meio." },
      { g: bolas.join(" → "), il: () => ilCortar(teste), t: "Anota o tempo, espera 1 minuto e corta em 6. Faz as outras pela mesma ordem: <b>" + bolas.join(", ") + "</b>." }
    ],
    provar: [
      { il: ilFoto, t: "Tira uma foto de cima e outra da borda cortada de cada pizza, com a etiqueta ao lado." },
      { g: "1 a 5", il: ilEstrelas, t: "Prova logo à saída e dá nota de 1 a 5 à crocância, ao sabor e ao aspeto." },
      { g: "20 min", timer: 1200, il: ilCaixa20, t: "Fecha uma fatia de cada numa caixa durante <b>20 minutos</b>, como numa entrega, e prova outra vez." },
      { il: ilNotas, t: "Regista as notas de <b>" + lista + "</b> no Laboratório." }
    ]
  };
}

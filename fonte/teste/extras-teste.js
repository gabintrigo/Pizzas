// Extras: quem mudou (_por/_em), exportar stock e provas (CSV para o Excel), registo de erros (config/_erros).
const { abrir, relatorio } = require("./apoio");
const { log, confere, fim } = relatorio();
process.on("unhandledRejection", (e) => { console.log(log.join("\n")); console.log("ERRO: " + String((e && e.message) || e).split("\n").slice(0, 3).join(" | ")); process.exit(1); });
(async () => {
  const { page, tocar, fechar, erros } = await abrir({ porta: 8782, antes: () => {
    window.__ficheiros = [];
    Object.defineProperty(navigator, "canShare", { configurable: true, value: (d) => !!(d && d.files && d.files.length) });
    Object.defineProperty(navigator, "share", { configurable: true, value: async (d) => { window.__ficheiros.push({ nome: d.files[0].name, tipo: d.files[0].type, texto: await d.files[0].text(), bom: [...new Uint8Array(await d.files[0].arrayBuffer()).slice(0, 3)].join(",") }); } });
  } });
  const doc = (k) => page.evaluate((x) => { const l = window.__cs.get(x); return l ? l.data : null; }, k);
  const hhmm = () => { const d = new Date(); return String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0"); };
  // quem mudou: riscar um artigo
  await tocar("#tabLista");
  await page.waitForTimeout(400);
  await page.click('#lista li[data-id="aro"] .nm');
  await page.waitForTimeout(500);
  const aro = await doc("itens/aro");
  confere(aro._por === "gabriel@exemplo.pt" && Math.abs(aro._em - Date.now()) < 10000, "a escrita leva quem e quando: " + aro._por);
  await page.click("#editar");
  await page.evaluate(() => { const c = document.querySelector("#lsCart"); if (c) c.open = true; });
  await page.click('#lista li[data-id="aro"] .nm');
  await page.waitForTimeout(400);
  const q1 = await page.evaluate(() => (document.querySelector("#folha .quem") || {}).textContent || "");
  confere(q1 === "Mudado por Gabriel · hoje às " + hhmm() || /^Mudado por Gabriel · hoje às \d\d:\d\d$/.test(q1), "folha do artigo: " + q1);
  await page.keyboard.press("Escape");
  await page.click("#editar");
  // folha do produto
  await tocar("#tabStock");
  await page.waitForTimeout(400);
  const moz = await page.evaluate(() => [...window.__cs.values()].find((l) => l.col === "stock" && /Mozzarella Barra/.test(l.data.nome)).id);
  const semQuem = await page.evaluate((id) => { document.querySelector('#stockLista li[data-id="' + id + '"] .nm').click(); return !document.querySelector("#folha .quem"); }, moz);
  confere(semQuem, "produto nunca mudado nesta versão: sem a linha de quem mudou");
  await page.fill("#folha .pdpreco", "7,90");
  await page.click('#folha [data-if="pguardar"]');
  await page.waitForTimeout(500);
  await page.evaluate((id) => document.querySelector('#stockLista li[data-id="' + id + '"] .nm').click(), moz);
  await page.waitForTimeout(300);
  confere(/^Mudado por Gabriel · hoje às/.test(await page.evaluate(() => (document.querySelector("#folha .quem") || {}).textContent || "")), "depois de mudar o preço, a folha diz quem mudou");
  await page.keyboard.press("Escape");
  await page.waitForTimeout(200);
  // exportar o stock
  await page.click("#sExportar");
  await page.waitForTimeout(400);
  let f = await page.evaluate(() => window.__ficheiros.shift());
  const ls = f ? f.texto.trim().split("\r\n") : [];
  confere(f && /^stock-\d{4}-\d{2}-\d{2}\.csv$/.test(f.nome) && f.tipo === "text/csv" && f.bom === "239,187,191", "ficheiro do stock com BOM (acentos certos no Excel): " + (f && f.nome));
  confere(ls.length === 17 && ls[0].startsWith("Nome;Nome do rótulo;Marca;Categoria;Quantidade;Unidade;Preço por unidade (€)"), "cabeçalho e 16 produtos (" + (ls.length - 1) + ")");
  const lm = ls.find((l) => /Mozzarella Barra/.test(l)) || "";
  confere(/;Queijo;3,086;kg;7,9;/.test(lm), "vírgula decimal e ; como o Excel português: " + lm);
  // exportar as provas
  await tocar("#tabPizzas");
  await page.waitForTimeout(500);
  await page.evaluate(() => document.querySelector(".fcexp").click());
  await page.waitForTimeout(400);
  f = await page.evaluate(() => window.__ficheiros.shift());
  const lp = f ? f.texto.replace(/^\ufeff/, "").trim().split("\r\n") : [];
  confere(f && /^provas-/.test(f.nome) && lp.length === 7 && /^Lote;Farinha;Receita;No frio desde;Prova;Bola;Tirada;Provada;Nota/.test(lp[0]), "provas: " + (f && f.nome) + " com " + (lp.length - 1) + " linhas");
  confere(/^Massa A;[^;]*;[^;]*farinha[^;]*;\d{4}-\d\d-\d\d \d\d:\d\d;24 h;A1;/.test(lp[1] || ""), "linha da A1: " + (lp[1] || "").slice(0, 120));
  // registo de erros
  await page.evaluate(() => { window.__csErro("erro de teste", "app.js:10:5"); window.__csErro("erro de teste", "app.js:10:5"); window.__csErro("ResizeObserver loop limit exceeded", "x"); });
  await page.waitForTimeout(3600);
  const er = await doc("config/_erros");
  confere(er && er.erros.length === 1 && er.erros[0].m === "erro de teste" && er.erros[0].o === "app.js:10:5" && er.erros[0].tab === "pizzas", "registo de erros: 1 (repetido e ResizeObserver ficam de fora) " + JSON.stringify(er && er.erros[0]));
  await page.evaluate(() => { setTimeout(() => { Promise.reject(new Error("promessa de teste")); }, 10); });
  await page.waitForTimeout(3700);
  const er2 = await doc("config/_erros");
  confere(er2.erros.length === 2 && er2.erros[1].m === "promessa de teste" && er2.erros[1].o === "promessa", "promessa rejeitada também fica: " + JSON.stringify(er2.erros[1]));
  const lista = await page.evaluate(() => [...document.querySelectorAll("#lista li[data-id]")].length);
  confere(lista === 25, "o registo (config/_erros) não aparece na app");
  await fechar();
  fim(erros.filter((e) => !/promessa de teste/.test(e)));
})();

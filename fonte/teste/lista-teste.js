// Lista: feitos recolhidos em «No carrinho», nome da lista, partilhar, arquivar (e desfazer), listas antigas, voltar a comprar.
const path = require("path"), fs = require("fs");
const { abrir, relatorio, DIR } = require("./apoio");
const OUT = path.join(DIR, "out23");
fs.mkdirSync(OUT, { recursive: true });
const { log, confere, fim } = relatorio();
process.on("unhandledRejection", (e) => { console.log(log.join("\n")); console.log("ERRO: " + String((e && e.message) || e).split("\n").slice(0, 3).join(" | ")); process.exit(1); });
(async () => {
  const { page, tocar, fechar, erros } = await abrir({ porta: 8775, antes: () => { window.__partilhas = []; Object.defineProperty(navigator, "share", { configurable: true, value: (d) => { window.__partilhas.push(d); return Promise.resolve(); } }); } });
  const db = (col) => page.evaluate((c) => [...window.__cs.values()].filter((l) => l.col === c).map((l) => ({ id: l.id, ...l.data })), col);
  const doc = (k) => page.evaluate((x) => { const l = window.__cs.get(x); return l ? l.data : null; }, k);
  const estado = () => page.evaluate(() => ({
    nome: document.querySelector("#lsNomeTx").textContent,
    secs: [...document.querySelectorAll("#lista > .sec:not(.lcart)")].map((s) => s.querySelector("h2").textContent.replace(/\s+/g, " ").trim() + ":" + [...s.querySelectorAll("li[data-id]")].map((l) => l.dataset.id).join(",")),
    cart: (() => { const c = document.querySelector("#lsCart"); return c ? { n: c.querySelector("summary small").textContent, open: c.open, lis: c.querySelectorAll("li[data-id]").length, btn: (c.querySelector(".larq") || {}).textContent || "" } : null; })(),
    vz: (document.querySelector("#lista .vz") || {}).textContent || "",
    ant: (document.querySelector("#lista .lant") || {}).textContent || "",
    lis: document.querySelectorAll("#lista li[data-id]").length,
    toast: document.querySelector("#toast").hidden ? "" : document.querySelector("#toastTx").textContent
  }));
  await tocar("#tabLista");
  await page.waitForTimeout(500);
  let e = await estado();
  confere(e.nome === "Teste das 3 massas", "nome da lista no título: " + e.nome);
  confere(e.secs.length === 1 && /Material/.test(e.secs[0]) && /:aro$/.test(e.secs[0]), "só o que falta nas secções: " + e.secs.join(" | "));
  confere(e.cart && e.cart.n === "24" && !e.cart.open && e.cart.lis === 24 && /Arquivar os 24 artigos do carrinho/.test(e.cart.btn), "feitos recolhidos: " + JSON.stringify(e.cart));
  confere(e.lis === 25 && !(await page.isVisible("#esconder").catch(() => false)), "os 25 continuam na página; o botão «Esconder feitos» saiu");
  await page.screenshot({ path: path.join(OUT, "l1-lista.png") });
  // riscar: fica um instante no sítio e desce para o carrinho
  await page.click('#lista li[data-id="aro"] .nm');
  await page.waitForTimeout(150);
  e = await estado();
  const vai = await page.evaluate(() => (document.querySelector('#lista li[data-id="aro"]') || {}).className);
  confere(/done/.test(vai) && /vai/.test(vai) && e.secs.length === 1, "riscado fica no sítio a sair: " + vai);
  await page.waitForTimeout(900);
  e = await estado();
  confere(e.secs.length === 0 && e.cart.n === "25" && /Está tudo no carrinho/.test(e.vz) && /Arquivar a lista/.test(e.vz), "desceu para o carrinho e aparece «Arquivar a lista»: " + e.vz);
  confere((await doc("itens/aro")).feito === true, "guardado: aro feito");
  await page.screenshot({ path: path.join(OUT, "l2-tudo.png") });
  // abrir o carrinho e tirar um de lá
  await page.click("#lsCart summary");
  await page.waitForTimeout(200);
  confere((await page.evaluate(() => localStorage.getItem("compras.carrinho"))) === "1", "abrir o carrinho fica lembrado");
  await page.click('#lsCart li[data-id="aro"] .nm');
  await page.waitForTimeout(400);
  e = await estado();
  confere(e.secs.length === 1 && /:aro$/.test(e.secs[0]) && e.cart.n === "24", "tirar do carrinho volta logo para a secção");
  // partilhar
  await tocar("#partilhar");
  await page.waitForTimeout(200);
  const part = await page.evaluate(() => window.__partilhas.map((d) => d.text));
  confere(part.length === 1 && part[0] === "🛒 *Teste das 3 massas*\n\n*Material*\n• Aro de pastelaria de 12 cm — 1", "partilhar: " + JSON.stringify(part[0]));
  // nome da lista
  await page.click("#lsNome");
  await page.waitForSelector("#folha .lsin");
  const fl = await page.evaluate(() => ({ tit: document.querySelector("#flTit").textContent, acs: [...document.querySelectorAll("#folha .lsac")].map((b) => b.querySelector("b").textContent + (b.disabled ? "(off)" : "")) }));
  confere(fl.tit === "Teste das 3 massas" && fl.acs.join("|") === "Partilhar a lista|Arquivar o que está no carrinho|Listas antigas(off)", "folha da lista: " + JSON.stringify(fl));
  await page.screenshot({ path: path.join(OUT, "l3-folha.png") });
  await page.fill("#folha .lsin", "  Compras   da semana ");
  await page.press("#folha .lsin", "Enter");
  await page.waitForTimeout(400);
  e = await estado();
  confere(e.nome === "Compras da semana" && (await doc("config/lista")).nome === "Compras da semana" && (await page.isHidden("#folha")), "nome guardado: " + e.nome + " · " + JSON.stringify(await doc("config/lista")));
  // arquivar o carrinho (fica o aro) e desfazer
  await tocar("#lsCart .larq");
  await page.waitForTimeout(600);
  e = await estado();
  let arq = await doc("config/arquivo");
  confere((await db("itens")).length === 1 && arq && arq.listas.length === 1 && arq.listas[0].itens.length === 24 && arq.listas[0].nome === "Compras da semana", "arquivou 24, ficou 1: " + (arq && arq.listas.map((l) => l.nome + ":" + l.itens.length)));
  confere(e.nome === "Compras da semana" && !e.cart && /Listas antigas\s*1/.test(e.ant) && /Arquivada: Compras da semana · 24 artigos/.test(e.toast), "lista continua com o mesmo nome; aviso: " + e.toast);
  await page.click("#undo");
  await page.waitForTimeout(600);
  e = await estado();
  arq = await doc("config/arquivo");
  confere((await db("itens")).length === 25 && arq.listas.length === 0 && e.cart && e.cart.n === "24" && !e.ant, "desfazer: voltaram os 25, arquivo vazio");
  const farinha = await doc("itens/farinha-t65");
  confere(farinha && farinha.feito === true && farinha.nome && Array.isArray(farinha.lojas), "voltaram iguais (farinha-t65 riscada, com lojas)");
  // arquivar tudo: a lista fica vazia e volta ao nome por defeito
  await page.click('#lista li[data-id="aro"] .nm');
  await page.waitForTimeout(1000);
  await page.click('#lista .vzb[data-vz="arquivar"]');
  await page.waitForTimeout(600);
  e = await estado();
  arq = await doc("config/arquivo");
  confere((await db("itens")).length === 0 && arq.listas.length === 1 && arq.listas[0].itens.length === 25 && e.nome === "Lista de compras" && /A lista está vazia/.test(e.vz), "arquivar tudo: lista vazia, título «" + e.nome + "»");
  await page.screenshot({ path: path.join(OUT, "l4-vazia.png") });
  // juntar um artigo e voltar a comprar a lista antiga
  await page.fill("#novo", "película aderente");
  await page.press("#novo", "Enter");
  await page.waitForTimeout(500);
  await tocar("#lista .lant");
  await page.waitForTimeout(400);
  const ls = await page.evaluate(() => ({ tit: document.querySelector("#flTit").textContent, rows: [...document.querySelectorAll("#folha [data-aq-id]")].map((b) => b.textContent.replace(/\s+/g, " ").trim()) }));
  confere(ls.tit === "Listas antigas" && ls.rows.length === 1 && /Compras da semana/.test(ls.rows[0]) && /25 artigos/.test(ls.rows[0]), "listas antigas: " + ls.rows.join(" | "));
  await tocar("#folha [data-aq-id]");
  await page.waitForTimeout(300);
  const det = await page.evaluate(() => ({ tit: document.querySelector("#flTit").textContent, n: document.querySelectorAll("#folha .aqit li").length, bts: [...document.querySelectorAll("#flF button")].map((b) => b.textContent || b.getAttribute("aria-label")) }));
  confere(det.tit === "Compras da semana" && det.n === 25 && det.bts.join("|") === "Voltar a comprar|Voltar|Apagar esta lista", "lista antiga aberta: " + JSON.stringify(det));
  await page.screenshot({ path: path.join(OUT, "l5-antiga.png") });
  await tocar('#flF [data-aq="repetir"]');
  await page.waitForTimeout(700);
  e = await estado();
  const its = await db("itens");
  confere(its.length === 25 && its.every((i) => i.feito === false) && /24 artigos voltaram para a lista · 1 já lá estava/.test(e.toast), "voltar a comprar: " + its.length + " na lista · " + e.toast);
  confere(e.secs.length >= 4 && !e.cart, "tudo por comprar outra vez, por secções: " + e.secs.map((s) => s.split(":")[0]).join(" | "));
  await page.screenshot({ path: path.join(OUT, "l6-de-novo.png") });
  await page.click("#undo");
  await page.waitForTimeout(600);
  confere((await db("itens")).length === 1, "desfazer «voltar a comprar»: fica só o que lá estava");
  // apagar a lista antiga e desfazer
  await tocar("#lista .lant");
  await page.waitForTimeout(300);
  await tocar("#folha [data-aq-id]");
  await page.waitForTimeout(300);
  await tocar('#flF [data-aq="apagar"]');
  await page.waitForTimeout(500);
  e = await estado();
  confere((await doc("config/arquivo")).listas.length === 0 && (await page.isHidden("#folha")) && !e.ant && /Apagada das listas antigas/.test(e.toast), "apagar a lista antiga: " + e.toast);
  await page.click("#undo");
  await page.waitForTimeout(500);
  e = await estado();
  confere((await doc("config/arquivo")).listas.length === 1 && /Listas antigas\s*1/.test(e.ant), "desfazer: a lista antiga voltou");
  await fechar();
  // escuro
  const s2 = await abrir({ porta: 8776, escuro: true });
  await s2.tocar("#tabLista");
  await s2.page.waitForTimeout(500);
  await s2.page.evaluate(() => { const c = document.querySelector("#lsCart"); if (c) c.open = true; window.scrollTo(0, 0); });
  await s2.page.waitForTimeout(300);
  await s2.page.screenshot({ path: path.join(OUT, "l7-escuro.png") });
  await s2.page.click("#lsNome");
  await s2.page.waitForTimeout(600);
  await s2.page.screenshot({ path: path.join(OUT, "l8-folha-escuro.png") });
  await s2.fechar();
  fim(erros.concat(s2.erros));
})();

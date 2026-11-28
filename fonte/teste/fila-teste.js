// Gravar sem rede: várias mudanças na fila seguem pela ordem quando a rede volta; uma recusada é largada e avisada.
const { abrir, relatorio } = require("./apoio");
const { log, confere, fim } = relatorio();
process.on("unhandledRejection", (e) => { console.log(log.join("\n")); console.log("ERRO: " + String((e && e.message) || e).split("\n").slice(0, 3).join(" | ")); process.exit(1); });
(async () => {
  const { page, tocar, fechar, erros } = await abrir({ porta: 8777 });
  const serv = (k) => page.evaluate((x) => { const l = window.__cs.get(x); return l ? l.data : null; }, k);
  const fila = () => page.evaluate(() => JSON.parse(localStorage.getItem("compras.fila") || "[]").map((q) => q.op + " " + q.n + "/" + q.id));
  const toast = () => page.evaluate(() => (document.querySelector("#toast").hidden ? "" : document.querySelector("#toastTx").textContent));
  await tocar("#tabLista");
  await page.waitForTimeout(400);
  const ids = await page.evaluate(() => [...window.__cs.values()].filter((l) => l.col === "itens").map((l) => [l.id, l.data.feito]));
  const feito = ids.filter((x) => x[1]).map((x) => x[0]);
  const [A, B, C] = feito; // três já riscados
  await page.evaluate(() => { window.__offline = true; });
  // 1) tirar A do carrinho, 2) juntar um artigo, 3) apagar B, 4) e 5) C sai e volta ao carrinho
  await page.evaluate(() => { const c = document.querySelector("#lsCart"); if (c) c.open = true; });
  await page.click('#lista li[data-id="' + A + '"] .nm');
  await page.waitForTimeout(300);
  confere(/Sem rede: fica guardado/.test(await toast()), "aviso na primeira mudança sem rede: " + (await toast()));
  await page.fill("#novo", "orégãos 1 frasco");
  await page.press("#novo", "Enter");
  await page.waitForTimeout(300);
  await page.click("#editar");
  await page.waitForTimeout(200);
  await page.click('#lista li[data-id="' + B + '"] .del');
  await page.waitForTimeout(300);
  await page.click("#editar");
  await page.waitForTimeout(200);
  await page.click('#lista li[data-id="' + C + '"] .nm');
  await page.waitForTimeout(400);
  await page.click('#lista li[data-id="' + C + '"] .nm');
  await page.waitForTimeout(900);
  const f1 = await fila();
  confere(f1.length === 5 && /^update itens\//.test(f1[0]) && /^set itens\//.test(f1[1]) && f1[2] === "delete itens/" + B && f1[3] === "update itens/" + C && f1[4] === "update itens/" + C, "fila pela ordem: " + f1.join(" · "));
  const ecra = await page.evaluate(([a, b, c]) => ({ a: (document.querySelector('#lista li[data-id="' + a + '"]') || {}).className, b: !!document.querySelector('#lista li[data-id="' + b + '"]'), c: (document.querySelector('#lista li[data-id="' + c + '"]') || {}).className, or: [...document.querySelectorAll("#lista .nm")].some((n) => /Orégãos/i.test(n.textContent)) }), [A, B, C]);
  confere(ecra.a === "" && !ecra.b && /done/.test(ecra.c || "") && ecra.or, "o ecrã mostra tudo como ficou: " + JSON.stringify(ecra));
  confere((await serv("itens/" + A)).feito === true && !!(await serv("itens/" + B)), "o servidor ainda não sabe de nada");
  // a rede volta
  await page.evaluate(() => { window.__offline = false; window.dispatchEvent(new Event("online")); });
  await page.waitForTimeout(1500);
  const novo = await page.evaluate(() => [...window.__cs.values()].filter((l) => l.col === "itens" && /^Orégãos$/i.test(l.data.nome)).length);
  confere((await fila()).length === 0 && (await serv("itens/" + A)).feito === false && (await serv("itens/" + B)) === null && (await serv("itens/" + C)).feito === true && novo === 1, "rede de volta: tudo no servidor, pela ordem · " + JSON.stringify({ fila: (await fila()).length, A: (await serv("itens/" + A)).feito, B: await serv("itens/" + B), C: (await serv("itens/" + C)).feito, novo }));
  confere(/5 mudanças feitas sem rede foram enviadas/.test(await toast()), "aviso: " + (await toast()));
  // recusada: outro telemóvel apaga o artigo enquanto este o muda sem rede
  await page.evaluate(() => { window.__offline = true; });
  await page.click('#lista li[data-id="' + A + '"] .nm');
  await page.waitForTimeout(900);
  await page.evaluate((a) => { window.__offline = false; window.__externoApagar("itens", a); }, A);
  await page.waitForTimeout(200);
  confere(!!(await page.$('#lista li[data-id="' + A + '"]')), "enquanto a mudança está na fila, o artigo continua no ecrã");
  await page.evaluate(() => window.dispatchEvent(new Event("online")));
  await page.waitForTimeout(1500);
  confere((await fila()).length === 0 && /não foi aceite/.test(await toast()) && !(await page.$('#lista li[data-id="' + A + '"]')), "recusada: larga, avisa e o ecrã fica igual ao servidor: " + (await toast()));
  await fechar();
  fim(erros);
})();

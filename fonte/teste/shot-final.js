// Três ecrãs da versão final (dados reais) lado a lado: Lista, Stock e Testes (resultados).
const path = require("path"), fs = require("fs");
const { abrir, DIR } = require("./apoio");
const OUT = path.join(DIR, "out26");
fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const { page, tocar, fechar, erros } = await abrir({ porta: 8783, largura: 440, altura: 956 });
  await page.addStyleTag({ content: "#toast{display:none!important}" });
  await tocar("#tabLista");
  await page.waitForTimeout(2600);
  await page.screenshot({ path: path.join(OUT, "f1-lista.png") });
  await tocar("#tabStock");
  await page.waitForTimeout(700);
  await page.evaluate(() => { const d = document.querySelector("#sDica button"); if (d) d.click(); const c = document.querySelector("#stockLista .shead"); if (c) window.scrollTo(0, c.getBoundingClientRect().top + window.scrollY - 70); });
  await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(OUT, "f2-stock.png") });
  await tocar("#tabPizzas");
  await page.waitForTimeout(700);
  await page.evaluate(() => { const r = [...document.querySelectorAll("#pzPassos .h2.pzh")].find((h) => /Resultados/.test(h.textContent)); if (r) window.scrollTo(0, r.getBoundingClientRect().top + window.scrollY - 80); });
  await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(OUT, "f3-testes.png") });
  console.log("erros:", erros.length, erros.join(" | "));
  await fechar();
})();

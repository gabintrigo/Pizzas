// Captura da página Hoje inteira (dados reais), para ver o que se repete.
const path = require("path"), fs = require("fs");
const { abrir, DIR } = require("./apoio");
const OUT = path.join(DIR, process.argv[2] || "out25");
fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const { page, tocar, fechar, erros } = await abrir({ porta: 8781 });
  await tocar("#tabHoje");
  await page.waitForTimeout(2200);
  await page.screenshot({ path: path.join(OUT, "h-inteira.png"), fullPage: true });
  const blocos = await page.evaluate(() => [...document.querySelectorAll("#hjConteudo .bw > *")].map((e) => e.className.split(" ").slice(0, 2).join(".") + " · " + Math.round(e.getBoundingClientRect().height) + "px · " + e.textContent.replace(/\s+/g, " ").trim().slice(0, 70)));
  console.log(blocos.join("\n"));
  console.log("erros:", erros.length, erros.join(" | "));
  await fechar();
})();

// Capturas da Lista (antes/depois das mudanças): topo e fundo, claro e escuro.
const path = require("path"), fs = require("fs");
const { abrir, DIR } = require("./apoio");
const OUT = path.join(DIR, process.argv[2] || "out22");
fs.mkdirSync(OUT, { recursive: true });
(async () => {
  for (const escuro of [false, true]) {
    const { page, tocar, fechar, erros } = await abrir({ porta: escuro ? 8774 : 8773, escuro });
    await tocar("#tabLista");
    await page.waitForTimeout(600);
    const n = escuro ? "e" : "c";
    await page.screenshot({ path: path.join(OUT, n + "1-topo.png") });
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(OUT, n + "2-fundo.png") });
    console.log(n, "erros:", erros.length, erros.join(" | "));
    await fechar();
  }
})();

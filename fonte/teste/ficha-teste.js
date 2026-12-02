// Ficha de prova, resultados e horas da massa B, na PWA com os dados reais (lotes A e B no frio).
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path"), { spawn } = require("child_process");
const DIR = __dirname, SITE = path.join(DIR, "..", "pwa", "site"), OUT = path.join(DIR, "out20");
fs.mkdirSync(OUT, { recursive: true });
const semente = JSON.parse(fs.readFileSync(path.join(DIR, "dados-reais.json"), "utf8"));
const MOCK = fs.readFileSync(path.join(DIR, "supabase-mock.js"), "utf8");
const FS = path.join(DIR, "node_modules", "@fontsource");
const FONTES = { "geist-300": "geist/files/geist-latin-300-normal.woff2", "geist-400": "geist/files/geist-latin-400-normal.woff2", "geist-500": "geist/files/geist-latin-500-normal.woff2", "geist-600": "geist/files/geist-latin-600-normal.woff2", "jb-500": "jetbrains-mono/files/jetbrains-mono-latin-500-normal.woff2" };
const CSS = [["Geist", 300, "geist-300"], ["Geist", 400, "geist-400"], ["Geist", 500, "geist-500"], ["Geist", 600, "geist-600"], ["JetBrains Mono", 500, "jb-500"]].map(([f, w, k]) => "@font-face{font-family:'" + f + "';font-weight:" + w + ";src:url(https://fonts.gstatic.com/local/" + k + ".woff2) format('woff2')}").join("\n");
const PORTA = 8769;
const log = [];
let falhas = 0;
const confere = (ok, txt) => { log.push((ok ? "ok   " : "FALHA ") + txt); if (!ok) falhas++; };
const servidor = spawn("python3", ["-m", "http.server", String(PORTA), "--bind", "127.0.0.1"], { cwd: SITE, stdio: "ignore" });
process.on("exit", () => servidor.kill());
process.on("unhandledRejection", (e) => { console.log(log.join("\n")); console.log("ERRO: " + String((e && e.message) || e).split("\n")[0]); servidor.kill(); process.exit(1); });
(async () => {
  await new Promise((r) => setTimeout(r, 800));
  const browser = await chromium.launch({ args: ["--enable-unsafe-swiftshader"] });
  const ctx = await browser.newContext({ viewport: { width: 440, height: 894 }, deviceScaleFactor: 1, locale: "pt-PT", timezoneId: "Europe/Lisbon", serviceWorkers: "block" });
  await ctx.addInitScript((s) => { window.__semente = s; }, semente);
  await ctx.route("**/supabase.js*", (r) => r.fulfill({ contentType: "application/javascript", body: MOCK }));
  await ctx.route("https://fonts.googleapis.com/**", (r) => r.fulfill({ contentType: "text/css", body: CSS }));
  await ctx.route("https://fonts.gstatic.com/local/**", (r) => { const k = r.request().url().split("/").pop().replace(".woff2", ""); r.fulfill({ contentType: "font/woff2", body: fs.readFileSync(path.join(FS, FONTES[k])) }); });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => log.push("[pageerror] " + e.message));
  page.on("console", (m) => { if (m.type() === "error" && !/Failed to load|net::ERR/.test(m.text())) log.push("[console] " + m.text()); });
  await page.goto("http://127.0.0.1:" + PORTA + "/");
  await page.waitForSelector("#csEntrar form");
  await page.fill('#csEntrar input[name="email"]', "gabriel@exemplo.pt");
  await page.fill('#csEntrar input[name="senha"]', "certa");
  await page.click("#csEntrar button");
  await page.waitForSelector("#csEntrar", { state: "detached" });
  await page.waitForTimeout(1500);
  const tocar = (s) => page.evaluate((x) => { const e = document.querySelector(x); if (!e) return false; e.click(); return true; }, s);

  // Hoje: horas da B
  const hoje = await page.evaluate(() => ({ heroi: (document.querySelector("#pHoje .bwhero, #pHoje .bw > section") || {}).textContent || "", agenda: [...document.querySelectorAll("#pHoje .bwag li")].map((l) => l.textContent.replace(/\s+/g, " ").trim()).slice(0, 2) }));
  confere(/A1 às 10:14 e B1 às 11:32/.test(hoje.agenda[0] || ""), "Hoje, agenda: " + (hoje.agenda[0] || "?"));
  confere(/Tirar A1 e B1 do frio/.test(hoje.heroi) && /A1 às 10:14 e B1 às 11:32/.test(hoje.heroi), "Hoje, cartão de cima: " + hoje.heroi.replace(/\s+/g, " ").trim().slice(0, 120));
  await page.screenshot({ path: path.join(OUT, "f1-hoje.png") });

  // Testes: resultados e próximas provas
  await tocar("#tabPizzas");
  await page.waitForTimeout(500);
  const res = await page.evaluate(() => {
    const s = [...document.querySelectorAll("#pzPassos .pzb")].find((x) => /Resultados/.test(x.textContent));
    const pp = [...document.querySelectorAll("#pzPassos .pzb")].find((x) => /Próximas provas/.test(x.textContent));
    return { tem: !!s, celulas: s ? s.querySelectorAll("td button").length : 0, prox: pp ? pp.querySelector("li").textContent.replace(/\s+/g, " ").trim() : "" };
  });
  confere(res.tem && res.celulas === 6, "Resultados: " + res.celulas + " bolas (A e B × 24/48/72)");
  confere(/A1 às 10:14 e B1 às 11:32/.test(res.prox), "Próximas provas: " + res.prox);
  await page.evaluate(() => { const s = [...document.querySelectorAll("#pzPassos .pzb")].find((x) => /Resultados/.test(x.textContent)); s.scrollIntoView(); window.scrollBy(0, -90); });
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(OUT, "f2-resultados-vazio.png") });

  // ficha A1 · 24 h
  await tocar('.fcabrir[data-fclote="massa-A"][data-d="24"]');
  await page.waitForTimeout(600);
  const tit = await page.evaluate(() => document.querySelector("#flK").textContent + " | " + document.querySelector("#flTit").textContent);
  confere(tit === "Ficha de prova | A1 · 24 h", "abre a ficha: " + tit);
  for (const [g, k, v] of [["sai", "croc", 4], ["sai", "sabor", 5], ["sai", "aspeto", 4], ["v20", "croc", 3], ["v20", "sabor", 4]]) {
    await page.click('#folha [data-fg="' + g + '"][data-fk="' + k + '"][data-fv="' + v + '"]');
  }
  await page.click('#folha [data-fa="rija"]');
  confere((await page.getAttribute('#folha [data-fa="rija"]', "aria-pressed")) === "true", "ao abrir: rija");
  confere((await page.textContent("#folha .fcnota")) === "4", "nota ao vivo: " + (await page.textContent("#folha .fcnota")));
  await page.fill("#folha .fcforno", "3:30");
  await page.fill("#folha .fctx", "Borda alta e estaladiça; miolo bom.");
  await page.setInputFiles("#folha .fcin", path.join(DIR, "foto-fatura.jpg"));
  await page.waitForSelector("#folha .fcfoto img");
  const foto = await page.evaluate(() => { const s = document.querySelector("#folha .fcfoto img").src; return { tam: s.length, jpeg: s.startsWith("data:image/jpeg") }; });
  confere(foto.jpeg && foto.tam < 120000, "foto pequena: " + Math.round(foto.tam / 1024) + " KB");
  confere((await page.inputValue("#folha .fctx")) === "Borda alta e estaladiça; miolo bom.", "texto mantém-se depois da foto");
  await page.screenshot({ path: path.join(OUT, "f3-ficha.png") });
  await page.click('#folha [data-fc="guardar"]');
  await page.waitForTimeout(700);
  const guardado = await page.evaluate(() => { const p = window.__cs.get("passos/massa-A").data, pv = (p.provas || {})["24"] || {}; return { f: pv.ficha, provada: pv.provada > 0, tirada: pv.tirada > 0 }; });
  confere(guardado.f && guardado.f.sai.croc === 4 && guardado.f.v20.sabor === 4 && guardado.f.abriu === "rija" && guardado.f.forno === "3:30" && guardado.f.fotos.length === 1, "guardado no Supabase (a fingir): notas, como abriu, forno e foto");
  confere(guardado.provada && guardado.tirada, "fica marcada como provada");
  confere(/Ficha guardada/.test(await page.textContent("#toastTx")), "aviso: " + (await page.textContent("#toastTx")));
  const cel = await page.evaluate(() => { const b = document.querySelector('.fcabrir[data-fclote="massa-A"][data-d="24"]'); return { txt: b.textContent, melhor: b.classList.contains("melhor") }; });
  confere(/^4A1$/.test(cel.txt) && cel.melhor, "Resultados: A1 com 4, a melhor (" + cel.txt + ")");
  const frase = await page.evaluate(() => { const s = [...document.querySelectorAll("#pzPassos .pzb")].find((x) => /Resultados/.test(x.textContent)); return s.querySelector(".ptxt").textContent; });
  confere(/A melhor até agora: Massa A às 24 h \(4\)/.test(frase), "frase: " + frase);
  await page.evaluate(() => { const s = [...document.querySelectorAll("#pzPassos .pzb")].find((x) => /Resultados/.test(x.textContent)); s.scrollIntoView(); window.scrollBy(0, -90); });
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(OUT, "f4-resultados.png") });

  // folha do lote: botão com a nota, abrir e voltar
  await tocar("#tabHoje");
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(400);
  log.push("     abre o lote pelo Hoje: " + (await tocar('#pHoje [data-lote="massa-A"]')));
  await page.waitForTimeout(600);
  const lote = await page.evaluate(() => [...document.querySelectorAll("#folha .flfc")].map((b) => b.textContent));
  confere(/^4 Ficha de prova · Borda alta/.test(lote[0] || ""), "folha do lote: " + lote.join(" | "));
  await page.screenshot({ path: path.join(OUT, "f5-lote.png") });
  await tocar('#folha .flfc[data-d="24"]');
  await page.waitForTimeout(500);
  confere((await page.textContent("#folha .fcnota")) === "4" && (await page.inputValue("#folha .fcforno")) === "3:30", "reabre a ficha com o que estava");
  await page.click('#folha [data-fg="sai"][data-fk="croc"][data-fv="5"]');
  await page.click('#folha [data-fc="voltar"]');
  await page.waitForTimeout(500);
  confere((await page.textContent("#flTit")).startsWith("Massa A"), "voltar ao lote: " + (await page.textContent("#flTit")));
  const nova = await page.evaluate(() => window.__cs.get("passos/massa-A").data.provas["24"].ficha.sai.croc);
  confere(nova === 5, "ao voltar, guarda a mudança (crocância " + nova + ")");
  // fechar com Escape também guarda
  await tocar('#folha .flfc[data-d="48"]');
  await page.waitForTimeout(400);
  await page.click('#folha [data-fg="sai"][data-fk="sabor"][data-fv="3"]');
  await page.keyboard.press("Escape");
  await page.waitForTimeout(500);
  const f48 = await page.evaluate(() => (((window.__cs.get("passos/massa-A").data.provas || {})["48"] || {}).ficha || {}).sai);
  confere(f48 && f48.sabor === 3 && (await page.isHidden("#folha")), "Escape fecha e guarda (A2 sabor " + (f48 && f48.sabor) + ")");
  // uma ficha vazia não fica guardada
  await tocar('.fcabrir[data-fclote="massa-B"][data-d="24"]');
  await page.waitForTimeout(400);
  await page.click('#folha [data-fg="sai"][data-fk="croc"][data-fv="2"]');
  await page.click('#folha [data-fg="sai"][data-fk="croc"][data-fv="2"]');
  await page.click('#folha [data-fc="guardar"]');
  await page.waitForTimeout(500);
  const fb = await page.evaluate(() => ((window.__cs.get("passos/massa-B").data.provas || {})["24"] || {}).ficha);
  confere(!fb, "tocar duas vezes no mesmo número apaga; ficha vazia não fica guardada");
  // escuro
  await page.emulateMedia({ colorScheme: "dark" });
  await tocar('.fcabrir[data-fclote="massa-A"][data-d="24"]');
  await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(OUT, "f6-ficha-escuro.png") });
  await browser.close();
  servidor.kill();
  console.log(log.join("\n"));
  console.log(falhas ? "\n" + falhas + " FALHA(S)" : "\ntudo certo");
})();

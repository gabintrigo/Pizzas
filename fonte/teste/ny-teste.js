// Receita de Nova Iorque (Dough Guy) no «Novo lote»: escolher, gramas, lote à parte da massa C por fazer, passos próprios.
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path"), { spawn } = require("child_process");
const DIR = __dirname, SITE = path.join(DIR, "..", "pwa", "site"), OUT = path.join(DIR, "out21");
fs.mkdirSync(OUT, { recursive: true });
const semente = JSON.parse(fs.readFileSync(path.join(DIR, "dados-reais.json"), "utf8"));
const MOCK = fs.readFileSync(path.join(DIR, "supabase-mock.js"), "utf8");
const FS = path.join(DIR, "node_modules", "@fontsource");
const FONTES = { "geist-300": "geist/files/geist-latin-300-normal.woff2", "geist-400": "geist/files/geist-latin-400-normal.woff2", "geist-500": "geist/files/geist-latin-500-normal.woff2", "geist-600": "geist/files/geist-latin-600-normal.woff2", "jb-500": "jetbrains-mono/files/jetbrains-mono-latin-500-normal.woff2" };
const CSS = [["Geist", 300, "geist-300"], ["Geist", 400, "geist-400"], ["Geist", 500, "geist-500"], ["Geist", 600, "geist-600"], ["JetBrains Mono", 500, "jb-500"]].map(([f, w, k]) => "@font-face{font-family:'" + f + "';font-weight:" + w + ";src:url(https://fonts.gstatic.com/local/" + k + ".woff2) format('woff2')}").join("\n");
const PORTA = 8770;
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
  await page.goto("http://127.0.0.1:" + PORTA + "/");
  await page.waitForSelector("#csEntrar form");
  await page.fill('#csEntrar input[name="email"]', "gabriel@exemplo.pt");
  await page.fill('#csEntrar input[name="senha"]', "certa");
  await page.click("#csEntrar button");
  await page.waitForSelector("#csEntrar", { state: "detached" });
  await page.waitForTimeout(1500);
  const tocar = (s) => page.evaluate((x) => { const e = document.querySelector(x); if (!e) return false; e.click(); return true; }, s);
  await tocar("#tabPizzas");
  await page.waitForTimeout(400);
  confere(await tocar("#pzPassos .novolote"), "abre o Novo lote");
  await page.waitForTimeout(500);
  const base = await page.evaluate(() => ({ pre: [...document.querySelectorAll("#folha .flpr")].map((b) => b.textContent + ":" + b.getAttribute("aria-pressed")).join(" "), rec: document.querySelector("#folha .flrec").textContent }));
  confere(/A tua base:true/.test(base.pre) && /Nova Iorque:false/.test(base.pre), "receitas prontas: " + base.pre);
  await tocar('#folha .flpr[data-pr="ny"]');
  await page.waitForTimeout(400);
  const ny = await page.evaluate(() => ({
    tit: document.querySelector("#flTit").textContent,
    letra: (document.querySelector('#folha .flm[aria-pressed="true"]') || {}).textContent,
    rec: document.querySelector("#folha .flrec").textContent,
    dica: !!document.querySelector("#folha .flny"),
    linhas: [...document.querySelectorAll("#folha .flr")].map((r) => r.textContent.replace(/[−+]/g, "").replace(/\s+/g, " ").trim()),
    btn: document.querySelector('#folha [data-f="criar"]').textContent,
    sub: document.querySelector("#folha .flsub").textContent
  }));
  confere(/Massa C/.test(ny.letra || "") && /W300/.test(ny.letra || ""), "escolhe a farinha mais forte: " + ny.letra);
  confere(ny.rec === "385 g de farinha · 239 g de água · 9,5 g de sal · 4 g de fermento · 12,7 g de azeite · 7,5 g de açúcar", "gramas: " + ny.rec);
  confere(ny.dica, "mostra a dica da receita");
  confere(ny.linhas.some((l) => /Azeite\s*3,3 %/.test(l)) && ny.linhas.some((l) => /Açúcar\s*2 %/.test(l)) && ny.linhas.some((l) => /Fermento fresco\s*1 %/.test(l)) && ny.linhas.some((l) => /Sal\s*2,5 %/.test(l)), "passos da receita: " + ny.linhas.join(" | "));
  confere(/lote 2 da massa C/.test(ny.btn) && /C5 a C8/.test(ny.sub), "lote à parte (a massa C normal continua por fazer): " + ny.btn + " · " + (ny.sub.match(/C\d a C\d/) || [""])[0]);
  await page.screenshot({ path: path.join(OUT, "n1-novo-lote.png") });
  await tocar('#folha [data-f="criar"]');
  await page.waitForTimeout(900);
  const wiz = await page.evaluate(() => (document.querySelector(".wiz:not([hidden])") || document.querySelector("#wiz") || {}).textContent || "");
  confere(/gelo/.test(wiz) && /azeite virgem extra/.test(wiz) && /açúcar/.test(wiz), "o passo a passo abre com o que preparar (gelo, azeite, açúcar)");
  await page.screenshot({ path: path.join(OUT, "n2-preparar.png") });
  const doc = await page.evaluate(() => { const l = window.__cs.get("passos/massa-C-2"); return l ? { r: l.data.receita, nota: l.data.nota } : null; });
  confere(doc && doc.r.azeite === 3.3 && doc.r.acucar === 2 && doc.r.fer === 1 && doc.nota === "Receita NY (Dough Guy)", "guardado: massa-C-2 " + JSON.stringify(doc));
  const c1 = await page.evaluate(() => !!window.__cs.get("passos/massa-C"));
  confere(!c1, "a massa C (lote 1) não foi tocada");
  // passos de Nova Iorque: ver os textos no fluxo
  const passosTxt = await page.evaluate(() => { const b = document.querySelector(".wiz:not([hidden]) .wizgo, .wiz:not([hidden]) .btn.prim"); if (b) b.click(); return true; });
  await page.waitForTimeout(600);
  const passo1 = await page.evaluate(() => (document.querySelector(".wiz:not([hidden])") || {}).textContent || "");
  log.push("     1.º ecrã depois de começar: " + passo1.replace(/\s+/g, " ").slice(0, 160));
  await page.screenshot({ path: path.join(OUT, "n3-passo.png") });
  await page.keyboard.press("Escape");
  await page.waitForTimeout(600);
  await tocar("#tabPizzas");
  await page.waitForTimeout(400);
  const lotes = await page.evaluate(() => [...document.querySelectorAll('#pzPassos [data-w="massa"]')].map((r) => r.textContent.replace(/\s+/g, " ").trim()));
  confere(lotes.some((l) => /Massa C · lote 2/.test(l) && /Receita NY/.test(l)) && lotes.some((l) => /Massa C · lote 1/.test(l) && /Por fazer/.test(l) && !/NY/.test(l)), "lista de lotes: " + lotes.join(" | "));
  await browser.close();
  servidor.kill();
  console.log(log.join("\n"));
  console.log(falhas ? "\n" + falhas + " FALHA(S)" : "\ntudo certo");
})();

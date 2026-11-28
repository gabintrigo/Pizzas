// Topo da página no iPhone do Gabriel (440×956, barra de estado 62, indicador 34), nos dois modelos:
//  - "por baixo": a área da app é o ecrã todo (innerHeight 956), como até ao iOS 18;
//  - "abaixo": a área da app começa logo abaixo da barra de estado (innerHeight 894), como no iOS 26 dele.
// O Chromium não tem margens seguras: copia o site e troca env(safe-area-inset-*) pelos valores do iPhone.
// Uso: node topo-teste.js [pasta-de-saida]
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path"), { spawn } = require("child_process");
const DIR = __dirname, SITE = path.join(DIR, "..", "pwa", "site"), TMP = path.join(DIR, "site-topo"), OUT = path.join(DIR, process.argv[2] || "out18");
fs.rmSync(TMP, { recursive: true, force: true });
fs.mkdirSync(TMP, { recursive: true });
fs.mkdirSync(OUT, { recursive: true });
const SB = 62, SI = 34;
for (const f of fs.readdirSync(SITE)) {
  const p = path.join(SITE, f);
  if (!fs.statSync(p).isFile()) continue;
  if (/\.(html|js)$/.test(f)) {
    let t = fs.readFileSync(p, "utf8");
    t = t.replace(/env\(safe-area-inset-top(,\s*0(px)?)?\)/g, SB + "px").replace(/env\(safe-area-inset-bottom(,\s*0(px)?)?\)/g, SI + "px").replace(/env\(safe-area-inset-(left|right)(,\s*0(px)?)?\)/g, "0px");
    fs.writeFileSync(path.join(TMP, f), t);
  } else fs.copyFileSync(p, path.join(TMP, f));
}
const DADOS = path.join(DIR, "..", "dados");
const semente = [];
for (const col of ["itens", "stock", "passos", "feitas", "config"]) {
  const p = path.join(DADOS, col);
  if (!fs.existsSync(p)) continue;
  for (const f of fs.readdirSync(p)) semente.push([col, f.replace(/\.json$/, ""), JSON.parse(fs.readFileSync(path.join(p, f), "utf8"))]);
}
const MOCK = fs.readFileSync(path.join(DIR, "supabase-mock.js"), "utf8");
const FS = path.join(DIR, "node_modules", "@fontsource");
const FONTES = { "geist-300": "geist/files/geist-latin-300-normal.woff2", "geist-400": "geist/files/geist-latin-400-normal.woff2", "geist-500": "geist/files/geist-latin-500-normal.woff2", "geist-600": "geist/files/geist-latin-600-normal.woff2", "jb-500": "jetbrains-mono/files/jetbrains-mono-latin-500-normal.woff2" };
const CSS = [["Geist", 300, "geist-300"], ["Geist", 400, "geist-400"], ["Geist", 500, "geist-500"], ["Geist", 600, "geist-600"], ["JetBrains Mono", 500, "jb-500"]].map(([f, w, k]) => "@font-face{font-family:'" + f + "';font-weight:" + w + ";src:url(https://fonts.gstatic.com/local/" + k + ".woff2) format('woff2')}").join("\n");
const PORTA = 8767;
const log = [];
const servidor = spawn("python3", ["-m", "http.server", String(PORTA), "--bind", "127.0.0.1"], { cwd: TMP, stdio: "ignore" });
process.on("exit", () => servidor.kill());
process.on("unhandledRejection", (e) => { console.log(log.join("\n")); console.log("ERRO: " + String((e && e.message) || e).split("\n")[0]); servidor.kill(); process.exit(1); });

// o que tapa o título: a faixa de cima (body::before) ocupa [topo, topo+62] na área da app
const MEDIR = () => {
  const h1 = [...document.querySelectorAll("header.band h1")].find((e) => e.offsetParent);
  const r = h1 ? h1.getBoundingClientRect() : null;
  const cs = getComputedStyle(document.body, "::before");
  const m = new DOMMatrix(cs.transform === "none" ? undefined : cs.transform);
  const fT = parseFloat(cs.top) + m.m42, fB = fT + parseFloat(cs.height);
  const tapado = r ? Math.max(0, Math.min(r.bottom, fB) - Math.max(r.top, fT)) : -1;
  return { titulo: h1 ? h1.textContent.trim().slice(0, 24) : "?", h1Top: r ? Math.round(r.top) : null, h1Alt: r ? Math.round(r.height) : null, faixa: [Math.round(fT), Math.round(fB)], tapado: Math.round(tapado), sob: document.documentElement.classList.contains("cs-sob"), scroll: Math.round(scrollY) };
};

async function modelo(browser, nome, altura) {
  const ctx = await browser.newContext({ viewport: { width: 440, height: altura }, screen: { width: 440, height: 956 }, deviceScaleFactor: 1, locale: "pt-PT", timezoneId: "Europe/Lisbon", serviceWorkers: "block" });
  await ctx.addInitScript((s) => { window.__semente = s; }, semente);
  await ctx.addInitScript(() => { Object.defineProperty(Navigator.prototype, "standalone", { configurable: true, get: () => true }); });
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
  const tocar = (s) => page.evaluate((x) => document.querySelector(x).click(), s);
  for (const t of ["Hoje", "Lista", "Stock", "Pizzas"]) {
    await tocar("#tab" + t);
    await page.waitForTimeout(450);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(250);
    log.push(nome + " · " + t + " em cima: " + JSON.stringify(await page.evaluate(MEDIR)));
    await page.screenshot({ path: path.join(OUT, nome + "-" + t.toLowerCase() + ".png"), clip: { x: 0, y: 0, width: 440, height: 300 } });
  }
  // mudar de separador com a página a meio
  await tocar("#tabStock");
  await page.waitForTimeout(300);
  await page.evaluate(() => window.scrollTo(0, 900));
  await page.waitForTimeout(200);
  await tocar("#tabHoje");
  await page.waitForTimeout(450);
  log.push(nome + " · Stock a meio → Hoje: " + JSON.stringify(await page.evaluate(MEDIR)));
  await page.screenshot({ path: path.join(OUT, nome + "-troca.png"), clip: { x: 0, y: 0, width: 440, height: 300 } });
  await tocar("#tabStock");
  await page.waitForTimeout(450);
  log.push(nome + " · volta ao Stock: scroll=" + (await page.evaluate(() => Math.round(scrollY))));
  await tocar("#tabStock");
  await page.waitForTimeout(1200);
  log.push(nome + " · toque no Stock outra vez: scroll=" + (await page.evaluate(() => Math.round(scrollY))));
  // lista com os filtros presos em cima
  await tocar("#tabLista");
  await page.waitForTimeout(300);
  await page.evaluate(() => window.scrollTo(0, 700));
  await page.waitForTimeout(250);
  log.push(nome + " · Lista a meio: filtros em " + (await page.evaluate(() => { const c = document.querySelector("#pLista .chips"); return c ? Math.round(c.getBoundingClientRect().top) : "?"; })));
  await page.screenshot({ path: path.join(OUT, nome + "-lista-meio.png"), clip: { x: 0, y: 0, width: 440, height: 300 } });
  await ctx.close();
}

(async () => {
  await new Promise((r) => setTimeout(r, 800));
  const browser = await chromium.launch({ args: ["--enable-unsafe-swiftshader"] });
  await modelo(browser, "porbaixo", 956);
  await modelo(browser, "abaixo", 956 - SB);
  await browser.close();
  servidor.kill();
  console.log(log.join("\n"));
})();

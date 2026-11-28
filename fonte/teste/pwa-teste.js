// PWA: entrada, dados do Supabase (a fingir), escrever, tempo real, abrir sem rede, ler fatura, sair.
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path"), { spawn } = require("child_process");
const DIR = __dirname, SITE = path.join(DIR, "..", "pwa", "site"), OUT = path.join(DIR, "out16");
fs.mkdirSync(OUT, { recursive: true });
const DADOS = path.join(DIR, "..", "dados");
const semente = [];
for (const col of ["itens", "stock", "passos", "feitas", "config"]) {
  const p = path.join(DADOS, col);
  if (!fs.existsSync(p)) continue;
  for (const f of fs.readdirSync(p)) semente.push([col, f.replace(/\.json$/, ""), JSON.parse(fs.readFileSync(path.join(p, f), "utf8"))]);
}
const src = fs.readFileSync(path.join(DIR, "run.js"), "utf8");
const REPLY = eval("(" + src.slice(src.indexOf("const REPLY = ") + "const REPLY = ".length, src.indexOf("};", src.indexOf("const REPLY = ")) + 1) + ")");
const MOCK = fs.readFileSync(path.join(DIR, "supabase-mock.js"), "utf8");
const FS = path.join(DIR, "node_modules", "@fontsource");
const FONTES = { "geist-300": "geist/files/geist-latin-300-normal.woff2", "geist-400": "geist/files/geist-latin-400-normal.woff2", "geist-500": "geist/files/geist-latin-500-normal.woff2", "geist-600": "geist/files/geist-latin-600-normal.woff2", "jb-500": "jetbrains-mono/files/jetbrains-mono-latin-500-normal.woff2" };
const CSS = [["Geist", 300, "geist-300"], ["Geist", 400, "geist-400"], ["Geist", 500, "geist-500"], ["Geist", 600, "geist-600"], ["JetBrains Mono", 500, "jb-500"]].map(([f, w, k]) => "@font-face{font-family:'" + f + "';font-weight:" + w + ";src:url(https://fonts.gstatic.com/local/" + k + ".woff2) format('woff2')}").join("\n");
const PORTA = 8765;
const log = [];
const servidor = spawn("python3", ["-m", "http.server", String(PORTA), "--bind", "127.0.0.1"], { cwd: SITE, stdio: "ignore" });
process.on("exit", () => servidor.kill());
process.on("unhandledRejection", (e) => { console.log(log.join("\n")); console.log("ERRO: " + String((e && e.message) || e).split("\n")[0]); servidor.kill(); process.exit(1); });
(async () => {
  await new Promise((r) => setTimeout(r, 800));
  const browser = await chromium.launch({ args: ["--enable-unsafe-swiftshader"] });
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: "pt-PT", timezoneId: "Europe/Lisbon", serviceWorkers: "block" });
  await ctx.addInitScript((s) => { window.__semente = s; }, semente);
  await ctx.route("**/supabase.js*", (r) => r.fulfill({ contentType: "application/javascript", body: MOCK }));
  await ctx.route("https://fonts.googleapis.com/**", (r) => r.fulfill({ contentType: "text/css", body: CSS }));
  await ctx.route("https://fonts.gstatic.com/local/**", (r) => { const k = r.request().url().split("/").pop().replace(".woff2", ""); r.fulfill({ contentType: "font/woff2", body: fs.readFileSync(path.join(FS, FONTES[k])) }); });
  let pedidoLer = null;
  await ctx.route("https://goohkjdmrwehuwkmekel.supabase.co/functions/v1/compras-ler", async (r) => {
    pedidoLer = { auth: r.request().headers()["authorization"], apikey: r.request().headers()["apikey"], corpo: JSON.parse(r.request().postData() || "{}") };
    await new Promise((x) => setTimeout(x, 300));
    r.fulfill({ contentType: "application/json", body: JSON.stringify({ json: REPLY }) });
  });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => log.push("[pageerror] " + e.message));
  page.on("console", (m) => { if (m.type() === "error" && !/Failed to load|net::ERR/.test(m.text())) log.push("[console] " + m.text()); });
  const URL = "http://127.0.0.1:" + PORTA + "/";
  await page.goto(URL);
  await page.waitForSelector("#csEntrar form");
  await page.waitForTimeout(500);
  log.push("1.ª vez: entrada=" + (await page.isVisible("#csEntrar")) + " | foco=" + (await page.evaluate(() => document.activeElement && document.activeElement.name)));
  await page.screenshot({ path: path.join(OUT, "p1-entrar.png") });
  await page.fill('#csEntrar input[name="email"]', "gabriel@exemplo.pt");
  await page.fill('#csEntrar input[name="senha"]', "errada");
  await page.click("#csEntrar button");
  await page.waitForTimeout(400);
  log.push("errada: " + (await page.textContent("#csEntrar .cs-e")));
  await page.fill('#csEntrar input[name="senha"]', "certa");
  await page.click("#csEntrar button");
  await page.waitForSelector("#csEntrar", { state: "detached" });
  await page.waitForTimeout(1200);
  log.push("entrou: lista=" + (await page.locator("#lista li").count()) + " | stock na página=" + (await page.evaluate(() => document.querySelectorAll("li.srow").length)) + " | cabeçalho=" + (await page.textContent("#cont")).replace(/\s+/g, " ").trim());
  await page.screenshot({ path: path.join(OUT, "p2-hoje.png") });
  // escrever: riscar um artigo e juntar outro
  await page.click("#tabLista");
  await page.waitForTimeout(400);
  const primeiro = page.locator("#lista li[data-id]").first(), idP = await primeiro.getAttribute("data-id");
  const antes = await page.evaluate((id) => window.__cs.get("itens/" + id).data.feito, idP);
  await primeiro.locator(".nm").click();
  await page.waitForTimeout(500);
  log.push("riscar " + idP + ": " + antes + " → " + (await page.evaluate((id) => window.__cs.get("itens/" + id).data.feito, idP)));
  await page.fill("#novo", "rúcula 2 sacos");
  await page.press("#novo", "Enter");
  await page.waitForTimeout(600);
  log.push("juntar: " + (await page.evaluate(() => [...window.__cs.values()].filter((l) => l.col === "itens" && /Rúcula/.test(l.data.nome)).map((l) => l.id.length + "|" + l.data.nome + "|" + l.data.qtd + "|" + l.data.cat).join(","))) + " | aviso=" + (await page.textContent("#toastTx")));
  // tempo real: outro telemóvel muda um artigo
  await page.evaluate(() => window.__externo("itens", "sal", Object.assign({}, window.__cs.get("itens/sal").data, { nome: "Sal grosso (mudado noutro telemóvel)" })));
  await page.waitForTimeout(500);
  log.push("tempo real: " + (await page.locator("#lista li", { hasText: "mudado noutro telemóvel" }).count()));
  // stock: contar com a régua
  await page.click("#tabStock");
  await page.waitForTimeout(400);
  const moz = page.locator("li.srow", { hasText: "Mozzarella Barra" });
  await moz.scrollIntoViewIfNeeded();
  await moz.locator(".qv").click();
  await page.waitForSelector("#folha .rgo");
  await page.click("#folha .rgp");
  await page.waitForTimeout(400);
  await page.click('#folha [data-if="contar"]');
  await page.waitForTimeout(600);
  log.push("contar: " + (await page.evaluate(() => window.__cs.get("stock/k1x0w3squrk0zd6t179q").data.qtd)) + " | linha=" + (await moz.locator(".qv").textContent()));
  log.push("sair visível: " + (await page.locator(".csconta").count()) + " " + (await page.textContent(".csconta span")));
  // ler fatura
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.setInputFiles("#fFatura", path.join(DIR, "foto-fatura.jpg"));
  await page.waitForSelector("#revOk", { timeout: 8000 });
  log.push("fatura: pedido auth=" + (pedidoLer && /^Bearer tok-/.test(pedidoLer.auth)) + " apikey=" + (pedidoLer && pedidoLer.apikey.slice(0, 15)) + " imagens=" + (pedidoLer && pedidoLer.corpo.imagens.length) + " tipo=" + (pedidoLer && pedidoLer.corpo.imagens[0].tipo) + " | linhas=" + (await page.locator("#ler .rv").count()));
  await page.click("#revOk");
  await page.waitForTimeout(800);
  log.push("entrou no stock: " + (await page.evaluate(() => [...window.__cs.values()].filter((l) => l.col === "stock" && Array.isArray(l.data.hist)).length)) + " com histórico");
  // abrir outra vez: sem entrada, com os dados
  await page.reload();
  await page.waitForTimeout(300);
  log.push("reabrir (300 ms): entrada=" + (await page.locator("#csEntrar").count()) + " | lista da cópia=" + (await page.locator("#lista li").count()));
  await page.waitForTimeout(1000);
  // sem rede
  await page.evaluate(() => { window.__offline = true; });
  await page.reload();
  await page.evaluate(() => { window.__offline = true; });
  await page.waitForTimeout(1200);
  log.push("sem rede: entrada=" + (await page.locator("#csEntrar").count()) + " | itens=" + (await page.evaluate(() => document.querySelectorAll("#lista li").length)) + " | stock=" + (await page.evaluate(() => document.querySelectorAll("li.srow").length)));
  await page.click("#tabLista");
  const sgd = page.locator("#lista li[data-id]").nth(1), idS = await sgd.getAttribute("data-id");
  const vS = await page.evaluate((id) => window.__cs.get("itens/" + id).data.feito, idS);
  await sgd.locator(".nm").click();
  await page.waitForTimeout(900);
  log.push("riscar sem rede: aviso=" + (await page.textContent("#toastTx")) + " | servidor=" + (await page.evaluate((id) => window.__cs.get("itens/" + id).data.feito, idS)) + " (era " + vS + ") | ecrã voltou=" + (await sgd.getAttribute("class")));
  await page.screenshot({ path: path.join(OUT, "p3-sem-rede.png") });
  await page.evaluate(() => { window.__offline = false; });
  // sair
  await page.reload();
  await page.waitForTimeout(1200);
  await page.click("#tabStock");
  await page.locator(".csconta button").scrollIntoViewIfNeeded();
  await page.click(".csconta button");
  await page.waitForSelector("#csEntrar form", { timeout: 5000 });
  log.push("saiu: entrada=" + (await page.isVisible("#csEntrar")) + " | cópias=" + (await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith("compras.copia.")).length)));
  // conta sem acesso
  await page.evaluate(() => { window.__podeAcesso = false; });
  await page.fill('#csEntrar input[name="email"]', "cozinha@exemplo.pt");
  await page.fill('#csEntrar input[name="senha"]', "certa");
  await page.click("#csEntrar button");
  await page.waitForTimeout(800);
  log.push("sem acesso: " + (await page.textContent("#csEntrar .cs-e")) + " | sessão=" + (await page.evaluate(() => localStorage.getItem("mock.sessao"))));
  // escuro
  const ctx2 = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, colorScheme: "dark", serviceWorkers: "block" });
  await ctx2.addInitScript(() => { window.__semente = []; });
  await ctx2.route("**/supabase.js*", (r) => r.fulfill({ contentType: "application/javascript", body: MOCK }));
  await ctx2.route("https://fonts.googleapis.com/**", (r) => r.fulfill({ contentType: "text/css", body: CSS }));
  await ctx2.route("https://fonts.gstatic.com/local/**", (r) => { const k = r.request().url().split("/").pop().replace(".woff2", ""); r.fulfill({ contentType: "font/woff2", body: fs.readFileSync(path.join(FS, FONTES[k])) }); });
  const p2 = await ctx2.newPage();
  await p2.goto(URL);
  await p2.waitForSelector("#csEntrar form");
  await p2.waitForTimeout(400);
  await p2.screenshot({ path: path.join(OUT, "p4-entrar-escuro.png") });
  await browser.close();
  servidor.kill();
  console.log(log.join("\n"));
})();

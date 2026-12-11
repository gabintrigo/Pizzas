// Apoio comum aos testes: servidor local, fontes, mock do Supabase, entrar com os dados reais.
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path"), { spawn } = require("child_process");
const DIR = __dirname, SITE = path.join(DIR, "..", "pwa", "site");
const MOCK = fs.readFileSync(path.join(DIR, "supabase-mock.js"), "utf8");
const FS = path.join(DIR, "node_modules", "@fontsource");
const FONTES = { "geist-300": "geist/files/geist-latin-300-normal.woff2", "geist-400": "geist/files/geist-latin-400-normal.woff2", "geist-500": "geist/files/geist-latin-500-normal.woff2", "geist-600": "geist/files/geist-latin-600-normal.woff2", "jb-500": "jetbrains-mono/files/jetbrains-mono-latin-500-normal.woff2" };
const CSS = [["Geist", 300, "geist-300"], ["Geist", 400, "geist-400"], ["Geist", 500, "geist-500"], ["Geist", 600, "geist-600"], ["JetBrains Mono", 500, "jb-500"]].map(([f, w, k]) => "@font-face{font-family:'" + f + "';font-weight:" + w + ";src:url(https://fonts.gstatic.com/local/" + k + ".woff2) format('woff2')}").join("\n");

async function abrir({ porta, semente, escuro = false, largura = 440, altura = 894, antes, relogio } = {}) {
  const servidor = spawn("python3", ["-m", "http.server", String(porta), "--bind", "127.0.0.1"], { cwd: SITE, stdio: "ignore" });
  process.on("exit", () => servidor.kill());
  await new Promise((r) => setTimeout(r, 700));
  const browser = await chromium.launch({ args: ["--enable-unsafe-swiftshader"] });
  const ctx = await browser.newContext({ viewport: { width: largura, height: altura }, deviceScaleFactor: 1, locale: "pt-PT", timezoneId: "Europe/Lisbon", serviceWorkers: "block", acceptDownloads: true, colorScheme: escuro ? "dark" : "light" });
  if (relogio) await ctx.clock.install({ time: new Date(relogio) }); // hora fixa, para as provas estarem onde o teste espera
  const dados = semente || JSON.parse(fs.readFileSync(path.join(DIR, "dados-reais.json"), "utf8"));
  await ctx.addInitScript((s) => { window.__semente = s; }, dados);
  if (antes) await ctx.addInitScript(antes);
  await ctx.route("**/supabase.js*", (r) => r.fulfill({ contentType: "application/javascript", body: MOCK }));
  await ctx.route("https://fonts.googleapis.com/**", (r) => r.fulfill({ contentType: "text/css", body: CSS }));
  await ctx.route("https://fonts.gstatic.com/local/**", (r) => { const k = r.request().url().split("/").pop().replace(".woff2", ""); r.fulfill({ contentType: "font/woff2", body: fs.readFileSync(path.join(FS, FONTES[k])) }); });
  const page = await ctx.newPage();
  const erros = [];
  page.on("pageerror", (e) => erros.push(e.message));
  await page.goto("http://127.0.0.1:" + porta + "/");
  await page.waitForSelector("#csEntrar form");
  await page.fill('#csEntrar input[name="email"]', "gabriel@exemplo.pt");
  await page.fill('#csEntrar input[name="senha"]', "certa");
  await page.click("#csEntrar button");
  await page.waitForSelector("#csEntrar", { state: "detached" });
  await page.waitForTimeout(1300);
  const tocar = (s) => page.evaluate((x) => { const e = document.querySelector(x); if (!e) return false; e.click(); return true; }, s);
  const fechar = async () => { await browser.close(); servidor.kill(); };
  return { browser, ctx, page, erros, tocar, fechar };
}

function relatorio() {
  const log = [];
  let falhas = 0;
  const confere = (ok, txt) => { log.push((ok ? "ok   " : "FALHA ") + txt); if (!ok) falhas++; };
  const fim = (erros) => { for (const e of erros || []) log.push("[pageerror] " + e); console.log(log.join("\n")); console.log(falhas || (erros && erros.length) ? "\n" + falhas + " FALHA(S)" + (erros && erros.length ? " · " + erros.length + " erro(s) na página" : "") : "\ntudo certo"); };
  return { log, confere, fim };
}

module.exports = { abrir, relatorio, DIR, SITE };

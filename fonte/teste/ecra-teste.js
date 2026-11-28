// Ecrã do iPhone (ecra.js): barra escondida com o teclado, ecrã desalinhado depois do teclado (a fingir com um
// visualViewport falso), compensação, iPhone a corrigir-se sozinho, erro de 24 px, zoom, folha, régua e registo.
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path"), { spawn } = require("child_process");
const DIR = __dirname, SITE = path.join(DIR, "..", "pwa", "site"), OUT = path.join(DIR, "out17");
fs.mkdirSync(OUT, { recursive: true });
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
const PORTA = 8766;
const log = [];
let falhas = 0;
const confere = (ok, txt) => { log.push((ok ? "ok   " : "FALHA ") + txt); if (!ok) falhas++; };

// visualViewport falso: o teste diz o que o "iPhone" reporta
function VV() {
  const et = new EventTarget();
  const st = (window.__vv = { top: 0, h: null, scale: 1 });
  const fake = {
    get offsetTop() { return st.top; },
    get offsetLeft() { return 0; },
    get pageTop() { return window.scrollY + st.top; },
    get pageLeft() { return window.scrollX; },
    get width() { return window.innerWidth; },
    get height() { return st.h == null ? window.innerHeight : st.h; },
    get scale() { return st.scale; },
    addEventListener: (t, f, o) => et.addEventListener(t, f, o),
    removeEventListener: (t, f, o) => et.removeEventListener(t, f, o),
    dispatchEvent: (e) => et.dispatchEvent(e),
  };
  Object.defineProperty(window, "visualViewport", { configurable: true, get: () => fake });
  window.__vvMudar = (top, h, scale) => { st.top = top; st.h = h; if (scale) st.scale = scale; et.dispatchEvent(new Event("resize")); et.dispatchEvent(new Event("scroll")); };
  window.__csEcraEspera = 300;
}

const servidor = spawn("python3", ["-m", "http.server", String(PORTA), "--bind", "127.0.0.1"], { cwd: SITE, stdio: "ignore" });
process.on("exit", () => servidor.kill());
process.on("unhandledRejection", (e) => { console.log(log.join("\n")); console.log("ERRO: " + String((e && e.message) || e).split("\n")[0]); servidor.kill(); process.exit(1); });
(async () => {
  await new Promise((r) => setTimeout(r, 800));
  const browser = await chromium.launch({ args: ["--enable-unsafe-swiftshader"] });
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, locale: "pt-PT", timezoneId: "Europe/Lisbon", serviceWorkers: "block" });
  await ctx.addInitScript((s) => { window.__semente = s; }, semente);
  await ctx.addInitScript(VV);
  await ctx.route("**/supabase.js*", (r) => r.fulfill({ contentType: "application/javascript", body: MOCK }));
  await ctx.route("https://fonts.googleapis.com/**", (r) => r.fulfill({ contentType: "text/css", body: CSS }));
  await ctx.route("https://fonts.gstatic.com/local/**", (r) => { const k = r.request().url().split("/").pop().replace(".woff2", ""); r.fulfill({ contentType: "font/woff2", body: fs.readFileSync(path.join(FS, FONTES[k])) }); });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => log.push("[pageerror] " + e.message));
  page.on("console", (m) => { if (m.type() === "error" && !/Failed to load|net::ERR/.test(m.text())) log.push("[console] " + m.text()); });
  const URL = "http://127.0.0.1:" + PORTA + "/";
  await page.goto(URL);
  await page.waitForSelector("#csEntrar form");
  await page.fill('#csEntrar input[name="email"]', "gabriel@exemplo.pt");
  await page.fill('#csEntrar input[name="senha"]', "certa");
  await page.click("#csEntrar button");
  await page.waitForSelector("#csEntrar", { state: "detached" });
  await page.waitForTimeout(1800);

  const barra = () => page.evaluate(() => {
    const t = document.querySelector(".tabs"), r = t.getBoundingClientRect(), cs = getComputedStyle(t), h = document.documentElement;
    return { top: Math.round(r.top), op: cs.opacity, pe: cs.pointerEvents, vv: h.classList.contains("cs-vv"), tec: h.classList.contains("cs-teclado"), vt: h.style.getPropertyValue("--vv-t"), vb: h.style.getPropertyValue("--vv-b") };
  });
  const t0 = await barra();
  confere(!t0.vv && !t0.tec && t0.top > 740 && t0.op === "1", "normal: barra em baixo (top " + t0.top + "), sem compensação");
  await page.screenshot({ path: path.join(OUT, "e1-normal.png") });

  // Z) sem zoom: viewport, dois toques e dois dedos
  const z = await page.evaluate(() => {
    const m = document.querySelector('meta[name="viewport"]').content, mais = document.querySelector("li.srow .stp.mais");
    const e = new Event("gesturestart", { cancelable: true });
    document.dispatchEvent(e);
    return { m, mais: mais ? getComputedStyle(mais).touchAction : "(sem botão)", corpo: getComputedStyle(document.body).touchAction, linha: getComputedStyle(document.querySelector("#lista li[data-id]") || document.body).touchAction, gesto: e.defaultPrevented };
  });
  confere(/maximum-scale=1/.test(z.m) && /user-scalable=no/.test(z.m), "viewport sem zoom: " + z.m);
  confere(z.mais === "manipulation" && z.corpo === "manipulation", "dois toques no + não fazem zoom (touch-action " + z.mais + ")");
  confere(z.linha === "pan-y", "linhas da lista continuam a deslizar (touch-action " + z.linha + ")");
  confere(z.gesto, "gesto de dois dedos bloqueado");

  // A) teclado na lista
  await page.click("#tabLista");
  await page.waitForTimeout(300);
  await page.click("#novo");
  await page.evaluate(() => window.__vvMudar(0, innerHeight - 336));
  await page.waitForTimeout(350);
  const tA = await barra();
  confere(tA.tec && tA.pe === "none", "a escrever: barra escondida (opacidade " + tA.op + ")");
  await page.evaluate(() => window.__vvMudar(300, innerHeight - 336)); // o iPhone desloca a parte visível
  await page.waitForTimeout(950); // passa dos 800 ms: continua escondida porque o teclado está visível
  confere((await barra()).tec, "a escrever há mais de 800 ms com teclado visível: continua escondida");
  // B) fecha o teclado e o iPhone fica desalinhado 330 px (o erro)
  const y0 = await page.evaluate(() => Math.round(scrollY));
  await page.evaluate(() => document.activeElement.blur());
  await page.evaluate(() => window.__vvMudar(330, null));
  await page.waitForTimeout(1000);
  const tB = await barra();
  const y1 = await page.evaluate(() => Math.round(scrollY));
  confere(tB.vv && tB.vt === "330px" && tB.vb === "330px" && tB.top - t0.top === 330 && !tB.tec, "teclado fechado com o erro: compensa 330 px (barra desceu " + (tB.top - t0.top) + ", visível=" + !tB.tec + ")");
  log.push("     scroll antes/depois do empurrão: " + y0 + " → " + y1);
  const faixa = await page.evaluate(() => getComputedStyle(document.body, "::before").transform);
  confere(/matrix\(1, 0, 0, 1, 0, 330\)/.test(faixa), "faixa de cima também desce: " + faixa);
  const toast = await page.evaluate(() => { const t = document.querySelector("#toast"); t.hidden = false; const v = getComputedStyle(t).transform; t.hidden = true; return v; });
  confere(/, 330\)$/.test(toast), "aviso também desce: " + toast);
  // C) o iPhone corrige-se sozinho (ao fazer scroll)
  await page.evaluate(() => window.__vvMudar(0, null));
  await page.waitForTimeout(120);
  const tC = await barra();
  confere(!tC.vv && tC.top === t0.top, "iPhone corrigiu-se: compensação sai logo (top " + tC.top + ")");
  // D) erro de 24 px (parte visível mais baixa do que a app)
  await page.evaluate(() => window.__vvMudar(0, innerHeight - 24));
  await page.waitForTimeout(700);
  const tD = await barra();
  confere(tD.vv && tD.vb === "-24px" && t0.top - tD.top === 24, "erro de 24 px: barra sobe 24 px (vb " + tD.vb + ")");
  await page.evaluate(() => window.__vvMudar(0, null));
  await page.waitForTimeout(150);
  // E) zoom com dois dedos: não mexe em nada
  await page.evaluate(() => window.__vvMudar(120, innerHeight / 2, 2));
  await page.waitForTimeout(700);
  const tE = await barra();
  confere(!tE.vv && tE.top === t0.top, "zoom com dois dedos: sem compensação");
  await page.evaluate(() => window.__vvMudar(0, null, 1));
  await page.waitForTimeout(400);
  // F) app volta do fundo desalinhada; folha de contar e régua
  await page.evaluate(() => { window.__vv.top = 330; document.dispatchEvent(new Event("visibilitychange")); });
  await page.waitForTimeout(800);
  confere((await barra()).vv, "app voltou desalinhada: compensa");
  // (no Chromium o ecrã não está mesmo desalinhado, por isso o que está fixo sai do ecrã: toques por JS)
  const tocar = (sel) => page.evaluate((s) => document.querySelector(s).click(), sel);
  await tocar("#tabStock");
  await page.waitForTimeout(400);
  const moz = page.locator("li.srow", { hasText: "Mozzarella Barra" });
  await moz.scrollIntoViewIfNeeded();
  await page.waitForTimeout(200);
  await moz.locator(".qv").click();
  await page.waitForSelector("#folha .rgo");
  await page.waitForTimeout(500);
  const fl = await page.evaluate(() => { const f = document.querySelector("#folha"), cs = getComputedStyle(f), r = f.getBoundingClientRect(), rg = document.querySelector("#folha .rgf"); return { top: cs.top, bottom: cs.bottom, rt: Math.round(r.top), rb: Math.round(r.bottom), regua: rg ? getComputedStyle(rg).touchAction : "?" }; });
  confere(fl.top === "330px" && fl.bottom === "-330px", "folha acompanha a parte visível: " + JSON.stringify(fl));
  confere(fl.regua === "pan-x", "régua continua a deslizar de lado (touch-action " + fl.regua + ")");
  await tocar("#folha .rgn");
  await page.waitForTimeout(250);
  const tF = await barra();
  confere(!tF.vv && tF.tec, "a escrever na régua: compensação desligada, barra escondida");
  await page.keyboard.type("2,5");
  await page.evaluate(() => document.activeElement.blur());
  await page.waitForTimeout(1000);
  const tG = await barra();
  confere(tG.vv && tG.vb === "330px" && !tG.tec, "régua fechada, iPhone ainda desalinhado: compensa outra vez");
  log.push("     régua mostra: " + (await page.textContent("#folha .rgv")));
  await page.evaluate(() => window.__vvMudar(0, null));
  await page.waitForTimeout(150);
  confere(!(await barra()).vv, "iPhone corrigiu-se com a folha aberta: compensação sai");
  await page.click("#flFechar");
  await page.waitForTimeout(500);
  // G) foco sem teclado (teclado físico): a barra volta ao fim de 800 ms
  await page.click("#tabLista");
  await page.waitForTimeout(300);
  await page.focus("#novo");
  await page.waitForTimeout(950);
  confere(!(await barra()).tec, "foco sem teclado no ecrã: barra volta");
  await page.evaluate(() => document.activeElement.blur());
  await page.waitForTimeout(500);
  // H) o campo desaparece sem avisar: a barra não fica escondida para sempre
  await page.evaluate(() => { const i = document.createElement("input"); i.id = "tmpCampo"; document.body.appendChild(i); i.focus(); window.__vvMudar(0, innerHeight - 336); });
  await page.waitForTimeout(300);
  await page.evaluate(() => { document.getElementById("tmpCampo").remove(); window.__vvMudar(0, null); });
  await page.waitForTimeout(1700);
  confere(!(await barra()).tec, "campo removido sem focusout: barra volta");
  // I) registo no Supabase (a fingir) e fora da app
  await page.waitForTimeout(900);
  const diag = await page.evaluate(() => { const l = window.__cs.get("config/_ecra"); return l ? { n: l.data.eventos.length, ev: l.data.eventos.map((e) => e.m + ":" + e.a), contas: l.data.contas, ecra: l.data.ecra } : null; });
  confere(diag && diag.n >= 3, "registo guardado: " + JSON.stringify(diag));
  const copia = await page.evaluate(() => localStorage.getItem("compras.copia.config") || "");
  confere(!copia.includes("_ecra"), "registo não entra nos dados da app (cópia local de config sem _ecra)");
  const estado = await page.evaluate(() => window.__csEcraEstado());
  log.push("     estado final: ativo=" + estado.ativo + " base=" + JSON.stringify(estado.base));
  await page.screenshot({ path: path.join(OUT, "e2-fim.png") });
  // J) escuro, normal
  await page.emulateMedia({ colorScheme: "dark" });
  await page.click("#tabStock");
  await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(OUT, "e3-escuro.png") });

  await browser.close();
  servidor.kill();
  console.log(log.join("\n"));
  console.log(falhas ? "\n" + falhas + " FALHA(S)" : "\ntudo certo");
})();

// Prova não feita: a massa C foi para o frio a 9 dez às 20:42 e a prova das 24 h ficou por fazer (ninguém em casa).
// Sexta, 11 dez às 18:05 a app tem de mostrar a prova das 48 h; marcar e desfazer «Não feita»; resultados, contas e exportar.
// A prova das 24 h vem marcada como antes deste botão (provada e naoFeita à mesma hora), como está nos dados reais.
const fs = require("fs"), path = require("path");
const { abrir, relatorio, DIR } = require("./apoio");
const { log, confere, fim } = relatorio();
const OUT = path.join(DIR, "out28");
fs.mkdirSync(OUT, { recursive: true });
process.on("unhandledRejection", (e) => { console.log(log.join("\n")); console.log("ERRO: " + String((e && e.message) || e).split("\n").slice(0, 3).join(" | ")); process.exit(1); });
const FRIO = 1796848962483, MARCA = 1797012104500;
const base = JSON.parse(fs.readFileSync(path.join(DIR, "dados-reais.json"), "utf8"));
const semente = base.map(([c, id, d]) => {
  if (c === "passos" && (id === "massa-A" || id === "massa-B")) d = { n: 1, nota: "", criado: 1796205837375, feitos: [], farinhaId: d.farinhaId, farinhaNome: d.farinhaNome };
  if (c === "passos" && id === "massa-C") d = { n: 1, nota: "Bolas: 2 de 300 g e 2 de 350 g", feitos: Array.from({ length: 11 }, (_, i) => String(i)), frioTs: FRIO, provas: { 24: { provada: MARCA, naoFeita: MARCA } }, receita: { bolas: 4, peso: 320, h: 64, sal: 2.75, fer: 0.5, azeite: 0, acucar: 0 }, descontado: true, usados: [], farinhaId: d.farinhaId, farinhaNome: d.farinhaNome };
  return [c, id, d];
});
(async () => {
  const { page, tocar, fechar, erros } = await abrir({ porta: 8785, semente, relogio: "2026-12-11T18:05:00Z", antes: () => {
    window.__ficheiros = [];
    Object.defineProperty(navigator, "canShare", { configurable: true, value: (d) => !!(d && d.files && d.files.length) });
    Object.defineProperty(navigator, "share", { configurable: true, value: async (d) => { window.__ficheiros.push({ nome: d.files[0].name, texto: await d.files[0].text() }); } });
  } });
  const doc = (k) => page.evaluate((x) => { const l = window.__cs.get(x); return l ? JSON.parse(JSON.stringify(l.data)) : null; }, k);
  const texto = (s) => page.evaluate((x) => { const e = document.querySelector(x); return e ? e.textContent.replace(/\s+/g, " ").trim() : ""; }, s);
  const agenda = () => page.evaluate(() => [...document.querySelectorAll("#pHoje .bwag li")].map((l) => l.textContent.replace(/\s+/g, " ").trim()));
  const linhas = () => page.evaluate(() => [...document.querySelectorAll("#folha ul.flprov li")].map((l) => ({ cls: l.className, txt: l.textContent.replace(/\s+/g, " ").trim(), nf: (l.querySelector(".flnf") || {}).textContent || "" })));
  const prova = async (d) => ((await doc("passos/massa-C")).provas || {})[d] || {};
  await page.addStyleTag({ content: "#toast{transition:none!important}" });

  // 1. Hoje: a seguir vem a prova das 48 h (a das 24 h não aparece em atraso)
  await page.waitForSelector('#pHoje [data-lote="massa-C"]', { timeout: 15000 });
  const ag = await agenda();
  confere(/Tirar C2 do frio/.test(ag[0] || "") && /18:42/.test(ag[0] || ""), "agenda: primeiro «" + (ag[0] || "?") + "»");
  confere(!ag.some((t) => /C1/.test(t)), "a C1 (24 h, não feita) não está na agenda: " + ag.length + " linhas");
  const linha = await texto('#pHoje .bwrow[data-lote="massa-C"]');
  confere(/0\/2 provadas/.test(linha), "provas da C: «" + linha + "» (a não feita não conta)");
  const pontos = await page.evaluate(() => [...document.querySelectorAll('#pHoje .bwrow[data-lote="massa-C"] .pd')].map((p) => p.className.replace("pd", "").trim() || "-"));
  confere(pontos[0] === "nf" && pontos[1] === "px" && pontos[2] === "-" && pontos[3] === "res", "pontos: " + pontos.join(" "));
  confere(/não feita/.test(await texto("#pHoje .bwleg")), "legenda com «não feita»");

  // 2. folha do lote: a 24 h aparece como não feita, as outras têm o botão
  confere(await tocar('#pHoje article[data-lote="massa-C"]'), "abre a massa C pelo Hoje");
  await page.waitForTimeout(500);
  let ls = await linhas();
  confere(ls.length === 3, "3 provas na folha");
  confere(/nf/.test(ls[0].cls) && /C1 · 24 h/.test(ls[0].txt) && /Não feita/.test(ls[0].txt) && ls[0].nf === "Desfazer" && !/Provada|Ficha/.test(ls[0].txt), "24 h: " + ls[0].txt);
  confere(/cnf/.test(ls[1].cls) && ls[1].nf === "Não feita" && /Fora do frio/.test(ls[1].txt), "48 h com o botão «Não feita»");
  confere(/cnf/.test(ls[2].cls) && ls[2].nf === "Não feita", "72 h com o botão «Não feita»");
  await page.screenshot({ path: path.join(OUT, "n1-folha.png") });

  // 3. marcar a 72 h como não feita: sai da agenda e dos avisos; desfazer pelo aviso
  await page.click('#folha ul.flprov li:nth-child(3) .flnf');
  await page.waitForTimeout(500);
  const p72 = await prova("72");
  confere(p72.naoFeita > 0 && !p72.provada, "passos/massa-C: provas.72.naoFeita = " + p72.naoFeita);
  confere((await texto("#toastTx")) === "Prova das 72 h marcada como não feita." && !(await page.isHidden("#undo")), "aviso: " + (await texto("#toastTx")));
  ls = await linhas();
  confere(/nf/.test(ls[2].cls) && ls[2].nf === "Desfazer", "a linha das 72 h passa a não feita");
  const avisos = await page.evaluate(() => eventosCalendario("massa-C").map((e) => e.tit));
  confere(avisos.join() === "Tirar C2 do frio,Provar C2 · 48 h", "avisos do calendário: " + avisos.join(" | "));
  await page.screenshot({ path: path.join(OUT, "n2-72-nao-feita.png") });
  await page.click("#undo");
  await page.waitForTimeout(500);
  const p72b = await prova("72");
  confere(!p72b.naoFeita && !p72b.provada, "desfazer pelo aviso: a 72 h volta");
  ls = await linhas();
  confere(/cnf/.test(ls[2].cls) && ls[2].nf === "Não feita", "a linha das 72 h tem outra vez o botão");

  // 4. «Desfazer» na 24 h marcada à moda antiga: sai também o «provada»; volta a aparecer em atraso
  await page.click("#folha ul.flprov li:nth-child(1) .flnf.des");
  await page.waitForTimeout(500);
  const p24 = await prova("24");
  confere(!p24.naoFeita && !p24.provada, "24 h desfeita: sem naoFeita e sem provada " + JSON.stringify(p24));
  ls = await linhas();
  confere(!/nf/.test(ls[0].cls.replace("cnf", "")) && ls[0].nf === "Não feita" && /Provada/.test(ls[0].txt), "a linha das 24 h volta ao normal");
  const ag2 = await page.evaluate(() => agendaLotes().map((e) => e.bola + "·" + e.d));
  confere(ag2[0] === "C1·24", "agenda com a C1 outra vez à frente: " + ag2.join(" "));

  // 5. marcar de novo pelo botão (como vai ficar daqui para a frente)
  await page.click("#folha ul.flprov li:nth-child(1) .flnf");
  await page.waitForTimeout(500);
  const p24b = await prova("24");
  confere(p24b.naoFeita > 0 && !p24b.provada, "24 h não feita outra vez, sem «provada»");
  confere(await tocar("#flFechar"), "fecha a folha");
  await page.waitForTimeout(300);

  // 6. Resultados: a 24 h não tem ficha para abrir; exportar diz «não feita»
  await tocar("#tabPizzas");
  await page.waitForTimeout(500);
  const cel = await page.evaluate(() => { const r = [...document.querySelectorAll("#pzPassos .fcres tbody tr")].find((tr) => /C/.test(tr.querySelector("th").textContent)); return r ? [...r.querySelectorAll("td")].map((td) => (td.querySelector(".fcnf") ? "nf:" + td.querySelector(".fcnf").getAttribute("aria-label") : td.querySelector("button") ? "btn" : "-")) : []; });
  confere(cel[0] === "nf:C1 · 24 h: não feita" && cel[1] === "btn" && cel[2] === "btn", "resultados: " + cel.join(" | "));
  await page.screenshot({ path: path.join(OUT, "n3-resultados.png"), fullPage: false });
  confere(await tocar("#pzPassos .fcexp"), "exportar as provas");
  await page.waitForTimeout(600);
  const csv = await page.evaluate(() => (window.__ficheiros.slice(-1)[0] || {}).texto || "");
  const l24 = csv.split("\r\n").find((l) => /;24 h;C1;/.test(l)) || "";
  confere(/;24 h;C1;;não feita;/.test(l24), "CSV: " + l24.split(";").slice(4, 8).join(";"));

  fim(erros);
  await fechar();
  process.exit(0);
})();

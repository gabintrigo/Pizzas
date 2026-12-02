// Ensaios: marcar lotes que correram mal, recomeçar do zero, desfazer, ver, repor e apagar; «Ao abrir» na ficha.
// Dados reais (lotes A e B no frio desde 28 nov), com provas tiradas como no iPhone, uma ficha com foto e a sessão do dia.
const fs = require("fs"), path = require("path");
const { abrir, relatorio, DIR } = require("./apoio");
const { log, confere, fim } = relatorio();
const OUT = path.join(DIR, "out27");
fs.mkdirSync(OUT, { recursive: true });
process.on("unhandledRejection", (e) => { console.log(log.join("\n")); console.log("ERRO: " + String((e && e.message) || e).split("\n").slice(0, 3).join(" | ")); process.exit(1); });
const base = JSON.parse(fs.readFileSync(path.join(DIR, "dados-reais.json"), "utf8"));
const semente = base.map(([c, id, d]) => {
  if (c === "passos" && id === "massa-A") d = { ...d, provas: { 24: { tirada: d.frioTs + 22 * 3600e3, ficha: { sai: {}, v20: {}, abriu: "rija", nota: "Não esticava", fotos: ["data:image/jpeg;base64,AAAA"], ts: 1 } }, 48: { tirada: d.frioTs + 47 * 3600e3 } } };
  if (c === "passos" && id === "massa-B") d = { ...d, provas: { 24: { tirada: d.frioTs + 21 * 3600e3 }, 48: { tirada: d.frioTs + 46 * 3600e3 } } };
  return [c, id, d];
}).concat([["passos", "sessao-A1h24-B1h24", { feitos: ["frio.0"], tempos: { "frio.0": 1795947742612 } }]]);
(async () => {
  const { page, tocar, fechar, erros } = await abrir({ porta: 8784, semente, antes: () => {
    window.__ficheiros = [];
    Object.defineProperty(navigator, "canShare", { configurable: true, value: (d) => !!(d && d.files && d.files.length) });
    Object.defineProperty(navigator, "share", { configurable: true, value: async (d) => { window.__ficheiros.push({ nome: d.files[0].name, texto: await d.files[0].text() }); } });
  } });
  const doc = (k) => page.evaluate((x) => { const l = window.__cs.get(x); return l ? JSON.parse(JSON.stringify(l.data)) : null; }, k);
  const texto = (s) => page.evaluate((x) => { const e = document.querySelector(x); return e ? e.textContent.replace(/\s+/g, " ").trim() : ""; }, s);
  const lotes = () => page.evaluate(() => [...document.querySelectorAll('#pzPassos ul.sel [data-w="massa"][data-id]')].filter((b) => /^massa-[AB]$/.test(b.dataset.id)).map((b) => b.textContent.replace(/\s+/g, " ").trim()));
  await page.addStyleTag({ content: "#toast{transition:none!important}" });

  // 1. folha do lote A (pelo Hoje) tem «Foi um ensaio»
  await page.waitForSelector('#pHoje [data-lote="massa-A"]', { timeout: 15000 });
  confere(await tocar('#pHoje [data-lote="massa-A"]'), "abre o lote A pelo Hoje");
  await page.waitForTimeout(500);
  confere(!!(await page.$('#folha [data-f="ensaio"]')), "folha do lote no frio: botão «Foi um ensaio»");
  await page.click('#folha [data-f="ensaio"]');
  await page.waitForTimeout(400);
  const conf = { k: await texto("#flK"), tit: await texto("#flTit"), sub: await texto("#flC .flsub"), b: await page.isChecked('#folha .enoutro[value="massa-B"]'), bot: await texto('#folha [data-en="sim"]') };
  confere(conf.k === "Foi um ensaio" && /^Massa A/.test(conf.tit), "confirmar: " + conf.k + " | " + conf.tit);
  confere(/etiquetas A1 a A4 e a mesma receita/.test(conf.sub) && /O stock não muda/.test(conf.sub), "explica o que acontece: " + conf.sub.slice(0, 90) + "…");
  confere(conf.b && conf.bot === "Marcar os 2 como ensaio", "a B (mesmo dia) já vem escolhida: " + conf.bot);
  await page.fill("#folha .entx", "Só 2 ou 3 das 8 bolas abriram bem: umas não esticavam, outras rasgavam.");
  await page.screenshot({ path: path.join(OUT, "e1-confirmar.png") });
  await page.click('#folha [data-en="sim"]');
  await page.waitForTimeout(700);

  // 2. cópia guardada, lotes do zero, sessão do dia apagada
  const ens = await doc("config/ensaios");
  const eA = ens && ens.lista.find((e) => e.id === "massa-A"), eB = ens && ens.lista.find((e) => e.id === "massa-B");
  confere(ens && ens.lista.length === 2 && eA && eB && eA.em === eB.em, "config/ensaios com A e B");
  confere(eA && /umas não esticavam/.test(eA.motivo) && eA.passos.frioTs > 0 && eA.passos.provas["48"].tirada > 0 && eA.passos.descontado === true, "a cópia da A tem o motivo, as horas e as provas");
  confere(eA && eA.passos.provas["24"].ficha.fotos.length === 0 && eA.passos.provas["24"].ficha.fotosN === 1 && eA.passos.provas["24"].ficha.abriu === "rija", "a ficha vai sem a foto (fotosN = 1)");
  confere(eA && eA.sessoes && eA.sessoes["sessao-A1h24-B1h24"] && eA.bolas.join() === "A1,A2,A3,A4", "sessão do dia e etiquetas guardadas");
  const pA = await doc("passos/massa-A"), pB = await doc("passos/massa-B"), ses = await doc("passos/sessao-A1h24-B1h24");
  confere(pA && pA.feitos.length === 0 && !pA.frioTs && !pA.provas && !pA.descontado && pA.n === 1 && pA.farinhaNome === "Espiga T65", "passos/massa-A recomeça do zero (fica a farinha): " + JSON.stringify(pA).slice(0, 110));
  confere(pB && pB.feitos.length === 0 && !pB.frioTs && pB.farinhaNome === "Napolitana T00 W250", "passos/massa-B também");
  confere(ses === null, "a sessão do dia do ensaio foi apagada");
  const stockA = await page.evaluate(() => { const s = [...window.__cs.values()].find((l) => l.col === "stock" && l.id === "xftexv6wlsfy54fuza6p"); return s ? s.data.qtd : null; });
  const stockA0 = (base.find(([c, id]) => c === "stock" && id === "xftexv6wlsfy54fuza6p") || [])[2];
  confere(stockA0 && String(stockA) === String(stockA0.qtd), "o stock da farinha não volta (" + stockA + ")");
  confere(/Massas A e B marcadas como ensaio\. Recomeçam do zero\./.test(await texto("#toastTx")) && !(await page.isHidden("#undo")), "aviso: " + (await texto("#toastTx")));

  // 3. o que se vê: lotes por fazer, sem resultados, secção Ensaios, Hoje sem lotes no frio
  await tocar("#tabPizzas");
  await page.waitForTimeout(400);
  const ls = await lotes();
  confere(ls.length === 2 && ls.every((x) => /Por fazer · 4 bolas de 160 g/.test(x)), "Lotes: " + ls.join(" | "));
  const secs = await page.evaluate(() => [...document.querySelectorAll("#pzPassos .h2.pzh")].map((h) => h.textContent.replace(/\s+/g, " ").trim()));
  confere(!secs.some((s) => /Resultados|Próximas provas/.test(s)) && secs.some((s) => /^Ensaios\s*2$/.test(s)), "secções: " + secs.join(" | "));
  confere(await page.evaluate(() => !document.querySelector("#pzPassos .pzens").open), "Ensaios começa fechado");
  confere((await texto("#nHoje")) === "", "Hoje: nenhum lote no frio (sem número no separador)");

  // 4. desfazer: tudo volta
  await page.click("#undo");
  await page.waitForTimeout(700);
  const pA2 = await doc("passos/massa-A"), ens2 = await doc("config/ensaios"), ses2 = await doc("passos/sessao-A1h24-B1h24");
  confere(pA2 && pA2.frioTs > 0 && pA2.provas["24"].ficha.fotos.length === 1 && (await doc("passos/massa-B")).frioTs > 0, "desfazer: A e B voltam ao frio, com a foto");
  confere(ens2 && ens2.lista.length === 0 && ses2 && ses2.feitos[0] === "frio.0", "desfazer: sem ensaios e a sessão de volta");
  confere((await lotes()).every((x) => /No frio desde/.test(x)), "Lotes no frio outra vez");

  // 5. pelos Resultados («Esta ronda foi um ensaio»), só a A: tirar a B da escolha
  confere(await tocar("#pzPassos .fcens"), "Resultados: botão «Esta ronda foi um ensaio»");
  await page.waitForTimeout(500);
  confere((await texto("#flK")) === "Foi um ensaio" && await page.isChecked('#folha .enoutro[value="massa-B"]'), "abre a confirmação com a A e a B");
  await page.click('#folha .enoutro[value="massa-B"]');
  confere((await texto('#folha [data-en="sim"]')) === "Marcar como ensaio", "sem a B: «Marcar como ensaio»");
  await page.click('#folha [data-en="sim"]');
  await page.waitForTimeout(700);
  await tocar("#tabPizzas");
  await page.waitForTimeout(300);
  const ls2 = await lotes(), ses3 = await doc("passos/sessao-A1h24-B1h24");
  confere(/Por fazer/.test(ls2[0] || "") && /No frio desde/.test(ls2[1] || ""), "só a A recomeça: " + ls2.join(" | "));
  confere(ses3 && ses3.feitos[0] === "frio.0", "a sessão do dia fica (também é da B, que continua)");
  confere(/^Massa A marcada como ensaio\. Recomeça do zero\.$/.test(await texto("#toastTx")), "aviso: " + (await texto("#toastTx")));

  // 6. ver o ensaio e repor
  await page.evaluate(() => { const d = document.querySelector("#pzPassos .pzens"); d.open = true; d.scrollIntoView(); window.scrollBy(0, -80); });
  await page.waitForTimeout(300);
  const linha = await texto("#pzPassos .pzens [data-ens]");
  confere(/Massa A · Espiga T65/.test(linha) && /No frio a 28 nov/.test(linha) && /umas não esticavam|Recomeça|provas tiradas/.test(linha), "linha do ensaio: " + linha);
  await page.screenshot({ path: path.join(OUT, "e2-ensaios.png") });
  await page.evaluate(() => document.querySelector("#pzPassos .pzens [data-ens]").click());
  await page.waitForTimeout(400);
  const ver = { k: await texto("#flK"), provas: await page.evaluate(() => [...document.querySelectorAll("#folha .enprov li")].map((l) => l.textContent.replace(/\s+/g, " ").trim())), repor: !!(await page.$('#folha [data-ensf="repor"]')) };
  confere(ver.k === "Ensaio" && ver.provas.length === 3 && /^A1 · 24 h/.test(ver.provas[0]) && /rija, encolhe/.test(ver.provas[0]) && /«Não esticava»/.test(ver.provas[0]) && /Não chegou a sair do frio/.test(ver.provas[2]), "folha do ensaio: " + ver.provas.join(" | "));
  confere(ver.repor, "dá para repor (o lote ainda não recomeçou)");
  await page.screenshot({ path: path.join(OUT, "e3-ensaio.png") });
  await page.click('#folha [data-ensf="repor"]');
  await page.waitForTimeout(600);
  const pA3 = await doc("passos/massa-A");
  confere(pA3 && pA3.frioTs > 0 && pA3.provas["48"].tirada > 0 && (await doc("config/ensaios")).lista.length === 0, "repor: a A volta ao frio com as provas (sem a foto)");
  confere(/Massa A voltou aos lotes/.test(await texto("#toastTx")), "aviso: " + (await texto("#toastTx")));

  // 7. marcar outra vez, recomeçar a A e já não dá para repor; apagar e desfazer
  await tocar("#tabHoje");
  await page.waitForSelector('#pHoje [data-lote="massa-A"]', { timeout: 15000 });
  confere(await tocar('#pHoje [data-lote="massa-A"]'), "a A está outra vez no Hoje");
  await page.waitForTimeout(500);
  await page.click('#folha [data-f="ensaio"]');
  await page.waitForTimeout(300);
  await page.click('#folha .enoutro[value="massa-B"]');
  await page.click('#folha [data-en="sim"]');
  await page.waitForTimeout(700);
  await page.evaluate(() => { const p = window.__cs.get("passos/massa-A"); window.__externo("passos", "massa-A", { ...p.data, feitos: ["0", "1"] }); });
  await page.waitForTimeout(500);
  await tocar("#tabPizzas");
  await page.waitForTimeout(300);
  await page.evaluate(() => { const d = document.querySelector("#pzPassos .pzens"); if (d) d.open = true; const b = document.querySelector("#pzPassos .pzens [data-ens]"); if (b) b.click(); });
  await page.waitForTimeout(400);
  const semRepor = { repor: !!(await page.$('#folha [data-ensf="repor"]')), quem: await texto("#folha .quem") };
  log.push("     (passos da A mudados no mock: " + JSON.stringify((await doc("passos/massa-A")).feitos) + ")");
  confere(!semRepor.repor && /já recomeçou/.test(semRepor.quem), "lote recomeçado: sem «Repor» · " + semRepor.quem);
  await page.click('#folha [data-ensf="apagar"]');
  await page.waitForTimeout(600);
  confere((await doc("config/ensaios")).lista.length === 0 && /Ensaio apagado/.test(await texto("#toastTx")), "apagar o ensaio");
  await page.click("#undo");
  await page.waitForTimeout(600);
  confere((await doc("config/ensaios")).lista.length === 1, "desfazer o apagar");

  // 8. ficha: só «Rasgou» já conta como provada e aparece nos resultados e no Excel
  await page.evaluate(() => { const b = document.querySelector('.fcabrir[data-fclote="massa-B"][data-d="24"]'); if (b) b.click(); });
  await page.waitForTimeout(400);
  confere((await texto("#flK")) === "Ficha de prova", "abre a ficha da B1");
  const ordem = await page.evaluate(() => [...document.querySelectorAll("#folha .flh3, #folha .flcampo > span")].map((x) => x.textContent));
  confere(ordem.slice(0, 4).join(" > ") === "Ao abrir a bola > Tempo de forno > À saída do forno > Aos 20 minutos, na caixa", "ficha pela ordem do serviço: " + ordem.slice(0, 4).join(" > "));
  await page.click('#folha [data-fa="rasga"]');
  await page.screenshot({ path: path.join(OUT, "e4-ficha.png") });
  await page.click('#folha [data-fc="guardar"]');
  await page.waitForTimeout(600);
  const pv = ((await doc("passos/massa-B")).provas || {})["24"] || {};
  confere(pv.ficha && pv.ficha.abriu === "rasga" && pv.provada > 0, "B1: «Rasgou» guardado e marcada como provada");
  const cel = await page.evaluate(() => { const b = document.querySelector('.fcabrir[data-fclote="massa-B"][data-d="24"]'); return b ? { t: b.textContent, c: b.className, a: b.getAttribute("aria-label") } : null; });
  confere(cel && cel.t === "RasgouB1" && /\bso\b/.test(cel.c) && /\bmal\b/.test(cel.c), "Resultados: " + JSON.stringify(cel));
  await page.evaluate(() => document.querySelector(".fcexp").click());
  await page.waitForTimeout(400);
  const f = await page.evaluate(() => window.__ficheiros.shift());
  const lp = f ? f.texto.replace(/^﻿/, "").trim().split("\r\n") : [];
  confere(/;Nota;Ao abrir;Crocância à saída;/.test(lp[0] || "") && !/Elasticidade/.test(lp[0] || ""), "Excel: coluna «Ao abrir»");
  confere(lp.some((l) => /^Massa B;[^;]*;[^;]*;[^;]*;24 h;B1;[^;]*;[^;]*;;Rasgou;/.test(l)), "Excel: B1 rasgou, sem nota");
  await page.emulateMedia({ colorScheme: "dark" });
  await page.evaluate(() => { const b = document.querySelector('.fcabrir[data-fclote="massa-B"][data-d="24"]'); if (b) b.click(); });
  await page.waitForTimeout(400);
  await page.screenshot({ path: path.join(OUT, "e5-ficha-escuro.png") });
  await fechar();
  fim(erros);
})();

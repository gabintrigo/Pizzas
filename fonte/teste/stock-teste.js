// Stock: nomes curtos (com o modelo), mínimo que põe na lista sozinho, prazo dos frescos, número útil na barra, preço à vista na revisão das fotos.
const path = require("path"), fs = require("fs");
const { abrir, relatorio, DIR } = require("./apoio");
const OUT = path.join(DIR, "out24");
fs.mkdirSync(OUT, { recursive: true });
const { log, confere, fim } = relatorio();
process.on("unhandledRejection", (e) => { console.log(log.join("\n")); console.log("ERRO: " + String((e && e.message) || e).split("\n").slice(0, 3).join(" | ")); process.exit(1); });
const CURTOS = {
  "Farinha Napolitana T00 W300 para Pizza Profissional": ["Farinha T00 W300", null],
  "Farinha Napolitana T00 Pizza Profissional (W 250)": ["Farinha T00 W250", null],
  "Farinha de Trigo Espiga Tipo 65": ["Farinha T65", "Espiga"],
  "Queijo Mozzarella Barra Manuel Amaro Caetano": ["Mozzarella em barra", "Manuel Amaro Caetano"],
  "Rúcula Selvagem Auchan folhas baby lavada": ["Rúcula selvagem", "Auchan"],
  "Manjericão fresco Aromáticas Vivas": ["Manjericão fresco", "Aromáticas Vivas"]
};
const iso = (d) => { const x = new Date(Date.now() + d * 864e5); return x.getFullYear() + "-" + String(x.getMonth() + 1).padStart(2, "0") + "-" + String(x.getDate()).padStart(2, "0"); };
let pedidos = [];
(async () => {
  const { page, ctx, tocar, fechar, erros } = await abrir({ porta: 8779 });
  await ctx.route("https://goohkjdmrwehuwkmekel.supabase.co/functions/v1/compras-ler", async (r) => {
    const corpo = JSON.parse(r.request().postData() || "{}");
    pedidos.push(corpo);
    await new Promise((x) => setTimeout(x, 200));
    let json;
    if (/nome curto para a lista do stock/.test(corpo.prompt) && /Produtos:/.test(corpo.prompt)) {
      const lista = JSON.parse(corpo.prompt.slice(corpo.prompt.indexOf("Produtos:") + 9).trim());
      json = { nomes: lista.filter((p) => CURTOS[p.nome]).map((p) => ({ id: p.id, curto: CURTOS[p.nome][0], marca: CURTOS[p.nome][1] })) };
    } else json = { loja: null, data: null, iva: null, itens: [
      { nome: "Burrata Pugliese Granarolo 125 g", curto: "Burrata", marca: "Granarolo", qtd: 0.25, unidade: "kg", total: null, cat: "queijo", validade: iso(4) },
      { nome: "Rúcula Selvagem Auchan folhas baby lavada", curto: "Rúcula selvagem", marca: "Auchan", qtd: 0.1, unidade: "kg", total: null, cat: "recheios", validade: iso(2) }
    ] };
    r.fulfill({ contentType: "application/json", body: JSON.stringify({ json }) });
  });
  const st = (re) => page.evaluate((r) => { const l = [...window.__cs.values()].find((x) => x.col === "stock" && new RegExp(r).test(x.data.nome)); return l ? { id: l.id, ...l.data } : null; }, re.source);
  const linha = (id) => page.evaluate((i) => { const li = document.querySelector('#stockLista li[data-id="' + i + '"]'); return li ? li.querySelector("div").textContent.replace(/\s+/g, " ").trim() : null; }, id);
  const toast = () => page.evaluate(() => (document.querySelector("#toast").hidden ? "" : document.querySelector("#toastTx").textContent));
  await tocar("#tabStock");
  await page.waitForTimeout(600);
  confere((await page.textContent("#nStock")).trim() === "", "barra: sem número quando nada pede atenção (antes: 16 produtos)");
  const card = await page.evaluate(() => (document.querySelector("#stockLista .scurto") || {}).textContent || "");
  confere(/Nomes mais curtos/.test(card) && /nomes vêm inteiros do rótulo/.test(card), "aparece o cartão dos nomes curtos: " + card.slice(0, 90));
  await page.screenshot({ path: path.join(OUT, "s1-cartao.png") });
  // encurtar
  await page.click("#sCurtos");
  await page.waitForTimeout(900);
  const moz = await st(/Mozzarella Barra/), esp = await st(/Espiga/);
  confere(moz.curto === "Mozzarella em barra" && moz.marca === "Manuel Amaro Caetano" && esp.curto === "Farinha T65", "nomes curtos guardados (o do rótulo fica)");
  confere(/6 nomes encurtados/.test(await toast()), "aviso: " + (await toast()));
  const lm = await linha(moz.id);
  confere(/^Mozzarella em barraManuel Amaro Caetano · sem preço/.test(lm), "linha do stock: nome curto, marca e «sem preço» por baixo: " + lm);
  confere(/^Nomes mais curtos10 nomes/.test(await page.evaluate(() => (document.querySelector("#stockLista .scurto") || {}).textContent || "")), "o cartão conta só os que faltam (10)");
  await page.screenshot({ path: path.join(OUT, "s2-curtos.png") });
  const pedidoCurtos = pedidos.find((p) => /Produtos:/.test(p.prompt));
  confere(pedidoCurtos && pedidoCurtos.imagens.length === 0, "pedido ao modelo só com texto");
  // folha do produto: mínimo acima do que há → vai para a lista
  await page.evaluate((id) => document.querySelector('#stockLista li[data-id="' + id + '"] .nm').click(), moz.id);
  await page.waitForSelector("#folha .pdmin");
  const fl = await page.evaluate(() => ({ tit: document.querySelector("#flTit").textContent, curto: document.querySelector("#folha .pdcurto").value, marca: document.querySelector("#folha .pdmarca").value, nome: document.querySelector("#folha .pdnome").value }));
  confere(fl.tit === "Mozzarella em barra" && fl.curto === "Mozzarella em barra" && fl.marca === "Manuel Amaro Caetano" && /Manuel Amaro Caetano/.test(fl.nome), "folha do produto com nome curto, marca e nome do rótulo");
  await page.fill("#folha .pdmin", "3,5");
  await page.fill("#folha .pdpreco", "7,90");
  await page.screenshot({ path: path.join(OUT, "s3-folha.png") });
  await page.click('#folha [data-if="pguardar"]');
  await page.waitForTimeout(600);
  const moz2 = await st(/Mozzarella Barra/), itM = await page.evaluate(() => [...window.__cs.values()].filter((l) => l.col === "itens" && /Mozzarella Barra/.test(l.data.nome)).map((l) => l.data));
  confere(moz2.min === 3.5 && moz2.custo === 7.9 && itM.length === 1 && itM[0].feito === false && /A acabar/.test(itM[0].nota), "mínimo 3,5 kg com 3,086 kg: foi para a lista (" + JSON.stringify(itM[0] && { nota: itM[0].nota, lojas: itM[0].lojas }) + ")");
  confere(/Está abaixo do mínimo: foi para a lista/.test(await toast()) && /A acabar/.test(await linha(moz.id)), "aviso e etiqueta «A acabar»: " + (await toast()));
  confere((await page.textContent("#nStock")).trim() === "1", "barra do Stock: 1 a pedir atenção");
  await page.click("#undo");
  await page.waitForTimeout(500);
  confere(!(await page.evaluate(() => [...window.__cs.values()].some((l) => l.col === "itens" && /Mozzarella Barra/.test(l.data.nome)))), "desfazer tira-o da lista");
  // descer abaixo do mínimo com o −
  await page.evaluate((id) => document.querySelector('#stockLista li[data-id="' + id + '"] .nm').click(), esp.id);
  await page.waitForSelector("#folha .pdmin");
  await page.fill("#folha .pdmin", "4,55");
  await page.click('#folha [data-if="pguardar"]');
  await page.waitForTimeout(500);
  confere(!(await page.evaluate(() => [...window.__cs.values()].some((l) => l.col === "itens" && /Espiga Tipo 65/.test(l.data.nome)))), "4,6 kg com mínimo 4,55: ainda não vai para a lista");
  await page.evaluate((id) => document.querySelector('#stockLista li[data-id="' + id + '"] .menos').click(), esp.id);
  await page.waitForTimeout(600);
  const itE = await page.evaluate(() => [...window.__cs.values()].filter((l) => l.col === "itens" && /Espiga Tipo 65/.test(l.data.nome)).map((l) => l.data));
  confere(itE.length === 1 && /Farinha T65 está a acabar: foi para a lista/.test(await toast()) && (await st(/Espiga/)).qtd === 4.5, "com o − passa para 4,5: foi sozinho para a lista · " + (await toast()));
  // prazo dos frescos
  const ruc = await st(/Rúcula/), man = await st(/Manjeric/);
  for (const [s, d] of [[ruc, 1], [man, -1]]) {
    await page.evaluate((id) => document.querySelector('#stockLista li[data-id="' + id + '"] .nm').click(), s.id);
    await page.waitForSelector("#folha .pdval");
    await page.fill("#folha .pdval", iso(d));
    await page.click('#folha [data-if="pguardar"]');
    await page.waitForTimeout(500);
  }
  const lr = await linha(ruc.id), lmj = await linha(man.id);
  confere(/Usar até amanhã/.test(lr) && /Passou do prazo/.test(lmj) && (await st(/Rúcula/)).validade === iso(1), "prazo: «" + lr.split("·").pop().trim() + "» e «" + lmj.split("·").pop().trim() + "»");
  confere((await page.textContent("#nStock")).trim() === "4", "barra do Stock: 4 (mozzarella e farinha a acabar, rúcula amanhã, manjericão fora do prazo)");
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: path.join(OUT, "s4-prazos.png"), fullPage: true });
  // Hoje: o widget do stock avisa
  await tocar("#tabHoje");
  await page.waitForTimeout(700);
  const bw = await page.evaluate(() => (document.querySelector(".bwstock") || {}).textContent || "");
  confere(/a acabar|prazo/i.test(bw), "no Hoje, o cartão do Stock avisa: " + bw.replace(/\s+/g, " ").slice(0, 80));
  await tocar("#tabStock");
  await page.waitForTimeout(400);
  // fotos: preço à vista em cada linha
  await page.setInputFiles("#fFotos", path.join(DIR, "foto-fatura.jpg"));
  await page.waitForSelector("#revOk", { timeout: 8000 });
  const rv = await page.evaluate(() => ({ precos: document.querySelectorAll("#ler .rv > .rvp input").length, dica: document.querySelector("#ler .dica").textContent, resumo: [...document.querySelectorAll("#ler .rvm")].map((x) => x.textContent) }));
  confere(rv.precos === 2 && /Escreve à direita o que pagaste/.test(rv.dica) && rv.resumo.every((x) => /até/.test(x)), "revisão: preço à vista em cada linha, dica e validade lida: " + JSON.stringify(rv));
  await page.fill("#ler .rv:nth-child(1) .tf", "3,98");
  await page.screenshot({ path: path.join(OUT, "s5-revisao.png") });
  await page.click("#revOk");
  await page.waitForTimeout(800);
  const bur = await st(/Burrata/), ruc2 = await st(/Rúcula/);
  confere(bur && bur.curto === "Burrata" && bur.marca === "Granarolo" && bur.validade === iso(4) && bur.custo === 15.92, "burrata entrou com nome curto, marca, validade e 15,92 €/kg: " + JSON.stringify(bur && { curto: bur.curto, custo: bur.custo, validade: bur.validade }));
  confere(ruc2.validade === iso(2) && Math.abs(ruc2.qtd - 0.2) < 1e-9, "rúcula somada (0,2 kg) e com a validade nova");
  await fechar();
  // escuro: lista do stock e folha
  const s2 = await abrir({ porta: 8780, escuro: true });
  await s2.tocar("#tabStock");
  await s2.page.waitForTimeout(600);
  await s2.page.screenshot({ path: path.join(OUT, "s6-escuro.png") });
  await s2.fechar();
  fim(erros.concat(s2.erros));
})();

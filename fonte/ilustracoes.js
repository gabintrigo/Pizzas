/* ---------- Ilustrações dos passos ---------- */
let ilN = 0;
const ilP = (d, c) => '<path class="' + (c || "s") + '" d="' + d + '"/>';
const ilC = (cx, cy, r, c) => '<circle class="' + (c || "s") + '" cx="' + cx + '" cy="' + cy + '" r="' + r + '"/>';
const ilR = (x, y, w, h, rx, c) => '<rect class="' + (c || "s") + '" x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + rx + '"/>';
const ilE = (cx, cy, rx, ry, c) => '<ellipse class="' + (c || "s") + '" cx="' + cx + '" cy="' + cy + '" rx="' + rx + '" ry="' + ry + '"/>';
const ilT = (x, y, t, c) => '<text class="' + (c || "tx") + '" x="' + x + '" y="' + y + '" text-anchor="middle">' + esc(t) + "</text>";
const ilSvg = (c) => '<svg class="il" viewBox="0 0 320 200" aria-hidden="true" focusable="false">' + c + "</svg>";
const ilBalcao = () => ilP("M24 170H296", "s fino");
const ilSombra = (cx, rx) => ilE(cx, 171, rx, 5, "f-sombra");
function ilSeta(x1, y1, x2, y2, c) {
  const a = Math.atan2(y2 - y1, x2 - x1), k = 9;
  const p1 = [x2 - k * Math.cos(a - 0.5), y2 - k * Math.sin(a - 0.5)], p2 = [x2 - k * Math.cos(a + 0.5), y2 - k * Math.sin(a + 0.5)];
  return ilP("M" + x1 + " " + y1 + "L" + x2 + " " + y2 + "M" + p1[0].toFixed(1) + " " + p1[1].toFixed(1) + "L" + x2 + " " + y2 + "L" + p2[0].toFixed(1) + " " + p2[1].toFixed(1), c || "s ac");
}
function ilCurva(d, x2, y2, ang, c) {
  const k = 9, p1 = [x2 - k * Math.cos(ang - 0.5), y2 - k * Math.sin(ang - 0.5)], p2 = [x2 - k * Math.cos(ang + 0.5), y2 - k * Math.sin(ang + 0.5)];
  return ilP(d + "M" + p1[0].toFixed(1) + " " + p1[1].toFixed(1) + "L" + x2 + " " + y2 + "L" + p2[0].toFixed(1) + " " + p2[1].toFixed(1), c || "s ac");
}
function ilBalanca(cx, txt) {
  return ilSombra(cx, 70) + ilR(cx - 72, 132, 144, 10, 5, "s f-metal") + ilR(cx - 62, 142, 124, 28, 9, "s f-sup") +
    ilR(cx - 36, 148, 72, 16, 4, "f-ecra") + ilT(cx, 160.5, txt, "tx-ecra");
}
function ilTigela(cx, y, w, cls) {
  const h = w * 0.42;
  return ilP("M" + (cx - w / 2) + " " + y + "C" + (cx - w / 2) + " " + (y + h * 1.3) + " " + (cx + w / 2) + " " + (y + h * 1.3) + " " + (cx + w / 2) + " " + y + "Z", "s " + (cls || "f-sup"));
}
function ilMonte(cx, y, w, alt, cls) { return ilP("M" + (cx - w / 2) + " " + y + "Q" + cx + " " + (y - alt * 2) + " " + (cx + w / 2) + " " + y + "Z", "s " + cls); }
function ilFloco(x, y, r) {
  let d = "";
  for (const a of [0, 60, 120]) { const t = (a * Math.PI) / 180, dx = Math.cos(t) * r, dy = Math.sin(t) * r; d += "M" + (x - dx).toFixed(1) + " " + (y - dy).toFixed(1) + "L" + (x + dx).toFixed(1) + " " + (y + dy).toFixed(1); }
  return ilP(d, "s az");
}
function ilRelogio(cx, cy, r, txt) {
  return ilC(cx, cy, r, "s f-sup") + ilP("M" + cx + " " + cy + "V" + (cy - r * 0.58) + "M" + cx + " " + cy + "L" + (cx + r * 0.45) + " " + (cy + r * 0.2), "s ac") +
    ilC(cx, cy - r - 4, 3.5, "s f-sup") + (txt ? ilT(cx, cy + r + 22, txt, "tx tx-ac") : "");
}
function ilChip(cx, y, txt) { const w = 14 + txt.length * 9.2; return ilR(cx - w / 2, y - 15, w, 26, 13, "f-ac") + ilT(cx, y + 3, txt, "tx tx-chip"); }
function ilBola(cx, cy, rx, ry) { return ilSombra(cx, rx * 0.9) + ilE(cx, cy, rx, ry, "s f-massa") + ilP("M" + (cx - rx * 0.5) + " " + (cy - ry * 0.45) + "Q" + (cx - rx * 0.1) + " " + (cy - ry * 0.85) + " " + (cx + rx * 0.35) + " " + (cy - ry * 0.6), "s brilho"); }
function ilCaixa(x, y, rot, comBola, tampa) {
  return (comBola ? ilE(x + 30, y + 30, 22, 12, "s f-massa") : "") + ilR(x, y, 60, 44, 9, "s f-caixa") + (tampa === false ? "" : ilR(x - 4, y - 9, 68, 11, 5, "s f-tampa")) +
    (rot ? ilR(x + 14, y + 26, 32, 14, 3, "f-etiqueta") + ilT(x + 30, y + 37, rot, "tx tx-et") : "");
}
function ilFrigorifico(x, comFloco) {
  return ilSombra(x + 45, 48) + ilR(x, 20, 90, 150, 14, "s f-sup") + ilP("M" + x + " 70H" + (x + 90), "s") + ilP("M" + (x + 74) + " 36V56M" + (x + 74) + " 86V120", "s") +
    (comFloco ? ilFloco(x + 36, 45, 11) : "") + ilT(x + 40, 132, "4 °C", "tx tx-az");
}
function ilForno(cx, cy, k) {
  k = k || 1;
  const w = 220 * k, h = 100 * k, x = cx - w / 2, y = cy - h / 2;
  return ilSombra(cx, w / 2 - 6) + ilR(x, y, w, h, 18 * k, "s f-sup") + ilR(x + 18 * k, y + 20 * k, 150 * k, 60 * k, 11 * k, "s f-escuro") +
    ilR(x + 26 * k, y + 62 * k, 134 * k, 10 * k, 4 * k, "f-brasa") + ilC(x + 192 * k, y + 56 * k, 13 * k, "s f-metal") + ilR(x + 180 * k, y + 20 * k, 24 * k, 12 * k, 3 * k, "f-ecra") +
    ilP("M" + (x + 30 * k) + " " + (y + h) + "v6M" + (x + w - 30 * k) + " " + (y + h) + "v6", "s");
}
function ilPa(x, y, w) { return ilR(x, y, w, 14, 7, "s f-madeira") + ilR(x + w - 4, y + 3, 70, 8, 4, "s f-madeira"); }
function ilEstrela(cx, cy, r, cheia) {
  let d = "";
  for (let i = 0; i < 10; i++) { const rr = i % 2 ? r * 0.45 : r, a = -Math.PI / 2 + (i * Math.PI) / 5; d += (i ? "L" : "M") + (cx + rr * Math.cos(a)).toFixed(1) + " " + (cy + rr * Math.sin(a)).toFixed(1); }
  return ilP(d + "Z", "s " + (cheia ? "f-ac" : "f-sup"));
}

/* Pizza vista de cima, com as camadas que já foram postas. */
const IL_PEP = [[-34, -30], [0, -42], [34, -30], [-46, 2], [-14, -12], [18, -6], [46, 4], [-30, 32], [2, 22], [32, 30], [-6, 46], [16, 44]];
const IL_QJ = [[-30, -30], [0, -38], [30, -30], [-40, 0], [-12, -10], [16, -12], [40, 0], [-30, 28], [0, 20], [30, 28], [-10, 44], [14, 42], [0, 0], [-44, -16], [44, -16], [-22, 46], [22, -46]];
function ilPizza(st, extra) {
  const id = "ilc" + ++ilN, cx = 160, cy = 100;
  const clip = (lado) => (lado === "esq" ? ' clip-path="url(#' + id + 'e)"' : lado === "dir" ? ' clip-path="url(#' + id + 'd)"' : "");
  const grupo = (lado, c) => "<g" + clip(lado) + ">" + c + "</g>";
  let c = "<defs><clipPath id=\"" + id + "e\"><rect x=\"0\" y=\"0\" width=\"160\" height=\"200\"/></clipPath><clipPath id=\"" + id + "d\"><rect x=\"160\" y=\"0\" width=\"160\" height=\"200\"/></clipPath></defs>";
  c += ilE(cx, 186, 74, 6, "f-sombra") + ilC(cx, cy, 80, "s f-massa") + ilC(cx, cy, 66, "fino-massa");
  const camada = (v, fn) => { if (!v) return ""; if (v === "ambas") return grupo("esq", fn(1)) + grupo("dir", fn(2)); return grupo(v === "tudo" ? "" : v, fn(1)); };
  c += camada(st.molho, (n) => ilC(cx, cy, 66, n === 2 ? "f-tom2" : "f-tom"));
  if (st.espiral) c += ilP("M160 100c0-8 12-8 12 0s-10 16-20 12-14-20-4-28 30-10 34 6-6 34-24 36-40-6-40-28 18-44 40-42 46 14 44 38", "s espiral");
  c += camada(st.queijo, (n) => IL_QJ.map(([x, y], i) => ilC(cx + x, cy + y, 15 + (i % 3) * 2, n === 2 ? "f-bufala" : "f-queijo")).join(""));
  c += camada(st.pep, (n) => IL_PEP.map(([x, y]) => ilC(cx + x, cy + y, 9, "s-pep " + (n === 2 ? "f-pep2" : "f-pep")) + ilC(cx + x - 3, cy + y - 2, 1.6, "f-pepd") + ilC(cx + x + 3, cy + y + 3, 1.4, "f-pepd")).join(""));
  if (st.calabresa) c += IL_PEP.filter((_, i) => i % 2 === 0).map(([x, y]) => ilC(cx + x + 4, cy + y + 2, 8, "s-pep f-calab") + ilC(cx + x + 4, cy + y + 2, 4, "fino-pep")).join("");
  if (st.chourico) c += IL_PEP.filter((_, i) => i % 2 === 1).map(([x, y]) => ilC(cx + x, cy + y, 8, "s-pep f-pep") + ilC(cx + x, cy + y, 3.5, "fino-pep")).join("");
  if (st.cherry) c += [[-24, -18], [26, -22], [-34, 20], [12, 26], [38, 12]].map(([x, y]) => ilP("M" + (cx + x - 8) + " " + (cy + y) + "a8 8 0 0 1 16 0Z", "s-pep f-tom") + ilC(cx + x, cy + y - 3, 1.5, "f-sup")).join("");
  if (st.seco) c += [[-20, -34], [20, -30], [-40, -6], [0, 6], [30, 18], [-14, 36]].map(([x, y], i) => '<rect class="f-seco" x="' + (cx + x - 9) + '" y="' + (cy + y - 3) + '" width="18" height="6" rx="3" transform="rotate(' + (i * 37 - 40) + " " + (cx + x) + " " + (cy + y) + ')"/>').join("");
  if (st.parmesao) c += IL_QJ.map(([x, y]) => ilC(cx + x * 1.05 + 5, cy + y * 1.05 - 4, 1.8, "f-parm")).join("");
  const folha = (x, y, a, s, cls) => '<path class="' + cls + '" d="M0 0C' + 4 * s + " " + -6 * s + " " + 12 * s + " " + -6 * s + " " + 16 * s + " 0C" + 12 * s + " " + 6 * s + " " + 4 * s + " " + 6 * s + ' 0 0Z" transform="translate(' + (cx + x) + " " + (cy + y) + ") rotate(" + a + ')"/>';
  if (st.rucula) c += [[-40, -20, 20], [-10, -40, -30], [20, -30, 40], [36, 0, 100], [10, 10, -60], [-20, 10, 150], [-36, 30, -20], [6, 36, 70], [30, 30, -120], [-6, -10, 200]].map(([x, y, a]) => folha(x, y, a, 1.1, "f-rucula")).join("");
  if (st.manjericao) c += [[-30, -26, 30], [24, -24, 150], [-6, 8, -40], [30, 26, 60], [-30, 30, 200]].map(([x, y, a]) => folha(x, y, a, 1.5, "f-manj")).join("");
  if (st.metades) c += ilP("M160 22V178", "s tracejado") + ilT(118, 196, "1", "tx tx-mut") + ilT(202, 196, "2", "tx tx-mut");
  return ilSvg(c + (extra || ""));
}

/* Massa */
function ilPesarFarinha(L) { return ilSvg(ilBalcao() + ilBalanca(160, "400 g") + ilMonte(160, 92, 96, 13, "f-farinha") + ilTigela(160, 92, 124)); }
function ilAgua() {
  const cx = 160, b = 132;
  return ilSvg(ilBalcao() + ilBalanca(cx, "248 g") + ilP("M" + (cx - 26) + " " + (b - 74) + "L" + (cx - 30) + " " + b + "H" + (cx + 30) + "L" + (cx + 26) + " " + (b - 74) + "Z", "f-vidro") +
    ilP("M" + (cx - 28.4) + " " + (b - 40) + "L" + (cx - 30) + " " + b + "H" + (cx + 30) + "L" + (cx + 28.4) + " " + (b - 40) + "Z", "f-agua") +
    ilP("M" + (cx - 26) + " " + (b - 74) + "L" + (cx - 30) + " " + b + "H" + (cx + 30) + "L" + (cx + 26) + " " + (b - 74) + "M" + (cx - 26) + " " + (b - 74) + "L" + (cx - 35) + " " + (b - 80), "s") +
    ilP("M" + (cx + 27) + " " + (b - 64) + "C" + (cx + 52) + " " + (b - 64) + " " + (cx + 52) + " " + (b - 22) + " " + (cx + 29) + " " + (b - 20), "s") +
    ilP("M" + (cx - 22) + " " + (b - 20) + "h10M" + (cx - 22) + " " + (b - 34) + "h10M" + (cx - 22) + " " + (b - 48) + "h10", "s fino") + ilFloco(cx + 78, 50, 14) + ilFloco(cx - 84, 66, 9));
}
function ilSalFermento() {
  let sal = "";
  for (let i = 0; i < 9; i++) sal += ilR(92 + (i % 3) * 9 + (i > 5 ? 4 : 0), 104 - Math.floor(i / 3) * 6, 5, 5, 1, "f-sal");
  return ilSvg(ilBalcao() + ilSombra(100, 46) + sal + ilTigela(100, 112, 92) + ilT(100, 192, "11 g sal", "tx") +
    ilSombra(220, 46) + ilR(206, 92, 28, 22, 5, "s f-fermento") + ilTigela(220, 112, 92) + ilT(220, 192, "2 g fermento", "tx") +
    ilSeta(150, 70, 128, 70) + ilSeta(170, 70, 192, 70));
}
function ilDissolver() {
  return ilSvg(ilBalcao() + ilSombra(160, 80) + ilTigela(160, 88, 150, "f-metal-claro") + ilE(160, 88, 72, 9, "s fino f-agua") +
    ilC(140, 87, 4, "f-fermento") + ilC(156, 90, 3, "f-fermento") + ilC(174, 86, 3.5, "f-fermento") + ilC(188, 89, 2.5, "f-fermento") +
    ilP("M214 18L180 88", "s grosso") + ilE(178, 92, 11, 5, "s f-metal") + ilCurva("M126 124C148 140 182 138 198 122", 198, 122, -0.7));
}

function ilBatedeira(rotulo, comMassa) {
  return ilSvg(ilBalcao() + ilSombra(160, 100) + ilR(56, 156, 196, 14, 7, "s f-sup") + ilR(62, 46, 34, 112, 12, "s f-sup") +
    ilP("M62 40C62 26 72 20 86 20H214C230 20 240 30 240 42C240 54 230 62 214 62H96V46", "s f-sup") +
    ilP("M176 62V76C176 86 192 86 192 96C192 106 162 104 162 114C162 122 178 124 178 130", "s grosso") +
    (comMassa ? "" : ilMonte(176, 108, 96, 9, "f-farinha")) + ilTigela(176, 108, 124, "f-metal") + (comMassa ? ilMonte(176, 108, 100, 11, "f-massa") : "") +
    ilCurva("M146 82C140 70 150 60 164 62", 164, 62, 0.15) + ilChip(176, 187, rotulo));
}

function ilDescansar() {
  return ilSvg(ilBalcao() + ilSombra(130, 80) + ilE(130, 98, 56, 16, "s f-massa") + ilP("M58 94C70 82 92 90 104 84S136 80 150 86 186 80 202 92L204 102C190 96 170 102 154 98S120 94 104 100 72 98 58 106Z", "s f-pano") +
    ilTigela(130, 100, 150) + ilRelogio(252, 74, 28, "20 min"));
}
function ilDividir() {
  return ilSvg(ilBalcao() + ilSombra(92, 70) + ilR(24, 134, 136, 34, 16, "s f-massa") + ilP("M58 126V176M92 126V176M126 126V176", "s ac tracejado") +
    ilBalanca(244, "160 g") + ilE(244, 120, 30, 13, "s f-massa") + ilT(92, 108, "4 × 160 g", "tx tx-ac"));
}

function ilBolear() {
  return ilSvg(ilBalcao() + ilSombra(90, 50) + ilP("M48 160C38 140 54 120 72 124C80 106 108 108 116 122C136 120 142 146 130 160Z", "s f-massa") +
    ilCurva("M40 110C50 92 66 96 72 112", 72, 112, 1.2) + ilCurva("M140 104C130 90 112 94 108 112", 108, 112, 1.9) + ilCurva("M90 82V108", 90, 108, Math.PI / 2) +
    ilSeta(162, 140, 198, 140) + ilBola(250, 140, 46, 28));
}
function ilCaixas(L) {
  return ilSvg(ilBalcao() + [0, 1, 2, 3].map((i) => ilSombra(52 + i * 72, 30) + ilCaixa(22 + i * 72, 124, L + (i + 1), true)).join(""));
}
function ilFrio(L) {
  return ilSvg(ilBalcao() + ilCaixa(30, 124, L + "1", true) + ilCaixa(36, 72, L + "2", true) + ilSeta(118, 110, 168, 110) + ilFrigorifico(190, true));
}

/* Dia da prova */
function ilTirarFrio(bolas) {
  const pos = [[150, 124], [222, 124], [186, 66]];
  return ilSvg(ilBalcao() + ilFrigorifico(26, true) + ilSeta(124, 100, 146, 112) + bolas.slice(0, 3).map((b, i) => (i < 2 ? ilSombra(pos[i][0] + 30, 30) : "") + ilCaixa(pos[i][0], pos[i][1], b, true)).join("") + ilRelogio(284, 52, 18, "2–3 h"));
}
function ilAmbiente(bolas) {
  return ilSvg(ilBalcao() + bolas.slice(0, 3).map((b, i) => { const x = 28 + i * 78; return ilSombra(x + 30, 30) + ilP("M" + (x + 5) + " 128C" + (x + 5) + " 96 " + (x + 55) + " 96 " + (x + 55) + " 128Z", "s f-massa") + ilCaixa(x, 124, b, false, false); }).join("") +
    ilR(272, 40, 16, 96, 8, "s f-sup") + ilR(276, 80, 8, 52, 4, "f-tom") + ilC(280, 136, 14, "s f-tom") + ilT(280, 30, "20 °C", "tx tx-ac"));
}

function ilDedo() {
  return ilSvg(ilBalcao() + ilBola(160, 140, 74, 32) + ilE(168, 118, 12, 5, "f-covinha") +
    ilP("M150 26C150 16 166 14 170 24L184 104C186 114 170 120 164 110Z", "s f-pele") + ilP("M171 104c-4 2-8 2-11-1", "s fino") +
    ilCurva("M212 112C224 96 226 82 216 70", 216, 70, -1.9) + ilT(256, 64, "volta devagar", "tx tx-mut"));
}
function ilTriturar(g) {
  return ilSvg(ilBalcao() + ilSombra(70, 34) + ilR(40, 82, 60, 88, 8, "s f-metal") + ilR(40, 104, 60, 42, 0, "f-tom") + ilP("M40 104H100M40 146H100", "s") + ilE(70, 82, 30, 7, "s f-metal") +
    ilSombra(200, 70) + ilTigela(200, 112, 112) + ilE(200, 112, 54, 7, "s fino f-tom") +
    ilR(186, 14, 28, 52, 10, "s f-sup") + ilR(195, 66, 10, 40, 4, "s f-metal") + ilP("M186 112C186 98 214 98 214 112Z", "s f-metal") + ilT(200, 194, g, "tx tx-ac"));
}

function ilRalar(g) {
  let furos = "";
  for (let r = 0; r < 4; r++) for (let k = 0; k < 3; k++) furos += ilC(92 + k * 14 - r, 70 + r * 22, 3, "f-escuro");
  return ilSvg(ilBalcao() + ilSombra(104, 44) + ilP("M76 40H132L144 168H64Z", "s f-metal") + furos + ilR(92, 26, 24, 16, 6, "s f-sup") +
    ilSombra(226, 58) + ilP("M182 150L270 132V166H182Z", "s f-queijo") + ilC(208, 156, 5, "f-queijo2") + ilC(240, 150, 4, "f-queijo2") +
    ilP("M160 168c6-14 12-6 16-16M168 170c4-10 12-4 14-14", "s queijo-fio") + ilT(226, 116, g, "tx tx-ac"));
}
function ilPepperoni(g) {
  return ilSvg(ilBalcao() + ilBalanca(160, g) + ilE(160, 124, 64, 12, "s f-sup") + [[-36, 0], [-12, -4], [12, -2], [36, 2], [-24, -12], [24, -12]].map(([x, y]) => ilE(160 + x, 118 + y, 12, 6, "s-pep f-pep")).join(""));
}
function ilTacas(bolas) {
  return ilSvg(ilBalcao() + bolas.slice(0, 3).map((b, i) => {
    const cx = 64 + i * 96;
    return ilSombra(cx, 40) + ilE(cx - 14, 120, 16, 9, "s f-tom") + ilE(cx + 12, 118, 16, 9, "s f-queijo") + ilE(cx, 108, 8, 4, "s-pep f-pep") + ilTigela(cx, 122, 86) + ilR(cx - 18, 140, 36, 16, 4, "f-etiqueta") + ilT(cx, 152.5, b, "tx tx-et");
  }).join(""));
}
function ilFornoModo(modo, extra) { return ilSvg(ilBalcao() + ilForno(150, 104) + ilChip(150, 30, modo) + (extra || "")); }
function ilBoost() { return ilFornoModo("Boost", ilP("M98 70L84 92H96L88 112L112 86H100L108 70Z", "f-raio s")); }
function ilIgual() { return ilSvg(ilBalcao() + ilForno(160, 70, 0.62) + [0, 1, 2].map((i) => ilC(70 + i * 90, 148, 20, "s f-massa") + ilC(70 + i * 90, 148, 15, "f-tom")).join("") + ilT(115, 154, "=", "tx tx-ac grande") + ilT(205, 154, "=", "tx tx-ac grande")); }
function ilSemola() {
  let p = "", q = "";
  for (let i = 0; i < 30; i++) p += ilC(48 + ((i * 37) % 160), 70 + ((i * 53) % 70), 1.9, "f-semola");
  for (let i = 0; i < 10; i++) q += ilC(90 + ((i * 29) % 90), 14 + ((i * 41) % 36), 1.9, "f-semola");
  return ilSvg(ilP("M58 56H190C208 56 220 68 220 86V126C220 144 208 156 190 156H58C40 156 28 144 28 126V86C28 68 40 56 58 56Z", "s f-madeira") +
    ilP("M220 94L244 99V113L220 118Z", "s f-madeira") + ilR(242, 98, 66, 16, 8, "s f-madeira") + p + q);
}

function ilRaspa() {
  return ilSvg(ilBalcao() + ilSombra(110, 64) + ilR(50, 110, 120, 60, 10, "s f-caixa") + ilE(124, 112, 40, 16, "s f-massa") +
    '<g transform="rotate(-24 150 110)">' + ilR(120, 106, 70, 8, 3, "s f-metal") + ilR(186, 98, 30, 22, 8, "s f-madeira") + "</g>" + ilCurva("M222 70C210 52 186 52 172 66", 172, 66, 2.4));
}
function ilAbrir() {
  const dedos = [[-20, -14], [0, -24], [20, -14], [-26, 10], [0, 4], [26, 10], [-12, 28], [12, 28]].map(([x, y]) => ilE(160 + x, 100 + y, 6, 8, "f-covinha")).join("");
  return ilPizza({}, ilC(160, 100, 66, "s tracejado-ac") + dedos + ilP("M246 100H262M246 92V108M262 92V108", "s ac") + ilT(276, 70, "1,5 cm", "tx tx-ac"));
}
function ilEsticar() { return ilPizza({}, ilP("M104 100H216", "s ac tracejado") + ilSeta(110, 100, 84, 100) + ilSeta(210, 100, 236, 100) + ilR(126, 70, 68, 24, 12, "f-sup") + ilT(160, 87, "25 cm", "tx tx-ac")); }

function ilCortar(st) {
  let d = "";
  for (let i = 0; i < 3; i++) { const a = (i * Math.PI) / 3 + Math.PI / 6, dx = Math.cos(a) * 80, dy = Math.sin(a) * 80; d += "M" + (160 - dx).toFixed(1) + " " + (100 - dy).toFixed(1) + "L" + (160 + dx).toFixed(1) + " " + (100 + dy).toFixed(1); }
  return ilPizza(st || { molho: "tudo", queijo: "tudo" }, ilP(d, "s corte") + ilC(264, 44, 16, "s f-metal") + ilC(264, 44, 4, "s") + ilP("M276 56L300 82", "s grosso"));
}
function ilEnfornar() {
  return ilSvg(ilBalcao() + ilForno(196, 100, 0.95) + ilE(150, 132, 52, 9, "s f-massa") + ilE(150, 129, 42, 6, "f-tom") + ilPa(84, 138, 120) + ilP("M44 120h24M36 132h26M48 144h18", "s ac fino") + ilRelogio(60, 52, 20, "3–4 min"));
}
function ilFoto() {
  return ilSvg(ilBalcao() + ilR(100, 10, 120, 160, 18, "s f-sup") + ilR(110, 26, 100, 120, 8, "f-ecra-claro") + ilC(160, 86, 34, "s f-massa") + ilC(160, 86, 27, "f-tom") +
    ilP("M118 38v-6h8M202 38v-6h-8M118 134v6h8M202 134v6h-8", "s ac") + ilC(160, 156, 6, "s") + ilR(232, 120, 40, 18, 4, "f-etiqueta") + ilT(252, 133.5, "A1", "tx tx-et"));
}
function ilEstrelas() { return ilSvg([0, 1, 2, 3, 4].map((i) => ilEstrela(64 + i * 48, 92, 20, i < 4)).join("") + ilT(160, 150, "crocância · sabor · aspeto", "tx tx-mut")); }
function ilCaixa20() {
  return ilSvg(ilBalcao() + ilSombra(120, 84) + ilP("M40 120L80 96H204L164 120Z", "s f-cartao") + ilP("M40 120H164V164H40Z", "s f-cartao2") + ilP("M164 120L204 96V140L164 164Z", "s f-cartao") +
    ilT(102, 148, "20 min", "tx tx-ac") + ilRelogio(258, 92, 28, ""));
}
function ilNotas() {
  return ilSvg(ilSombra(150, 70) + ilR(96, 22, 116, 148, 12, "s f-sup") + ilR(128, 14, 52, 18, 6, "s f-metal") +
    [0, 1, 2].map((i) => ilP("M112 " + (60 + i * 34) + "h44", "s fino") + [0, 1, 2, 3, 4].map((k) => ilC(166 + k * 9, 60 + i * 34, 3.4, k < 4 - i ? "f-ac" : "s fino")).join("")).join("") +
    '<g transform="rotate(35 240 120)">' + ilR(232, 60, 14, 90, 4, "s f-madeira") + ilP("M232 150L239 166L246 150Z", "s f-sup") + "</g>");
}
function ilGuardar() {
  return ilSvg(ilBalcao() + ilSombra(80, 50) + ilE(80, 150, 54, 10, "s f-sup") + ilE(62, 142, 22, 9, "s f-queijo") + ilE(100, 144, 10, 5, "s-pep f-pep") + ilE(110, 138, 10, 5, "s-pep f-pep") + ilSeta(146, 120, 178, 120) + ilFrigorifico(196, true));
}

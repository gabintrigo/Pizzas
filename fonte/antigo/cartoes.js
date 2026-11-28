/* ---------- Cartões da receita: carrossel curvo (WebGL 2, com versão plana) ---------- */
const CARTAS = [
  { bg: "#18171C", fg: "#F2F0EB", esc: true },
  { bg: "#F4F2ED", fg: "#18171C", esc: false },
  { bg: "#283121", fg: "#EDF0E4", esc: true },
  { bg: "#DCD3C4", fg: "#1B1A16", esc: false },
  { bg: "#1D2830", fg: "#E8EEF1", esc: true }
];
const VERM = "#FF4A3D";
const CV_MOVE = 760, CV_SOLTA = 440, CV_GLIDE = 520, CV_ROLL = 320, CV_VIS = 2.2, CV_COLS = 96, CV_ROWS = 28;
const cvRgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return "rgba(" + (n >> 16) + "," + ((n >> 8) & 255) + "," + (n & 255) + "," + a + ")"; };
const cvMix = (a, b, k) => { const x = parseInt(a.slice(1), 16), y = parseInt(b.slice(1), 16); return "#" + [16, 8, 0].map((s) => { const p = (x >> s) & 255, q = (y >> s) & 255; return Math.round(p + (q - p) * k).toString(16).padStart(2, "0"); }).join(""); };
const cvClamp = (v, a, b) => Math.max(a, Math.min(b, v));
const cvIO = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const cvEO = (x) => 1 - Math.pow(1 - cvClamp(x, 0, 1), 3);
const cvPal = (s) => CARTAS[(((s + 1) % 5) + 5) % 5];
const cvAcc = (p) => (p.esc ? "#FF6B5E" : "#C2321D");
const cvVerde = (p) => (p.esc ? "#8FD19E" : "#2E6A3F");
const cvPainel = (p) => cvMix(p.bg, p.fg, p.esc ? 0.075 : 0.055);
const CVF = {
  rot: (px) => "500 " + px + "px Geist, Inter, system-ui, sans-serif",
  gr: (px) => "600 " + px + "px Geist, Inter, system-ui, sans-serif",
  tx: (px) => "400 " + px + "px Geist, Inter, system-ui, sans-serif",
  txb: (px) => "600 " + px + "px Geist, Inter, system-ui, sans-serif",
  mono: (px) => "500 " + px + 'px "JetBrains Mono", "IBM Plex Mono", ui-monospace, monospace'
};
const cvFonteTx = (b, px) => (b ? CVF.txb(px) : CVF.tx(px));
const cvFonteGr = (b, px) => CVF.gr(px);
const cvReduz = window.matchMedia ? matchMedia("(prefers-reduced-motion: reduce)") : { matches: false, addEventListener() {} };
const cvMQ = window.matchMedia ? matchMedia("(prefers-color-scheme: dark)") : { matches: false, addEventListener() {} };
let car = null, cvFontes = 0, cvMed = null, cvHost = null;
const cvIls = new Map();

/* As letras dos cartões são desenhadas no canvas: espera pelas fontes (no máximo 3 s). */
(function () {
  const fim = () => { if (cvFontes) return; cvFontes = 1; if (car && car.L) { car.versao++; car.sujo = true; cvPedir(); } };
  try {
    Promise.race([
      Promise.all(["400 20px Geist", "500 20px Geist", "600 20px Geist", '500 20px "JetBrains Mono"'].map((f) => document.fonts.load(f))),
      new Promise((r) => setTimeout(r, 3000))
    ]).then(fim, fim);
  } catch (e) { fim(); }
})();

/* ---- O desenho dos cartões: a curva (vértices) e o arrasto com cores separadas (fragmentos) ---- */
const CV_VS = `#version 300 es
in vec2 aP;
uniform float uX, uS;
uniform vec2 uM;
uniform vec4 uB;
out vec2 vL;
out float vW;
out float vD;
out float vE;
void main() {
  float sx = uX + aP.x * uS, sy = aP.y * uS;
  float w = smoothstep(uB.x, uB.y, abs(sx));
  float w2 = w * w;
  sx = sign(sx) * (abs(sx) + uB.z * w2 * w);
  sy *= 1. + uB.w * w2;
  vL = aP;
  vW = w2;
  vD = sign(sx);
  vE = w;
  gl_Position = vec4(sx / uM.x, -sy / uM.y, 0., 1.);
}`;
const CV_FS = `#version 300 es
precision highp float;
in vec2 vL;
in float vW;
in float vD;
in float vE;
out vec4 o;
uniform sampler2D uT;
uniform vec2 uH;
uniform float uR, uK;
float sdf(vec2 p) {
  vec2 q = abs(p) - uH + uR;
  return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - uR;
}
void main() {
  float d = sdf(vL);
  float aa = fwidth(d) * .9 + vW * uK;
  float a = 1. - smoothstep(-aa * .35, aa, d);
  vec2 uv = vL / (uH * 2.) + .5;
  vec2 gx = dFdx(uv), gy = dFdy(uv);
  if (a <= .002) discard;
  vec3 c;
  if (vW < .0002) {
    c = textureGrad(uT, clamp(uv, vec2(.002), vec2(.998)), gx, gy).rgb;
  } else {
    float sm = vW * .30, ca = vW * .022, vy = vW * .025;
    c = vec3(0.);
    for (int i = 0; i < 32; i++) {
      float f = float(i) / 31.;
      vec2 q = clamp(uv - vec2(vD * sm * f * f, 0.) + vec2(0., vy * (f - .5)), vec2(.002), vec2(.998));
      c.r += textureGrad(uT, q + vec2(vD * ca, 0.), gx, gy).r;
      c.g += textureGrad(uT, q, gx, gy).g;
      c.b += textureGrad(uT, q - vec2(vD * ca, 0.), gx, gy).b;
    }
    c /= 32.;
    float lum = dot(c, vec3(.299, .587, .114));
    c = mix(c, c * 1.1 + .02, vE * smoothstep(.2, .9, lum));
  }
  o = vec4(c * a, a);
}`;

function cvGL(canvas) {
  const gl = canvas.getContext("webgl2", { antialias: true, premultipliedAlpha: true, preserveDrawingBuffer: false, alpha: false });
  if (!gl) return null;
  let m = null, ultimo = null;
  const tex = new Map();
  const compilar = (tipo, src) => {
    const s = gl.createShader(tipo);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || "shader");
    return s;
  };
  const fazer = () => {
    const p = gl.createProgram(), vs = compilar(gl.VERTEX_SHADER, CV_VS), fs = compilar(gl.FRAGMENT_SHADER, CV_FS);
    gl.attachShader(p, vs);
    gl.attachShader(p, fs);
    gl.linkProgram(p);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || "link");
    gl.useProgram(p);
    const vb = gl.createBuffer(), ib = gl.createBuffer(), idx = [];
    gl.bindBuffer(gl.ARRAY_BUFFER, vb);
    const loc = gl.getAttribLocation(p, "aP");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    for (let j = 0; j < CV_ROWS; j++) for (let i = 0; i < CV_COLS; i++) {
      const a = j * (CV_COLS + 1) + i, b = a + 1, c = a + CV_COLS + 1, d = c + 1;
      idx.push(a, b, c, b, d, c);
    }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(idx), gl.STATIC_DRAW);
    gl.uniform1i(gl.getUniformLocation(p, "uT"), 0);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const u = (n) => gl.getUniformLocation(p, n);
    m = { p, vb, ib, n: idx.length, uX: u("uX"), uS: u("uS"), uM: u("uM"), uB: u("uB"), uH: u("uH"), uR: u("uR"), uK: u("uK") };
    tex.clear();
  };
  const porLayout = (L) => {
    const mg = L.mg, pts = new Float32Array((CV_COLS + 1) * (CV_ROWS + 1) * 2);
    let k = 0;
    for (let j = 0; j <= CV_ROWS; j++) for (let i = 0; i <= CV_COLS; i++) {
      pts[k++] = -L.W / 2 - mg + ((L.W + 2 * mg) * i) / CV_COLS;
      pts[k++] = -L.H / 2 - mg + ((L.H + 2 * mg) * j) / CV_ROWS;
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, m.vb);
    gl.bufferData(gl.ARRAY_BUFFER, pts, gl.STATIC_DRAW);
    gl.uniform2f(m.uM, L.w / 2, L.h / 2);
    gl.uniform4f(m.uB, L.b0, L.b1, L.puxa, L.estica);
    gl.uniform2f(m.uH, L.W / 2, L.H / 2);
    gl.uniform1f(m.uR, L.R);
    gl.uniform1f(m.uK, L.suave);
  };
  fazer();
  canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); m = null; tex.clear(); });
  canvas.addEventListener("webglcontextrestored", () => {
    try { fazer(); if (ultimo) porLayout(ultimo); } catch (e) { return; }
    if (car) { car.faces.forEach((f) => { f.key = ""; }); car.sujo = true; cvPedir(); }
  });
  return {
    gl: true,
    layout(L) { ultimo = L; if (m) porLayout(L); },
    begin(rgb) {
      if (!m || gl.isContextLost()) return false;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(rgb[0], rgb[1], rgb[2], 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
      return true;
    },
    upload(s, cv) {
      if (!m) return;
      let t = tex.get(s);
      if (!t) {
        t = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, t);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        tex.set(s, t);
      } else gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv);
      gl.generateMipmap(gl.TEXTURE_2D);
    },
    card(s, x, sc) {
      const t = m && tex.get(s);
      if (!t) return;
      gl.uniform1f(m.uX, x);
      gl.uniform1f(m.uS, sc);
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_INT, 0);
    },
    liberar(s) { const t = tex.get(s); if (t && m) gl.deleteTexture(t); tex.delete(s); },
    limpar() { if (m) for (const t of tex.values()) gl.deleteTexture(t); tex.clear(); }
  };
}

/* Sem WebGL 2: os mesmos cartões, direitos, desenhados com o canvas 2D. */
function cvPlano(canvas) {
  const c = canvas.getContext("2d");
  if (!c) return null;
  let L = null;
  return {
    gl: false,
    layout(l) { L = l; },
    begin(rgb, css) { c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = css; c.fillRect(0, 0, canvas.width, canvas.height); return true; },
    upload() {},
    card(s, x, sc, cv) {
      const k = L.dpr, w = L.W * sc * k, h = L.H * sc * k, left = (L.w / 2 + x) * k - w / 2, top = (L.h / 2) * k - h / 2;
      c.save();
      cvRR(c, left, top, w, h, L.R * sc * k);
      c.clip();
      c.drawImage(cv, left, top, w, h);
      c.restore();
    },
    liberar() {},
    limpar() {}
  };
}

/* ---- Ajudas de desenho ---- */
function cvLS(c, v) { if ("letterSpacing" in c) c.letterSpacing = v; }
function cvRR(c, x, y, w, h, r) {
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  c.beginPath();
  if (c.roundRect) { c.roundRect(x, y, w, h, r); return; }
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}
function cvCtxMed() { if (!cvMed) cvMed = document.createElement("canvas").getContext("2d"); return cvMed; }
function cvTexto(html) {
  const d = new DOMParser().parseFromString("<div>" + (html || "") + "</div>", "text/html").body.firstChild, out = [];
  (function andar(n, b) {
    for (const k of n.childNodes) {
      if (k.nodeType === 3) out.push({ t: k.nodeValue.replace(/\s+/g, " "), b });
      else if (k.nodeType === 1) andar(k, b || /^(B|STRONG)$/.test(k.tagName));
    }
  })(d, false);
  return out;
}
const cvPlano2 = (runs) => runs.map((r) => r.t).join("").replace(/\s+/g, " ").trim();
function cvQuebrar(c, runs, maxW, px, fonte, ls) {
  fonte = fonte || cvFonteTx;
  cvLS(c, (ls || 0) + "px");
  const pal = [];
  for (const r of runs) for (const t of r.t.split(/( )/)) if (t) pal.push({ t, b: r.b });
  const linhas = [];
  let l = [], w = 0;
  const fim = () => { while (l.length && l[l.length - 1].t === " ") w -= l.pop().w; if (l.length) linhas.push({ segs: l, w }); l = []; w = 0; };
  for (const p of pal) {
    c.font = fonte(p.b, px);
    const ww = c.measureText(p.t).width;
    if (p.t === " ") { if (l.length) { l.push({ t: " ", b: p.b, w: ww }); w += ww; } continue; }
    if (w + ww > maxW && l.length) fim();
    l.push({ t: p.t, b: p.b, w: ww });
    w += ww;
  }
  fim();
  cvLS(c, "0px");
  return linhas;
}
function cvLinhas(x, linhas, x0, y, px, lh, fonte, cor, corB, centro, largura, ls) {
  fonte = fonte || cvFonteTx;
  cvLS(x, (ls || 0) + "px");
  x.textAlign = "left";
  for (const ln of linhas) {
    let xx = centro ? x0 + (largura - ln.w) / 2 : x0;
    for (const sg of ln.segs) {
      x.font = fonte(sg.b, px);
      x.fillStyle = sg.b ? corB : cor;
      x.fillText(sg.t, xx, y);
      xx += sg.w;
    }
    y += lh;
  }
  cvLS(x, "0px");
  return y;
}
function cvCortar(m, t, w) {
  if (m.measureText(t).width <= w) return t;
  let s = t;
  while (s.length > 1 && m.measureText(s + "…").width > w) s = s.slice(0, -1);
  return s.trimEnd() + "…";
}
function cvAjustar(m, t, max, min, w) {
  let px = max;
  for (let i = 0; i < 14; i++) {
    m.font = CVF.gr(px);
    cvLS(m, -px * 0.045 + "px");
    const tw = m.measureText(t).width;
    if (tw <= w || px <= min) break;
    px = Math.max(min, Math.min(px - 1, Math.floor((px * w) / tw)));
  }
  cvLS(m, "0px");
  return px;
}

/* A ilustração do passo, com as cores resolvidas para o tom do cartão, passada a imagem uma vez. */
const CV_PROPS = ["fill", "fill-opacity", "fill-rule", "stroke", "stroke-width", "stroke-opacity", "stroke-linecap", "stroke-linejoin", "stroke-dasharray", "stroke-dashoffset", "stroke-miterlimit", "opacity", "font-family", "font-size", "font-weight", "font-style", "letter-spacing", "text-anchor", "dominant-baseline", "paint-order"];
function cvIl(markup, pal, w, h, R) {
  const W = Math.max(1, Math.round(w * R)), H = Math.max(1, Math.round(h * R)), painel = cvPainel(pal);
  const key = markup.replace(/ilc\d+/g, "ilc") + "|" + painel + "|" + (pal.esc ? 1 : 0) + "|" + W + "x" + H;
  let it = cvIls.get(key);
  if (it) return it;
  it = { estado: "a", cv: null };
  cvIls.set(key, it);
  if (cvIls.size > 48) cvIls.delete(cvIls.keys().next().value);
  try {
    if (!cvHost) {
      cvHost = document.createElement("div");
      cvHost.setAttribute("aria-hidden", "true");
      cvHost.style.cssText = "position:fixed;left:-10000px;top:0;width:320px;height:200px;overflow:hidden;pointer-events:none;visibility:visible";
      document.body.appendChild(cvHost);
    }
    cvHost.style.colorScheme = pal.esc ? "dark" : "light";
    cvHost.style.setProperty("--il-bg", painel);
    cvHost.innerHTML = markup;
    const svg = cvHost.querySelector("svg");
    if (!svg) throw new Error("sem svg");
    const els = [svg, ...svg.querySelectorAll("*")];
    const estilos = els.map((el) => { const cs = getComputedStyle(el); let st = ""; for (const p of CV_PROPS) { const v = cs.getPropertyValue(p); if (v) st += p + ":" + v + ";"; } return st; });
    els.forEach((el, i) => { el.setAttribute("style", estilos[i]); el.removeAttribute("class"); });
    svg.setAttribute("width", String(W));
    svg.setAttribute("height", String(H));
    const xml = new XMLSerializer().serializeToString(svg);
    cvHost.innerHTML = "";
    const url = URL.createObjectURL(new Blob([xml], { type: "image/svg+xml" }));
    const img = new Image();
    img.onload = () => {
      const cv = document.createElement("canvas");
      cv.width = W;
      cv.height = H;
      cv.getContext("2d").drawImage(img, 0, 0, W, H);
      it.cv = cv;
      it.estado = "p";
      it.t = performance.now();
      URL.revokeObjectURL(url);
      if (car) cvPedir();
    };
    img.onerror = () => { it.estado = "e"; URL.revokeObjectURL(url); };
    img.src = url;
  } catch (e) { it.estado = "e"; }
  return it;
}

/* ---- Medidas: onde fica cada coisa num cartão ---- */
function cvLayout() {
  const r = car.palco.getBoundingClientRect(), w = Math.round(r.width), h = Math.round(r.height);
  if (w < 60 || h < 60) return null;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const vpad = Math.max(12, Math.round(h * 0.035)), hu = h - 2 * vpad;
  let W, H, deitado = false;
  if (hu < 430 && w > hu * 1.25) {
    deitado = true;
    H = hu;
    W = Math.round(Math.min(w - 2 * Math.max(26, w * 0.08), H * 1.75, 720));
  } else if (w < 560) {
    W = Math.round(w - 2 * Math.max(26, w * 0.08));
    H = Math.min(hu, Math.round(W * 1.9));
  } else {
    W = Math.round(Math.min(400, hu / 1.42, w * 0.46));
    H = Math.min(hu, Math.round(W * 1.75));
  }
  W -= (w - W) % 2;
  H -= (h - H) % 2;
  const hw = W / 2, Hs = w / 2, base = Math.min(W, deitado ? H * 0.62 : W);
  const D = Math.min(1.185 * W, Hs - 22 + 0.84 * hw);
  const b0 = hw + Math.min(0.255 * W, 0.3 * Math.max(0, Hs - hw));
  const b1 = Math.max(Hs + 0.36 * (Hs - b0), b0 + 0.15 * W);
  const Rt = Math.min(2.5, dpr * 1.2);
  return { w, h, dpr, W, H, deitado, D, b0, b1, puxa: 1.3 * (b1 - b0), estica: 2.4, suave: 0.375 * W, mg: Math.round(0.225 * W), R: Math.round((deitado ? H : W) * 0.08), P: Math.round(base * 0.07), Rt };
}
function cvPlace(p) {
  const ap = Math.abs(p), s = 1 - 0.16 * Math.min(ap, 1) - 0.06 * Math.max(ap - 1, 0);
  const x = Math.sign(p) * (car.L.D * Math.min(ap, 1) + (ap > 1 ? (ap - 1) * car.L.D * 1.05 : 0));
  return { x, s };
}
function cvTopo(c, L, lay, x0, w) {
  const m = cvCtxMed();
  lay.lab = Math.round(cvClamp(L.W * 0.046, 14, 17));
  m.font = CVF.mono(11.5);
  cvLS(m, "1px");
  lay.chipW = Math.round(m.measureText(c.chip).width) + 22;
  cvLS(m, "0px");
  m.font = CVF.rot(lay.lab);
  lay.labelTxt = cvCortar(m, c.label, w - lay.chipW - 12);
  lay.hx = x0;
  lay.hw = w;
}
function cvMedirPasso(c, L, tsMax, teste) {
  const m = cvCtxMed(), W = L.W, H = L.H, P = L.P, lay = { P };
  let cx, cw;
  if (L.deitado) {
    const pw = Math.round((W - 3 * P) * 0.46);
    Object.assign(lay, { px: P, py: P, pw, ph: H - 2 * P });
    cx = 2 * P + pw;
    cw = W - cx - P;
  } else { cx = P; cw = W - 2 * P; }
  lay.cx = cx;
  lay.cw = cw;
  if (!teste) cvTopo(c, L, lay, cx, cw);
  const curto = c.num && c.big.length <= 9;
  lay.gs = c.big ? cvAjustar(m, c.big, Math.round((curto ? 0.17 : 0.13) * (L.deitado ? cw * 1.3 : W)), Math.round(W * 0.075), cw) : 0;
  if (c.timer && !teste) lay.gsFim = cvAjustar(m, "Já está!", lay.gs, Math.round(W * 0.07), cw);
  lay.gh = c.timer ? 74 : 34;
  lay.gy = H - P - lay.gh;
  const legH = c.leg ? 24 : 6, topo = P + 26;
  const g1 = Math.round(P * 0.75), g2 = Math.round(P * 0.85), g3 = Math.round(P * 0.75), g4 = Math.round(P * 0.6);
  const bigH = c.big ? Math.round(lay.gs * 0.8) : 0;
  for (let ts = tsMax; ts >= 13; ts--) {
    const lh = Math.round(ts * 1.4), linhas = cvQuebrar(m, c.runs, cw, ts), bloco = linhas.length * lh;
    if (L.deitado) {
      const bigBase = topo + g2 + bigH, ty = bigBase + legH + g3, ok = ty + bloco <= lay.gy - g4;
      if (teste) return ok;
      if (ok || ts === 13) { Object.assign(lay, { ts, lh, linhas, bigBase, legBase: bigBase + 22, ty }); break; }
    } else {
      const fixo = topo + g1 + g2 + bigH + legH + g3 + bloco + g4, phN = Math.round((cw * 10) / 16), livre = lay.gy - fixo;
      if (teste) return livre >= phN * 0.9;
      if (livre >= phN * 0.55 || ts === 13) {
        const ph = Math.max(0, Math.min(phN, livre));
        Object.assign(lay, { px: P, py: topo + g1, pw: cw, ph });
        const bigBase = lay.py + ph + g2 + bigH;
        Object.assign(lay, { ts, lh, linhas, bigBase, legBase: bigBase + 22, ty: bigBase + legH + g3 });
        break;
      }
    }
  }
  lay.pr = Math.round(W * 0.05);
  if (lay.ph > 36) {
    lay.iw = Math.min(lay.pw - 8, (lay.ph - 8) * 1.6);
    lay.ih = lay.iw / 1.6;
    lay.ix = lay.px + (lay.pw - lay.iw) / 2;
    lay.iy = lay.py + (lay.ph - lay.ih) / 2;
  }
  m.font = CVF.mono(11.5);
  cvLS(m, "0.6px");
  lay.legTxt = c.leg ? cvCortar(m, c.leg, cw) : "";
  cvLS(m, "0px");
  return lay;
}
function cvMedirPrep(c, L) {
  const m = cvCtxMed(), W = L.W, H = L.H, P = L.P, lay = { P, cx: P, cw: W - 2 * P };
  cvTopo(c, L, lay, P, lay.cw);
  lay.gs = Math.round(cvClamp(W * 0.085, 24, 32));
  lay.bigLinhas = cvQuebrar(m, [{ t: c.big, b: true }], lay.cw, lay.gs, cvFonteGr, -lay.gs * 0.045);
  lay.glh = Math.round(lay.gs * 1.1);
  lay.bigBase = P + 26 + 18 + Math.round(lay.gs * 0.85);
  const ts = Math.round(cvClamp(W * 0.05, 15, 17)), lh = Math.round(ts * 1.45);
  Object.assign(lay, { ts, lh });
  let y = lay.bigBase + (lay.bigLinhas.length - 1) * lay.glh + 26;
  lay.itens = [];
  for (const it of c.itens) {
    const linhas = cvQuebrar(m, it.runs, lay.cw - 42, ts), h = 22 + linhas.length * lh + (it.est ? 21 : 0);
    if (y + h > H - P) { lay.mais = c.itens.length - lay.itens.length; break; }
    lay.itens.push({ y, h, linhas, est: it.est, ok: it.ok });
    y += h;
  }
  return lay;
}
function cvMedirResumo(c, L) {
  const m = cvCtxMed(), W = L.W, H = L.H, P = L.P, cw = W - 2 * P, lay = { P, cx: P, cw, itens: [] };
  cvTopo(c, L, lay, P, cw);
  lay.cy = P + 26 + 22 + 28;
  lay.gt = Math.round(cvClamp(W * 0.078, 22, 28));
  lay.tlh = Math.round(lay.gt * 1.15);
  lay.tit = cvQuebrar(m, [{ t: c.titulo, b: true }], cw, lay.gt, cvFonteGr, -lay.gt * 0.03).slice(0, 2);
  let y = P + 26 + 22 + 56 + 14;
  lay.titY = y + Math.round((lay.tlh - lay.gt) / 2 + lay.gt * 0.8);
  y += lay.tit.length * lay.tlh + 4;
  lay.sub = c.sub ? cvQuebrar(m, [{ t: c.sub, b: false }], cw, 15).slice(0, 2) : [];
  let mb = 4;
  if (lay.sub.length) { y += 4; lay.subY = y + 15; y += lay.sub.length * 21.75; mb = 8; }
  const M = { hora: [14, 4], h: [18, 6], prov: [0, 0], p: [4, 8], ok: [16, 0], btn: [16, 0], link: [22, 4] };
  for (const b of c.blocos) {
    const [mt, mb2] = M[b.k] || [4, 8], it = { b };
    y += Math.max(mb, mt);
    it.top = y;
    let h;
    if (b.k === "hora") {
      h = 44;
      m.font = CVF.tx(15);
      it.lw = m.measureText(b.t).width;
      m.font = CVF.mono(17);
      it.bw = m.measureText(b.v).width + 54;
    } else if (b.k === "h") h = 16.5;
    else if (b.k === "prov") h = 61.5;
    else if (b.k === "p") { it.lns = cvQuebrar(m, b.runs, cw, 15); h = it.lns.length * 21.75; }
    else if (b.k === "ok") h = 21;
    else if (b.k === "btn") h = 50;
    else h = 40;
    if (y > H) break;
    lay.itens.push(it);
    y += h;
    mb = mb2;
  }
  return lay;
}

/* ---- O conteúdo de cada cartão (−1 = preparar, 0…n−1 = passos, n = resumo) ---- */
function cvContResumo(f, pal) {
  const html = f.resumo(), d = new DOMParser().parseFromString("<div>" + html + "</div>", "text/html").body.firstChild;
  const rok = d.querySelector(".rok"), h3 = rok && rok.querySelector("h3"), sub = rok && rok.querySelector(".ptxt");
  const txt = (el) => el.textContent.replace(/\s+/g, " ").trim();
  const c = { tipo: "resumo", pal, label: "Resumo", aviso: !!(rok && rok.querySelector(".aviso")), titulo: h3 ? txt(h3) : "", sub: sub ? txt(sub) : "", blocos: [] };
  c.chip = c.aviso ? "FALTA" : "FEITO";
  for (const el of d.children) {
    if (el === rok) continue;
    if (el.matches(".linkb")) c.blocos.push({ k: "link", t: txt(el) });
    else if (el.matches("button")) continue;
    else if (el.matches(".rh")) c.blocos.push({ k: "h", t: txt(el).toUpperCase() });
    else if (el.matches("label")) { const i = el.querySelector("input"); c.blocos.push({ k: "hora", t: txt(el), v: i ? i.getAttribute("value") || "" : "" }); }
    else if (el.matches("ul")) for (const li of el.querySelectorAll("li")) { const k = [...li.children].map(txt); c.blocos.push({ k: "prov", a: k[0] || "", b2: k[1] || "", c2: k[2] || "" }); }
    else if (el.matches(".rbloco")) { const ok = el.querySelector(".okmsg"), bt = el.querySelector(".btn"); if (ok) c.blocos.push({ k: "ok", t: txt(ok) }); else if (bt) c.blocos.push({ k: "btn", t: txt(bt) }); }
    else { const t = txt(el); if (t) c.blocos.push({ k: "p", t, runs: cvTexto(el.innerHTML) }); }
  }
  return c;
}
function cvBase(s) {
  let b = car.base.get(s);
  if (b && b.v === car.versao) return b;
  const f = car.f, n = car.n, pal = cvPal(s);
  if (s < 0) b = { tipo: "prep", pal, label: "Antes de começar", chip: "LISTA", big: "O que vais precisar", itens: f.preparar.map((p, i) => ({ runs: cvTexto(p.t), est: p.s || null, ok: wiz.reunidos.has(i) })) };
  else if (s >= n) b = cvContResumo(f, pal);
  else {
    const p = f.passos[s];
    b = { tipo: "passo", pal, label: p.sec || f.k, chip: s + 1 + "/" + n, big: p.g || p.tit || "", num: !!p.g, leg: (p.leg || "").toUpperCase(), runs: cvTexto(p.t), ilFn: p.il || null, timer: p.timer || 0, idx: s, n };
  }
  b.v = car.versao;
  car.base.set(s, b);
  return b;
}
/* O mesmo tamanho de letra em todos os passos da receita: o maior que deixa a ilustração quase inteira em todos. */
function cvTsFluxo() {
  const L = car.L, k = [car.versao, L.W, L.H, cvFontes].join("|");
  if (car.tsK === k) return car.ts;
  let ts = Math.round(cvClamp(L.W * 0.064, 15, 21));
  for (let s = 0; s < car.n; s++) { const b = cvBase(s); while (ts > 13 && !cvMedirPasso(b, L, ts, true)) ts--; }
  car.tsK = k;
  car.ts = ts;
  return ts;
}
function cvCont(s) {
  let c = car.cont.get(s);
  if (c && c.v === car.versao && c.L === car.L) return c;
  const L = car.L, b = cvBase(s), pal = b.pal;
  c = { ...b, il: b.ilFn ? b.ilFn() : "", L };
  delete c.ilFn;
  c.lay = c.tipo === "passo" ? cvMedirPasso(c, L, cvTsFluxo()) : c.tipo === "prep" ? cvMedirPrep(c, L) : cvMedirResumo(c, L);
  const sig = { ...c, lay: null, L: null, v: null, pal: pal.bg, il: c.il ? c.il.replace(/ilc\d+/g, "ilc") : "", ts: c.lay.ts };
  c.key = [s, car.id, L.W, L.H, L.Rt, car.escuro ? 1 : 0, cvFontes].join("|") + JSON.stringify(sig);
  car.cont.set(s, c);
  return c;
}
function cvDinamica(s, c, now) {
  const d = { key: "", anima: false, g: 1, estado: "parado", rem: c.timer || 0, sec: 0, k: 1, arranque: false, ila: 1 };
  if (c.tipo === "passo") {
    if (car.chegou.s === s && !cvReduz.matches) {
      if (car.chegou.t === null) car.chegou.t = now;
      d.g = cvEO((now - car.chegou.t) / CV_GLIDE);
      if (d.g < 1) d.anima = true;
    }
    if (c.timer && timer && timer.id === car.id && timer.passo === s) {
      if (timer.acabou) { d.estado = "fim"; d.rem = 0; }
      else {
        d.estado = "corre";
        const rem = Math.max(0, (timer.fim - Date.now()) / 1000), sec = Math.ceil(rem);
        d.rem = sec;
        d.sec = sec;
        if (c.timer - rem < CV_ROLL / 1000) { d.arranque = true; d.k = ((c.timer - rem) * 1000) / CV_ROLL; }
        else if (sec < c.timer) d.k = ((sec - rem) * 1000) / CV_ROLL;
        if (cvReduz.matches) { d.k = 1; d.arranque = false; }
        d.k = cvClamp(d.k, 0, 1);
        if (d.k < 1) d.anima = true;
      }
    }
    d.key = [Math.round(d.g * 40), d.estado, d.sec, Math.round(d.k * 24), d.arranque ? 1 : 0].join(",");
    if (c.il && c.lay.iw) {
      const it = cvIl(c.il, c.pal, c.lay.iw, c.lay.ih, car.L.Rt);
      d.ila = it.estado === "p" ? (cvReduz.matches ? 1 : cvClamp((performance.now() - it.t) / 240, 0, 1)) : 0;
      if (d.ila > 0 && d.ila < 1) d.anima = true;
      d.key += "|" + it.estado + Math.round(d.ila * 12);
    }
  }
  return d;
}

/* ---- Desenhar um cartão ---- */
function cvCabecalho(x, c, lay) {
  const fg = c.pal.fg, y = lay.P;
  x.font = CVF.rot(lay.lab);
  cvLS(x, "0px");
  x.textAlign = "left";
  x.fillStyle = cvRgba(fg, 0.6);
  x.fillText(lay.labelTxt, lay.hx, y + 18);
  x.font = CVF.mono(11.5);
  cvLS(x, "1px");
  const cw = lay.chipW, x0 = lay.hx + lay.hw - cw;
  x.strokeStyle = cvRgba(fg, 0.22);
  x.lineWidth = 1;
  cvRR(x, x0 + 0.5, y + 0.5, cw - 1, 25, 12.5);
  x.stroke();
  x.fillStyle = cvRgba(fg, 0.78);
  x.textAlign = "center";
  x.fillText(c.chip, x0 + cw / 2 + 0.5, y + 17);
  x.textAlign = "left";
  cvLS(x, "0px");
}
function cvGrande(x, t, x0, y, gs, cor) {
  x.font = CVF.gr(gs);
  cvLS(x, -gs * 0.045 + "px");
  x.textAlign = "left";
  x.fillStyle = cor;
  x.fillText(t, x0, y);
  cvLS(x, "0px");
}
function cvContagem(x, c, din) {
  const lay = c.lay, fg = c.pal.fg, gs = lay.gs, y = lay.bigBase, x0 = lay.cx;
  const novo = mmss(din.sec), velho = din.arranque ? c.big : mmss(din.sec + 1), k = din.k, e = cvEO(k), d = gs * 0.9;
  x.save();
  x.beginPath();
  x.rect(0, y - gs * 0.8, car.L.W, gs * 0.86);
  x.clip();
  x.font = CVF.gr(gs);
  cvLS(x, "0px");
  const dw = x.measureText("0").width * 0.97, colW = x.measureText(":").width * 0.92;
  const slots = (t, yy, alfa, so) => {
    let xx = x0;
    x.textAlign = "center";
    for (let i = 0; i < t.length; i++) {
      const ch = t[i], w = ch === ":" ? colW : dw;
      if (!so || so(i)) { x.fillStyle = cvRgba(fg, alfa); x.fillText(ch, xx + w / 2, yy); }
      xx += w;
    }
    x.textAlign = "left";
  };
  if (k >= 1) slots(novo, y, 1);
  else if (din.arranque || velho.length !== novo.length) {
    if (din.arranque) { cvLS(x, -gs * 0.045 + "px"); x.fillStyle = cvRgba(fg, Math.pow(1 - e, 2.5)); x.fillText(velho, x0, y - d * e); cvLS(x, "0px"); }
    else slots(velho, y - d * e, Math.pow(1 - e, 2.5));
    slots(novo, y + d * (1 - e), e);
  } else {
    slots(novo, y, 1, (i) => novo[i] === velho[i]);
    slots(velho, y - d * e, Math.pow(1 - e, 2.5), (i) => novo[i] !== velho[i]);
    slots(novo, y + d * (1 - e), e, (i) => novo[i] !== velho[i]);
  }
  x.restore();
}
function cvGaugePassos(x, pal, gx, gy, gw, idx, n, prog) {
  const fg = pal.fg;
  x.font = CVF.mono(11);
  cvLS(x, "0.6px");
  x.textAlign = "left";
  x.fillStyle = cvRgba(fg, 0.45);
  x.fillText("PASSO " + (idx + 1) + " DE " + n, gx, gy + 11);
  cvLS(x, "0px");
  const gap = n > 14 ? 3 : 4, pw = (gw - gap * (n - 1)) / n, ph = 14, py = gy + 20, r = Math.min(3, pw / 2);
  for (let i = 0; i < n; i++) {
    const px = gx + i * (pw + gap);
    x.fillStyle = cvRgba(fg, i < idx ? 0.85 : 0.13);
    cvRR(x, px, py, pw, ph, r);
    x.fill();
    if (i === idx && prog > 0) {
      x.save();
      cvRR(x, px, py, pw, ph, r);
      x.clip();
      x.fillStyle = VERM;
      x.fillRect(px, py + ph * (1 - prog), pw, ph * prog);
      x.restore();
    }
  }
}
function cvGaugeTimer(x, pal, gx, gy, gw, T, rem, estado) {
  const fg = pal.fg;
  x.font = CVF.mono(11);
  cvLS(x, "0.6px");
  x.textAlign = "left";
  x.fillStyle = estado === "fim" ? cvAcc(pal) : cvRgba(fg, 0.45);
  x.fillText(estado === "corre" ? "A CONTAR" : estado === "fim" ? "ACABOU O TEMPO" : "TEMPORIZADOR", gx, gy + 11);
  x.textAlign = "right";
  x.fillStyle = cvRgba(fg, 0.45);
  x.fillText(mmss(T), gx + gw, gy + 11);
  x.textAlign = "left";
  cvLS(x, "0px");
  const minor = T <= 240 ? 10 : T <= 600 ? 30 : 60, major = T <= 600 ? 60 : 300, pxs = 11 / minor, cx = gx + gw / 2, y0 = gy + 56;
  for (let tt = 0; tt <= T; tt += minor) {
    const xx = cx + (tt - rem) * pxs;
    if (xx < gx + 2 || xx > gx + gw - 2) continue;
    const a = Math.max(0, 1 - Math.pow(Math.abs(xx - cx) / (gw / 2), 2)), maj = tt % major === 0;
    x.fillStyle = cvRgba(fg, (maj ? 0.7 : 0.28) * a);
    x.fillRect(Math.round(xx) - 1, y0 - (maj ? 22 : 11), 2, maj ? 22 : 11);
    if (maj) {
      x.font = CVF.mono(10.5);
      x.textAlign = "center";
      x.fillStyle = cvRgba(fg, 0.5 * a);
      x.fillText(String(tt / 60), xx, y0 + 15);
      x.textAlign = "left";
    }
  }
  x.fillStyle = VERM;
  x.fillRect(cx - 1, y0 - 34, 2, 34);
  x.beginPath();
  x.arc(cx, y0 - 38, 4, 0, 7);
  x.fill();
}
function cvDesenharPasso(x, c, din) {
  const L = car.L, lay = c.lay, pal = c.pal, fg = pal.fg;
  cvCabecalho(x, c, lay);
  if (lay.ph > 0) {
    x.fillStyle = cvPainel(pal);
    cvRR(x, lay.px, lay.py, lay.pw, lay.ph, lay.pr);
    x.fill();
    if (c.il && lay.iw) {
      const it = cvIl(c.il, pal, lay.iw, lay.ih, L.Rt);
      if (it.cv && din.ila > 0) {
        x.imageSmoothingEnabled = true;
        x.imageSmoothingQuality = "high";
        x.globalAlpha = cvEO(din.ila);
        x.drawImage(it.cv, lay.ix, lay.iy + (1 - cvEO(din.ila)) * 6, lay.iw, lay.ih);
        x.globalAlpha = 1;
      }
    }
  }
  if (c.big) {
    if (din.estado === "corre") cvContagem(x, c, din);
    else if (din.estado === "fim") cvGrande(x, "Já está!", lay.cx, lay.bigBase, lay.gsFim || lay.gs, cvAcc(pal));
    else cvGrande(x, c.big, lay.cx, lay.bigBase, lay.gs, fg);
  }
  if (lay.legTxt) {
    x.font = CVF.mono(11.5);
    cvLS(x, "0.6px");
    x.fillStyle = cvRgba(fg, 0.45);
    x.fillText(lay.legTxt, lay.cx, lay.legBase);
    cvLS(x, "0px");
  }
  cvLinhas(x, lay.linhas, lay.cx, lay.ty + Math.round(lay.ts * 0.98), lay.ts, lay.lh, cvFonteTx, cvRgba(fg, 0.8), fg);
  if (c.timer) cvGaugeTimer(x, pal, lay.cx, lay.gy, lay.cw, c.timer, din.rem, din.estado);
  else cvGaugePassos(x, pal, lay.cx, lay.gy, lay.cw, c.idx, c.n, din.g);
}
function cvDesenharPrep(x, c) {
  const lay = c.lay, pal = c.pal, fg = pal.fg, verde = cvVerde(pal);
  cvCabecalho(x, c, lay);
  cvLinhas(x, lay.bigLinhas, lay.cx, lay.bigBase, lay.gs, lay.glh, (b, px) => CVF.gr(px), fg, fg, false, 0, -lay.gs * 0.045);
  for (const it of lay.itens) {
    x.fillStyle = cvRgba(fg, 0.14);
    x.fillRect(lay.cx, it.y, lay.cw, 1);
    const by = it.y + 11;
    if (it.ok) { x.fillStyle = verde; cvRR(x, lay.cx, by, 28, 28, 8); x.fill(); x.strokeStyle = pal.bg; x.lineWidth = 2.4; x.lineCap = "round"; x.lineJoin = "round"; x.beginPath(); x.moveTo(lay.cx + 7.5, by + 15); x.lineTo(lay.cx + 12, by + 19.2); x.lineTo(lay.cx + 20.5, by + 9.5); x.stroke(); }
    else { x.strokeStyle = cvRgba(fg, 0.55); x.lineWidth = 2; cvRR(x, lay.cx + 1, by + 1, 26, 26, 7.5); x.stroke(); }
    const y = cvLinhas(x, it.linhas, lay.cx + 42, it.y + 11 + Math.round(lay.ts * 1.12), lay.ts, lay.lh, cvFonteTx, fg, fg);
    if (it.est) {
      x.font = CVF.tx(13);
      x.fillStyle = it.est.cls === "ok" ? verde : it.est.cls === "pouco" || it.est.cls === "falta" ? cvAcc(pal) : cvRgba(fg, 0.6);
      x.fillText(it.est.txt, lay.cx + 42, y - lay.lh + 19);
    }
  }
  if (lay.mais) { x.font = CVF.mono(11); cvLS(x, "0.6px"); x.fillStyle = cvRgba(fg, 0.5); x.fillText("+ " + lay.mais + " NA LISTA", lay.cx, car.L.H - lay.P - 4); cvLS(x, "0px"); }
}
function cvDesenharResumo(x, c) {
  const lay = c.lay, pal = c.pal, fg = pal.fg, W = car.L.W, mut = cvRgba(fg, 0.62), cx = lay.cx, cw = lay.cw;
  cvCabecalho(x, c, lay);
  x.fillStyle = c.aviso ? cvAcc(pal) : cvVerde(pal);
  x.beginPath();
  x.arc(W / 2, lay.cy, 28, 0, 7);
  x.fill();
  x.strokeStyle = pal.bg;
  x.lineWidth = 3.4;
  x.lineCap = "round";
  x.lineJoin = "round";
  x.beginPath();
  if (c.aviso) { x.moveTo(W / 2, lay.cy - 12); x.lineTo(W / 2, lay.cy + 3); x.moveTo(W / 2, lay.cy + 11); x.lineTo(W / 2, lay.cy + 11.5); }
  else { x.moveTo(W / 2 - 11, lay.cy + 1); x.lineTo(W / 2 - 3.5, lay.cy + 8.5); x.lineTo(W / 2 + 12, lay.cy - 8); }
  x.stroke();
  cvLinhas(x, lay.tit, cx, lay.titY, lay.gt, lay.tlh, cvFonteGr, fg, fg, true, cw, -lay.gt * 0.03);
  if (lay.sub.length) cvLinhas(x, lay.sub, cx, lay.subY, 15, 21.75, cvFonteTx, mut, fg, true, cw);
  for (const it of lay.itens) {
    const b = it.b, y = it.top;
    x.textAlign = "left";
    cvLS(x, "0px");
    if (b.k === "h") { x.font = CVF.mono(11); cvLS(x, "0.66px"); x.fillStyle = mut; x.fillText(b.t, cx, y + 11.3); cvLS(x, "0px"); }
    else if (b.k === "p") cvLinhas(x, it.lns, cx, y + 15, 15, 21.75, cvFonteTx, mut, fg);
    else if (b.k === "prov") {
      x.fillStyle = cvRgba(fg, 0.14);
      x.fillRect(cx, y, cw, 1);
      x.font = CVF.mono(14);
      x.fillStyle = fg;
      x.fillText(b.a, cx, y + 25);
      x.font = CVF.txb(16);
      x.fillText(b.b2, cx + 68, y + 25.5);
      x.font = CVF.tx(13);
      x.fillStyle = mut;
      x.fillText(b.c2, cx + 68, y + 46);
    } else if (b.k === "hora") {
      const tot = it.lw + 10 + it.bw, x0 = W / 2 - tot / 2;
      x.font = CVF.tx(15);
      x.fillStyle = fg;
      x.fillText(b.t, x0, y + 27);
      x.fillStyle = cvRgba(fg, 0.07);
      cvRR(x, x0 + it.lw + 10, y, it.bw, 44, 10);
      x.fill();
      x.strokeStyle = cvRgba(fg, 0.14);
      x.lineWidth = 1;
      cvRR(x, x0 + it.lw + 10.5, y + 0.5, it.bw - 1, 43, 10);
      x.stroke();
      x.font = CVF.mono(17);
      x.fillStyle = fg;
      x.fillText(b.v, x0 + it.lw + 20, y + 28);
    } else if (b.k === "ok") { x.font = CVF.txb(14); x.fillStyle = cvVerde(pal); x.fillText(b.t, cx, y + 15); }
    else if (b.k === "btn") {
      x.fillStyle = fg;
      cvRR(x, cx, y, cw, 50, 14);
      x.fill();
      x.font = CVF.txb(15);
      x.fillStyle = pal.bg;
      x.textAlign = "center";
      x.fillText(b.t, W / 2, y + 30);
      x.textAlign = "left";
    } else if (b.k === "link") {
      x.font = CVF.rot(14);
      x.fillStyle = mut;
      x.textAlign = "center";
      x.fillText(b.t, W / 2, y + 25);
      const tw = x.measureText(b.t).width;
      x.fillRect(W / 2 - tw / 2, y + 28, tw, 1);
      x.textAlign = "left";
    }
  }
}
function cvAro(x, pal) {
  if (!(pal.esc && car.escuro)) return;
  const L = car.L;
  x.strokeStyle = cvRgba(pal.fg, 0.1);
  x.lineWidth = 1.5;
  cvRR(x, 0.75, 0.75, L.W - 1.5, L.H - 1.5, L.R - 0.75);
  x.stroke();
}
function cvFace(s, now) {
  const c = cvCont(s), L = car.L;
  let fc = car.faces.get(s);
  if (!fc) {
    const cv = document.createElement("canvas");
    cv.width = Math.round(L.W * L.Rt);
    cv.height = Math.round(L.H * L.Rt);
    fc = { cv, ctx: cv.getContext("2d"), key: "" };
    car.faces.set(s, fc);
  }
  const din = cvDinamica(s, c, now), key = c.key + "#" + din.key;
  if (key === fc.key) return { cv: fc.cv, novo: false, anima: din.anima };
  const x = fc.ctx;
  x.setTransform(L.Rt, 0, 0, L.Rt, 0, 0);
  x.globalAlpha = 1;
  x.textBaseline = "alphabetic";
  x.fillStyle = c.pal.bg;
  x.fillRect(0, 0, L.W, L.H);
  if (c.tipo === "passo") cvDesenharPasso(x, c, din);
  else if (c.tipo === "prep") cvDesenharPrep(x, c);
  else cvDesenharResumo(x, c);
  cvAro(x, c.pal);
  fc.key = key;
  return { cv: fc.cv, novo: true, anima: din.anima };
}

/* ---- O motor: posição do carrossel, quadros só quando algo muda ---- */
function cvIniciar() {
  const palco = $("#wizC");
  car = { palco, cv: $("#wizCv"), ov: $("#wizOv"), sr: $("#wizSr"), view: null, L: null, f: null, n: 0, id: null, o: -1, alvo: -1, anim: null, drag: false, ptr: null, soltar: false,
    faces: new Map(), cont: new Map(), base: new Map(), tsK: "", ts: 17, versao: 1, sujo: true, raf: 0, tm: 0, chegou: { s: null, t: 0 }, ovHtml: "", ovS: null, ovOn: false, srS: null, engolir: 0, cor: "#E2E0DB", rgb: [0.886, 0.878, 0.859], escuro: false };
  cvCriarVista();
  if (window.ResizeObserver) new ResizeObserver(() => { if (car) { car.L = null; cvPedir(); } }).observe(palco);
  else window.addEventListener("resize", () => { if (car) { car.L = null; cvPedir(); } });
  const tema = () => { if (!car) return; cvLerCor(); if (car.ovS !== null) cvVarsOv(cvPal(car.ovS)); car.versao++; car.sujo = true; cvPedir(); };
  car.ov.addEventListener("scroll", cvFadeOv, { passive: true });
  cvMQ.addEventListener("change", tema);
  new MutationObserver(tema).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "class", "style"] });
}
function cvFaceVazia(s) {
  const L = car.L, pal = cvPal(s);
  let fc = car.faces.get(s);
  if (!fc) { const cv = document.createElement("canvas"); cv.width = Math.round(L.W * L.Rt); cv.height = Math.round(L.H * L.Rt); fc = { cv, ctx: cv.getContext("2d"), key: "" }; car.faces.set(s, fc); }
  if (fc.key === "vazia") return { cv: fc.cv, novo: false, anima: false };
  fc.ctx.setTransform(1, 0, 0, 1, 0, 0);
  fc.ctx.fillStyle = pal.bg;
  fc.ctx.fillRect(0, 0, fc.cv.width, fc.cv.height);
  fc.key = "vazia";
  return { cv: fc.cv, novo: true, anima: false };
}
function cvPlanoForcado() {
  if (car.view && !car.view.gl) return;
  const novo = car.cv.cloneNode(false);
  car.cv.replaceWith(novo);
  car.cv = novo;
  car.view = cvPlano(novo);
  car.L = null;
  car.faces.clear();
  car.sujo = true;
  cvPedir();
}
function cvCriarVista() {
  let v = null;
  try { v = cvGL(car.cv); } catch (e) { v = null; }
  if (!v) {
    const novo = car.cv.cloneNode(false);
    car.cv.replaceWith(novo);
    car.cv = novo;
    v = cvPlano(novo);
  }
  car.view = v;
}
function cvLerCor() {
  const cs = getComputedStyle($("#wiz .wizbox")).backgroundColor, m = (cs.match(/[\d.]+/g) || [226, 224, 219]).map(Number);
  car.cor = cs;
  car.rgb = [m[0] / 255, m[1] / 255, m[2] / 255];
  car.escuro = (m[0] + m[1] + m[2]) / 3 < 128;
}
function cvAplicarLayout() {
  const L = car.L, cv = car.cv, ov = car.ov.style;
  cv.width = Math.round(L.w * L.dpr);
  cv.height = Math.round(L.h * L.dpr);
  car.view.layout(L);
  car.faces.clear();
  car.view.limpar();
  car.versao++;
  ov.left = (L.w - L.W) / 2 + "px";
  ov.top = (L.h - L.H) / 2 + "px";
  ov.width = L.W + "px";
  ov.height = L.H + "px";
  ov.borderRadius = L.R + "px";
  ov.setProperty("--p", L.P + "px");
  ov.setProperty("--gs", Math.round(cvClamp(L.W * 0.085, 24, 32)) + "px");
  ov.setProperty("--pts", Math.round(cvClamp(L.W * 0.05, 15, 17)) + "px");
  cvLerCor();
  car.sujo = true;
}
function cvPedir() { if (car && wiz && !car.raf) car.raf = requestAnimationFrame(cvQuadro); }
function cvQuadro(now) {
  car.raf = 0;
  if (!wiz || !car.f) return;
  if (!car.L) { car.L = cvLayout(); if (!car.L) return; cvAplicarLayout(); }
  const L = car.L;
  let mexe = false;
  if (car.anim) {
    const a = car.anim;
    if (a.t0 === null) a.t0 = now;
    const k = cvClamp((now - a.t0) / a.dur, 0, 1);
    car.o = a.de + (a.para - a.de) * a.ease(k);
    car.sujo = true;
    if (k >= 1) { car.anim = null; car.o = a.para; cvChegou(now); } else mexe = true;
  }
  const vis = [], lo = Math.max(-1, Math.ceil(car.o - CV_VIS)), hi = Math.min(car.n, Math.floor(car.o + CV_VIS));
  for (let s = lo; s <= hi; s++) {
    const p = s - car.o, g = cvPlace(p);
    if (Math.abs(g.x) - (g.s * L.W) / 2 > L.w / 2 + 2) continue;
    vis.push({ s, p, g });
  }
  for (const v of vis) {
    let fc;
    try { fc = cvFace(v.s, now); }
    catch (e) { console.warn("cartão", v.s, e); fc = cvFaceVazia(v.s); }
    if (fc.novo) {
      try { car.view.upload(v.s, fc.cv); }
      catch (e) { cvPlanoForcado(); return; }
      car.sujo = true;
    }
    if (fc.anima) mexe = true;
    v.cv = fc.cv;
  }
  if (car.sujo && car.view.begin(car.rgb, car.cor)) {
    car.sujo = false;
    vis.sort((a, b) => Math.abs(b.p) - Math.abs(a.p));
    for (const v of vis) car.view.card(v.s, v.g.x, v.g.s, v.cv);
  }
  for (const s of [...car.faces.keys()]) if (Math.abs(s - car.o) > 3) { car.faces.delete(s); car.view.liberar(s); }
  cvOverlayVis();
  if (mexe) cvPedir();
  else cvAgendar();
}
function cvAgendar() {
  clearTimeout(car.tm);
  car.tm = 0;
  if (!wiz || !timer || timer.acabou || timer.id !== car.id || Math.abs(timer.passo - car.o) > 1.5) return;
  const rem = (timer.fim - Date.now()) / 1000, ms = (rem - Math.ceil(rem) + 1) * 1000;
  car.tm = setTimeout(cvPedir, Math.max(16, ms + 8));
}
function cvChegou(now) {
  car.chegou = { s: car.alvo, t: now === undefined ? null : now };
  car.sujo = true;
  const k = car.id + "|" + car.alvo;
  if (car.srS !== k) { car.srS = k; car.sr.textContent = cvTextoSr(car.alvo); }
}
function cvTextoSr(s) {
  if (s < 0) return "Antes de começar: o que vais precisar.";
  if (s >= car.n) return "Resumo.";
  const p = car.f.passos[s];
  return "Passo " + (s + 1) + " de " + car.n + ". " + (p.g || p.tit ? (p.g || p.tit) + ". " : "") + (p.leg ? cap(p.leg.toLowerCase()) + ". " : "") + cvPlano2(cvTexto(p.t));
}
function cvIrPara(e) {
  car.alvo = e;
  car.sujo = true;
  const solta = car.soltar;
  car.soltar = false;
  const dist = Math.abs(e - car.o);
  if (cvReduz.matches || !car.L || dist < 1e-4) { car.anim = null; car.o = e; cvChegou(); return; }
  const corre = !!car.anim || solta;
  car.anim = corre
    ? { de: car.o, para: e, t0: null, dur: CV_SOLTA * cvClamp(dist, 0.6, 1.5), ease: cvEO }
    : { de: car.o, para: e, t0: null, dur: CV_MOVE * cvClamp(dist * 0.8, 1, 1.6), ease: cvIO };
}
function cvOverlayVis() {
  const parado = !car.anim && !car.drag && Math.abs(car.o - car.alvo) < 1e-3, de = parado ? String(car.alvo) : "";
  if (car.palco.dataset.ecra !== de) car.palco.dataset.ecra = de;
  const on = parado && (car.alvo < 0 || car.alvo >= car.n);
  if (on !== car.ovOn) { car.ovOn = on; car.ov.classList.toggle("on", on); if (on) cvFadeOv(); }
}
function cvVarsOv(pal) {
  const s = car.ov.style, fg = pal.fg;
  const v = { "--paper": pal.bg, "--ink": fg, "--muted": cvRgba(fg, 0.62), "--line": cvRgba(fg, 0.14), "--line2": cvRgba(fg, 0.22), "--ink78": cvRgba(fg, 0.78), "--bg": cvRgba(fg, 0.07), "--chip": cvRgba(fg, 0.08), "--basil": cvVerde(pal), "--alert": cvAcc(pal), "--band": cvAcc(pal), "--acc": cvAcc(pal) };
  for (const k in v) s.setProperty(k, v[k]);
  s.colorScheme = pal.esc ? "dark" : "light";
  s.boxShadow = pal.esc && car.escuro ? "inset 0 0 0 1.5px " + cvRgba(fg, 0.1) : "none";
}
function cvFadeOv() {
  const o = car.ov;
  o.classList.toggle("mais", o.scrollHeight - o.clientHeight - o.scrollTop > 6);
}
function cvHtmlPrep(f) {
  return '<div class="cvh"><span class="cvl">Antes de começar</span><span class="cvc">LISTA</span></div><h3 class="cvbig">O que vais precisar</h3><ul class="prep">' + f.preparar.map((p, i) =>
    '<li><label class="prow"><input type="checkbox" class="reun" data-i="' + i + '"' + (wiz.reunidos.has(i) ? " checked" : "") + '><span class="box">' + CHECK + '</span><span class="ptexto">' + p.t +
    (p.s ? '<small class="est ' + p.s.cls + '">' + esc(p.s.txt) + "</small>" : "") + "</span></label></li>").join("") + "</ul>";
}
function cvHtmlResumo(f) {
  const r = f.resumo();
  return '<div class="cvh"><span class="cvl">Resumo</span><span class="cvc">' + (/rcheck aviso/.test(r) ? "FALTA" : "FEITO") + "</span></div>" + r;
}
/* Chamado por renderWiz: conteúdo novo, destino novo, o painel interativo do primeiro e do último cartão. */
function cvAtualizar(f, e) {
  if (!car) cvIniciar();
  const id = idFluxo(wiz);
  car.f = f;
  car.n = f.passos.length;
  car.versao++;
  if (car.id !== id) {
    car.id = id;
    car.faces.clear();
    car.view.limpar();
    car.cont.clear();
    car.base.clear();
    car.anim = null;
    car.drag = false;
    car.ptr = null;
    car.o = e;
    car.alvo = e;
    car.ovHtml = "";
    car.ovS = null;
    car.srS = null;
    cvChegou();
  } else if (e !== car.alvo) cvIrPara(e);
  if (e < 0 || e >= car.n) {
    const html = e < 0 ? cvHtmlPrep(f) : cvHtmlResumo(f);
    if (html !== car.ovHtml) { car.ov.innerHTML = html + '<div class="cvfade" aria-hidden="true"></div>'; car.ovHtml = html; }
    if (car.ovS !== e) { cvVarsOv(cvPal(e)); car.ovS = e; car.ov.scrollTop = 0; }
    requestAnimationFrame(cvFadeOv);
  }
  car.sujo = true;
  cvPedir();
}
function cvParar() {
  if (!car) return;
  if (car.raf) cancelAnimationFrame(car.raf);
  clearTimeout(car.tm);
  Object.assign(car, { raf: 0, tm: 0, anim: null, drag: false, ptr: null, id: null, ovHtml: "", ovS: null, ovOn: false, srS: null });
  car.faces.clear();
  car.cont.clear();
  car.base.clear();
  car.view.limpar();
  car.ov.classList.remove("on");
  car.ov.innerHTML = "";
  car.sr.textContent = "";
}
function cvToque(ev) {
  if (!car.L || ev.target.closest(".cvov")) return;
  const r = car.palco.getBoundingClientRect(), dx = ev.clientX - (r.left + r.width / 2);
  if (dx > car.L.W / 2 + 6) wizAvancar();
  else if (dx < -car.L.W / 2 - 6 && wiz.ecra > -1) wizRecuar();
}

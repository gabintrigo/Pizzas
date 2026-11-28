/* Compras · ligação ao Supabase.
   Faz o papel do window.claude da versão que corria no Claude, por isso o resto da app não muda:
   - use("db"): coleções e documentos na tabela cs_docs, com tempo real e uma cópia no telemóvel para abrir sem rede;
   - use("sample"): leitura de faturas e fotos pela função compras-ler (Claude API com a chave do projeto).
   Entrada com a conta da app Fogo & Sabor (Supabase Auth). */
(function () {
  "use strict";
  var URL_SB = "https://goohkjdmrwehuwkmekel.supabase.co";
  var CHAVE = "sb_publishable_bi1EIKLNlPMTIw4C73RC8w_D1OTBXU7";
  var TAB = "cs_docs";
  var sb = window.supabase.createClient(URL_SB, CHAVE, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, storageKey: "compras.sessao" },
  });

  /* ---------------- entrada ---------------- */
  var CSS =
    "#csEntrar{position:fixed;inset:0;z-index:2147483000;display:grid;place-items:center;padding:24px max(20px,env(safe-area-inset-right)) calc(24px + env(safe-area-inset-bottom)) max(20px,env(safe-area-inset-left));background:var(--bg,#EDEBE7);color:var(--ink,#141317);font-family:Geist,-apple-system,system-ui,sans-serif;overflow:auto}" +
    "#csEntrar form{display:grid;gap:12px;width:min(380px,100%);padding:28px 22px 22px;border-radius:30px;background:var(--paper,#fff);box-shadow:var(--som,0 10px 30px rgba(0,0,0,.08))}" +
    "#csEntrar img{width:64px;height:64px;border-radius:16px;justify-self:center}" +
    "#csEntrar h1{margin:6px 0 0;font:600 26px/1.15 Geist,-apple-system,system-ui,sans-serif;letter-spacing:-.03em;text-align:center}" +
    "#csEntrar .cs-s{margin:-4px 0 8px;font-size:14px;line-height:1.4;color:var(--muted,#6B6661);text-align:center}" +
    "#csEntrar label{display:grid;gap:6px;font-size:13px;font-weight:500;color:var(--muted,#6B6661)}" +
    "#csEntrar input{box-sizing:border-box;width:100%;height:50px;padding:0 16px;border:0;border-radius:16px;background:var(--chip,#EAE7E2);color:var(--ink,#141317);font:400 16px Geist,-apple-system,system-ui,sans-serif}" +
    "#csEntrar input:focus{outline:2px solid var(--ink,#141317);outline-offset:1px}" +
    "#csEntrar .cs-e{min-height:18px;margin:0;font-size:13.5px;line-height:1.35;color:var(--acc,#E5432F)}" +
    "#csEntrar button{height:52px;border:0;border-radius:99px;background:var(--ink,#141317);color:var(--paper,#fff);font:600 16px Geist,-apple-system,system-ui,sans-serif;cursor:pointer}" +
    "#csEntrar button:disabled{opacity:.55}" +
    "#csEntrar .cs-n{margin:4px 0 0;font-size:12.5px;line-height:1.4;color:var(--muted,#6B6661);text-align:center}" +
    ".csconta{margin:28px 6px 8px;font-size:13px;color:var(--muted,#6B6661);text-align:center}" +
    ".csconta button{margin-left:6px;padding:6px 10px;border:0;border-radius:99px;background:var(--chip,#EAE7E2);color:var(--ink,#141317);font:500 13px Geist,-apple-system,system-ui,sans-serif;cursor:pointer}";

  function quandoPronto(fn) {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", fn, { once: true });
    else fn();
  }
  function estilos() {
    if (document.getElementById("csEstilos")) return;
    var s = document.createElement("style");
    s.id = "csEstilos";
    s.textContent = CSS;
    document.head.appendChild(s);
  }
  function pedirEntrada(aviso) {
    return new Promise(function (ok) {
      quandoPronto(function () {
        estilos();
        var velho = document.getElementById("csEntrar");
        if (velho) velho.remove();
        var el = document.createElement("div");
        el.id = "csEntrar";
        el.setAttribute("role", "dialog");
        el.setAttribute("aria-modal", "true");
        el.setAttribute("aria-labelledby", "csTit");
        el.innerHTML =
          '<form novalidate><img src="icone-192.png" alt=""><h1 id="csTit">Compras</h1>' +
          '<p class="cs-s">Entra com a tua conta da app Fogo &amp; Sabor.</p>' +
          '<label>Email<input name="email" type="email" autocomplete="username" inputmode="email" autocapitalize="off" spellcheck="false" required></label>' +
          '<label>Palavra-passe<input name="senha" type="password" autocomplete="current-password" required></label>' +
          '<p class="cs-e" role="alert"></p><button type="submit">Entrar</button>' +
          '<p class="cs-n">Só entra quem tem acesso às compras e ao stock.</p></form>';
        document.body.appendChild(el);
        var f = el.querySelector("form"), erro = el.querySelector(".cs-e"), b = el.querySelector("button");
        erro.textContent = aviso || "";
        setTimeout(function () { try { f.email.focus(); } catch (e) {} }, 60);
        f.addEventListener("submit", function (ev) {
          ev.preventDefault();
          var email = f.email.value.trim(), senha = f.senha.value;
          if (!email || !senha) { erro.textContent = "Escreve o email e a palavra-passe."; return; }
          b.disabled = true;
          b.textContent = "A entrar…";
          erro.textContent = "";
          sb.auth.signInWithPassword({ email: email, password: senha }).then(function (r) {
            if (r.error) throw r.error;
            return temAcesso();
          }).then(function (pode) {
            if (pode === true) { el.remove(); ok(); return; }
            return sb.auth.signOut().catch(function () {}).then(function () {
              erro.textContent = pode === false ? "Esta conta não tem acesso às compras e ao stock." : "Sem ligação. Tenta outra vez.";
            });
          }).catch(function (e) {
            var m = String((e && e.message) || "");
            erro.textContent = /invalid login|invalid_credentials|invalid email or password/i.test(m) ? "Email ou palavra-passe errados." : /fetch|network|load failed/i.test(m) ? "Sem ligação à internet." : "Não deu para entrar. Tenta outra vez.";
          }).then(function () {
            if (document.body.contains(el)) { b.disabled = false; b.textContent = "Entrar"; }
          });
        });
      });
    });
  }
  function temAcesso() {
    return sb.rpc("cs_pode").then(function (r) { return r.error ? null : r.data === true; }, function () { return null; });
  }
  var acesso = (async function () {
    var s = null;
    try { s = (await sb.auth.getSession()).data.session; } catch (e) {}
    if (s) {
      var pode = await temAcesso();
      if (pode === true || pode === null) return; // sem rede: abre com a cópia guardada no telemóvel
      await sb.auth.signOut().catch(function () {});
      return pedirEntrada("Esta conta não tem acesso às compras e ao stock.");
    }
    return pedirEntrada("");
  })();
  var entrou = false;
  acesso.then(function () { entrou = true; });
  sb.auth.onAuthStateChange(function (ev) {
    if (ev !== "SIGNED_OUT") return;
    limparCopias();
    if (entrou) setTimeout(function () { location.reload(); }, 50); // a sessão acabou com a app aberta: volta ao ecrã de entrada
  });
  quandoPronto(function () {
    acesso.then(function () {
      estilos();
      var alvo = document.querySelector("#pStock main") || document.querySelector("#pStock");
      if (!alvo || document.querySelector(".csconta")) return;
      sb.auth.getUser().then(function (r) {
        var p = document.createElement("p");
        p.className = "csconta";
        p.innerHTML = '<span></span><button type="button">Sair</button>';
        p.querySelector("span").textContent = r.data && r.data.user && r.data.user.email ? r.data.user.email : "";
        p.querySelector("button").addEventListener("click", function () {
          sb.auth.signOut().catch(function () {}).then(function () { location.reload(); });
        });
        alvo.appendChild(p);
      });
    });
  });

  /* ---------------- base de dados ---------------- */
  var cols = new Map(), docOuv = new Map(), pend = new Map(), pendApagar = new Set(), carregando = new Map(), tCopia = new Map();
  function clone(o) { return o == null ? o : JSON.parse(JSON.stringify(o)); }
  function igual(a, b) { return JSON.stringify(a) === JSON.stringify(b); }
  function col(n) {
    var c = cols.get(n);
    if (!c) {
      c = { docs: new Map(), ouv: new Set(), erros: new Set(), servidor: false, espera: 0 };
      cols.set(n, c);
      try {
        var t = localStorage.getItem("compras.copia." + n);
        if (t) JSON.parse(t).forEach(function (par) { c.docs.set(par[0], par[1]); });
      } catch (e) {}
    }
    return c;
  }
  function guardarCopia(n) {
    clearTimeout(tCopia.get(n));
    tCopia.set(n, setTimeout(function () {
      try { localStorage.setItem("compras.copia." + n, JSON.stringify(Array.from(col(n).docs))); } catch (e) {}
    }, 400));
  }
  function limparCopias() {
    try { Object.keys(localStorage).forEach(function (k) { if (k.indexOf("compras.copia.") === 0) localStorage.removeItem(k); }); } catch (e) {}
  }
  function snapCol(n) {
    var c = col(n), docs = Array.from(c.docs).map(function (par) { return { id: par[0], exists: true, data: function () { return clone(par[1]); } }; });
    return { docs: docs, size: docs.length, empty: !docs.length, metadata: { fromCache: !c.servidor, hasPendingWrites: false } };
  }
  function snapDoc(n, id) {
    var c = col(n), d = c.docs.get(id);
    return { id: id, exists: d !== undefined, data: function () { return d === undefined ? undefined : clone(d); }, metadata: { fromCache: !c.servidor } };
  }
  function emitir(n) {
    var c = col(n);
    if (c.ouv.size) { var s = snapCol(n); c.ouv.forEach(function (cb) { try { cb(s); } catch (e) { console.error(e); } }); }
    docOuv.forEach(function (set, k) {
      if (k.indexOf(n + "/") !== 0) return;
      var sd = snapDoc(n, k.slice(n.length + 1));
      set.forEach(function (cb) { try { cb(sd); } catch (e) { console.error(e); } });
    });
    guardarCopia(n);
  }
  function emitirDepois(n) { Promise.resolve().then(function () { emitir(n); }); }
  function carregar(n) {
    if (carregando.has(n)) return carregando.get(n);
    var p = (async function () {
      await acesso;
      var r = await sb.from(TAB).select("id,data").eq("col", n).limit(5000);
      if (r.error) throw r.error;
      var c = col(n), novos = new Map();
      r.data.forEach(function (l) { if (String(l.id).charAt(0) !== "_") novos.set(l.id, l.data); }); // "_…" são registos internos
      pend.forEach(function (q, k) {
        if (k.indexOf(n + "/") !== 0) return;
        var id = k.slice(n.length + 1);
        if (pendApagar.has(k)) novos.delete(id);
        else if (c.docs.has(id)) novos.set(id, c.docs.get(id));
      });
      var mudou = !c.servidor || c.docs.size !== novos.size;
      if (!mudou) novos.forEach(function (d, id) { if (!mudou && !igual(d, c.docs.get(id))) mudou = true; });
      c.docs = novos;
      c.servidor = true;
      c.espera = 0;
      if (mudou) emitir(n);
    })();
    carregando.set(n, p);
    p.then(function () { carregando.delete(n); }, function (e) {
      carregando.delete(n);
      var c = col(n);
      if (!c.docs.size && !c.servidor) c.erros.forEach(function (cb) { try { cb(e); } catch (x) {} });
      c.espera = Math.min(60000, (c.espera || 2500) * 2);
      setTimeout(function () { if (c.ouv.size || temOuvintesDoc(n)) carregar(n).catch(function () {}); }, c.espera);
    });
    return p;
  }
  function temOuvintesDoc(n) { var t = false; docOuv.forEach(function (set, k) { if (set.size && k.indexOf(n + "/") === 0) t = true; }); return t; }
  var ultimaVolta = 0;
  function recarregarTudo() {
    var agora = Date.now();
    if (agora - ultimaVolta < 4000) return;
    ultimaVolta = agora;
    cols.forEach(function (c, n) { if (c.ouv.size || temOuvintesDoc(n)) carregar(n).catch(function () {}); });
  }
  var canal = null, jaLigou = false;
  function ligarTempoReal() {
    if (canal) return;
    acesso.then(function () {
      if (canal) return;
      canal = sb.channel("compras-docs")
        .on("postgres_changes", { event: "*", schema: "public", table: TAB }, function (p) {
          var nv = p.new && p.new.col ? p.new : null, vl = p.old || {};
          var n = nv ? nv.col : vl.col, id = nv ? nv.id : vl.id;
          if (!n || !id || !cols.has(n) || String(id).charAt(0) === "_") return;
          if ((pend.get(n + "/" + id) || 0) > 0) return; // ainda há uma escrita nossa a caminho
          var c = cols.get(n);
          if (p.eventType === "DELETE") { if (!c.docs.has(id)) return; c.docs.delete(id); }
          else { if (igual(c.docs.get(id), nv.data)) return; c.docs.set(id, nv.data); }
          emitir(n);
        })
        .subscribe(function (estado) {
          if (estado === "SUBSCRIBED") { if (jaLigou) { ultimaVolta = 0; recarregarTudo(); } jaLigou = true; }
        });
    });
  }
  document.addEventListener("visibilitychange", function () { if (!document.hidden) { recarregarTudo(); if (typeof enviarFila === "function") enviarFila(); } });
  window.addEventListener("online", function () { ultimaVolta = 0; esperaFila = 0; enviarFila(); recarregarTudo(); });

  function ouvirCol(n, cb, erro) {
    var c = col(n);
    c.ouv.add(cb);
    if (erro) c.erros.add(erro);
    Promise.resolve().then(function () { if (c.docs.size || c.servidor) cb(snapCol(n)); });
    carregar(n).catch(function () {});
    ligarTempoReal();
    return function () { c.ouv.delete(cb); if (erro) c.erros.delete(erro); };
  }
  function ouvirDoc(n, id, cb, erro) {
    var k = n + "/" + id, set = docOuv.get(k), c = col(n);
    if (!set) { set = new Set(); docOuv.set(k, set); }
    set.add(cb);
    if (erro) c.erros.add(erro);
    Promise.resolve().then(function () { if (c.docs.has(id) || c.servidor) cb(snapDoc(n, id)); });
    carregar(n).catch(function () {});
    ligarTempoReal();
    return function () { set.delete(cb); if (erro) c.erros.delete(erro); };
  }
  function erroDe(e) {
    var m = String((e && (e.message || e.error_description)) || ""), cod = String((e && e.code) || "");
    var er = new Error(/fetch|network|load failed/i.test(m) ? "Sem ligação à internet." : cod === "42501" || /row-level security|permission/i.test(m) ? "Sem permissão para guardar." : cod === "P0002" || /not-found/.test(m) ? "Isto já não existe." : "Não guardou.");
    er.code = cod === "42501" ? "permission_denied" : cod === "P0002" ? "not_found" : "falha";
    er.cause = e;
    return er;
  }
  /* Escrever: a mudança aparece logo no ecrã e segue para o Supabase.
     Sem rede, fica numa fila guardada no telemóvel (compras.fila) e segue, pela ordem, quando a ligação voltar.
     Se o Supabase recusar (permissão, documento apagado), a mudança é desfeita e lê-se outra vez o que lá está. */
  var FILA = "compras.fila", fila = [], aEnviar = false, tFila = 0, esperaFila = 0;
  try { fila = JSON.parse(localStorage.getItem(FILA) || "[]"); if (!Array.isArray(fila)) fila = []; } catch (e) { fila = []; }
  fila.forEach(function (q) { var k = q.n + "/" + q.id; pend.set(k, (pend.get(k) || 0) + 1); if (q.op === "delete") pendApagar.add(k); else pendApagar.delete(k); });
  function guardarFila() { try { if (fila.length) localStorage.setItem(FILA, JSON.stringify(fila)); else localStorage.removeItem(FILA); } catch (e) {} }
  function semRede(e) { var m = String((e && (e.message || e.error_description || e.details)) || e || ""); return /fetch|network|load failed|offline|internet/i.test(m); }
  function avisarFila(extra) { try { window.dispatchEvent(new CustomEvent("cs-fila", { detail: Object.assign({ n: fila.length }, extra || {}) })); } catch (e) {} }
  function pedidoDe(q) {
    return (async function () {
      await acesso;
      var r;
      if (q.op === "set") { r = await sb.from(TAB).upsert({ col: q.n, id: q.id, data: q.d }, { onConflict: "col,id" }).select("data").single(); if (r.error) throw r.error; return r.data.data; }
      if (q.op === "update") { r = await sb.rpc("cs_atualizar", { p_col: q.n, p_id: q.id, p_campos: q.d }); if (r.error) throw r.error; return r.data; }
      r = await sb.from(TAB).delete().eq("col", q.n).eq("id", q.id);
      if (r.error) throw r.error;
      return null;
    })();
  }
  function largar(k) {
    var q = (pend.get(k) || 1) - 1;
    if (q > 0) { pend.set(k, q); return false; }
    pend.delete(k);
    pendApagar.delete(k);
    return true;
  }
  function soltar(q, res) {
    var c = col(q.n);
    if (!largar(q.n + "/" + q.id)) return;
    if (res === null) { if (c.docs.has(q.id)) { c.docs.delete(q.id); emitir(q.n); } }
    else if (res !== undefined && !igual(res, c.docs.get(q.id))) { c.docs.set(q.id, res); emitir(q.n); }
  }
  function porNaFila(q) {
    fila.push({ n: q.n, id: q.id, op: q.op, d: q.d });
    guardarFila();
    avisarFila();
    clearTimeout(tFila);
    tFila = setTimeout(enviarFila, esperaFila || 4000);
  }
  function enviarFila() {
    if (aEnviar || !fila.length) return;
    aEnviar = true;
    clearTimeout(tFila);
    var enviadas = 0, erro = false;
    (async function () {
      while (fila.length) {
        var q = fila[0], res;
        try { res = await pedidoDe(q); }
        catch (e) {
          if (semRede(e)) break;
          fila.shift(); // o Supabase recusou: larga e lê outra vez o que lá está
          guardarFila();
          largar(q.n + "/" + q.id);
          erro = true;
          carregar(q.n).catch(function () {});
          continue;
        }
        fila.shift();
        guardarFila();
        enviadas++;
        soltar(q, res);
      }
    })().catch(function () {}).then(function () {
      aEnviar = false;
      avisarFila({ enviadas: enviadas, erro: erro });
      if (fila.length) { esperaFila = Math.min(60000, (esperaFila || 4000) * 2); clearTimeout(tFila); tFila = setTimeout(enviarFila, esperaFila); }
      else esperaFila = 0;
    });
  }
  acesso.then(function () { if (fila.length) enviarFila(); });
  window.__csFila = function () { return fila.length; };
  function escrever(n, id, aplicar, q, apagar) {
    var k = n + "/" + id, c = col(n), antes = c.docs.has(id) ? clone(c.docs.get(id)) : undefined;
    q.n = n;
    q.id = id;
    aplicar(c);
    pend.set(k, (pend.get(k) || 0) + 1);
    if (apagar) pendApagar.add(k); else pendApagar.delete(k);
    emitirDepois(n);
    if (fila.length) { porNaFila(q); return Promise.resolve(); } // há mudanças por enviar: esta vai atrás delas, pela ordem
    return pedidoDe(q).then(function (res) {
      soltar(q, res);
      return res;
    }, function (e) {
      if (semRede(e)) { porNaFila(q); return undefined; }
      largar(k);
      carregar(n).catch(function () {
        if (antes === undefined) c.docs.delete(id); else c.docs.set(id, antes);
        emitir(n);
      });
      throw erroDe(e);
    });
  }
  /* quem mudou e quando: cada escrita leva _por (email da conta) e _em (hora) */
  var quem = null;
  acesso.then(function () {
    sb.auth.getUser().then(function (r) { var u = r && r.data && r.data.user; quem = u ? u.email || u.id : null; }).catch(function () {});
  });
  function carimbo(d) {
    if (quem && d && typeof d === "object" && !Array.isArray(d)) { d._por = quem; d._em = Date.now(); }
    return d;
  }
  function novoId() {
    var a = "abcdefghijklmnopqrstuvwxyz0123456789", b = new Uint8Array(20), s = "";
    crypto.getRandomValues(b);
    for (var i = 0; i < b.length; i++) s += a[b[i] % 36];
    return s;
  }
  function refDoc(n, id) {
    return {
      id: id,
      path: n + "/" + id,
      onSnapshot: function (cb, erro) { return ouvirDoc(n, id, cb, erro); },
      get: function () { return carregar(n).catch(function () {}).then(function () { return snapDoc(n, id); }); },
      set: function (dados) {
        var d = carimbo(clone(dados) || {});
        return escrever(n, id, function (c) { c.docs.set(id, clone(d)); }, { op: "set", d: d }).then(function () {});
      },
      update: function (campos) {
        var p = carimbo(clone(campos) || {});
        return escrever(n, id, function (c) { if (c.docs.has(id)) c.docs.set(id, Object.assign({}, c.docs.get(id), clone(p))); }, { op: "update", d: p }).then(function () {});
      },
      delete: function () {
        return escrever(n, id, function (c) { c.docs.delete(id); }, { op: "delete", d: null }, true).then(function () {});
      },
    };
  }
  function refCol(n) {
    return {
      id: n,
      path: n,
      doc: function (id) { return refDoc(n, id || novoId()); },
      onSnapshot: function (cb, erro) { return ouvirCol(n, cb, erro); },
      get: function () { return carregar(n).catch(function () {}).then(function () { return snapCol(n); }); },
      add: function (dados) { var id = novoId(); return refDoc(n, id).set(dados).then(function () { return refDoc(n, id); }); },
    };
  }
  var db = {
    collection: function (caminho) { return refCol(String(caminho)); },
    doc: function (caminho) { var p = String(caminho).split("/"); return refDoc(p[0], p.slice(1).join("/")); },
  };

  /* registo do ecrã do iPhone (ecra.js): fica em config/_ecra, fora do resto da app */
  window.__csEcra = function (novo) {
    return acesso.then(async function () {
      var r = await sb.from(TAB).select("id,data").eq("col", "config").eq("id", "_ecra").limit(1);
      var velho = !r.error && Array.isArray(r.data) ? r.data.filter(function (l) { return l.id === "_ecra"; })[0] : null;
      var antes = velho && velho.data && Array.isArray(velho.data.eventos) ? velho.data.eventos : [];
      var vistos = {}, eventos = [];
      antes.concat(novo.eventos || []).forEach(function (e) {
        if (!e) return;
        var k = e.q + "|" + e.a + "|" + e.m;
        if (vistos[k]) return;
        vistos[k] = true;
        eventos.push(e);
      });
      var dados = Object.assign({}, novo, { eventos: eventos.slice(-40), atualizado: new Date().toISOString() });
      await sb.from(TAB).upsert({ col: "config", id: "_ecra", data: dados }, { onConflict: "col,id" });
    }).catch(function () {});
  };

  /* registo de erros: o que falhar no iPhone fica em config/_erros (os últimos 40), fora do resto da app */
  var errosNovos = [], tErros = 0, errosVistos = {};
  function versao() { var s = document.querySelector('script[src*="ecra.js"]'); var m = s && /[?&]v=([a-z0-9]+)/.exec(s.getAttribute("src") || ""); return m ? m[1] : ""; }
  function registarErro(msg, onde) {
    var m = String(msg || "").slice(0, 300);
    if (!m || /ResizeObserver loop|^Script error\.?$|AbortError|Load failed$|Failed to fetch$/i.test(m)) return;
    var k = m + "|" + onde;
    if (errosVistos[k]) return;
    errosVistos[k] = true;
    errosNovos.push({ m: m, o: String(onde || "").slice(0, 160), t: new Date().toISOString(), v: versao(), tab: (function () { try { return localStorage.getItem("compras.tab") || ""; } catch (e) { return ""; } })() });
    clearTimeout(tErros);
    tErros = setTimeout(enviarErros, 3000);
  }
  function enviarErros() {
    if (!errosNovos.length) return;
    var novos = errosNovos.splice(0);
    acesso.then(async function () {
      var r = await sb.from(TAB).select("id,data").eq("col", "config").eq("id", "_erros").limit(1);
      var velho = !r.error && Array.isArray(r.data) ? r.data.filter(function (l) { return l.id === "_erros"; })[0] : null;
      var antes = velho && velho.data && Array.isArray(velho.data.erros) ? velho.data.erros : [];
      await sb.from(TAB).upsert({ col: "config", id: "_erros", data: { erros: antes.concat(novos).slice(-40), ua: navigator.userAgent.slice(0, 160), atualizado: new Date().toISOString() } }, { onConflict: "col,id" });
    }).catch(function () {});
  }
  window.addEventListener("error", function (ev) {
    if (!ev || ev.target && ev.target !== window && ev.target.tagName) return; // recursos que não carregaram (imagens, fontes)
    registarErro(ev.message || (ev.error && ev.error.message), (ev.filename || "").split("/").pop() + ":" + (ev.lineno || 0) + ":" + (ev.colno || 0));
  });
  window.addEventListener("unhandledrejection", function (ev) {
    var e = ev && ev.reason;
    registarErro(e && (e.message || e.code) ? (e.code ? e.code + ": " : "") + (e.message || "") : String(e), "promessa");
  });
  window.__csErro = registarErro;

  /* ---------------- leitura de faturas e fotos ---------------- */
  function base64(blob) {
    return new Promise(function (ok, falha) {
      var r = new FileReader();
      r.onload = function () { ok(String(r.result).split(",")[1] || ""); };
      r.onerror = function () { falha(r.error); };
      r.readAsDataURL(blob);
    });
  }
  function erroLeitura(m, codigo) { var e = new Error(m); e.code = codigo; return e; }
  var sample = {
    limits: function () { return Promise.resolve({ images: { maxCount: 5, mediaTypes: ["image/jpeg", "image/png", "image/webp", "image/gif"] } }); },
    json: async function (pedido, op) {
      op = op || {};
      await acesso;
      var imagens = [];
      for (var i = 0; i < (op.images || []).length; i++) {
        var b = op.images[i];
        if (b.size > 4.5 * 1024 * 1024) throw erroLeitura("Imagem grande demais.", "image_rejected");
        imagens.push({ tipo: b.type || "image/jpeg", dados: await base64(b) });
      }
      var s = (await sb.auth.getSession()).data.session;
      if (!s) throw erroLeitura("A sessão terminou.", "session_expired");
      var r;
      try {
        r = await fetch(URL_SB + "/functions/v1/compras-ler", {
          method: "POST",
          headers: { "Content-Type": "application/json", apikey: CHAVE, Authorization: "Bearer " + s.access_token },
          body: JSON.stringify({ prompt: String(pedido), imagens: imagens }),
          signal: op.signal,
        });
      } catch (e) {
        if (op.signal && op.signal.aborted) throw erroLeitura("Cancelado.", "cancelled");
        throw erroLeitura("Sem ligação.", "network");
      }
      var j = null;
      try { j = await r.json(); } catch (e) {}
      if (r.status === 401) throw erroLeitura("A sessão terminou.", "session_expired");
      if (r.status === 429) throw erroLeitura("Muitos pedidos.", "rate_limited");
      if (r.status === 413) throw erroLeitura("Demasiado grande.", "prompt_too_large");
      if (!r.ok || !j) throw erroLeitura((j && j.erro) || "A leitura falhou.", (j && j.codigo) || "falha");
      if (j.json === undefined || j.json === null) throw erroLeitura("Resposta vazia.", "invalid_json");
      return j.json;
    },
  };

  window.claude = Object.freeze({
    use: function (nome) {
      if (nome === "db") return acesso.then(function () { return db; });
      if (nome === "sample") return Promise.resolve(sample);
      return Promise.resolve(null);
    },
  });

  if ("serviceWorker" in navigator && location.protocol === "https:") {
    window.addEventListener("load", function () { navigator.serviceWorker.register("sw.js").catch(function () {}); });
  }
})();

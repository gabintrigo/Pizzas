// Supabase a fingir, para testar a PWA sem rede: guarda tudo em memória e imita o tempo real.
(function () {
  const store = (window.__cs = new Map());
  (window.__semente || []).forEach(([col, id, data]) => store.set(col + "/" + id, { col, id, data }));
  const LAT = window.__latencia || 60;
  const rt = [], authCbs = [];
  let sessao = null;
  try { sessao = JSON.parse(localStorage.getItem("mock.sessao") || "null"); } catch (e) {}
  window.__pedidos = [];
  const espera = (v) => new Promise((ok, falha) => setTimeout(() => (window.__offline ? falha(new TypeError("Failed to fetch")) : ok(typeof v === "function" ? v() : v)), LAT));
  function avisar(tipo, linha) {
    setTimeout(() => rt.forEach((cb) => cb({ eventType: tipo, new: tipo === "DELETE" ? {} : { col: linha.col, id: linha.id, data: JSON.parse(JSON.stringify(linha.data)) }, old: tipo === "DELETE" ? { col: linha.col, id: linha.id } : {} })), LAT);
  }
  window.__externo = (col, id, data) => { const k = col + "/" + id; const ex = store.get(k); const l = { col, id, data }; store.set(k, l); avisar(ex ? "UPDATE" : "INSERT", l); };
  window.__externoApagar = (col, id) => { const k = col + "/" + id; if (store.delete(k)) avisar("DELETE", { col, id }); };
  function tabela() {
    const q = { filtros: {}, op: "select" };
    const b = {
      select() { return b; },
      eq(c, v) { q.filtros[c] = v; return b; },
      limit() { return b; },
      upsert(obj) { q.op = "upsert"; q.obj = obj; return b; },
      delete() { q.op = "delete"; return b; },
      single() { return b; },
      then(ok, falha) {
        window.__pedidos.push(q.op + " " + JSON.stringify(q.filtros) + (q.obj ? " " + q.obj.col + "/" + q.obj.id : ""));
        if (!sessao) return espera({ data: null, error: { code: "42501", message: "permission denied" } }).then(ok, falha);
        return espera(() => {
          if (q.op === "select") return { data: [...store.values()].filter((l) => l.col === q.filtros.col).map((l) => ({ id: l.id, data: JSON.parse(JSON.stringify(l.data)) })), error: null };
          if (q.op === "upsert") { const k = q.obj.col + "/" + q.obj.id, ex = store.has(k); const l = { col: q.obj.col, id: q.obj.id, data: JSON.parse(JSON.stringify(q.obj.data)) }; store.set(k, l); avisar(ex ? "UPDATE" : "INSERT", l); return { data: { data: l.data }, error: null }; }
          if (q.op === "delete") { const k = q.filtros.col + "/" + q.filtros.id; if (store.delete(k)) avisar("DELETE", { col: q.filtros.col, id: q.filtros.id }); return { data: null, error: null }; }
        }).then(ok, falha);
      },
    };
    return b;
  }
  const cliente = {
    auth: {
      getSession: async () => ({ data: { session: sessao } }),
      getUser: async () => ({ data: { user: sessao && sessao.user } }),
      signInWithPassword: ({ email, password }) => espera(() => {
        if (password !== "certa") return { data: { session: null }, error: { message: "Invalid login credentials" } };
        sessao = { access_token: "tok-" + Date.now(), user: { email } };
        localStorage.setItem("mock.sessao", JSON.stringify(sessao));
        authCbs.forEach((cb) => cb("SIGNED_IN", sessao));
        return { data: { session: sessao }, error: null };
      }),
      signOut: async () => { sessao = null; localStorage.removeItem("mock.sessao"); authCbs.forEach((cb) => cb("SIGNED_OUT", null)); return { error: null }; },
      onAuthStateChange: (cb) => { authCbs.push(cb); return { data: { subscription: { unsubscribe() {} } } }; },
    },
    from: () => tabela(),
    rpc: (fn, a) => espera(() => {
      window.__pedidos.push("rpc " + fn);
      if (fn === "cs_pode") return { data: !!sessao && window.__podeAcesso !== false, error: null };
      if (fn === "cs_atualizar") {
        const k = a.p_col + "/" + a.p_id, l = store.get(k);
        if (!l) return { data: null, error: { code: "P0002", message: "not-found" } };
        l.data = Object.assign({}, l.data, JSON.parse(JSON.stringify(a.p_campos)));
        avisar("UPDATE", l);
        return { data: JSON.parse(JSON.stringify(l.data)), error: null };
      }
      return { data: null, error: { message: "rpc desconhecida" } };
    }),
    channel: () => {
      const c = { on(_t, _f, cb) { rt.push(cb); return c; }, subscribe(cb) { setTimeout(() => cb && cb("SUBSCRIBED"), LAT); return c; } };
      return c;
    },
  };
  window.supabase = { createClient: () => cliente };
})();

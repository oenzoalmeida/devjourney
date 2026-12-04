/* Execução REAL de SQL com SQLite compilado para WebAssembly (sql.js 1.14.2 local, sem CDN). Banco em memória, descartado a cada execução. */
importScripts("./common.js");
const BASE = new URL("../../vendor/", self.location.href).href;
let SQL = null, loading = null;
async function boot() {
  if (SQL) return SQL;
  if (!loading) loading = (async () => {
    importScripts(BASE + "sql-wasm.js");
    SQL = await self.initSqlJs({ locateFile: (f) => BASE + f });
    return SQL;
  })();
  return loading;
}
const norm = (v) => (typeof v === "bigint" ? Number(v) : v);
self.onmessage = async (event) => {
  const { type, code, spec } = event.data || {};
  try {
    const sql = await boot();
    if (type === "init") { self.postMessage({ type: "ready" }); return; }
    if (typeof code !== "string" || code.length > MAX_CODE) throw new Error("O código ultrapassa 12 mil caracteres.");
    const bad = validateQuery(code); if (bad) throw new Error(bad);
    const db = new sql.Database();
    try {
      db.run(spec.setup);
      const res = db.exec(code.trim().replace(/;\s*$/, ""));
      const r = res[0] || { columns: [], values: [] };
      const cols = r.columns.map((c) => c.toLowerCase()), want = spec.columns.map((c) => c.toLowerCase());
      const rows = r.values.map((row) => row.map(norm));
      const issues = []; let passed = 0; const total = spec.rows.length + 1;
      if (JSON.stringify(cols) === JSON.stringify(want)) passed++; else issues.push("Colunas esperadas: " + spec.columns.join(", ") + " (recebido: " + (r.columns.join(", ") || "nenhuma") + ").");
      const key = (x) => JSON.stringify(x);
      const got = spec.ordered ? rows : rows.slice().sort((a, b) => (key(a) < key(b) ? -1 : 1));
      const exp = spec.ordered ? spec.rows : spec.rows.slice().sort((a, b) => (key(a) < key(b) ? -1 : 1));
      for (let i = 0; i < exp.length; i++) { if (key(got[i]) === key(exp[i])) passed++; else issues.push("Linha " + (i + 1) + (spec.ordered ? "" : " (ordenada para comparar)") + ": esperado " + key(exp[i]) + ", recebido " + (got[i] ? key(got[i]) : "nenhuma")); }
      if (rows.length !== spec.rows.length) { issues.push("Quantidade de linhas incorreta: " + rows.length + " em vez de " + spec.rows.length + "."); passed = Math.min(passed, total - 1); }
      self.postMessage({ type: "result", passed, total, issues, table: { columns: r.columns, rows: rows.slice(0, 20) } });
    } finally { db.close(); }
  } catch (e) { self.postMessage({ type: "error", message: String((e && e.message) || e).slice(0, 300) }); }
};
self.addEventListener("error", (e) => { e.preventDefault(); self.postMessage({ type: "error", message: String(e.message || "Erro de execução") }); });
self.addEventListener("unhandledrejection", (e) => { e.preventDefault(); self.postMessage({ type: "error", message: String((e.reason && e.reason.message) || e.reason) }); });

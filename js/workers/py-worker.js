/* Execução REAL de Python (Pyodide 0.29.3 local, sem CDN) em Web Worker, carregada sob demanda. NÃO é sandbox segura. */
importScripts("./common.js");
const BASE = new URL("../../vendor/", self.location.href).href;
let pyodide = null, loading = null;
async function boot() {
  if (pyodide) return pyodide;
  if (!loading) loading = (async () => {
    importScripts(BASE + "pyodide.js"); // loader local, mesma origem
    pyodide = await self.loadPyodide({ indexURL: BASE, packageBaseUrl: BASE, fullStdLib: false, stdout: (s) => out.push(s), stderr: (s) => out.push(s) });
    return pyodide;
  })();
  return loading;
}
const out = [];
self.onmessage = async (event) => {
  const { type, code, fn, cases } = event.data || {};
  try {
    const py = await boot();
    if (type === "init") { self.postMessage({ type: "ready" }); return; }
    if (typeof code !== "string" || code.length > MAX_CODE) throw new Error("O código ultrapassa 12 mil caracteres.");
    out.length = 0;
    const g = py.globals.get("dict")();
    let passed = 0; const issues = [];
    try {
      py.runPython("import sys\nsys.setrecursionlimit(500)\n");
      py.runPython(code, { globals: g });
      const f = g.get(fn);
      if (typeof f !== "function") throw new Error("Defina a função " + fn + ".");
      cases.forEach(([args, expected], i) => {
        let got, err = "";
        try {
          const r = f(...args.map((a) => py.toPy(a)));
          got = r && typeof r.toJs === "function" ? r.toJs({ dict_converter: Object.fromEntries }) : r;
          if (r && typeof r.destroy === "function") r.destroy();
        } catch (e) { err = String((e && e.message) || e).split("\n").filter(Boolean).pop(); }
        if (got === undefined) got = null;
        if (!err && deepEqual(got, expected)) passed++;
        else issues.push("Teste " + (i + 1) + ": entrada " + show(args) + "; esperado " + show(expected) + "; obtido " + (err ? "erro: " + err : show(got)));
      });
      f.destroy && f.destroy();
    } finally { g.destroy(); }
    self.postMessage({ type: "result", passed, total: cases.length, issues, logs: out.slice(0, 50) });
  } catch (e) {
    const msg = String((e && e.message) || e).split("\n").filter(Boolean).slice(-1)[0] || "Erro";
    self.postMessage({ type: "error", message: msg });
  }
};
self.addEventListener("error", (e) => { e.preventDefault(); self.postMessage({ type: "error", message: String(e.message || "Erro de execução") }); });
self.addEventListener("unhandledrejection", (e) => { e.preventDefault(); self.postMessage({ type: "error", message: String((e.reason && e.reason.message) || e.reason) }); });

/* Execução REAL de JavaScript em Web Worker descartável. Limites: tempo (o thread principal encerra o worker),
   tamanho do código e ausência de rede (CSP do worker). Web Worker NÃO é uma sandbox de segurança absoluta. */
importScripts("./common.js");
const blocked = ["fetch", "XMLHttpRequest", "WebSocket", "EventSource", "importScripts", "indexedDB", "caches", "BroadcastChannel", "SharedWorker", "Worker"];
for (const n of blocked) { try { Object.defineProperty(self, n, { value: undefined, configurable: false }); } catch { /* ignora */ } }
const logs = [];
self.onmessage = (event) => {
  const { code, fn, cases } = event.data || {};
  try {
    if (typeof code !== "string" || code.length > MAX_CODE) throw new Error("O código ultrapassa 12 mil caracteres.");
    logs.length = 0;
    const cons = { log: (...a) => { if (logs.length < 50) logs.push(a.map((x) => (typeof x === "string" ? x : show(x))).join(" ").slice(0, 300)); } };
    const f = new Function("console", '"use strict";\n' + code + "\nreturn typeof " + fn + ' === "function" ? ' + fn + " : undefined;")(cons);
    if (typeof f !== "function") throw new Error("Declare a função " + fn + ".");
    let passed = 0; const issues = [];
    cases.forEach(([args, expected], i) => {
      let got, err = "";
      try { got = f(...structuredClone(args)); } catch (e) { err = String((e && e.message) || e); }
      if (!err && deepEqual(got, expected)) passed++;
      else issues.push("Caso " + (i + 1) + ": entrada " + show(args) + "; esperado " + show(expected) + "; obtido " + (err ? "erro: " + err : show(got)));
    });
    self.postMessage({ type: "result", passed, total: cases.length, issues, logs: logs.slice() });
  } catch (e) { self.postMessage({ type: "error", message: String((e && e.message) || e) }); }
};
self.addEventListener("error", (e) => { e.preventDefault(); self.postMessage({ type: "error", message: String(e.message || "Erro de execução") }); });

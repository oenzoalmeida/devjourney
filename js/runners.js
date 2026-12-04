/* Execução de código no navegador. JS, Python e SQL rodam em Web Workers (execução REAL, sem rede e com limite de tempo).
   Web Worker NÃO é uma sandbox de segurança absoluta: veja docs/seguranca.md. */
import { MAX_CODE } from "./store.js";
const WORKER = { js: "./js/workers/js-worker.js", py: "./js/workers/py-worker.js", sql: "./js/workers/sql-worker.js" };
export const LIMITS = { js: 3000, py: 8000, sql: 5000, load: 60000 };
const pool = {};
const base = () => (typeof document !== "undefined" ? document.baseURI : self.location.href);

function spawn(kind) { return new Worker(new URL(WORKER[kind], base())); }
function once(worker, ms, message) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => { cleanup(); reject(Object.assign(new Error(message), { timeout: true })); }, ms);
    const onMsg = (e) => { cleanup(); resolve(e.data); };
    const onErr = (e) => { e.preventDefault?.(); cleanup(); reject(new Error(e.message || "Falha ao carregar o executor.")); };
    function cleanup() { clearTimeout(timer); worker.removeEventListener("message", onMsg); worker.removeEventListener("error", onErr); }
    worker.addEventListener("message", onMsg); worker.addEventListener("error", onErr);
  });
}
const busy = new Set();
/** Ao trocar de tela, encerra só os executores em uso (cancelamento); os ociosos ficam prontos para reaproveitar o interpretador já carregado. */
export function stopAll() { for (const k of Object.keys(pool)) { if (busy.has(k)) { pool[k]?.terminate(); delete pool[k]; busy.delete(k); } } }
export function stop(kind) { if (pool[kind]) { pool[kind].terminate(); delete pool[kind]; } busy.delete(kind); }

/** Executa o código do aluno contra os testes. Devolve {passed,total,issues,logs?,table?}. Lança Error com mensagem amigável. */
export async function runTests(kind, code, spec, { onStatus } = {}) {
  if (typeof code !== "string" || !code.trim()) throw new Error("Escreva sua solução antes de executar.");
  if (code.length > MAX_CODE) throw new Error("O código ultrapassa 12 mil caracteres.");
  if (kind === "js") {
    const w = spawn("js");
    try { w.postMessage({ code, fn: spec.fn, cases: spec.cases }); const r = await once(w, LIMITS.js, "Tempo de execução excedido (3 s). Verifique laços infinitos."); if (r.type === "error") throw new Error(r.message); return r; }
    finally { w.terminate(); }
  }
  busy.add(kind);
  if (!pool[kind]) {
    onStatus?.(kind === "py" ? "Carregando Python (Pyodide) do próprio site, só na primeira vez..." : "Carregando SQLite (WebAssembly)...");
    const w = spawn(kind); pool[kind] = w;
    try { w.postMessage({ type: "init" }); const r = await once(w, LIMITS.load, "O interpretador demorou demais para carregar."); if (r.type === "error") throw new Error(r.message); }
    catch (e) { w.terminate(); delete pool[kind]; busy.delete(kind); throw new Error("Não foi possível carregar o interpretador local: " + e.message); }
  }
  const w = pool[kind]; onStatus?.("Executando..."); busy.add(kind);
  try {
    w.postMessage(kind === "py" ? { type: "run", code, fn: spec.fn, cases: spec.cases } : { type: "run", code, spec });
    const r = await once(w, LIMITS[kind], "Tempo de execução excedido (" + LIMITS[kind] / 1000 + " s).");
    if (r.type === "error") throw new Error(r.message); return r;
  } catch (e) { if (e.timeout) { w.terminate(); delete pool[kind]; } throw e; } finally { busy.delete(kind); }
}

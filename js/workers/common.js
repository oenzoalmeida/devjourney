/* Utilitários compartilhados pelos workers de execução. NÃO é uma sandbox de segurança. */
function deepEqual(a, b) {
  if (Object.is(a, b)) return true;
  if (typeof a !== typeof b || a === null || b === null || typeof a !== "object") return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  if (Array.isArray(a)) return a.length === b.length && a.every((x, i) => deepEqual(x, b[i]));
  const ka = Object.keys(a), kb = Object.keys(b);
  return ka.length === kb.length && ka.every((k) => Object.prototype.hasOwnProperty.call(b, k) && deepEqual(a[k], b[k]));
}
function show(v) {
  try { if (typeof v === "undefined") return "undefined"; if (typeof v === "number" && !Number.isFinite(v)) return String(v); const s = JSON.stringify(v); return s === undefined ? String(v) : s.length > 160 ? s.slice(0, 157) + "..." : s; } catch { return String(v); }
}
const MAX_CODE = 12000;
function validateQuery(code) {
  const scan = code.replace(/'([^']|'')*'/g, "''").replace(/"([^"]|"")*"/g, '""').replace(/--[^\n]*/g, "").replace(/\/\*[\s\S]*?\*\//g, "").trim();
  if (!/^(select|with)\s/i.test(scan)) return "Use uma única consulta SELECT (ou WITH ... SELECT).";
  if (scan.replace(/;\s*$/, "").includes(";")) return "Use uma única consulta: não coloque vários comandos.";
  if (/\b(attach|detach|pragma|load_extension|insert|update|delete|drop|alter|create|replace|vacuum)\b/i.test(scan)) return "Somente leitura: esta etapa aceita apenas consultas SELECT.";
  return "";
}

const DJ = { deepEqual, show, MAX_CODE, validateQuery };
if (typeof self !== "undefined") self.DJ = DJ;
if (typeof module !== "undefined") module.exports = DJ;

/* Helpers de DOM. Todo texto entra por textContent (nunca innerHTML), o que elimina XSS por construção. */
export function h(tag, props, ...kids) {
  const el = document.createElement(tag);
  if (props) for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === null || v === false) continue;
    if (k === "class") el.className = v;
    else if (k.startsWith("on") && typeof v === "function") el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === "text") el.textContent = v;
    else if (k in el && k !== "list" && k !== "style" && typeof v !== "object" && !k.includes("-")) { try { el[k] = v; } catch { el.setAttribute(k, v); } }
    else el.setAttribute(k, v === true ? "" : v);
  }
  for (const kid of kids.flat(Infinity)) { if (kid === null || kid === undefined || kid === false) continue; el.append(kid instanceof Node ? kid : document.createTextNode(String(kid))); }
  return el;
}
const SVGNS = "http://www.w3.org/2000/svg";
export function s(tag, attrs, ...kids) {
  const el = document.createElementNS(SVGNS, tag);
  if (attrs) for (const [k, v] of Object.entries(attrs)) if (v !== undefined && v !== null) el.setAttribute(k, String(v));
  for (const kid of kids.flat()) if (kid !== null && kid !== undefined) el.append(kid instanceof Node ? kid : document.createTextNode(String(kid)));
  return el;
}
export const $ = (sel, root = document) => root.querySelector(sel);
export function clear(el) { while (el.firstChild) el.removeChild(el.firstChild); return el; }
export function toast(msg, ms = 4500) {
  const box = document.getElementById("toasts"); const t = h("div", { class: "toast", text: msg }); box.append(t); setTimeout(() => t.remove(), ms);
}
export function paragraphs(text) { return String(text).split("\n\n").map((p) => h("p", { text: p })); }
export function bar(pct, label) { const i = h("i"); i.style.width = Math.max(0, Math.min(100, pct)) + "%"; return h("div", { class: "bar", role: "progressbar", "aria-valuemin": 0, "aria-valuemax": 100, "aria-valuenow": Math.round(pct), "aria-label": label }, i); }
export function download(name, text, type = "application/json") {
  const url = URL.createObjectURL(new Blob([text], { type })); const a = h("a", { href: url, download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 2000);
}
export const badge = (real) => h("span", { class: "badge " + (real ? "real" : "sim"), title: real ? "O código é realmente executado por um interpretador no seu navegador." : "Modelo didático: nenhum comando, processo ou pacote real é usado." }, real ? "EXECUÇÃO REAL" : "SIMULAÇÃO");
export const LEVEL_NAME = { 1: "Básico", 2: "Intermediário", 3: "Avançado" };

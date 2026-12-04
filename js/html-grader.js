/* Correção de desafios de HTML e CSS sem executar nada: o HTML é lido por DOMParser (documento inerte, sem scripts)
   e o CSS por uma folha de estilo construída fora do documento. A pré-visualização usa iframe sandbox sem scripts. */
export const MAX_HTML = 12000;
const norm = (s) => String(s ?? "").trim().toLowerCase().replace(/\s+/g, " ");

export function parseHtml(code) {
  if (typeof code !== "string" || code.length > MAX_HTML) throw new Error("O código ultrapassa 12 mil caracteres.");
  const doc = new DOMParser().parseFromString(code.replace(/(<[a-zA-Z][^>]*?\s)style(\s*=)/g, "$1data-dj-style$2").replace(/<style\b/gi, "<dj-style").replace(/<\/style\s*>/gi, "</dj-style>"), "text/html");
  return doc;
}
function declared(doc, el, prop) {
  let value = null; let spec = -1;
  for (const st of doc.querySelectorAll("dj-style")) {
    let sheet; try { sheet = new CSSStyleSheet(); sheet.replaceSync(st.textContent || ""); } catch { continue; }
    for (const rule of sheet.cssRules) {
      if (!(rule instanceof CSSStyleRule)) continue;
      for (const sel of rule.selectorText.split(",")) { let m = false; try { m = el.matches(sel.trim()); } catch { m = false; } if (m) { const v = rule.style.getPropertyValue(prop); if (v) { const s = (sel.match(/#/g) || []).length * 100 + (sel.match(/[.[:]/g) || []).length * 10 + (sel.match(/(^|[\s>+~])[a-z]/gi) || []).length; if (s >= spec) { spec = s; value = v; } } } }
    }
  }
  const attr = el.getAttribute("data-dj-style"); if (attr) { try { const sh = new CSSStyleSheet(); sh.replaceSync("x{" + attr + "}"); const v = sh.cssRules[0].style.getPropertyValue(prop); if (v) value = v; } catch { /* ignora */ } }
  return value;
}
/** Cada check: {label, kind: sel|text|attr|css|order, ...}. Devolve [{label, ok}]. */
export function gradeHtml(code, checks) {
  const doc = parseHtml(code); const out = [];
  for (const c of checks) {
    let ok = false;
    try {
      const els = c.sel ? [...doc.querySelectorAll(c.sel)] : [];
      if (c.kind === "sel") ok = els.length >= (c.min ?? 1) && (c.max === undefined || els.length <= c.max);
      else if (c.kind === "text") ok = els.some((e) => norm(e.textContent).includes(norm(c.includes)));
      else if (c.kind === "attr") ok = els.length > 0 && els.every((e) => (c.value === undefined ? e.hasAttribute(c.attr) : norm(e.getAttribute(c.attr)) === norm(c.value)) && (c.nonEmpty ? norm(e.getAttribute(c.attr)) !== "" : true));
      else if (c.kind === "css") ok = els.length > 0 && els.every((e) => { const v = norm(declared(doc, e, c.prop)); if (c.value === undefined) return v !== ""; return Array.isArray(c.value) ? c.value.map(norm).includes(v) : v === norm(c.value); });
      else if (c.kind === "order") { const a = doc.querySelector(c.before), b = doc.querySelector(c.after); ok = !!a && !!b && !!(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING); }
    } catch { ok = false; }
    out.push({ label: c.label, ok });
  }
  return out;
}
/** Constrói o srcdoc da pré-visualização: sem scripts, sem rede, sem formulários externos. */
export function previewDoc(code) {
  const csp = "<meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'none'; style-src 'unsafe-inline'; img-src data:; form-action 'none'; base-uri 'none'\">";
  return csp + String(code).slice(0, MAX_HTML);
}

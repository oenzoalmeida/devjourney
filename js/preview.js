import { h } from "./ui.js";
/** Cria o iframe de pré-visualização: sandbox sem allow-same-origin (origem opaca), página própria com CSP estrita. */
export function previewFrame() {
  const f = h("iframe", { class: "preview", title: "Pré-visualização isolada", sandbox: "allow-scripts", referrerpolicy: "no-referrer", src: "preview.html" });
  let ready = false, pending = "";
  const onMsg = (e) => { if (f.contentWindow && e.source === f.contentWindow && e.data && e.data.ready) { ready = true; f.contentWindow.postMessage({ code: pending }, "*"); } };
  addEventListener("message", onMsg);
  f.update = (code) => { pending = String(code); if (ready && f.contentWindow) f.contentWindow.postMessage({ code: pending }, "*"); };
  f.dispose = () => removeEventListener("message", onMsg);
  return f;
}

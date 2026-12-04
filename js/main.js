/* DevJourney 1.0: ponto de entrada. Roteador por hash, tema, acessibilidade e registro do service worker. */
import { createStore } from "./store.js";
import { catalog, TRACKS } from "./content/index.js";
import { h, clear, toast } from "./ui.js";
import { stopAll } from "./runners.js";
import * as core from "./views/core.js";
import * as challenge from "./views/challenge.js";
import * as labs from "./views/labs.js";
import * as vizv from "./views/viz.js";

let storage; try { storage = window.localStorage; storage.getItem("devjourney.probe"); } catch { storage = { _m: {}, getItem(k) { return this._m[k] ?? null; }, setItem(k, v) { this._m[k] = String(v); }, removeItem(k) { delete this._m[k]; } }; }
export const store = createStore({ storage, catalog });
export const ctx = { store, catalog, TRACKS, toast, go: (hash) => { location.hash = hash; } };

const NAV = [["#/", "Início", "inicio"], ["#/painel", "Painel", "painel"], ["#/trilhas", "Trilhas", "trilhas"], ["#/labs", "Laboratórios", "labs"], ["#/viz", "Visualizadores", "viz"], ["#/conquistas", "Conquistas", "conquistas"], ["#/config", "Configurações", "config"]];
const ROUTES = [
  [/^\/?$/, "inicio", () => core.home(ctx)],
  [/^\/painel$/, "painel", () => core.dashboard(ctx)],
  [/^\/trilhas$/, "trilhas", () => core.tracks(ctx)],
  [/^\/trilha\/([a-z0-9-]+)$/, "trilhas", (m) => core.track(ctx, m[1])],
  [/^\/desafio\/([a-z0-9-]+)$/, "trilhas", (m) => challenge.view(ctx, m[1])],
  [/^\/conquistas$/, "conquistas", () => core.achievements(ctx)],
  [/^\/config$/, "config", () => core.settings(ctx)],
  [/^\/labs(?:\/([a-z-]+))?$/, "labs", (m) => labs.view(ctx, m[1])],
  [/^\/viz(?:\/([a-z-]+))?$/, "viz", (m) => vizv.view(ctx, m[1])],
];
let cleanup = null, firstRender = true;
export function setCleanup(fn) { cleanup = fn; }
const mbtn = document.getElementById("menubtn");
function setMenu(open) { document.getElementById("nav").classList.toggle("open", open); mbtn.setAttribute("aria-expanded", String(open)); }
mbtn.addEventListener("click", () => setMenu(mbtn.getAttribute("aria-expanded") !== "true"));
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && mbtn.getAttribute("aria-expanded") === "true") { setMenu(false); mbtn.focus(); } });
function applySettings() {
  const st = store.state.settings; const root = document.documentElement;
  if (st.theme === "auto") root.removeAttribute("data-theme"); else root.setAttribute("data-theme", st.theme);
  if (st.theme === "auto") root.setAttribute("data-theme", matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark");
  root.setAttribute("data-motion", st.motion === "auto" ? (matchMedia("(prefers-reduced-motion: reduce)").matches ? "off" : "on") : st.motion);
  root.style.fontSize = st.font + "%";
}
function renderChrome(active) {
  const nav = clear(document.getElementById("nav"));
  for (const [href, label, key] of NAV) nav.append(h("a", { href, "aria-current": key === active ? "page" : undefined }, label));
  const lv = store.level();
  document.getElementById("xpchip").textContent = `Nível ${lv.level} · ${store.xp()} XP`;
  const n = document.getElementById("notice"); n.textContent = store.warning; n.hidden = !store.warning;
}
function render() {
  if (cleanup) { try { cleanup(); } catch { /* ignora */ } cleanup = null; }
  stopAll();
  const path = (location.hash.replace(/^#/, "") || "/");
  const app = document.getElementById("app");
  let active = "inicio";
  clear(app);
  const route = ROUTES.find(([re]) => re.test(path));
  if (!route) { app.append(h("h1", { text: "Página não encontrada" }), h("p", {}, h("a", { href: "#/" }, "Voltar ao início"))); renderChrome(""); document.title = "Não encontrado · DevJourney"; return; }
  setMenu(false);
  const [re, key, fn] = route; active = key;
  const m = re.exec(path); const out = fn(m);
  app.append(out.el || out); if (out && out.cleanup) cleanup = out.cleanup;
  document.title = (out.title ? out.title + " · " : "") + "DevJourney 1.0";
  renderChrome(active);
  const hd = app.querySelector("h1,h2"); if (hd && !firstRender) { hd.setAttribute("tabindex", "-1"); hd.focus({ preventScroll: true }); }
  window.scrollTo(0, 0); firstRender = false;
}
store.subscribe(() => { applySettings(); const lv = store.level(); document.getElementById("xpchip").textContent = `Nível ${lv.level} · ${store.xp()} XP`; const n = document.getElementById("notice"); n.textContent = store.warning; n.hidden = !store.warning; });
window.addEventListener("hashchange", render);
for (const q of ["(prefers-color-scheme: light)", "(prefers-reduced-motion: reduce)"]) matchMedia(q).addEventListener("change", applySettings);
applySettings(); render();
if ("serviceWorker" in navigator && location.protocol.startsWith("http") && location.hostname !== "") {
  navigator.serviceWorker.register("sw.js").catch(() => { /* offline é opcional */ });
}
window.__dj = { store, catalog };

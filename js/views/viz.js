import { h, s, clear, badge } from "../ui.js";
import { INFO, sortFrames, searchFrames, structFrames, bstFrames, bstLayout, graphFrames, DEMO_GRAPH } from "../viz/algos.js";

const LIST = [["sort-bubble", "Bubble sort"], ["sort-selection", "Selection sort"], ["sort-insertion", "Insertion sort"], ["sort-merge", "Merge sort"], ["sort-quick", "Quick sort"], ["search-linear", "Busca linear"], ["search-binary", "Busca binária"], ["stack", "Pilha"], ["queue", "Fila"], ["list", "Lista encadeada"], ["bst", "Árvore binária de busca"], ["bfs", "BFS"], ["dfs", "DFS"], ["dijkstra", "Dijkstra"]];
const SAMPLE = [7, 3, 9, 1, 5, 8, 2, 6];
const SORTED = [1, 2, 3, 5, 6, 8, 9, 12];

function build(id) {
  if (id.startsWith("sort-")) { const k = id.slice(5); return { info: INFO[k], frames: sortFrames(k, SAMPLE), draw: drawBars }; }
  if (id.startsWith("search-")) { const k = id.slice(7); return { info: INFO[k], frames: searchFrames(k, k === "binary" ? SORTED : SAMPLE, k === "binary" ? 8 : 5), draw: drawSearch }; }
  if (id === "stack") return { info: INFO.stack, frames: structFrames("stack", [["push", 4], ["push", 9], ["push", 2], ["peek"], ["pop"], ["pop"], ["pop"], ["pop"]]), draw: drawItems };
  if (id === "queue") return { info: INFO.queue, frames: structFrames("queue", [["enqueue", 4], ["enqueue", 9], ["enqueue", 2], ["dequeue"], ["enqueue", 7], ["dequeue"], ["dequeue"], ["dequeue"], ["dequeue"]]), draw: drawItems };
  if (id === "list") return { info: INFO.list, frames: structFrames("list", [["addLast", 4], ["addLast", 9], ["addFirst", 2], ["find", 9], ["removeFirst"], ["find", 2]]), draw: drawItems, list: true };
  if (id === "bst") return { info: INFO.bst, frames: bstFrames([50, 30, 70, 20, 40, 60, 80], "search", 60), draw: drawTree };
  return { info: INFO[id], frames: graphFrames(id), draw: drawGraph };
}
const W = 640, H = 240;
const svg = (label) => s("svg", { class: "viz", viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": label });
function drawBars(f) {
  const e = svg("Barras: " + f.arr.join(", ")); const n = f.arr.length, mx = Math.max(...f.arr), bw = W / n;
  f.arr.forEach((v, i) => { const hh = (v / mx) * (H - 40); const cls = f.sorted.includes(i) ? "b so" : f.hi.includes(i) ? "b hi" : "b"; e.append(s("rect", { class: cls, x: i * bw + 4, y: H - hh - 20, width: bw - 8, height: hh, rx: 4 }), s("text", { x: i * bw + bw / 2, y: H - 5, "text-anchor": "middle" }, v)); });
  return e;
}
function drawSearch(f) {
  const e = svg("Busca: " + f.arr.join(", ")); const n = f.arr.length, bw = W / n;
  f.arr.forEach((v, i) => { const inR = f.lo === undefined || (i >= f.lo && i <= f.hiB); const cls = f.found === i ? "b so" : f.hi.includes(i) ? "b hi" : "b"; e.append(s("rect", { class: cls, x: i * bw + 4, y: 70, width: bw - 8, height: 70, rx: 8, opacity: inR ? 1 : 0.3 }), s("text", { x: i * bw + bw / 2, y: 112, "text-anchor": "middle" }, v)); });
  e.append(s("text", { x: 10, y: 30 }, "Alvo: " + f.target));
  return e;
}
function drawItems(f, m) {
  const e = svg("Itens: " + (f.items.join(", ") || "vazio")); const vertical = m.info.name.startsWith("Pilha");
  f.items.forEach((v, i) => {
    if (vertical) { e.append(s("rect", { class: i === f.hi ? "b hi" : "b", x: 250, y: H - 30 - (i + 1) * 28, width: 140, height: 26, rx: 4 }), s("text", { x: 320, y: H - 12 - (i + 1) * 28, "text-anchor": "middle" }, v)); }
    else { const x = 20 + i * 80; e.append(s("rect", { class: i === f.hi ? "b hi" : "b", x, y: 90, width: 60, height: 50, rx: 8 }), s("text", { x: x + 30, y: 120, "text-anchor": "middle" }, v)); if (m.list && i < f.items.length - 1) e.append(s("line", { class: "e on", x1: x + 60, y1: 115, x2: x + 80, y2: 115 })); }
  });
  if (!f.items.length) e.append(s("text", { x: W / 2, y: H / 2, "text-anchor": "middle" }, "(vazio)"));
  return e;
}
function drawTree(f) {
  const e = svg("Árvore binária de busca"); const L = bstLayout(f.root); const px = (p) => 30 + (p.x / Math.max(1, L.width - 1)) * (W - 60), py = (p) => 30 + (p.y / Math.max(1, L.height - 1)) * (H - 70);
  const pos = new Map(L.pos.map((p) => [p.v, p]));
  (function edges(n) { if (!n) return; for (const c of [n.l, n.r]) if (c) { e.append(s("line", { class: "e", x1: px(pos.get(n.v)), y1: py(pos.get(n.v)), x2: px(pos.get(c.v)), y2: py(pos.get(c.v)) })); edges(c); } })(f.root);
  for (const p of L.pos) { const cls = p.v === f.current ? "n c" : f.visited.includes(p.v) ? "n v" : "n"; e.append(s("circle", { class: cls, cx: px(p), cy: py(p), r: 20 }), s("text", { x: px(p), y: py(p) + 4, "text-anchor": "middle" }, p.v)); }
  return e;
}
function drawGraph(f) {
  const e = svg("Grafo"); const g = DEMO_GRAPH; const P = (n) => [g.pos[n][0] * W, g.pos[n][1] * H];
  for (const [a, b, w] of g.edges) { const [x1, y1] = P(a), [x2, y2] = P(b); e.append(s("line", { class: "e", x1, y1, x2, y2 }), s("text", { x: (x1 + x2) / 2, y: (y1 + y2) / 2 - 4, "text-anchor": "middle" }, w)); }
  for (const n of g.nodes) { const [x, y] = P(n); const cls = n === f.current ? "n c" : f.visited.includes(n) ? "n v" : f.frontier.includes(n) ? "n f" : "n"; e.append(s("circle", { class: cls, cx: x, cy: y, r: 18 }), s("text", { x, y: y + 4, "text-anchor": "middle" }, n)); }
  return e;
}

export function view(ctx, id) {
  if (!id || !LIST.some(([k]) => k === id)) {
    const el = h("div", {}, h("h1", {}, "Visualizadores"), h("p", { class: "muted" }, "Passo a passo, pausa, reinício, velocidade e contadores de operações. Os quadros são calculados pelo algoritmo real sobre dados de exemplo."), h("div", { class: "grid g3" }, LIST.map(([k, n]) => h("a", { class: "card", href: "#/viz/" + k }, h("h3", {}, n), h("p", { class: "small muted" }, INFO[k.replace(/^(sort|search)-/, "")].time)))));
    return { el, title: "Visualizadores" };
  }
  const m = build(id); const fr = m.frames; let i = 0, timer = null, speed = 3;
  const stage = h("div", {}), note = h("p", { role: "status", "aria-live": "polite" }), cnt = h("div", { class: "counters" });
  const play = h("button", { class: "btn", type: "button" }, "Executar");
  const delay = () => [1600, 1100, 700, 400, 150][speed - 1];
  function show() {
    const f = fr[i]; clear(stage).append(m.draw(f, m)); note.textContent = `Passo ${i + 1} de ${fr.length}: ${f.note}`;
    clear(cnt).append(h("span", {}, "Operações: ", h("b", {}, String(f.ops))), ...(f.comps !== undefined ? [h("span", {}, "Comparações: ", h("b", {}, String(f.comps)))] : []), ...(f.swaps !== undefined ? [h("span", {}, "Trocas: ", h("b", {}, String(f.swaps)))] : []));
  }
  function pause() { clearInterval(timer); timer = null; play.textContent = i >= fr.length - 1 ? "Executar de novo" : "Continuar"; }
  function tick() { if (i < fr.length - 1) { i++; show(); } if (i >= fr.length - 1) pause(); }
  play.addEventListener("click", () => { if (timer) { pause(); return; } if (i >= fr.length - 1) { i = 0; show(); } play.textContent = "Pausar"; timer = setInterval(tick, delay()); });
  const step = h("button", { class: "btn sec", type: "button", onclick: () => { pause(); tick(); } }, "Próximo passo");
  const back = h("button", { class: "btn sec", type: "button", onclick: () => { pause(); if (i > 0) i--; show(); } }, "Passo anterior");
  const reset = h("button", { class: "btn sec", type: "button", onclick: () => { pause(); i = 0; play.textContent = "Executar"; show(); } }, "Reiniciar");
  const rng = h("input", { type: "range", min: 1, max: 5, value: speed, id: "speed", "aria-valuetext": "velocidade 3 de 5", oninput: (e) => { speed = Number(e.target.value); e.target.setAttribute("aria-valuetext", `velocidade ${speed} de 5`); if (timer) { clearInterval(timer); timer = setInterval(tick, delay()); } } });
  const el = h("div", {}, h("p", {}, h("a", { href: "#/viz" }, "← Visualizadores")), h("h1", {}, m.info.name), h("p", {}, badge(false), " Os quadros são gerados por código real, mas os dados são de exemplo."),
    h("div", { class: "card" }, stage, h("div", { class: "ctrls" }, play, step, back, reset, h("label", { for: "speed", class: "small" }, "Velocidade"), rng), note, cnt),
    h("div", { class: "grid g2" }, h("div", { class: "card" }, h("h2", {}, "Como funciona"), h("p", {}, m.info.text)), h("div", { class: "card" }, h("h2", {}, "Complexidade"), h("p", {}, h("strong", {}, "Tempo: "), m.info.time), h("p", {}, h("strong", {}, "Espaço: "), m.info.space))));
  show();
  return { el, title: m.info.name, cleanup: () => clearInterval(timer) };
}

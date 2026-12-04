/* Testes de propriedade dos geradores de quadros (PRNG com semente fixa, reprodutível). */
import test from "node:test"; import assert from "node:assert/strict";
import { sortFrames, searchFrames, bstBuild, bstFrames, graphFrames, dijkstraDistances, structFrames } from "../js/viz/algos.js";
let s = 123456789; const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
const arr = () => Array.from({ length: Math.floor(rnd() * 41) }, () => Math.floor(rnd() * 30) - 10);
const sorted = (a) => a.slice().sort((x, y) => x - y);
const last = (f) => f[f.length - 1];
test("ordenação: resultado ordenado, permutação do original, contadores monotônicos (500 casos x 5 algoritmos)", () => {
  for (const kind of ["bubble", "selection", "insertion", "merge", "quick"]) for (let i = 0; i < 500; i++) {
    const a = arr().slice(0, 40); const f = sortFrames(kind, a);
    assert.deepEqual(last(f).arr, sorted(a), kind + " " + JSON.stringify(a));
    assert.deepEqual(f[0].arr, a.slice(0, 40));
    for (let k = 1; k < f.length; k++) { assert.ok(f[k].comps >= f[k - 1].comps && f[k].swaps >= f[k - 1].swaps); assert.equal(f[k].arr.length, a.length); if (kind !== "merge") assert.deepEqual(sorted(f[k].arr), sorted(a), "permutação em " + kind); }
  }
});
test("busca linear e binária: acham quando existe, -1 quando não", () => {
  for (const kind of ["linear", "binary"]) for (let i = 0; i < 500; i++) {
    const a = arr(); const t = Math.floor(rnd() * 30) - 10; const f = searchFrames(kind, a, t); const end = last(f);
    const base = kind === "binary" ? sorted(a) : a;
    if (base.includes(t)) { assert.ok(end.found >= 0 && base[end.found] === t, kind); } else assert.equal(end.found, -1, kind);
    if (kind === "binary" && a.length) assert.ok(end.comps <= Math.ceil(Math.log2(a.length + 1)) + 1, "log n");
  }
});
test("BST: percurso em ordem devolve valores distintos ordenados; busca coerente", () => {
  for (let i = 0; i < 300; i++) {
    const a = arr().slice(0, 31); const root = bstBuild(a);
    const f = bstFrames(a, "in"); assert.deepEqual(last(f).visited, sorted([...new Set(a)]));
    const t = Math.floor(rnd() * 30) - 10; const g = last(bstFrames(a, "search", t)); assert.equal(!!g.found, a.includes(t));
    void root;
  }
});
test("Dijkstra: confere com Bellman-Ford em grafos aleatórios conexos", () => {
  for (let i = 0; i < 200; i++) {
    const n = 2 + Math.floor(rnd() * 7); const nodes = Array.from({ length: n }, (_, k) => String.fromCharCode(65 + k));
    const edges = []; for (let k = 1; k < n; k++) edges.push([nodes[Math.floor(rnd() * k)], nodes[k], 1 + Math.floor(rnd() * 9)]);
    for (let k = 0; k < n; k++) { const x = nodes[Math.floor(rnd() * n)], y = nodes[Math.floor(rnd() * n)]; if (x !== y) edges.push([x, y, 1 + Math.floor(rnd() * 9)]); }
    const pos = Object.fromEntries(nodes.map((x) => [x, [0.5, 0.5]])); const g = { nodes, pos, edges };
    const d = dijkstraDistances(g, "A"); const bf = Object.fromEntries(nodes.map((x) => [x, Infinity])); bf.A = 0;
    for (let r = 0; r < n; r++) for (const [x, y, w] of edges) { if (bf[x] + w < bf[y]) bf[y] = bf[x] + w; if (bf[y] + w < bf[x]) bf[x] = bf[y] + w; }
    assert.deepEqual(d, bf, JSON.stringify(edges));
  }
});
test("BFS e DFS visitam cada vértice alcançável exatamente uma vez", () => {
  for (const kind of ["bfs", "dfs"]) { const f = graphFrames(kind); const v = last(f).visited; assert.equal(new Set(v).size, v.length); assert.equal(v.length, 7); assert.equal(v[0], "A"); }
});

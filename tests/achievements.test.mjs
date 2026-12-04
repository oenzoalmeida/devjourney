import test from "node:test";
import assert from "node:assert/strict";
import { TRACKS, catalog } from "../js/content/index.js";
import { createStore, ACHIEVEMENTS, LEGACY_KEYS } from "../js/store.js";

const mem = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }; };
const all = TRACKS.flatMap((t) => t.challenges);
const byType = (ty) => all.find((c) => c.type === ty);
const has = (s, id) => Boolean(s.state.achievements[id]);
function store({ now, legacyRead } = {}) {
  const t = { v: now ?? new Date(2026, 0, 5, 12).getTime() };
  const s = createStore({ storage: mem(), catalog, now: () => t.v, legacyRead });
  return { s, t };
}
const done = (s, c) => s.recordAttempt(c.id, { ok: true, passed: 1, total: 1 });
const doneN = (s, n, list = all) => list.slice(0, n).forEach((c) => done(s, c));

test("catálogo de conquistas: 21, ids únicos, nome e descrição", () => {
  assert.equal(ACHIEVEMENTS.length, 21);
  assert.equal(new Set(ACHIEVEMENTS.map((a) => a.id)).size, 21);
  for (const a of ACHIEVEMENTS) { assert.ok(a.name && a.desc && typeof a.test === "function", a.id); }
});

test("primeiro-passo: 1 desafio concluído", () => {
  const { s } = store(); assert.ok(!has(s, "primeiro-passo"));
  done(s, all[0]); assert.ok(has(s, "primeiro-passo"));
});
test("cinco-desafios, dez-desafios, vinte-cinco, metade: contagens 5, 10, 25, 30", () => {
  const { s } = store();
  doneN(s, 4); assert.ok(!has(s, "cinco-desafios"));
  doneN(s, 1, all.slice(4)); assert.ok(has(s, "cinco-desafios")); assert.ok(!has(s, "dez-desafios"));
  doneN(s, 5, all.slice(5)); assert.ok(has(s, "dez-desafios")); assert.ok(!has(s, "vinte-cinco"));
  doneN(s, 15, all.slice(10)); assert.ok(has(s, "vinte-cinco")); assert.ok(!has(s, "metade"));
  doneN(s, 5, all.slice(25)); assert.ok(has(s, "metade"));
});
test("completo e todas-trilhas: os 60 desafios", () => {
  const { s } = store();
  doneN(s, 59); assert.ok(!has(s, "completo")); assert.ok(!has(s, "todas-trilhas"));
  done(s, all[59]); assert.ok(has(s, "completo")); assert.ok(has(s, "todas-trilhas"));
});
test("trilha-completa: 5 desafios de uma trilha; tres-trilhas: 15 em 3 trilhas", () => {
  const { s } = store();
  const [t1, t2, t3] = TRACKS;
  doneN(s, 4, t1.challenges); assert.ok(!has(s, "trilha-completa"));
  done(s, t1.challenges[4]); assert.ok(has(s, "trilha-completa")); assert.ok(!has(s, "tres-trilhas"));
  doneN(s, 5, t2.challenges); assert.ok(!has(s, "tres-trilhas"));
  doneN(s, 5, t3.challenges); assert.ok(has(s, "tres-trilhas"));
});
test("sem-dicas: 3 seguidos sem dica; uma dica quebra a sequência", () => {
  const { s } = store();
  done(s, all[0]); s.useHint(all[1].id); done(s, all[1]); done(s, all[2]);
  assert.ok(!has(s, "sem-dicas"));
  const { s: s2 } = store(); doneN(s2, 3); assert.ok(has(s2, "sem-dicas"));
});
test("execucao-js, execucao-py, execucao-sql, html-css, terminal, git: um por tipo", () => {
  for (const [ach, ty] of [["execucao-js", "js"], ["execucao-py", "py"], ["execucao-sql", "sql"], ["html-css", "html"], ["terminal", "terminal"], ["git", "git"]]) {
    const { s } = store(); assert.ok(!has(s, ach));
    done(s, byType(ty)); assert.ok(has(s, ach), ach + " após concluir " + ty);
  }
});
test("visualizador: 3 visualizadores diferentes; simulador: as 3 simulações", () => {
  const { s } = store();
  s.flag("viz:sort-merge"); s.flag("viz:bst"); assert.ok(!has(s, "visualizador"));
  s.flag("viz:dijkstra"); assert.ok(has(s, "visualizador"));
  s.flag("viz:outro"); assert.ok(!has(s, "simulador"));
  const { s: s2 } = store();
  s2.flag("sim:rede"); s2.flag("sim:processos"); assert.ok(!has(s2, "simulador"));
  s2.flag("sim:memoria"); assert.ok(has(s2, "simulador"));
});
test("sequencia-3: atividade em 3 dias diferentes", () => {
  const { s, t } = store();
  done(s, all[0]); t.v = new Date(2026, 0, 6, 12).getTime(); done(s, all[1]);
  assert.ok(!has(s, "sequencia-3"));
  t.v = new Date(2026, 0, 7, 12).getTime(); done(s, all[2]);
  assert.ok(has(s, "sequencia-3"));
});
test("nivel-5: 800 de XP", () => {
  const { s } = store();
  let i = 0; while (s.xp() < 800 && i < all.length) done(s, all[i++]);
  assert.ok(s.level().level >= 5); assert.ok(has(s, "nivel-5"));
  const { s: s2 } = store(); assert.ok(!has(s2, "nivel-5"));
});
test("classico: uma missão da versão 0.7 lida no carregamento", () => {
  const { s } = store({ legacyRead: (k) => (k === LEGACY_KEYS.v3 ? { done: [2] } : null) });
  assert.ok(has(s, "classico"));
  const { s: s2 } = store(); assert.ok(!has(s2, "classico"));
});

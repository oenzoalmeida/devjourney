import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { TRACKS, catalog } from "../js/content/index.js";
import { createTerminal, checkTerminalGoal } from "../js/labs/terminal.js";
import { createGit, checkGitGoal } from "../js/labs/git.js";
const require = createRequire(import.meta.url);
const { deepEqual, validateQuery } = require("../js/workers/common.js");

test("12 trilhas com 5 desafios cada (60 no total), ids únicos", () => {
  assert.equal(TRACKS.length, 12);
  for (const t of TRACKS) assert.equal(t.challenges.length, 5, t.id);
  assert.equal(catalog.byId.size, 60);
});
test("estrutura de cada desafio", () => {
  for (const c of catalog.byId.values()) {
    assert.ok(/^[a-z0-9][a-z0-9-]{1,40}$/.test(c.id), c.id);
    assert.ok([1, 2, 3].includes(c.level) && c.xp === { 1: 20, 2: 30, 3: 50 }[c.level], c.id);
    assert.equal(c.hints.length, 3, c.id + " precisa de 3 dicas");
    assert.ok(c.title && c.brief.length > 20, c.id);
    if (c.type === "quiz") { assert.ok(c.choices.length === 4 && c.answer >= 0 && c.answer < 4 && c.why, c.id); }
  }
});
test("respostas de quiz não ficam sempre na mesma posição", () => {
  const pos = new Set(TRACKS.flatMap((t) => t.challenges).filter((c) => c.type === "quiz").map((c) => c.answer));
  assert.ok(pos.size >= 3);
});
test("a resposta certa do quiz não é a opção mais longa na maioria", () => {
  const qs = TRACKS.flatMap((t) => t.challenges).filter((c) => c.type === "quiz");
  const longest = qs.filter((c) => { const lens = c.choices.map((x) => x.length); const mine = lens[c.answer]; return lens.filter((l) => l === mine).length === 1 && mine === Math.max(...lens); });
  assert.ok(longest.length <= Math.floor(qs.length / 3), "correta é a mais longa em: " + longest.map((c) => c.id).join(", "));
});
test("soluções de referência de JavaScript passam e o código inicial falha", () => {
  let n = 0;
  for (const c of catalog.byId.values()) {
    if (c.type !== "js") continue; n++;
    const run = (code) => { const f = new Function('"use strict";\n' + code + "\nreturn " + c.fn + ";")(); return c.cases.map(([a, e]) => { try { return deepEqual(f(...structuredClone(a)), e); } catch { return false; } }); };
    assert.ok(run(c.solution).every(Boolean), "solução falhou: " + c.id + " " + JSON.stringify(run(c.solution)));
    assert.ok(!run(c.starter).every(Boolean), "o código inicial já passa: " + c.id);
  }
  assert.ok(n >= 24);
});
test("terminal: soluções passam; sem solução, falham", () => {
  for (const c of catalog.byId.values()) {
    if (c.type !== "terminal") continue;
    const t0 = createTerminal(c.fs); assert.ok(checkTerminalGoal(t0, c.goal).length > 0, "já aprovado: " + c.id);
    const t = createTerminal(c.fs);
    for (const cmd of c.solution) { const r = t.run(cmd); assert.ok(r.ok, c.id + ": " + cmd + " -> " + r.err); }
    assert.deepEqual(checkTerminalGoal(t, c.goal), [], c.id);
  }
});
test("git: setups executam sem erro, soluções passam, estado inicial não passa", () => {
  for (const c of catalog.byId.values()) {
    if (c.type !== "git") continue;
    const g = createGit();
    for (const cmd of c.setup) { const r = g.run(cmd); assert.ok(r.ok, c.id + " setup: " + cmd + " -> " + r.err); }
    assert.ok(checkGitGoal(g, c).length > 0, "já aprovado: " + c.id);
    for (const cmd of c.solution) { const r = g.run(cmd); assert.ok(r.ok, c.id + ": " + cmd + " -> " + r.err); }
    assert.deepEqual(checkGitGoal(g, c), [], c.id);
  }
});
test("sql: validador aceita SELECT e recusa o resto", () => {
  assert.equal(validateQuery("SELECT 1;"), "");
  assert.equal(validateQuery("select ';' as x"), "");
  assert.equal(validateQuery("WITH t AS (SELECT 1) SELECT * FROM t"), "");
  for (const bad of ["DROP TABLE pedidos;", "SELECT 1; SELECT 2;", "PRAGMA table_info(x)", "SELECT 1; DROP TABLE x", "INSERT INTO x VALUES(1)", "ATTACH DATABASE 'a' AS b"]) assert.notEqual(validateQuery(bad), "", bad);
  for (const c of catalog.byId.values()) if (c.type === "sql") assert.equal(validateQuery(c.solution), "", c.id);
});

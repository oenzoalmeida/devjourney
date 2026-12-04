import { h, clear, badge, toast, LEVEL_NAME, paragraphs } from "../ui.js";
import { runTests, stop } from "../runners.js";
import { gradeHtml } from "../html-grader.js";
import { previewFrame } from "../preview.js";
import { createTerminal, checkTerminalGoal } from "../labs/terminal.js";
import { createGit, checkGitGoal } from "../labs/git.js";
import { typeName } from "./core.js";
import { MAX_CODE } from "../store.js";

export function view(ctx, id) {
  const { store } = ctx; const c = ctx.catalog.byId.get(id);
  if (!c) return { el: h("div", {}, h("h1", {}, "Desafio não encontrado"), h("a", { href: "#/trilhas" }, "Voltar")) };
  if (!store.isUnlocked(id)) return { el: h("div", {}, h("h1", {}, "Desafio bloqueado"), h("p", {}, "Conclua o desafio anterior da trilha para liberar este."), h("a", { class: "btn", href: "#/trilha/" + c.track }, "Voltar à trilha")) };
  const track = ctx.catalog.tracks.find((t) => t.id === c.track);
  const idx = track.challenges.findIndex((x) => x.id === id); const nextC = track.challenges[idx + 1];
  const live = h("div", { role: "status", "aria-live": "polite", id: "live" });
  const result = h("div", { id: "result" });
  const hintsBox = h("div", { id: "hints" });
  const real = ["js", "py", "sql", "html"].includes(c.type);
  const head = h("div", {}, h("p", {}, h("a", { href: "#/trilha/" + c.track }, "← " + track.name)),
    h("h1", {}, c.title), h("p", { class: "row small muted" }, h("span", { class: "badge lvl" }, LEVEL_NAME[c.level]), typeName(c.type), ` · ${c.xp} XP `, c.type === "quiz" ? null : badge(real)));
  function renderHints() {
    clear(hintsBox); const n = store.hintsUsed(id);
    for (let i = 0; i < n; i++) hintsBox.append(h("p", { class: "card small" }, h("strong", {}, `Dica ${i + 1}: `), c.hints[i]));
    if (n < c.hints.length && !store.isDone(id)) hintsBox.append(h("button", { class: "btn sec small", type: "button", onclick: () => { store.useHint(id); renderHints(); } }, `Pedir dica ${n + 1} de ${c.hints.length}` + (n >= 0 ? " (reduz o XP)" : "")));
  }
  function finish(ok, passed, total) {
    const r = store.recordAttempt(id, { ok, passed, total });
    if (r.first) { toast(`+${r.reward} XP`); for (const a of r.fresh) toast("Conquista: " + a.name); }
    clear(result);
    result.append(h("p", { class: ok ? "ok" : "bad", role: "status" }, ok ? (r.first ? `Correto! +${r.reward} XP.` : "Correto! (já concluído antes)") : `Ainda não: ${passed} de ${total} verificações.`));
    if (ok) result.append(h("div", { class: "row" }, nextC ? h("a", { class: "btn", href: "#/desafio/" + nextC.id }, "Próximo desafio") : h("a", { class: "btn", href: "#/trilhas" }, "Voltar ao mapa")));
  }
  let body, cleanupFn = () => {};

  if (c.type === "quiz") {
    let sel = -1; const name = "q-" + id;
    const fs = h("fieldset", { class: "choices", style: undefined }, h("legend", {}, c.question), c.choices.map((t, i) => h("label", { class: "choice" }, h("input", { type: "radio", name, value: i, onchange: () => { sel = i; } }), h("span", {}, t))));
    const btn = h("button", { class: "btn", type: "button", onclick: () => { if (sel < 0) { live.textContent = "Escolha uma alternativa."; return; } const ok = sel === c.answer; finish(ok, ok ? 1 : 0, 1); result.append(h("p", { class: "card small" }, (ok ? "" : "Resposta: " + c.choices[c.answer] + ". ") + c.why)); } }, "Responder");
    body = h("div", { class: "card" }, c.code ? h("pre", {}, c.code) : null, fs, btn);
  } else if (c.type === "js" || c.type === "py" || c.type === "sql" || c.type === "html") {
    const ta = h("textarea", { id: "code", spellcheck: "false", autocapitalize: "off", autocomplete: "off", "aria-label": "Editor de código", "aria-describedby": "kbhelp", maxLength: MAX_CODE, rows: 12 });
    ta.value = store.draft(id) ?? (c.starter || "");
    const gutter = h("div", { class: "gutter", "aria-hidden": "true" });
    const upd = () => { gutter.textContent = ta.value.split("\n").map((_, i) => i + 1).join("\n"); };
    let t; ta.addEventListener("input", () => { upd(); clearTimeout(t); t = setTimeout(() => store.saveDraft(id, ta.value), 400); });
    let trap = true;
    ta.addEventListener("keydown", (e) => {
      if (e.key === "Escape") { trap = false; live.textContent = "Tab agora sai do editor."; return; }
      if (e.key === "Tab" && !e.shiftKey && trap) { e.preventDefault(); const s = ta.selectionStart; ta.setRangeText("  ", s, ta.selectionEnd, "end"); ta.dispatchEvent(new Event("input")); }
      else if (e.key !== "Tab" && e.key !== "Shift") trap = true;
      if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); run(); }
    });
    upd();
    const out = h("div", {}); let preview = null;
    if (c.type === "html") { preview = previewFrame(); const sync = () => preview.update(ta.value); sync(); ta.addEventListener("input", () => { clearTimeout(preview._t); preview._t = setTimeout(sync, 250); }); const old = cleanupFn; cleanupFn = () => { preview.dispose(); old(); }; }
    const runBtn = h("button", { class: "btn", type: "button", onclick: () => run() }, "Executar e verificar");
    const stopBtn = h("button", { class: "btn sec", type: "button", onclick: () => { stop(c.type); live.textContent = "Execução cancelada."; runBtn.disabled = false; } }, "Cancelar");
    const resetBtn = h("button", { class: "btn sec", type: "button", onclick: () => { ta.value = c.starter || ""; store.clearDraft(id); upd(); ta.dispatchEvent(new Event("input")); } }, "Restaurar modelo");
    async function run() {
      runBtn.disabled = true; clear(out); live.textContent = "Executando...";
      try {
        let passed, total, issues = [], logs = [], table = null, checks = null;
        if (c.type === "html") { checks = gradeHtml(ta.value, c.checks); passed = checks.filter((x) => x.ok).length; total = checks.length; }
        else { const r = await runTests(c.type, ta.value, c.type === "sql" ? c : { fn: c.fn, cases: c.cases }, { onStatus: (m) => { live.textContent = m; } }); passed = r.passed; total = r.total; issues = r.issues || []; logs = r.logs || []; table = r.table; }
        if (checks) out.append(h("ul", { class: "checks" }, checks.map((x) => h("li", { class: x.ok ? "ok" : "bad" }, x.label))));
        if (issues.length) out.append(h("ul", { class: "checks" }, issues.slice(0, 8).map((x) => h("li", { class: "bad" }, x))));
        if (logs.length) out.append(h("details", {}, h("summary", {}, "Saída (print/console)"), h("pre", {}, logs.join("\n"))));
        if (table) out.append(h("details", { open: true }, h("summary", {}, "Resultado da consulta"), h("table", {}, h("thead", {}, h("tr", {}, table.columns.map((x) => h("th", {}, x)))), h("tbody", {}, table.rows.map((r) => h("tr", {}, r.map((v) => h("td", {}, String(v)))))))));
        finish(passed === total && total > 0, passed, total); live.textContent = "Concluído.";
      } catch (e) { clear(out); out.append(h("p", { class: "bad", role: "alert" }, e.message)); live.textContent = "Erro."; }
      runBtn.disabled = false;
    }
    body = h("div", { class: "card" }, h("label", { for: "code" }, c.type === "html" ? "Seu HTML/CSS" : "Seu código"), h("div", { class: "editor" }, gutter, ta),
      h("p", { id: "kbhelp", class: "small muted" }, "Teclado: Tab insere recuo, Esc e depois Tab sai do editor, Ctrl+Enter executa."),
      h("div", { class: "row" }, runBtn, stopBtn, resetBtn), preview, out);
  } else if (c.type === "terminal" || c.type === "git") {
    const m = c.type === "terminal" ? createTerminal(c.fs) : createGit();
    if (c.type === "git") for (const cmd of c.setup || []) m.run(cmd);
    const log = h("div", { class: "term", role: "log", "aria-label": "Saída do terminal simulado", tabindex: "0" });
    const inp = h("input", { type: "text", id: "cmd", autocomplete: "off", autocapitalize: "off", spellcheck: "false", "aria-label": "Comando" });
    const prompt = () => (c.type === "terminal" ? m.prompt() : "$");
    const add = (t, cls) => { log.append(h("div", { class: "ln " + (cls || "") }, t)); log.scrollTop = log.scrollHeight; };
    add("Simulação didática: nenhum comando real é executado."); 
    const hist = []; let hi = 0;
    const go = () => { const line = inp.value; inp.value = ""; if (!line.trim()) return; hist.push(line); hi = hist.length; add(prompt() + " " + line, "cmd"); const r = m.run(line); if (r.out) add(r.out); if (!r.ok && r.err) add(r.err, "err"); };
    inp.addEventListener("keydown", (e) => { if (e.key === "Enter") go(); else if (e.key === "ArrowUp" && hi > 0) { inp.value = hist[--hi]; e.preventDefault(); } else if (e.key === "ArrowDown") { hi = Math.min(hist.length, hi + 1); inp.value = hist[hi] || ""; } });
    const check = h("button", { class: "btn", type: "button", onclick: () => { const fails = c.type === "terminal" ? checkTerminalGoal(m, c.goal) : checkGitGoal(m, c); const total = (c.type === "terminal" ? c.goal.checks : c.checks).length; finish(fails.length === 0, total - fails.length, total); if (fails.length) result.append(h("ul", { class: "checks" }, fails.slice(0, 8).map((x) => h("li", { class: "bad" }, x)))); } }, "Verificar objetivo");
    body = h("div", { class: "card" }, log, h("div", { class: "termin" }, h("label", { for: "cmd", class: "sr" }, "Comando"), h("span", { "aria-hidden": "true" }, "$"), inp, h("button", { class: "btn sec", type: "button", onclick: go }, "Enviar")), h("div", { class: "row" }, check));
    cleanupFn = () => {};
  }
  const el = h("div", { class: "split" },
    h("div", {}, head, h("div", { class: "card" }, ...paragraphs(c.brief), c.example ? h("pre", {}, c.example) : null), h("h2", {}, "Dicas"), hintsBox, live),
    h("div", {}, body, result));
  renderHints();
  if (store.isDone(id)) result.append(h("p", { class: "ok" }, "Você já concluiu este desafio."));
  return { el, title: c.title, cleanup: cleanupFn };
}

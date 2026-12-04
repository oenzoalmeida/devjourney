import { h, clear, badge } from "../ui.js";
import { createTerminal, BASE_FS } from "../labs/terminal.js";
import { createGit } from "../labs/git.js";
import { subnet, httpFlowFrames, schedule, pageReplacement, translate } from "../sims/sims.js";
import { runTests, stop } from "../runners.js";
import { previewFrame } from "../preview.js";

const LABS = [
  ["html", "HTML/CSS", true, "Edite e veja o resultado em um iframe isolado (sandbox, sem scripts e sem rede)."],
  ["js", "JavaScript", true, "Executa de verdade em um Web Worker com limite de 3 s."],
  ["python", "Python", true, "Executa de verdade com Pyodide (WebAssembly), carregado do próprio site."],
  ["sql", "SQL", true, "Executa de verdade com SQLite (sql.js, WebAssembly), banco em memória, só SELECT."],
  ["terminal", "Terminal", false, "Simulação de um shell com sistema de arquivos fictício."],
  ["git", "Git", false, "Simulação de repositório: commits, branches, merge e tags."],
  ["rede", "Redes", false, "Sub-redes CIDR e fluxo de uma requisição HTTPS (modelo didático)."],
  ["processos", "Processos", false, "Escalonamento FCFS, SJF e Round Robin com diagrama de Gantt."],
  ["memoria", "Memória", false, "Substituição de páginas (FIFO, LRU, ótimo) e tradução de endereços."],
];
const SQL_SETUP = "CREATE TABLE pedidos(id INTEGER, cliente TEXT, total INTEGER);INSERT INTO pedidos VALUES(1,'Ana',120),(2,'Beto',40),(3,'Caio',220),(4,'Duda',100);";
const field = (label, id, val, type = "text") => h("div", {}, h("label", { for: id }, label), h("input", { id, type, value: val }));

export function view(ctx, id) {
  if (!id || !LABS.some((l) => l[0] === id)) return { el: h("div", {}, h("h1", {}, "Laboratórios"), h("p", { class: "muted" }, "Cada laboratório diz se o código é executado de verdade ou se é uma simulação."), h("div", { class: "grid g3" }, LABS.map(([k, n, real, d]) => h("a", { class: "card", href: "#/labs/" + k }, h("h3", {}, n, " ", badge(real)), h("p", { class: "small muted" }, d))))), title: "Laboratórios" };
  const lab = LABS.find((l) => l[0] === id); const body = h("div", {}); let cleanup = () => {};
  if (id === "html") {
    const ta = h("textarea", { id: "lab-html", rows: 10, "aria-label": "HTML e CSS" }); ta.value = "<style>h1{color:#c2410c}</style>\n<h1>Olá, DevJourney</h1>\n<p>Edite aqui.</p>";
    const fr = previewFrame(); const sync = () => fr.update(ta.value); ta.addEventListener("input", sync); sync(); cleanup = () => fr.dispose();
    body.append(h("div", { class: "split" }, h("div", {}, h("label", { for: "lab-html" }, "Código"), ta), h("div", {}, h("p", { class: "small" }, "Pré-visualização"), fr)));
  } else if (id === "js" || id === "python" || id === "sql") {
    const kind = id === "python" ? "py" : id; const init = { js: "function resposta() {\n  return [1, 2, 3].map((x) => x * 2);\n}", py: "def resposta():\n    return [x * 2 for x in range(1, 4)]", sql: "SELECT cliente, total FROM pedidos WHERE total >= 100 ORDER BY total" }[kind];
    const ta = h("textarea", { id: "lab-code", rows: 10, spellcheck: "false", "aria-label": "Código" }); ta.value = init;
    const out = h("div", { role: "status", "aria-live": "polite" });
    const go = h("button", { class: "btn", type: "button" }, "Executar");
    go.addEventListener("click", async () => {
      go.disabled = true; clear(out);
      try {
        const spec = kind === "sql" ? { setup: SQL_SETUP, columns: [], rows: [], ordered: false } : { fn: "resposta", cases: [] };
        const r = await runTests(kind, ta.value, spec, { onStatus: (m) => { out.textContent = m; } });
        clear(out);
        if (r.table) out.append(h("table", {}, h("thead", {}, h("tr", {}, r.table.columns.map((x) => h("th", {}, x)))), h("tbody", {}, r.table.rows.map((row) => h("tr", {}, row.map((v) => h("td", {}, String(v))))))));
        else out.append(h("pre", {}, (r.logs || []).join("\n") || "Executou sem erros. Use print/console.log para ver saídas."));
      } catch (e) { clear(out).append(h("p", { class: "bad", role: "alert" }, e.message)); }
      go.disabled = false;
    });
    body.append(h("p", { class: "small muted" }, kind === "sql" ? "Tabela pedidos(id, cliente, total) já criada. Defina funções e use print/console.log." : "Defina uma função resposta() e use console.log/print para depurar."), ta, h("div", { class: "row" }, go, h("button", { class: "btn sec", type: "button", onclick: () => { stop(kind); out.textContent = "Cancelado."; go.disabled = false; } }, "Cancelar")), out);
    cleanup = () => {};
  } else if (id === "terminal" || id === "git") {
    const m = id === "terminal" ? createTerminal(BASE_FS) : createGit();
    const log = h("div", { class: "term", role: "log", tabindex: "0", "aria-label": "Saída" }); const inp = h("input", { id: "lab-cmd", type: "text", autocomplete: "off", spellcheck: "false", "aria-label": "Comando" });
    const add = (t, c) => { log.append(h("div", { class: "ln " + (c || "") }, t)); log.scrollTop = log.scrollHeight; };
    add("Simulação: nenhum comando real é executado. Tente " + (id === "git" ? "git init" : "ls, cat, grep") + ".");
    const go = () => { const l = inp.value; inp.value = ""; if (!l.trim()) return; add("$ " + l, "cmd"); const r = m.run(l); if (r.out) add(r.out); if (!r.ok && r.err) add(r.err, "err"); };
    inp.addEventListener("keydown", (e) => { if (e.key === "Enter") go(); });
    body.append(log, h("div", { class: "termin" }, h("label", { for: "lab-cmd", class: "sr" }, "Comando"), h("span", { "aria-hidden": "true" }, "$"), inp, h("button", { class: "btn sec", type: "button", onclick: go }, "Enviar")));
  } else if (id === "rede") {
    const cidr = h("input", { id: "cidr", type: "text", value: "192.168.1.10/26" }); const out = h("pre", { role: "status" });
    const calc = () => { try { const r = subnet(cidr.value); out.textContent = `Rede: ${r.network}/${r.bits}\nMáscara: ${r.mask}\nBroadcast: ${r.broadcast}\nHosts úteis: ${r.hosts}\nPrimeiro: ${r.first}\nÚltimo: ${r.last}`; } catch (e) { out.textContent = e.message; } };
    cidr.addEventListener("input", calc); calc();
    const steps = httpFlowFrames(); const list = h("ol", {}, steps.map((f) => h("li", {}, h("strong", {}, `${f.from} → ${f.to}: `), f.label, h("br"), h("span", { class: "small muted" }, `${f.layer}. ${f.note}`))));
    body.append(h("div", { class: "grid g2" }, h("div", { class: "card" }, h("h2", {}, "Calculadora CIDR"), h("label", { for: "cidr" }, "Endereço/prefixo"), cidr, out), h("div", { class: "card" }, h("h2", {}, "Requisição HTTPS passo a passo"), list)));
  } else if (id === "processos") {
    const procs = h("textarea", { id: "procs", rows: 5, "aria-label": "Processos (id chegada duração)" }); procs.value = "P1 0 5\nP2 1 3\nP3 2 1";
    const algo = h("select", { id: "algo" }, [["fcfs", "FCFS"], ["sjf", "SJF"], ["rr", "Round Robin"]].map(([v, l]) => h("option", { value: v }, l)));
    const q = h("input", { id: "quantum", type: "number", min: 1, max: 10, value: 2 }); const out = h("div", { role: "status" });
    const run = () => { try { const ps = procs.value.trim().split("\n").map((l) => { const [i, a, b] = l.trim().split(/\s+/); return { id: i, arrival: Number(a), burst: Number(b) }; }); const r = schedule(ps, algo.value, Number(q.value));
      const g = h("div", { class: "gantt", role: "img", "aria-label": "Diagrama de Gantt" }); for (const t of r.timeline) { const d = h("div", {}, t.id); d.style.flex = String(t.end - t.start); if (t.id === "ocioso") d.className = "idle"; g.append(d); }
      clear(out).append(g, h("table", {}, h("thead", {}, h("tr", {}, ["Processo", "Término", "Retorno", "Espera"].map((x) => h("th", {}, x)))), h("tbody", {}, r.metrics.map((m) => h("tr", {}, h("td", {}, m.id), h("td", {}, m.finish), h("td", {}, m.turnaround), h("td", {}, m.waiting))))), h("p", {}, `Espera média: ${r.avgWaiting.toFixed(2)}. Retorno médio: ${r.avgTurnaround.toFixed(2)}.`)); } catch (e) { clear(out).append(h("p", { class: "bad", role: "alert" }, e.message)); } };
    body.append(h("div", { class: "card" }, h("label", { for: "procs" }, "Processos: id chegada duração (um por linha)"), procs, h("div", { class: "grid g2" }, h("div", {}, h("label", { for: "algo" }, "Algoritmo"), algo), h("div", {}, h("label", { for: "quantum" }, "Quantum (Round Robin)"), q)), h("div", { class: "row" }, h("button", { class: "btn", type: "button", onclick: run }, "Simular")), out));
  } else if (id === "memoria") {
    const refs = field("Referências de página (separadas por espaço)", "refs", "7 0 1 2 0 3 0 4 2 3"); const fr = field("Quadros", "frames", "3", "number"); const al = h("select", { id: "pr" }, [["fifo", "FIFO"], ["lru", "LRU"], ["opt", "Ótimo"]].map(([v, l]) => h("option", { value: v }, l)));
    const out = h("div", { role: "status" });
    const run = () => { try { const r = pageReplacement(document.getElementById("refs").value.trim().split(/\s+/).map(Number), Number(document.getElementById("frames").value), al.value);
      clear(out).append(h("table", {}, h("thead", {}, h("tr", {}, ["Ref", "Quadros", "Falta?"].map((x) => h("th", {}, x)))), h("tbody", {}, r.steps.map((st) => h("tr", {}, h("td", {}, st.ref), h("td", {}, st.frames.join(" | ")), h("td", { class: st.fault ? "bad" : "ok" }, st.fault ? "falta" + (st.evicted !== null ? ` (sai ${st.evicted})` : "") : "acerto"))))), h("p", {}, `Faltas: ${r.faults}, acertos: ${r.hits}, taxa de falta: ${r.rate}%.`)); } catch (e) { clear(out).append(h("p", { class: "bad", role: "alert" }, e.message)); } };
    const va = field("Endereço virtual", "va", "4100", "number"); const ps = field("Tamanho da página", "ps", "4096", "number"); const tb = field("Tabela (página:quadro, ...)", "pt", "0:5, 1:2, 2:9"); const o2 = h("pre", { role: "status" });
    const tr = () => { try { const t = {}; for (const p of document.getElementById("pt").value.split(",")) { const [a, b] = p.split(":").map((x) => Number(x.trim())); if (Number.isInteger(a) && Number.isInteger(b)) t[a] = b; } const r = translate(Number(document.getElementById("va").value), Number(document.getElementById("ps").value), t); o2.textContent = r.fault ? `Página ${r.page}: falta de página (não mapeada).` : `Página ${r.page}, deslocamento ${r.offset} → quadro ${r.frame}, endereço físico ${r.paddr}.`; } catch (e) { o2.textContent = e.message; } };
    body.append(h("div", { class: "grid g2" }, h("div", { class: "card" }, h("h2", {}, "Substituição de páginas"), refs, fr, h("label", { for: "pr" }, "Algoritmo"), al, h("div", { class: "row" }, h("button", { class: "btn", type: "button", onclick: run }, "Simular")), out), h("div", { class: "card" }, h("h2", {}, "Tradução de endereços"), va, ps, tb, h("div", { class: "row" }, h("button", { class: "btn", type: "button", onclick: tr }, "Traduzir")), o2)));
  }
  const el = h("div", {}, h("p", {}, h("a", { href: "#/labs" }, "← Laboratórios")), h("h1", {}, lab[1]), h("p", {}, badge(lab[2]), " ", lab[3]), body);
  return { el, title: lab[1], cleanup };
}

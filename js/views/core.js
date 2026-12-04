import { h, bar, download, toast, badge, LEVEL_NAME } from "../ui.js";
import { ACHIEVEMENTS } from "../store.js";

export function home(ctx) {
  const { store } = ctx; const t = store.totals(); const lv = store.level();
  const next = ctx.catalog.tracks.flatMap((tr) => tr.challenges).find((c) => !store.isDone(c.id) && store.isUnlocked(c.id));
  const el = h("div", {},
    h("section", { class: "hero" },
      h("h1", {}, "Aprenda programação e computação ", h("span", {}, "fazendo")),
      h("p", { class: "lead" }, "12 trilhas, 60 desafios com correção automática, laboratórios e visualizadores. Tudo roda no seu navegador, sem conta e sem servidor."),
      h("div", { class: "row" },
        next ? h("a", { class: "btn", href: "#/desafio/" + next.id }, t.done ? "Continuar: " + next.title : "Começar: " + next.title) : h("a", { class: "btn", href: "#/painel" }, "Ver painel"),
        h("a", { class: "btn sec", href: "#/trilhas" }, "Mapa de trilhas"))),
    h("div", { class: "grid g2 homemid" },
      h("a", { class: "card hl", href: next ? "#/desafio/" + next.id : "#/painel" },
        h("h3", {}, t.done ? "Continue de onde parou" : "Comece agora"),
        h("p", { class: "small muted" }, next ? next.title : "Todos os desafios concluídos."),
        h("p", { class: "small" }, h("strong", {}, `${t.done}/${t.total} desafios`), ` · Nível ${lv.level} (${lv.rank}) · ${store.xp()} XP`),
        bar(t.total ? (t.done / t.total) * 100 : 0, "Progresso geral")),
      h("div", { class: "card" }, h("h3", {}, "O que você encontra aqui"),
        h("p", { class: "small muted" }, "Desafios curtos com dicas progressivas, painel com o seu ritmo, conquistas e mapa de trilhas do zero ao fluxo de trabalho profissional."))),
    h("h2", {}, "Por que DevJourney"),
    h("div", { class: "grid g3" },
      h("div", { class: "card" }, h("h3", {}, "Execução real"), h("p", { class: "small muted" }, "JavaScript, Python e SQL rodam de verdade no navegador (Web Workers, Pyodide e SQLite em WebAssembly), com correção automática."), badge(true)),
      h("div", { class: "card" }, h("h3", {}, "Simulação honesta"), h("p", { class: "small muted" }, "Terminal, Git, redes, sistemas operacionais e memória são simulações didáticas, sempre identificadas. Você sabe o que é real e o que é modelo."), badge(false)),
      h("div", { class: "card" }, h("h3", {}, "Privado e offline"), h("p", { class: "small muted" }, "O progresso fica só neste navegador e pode ser exportado. Depois do primeiro acesso, o app abre sem internet."))));
  return { el, title: "Início" };
}

export function dashboard(ctx) {
  const { store } = ctx; const s = store.stats(); const lv = store.level();
  const days = Object.entries(store.state.days).sort().slice(-14); const max = Math.max(1, ...days.map((d) => d[1]));
  const act = h("div", { class: "act", role: "img", "aria-label": days.length ? "Atividade dos últimos dias registrados" : "Sem atividade ainda" });
  for (const [, n] of days) { const i = h("i"); i.style.height = Math.round((n / max) * 60) + "px"; act.append(i); }
  const recent = store.state.attempts.slice(-10).reverse();
  const el = h("div", {}, h("h1", {}, "Painel de progresso"),
    h("div", { class: "grid g4" },
      stat(s.done + "/" + s.total, "desafios"), stat(store.xp(), "XP total"), stat(s.successRate + "%", "taxa de acerto (" + s.attempts + " tentativas)"), stat(s.hints, "dicas usadas")),
    h("div", { class: "card", style: undefined }, h("h2", {}, `Nível ${lv.level}: ${lv.rank}`), bar(lv.pct, "Progresso até o próximo nível"), h("p", { class: "small muted" }, `${lv.into} de ${lv.span} XP para o nível ${lv.level + 1}.`)),
    h("h2", {}, "Por trilha"),
    h("div", { class: "grid g3" }, s.tracks.map((tr) => { const t = ctx.catalog.tracks.find((x) => x.id === tr.id); return h("a", { class: "card", href: "#/trilha/" + tr.id }, h("h3", {}, t.name), bar(tr.total ? (tr.done / tr.total) * 100 : 0, "Progresso em " + t.name), h("p", { class: "small muted" }, `${tr.done} de ${tr.total}`)); })),
    h("h2", {}, "Atividade recente"), h("div", { class: "card" }, act),
    h("h2", {}, "Últimas tentativas"),
    recent.length ? h("div", { class: "tablewrap" }, h("table", {}, h("thead", {}, h("tr", {}, h("th", {}, "Desafio"), h("th", {}, "Resultado"), h("th", {}, "Quando"))), h("tbody", {}, recent.map((a) => h("tr", {}, h("td", {}, ctx.catalog.byId.get(a.id)?.title || a.id), h("td", { class: a.ok ? "ok" : "bad" }, a.ok ? "Passou" : `${a.passed}/${a.total || "?"}`), h("td", {}, new Date(a.at).toLocaleString("pt-BR"))))))) : h("p", { class: "muted" }, "Nenhuma tentativa ainda."));
  return { el, title: "Painel" };
}
const stat = (v, l) => h("div", { class: "card tile" }, h("div", { class: "stat", text: String(v) }), h("span", {}, l));

export function tracks(ctx) {
  const { store } = ctx;
  const el = h("div", {}, h("h1", {}, "Mapa de trilhas"), h("p", { class: "muted" }, "Em cada trilha, concluir um desafio libera o próximo."),
    h("div", { class: "tracks" }, ctx.catalog.tracks.map((t) => {
      const done = t.challenges.filter((c) => store.isDone(c.id)).length;
      return h("a", { class: "card track", href: "#/trilha/" + t.id }, h("h3", {}, h("span", { class: "ico" }, t.icon), t.name), h("p", { class: "small muted" }, t.summary),
        h("div", { class: "nodes", "aria-hidden": "true" }, t.challenges.map((c, i) => h("span", { class: "node " + (store.isDone(c.id) ? "done" : store.isUnlocked(c.id) ? "open" : "") }, String(i + 1)))),
        h("p", { class: "small" }, `${done} de ${t.challenges.length} concluídos`));
    })));
  return { el, title: "Trilhas" };
}

export function track(ctx, id) {
  const { store } = ctx; const t = ctx.catalog.tracks.find((x) => x.id === id);
  if (!t) return { el: h("div", {}, h("h1", {}, "Trilha não encontrada"), h("a", { href: "#/trilhas" }, "Voltar")) };
  const el = h("div", {}, h("p", {}, h("a", { href: "#/trilhas" }, "← Trilhas")), h("h1", {}, t.name), h("p", { class: "lead" }, t.summary),
    h("ol", { class: "clist" }, t.challenges.map((c, i) => {
      const done = store.isDone(c.id), open = store.isUnlocked(c.id);
      const inner = [h("span", { class: "node " + (done ? "done" : open ? "open" : "") , "aria-hidden": "true" }, done ? "✓" : String(i + 1)), h("span", { class: "sp" }, h("strong", {}, c.title), h("br"), h("span", { class: "small muted" }, `${LEVEL_NAME[c.level]} · ${c.xp} XP · ${typeName(c.type)}`)), h("span", { class: "sr" }, done ? "Concluído" : open ? "Disponível" : "Bloqueado")];
      return h("li", {}, open ? h("a", { href: "#/desafio/" + c.id }, inner) : h("div", { class: "lockrow", "aria-disabled": "true" }, inner, h("span", { class: "small" }, "🔒 conclua o anterior")));
    })));
  return { el, title: t.name };
}
export const typeName = (t) => ({ quiz: "Quiz", js: "JavaScript", html: "HTML/CSS", py: "Python", sql: "SQL", git: "Git simulado", terminal: "Terminal simulado" }[t] || t);

export function achievements(ctx) {
  const got = ctx.store.state.achievements;
  const el = h("div", {}, h("h1", {}, "Conquistas"), h("p", { class: "muted" }, `${Object.keys(got).length} de ${ACHIEVEMENTS.length} desbloqueadas.`),
    h("div", { class: "grid g3" }, ACHIEVEMENTS.map((a) => h("div", { class: "card ach" + (got[a.id] ? " got" : "") }, h("span", { class: "medal", "aria-hidden": "true" }, got[a.id] ? "★" : "☆"), h("div", {}, h("h3", {}, a.name), h("p", { class: "small muted" }, a.desc), h("span", { class: "small" }, got[a.id] ? "Desbloqueada em " + new Date(got[a.id]).toLocaleDateString("pt-BR") : "Bloqueada"))))));
  return { el, title: "Conquistas" };
}

export function settings(ctx) {
  const { store } = ctx; const st = store.state.settings;
  const sel = (label, key, opts) => { const s = h("select", { id: "set-" + key, onchange: () => store.setSetting(key, key === "font" ? Number(s.value) : s.value) }, opts.map(([v, l]) => h("option", { value: v, selected: String(st[key]) === String(v) }, l))); return h("div", {}, h("label", { for: "set-" + key }, label), s); };
  const out = h("p", { role: "status", class: "small" });
  const file = h("input", { type: "file", id: "imp", accept: "application/json,.json" });
  file.addEventListener("change", async () => {
    const f = file.files[0]; if (!f) return;
    if (f.size > 1_000_000) { out.textContent = "Arquivo grande demais (limite de 1 MB)."; return; }
    const r = store.importJSON(await f.text(), { merge: true });
    out.textContent = r.ok ? `Importado: ${r.done} desafios concluídos${r.dropped ? `, ${r.dropped} itens inválidos ignorados` : ""}.` : r.error;
  });
  const el = h("div", {}, h("h1", {}, "Configurações"),
    h("div", { class: "grid g2" },
      h("div", { class: "card" }, h("h2", {}, "Aparência e acessibilidade"), sel("Tema", "theme", [["auto", "Automático"], ["dark", "Escuro"], ["light", "Claro"]]), sel("Animações", "motion", [["auto", "Seguir o sistema"], ["on", "Ligadas"], ["off", "Desligadas"]]), sel("Tamanho do texto", "font", [[90, "90%"], [100, "100%"], [115, "115%"], [130, "130%"]])),
      h("div", { class: "card" }, h("h2", {}, "Seus dados"), h("p", { class: "small muted" }, "O progresso fica só neste navegador (localStorage). Exporte para fazer backup ou mudar de aparelho."),
        h("div", { class: "row" }, h("button", { class: "btn", type: "button", onclick: () => { download("devjourney-progresso.json", store.exportJSON()); toast("Progresso exportado."); } }, "Exportar progresso")),
        h("label", { for: "imp", style: undefined }, "Importar progresso (.json)"), file, out,
        h("details", {}, h("summary", {}, "Apagar progresso 1.0"), h("p", { class: "small" }, "Remove o progresso da versão 1.0. O progresso das versões antigas continua no navegador."), h("button", { class: "btn sec", type: "button", onclick: () => { if (confirm("Apagar todo o progresso 1.0 deste navegador?")) { store.reset(); toast("Progresso apagado."); } } }, "Apagar agora")))),
    h("div", { class: "card" }, h("h2", {}, "Segurança e limites"), h("p", { class: "small" }, "O código que você escreve roda em Web Workers com limite de tempo e cancelamento, sob CSP restritiva. Isso reduz riscos, mas um Worker não é uma sandbox absoluta. Terminal e Git são simulações: nenhum comando real do sistema é executado. Não há envio de dados para servidores.")));
  return { el, title: "Configurações" };
}

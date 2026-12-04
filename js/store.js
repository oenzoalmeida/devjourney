/* DevJourney 1.0: progresso, XP, níveis, conquistas, estatísticas, exportação e importação.
   Módulo puro (sem DOM): recebe um adaptador de armazenamento e um catálogo. */
export const STORE_KEY = "devjourney.v4";
export const LEGACY_KEYS = { v3: "devjourney.v3", v2: "devjourney.v2", mvp: "devjourney.mvp.v1", code: "devjourney.code.v1", lang: "devjourney.languages.v1" };
export const LEGACY_MISSIONS = 5;
export const LEGACY_XP_PER_MISSION = 100;
export const LEGACY_XP_LAB = 150;
export const MAX_IMPORT_BYTES = 1_000_000;
export const MAX_CODE = 12000;
const MAX_ATTEMPTS = 300;
const ID_RE = /^[a-z0-9][a-z0-9-]{1,40}$/;
const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
const FLAG_RE = /^[a-z0-9:_-]{1,40}$/;

export const RANKS = ["Curioso", "Aprendiz", "Explorador", "Praticante", "Desenvolvedor", "Engenheiro", "Especialista", "Mestre", "Lenda", "Arquiteto"];
/** Nível n começa em 50*(n-1)^2 XP. */
export function levelFor(xp) {
  const x = Math.max(0, Math.floor(Number(xp) || 0));
  const level = Math.floor(Math.sqrt(x / 50)) + 1;
  const base = 50 * (level - 1) ** 2;
  const next = 50 * level ** 2;
  return { level, rank: RANKS[Math.min(level - 1, RANKS.length - 1)], base, next, into: x - base, span: next - base, pct: Math.round(((x - base) / (next - base)) * 100) };
}
export function rewardFor(baseXp, hintsUsed) {
  const factor = Math.max(0.5, 1 - 0.1 * Math.max(0, hintsUsed | 0));
  return Math.max(1, Math.round(baseXp * factor));
}
export function dayKey(date = new Date()) {
  const p = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}`;
}

export const ACHIEVEMENTS = [
  { id: "primeiro-passo", name: "Primeiro passo", desc: "Conclua seu primeiro desafio.", test: (c) => c.done >= 1 },
  { id: "cinco-desafios", name: "Pegando o ritmo", desc: "Conclua 5 desafios.", test: (c) => c.done >= 5 },
  { id: "dez-desafios", name: "Dez de dez", desc: "Conclua 10 desafios.", test: (c) => c.done >= 10 },
  { id: "vinte-cinco", name: "Um quarto de século", desc: "Conclua 25 desafios.", test: (c) => c.done >= 25 },
  { id: "metade", name: "Metade da jornada", desc: "Conclua 30 desafios.", test: (c) => c.done >= 30 },
  { id: "completo", name: "Jornada completa", desc: "Conclua todos os desafios.", test: (c) => c.total > 0 && c.done >= c.total },
  { id: "trilha-completa", name: "Trilha completa", desc: "Conclua todos os desafios de uma trilha.", test: (c) => c.tracksDone >= 1 },
  { id: "tres-trilhas", name: "Polivalente", desc: "Conclua 3 trilhas.", test: (c) => c.tracksDone >= 3 },
  { id: "todas-trilhas", name: "Currículo completo", desc: "Conclua as 12 trilhas.", test: (c) => c.tracksDone >= 12 },
  { id: "sem-dicas", name: "Sem muletas", desc: "Conclua 3 desafios seguidos sem usar dicas.", test: (c) => c.noHintStreak >= 3 },
  { id: "execucao-js", name: "JavaScript de verdade", desc: "Passe em um desafio com execução real de JavaScript.", test: (c) => c.types.has("js") },
  { id: "execucao-py", name: "Cobra domada", desc: "Passe em um desafio com Python real (Pyodide).", test: (c) => c.types.has("py") },
  { id: "execucao-sql", name: "Consulta certeira", desc: "Passe em um desafio com SQL real (SQLite).", test: (c) => c.types.has("sql") },
  { id: "html-css", name: "Do HTML ao CSS", desc: "Passe em um desafio de HTML e CSS.", test: (c) => c.types.has("html") },
  { id: "terminal", name: "Linha de comando", desc: "Resolva um desafio no terminal simulado.", test: (c) => c.types.has("terminal") },
  { id: "git", name: "Historiador", desc: "Resolva um desafio no Git simulado.", test: (c) => c.types.has("git") },
  { id: "visualizador", name: "Olho no algoritmo", desc: "Execute 3 visualizadores diferentes até o fim.", test: (c) => c.flagCount("viz:") >= 3 },
  { id: "simulador", name: "Laboratório de sistemas", desc: "Use as 3 simulações (redes, processos e memória).", test: (c) => c.flagCount("sim:") >= 3 },
  { id: "sequencia-3", name: "Constância", desc: "Estude em 3 dias diferentes.", test: (c) => c.days >= 3 },
  { id: "nivel-5", name: "Nível 5", desc: "Chegue ao nível 5.", test: (c) => c.level >= 5 },
  { id: "classico", name: "Herança preservada", desc: "Conclua uma missão clássica da versão 0.7.", test: (c) => c.legacyMissions >= 1 },
];

function emptyState() {
  return { v: 4, createdAt: Date.now(), completed: {}, attempts: [], hints: {}, drafts: {}, flags: {}, achievements: {}, days: {}, settings: { theme: "auto", motion: "auto", font: 100 }, legacy: { missions: [], labDone: false, hints: 0 } };
}
const isObj = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const safeInt = (v, min, max, fallback = 0) => (Number.isFinite(v) ? Math.min(max, Math.max(min, Math.floor(v))) : fallback);
function cleanMap() { return Object.create(null); }
function own(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }

/** Valida e normaliza um estado (importado ou carregado). Nunca lança; devolve {state, report}. */
export function sanitizeState(input, catalog) {
  const report = { dropped: [], notes: [] };
  const out = emptyState();
  if (!isObj(input)) { report.notes.push("Formato inválido."); return { state: out, report, ok: false }; }
  const known = (id) => typeof id === "string" && ID_RE.test(id) && catalog.byId.has(id);
  if (isObj(input.completed)) {
    for (const id of Object.keys(input.completed)) {
      if (id === "__proto__" || id === "constructor" || id === "prototype") { report.dropped.push("chave proibida"); continue; }
      const c = input.completed[id];
      if (!known(id) || !isObj(c)) { report.dropped.push(String(id).slice(0, 30)); continue; }
      const base = catalog.byId.get(id).xp;
      out.completed[id] = { xp: safeInt(c.xp, 1, base, base), at: safeInt(c.at, 0, 4102444800000, 0), attempts: safeInt(c.attempts, 0, 9999), hints: safeInt(c.hints, 0, 3) };
    }
  }
  if (Array.isArray(input.attempts)) {
    for (const a of input.attempts.slice(-MAX_ATTEMPTS)) {
      if (!isObj(a) || !known(a.id)) continue;
      out.attempts.push({ id: a.id, at: safeInt(a.at, 0, 4102444800000), ok: a.ok === true, passed: safeInt(a.passed, 0, 999), total: safeInt(a.total, 0, 999) });
    }
  }
  if (isObj(input.hints)) for (const id of Object.keys(input.hints)) if (known(id)) out.hints[id] = safeInt(input.hints[id], 0, 3);
  if (isObj(input.drafts)) for (const id of Object.keys(input.drafts)) if (known(id) && typeof input.drafts[id] === "string") out.drafts[id] = input.drafts[id].slice(0, MAX_CODE);
  if (isObj(input.flags)) for (const f of Object.keys(input.flags)) if (FLAG_RE.test(f) && f !== "__proto__") out.flags[f] = safeInt(input.flags[f], 0, 4102444800000);
  if (isObj(input.achievements)) for (const a of Object.keys(input.achievements)) if (ACHIEVEMENTS.some((x) => x.id === a)) out.achievements[a] = safeInt(input.achievements[a], 0, 4102444800000);
  if (isObj(input.days)) for (const d of Object.keys(input.days)) if (DAY_RE.test(d)) out.days[d] = safeInt(input.days[d], 0, 100000);
  if (isObj(input.settings)) {
    const s = input.settings;
    if (["auto", "dark", "light"].includes(s.theme)) out.settings.theme = s.theme;
    if (["auto", "on", "off"].includes(s.motion)) out.settings.motion = s.motion;
    out.settings.font = safeInt(s.font, 90, 150, 100);
  }
  if (isObj(input.legacy)) {
    const l = input.legacy;
    out.legacy.missions = [...new Set((Array.isArray(l.missions) ? l.missions : []).filter((n) => Number.isInteger(n) && n >= 0 && n < LEGACY_MISSIONS))].sort();
    out.legacy.labDone = l.labDone === true;
    out.legacy.hints = safeInt(l.hints, 0, 100000);
  }
  if (Number.isFinite(input.createdAt)) out.createdAt = safeInt(input.createdAt, 0, 4102444800000, Date.now());
  return { state: out, report, ok: true };
}

export function createStore({ storage, catalog, now = () => Date.now(), legacyRead } = {}) {
  const listeners = new Set();
  let state = emptyState();
  let warning = "";
  let memoryOnly = false;
  const read = (k) => { try { return storage.getItem(k); } catch { return null; } };

  function load() {
    let raw = read(STORE_KEY);
    if (raw !== null) {
      try {
        const parsed = JSON.parse(raw);
        const r = sanitizeState(parsed, catalog);
        if (!r.ok) throw new Error("invalid");
        state = r.state;
      } catch {
        warning = "O progresso salvo não pôde ser lido. O registro original não foi apagado; evite concluir desafios antes de exportar ou verificar o armazenamento do navegador.";
        state = emptyState();
        memoryOnly = true; // não sobrescreve um registro que não conseguimos ler
      }
    }
    syncLegacy();
    evaluate();
    persist();
  }

  /** Lê o progresso das versões 0.5 a 0.7 (somente leitura; nunca apaga as chaves antigas). */
  function syncLegacy() {
    const get = legacyRead || ((k) => { const r = read(k); if (r === null) return null; try { return JSON.parse(r); } catch { return undefined; } });
    for (const key of [LEGACY_KEYS.v3, LEGACY_KEYS.v2, LEGACY_KEYS.mvp]) {
      const v = get(key);
      if (v === null || v === undefined) continue;
      const saved = key === LEGACY_KEYS.mvp && Array.isArray(v) ? { done: v } : v;
      if (!isObj(saved) || !Array.isArray(saved.done)) continue;
      const missions = saved.done.filter((n) => Number.isInteger(n) && n >= 0 && n < LEGACY_MISSIONS);
      state.legacy.missions = [...new Set([...state.legacy.missions, ...missions])].sort();
      if (saved.labDone === true) state.legacy.labDone = true;
      if (Number.isSafeInteger(saved.hints) && saved.hints > state.legacy.hints) state.legacy.hints = saved.hints;
      break;
    }
    const map = [[LEGACY_KEYS.code, ["estoque", "frete", "ativos"], { estoque: "js-estoque", frete: "js-frete", ativos: "js-ativos" }], [LEGACY_KEYS.lang, ["py1", "py2", "sql1", "sql2"], { py1: "py-desconto", py2: "py-pares", sql1: "sql-pedidos", sql2: "sql-estoque" }]];
    for (const [key, , ids] of map) {
      const v = get(key);
      if (!Array.isArray(v)) continue;
      for (const old of v) {
        const id = typeof old === "string" ? ids[old] : null;
        if (id && catalog.byId.has(id) && !state.completed[id]) state.completed[id] = { xp: catalog.byId.get(id).xp, at: now(), attempts: 0, hints: 0, migrated: undefined };
      }
    }
    for (const id of Object.keys(state.completed)) delete state.completed[id].migrated;
  }

  function persist() {
    if (memoryOnly) { emit(); return false; }
    try { storage.setItem(STORE_KEY, JSON.stringify(state)); warning = warning.startsWith("O navegador") ? "" : warning; }
    catch { warning = "O navegador não permitiu salvar o progresso. Ele fica apenas nesta sessão; exporte um arquivo de segurança antes de fechar a página."; emit(); return false; }
    emit();
    return true;
  }
  function emit() { for (const fn of listeners) { try { fn(state); } catch { /* listener quebrado não derruba o app */ } } }

  const totals = () => {
    const done = Object.keys(state.completed).length;
    const tracks = catalog.tracks.map((t) => ({ id: t.id, total: t.challenges.length, done: t.challenges.filter((c) => state.completed[c.id]).length }));
    return { done, total: catalog.byId.size, tracks };
  };
  function xp() {
    let x = state.legacy.missions.length * LEGACY_XP_PER_MISSION + (state.legacy.labDone ? LEGACY_XP_LAB : 0);
    for (const id of Object.keys(state.completed)) x += state.completed[id].xp;
    return x;
  }
  function noHintStreak() {
    const list = Object.entries(state.completed).filter(([, c]) => c.at).sort((a, b) => a[1].at - b[1].at);
    let best = 0, cur = 0;
    for (const [, c] of list) { cur = c.hints === 0 ? cur + 1 : 0; best = Math.max(best, cur); }
    return best;
  }
  function evaluate() {
    const t = totals();
    const types = new Set(Object.keys(state.completed).map((id) => catalog.byId.get(id).type));
    const ctx = { done: t.done, total: t.total, tracksDone: t.tracks.filter((x) => x.total > 0 && x.done === x.total).length, types, noHintStreak: noHintStreak(), days: Object.keys(state.days).length, level: levelFor(xp()).level, legacyMissions: state.legacy.missions.length, flagCount: (p) => Object.keys(state.flags).filter((f) => f.startsWith(p)).length };
    const fresh = [];
    for (const a of ACHIEVEMENTS) if (!state.achievements[a.id] && a.test(ctx)) { state.achievements[a.id] = now(); fresh.push(a); }
    return fresh;
  }
  function touchDay() { const k = dayKey(new Date(now())); state.days[k] = (state.days[k] || 0) + 1; }

  const api = {
    get state() { return state; },
    get warning() { return warning; },
    get memoryOnly() { return memoryOnly; },
    subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    xp, totals, level: () => levelFor(xp()),
    isDone: (id) => own(state.completed, id),
    isUnlocked(id) {
      const c = catalog.byId.get(id); if (!c) return false;
      const t = catalog.tracks.find((x) => x.id === c.track); const i = t.challenges.findIndex((x) => x.id === id);
      return i === 0 || own(state.completed, t.challenges[i - 1].id) || own(state.completed, id);
    },
    hintsUsed: (id) => state.hints[id] || 0,
    useHint(id) {
      if (!catalog.byId.has(id)) return 0;
      const n = Math.min(3, (state.hints[id] || 0) + 1);
      if (!state.completed[id]) state.hints[id] = n;
      state.legacy.hints = state.legacy.hints; touchDay(); persist(); return state.hints[id] || n;
    },
    recordAttempt(id, { ok, passed = 0, total = 0 }) {
      const c = catalog.byId.get(id); if (!c) return { reward: 0, fresh: [], first: false };
      state.attempts.push({ id, at: now(), ok: !!ok, passed: safeInt(passed, 0, 999), total: safeInt(total, 0, 999) });
      if (state.attempts.length > MAX_ATTEMPTS) state.attempts.splice(0, state.attempts.length - MAX_ATTEMPTS);
      touchDay();
      let first = false, reward = 0;
      const tries = state.attempts.filter((a) => a.id === id).length;
      if (ok && !state.completed[id]) {
        first = true; reward = rewardFor(c.xp, state.hints[id] || 0);
        state.completed[id] = { xp: reward, at: now(), attempts: tries, hints: state.hints[id] || 0 };
        delete state.drafts[id];
      }
      const fresh = evaluate(); persist();
      return { reward, fresh, first, level: levelFor(xp()) };
    },
    flag(name) {
      if (!FLAG_RE.test(name)) return [];
      if (!state.flags[name]) { state.flags[name] = now(); const fresh = evaluate(); persist(); return fresh; }
      return [];
    },
    saveDraft(id, code) { if (!catalog.byId.has(id) || typeof code !== "string") return; state.drafts[id] = code.slice(0, MAX_CODE); persist(); },
    draft: (id) => state.drafts[id],
    clearDraft(id) { delete state.drafts[id]; persist(); },
    setSetting(k, v) {
      const r = sanitizeState({ ...state, settings: { ...state.settings, [k]: v } }, catalog);
      state.settings = r.state.settings; persist();
    },
    stats() {
      const t = totals();
      const att = state.attempts, ok = att.filter((a) => a.ok).length;
      const perType = {};
      for (const id of Object.keys(state.completed)) { const ty = catalog.byId.get(id).type; perType[ty] = (perType[ty] || 0) + 1; }
      return { done: t.done, total: t.total, tracks: t.tracks, attempts: att.length, successes: ok, successRate: att.length ? Math.round((ok / att.length) * 100) : 0, hints: Object.values(state.completed).reduce((n, c) => n + c.hints, 0) + Object.values(state.hints).reduce((n, h) => n + h, 0), days: Object.keys(state.days).length, perType, achievements: Object.keys(state.achievements).length, xp: xp(), level: levelFor(xp()), legacy: { missions: state.legacy.missions.length, labDone: state.legacy.labDone } };
    },
    exportJSON() {
      return JSON.stringify({ app: "devjourney", format: 4, exportedAt: new Date(now()).toISOString(), state }, null, 2);
    },
    /** Importa um arquivo exportado. Valida tamanho, formato e ids; só substitui o progresso se tudo estiver coerente. */
    importJSON(text, { merge = true } = {}) {
      if (typeof text !== "string" || text.length === 0) return { ok: false, error: "Arquivo vazio." };
      if (text.length > MAX_IMPORT_BYTES) return { ok: false, error: "Arquivo grande demais (limite de 1 MB)." };
      let data;
      try { data = JSON.parse(text); } catch { return { ok: false, error: "O arquivo não é um JSON válido." }; }
      if (!isObj(data) || data.app !== "devjourney" || data.format !== 4 || !isObj(data.state)) return { ok: false, error: "Este arquivo não é uma exportação do DevJourney 1.0." };
      const r = sanitizeState(data.state, catalog);
      if (!r.ok) return { ok: false, error: "Conteúdo inválido." };
      const next = r.state;
      if (merge) {
        for (const id of Object.keys(state.completed)) if (!next.completed[id] || next.completed[id].at > state.completed[id].at) { if (!next.completed[id]) next.completed[id] = state.completed[id]; }
        for (const k of Object.keys(state.flags)) next.flags[k] = next.flags[k] || state.flags[k];
        for (const k of Object.keys(state.achievements)) next.achievements[k] = next.achievements[k] || state.achievements[k];
        for (const k of Object.keys(state.days)) next.days[k] = Math.max(next.days[k] || 0, state.days[k]);
        next.legacy.missions = [...new Set([...next.legacy.missions, ...state.legacy.missions])].sort();
        next.legacy.labDone = next.legacy.labDone || state.legacy.labDone;
        next.legacy.hints = Math.max(next.legacy.hints, state.legacy.hints);
        next.attempts = [...state.attempts, ...next.attempts].sort((a, b) => a.at - b.at).slice(-MAX_ATTEMPTS);
      }
      state = next; memoryOnly = false; warning = "";
      evaluate(); persist();
      return { ok: true, dropped: r.report.dropped.length, done: Object.keys(state.completed).length };
    },
    reset() {
      state = emptyState(); memoryOnly = false; warning = "";
      try { storage.removeItem(STORE_KEY); } catch { /* ignora */ }
      persist();
      // O progresso clássico (v0.5 a v0.7) fica intacto no navegador e volta a ser lido.
    },
    persist,
  };
  load();
  return api;
}

export function buildCatalog(tracks) {
  const byId = new Map();
  for (const t of tracks) for (const c of t.challenges) {
    if (byId.has(c.id)) throw new Error("id duplicado: " + c.id);
    byId.set(c.id, c);
  }
  return { tracks, byId };
}

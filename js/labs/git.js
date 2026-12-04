/* Git SIMULADO. Nenhum repositório real é lido ou alterado: o modelo vive em memória.
   Suporta um subconjunto didático: init, status, add, commit, log, branch, checkout/switch, merge (ff ou 3-way por arquivo),
   restore, reset (soft/mixed/hard para HEAD~N), tag, remote add e push simulados. */
export const GIT_SUBCOMMANDS = ["init", "status", "add", "commit", "log", "branch", "checkout", "switch", "merge", "restore", "reset", "tag", "remote", "push", "diff"];

function hash(s) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  return h.toString(16).padStart(8, "0").slice(0, 7);
}
const clone = (o) => JSON.parse(JSON.stringify(o));
const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const VALID_NAME = /^[A-Za-z0-9][A-Za-z0-9._/-]{0,40}$/;
const VALID_FILE = /^[A-Za-z0-9._-][A-Za-z0-9._/-]{0,60}$/;

export function createGit() {
  const s = { init: false, head: { branch: "main" }, branches: {}, commits: {}, index: {}, work: {}, tags: {}, remotes: {}, pushed: {}, seq: 0, lastOut: "" };

  const headSha = () => (s.head.branch ? s.branches[s.head.branch] ?? null : s.head.sha);
  const treeOf = (sha) => (sha ? s.commits[sha].tree : {});
  function ancestors(sha) { const seen = new Set(); const st = sha ? [sha] : []; while (st.length) { const x = st.pop(); if (seen.has(x)) continue; seen.add(x); st.push(...s.commits[x].parents); } return seen; }
  function mergeBase(a, b) {
    const A = ancestors(a); const q = [b]; const seen = new Set();
    while (q.length) { const x = q.shift(); if (seen.has(x)) continue; seen.add(x); if (A.has(x)) return x; q.push(...s.commits[x].parents); }
    return null;
  }
  function makeCommit(msg, parents, tree) {
    s.seq++; const sha = hash(msg + JSON.stringify(tree) + parents.join() + s.seq);
    s.commits[sha] = { sha, msg, parents, tree: clone(tree), n: s.seq };
    return sha;
  }
  function requireInit() { if (!s.init) throw new Error("fatal: não é um repositório git (execute: git init)"); }
  function statusLists() {
    const base = treeOf(headSha()); const staged = [], unstaged = [], untracked = [];
    const names = new Set([...Object.keys(base), ...Object.keys(s.index), ...Object.keys(s.work)]);
    for (const f of [...names].sort()) {
      const inHead = has(base, f), inIdx = has(s.index, f), inWork = has(s.work, f);
      const idxVal = inIdx ? s.index[f] : null; // null = removido no índice
      const stagedHere = inIdx ? (inHead ? idxVal !== base[f] : true) : false;
      if (stagedHere) staged.push(idxVal === null ? `removido: ${f}` : inHead ? `modificado: ${f}` : `novo arquivo: ${f}`);
      const effective = inIdx ? idxVal : inHead ? base[f] : undefined;
      if (inWork && effective === undefined) untracked.push(f);
      else if (inWork && effective !== s.work[f]) unstaged.push(`modificado: ${f}`);
      else if (!inWork && effective !== undefined && effective !== null) unstaged.push(`removido: ${f}`);
    }
    return { staged, unstaged, untracked };
  }
  function effectiveIndex() { const base = treeOf(headSha()); const t = clone(base); for (const f of Object.keys(s.index)) { if (s.index[f] === null) delete t[f]; else t[f] = s.index[f]; } return t; }
  function checkoutTree(tree) { s.work = clone(tree); s.index = {}; }
  function dirty() { const l = statusLists(); return l.staged.length || l.unstaged.length; }

  const git = {
    init() { if (s.init) return "Repositório git já inicializado (simulado)."; s.init = true; s.branches = {}; s.head = { branch: "main" }; return "Repositório Git vazio inicializado (simulado). Branch inicial: main."; },
    status() {
      requireInit(); const l = statusLists(); const out = [s.head.branch ? `No ramo ${s.head.branch}` : `HEAD desanexado em ${s.head.sha}`];
      if (!headSha()) out.push("Ainda sem commits.");
      if (l.staged.length) out.push("Alterações a serem commitadas:", ...l.staged.map((x) => "  " + x));
      if (l.unstaged.length) out.push("Alterações não preparadas:", ...l.unstaged.map((x) => "  " + x));
      if (l.untracked.length) out.push("Arquivos não rastreados:", ...l.untracked.map((x) => "  " + x));
      if (!l.staged.length && !l.unstaged.length && !l.untracked.length) out.push("nada a commitar, diretório de trabalho limpo");
      return out.join("\n");
    },
    add(args) {
      requireInit(); if (!args.length) throw new Error("Nada especificado, nada adicionado.");
      const base = treeOf(headSha());
      for (const a of args) {
        if (a === "." || a === "-A") { for (const f of Object.keys(s.work)) s.index[f] = s.work[f]; for (const f of Object.keys(effectiveIndex())) if (!has(s.work, f)) s.index[f] = null; continue; }
        if (has(s.work, a)) s.index[a] = s.work[a];
        else if (has(effectiveIndex(), a)) s.index[a] = null;
        else throw new Error(`fatal: o caminho '${a}' não correspondeu a nenhum arquivo`);
      }
      for (const f of Object.keys(s.index)) if (has(base, f) && s.index[f] === base[f]) delete s.index[f];
      return "";
    },
    commit(args) {
      requireInit(); let msg = null, all = false;
      for (let i = 0; i < args.length; i++) { if (args[i] === "-m") msg = args[++i]; else if (args[i] === "-a" || args[i] === "-am") { all = true; if (args[i] === "-am") msg = args[++i]; } else throw new Error("opção não suportada: " + args[i]); }
      if (all) { const tracked = effectiveIndex(); for (const f of Object.keys(tracked)) { if (has(s.work, f)) s.index[f] = s.work[f]; else s.index[f] = null; } }
      if (!msg || !msg.trim()) throw new Error("Abortando commit: mensagem vazia (use -m \"mensagem\").");
      const tree = effectiveIndex(); const parent = headSha();
      if (parent && JSON.stringify(tree) === JSON.stringify(treeOf(parent))) throw new Error("nada a commitar (nenhuma alteração preparada com git add)");
      if (!parent && !Object.keys(tree).length) throw new Error("nada a commitar (use git add)");
      const sha = makeCommit(msg.trim().slice(0, 120), parent ? [parent] : [], tree);
      if (s.head.branch) s.branches[s.head.branch] = sha; else s.head.sha = sha;
      s.index = {};
      return `[${s.head.branch || "HEAD desanexado"} ${sha}] ${msg.trim().slice(0, 120)}`;
    },
    log(args) {
      requireInit(); if (!headSha()) throw new Error("fatal: seu ramo atual não possui commits ainda");
      const one = args.includes("--oneline"); const list = []; let q = [headSha()]; const seen = new Set();
      while (q.length) { q.sort((a, b) => s.commits[b].n - s.commits[a].n); const x = q.shift(); if (seen.has(x)) continue; seen.add(x); list.push(s.commits[x]); q.push(...s.commits[x].parents); }
      const decor = (c) => { const d = []; for (const b of Object.keys(s.branches)) if (s.branches[b] === c.sha) d.push(b === s.head.branch ? `HEAD -> ${b}` : b); for (const t of Object.keys(s.tags)) if (s.tags[t] === c.sha) d.push("tag: " + t); return d.length ? ` (${d.join(", ")})` : ""; };
      return list.map((c) => (one ? `${c.sha}${decor(c)} ${c.msg}` : `commit ${c.sha}${decor(c)}\n\n    ${c.msg}\n`)).join("\n");
    },
    branch(args) {
      requireInit();
      if (args[0] === "-d" || args[0] === "-D") {
        const n = args[1]; if (!has(s.branches, n)) throw new Error(`erro: ramo '${n}' não encontrado`); if (n === s.head.branch) throw new Error("erro: não é possível excluir o ramo em que você está");
        if (args[0] === "-d" && !ancestors(headSha()).has(s.branches[n])) throw new Error(`erro: o ramo '${n}' não foi totalmente mesclado (use -D para forçar)`);
        delete s.branches[n]; return `Ramo ${n} excluído.`;
      }
      if (args.length) {
        const n = args[0]; if (!VALID_NAME.test(n)) throw new Error(`fatal: '${n}' não é um nome de ramo válido`); if (has(s.branches, n)) throw new Error(`fatal: um ramo chamado '${n}' já existe`);
        if (!headSha()) throw new Error("fatal: não é possível criar ramo sem commits"); s.branches[n] = headSha(); return "";
      }
      const names = Object.keys(s.branches); if (s.head.branch && !names.includes(s.head.branch)) names.push(s.head.branch);
      return names.sort().map((b) => (b === s.head.branch ? "* " : "  ") + b).join("\n");
    },
    checkout(args) { return switchTo(args, true); },
    switch(args) { return switchTo(args, false); },
    merge(args) {
      requireInit(); const n = args[0]; if (!n) throw new Error("fatal: informe o ramo a mesclar");
      if (!s.head.branch) throw new Error("fatal: HEAD desanexado");
      if (!has(s.branches, n)) throw new Error(`merge: ${n} - não é algo que possamos mesclar`);
      if (dirty()) throw new Error("erro: suas alterações locais seriam sobrescritas. Faça commit antes.");
      const mine = headSha(), theirs = s.branches[n];
      if (mine === theirs || ancestors(mine).has(theirs)) return "Já está atualizado.";
      if (ancestors(theirs).has(mine)) { s.branches[s.head.branch] = theirs; checkoutTree(treeOf(theirs)); return `Atualizando ${mine}..${theirs}\nFast-forward`; }
      const baseSha = mergeBase(mine, theirs); const base = treeOf(baseSha), a = treeOf(mine), b = treeOf(theirs); const out = {}; const conflicts = [];
      for (const f of new Set([...Object.keys(base), ...Object.keys(a), ...Object.keys(b)])) {
        const bv = base[f], av = a[f], tv = b[f];
        if (av === tv) { if (av !== undefined) out[f] = av; }
        else if (av === bv) { if (tv !== undefined) out[f] = tv; }
        else if (tv === bv) { if (av !== undefined) out[f] = av; }
        else conflicts.push(f);
      }
      if (conflicts.length) return Object.assign(`CONFLITO (conteúdo): conflito de mesclagem em ${conflicts.join(", ")}\nMerge abortado (simulado): nada foi alterado. Em um repositório real você resolveria os marcadores e faria commit.`, { conflict: true });
      const sha = makeCommit(`Merge branch '${n}' into ${s.head.branch}`, [mine, theirs], out);
      s.branches[s.head.branch] = sha; checkoutTree(out);
      return `Merge feito pela estratégia 'ort' (simulada). Commit ${sha}.`;
    },
    restore(args) {
      requireInit(); const staged = args.includes("--staged"); const files = args.filter((a) => !a.startsWith("--"));
      if (!files.length) throw new Error("fatal: informe o arquivo");
      for (const f of files) {
        if (staged) { if (!has(s.index, f)) throw new Error(`erro: '${f}' não está preparado`); delete s.index[f]; }
        else { const eff = effectiveIndex(); if (!has(eff, f)) throw new Error(`erro: o caminho '${f}' não corresponde a nenhum arquivo conhecido pelo git`); s.work[f] = eff[f]; }
      }
      return "";
    },
    reset(args) {
      requireInit(); const mode = args.includes("--hard") ? "hard" : args.includes("--soft") ? "soft" : "mixed"; const target = args.find((a) => !a.startsWith("--"));
      if (!target || !/^HEAD(~\d+)?$/.test(target)) throw new Error("reset: use HEAD ou HEAD~N (simulado)");
      let sha = headSha(); const n = target === "HEAD" ? 0 : parseInt(target.slice(5), 10);
      for (let i = 0; i < n; i++) { if (!sha || !s.commits[sha].parents.length) throw new Error("fatal: HEAD~" + n + " não existe"); sha = s.commits[sha].parents[0]; }
      if (!sha) throw new Error("fatal: sem commits");
      const oldIdx = effectiveIndex();
      if (s.head.branch) s.branches[s.head.branch] = sha; else s.head.sha = sha;
      if (mode === "hard") checkoutTree(treeOf(sha));
      else if (mode === "mixed") { s.index = {}; /* mantém o diretório de trabalho */ }
      else { s.index = {}; const base = treeOf(sha); for (const f of Object.keys(oldIdx)) if (base[f] !== oldIdx[f]) s.index[f] = oldIdx[f]; for (const f of Object.keys(base)) if (!has(oldIdx, f)) s.index[f] = null; }
      return `HEAD agora está em ${sha}${mode === "hard" ? " (diretório de trabalho redefinido)" : ""}`;
    },
    tag(args) {
      requireInit(); if (!args.length) return Object.keys(s.tags).sort().join("\n");
      const n = args[0]; if (!VALID_NAME.test(n)) throw new Error("nome de tag inválido"); if (has(s.tags, n)) throw new Error(`fatal: a tag '${n}' já existe`); if (!headSha()) throw new Error("fatal: sem commits"); s.tags[n] = headSha(); return "";
    },
    remote(args) {
      requireInit(); if (args[0] === "add") { const [, n, url] = args; if (!n || !url) throw new Error("uso: git remote add <nome> <url>"); if (has(s.remotes, n)) throw new Error(`erro: o remoto ${n} já existe`); s.remotes[n] = url.slice(0, 100); return ""; }
      if (!args.length || args[0] === "-v") return Object.keys(s.remotes).map((n) => `${n}\t${s.remotes[n]} (push)`).join("\n"); throw new Error("subcomando remote não suportado");
    },
    push(args) {
      requireInit(); const r = args.find((a) => !a.startsWith("-")) || "origin"; if (!has(s.remotes, r)) throw new Error(`fatal: '${r}' não parece ser um repositório git (simulado: nenhuma rede é usada)`);
      if (!s.head.branch || !headSha()) throw new Error("fatal: nada para enviar"); s.pushed[s.head.branch] = headSha();
      return `Enviado (simulado, sem rede) ${s.head.branch} -> ${r}/${s.head.branch}`;
    },
    diff() {
      requireInit(); const eff = effectiveIndex(); const out = [];
      for (const f of Object.keys(s.work)) if (has(eff, f) && eff[f] !== s.work[f]) out.push(`diff ${f}\n- ${eff[f].trimEnd().split("\n").join("\n- ")}\n+ ${s.work[f].trimEnd().split("\n").join("\n+ ")}`);
      return out.join("\n") || "";
    },
  };
  function switchTo(args, isCheckout) {
    requireInit(); const create = args.includes("-b") || args.includes("-c"); const rest = args.filter((a) => a !== "-b" && a !== "-c"); const n = rest[0];
    if (!n) throw new Error("fatal: informe o ramo");
    if (create) {
      if (!VALID_NAME.test(n)) throw new Error(`fatal: '${n}' não é um nome de ramo válido`); if (has(s.branches, n)) throw new Error(`fatal: um ramo chamado '${n}' já existe`); if (!headSha()) throw new Error("fatal: não é possível criar ramo sem commits");
      s.branches[n] = headSha(); s.head = { branch: n }; return `Alternado para um novo ramo '${n}'`;
    }
    if (isCheckout && rest.length === 2 && rest[0] === "--") { return git.restore([rest[1]]); }
    if (has(s.branches, n)) {
      if (dirty() && JSON.stringify(treeOf(s.branches[n])) !== JSON.stringify(treeOf(headSha()))) throw new Error("erro: suas alterações locais seriam sobrescritas. Faça commit ou descarte-as antes de trocar de ramo.");
      s.head = { branch: n }; if (!dirty()) checkoutTree(treeOf(s.branches[n])); return `Alternado para o ramo '${n}'`;
    }
    if (isCheckout && has(s.commits, n)) { s.head = { sha: n }; checkoutTree(treeOf(n)); return `HEAD desanexado em ${n}`; }
    throw new Error(`erro: o ramo '${n}' não existe`);
  }

  const FILE_CMDS = {
    ls: () => Object.keys(s.work).sort().join("\n"),
    cat: (args) => args.map((a) => { if (!has(s.work, a)) throw new Error(`cat: ${a}: arquivo inexistente`); return s.work[a]; }).join(""),
    touch: (args) => { for (const a of args) { if (!VALID_FILE.test(a)) throw new Error("nome de arquivo inválido"); if (!has(s.work, a)) s.work[a] = ""; } return ""; },
    rm: (args) => { for (const a of args) { if (!has(s.work, a)) throw new Error(`rm: ${a}: arquivo inexistente`); delete s.work[a]; } return ""; },
  };

  function splitWords(line) {
    const w = []; let cur = "", q = null, any = false;
    for (const ch of line) { if (q) { if (ch === q) q = null; else cur += ch; } else if (ch === '"' || ch === "'") { q = ch; any = true; } else if (ch === " ") { if (cur || any) { w.push(cur); cur = ""; any = false; } } else cur += ch; }
    if (q) throw new Error("aspas não fechadas"); if (cur || any) w.push(cur); return w;
  }
  function run(line) {
    const text = String(line).slice(0, 300).trim(); const res = { ok: true, out: "", err: "" };
    if (!text) return res;
    try {
      const echo = /^echo\s+(.*?)\s*(>>|>)\s*([^\s>|;&]+)$/.exec(text);
      if (echo) {
        const [, body, op, file] = echo; if (!VALID_FILE.test(file)) throw new Error("nome de arquivo inválido");
        const content = splitWords(body).join(" ") + "\n"; s.work[file] = op === ">>" && has(s.work, file) ? s.work[file] + content : content; s.lastOut = ""; return res;
      }
      if (/[|;&>]/.test(text.replace(/"[^"]*"|'[^']*'/g, ""))) throw new Error("este simulador aceita um comando por vez (e echo texto > arquivo)");
      const words = splitWords(text); const [cmd, ...args] = words;
      if (cmd === "git") {
        if (!words[1]) throw new Error("uso: git <comando> (digite: git help)");
        if (words[1] === "help") { res.out = "Subcomandos simulados: " + GIT_SUBCOMMANDS.join(", ") + "\nTambém: echo texto > arquivo, touch, cat, ls, rm."; }
        else if (!GIT_SUBCOMMANDS.includes(words[1])) throw new Error(`git: '${words[1]}' não é suportado neste simulador (veja git help)`);
        else { const sub = words[1]; res.out = String(git[sub](words.slice(2))); if (git[sub] === git.merge && /^CONFLITO/.test(res.out)) res.conflict = true; }
      } else if (has(FILE_CMDS, cmd)) res.out = FILE_CMDS[cmd](args);
      else throw new Error(`${cmd}: comando não encontrado (simulador de Git; digite git help)`);
    } catch (e) { res.ok = false; res.err = e.message; }
    s.lastOut = res.out; return res;
  }
  return { run, state: s, headSha, files: () => clone(s.work), tree: (b) => clone(treeOf(s.branches[b] ?? null)), statusLists, commitCount: () => Object.keys(s.commits).length, branchNames: () => Object.keys(s.branches).sort() };
}

/** Verifica um objetivo de Git (lista de falhas; vazia = aprovado). */
export function checkGitGoal(g, goal) {
  const f = []; const st = g.state;
  for (const c of goal.checks) {
    if (c.kind === "init" && !st.init) f.push("Repositório não inicializado");
    else if (c.kind === "branch" && !has(st.branches, c.name)) f.push(`Falta o ramo ${c.name}`);
    else if (c.kind === "current" && st.head.branch !== c.name) f.push(`O ramo atual deve ser ${c.name}`);
    else if (c.kind === "commits" && g.commitCount() < c.min) f.push(`São necessários pelo menos ${c.min} commits`);
    else if (c.kind === "clean") { const l = g.statusLists(); if (l.staged.length || l.unstaged.length || l.untracked.length) f.push("O diretório de trabalho deve estar limpo"); }
    else if (c.kind === "fileOn") { const t = g.tree(c.branch); if (!has(t, c.file)) f.push(`${c.file} deve existir em ${c.branch}`); else if (c.text !== undefined && !t[c.file].includes(c.text)) f.push(`${c.file} em ${c.branch} deve conter "${c.text}"`); }
    else if (c.kind === "fileAbsentOn") { if (has(g.tree(c.branch), c.file)) f.push(`${c.file} não deve existir em ${c.branch}`); }
    else if (c.kind === "tag" && !has(st.tags, c.name)) f.push(`Falta a tag ${c.name}`);
    else if (c.kind === "merged") { const mine = st.branches[c.into], other = st.branches[c.branch]; if (!mine || !other) f.push("Ramos ausentes"); else { const seen = new Set(); const stk = [mine]; while (stk.length) { const x = stk.pop(); if (seen.has(x)) continue; seen.add(x); stk.push(...st.commits[x].parents); } if (!seen.has(other)) f.push(`${c.branch} ainda não foi mesclado em ${c.into}`); } }
    else if (c.kind === "remote" && !has(st.remotes, c.name)) f.push(`Falta o remoto ${c.name}`);
    else if (c.kind === "pushed" && !has(st.pushed, c.branch)) f.push(`O ramo ${c.branch} ainda não foi enviado (simulado)`);
    else if (c.kind === "work") { const w = g.files(); if (!has(w, c.file) || !w[c.file].includes(c.text)) f.push(`${c.file} no diretório de trabalho deve conter "${c.text}"`); }
    else if (c.kind === "msg") { const ok = Object.values(st.commits).some((x) => x.msg.includes(c.text)); if (!ok) f.push(`Nenhum commit com a mensagem "${c.text}"`); }
  }
  return f;
}

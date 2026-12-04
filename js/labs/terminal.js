/* Terminal SIMULADO. Não executa comandos reais do sistema operacional: tudo acontece num sistema de arquivos
   virtual em memória, com um conjunto fixo de comandos implementados abaixo. */
export const TERMINAL_COMMANDS = ["pwd", "ls", "cd", "cat", "mkdir", "touch", "echo", "rm", "cp", "mv", "head", "tail", "wc", "grep", "sort", "clear", "help"];
const MAX_OUT = 20000;

export function tokenize(line) {
  const tokens = []; let cur = "", q = null, has = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (q) { if (ch === q) q = null; else cur += ch; continue; }
    if (ch === "'" || ch === '"') { q = ch; has = true; continue; }
    if (ch === " " || ch === "\t") { if (has || cur) { tokens.push({ t: cur }); cur = ""; has = false; } continue; }
    if (ch === "|" || ch === ";" || ch === "&" || ch === ">") {
      if (has || cur) { tokens.push({ t: cur }); cur = ""; has = false; }
      if (ch === ">" && line[i + 1] === ">") { tokens.push({ op: ">>" }); i++; }
      else if (ch === "&") { if (line[i + 1] === "&") { tokens.push({ op: "&&" }); i++; } else throw new Error("operador '&' não é suportado"); }
      else tokens.push({ op: ch });
      continue;
    }
    cur += ch;
  }
  if (q) throw new Error("aspas não fechadas");
  if (has || cur) tokens.push({ t: cur });
  return tokens;
}

export function createTerminal(initialFs = { type: "dir", children: {} }, cwd = "/home/aluno") {
  const root = JSON.parse(JSON.stringify(initialFs));
  if (root.type !== "dir") throw new Error("raiz inválida");
  const state = { root, cwd, history: [], lastOut: "" };
  const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);

  const split = (p) => p.split("/").filter(Boolean);
  function resolve(path) {
    const parts = path.startsWith("/") ? [] : split(state.cwd);
    for (const seg of split(path)) { if (seg === ".") continue; if (seg === "..") parts.pop(); else parts.push(seg); }
    return "/" + parts.join("/");
  }
  function node(abs) {
    let n = state.root;
    for (const seg of split(abs)) { if (n.type !== "dir" || !has(n.children, seg)) return null; n = n.children[seg]; }
    return n;
  }
  function parentOf(abs) {
    const parts = split(abs); const name = parts.pop(); const par = node("/" + parts.join("/"));
    return { par, name };
  }
  function validName(name) { return !!name && name !== "." && name !== ".." && !/[\\/\0]/.test(name) && name.length <= 60 && name !== "__proto__"; }

  const cmds = {
    pwd: () => state.cwd,
    ls(args) {
      let all = false; const paths = [];
      for (const a of args) { if (a === "-a" || a === "-la" || a === "-al") all = true; else if (a === "-l") continue; else if (a.startsWith("-")) throw new Error("ls: opção não suportada: " + a); else paths.push(a); }
      const target = resolve(paths[0] || "."); const n = node(target);
      if (!n) throw new Error(`ls: não foi possível acessar '${paths[0] || "."}': arquivo ou diretório inexistente`);
      if (n.type === "file") return paths[0];
      return Object.keys(n.children).filter((k) => all || !k.startsWith(".")).sort().map((k) => (n.children[k].type === "dir" ? k + "/" : k)).join("\n");
    },
    cd(args) {
      const target = resolve(args[0] || "/home/aluno"); const n = node(target);
      if (!n) throw new Error(`cd: ${args[0]}: arquivo ou diretório inexistente`);
      if (n.type !== "dir") throw new Error(`cd: ${args[0]}: não é um diretório`);
      state.cwd = target; return "";
    },
    cat(args, stdin) {
      if (!args.length) return stdin ?? "";
      return args.map((a) => { const n = node(resolve(a)); if (!n) throw new Error(`cat: ${a}: arquivo ou diretório inexistente`); if (n.type === "dir") throw new Error(`cat: ${a}: é um diretório`); return n.content; }).join("");
    },
    mkdir(args) {
      let p = false; const names = args.filter((a) => (a === "-p" ? ((p = true), false) : true));
      if (!names.length) throw new Error("mkdir: operando ausente");
      for (const a of names) {
        const abs = resolve(a);
        if (p) { let cur = state.root; for (const seg of split(abs)) { if (!validName(seg)) throw new Error("mkdir: nome inválido"); if (!has(cur.children, seg)) cur.children[seg] = { type: "dir", children: {} }; else if (cur.children[seg].type !== "dir") throw new Error(`mkdir: '${a}': não é um diretório`); cur = cur.children[seg]; } continue; }
        const { par, name } = parentOf(abs);
        if (!par || par.type !== "dir") throw new Error(`mkdir: não foi possível criar o diretório '${a}': arquivo ou diretório inexistente`);
        if (!validName(name)) throw new Error("mkdir: nome inválido");
        if (has(par.children, name)) throw new Error(`mkdir: não foi possível criar o diretório '${a}': arquivo existe`);
        par.children[name] = { type: "dir", children: {} };
      }
      return "";
    },
    touch(args) {
      if (!args.length) throw new Error("touch: operando de arquivo ausente");
      for (const a of args) { const { par, name } = parentOf(resolve(a)); if (!par || par.type !== "dir") throw new Error(`touch: não foi possível tocar '${a}': arquivo ou diretório inexistente`); if (!validName(name)) throw new Error("touch: nome inválido"); if (!has(par.children, name)) par.children[name] = { type: "file", content: "" }; }
      return "";
    },
    echo: (args) => args.join(" "),
    rm(args) {
      let r = false; const names = args.filter((a) => (a === "-r" || a === "-rf" || a === "-fr" ? ((r = true), false) : a === "-f" ? false : true));
      if (!names.length) throw new Error("rm: operando ausente");
      for (const a of names) {
        const abs = resolve(a); if (abs === "/") throw new Error("rm: não é permitido remover '/'");
        if (state.cwd === abs || state.cwd.startsWith(abs + "/")) throw new Error(`rm: não é possível remover '${a}': diretório atual`);
        const { par, name } = parentOf(abs); const n = node(abs);
        if (!n) throw new Error(`rm: não foi possível remover '${a}': arquivo ou diretório inexistente`);
        if (n.type === "dir" && !r) throw new Error(`rm: não foi possível remover '${a}': é um diretório (use -r)`);
        delete par.children[name];
      }
      return "";
    },
    cp(args) { return copyMove(args, false); },
    mv(args) { return copyMove(args, true); },
    head: (args, stdin) => lines(args, stdin, "head"),
    tail: (args, stdin) => lines(args, stdin, "tail"),
    wc(args, stdin) {
      const flag = args.find((a) => a.startsWith("-")); const files = args.filter((a) => !a.startsWith("-"));
      const text = files.length ? cmds.cat(files) : stdin ?? "";
      const l = text === "" ? 0 : text.split("\n").length - (text.endsWith("\n") ? 1 : 0);
      if (flag === "-l") return String(l);
      if (flag === "-w") return String(text.split(/\s+/).filter(Boolean).length);
      if (flag === "-c") return String(text.length);
      return `${l} ${text.split(/\s+/).filter(Boolean).length} ${text.length}`;
    },
    grep(args, stdin) {
      let ic = false; let n = false; const rest = [];
      for (const a of args) { if (a === "-i") ic = true; else if (a === "-n") n = true; else rest.push(a); }
      const pat = rest.shift(); if (pat === undefined) throw new Error("grep: padrão ausente");
      const text = rest.length ? cmds.cat(rest) : stdin ?? "";
      const needle = ic ? pat.toLowerCase() : pat;
      const out = text.split("\n").map((l, i) => [l, i + 1]).filter(([l]) => (ic ? l.toLowerCase() : l).includes(needle) && l !== "").map(([l, i]) => (n ? `${i}:${l}` : l));
      return out.join("\n");
    },
    sort(args, stdin) {
      const rev = args.includes("-r"); const files = args.filter((a) => !a.startsWith("-"));
      const text = files.length ? cmds.cat(files) : stdin ?? "";
      const l = text.split("\n").filter((x, i, a) => !(x === "" && i === a.length - 1)).sort();
      return (rev ? l.reverse() : l).join("\n");
    },
    clear: () => "\u0000CLEAR",
    help: () => "Comandos disponíveis (simulados): " + TERMINAL_COMMANDS.join(", ") + ".\nOperadores: | > >> && ;\nNenhum comando real do sistema é executado.",
  };
  function lines(args, stdin, which) {
    let n = 10; const files = [];
    for (let i = 0; i < args.length; i++) { if (args[i] === "-n") { n = parseInt(args[++i], 10); if (!(n >= 0)) throw new Error(`${which}: número de linhas inválido`); } else if (/^-\d+$/.test(args[i])) n = -parseInt(args[i], 10); else files.push(args[i]); }
    const text = files.length ? cmds.cat(files) : stdin ?? "";
    const l = text.split("\n"); if (l[l.length - 1] === "") l.pop();
    return (which === "head" ? l.slice(0, n) : l.slice(Math.max(0, l.length - n))).join("\n");
  }
  function copyMove(args, move) {
    const name = move ? "mv" : "cp"; const r = args.includes("-r"); const p = args.filter((a) => a !== "-r");
    if (p.length !== 2) throw new Error(`${name}: informe origem e destino`);
    const src = resolve(p[0]); const sn = node(src);
    if (!sn) throw new Error(`${name}: não foi possível obter estado de '${p[0]}': arquivo ou diretório inexistente`);
    if (sn.type === "dir" && !r && !move) throw new Error(`${name}: -r não especificado; omitindo o diretório '${p[0]}'`);
    let dst = resolve(p[1]); const dn = node(dst);
    if (dn && dn.type === "dir") dst = dst === "/" ? "/" + split(src).pop() : dst + "/" + split(src).pop();
    if (dst === src || dst.startsWith(src + "/")) throw new Error(`${name}: destino inválido`);
    const { par, name: nm } = parentOf(dst);
    if (!par || par.type !== "dir") throw new Error(`${name}: não foi possível criar '${p[1]}': diretório inexistente`);
    if (!validName(nm)) throw new Error(`${name}: nome inválido`);
    par.children[nm] = JSON.parse(JSON.stringify(sn));
    if (move) { const o = parentOf(src); delete o.par.children[o.name]; if (state.cwd === src || state.cwd.startsWith(src + "/")) state.cwd = "/"; }
    return "";
  }

  function runPipeline(tokens) {
    const stages = [[]]; let redirect = null;
    for (let i = 0; i < tokens.length; i++) {
      const tk = tokens[i];
      if (tk.op === "|") stages.push([]);
      else if (tk.op === ">" || tk.op === ">>") { const target = tokens[i + 1]; if (!target || target.op) throw new Error("redirecionamento sem arquivo"); redirect = { mode: tk.op, file: target.t }; i++; }
      else if (tk.op) throw new Error("operador inesperado");
      else stages[stages.length - 1].push(tk.t);
    }
    let out = "";
    stages.forEach((words, idx) => {
      if (!words.length) throw new Error("comando vazio");
      const [name, ...args] = words;
      if (!has(cmds, name)) throw new Error(`${name}: comando não encontrado (este terminal é simulado; digite help)`);
      out = String(cmds[name](args, idx === 0 ? undefined : out));
    });
    if (redirect) {
      const abs = resolve(redirect.file); const { par, name } = parentOf(abs);
      if (!par || par.type !== "dir") throw new Error(`${redirect.file}: arquivo ou diretório inexistente`);
      if (!validName(name)) throw new Error("nome de arquivo inválido");
      const ex = has(par.children, name) ? par.children[name] : null; if (ex && ex.type === "dir") throw new Error(`${redirect.file}: é um diretório`);
      const add = out + "\n";
      par.children[name] = { type: "file", content: redirect.mode === ">>" && ex ? ex.content + add : add };
      out = "";
    }
    return out;
  }

  function run(line) {
    const text = String(line).slice(0, 400); const result = { ok: true, out: "", err: "" };
    state.history.push(text);
    if (state.history.length > 200) state.history.shift();
    if (!text.trim()) return result;
    try {
      const tokens = tokenize(text); const groups = [[]]; const seps = [];
      for (const t of tokens) { if (t.op === ";" || t.op === "&&") { groups.push([]); seps.push(t.op); } else groups[groups.length - 1].push(t); }
      const outs = [];
      for (let i = 0; i < groups.length; i++) {
        if (!groups[i].length) { if (i === groups.length - 1 && i > 0 && seps[i - 1] === ";") continue; throw new Error("comando vazio"); }
        let failed = false;
        try { outs.push(runPipeline(groups[i])); } catch (e) { result.ok = false; result.err = e.message; failed = true; }
        if (failed && seps[i] === "&&") break;
      }
      result.out = outs.filter((s) => s !== "").join("\n");
      if (result.out.includes("\u0000CLEAR")) { result.clear = true; result.out = ""; }
      if (result.out.length > MAX_OUT) result.out = result.out.slice(0, MAX_OUT) + "\n[saída truncada]";
    } catch (e) { result.ok = false; result.err = e.message; }
    state.lastOut = result.out;
    return result;
  }
  const readFile = (p) => { const n = node(resolve(p)); return n && n.type === "file" ? n.content : null; };
  return { run, state, resolve, exists: (p) => !!node(resolve(p)), isDir: (p) => { const n = node(resolve(p)); return !!n && n.type === "dir"; }, readFile, prompt: () => state.cwd.replace(/^\/home\/aluno/, "~") + " $" };
}

export const BASE_FS = {
  type: "dir",
  children: {
    home: { type: "dir", children: { aluno: { type: "dir", children: {
      "notas.txt": { type: "file", content: "estudar redes\nestudar git\nrevisar sql\nestudar python\n" },
      "log.txt": { type: "file", content: "INFO inicio\nERRO disco cheio\nINFO ok\nERRO timeout\nINFO fim\n" },
      projetos: { type: "dir", children: { "app.js": { type: "file", content: "console.log('oi')\n" }, docs: { type: "dir", children: {} } } },
      ".segredo": { type: "file", content: "oculto\n" },
    } } } },
    etc: { type: "dir", children: { hosts: { type: "file", content: "127.0.0.1 localhost\n" } } },
  },
};

/** Verifica o objetivo de um desafio de terminal. Devolve a lista de falhas (vazia = aprovado). */
export function checkTerminalGoal(term, goal) {
  const fails = [];
  for (const c of goal.checks) {
    if (c.kind === "exists" && !term.exists(c.path)) fails.push(`Falta: ${c.path}`);
    else if (c.kind === "absent" && term.exists(c.path)) fails.push(`Ainda existe: ${c.path}`);
    else if (c.kind === "dir" && !term.isDir(c.path)) fails.push(`Não é diretório: ${c.path}`);
    else if (c.kind === "cwd" && term.state.cwd !== c.path) fails.push(`O diretório atual deve ser ${c.path}`);
    else if (c.kind === "content") { const t = term.readFile(c.path); if (t === null || t !== c.text) fails.push(`O conteúdo de ${c.path} não é o esperado`); }
    else if (c.kind === "contains") { const t = term.readFile(c.path); if (t === null || !t.includes(c.text)) fails.push(`${c.path} deve conter "${c.text}"`); }
    else if (c.kind === "lastOut" && term.state.lastOut !== c.text) fails.push("A última saída não é a esperada");
  }
  return fails;
}

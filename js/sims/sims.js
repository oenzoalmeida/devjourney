/* Simulações didáticas de redes, processos e memória. Tudo é SIMULAÇÃO: nenhum pacote é enviado e nenhum processo real é criado. */

/* ---------- Redes ---------- */
export function ipToInt(ip) {
  const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(String(ip).trim());
  if (!m) throw new Error("IPv4 inválido");
  const p = m.slice(1).map(Number); if (p.some((x) => x > 255)) throw new Error("IPv4 inválido");
  return ((p[0] << 24) | (p[1] << 16) | (p[2] << 8) | p[3]) >>> 0;
}
export const intToIp = (n) => [n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join(".");
export function subnet(cidr) {
  const m = /^([\d.]+)\/(\d{1,2})$/.exec(String(cidr).trim()); if (!m) throw new Error("Use o formato 192.168.0.10/24");
  const bits = Number(m[2]); if (bits > 32) throw new Error("Prefixo deve estar entre 0 e 32");
  const ip = ipToInt(m[1]); const mask = bits === 0 ? 0 : (0xffffffff << (32 - bits)) >>> 0;
  const net = (ip & mask) >>> 0; const bc = (net | (~mask >>> 0)) >>> 0;
  const total = 2 ** (32 - bits); const hosts = bits >= 31 ? (bits === 31 ? 2 : 1) : total - 2;
  return { network: intToIp(net), broadcast: intToIp(bc), mask: intToIp(mask), hosts, first: bits >= 31 ? intToIp(net) : intToIp(net + 1), last: bits >= 31 ? intToIp(bc) : intToIp(bc - 1), bits };
}
export function httpFlowFrames(url = "https://exemplo.dev/aula") {
  let u; try { u = new URL(url); } catch { throw new Error("URL inválida"); }
  if (!/^https?:$/.test(u.protocol)) throw new Error("Use http ou https");
  const tls = u.protocol === "https:"; const host = u.hostname; const ip = "203.0.113.7";
  const steps = [
    { from: "Navegador", to: "Cache/DNS local", label: `Quem é ${host}?`, layer: "Aplicação (DNS)", note: "O navegador consulta o cache e depois o resolvedor DNS." },
    { from: "Cache/DNS local", to: "Navegador", label: `${host} = ${ip}`, layer: "Aplicação (DNS)", note: "Resposta DNS (endereço de exemplo, reservado para documentação)." },
    { from: "Navegador", to: "Servidor", label: "SYN", layer: "Transporte (TCP)", note: "Início do handshake de três vias." },
    { from: "Servidor", to: "Navegador", label: "SYN-ACK", layer: "Transporte (TCP)", note: "O servidor aceita e confirma." },
    { from: "Navegador", to: "Servidor", label: "ACK", layer: "Transporte (TCP)", note: "Conexão TCP estabelecida." },
  ];
  if (tls) steps.push({ from: "Navegador", to: "Servidor", label: "ClientHello", layer: "Segurança (TLS)", note: "Propõe versões e cifras." }, { from: "Servidor", to: "Navegador", label: "ServerHello + certificado", layer: "Segurança (TLS)", note: "O navegador valida o certificado e combina as chaves." }, { from: "Navegador", to: "Servidor", label: "Finished", layer: "Segurança (TLS)", note: "A partir daqui o tráfego HTTP vai criptografado." });
  steps.push({ from: "Navegador", to: "Servidor", label: `GET ${u.pathname || "/"} HTTP/1.1`, layer: "Aplicação (HTTP)", note: `Cabeçalho Host: ${host}.` }, { from: "Servidor", to: "Navegador", label: "200 OK + HTML", layer: "Aplicação (HTTP)", note: "O corpo da resposta é o documento." }, { from: "Navegador", to: "Navegador", label: "Renderizar página", layer: "Aplicação", note: "O navegador interpreta HTML, CSS e JavaScript." });
  return steps;
}

/* ---------- Processos (escalonamento) ---------- */
/** procs: [{id, arrival, burst}] . algo: fcfs | sjf | rr (quantum). Devolve linha do tempo e métricas. */
export function schedule(procs, algo, quantum = 2) {
  const ps = procs.slice(0, 12).map((p) => ({ id: String(p.id), arrival: Math.max(0, p.arrival | 0), burst: Math.max(1, p.burst | 0), left: Math.max(1, p.burst | 0) }));
  if (!ps.length) throw new Error("Informe ao menos um processo");
  if (algo === "rr" && !(quantum >= 1)) throw new Error("Quantum deve ser >= 1");
  const timeline = []; let t = 0; const done = {}; const total = ps.length; const queue = [];
  const arrive = () => { for (const p of ps) if (p.arrival <= t && !p.queued && p.left > 0) { p.queued = true; queue.push(p); } };
  const push = (id, s, e) => { const last = timeline[timeline.length - 1]; if (last && last.id === id && last.end === s) last.end = e; else timeline.push({ id, start: s, end: e }); };
  let guard = 0;
  while (Object.keys(done).length < total && guard++ < 5000) {
    arrive();
    if (!queue.length) { const next = Math.min(...ps.filter((p) => p.left > 0).map((p) => p.arrival)); push("ocioso", t, next); t = next; continue; }
    let p;
    if (algo === "sjf") { queue.sort((a, b) => a.left - b.left || a.arrival - b.arrival); p = queue.shift(); } else p = queue.shift();
    const run = algo === "rr" ? Math.min(quantum, p.left) : p.left;
    push(p.id, t, t + run); t += run; p.left -= run; arrive();
    if (p.left > 0) queue.push(p); else done[p.id] = t;
  }
  const metrics = ps.map((p) => { const turnaround = done[p.id] - p.arrival; return { id: p.id, finish: done[p.id], turnaround, waiting: turnaround - p.burst }; });
  const avg = (k) => Math.round((metrics.reduce((s, m) => s + m[k], 0) / metrics.length) * 100) / 100;
  return { timeline, metrics, avgWaiting: avg("waiting"), avgTurnaround: avg("turnaround") };
}

/* ---------- Memória (substituição de páginas) ---------- */
export function pageReplacement(refs, frames, algo) {
  if (!(frames >= 1 && frames <= 8)) throw new Error("Use de 1 a 8 molduras");
  const mem = []; const steps = []; let faults = 0; const lastUse = new Map(); let t = 0;
  for (const r of refs.slice(0, 40)) {
    t++; let fault = false, evicted = null;
    if (mem.includes(r)) { if (algo === "lru") lastUse.set(r, t); }
    else {
      fault = true; faults++;
      if (mem.length === frames) {
        let victim;
        if (algo === "fifo") victim = mem[0];
        else if (algo === "lru") victim = mem.reduce((a, b) => (lastUse.get(a) <= lastUse.get(b) ? a : b));
        else if (algo === "opt") {
          const idx = refs.indexOf(r, 0); void idx; const future = refs.slice(t);
          victim = mem.reduce((best, p) => { const d = future.indexOf(p) < 0 ? Infinity : future.indexOf(p); const bd = future.indexOf(best) < 0 ? Infinity : future.indexOf(best); return d > bd ? p : best; }, mem[0]);
        } else throw new Error("algoritmo desconhecido");
        mem.splice(mem.indexOf(victim), 1); evicted = victim;
      }
      mem.push(r); lastUse.set(r, t);
    }
    steps.push({ ref: r, frames: mem.slice(), fault, evicted });
  }
  return { steps, faults, hits: steps.length - faults, rate: steps.length ? Math.round((faults / steps.length) * 100) : 0 };
}
/** Tradução de endereço virtual para físico com páginas de tamanho fixo. */
export function translate(vaddr, pageSize, table) {
  if (!Number.isInteger(vaddr) || vaddr < 0) throw new Error("Endereço inválido");
  if (!Number.isInteger(pageSize) || pageSize < 1 || (pageSize & (pageSize - 1))) throw new Error("O tamanho da página deve ser potência de 2");
  const page = Math.floor(vaddr / pageSize), offset = vaddr % pageSize; const frame = table[page];
  if (frame === undefined || frame === null) return { page, offset, fault: true };
  return { page, offset, frame, paddr: frame * pageSize + offset, fault: false };
}

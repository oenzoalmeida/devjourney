/* Algoritmos e estruturas de dados como sequências de quadros ("frames"), puras e testáveis em Node.
   Cada quadro descreve o estado a desenhar; a interface só reproduz os quadros (passo a passo, pausa, velocidade). */
export const MAX_FRAMES = 4000;

export const INFO = {
  bubble: { name: "Bubble sort", time: "O(n²) (melhor O(n) com parada antecipada)", space: "O(1)", text: "Compara pares vizinhos e troca os que estão fora de ordem. A cada passada o maior elemento restante 'sobe' até o fim." },
  selection: { name: "Selection sort", time: "O(n²) em todos os casos", space: "O(1)", text: "Procura o menor elemento do trecho não ordenado e o coloca na próxima posição. Faz poucas trocas, mas sempre muitas comparações." },
  insertion: { name: "Insertion sort", time: "O(n²) (melhor O(n) se quase ordenado)", space: "O(1)", text: "Insere cada elemento no lugar certo dentro do trecho já ordenado, deslocando os maiores para a direita." },
  merge: { name: "Merge sort", time: "O(n log n) em todos os casos", space: "O(n)", text: "Divide o vetor ao meio, ordena cada metade e intercala os resultados. Estável e previsível, mas usa memória extra." },
  quick: { name: "Quick sort", time: "O(n log n) médio, O(n²) no pior caso", space: "O(log n) de pilha em média", text: "Escolhe um pivô, separa menores à esquerda e maiores à direita e repete em cada lado. Neste exemplo o pivô é o último elemento." },
  linear: { name: "Busca linear", time: "O(n)", space: "O(1)", text: "Examina os elementos um a um até achar o alvo ou terminar. Funciona em qualquer vetor." },
  binary: { name: "Busca binária", time: "O(log n)", space: "O(1)", text: "Exige vetor ordenado. Compara com o elemento do meio e descarta metade dos candidatos a cada passo." },
  stack: { name: "Pilha (stack)", time: "push/pop/topo: O(1)", space: "O(n)", text: "LIFO: o último a entrar é o primeiro a sair. Usada em desfazer/refazer, chamadas de função e análise de expressões." },
  queue: { name: "Fila (queue)", time: "enqueue/dequeue: O(1)", space: "O(n)", text: "FIFO: o primeiro a entrar é o primeiro a sair. Usada em filas de tarefas, impressão e BFS." },
  list: { name: "Lista encadeada", time: "inserir no início O(1); buscar O(n)", space: "O(n)", text: "Cada nó guarda o valor e a referência ao próximo. Inserir no início é barato, mas acessar o i-ésimo exige percorrer a lista." },
  bst: { name: "Árvore binária de busca", time: "inserir/buscar: O(log n) balanceada, O(n) degenerada", space: "O(n)", text: "Valores menores vão para a esquerda e maiores para a direita. A travessia em ordem (in-order) devolve os valores ordenados." },
  bfs: { name: "BFS (busca em largura)", time: "O(V + E)", space: "O(V)", text: "Visita o grafo por camadas usando uma fila. Encontra o menor caminho em número de arestas." },
  dfs: { name: "DFS (busca em profundidade)", time: "O(V + E)", space: "O(V)", text: "Segue um caminho até o fim antes de voltar (pilha ou recursão). Útil para ciclos, componentes e ordenação topológica." },
  dijkstra: { name: "Dijkstra", time: "O((V + E) log V) com fila de prioridade", space: "O(V)", text: "Encontra o menor caminho com pesos não negativos escolhendo sempre o vértice de menor distância ainda aberto." },
};

const cap = (frames) => { if (frames.length > MAX_FRAMES) throw new Error("sequência longa demais"); return frames; };

/* ---------- ordenação ---------- */
export function sortFrames(kind, input) {
  const a = input.slice(0, 40); const n = a.length; const f = []; let comps = 0, swaps = 0;
  const snap = (extra) => f.push({ arr: a.slice(), comps, swaps, ops: comps + swaps, hi: [], sorted: [], note: "", ...extra });
  snap({ note: "Vetor inicial." });
  if (kind === "bubble") {
    for (let i = 0; i < n - 1; i++) {
      let swapped = false;
      for (let j = 0; j < n - 1 - i; j++) {
        comps++; snap({ hi: [j, j + 1], note: `Comparar ${a[j]} e ${a[j + 1]}.`, sorted: range(n - i, n) });
        if (a[j] > a[j + 1]) { [a[j], a[j + 1]] = [a[j + 1], a[j]]; swaps++; swapped = true; snap({ hi: [j, j + 1], note: "Trocar.", sorted: range(n - i, n) }); }
      }
      if (!swapped) break;
    }
  } else if (kind === "selection") {
    for (let i = 0; i < n - 1; i++) {
      let m = i;
      for (let j = i + 1; j < n; j++) { comps++; snap({ hi: [m, j], note: `Menor até agora: ${a[m]}. Comparar com ${a[j]}.`, sorted: range(0, i) }); if (a[j] < a[m]) m = j; }
      if (m !== i) { [a[i], a[m]] = [a[m], a[i]]; swaps++; snap({ hi: [i, m], note: `Colocar ${a[i]} na posição ${i}.`, sorted: range(0, i) }); }
    }
  } else if (kind === "insertion") {
    for (let i = 1; i < n; i++) {
      let j = i;
      while (j > 0) { comps++; snap({ hi: [j - 1, j], note: `Comparar ${a[j - 1]} e ${a[j]}.`, sorted: range(0, i) }); if (a[j - 1] > a[j]) { [a[j - 1], a[j]] = [a[j], a[j - 1]]; swaps++; snap({ hi: [j - 1, j], note: "Deslocar para a esquerda.", sorted: range(0, i) }); j--; } else break; }
    }
  } else if (kind === "merge") {
    const rec = (lo, hi) => {
      if (hi - lo < 1) return; const mid = (lo + hi) >> 1; rec(lo, mid); rec(mid + 1, hi);
      const left = a.slice(lo, mid + 1), right = a.slice(mid + 1, hi + 1); let i = 0, j = 0, k = lo;
      while (i < left.length && j < right.length) { comps++; if (left[i] <= right[j]) a[k] = left[i++]; else a[k] = right[j++]; swaps++; snap({ hi: [k], note: `Intercalar trecho [${lo}..${hi}].` }); k++; }
      while (i < left.length) { a[k] = left[i++]; swaps++; snap({ hi: [k], note: `Copiar restante da esquerda.` }); k++; }
      while (j < right.length) { a[k] = right[j++]; swaps++; snap({ hi: [k], note: `Copiar restante da direita.` }); k++; }
    };
    rec(0, n - 1);
  } else if (kind === "quick") {
    const done = new Set();
    const rec = (lo, hi) => {
      if (lo > hi) return; if (lo === hi) { done.add(lo); return; }
      const p = a[hi]; let i = lo;
      for (let j = lo; j < hi; j++) { comps++; snap({ hi: [j, hi], note: `Pivô ${p}. Comparar ${a[j]}.`, sorted: [...done] }); if (a[j] < p) { if (i !== j) { [a[i], a[j]] = [a[j], a[i]]; swaps++; snap({ hi: [i, j], note: "Trocar para a parte dos menores.", sorted: [...done] }); } i++; } }
      if (i !== hi) { [a[i], a[hi]] = [a[hi], a[i]]; swaps++; }
      done.add(i); snap({ hi: [i], note: `Pivô ${p} fica na posição ${i}.`, sorted: [...done] });
      rec(lo, i - 1); rec(i + 1, hi);
    };
    rec(0, n - 1);
  } else throw new Error("algoritmo de ordenação desconhecido");
  snap({ sorted: range(0, n), note: "Ordenado." });
  return cap(f);
}
const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i);

/* ---------- busca ---------- */
export function searchFrames(kind, input, target) {
  const a = kind === "binary" ? input.slice(0, 40).sort((x, y) => x - y) : input.slice(0, 40); const f = []; let comps = 0;
  const snap = (e) => f.push({ arr: a, comps, ops: comps, hi: [], lo: null, hiB: null, found: null, note: "", target, ...e });
  snap({ note: kind === "binary" ? "Vetor ordenado (a busca binária exige isso)." : "Vetor inicial." });
  if (kind === "linear") {
    for (let i = 0; i < a.length; i++) { comps++; const ok = a[i] === target; snap({ hi: [i], note: ok ? `Achou ${target} na posição ${i}.` : `${a[i]} ≠ ${target}.`, found: ok ? i : null }); if (ok) return cap(f); }
    snap({ note: `${target} não está no vetor.`, found: -1 });
  } else if (kind === "binary") {
    let lo = 0, hi = a.length - 1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1; comps++;
      if (a[mid] === target) { snap({ hi: [mid], lo, hiB: hi, note: `Meio (${mid}) = ${a[mid]}. Achou.`, found: mid }); return cap(f); }
      if (a[mid] < target) { snap({ hi: [mid], lo, hiB: hi, note: `${a[mid]} < ${target}: descartar a metade esquerda.` }); lo = mid + 1; }
      else { snap({ hi: [mid], lo, hiB: hi, note: `${a[mid]} > ${target}: descartar a metade direita.` }); hi = mid - 1; }
    }
    snap({ note: `${target} não está no vetor.`, found: -1 });
  } else throw new Error("algoritmo de busca desconhecido");
  return cap(f);
}

/* ---------- estruturas lineares ---------- */
/** ops: [["push",3],["pop"]...] para stack; [["enqueue",3],["dequeue"]] para queue; [["addFirst",1],["addLast",2],["removeFirst"],["find",2]] para lista. */
export function structFrames(kind, ops) {
  const items = []; const f = []; let n = 0; let msg;
  const snap = (note, extra = {}) => f.push({ items: items.slice(), note, ops: n, hi: null, ...extra });
  snap("Estrutura vazia.");
  for (const [op, v] of ops.slice(0, 60)) {
    n++;
    if (kind === "stack") {
      if (op === "push") { items.push(v); snap(`push(${v}): entra no topo.`, { hi: items.length - 1 }); }
      else if (op === "pop") { if (!items.length) snap("pop() em pilha vazia: erro de underflow.", { error: true }); else { const x = items.pop(); snap(`pop(): sai ${x} (o último que entrou).`); } }
      else if (op === "peek") snap(items.length ? `peek(): topo é ${items[items.length - 1]}, sem remover.` : "peek() em pilha vazia.", { hi: items.length - 1 });
    } else if (kind === "queue") {
      if (op === "enqueue") { items.push(v); snap(`enqueue(${v}): entra no fim.`, { hi: items.length - 1 }); }
      else if (op === "dequeue") { if (!items.length) snap("dequeue() em fila vazia: erro de underflow.", { error: true }); else { const x = items.shift(); snap(`dequeue(): sai ${x} (o primeiro que entrou).`); } }
    } else if (kind === "list") {
      if (op === "addFirst") { items.unshift(v); snap(`addFirst(${v}): novo nó aponta para a antiga cabeça. O(1).`, { hi: 0 }); }
      else if (op === "addLast") { for (let i = 0; i < items.length; i++) snap(`Percorrendo até o fim: nó ${i}.`, { hi: i }); items.push(v); snap(`addLast(${v}): inserido após percorrer a lista. O(n).`, { hi: items.length - 1 }); }
      else if (op === "removeFirst") { if (!items.length) snap("Lista vazia.", { error: true }); else { const x = items.shift(); snap(`removeFirst(): cabeça passa a ser o próximo nó (saiu ${x}). O(1).`); } }
      else if (op === "find") { let found = -1; for (let i = 0; i < items.length; i++) { snap(`find(${v}): examinando nó ${i} (${items[i]}).`, { hi: i }); if (items[i] === v) { found = i; break; } } snap(found >= 0 ? `Achou ${v} no nó ${found}.` : `${v} não está na lista.`, { hi: found >= 0 ? found : null }); }
    } else throw new Error("estrutura desconhecida");
  }
  void msg;
  return cap(f);
}

/* ---------- árvore binária de busca ---------- */
export function bstBuild(values) {
  let root = null; const ins = (node, v) => { if (!node) return { v, l: null, r: null }; if (v < node.v) node.l = ins(node.l, v); else if (v > node.v) node.r = ins(node.r, v); return node; };
  for (const v of values.slice(0, 31)) root = ins(root, v);
  return root;
}
export function bstFrames(values, mode, target) {
  const root = bstBuild(values); const f = []; let n = 0; const visited = [];
  const snap = (note, extra = {}) => f.push({ root, visited: visited.slice(), current: null, note, ops: n, ...extra });
  snap(`Árvore com ${new Set(values).size} valores distintos.`);
  if (mode === "search") {
    let c = root; while (c) { n++; visited.push(c.v); if (c.v === target) { snap(`Achou ${target}.`, { current: c.v, found: true }); return cap(f); } snap(`${target} ${target < c.v ? "<" : ">"} ${c.v}: ir para a ${target < c.v ? "esquerda" : "direita"}.`, { current: c.v }); c = target < c.v ? c.l : c.r; }
    snap(`${target} não está na árvore.`, { found: false });
  } else {
    const rec = (nd) => { if (!nd) return; if (mode === "pre") { n++; visited.push(nd.v); snap(`Visitar ${nd.v}.`, { current: nd.v }); } rec(nd.l); if (mode === "in") { n++; visited.push(nd.v); snap(`Visitar ${nd.v}.`, { current: nd.v }); } rec(nd.r); if (mode === "post") { n++; visited.push(nd.v); snap(`Visitar ${nd.v}.`, { current: nd.v }); } };
    rec(root); snap(`Ordem de visita: ${visited.join(", ")}.`);
  }
  return cap(f);
}
export function bstLayout(root) {
  const pos = []; let i = 0; const depth = (n) => (n ? 1 + Math.max(depth(n.l), depth(n.r)) : 0);
  const rec = (n, d) => { if (!n) return; rec(n.l, d + 1); pos.push({ v: n.v, x: i++, y: d }); rec(n.r, d + 1); };
  rec(root, 0); return { pos, width: i, height: depth(root) };
}

/* ---------- grafos ---------- */
export const DEMO_GRAPH = {
  nodes: ["A", "B", "C", "D", "E", "F", "G"],
  pos: { A: [0.08, 0.5], B: [0.28, 0.15], C: [0.28, 0.85], D: [0.5, 0.5], E: [0.7, 0.15], F: [0.7, 0.85], G: [0.92, 0.5] },
  edges: [["A", "B", 4], ["A", "C", 2], ["B", "D", 5], ["C", "D", 8], ["C", "F", 10], ["B", "E", 10], ["D", "E", 2], ["D", "F", 3], ["E", "G", 6], ["F", "G", 2]],
};
const adj = (g) => { const m = {}; for (const x of g.nodes) m[x] = []; for (const [a, b, w] of g.edges) { m[a].push([b, w]); m[b].push([a, w]); } for (const x of g.nodes) m[x].sort((p, q) => (p[0] < q[0] ? -1 : 1)); return m; };
export function graphFrames(kind, g = DEMO_GRAPH, start = "A", goal = "G") {
  const m = adj(g); const f = []; let ops = 0; const visited = []; const snap = (note, e = {}) => f.push({ visited: visited.slice(), frontier: [], current: null, dist: null, ops, note, ...e });
  snap(`Grafo com ${g.nodes.length} vértices e ${g.edges.length} arestas. Início: ${start}.`);
  if (kind === "bfs") {
    const q = [start]; const seen = new Set([start]);
    while (q.length) { const u = q.shift(); ops++; visited.push(u); snap(`Retirar ${u} da fila e visitar.`, { current: u, frontier: q.slice() }); for (const [v] of m[u]) { ops++; if (!seen.has(v)) { seen.add(v); q.push(v); snap(`Enfileirar vizinho ${v}.`, { current: u, frontier: q.slice() }); } } }
    snap(`Ordem de visita: ${visited.join(" → ")}.`);
  } else if (kind === "dfs") {
    const seen = new Set(); const st = [start];
    while (st.length) { const u = st.pop(); ops++; if (seen.has(u)) continue; seen.add(u); visited.push(u); snap(`Desempilhar ${u} e visitar.`, { current: u, frontier: st.slice() }); for (const [v] of [...m[u]].reverse()) { ops++; if (!seen.has(v)) st.push(v); } snap(`Empilhar vizinhos de ${u} ainda não visitados.`, { current: u, frontier: st.slice() }); }
    snap(`Ordem de visita: ${visited.join(" → ")}.`);
  } else if (kind === "dijkstra") {
    const dist = {}, prev = {}; for (const x of g.nodes) dist[x] = Infinity; dist[start] = 0; const open = new Set(g.nodes); const D = () => ({ ...dist });
    snap(`Distância de ${start} = 0; as demais começam em ∞.`, { dist: D() });
    while (open.size) {
      let u = null; for (const x of open) if (u === null || dist[x] < dist[u]) u = x;
      if (dist[u] === Infinity) break; open.delete(u); visited.push(u); ops++;
      snap(`Escolher ${u} (menor distância aberta: ${dist[u]}).`, { current: u, dist: D(), frontier: [...open].filter((x) => dist[x] < Infinity) });
      for (const [v, w] of m[u]) { ops++; if (open.has(v) && dist[u] + w < dist[v]) { dist[v] = dist[u] + w; prev[v] = u; snap(`Relaxar ${u}→${v} (peso ${w}): distância de ${v} = ${dist[v]}.`, { current: u, dist: D(), frontier: [...open].filter((x) => dist[x] < Infinity) }); } }
    }
    const path = []; for (let x = goal; x !== undefined; x = prev[x]) path.unshift(x);
    snap(dist[goal] < Infinity ? `Menor caminho ${start}→${goal}: ${path.join(" → ")} (custo ${dist[goal]}).` : `Sem caminho até ${goal}.`, { dist: D(), path });
  } else throw new Error("algoritmo de grafo desconhecido");
  return cap(f);
}

export function dijkstraDistances(g, start) { const fr = graphFrames("dijkstra", g, start); return fr[fr.length - 1].dist; }

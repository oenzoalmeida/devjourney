import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";

const source = readFileSync(new URL("../sw.js", import.meta.url), "utf8");
const origin = "https://local.invalid";
const shellUrl = `${origin}/index.html`;

async function startWorker({ offline = false } = {}) {
  const old = new Map([[shellUrl, "casca antiga"]]);
  const neighbor = new Map([[shellUrl, "resposta do vizinho"]]);
  const storage = new Map([
    ["outro-app-v1", neighbor],
    ["dj-compartilhado", new Map()],
    ["dj-1.1.4", old],
  ]);
  const handlers = new Map();
  const events = [];
  const key = (r) => typeof r === "string" ? new URL(r, origin).href : r.url;
  vm.runInNewContext(source, {
    URL,
    location: { origin },
    self: {
      addEventListener(name, handler) { handlers.set(name, handler); },
      skipWaiting() { events.push("skipWaiting"); },
      clients: { claim() { events.push("claim"); } },
    },
    caches: {
      async open(name) {
        if (!storage.has(name)) storage.set(name, new Map());
        const cache = storage.get(name);
        return {
          async addAll(assets) {
            for (const asset of assets) cache.set(key(asset), "casca atual");
          },
          async put(request, response) { cache.set(key(request), response); },
        };
      },
      async keys() { return [...storage.keys()]; },
      async delete(name) { return storage.delete(name); },
      async match(request, { cacheName } = {}) {
        if (cacheName !== undefined) return storage.get(cacheName)?.get(key(request));
        return [...storage.values()].find((cache) => cache.has(key(request)))?.get(key(request));
      },
    },
    async fetch() {
      if (offline) throw new Error("sem rede");
      return { status: 404, type: "basic" };
    },
    Response: { error: () => "erro de rede" },
  }, { filename: "sw.js" });

  const lifecycle = (name) => new Promise((resolve, reject) => {
    handlers.get(name)({ waitUntil: (task) => task.then(resolve, reject) });
  });
  const beforeInstall = new Set(storage.keys());
  await lifecycle("install");
  const created = [...storage.keys()].filter((name) => !beforeInstall.has(name));
  assert.equal(created.length, 1, "a instalação deve criar um cache de uma nova revisão");
  const [currentName] = created;
  assert.match(currentName, /^dj-[0-9]+[.][0-9]+[.][0-9]+$/);
  const request = (url, mode = "navigate", method = "GET") => {
    let answer;
    handlers.get("fetch")({ request: { url, mode, method }, respondWith: (p) => { answer = p; } });
    return answer;
  };
  return { storage, events, lifecycle, request, currentName };
}

test("atualização preserva o cache antigo até a ativação e não apaga caches vizinhos", async () => {
  const { storage, events, lifecycle, currentName } = await startWorker();
  assert.equal(storage.get("dj-1.1.4").get(shellUrl), "casca antiga");
  assert.equal(storage.get(currentName).get(shellUrl), "casca atual");
  await lifecycle("activate");
  assert.deepEqual([...storage.keys()], ["outro-app-v1", "dj-compartilhado", currentName]);
  assert.equal(storage.get("outro-app-v1").get(shellUrl), "resposta do vizinho");
  assert.deepEqual(events, ["skipWaiting", "claim"]);
});

test("o shell e o fallback offline leem somente o cache ativo do DevJourney", async () => {
  const { request, lifecycle } = await startWorker({ offline: true });
  await lifecycle("activate");
  assert.equal(await request(shellUrl), "casca atual");
  assert.equal(await request(`${origin}/outra-rota`), "casca atual");
  assert.equal(await request(`${origin}/sem-cache.js`, "same-origin"), "erro de rede");
  assert.equal(request(`${origin}/api`, "same-origin", "POST"), undefined);
  assert.equal(request("https://outro.invalid/index.html"), undefined);
});

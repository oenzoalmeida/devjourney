/* Desempenho: bytes e tempo de carga da home, do vendor sob demanda e primeira execução de JS, Python e SQL. */
const path = require("path"); const pw = require(process.env.PLAYWRIGHT_MODULE || "playwright-core");
const BROWSER = process.env.BROWSER || "chromium";
(async () => {
  const { start } = await import(path.resolve(__dirname, "serve.mjs")); const port = 9000 + Math.floor(Math.random() * 90); const srv = await start(path.resolve(__dirname, ".."), port);
  const opts = BROWSER === "chromium" ? { executablePath: process.env.CHROME_PATH || "/usr/bin/google-chrome", args: ["--no-sandbox"] } : {};
  const b = await pw[BROWSER].launch(opts); const p = await (await b.newContext()).newPage(); const base = `http://127.0.0.1:${port}/index.html`;
  let bytes = 0, reqs = 0, vendor = 0; p.on("response", async (r) => { try { const l = (await r.body()).length; bytes += l; reqs++; if (r.url().includes("/vendor/")) vendor++; } catch {} });
  const t0 = Date.now(); await p.goto(base); await p.waitForSelector("h1"); const home = Date.now() - t0; await p.waitForTimeout(300);
  const res = { browser: BROWSER, homeMs: home, homeKB: Math.round(bytes / 1024), homeRequests: reqs, vendorRequestsOnHome: vendor };
  await p.evaluate(() => { for (const t of window.__dj.catalog.tracks) for (const c of t.challenges) window.__dj.store.recordAttempt(c.id, { ok: true, passed: 1, total: 1 }); });
  for (const [k, id] of [["js", "fund-media"], ["py", "py-desconto"], ["py2", "py-pares"], ["sql", "sql-pedidos"]]) {
    await p.goto(base + "#/desafio/" + id); await p.waitForFunction((i) => location.hash.endsWith(i) && document.querySelector("#code"), id); const c = await p.evaluate((i) => window.__dj.catalog.byId.get(i).solution, id); await p.fill("#code", c);
    const t = Date.now(); await p.getByRole("button", { name: "Executar e verificar" }).click(); await p.waitForFunction(() => document.querySelector("#live").textContent === "Concluído.", null, { timeout: 90000 }); res[k + "Ms"] = Date.now() - t;
  }
  res.vendorMB = +(bytes / 1048576).toFixed(1); res.heapMB = await p.evaluate(() => performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null);
  console.log(JSON.stringify(res)); await b.close(); srv.close();
})().catch((e) => { console.log("ERRO", e.message); process.exit(2); });

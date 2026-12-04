/* PWA offline: registra o service worker, visita telas, corta a rede e confere que o app abre e navega. */
const path = require("path"); const pw = require(process.env.PLAYWRIGHT_MODULE || "playwright-core");
const BROWSER = process.env.BROWSER || "chromium"; let pass = 0, fail = 0; const ok = (c, m) => { if (c) pass++; else { fail++; console.log("FALHA:", m); } };
(async () => {
  const { start } = await import(path.resolve(__dirname, "serve.mjs")); const port = 8960 + Math.floor(Math.random() * 30);
  const srv = await start(path.resolve(__dirname, ".."), port);
  const opts = BROWSER === "chromium" ? { executablePath: process.env.CHROME_PATH || "/usr/bin/google-chrome", args: ["--no-sandbox"] } : {};
  const b = await pw[BROWSER].launch(opts); const ctx = await b.newContext(); const p = await ctx.newPage(); const errs = [];
  p.on("pageerror", (e) => errs.push(e.message));
  const base = `http://127.0.0.1:${port}/index.html`; await p.goto(base);
  const reg = await p.evaluate(async () => { if (!navigator.serviceWorker) return "sem-sw"; const r = await navigator.serviceWorker.ready; return r.active ? "ativo" : "inativo"; });
  ok(reg === "ativo", "service worker ativo: " + reg);
  const routes = ["#/", "#/trilhas", "#/desafio/" + (await (async () => { const m = await import(path.resolve(__dirname, "../js/content/index.js")); return m.TRACKS[0].challenges[0].id; })())];
  for (const r of routes) { await p.goto(base + r); await p.waitForSelector("h1"); }
  await p.reload(); await p.waitForSelector("h1");
  await ctx.setOffline(true);
  let off = "ok";
  try { await p.reload({ waitUntil: "domcontentloaded" }); await p.waitForSelector("h1", { timeout: 8000 }); } catch (e) { off = "falhou: " + e.message.split("\n")[0]; }
  ok(off === "ok", "recarregar offline: " + off);
  if (off === "ok") { const t = await p.textContent("h1"); ok(!!t && t.length > 2, "h1 offline"); }
  if (off === "ok") {
    for (const r of ["#/viz/dijkstra", "#/labs/processos", "#/conquistas"]) {
      await p.goto(base + r); const h = await p.waitForSelector("h1", { timeout: 8000 }).then((e) => e.textContent(), () => ""); ok(h && !/bloqueado/i.test(h), "tela nunca aberta abre offline: " + r + " (" + h + ")");
    }
  }
  console.log(`${BROWSER}: ${pass} ok, ${fail} falhas` + (errs.length ? " erros de página: " + errs.slice(0, 3).join(" | ") : ""));
  await b.close(); srv.close(); process.exit(fail ? 1 : 0);
})();

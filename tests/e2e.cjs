/* E2E: resolve os 60 desafios pela interface real (workers, Pyodide e SQLite reais) e confere XP, preview e persistência. */
const path = require("path");
const pw = require(process.env.PLAYWRIGHT_MODULE || "playwright-core");
const BROWSER = process.env.BROWSER || "chromium";
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) { pass++; } else { fail++; console.log("FALHA:", m); } };
(async () => {
  const { start } = await import(path.resolve(__dirname, "serve.mjs"));
  const port = 8800 + Math.floor(Math.random() * 150);
  const srv = await start(process.env.DJ_ROOT ? path.resolve(process.env.DJ_ROOT) : path.resolve(__dirname, ".."), port);
  const { TRACKS } = await import(path.resolve(__dirname, "../js/content/index.js"));
  const opts = BROWSER === "chromium" ? { executablePath: process.env.CHROME_PATH || "/usr/bin/google-chrome", args: ["--no-sandbox"] } : {};
  const b = await pw[BROWSER].launch(opts);
  const ctx = await b.newContext(); let p = await ctx.newPage(); const errs = [];
  const wire = (p) => { p.on("pageerror", (e) => errs.push("pageerror " + e.message));
  p.on("console", (m) => { if (m.type() === "error" && !/preview-frame\.js/.test(m.location().url)) errs.push("console " + m.location().url + ":" + m.location().lineNumber + " " + m.text().slice(0, 80)); }); }; wire(p);
  const base = `http://127.0.0.1:${port}/index.html`;
  await p.goto(base);
  let n = 0; const t0 = Date.now(); let curTrack = null;
  for (const tr of TRACKS) for (const c of tr.challenges) {
    if (process.env.FRESH_PAGE_PER_TRACK && curTrack && curTrack !== tr.id) { const st = await p.evaluate(() => JSON.stringify(window.__dj.store.state)); await p.close(); p = await ctx.newPage(); wire(p); await p.goto(base); await p.evaluate((x) => localStorage.setItem("devjourney.v4", x), st); await p.reload(); }
    curTrack = tr.id;
    if (process.env.VERBOSE) console.log(new Date().toISOString().slice(14,19), c.id);
    await p.goto(base + "#/desafio/" + c.id); await p.waitForFunction((t) => document.querySelector("h1")?.textContent === t, c.title);
    try {
      if (c.type === "quiz") { await p.locator(`input[name="q-${c.id}"]`).nth(c.answer).check(); await p.getByRole("button", { name: "Responder" }).click(); }
      else if (c.type === "terminal" || c.type === "git") { for (const cmd of c.solution) { await p.fill("#cmd", cmd); await p.press("#cmd", "Enter"); } await p.getByRole("button", { name: "Verificar objetivo" }).click(); }
      else { await p.fill("#code", c.solution); await p.getByRole("button", { name: "Executar e verificar" }).click(); }
      await p.waitForSelector("#result .ok", { timeout: Number(process.env.WAIT_MS || 90000) });
      const txt = await p.innerText("#result"); ok(/Correto/.test(txt), c.id + " sem 'Correto'");
    } catch (e) { let d = ""; try { d = " | live=" + (await p.innerText("#live", { timeout: 2000 })) + " | result=" + (await p.innerText("#result", { timeout: 2000 })).slice(0, 120) + " | alert=" + (await p.locator("[role=alert]").allInnerTexts()).join(";"); } catch {} ok(false, c.id + " " + e.message.split("\n")[0] + d); }
    n++;
  }
  ok(n === 60, "60 desafios percorridos: " + n);
  const st = await p.evaluate(() => ({ done: window.__dj.store.totals().done, xp: window.__dj.store.xp(), ach: Object.keys(window.__dj.store.state.achievements).length }));
  ok(st.done === 60, "60 concluídos: " + st.done);
  await p.reload(); await p.waitForSelector("h1");
  const st2 = await p.evaluate(() => window.__dj.store.totals().done); ok(st2 === 60, "persistência após reload: " + st2);
  // preview isolado com estilo
  await p.goto(base + "#/labs/html"); await p.waitForSelector("iframe.preview");
  const fl = p.frameLocator("iframe.preview"); await fl.locator("h1").waitFor();
  const color = await fl.locator("h1").evaluate((e) => getComputedStyle(e).color); ok(color === "rgb(194, 65, 12)", "preview aplica <style>: " + color);
  const sb = await p.getAttribute("iframe.preview", "sandbox"); ok(sb === "allow-scripts", "sandbox sem allow-same-origin: " + sb);
  await p.fill("#lab-html", '<h1 id="x" onclick="alert(1)">oi</h1><script>window.__pwn=1<\/script><img src="https://exemplo.invalid/a.png"><a href="javascript:alert(1)">l</a>');
  await p.waitForTimeout(500);
  const info = await fl.locator("body").evaluate((b) => ({ scripts: b.querySelectorAll("script").length, onclick: b.querySelector("#x")?.hasAttribute("onclick"), img: b.querySelector("img")?.hasAttribute("src"), href: b.querySelector("a")?.hasAttribute("href"), pwn: window.__pwn === 1, parentAccess: (() => { try { void parent.document.body; return true; } catch { return false; } })(), ls: (() => { try { void localStorage.length; return true; } catch { return false; } })() }));
  ok(!info.scripts && !info.onclick && !info.img && !info.href && !info.pwn, "preview remove script/onclick/img remota/javascript: " + JSON.stringify(info));
  ok(!info.parentAccess && !info.ls, "preview sem acesso ao pai nem ao localStorage: " + JSON.stringify(info));
  ok(errs.length === 0, "sem erros de console/pageerror: " + errs.slice(0, 3).join(" | "));
  console.log(`${BROWSER}: ${pass} ok, ${fail} falhas, ${st.xp} XP, ${st.ach} conquistas, ${(Date.now() - t0) / 1000}s`);
  await b.close(); srv.close(); process.exit(fail ? 1 : 0);
})().catch((e) => { console.log("ERRO", e); process.exit(2); });

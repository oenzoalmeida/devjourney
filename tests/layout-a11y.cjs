/* Matriz de viewports (320 a 1920 px) e verificações básicas de acessibilidade em todas as rotas principais. */
const path = require("path");
const pw = require(process.env.PLAYWRIGHT_MODULE || "playwright-core");
const BROWSER = process.env.BROWSER || "chromium";
let pass = 0, fail = 0; const bad = [];
const ok = (c, m) => { if (c) pass++; else { fail++; bad.push(m); } };
const WIDTHS = [320, 375, 768, 1024, 1366, 1920];
(async () => {
  const { start } = await import(path.resolve(__dirname, "serve.mjs"));
  const port = 8900 + Math.floor(Math.random() * 90); const srv = await start(path.resolve(__dirname, ".."), port);
  const { TRACKS } = await import(path.resolve(__dirname, "../js/content/index.js"));
  const opts = BROWSER === "chromium" ? { executablePath: process.env.CHROME_PATH || "/usr/bin/google-chrome", args: ["--no-sandbox"] } : {};
  const b = await pw[BROWSER].launch(opts); const base = `http://127.0.0.1:${port}/index.html`;
  const ctx = await b.newContext(); const p = await ctx.newPage(); const errs = [];
  p.on("pageerror", (e) => errs.push(e.message));
  await p.goto(base);
  await p.evaluate(() => { for (const t of window.__dj.catalog.tracks) for (const c of t.challenges) window.__dj.store.recordAttempt(c.id, { ok: true, passed: 1, total: 1 }); });
  const routes = ["#/", "#/painel", "#/trilhas", "#/trilha/javascript", "#/desafio/fund-media", "#/desafio/html-estrutura", "#/desafio/git-primeiro-commit", "#/desafio/sql-pedidos", "#/labs", "#/labs/processos", "#/labs/memoria", "#/labs/rede", "#/labs/html", "#/viz", "#/viz/dijkstra", "#/viz/sort-merge", "#/viz/bst", "#/conquistas", "#/config"];
  for (const w of WIDTHS) {
    await p.setViewportSize({ width: w, height: 800 });
    for (const r of routes) {
      await p.goto(base + r); await p.waitForSelector("h1"); await p.waitForTimeout(80);
      const m = await p.evaluate(() => {
        const de = document.documentElement; const over = de.scrollWidth - de.clientWidth;
        const noName = [...document.querySelectorAll("button,a[href],input,select,textarea")].filter((e) => { const n = (e.getAttribute("aria-label") || e.textContent || "").trim() || (e.labels && e.labels.length) || e.getAttribute("title") || e.getAttribute("aria-labelledby"); return !n; }).map((e) => e.outerHTML.slice(0, 80));
        const h1 = document.querySelectorAll("h1").length; const lang = de.lang; const main = !!document.querySelector("main"); const nav = !!document.querySelector("nav[aria-label]");
        const small = [...document.querySelectorAll("button,a.btn,.chip,#nav a,input[type=text],select")].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.height < 32); }).map((e) => (e.textContent || e.id).slice(0, 20));
        const imgNoAlt = [...document.querySelectorAll("img:not([alt])")].length;
        return { over, noName, h1, lang, main, nav, small, imgNoAlt };
      });
      ok(m.over <= 1, `${w}px ${r}: rolagem horizontal ${m.over}px`);
      ok(m.noName.length === 0, `${w}px ${r}: controles sem nome ${m.noName.join(",")}`);
      ok(m.h1 === 1, `${r}: ${m.h1} h1`); ok(m.lang === "pt-BR" && m.main && m.nav, `${r}: lang/main/nav`);
      ok(m.small.length === 0, `${w}px ${r}: alvos < 32 px: ${m.small.join(",")}`); ok(m.imgNoAlt === 0, `${r}: img sem alt`);
    }
  }
  // teclado: Tab chega ao primeiro link de conteúdo, foco visível, atalhos
  await p.setViewportSize({ width: 1024, height: 800 }); await p.goto(base + "#/desafio/fund-media"); await p.waitForSelector("#code");
  await p.reload(); await p.waitForSelector("#code"); await p.keyboard.press("Tab"); const first = await p.evaluate(() => document.activeElement.className); ok(first === "skip", "primeiro Tab vai ao link de pular: " + first);
  await p.focus("#code"); await p.keyboard.press("Tab"); const stay = await p.evaluate(() => document.activeElement.id); ok(stay === "code", "Tab dentro do editor indenta (armadilha controlada)");
  await p.keyboard.press("Escape"); await p.keyboard.press("Tab"); const out = await p.evaluate(() => document.activeElement.id !== "code"); ok(out, "Esc depois Tab sai do editor");
  const outline = await p.evaluate(() => { const e = document.querySelector("#nav a"); e.focus(); return getComputedStyle(e).outlineStyle + " " + getComputedStyle(e).outlineWidth; }); ok(/solid 3px/.test(outline), "foco visível: " + outline);
  // modo claro e movimento reduzido
  await p.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" }); await p.goto(base + "#/"); await p.waitForTimeout(100);
  const th = await p.evaluate(() => [document.documentElement.dataset.theme, document.documentElement.dataset.motion]); ok(th[0] === "light" && th[1] === "off", "tema claro e movimento reduzido: " + th);
  // contraste (texto principal e muted contra o fundo, em ambos os temas)
  const lum = (c) => { const v = c.match(/\d+/g).slice(0, 3).map(Number).map((x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
  const ratio = (a, b) => { const A = lum(a), B = lum(b); return (Math.max(A, B) + 0.05) / (Math.min(A, B) + 0.05); };
  for (const scheme of ["dark", "light"]) {
    await p.emulateMedia({ colorScheme: scheme }); await p.goto(base + "#/trilhas"); await p.waitForTimeout(100);
    const cs = await p.evaluate(() => { const g = (s, pr) => getComputedStyle(document.querySelector(s))[pr]; return { text: g("body", "color"), bg: g("body", "backgroundColor"), muted: g(".muted", "color"), card: g(".card", "backgroundColor"), btn: g(".track", "color") }; });
    ok(ratio(cs.text, cs.bg) >= 7, `${scheme}: contraste texto ${ratio(cs.text, cs.bg).toFixed(1)}`); ok(ratio(cs.muted, cs.card) >= 4.5, `${scheme}: contraste muted ${ratio(cs.muted, cs.card).toFixed(1)}`);
  }
  ok(errs.length === 0, "sem pageerror: " + errs.slice(0, 2));
  console.log(`${BROWSER}: ${pass} ok, ${fail} falhas`); bad.slice(0, 15).forEach((x) => console.log("FALHA:", x));
  await b.close(); srv.close(); process.exit(fail ? 1 : 0);
})().catch((e) => { console.log("ERRO", e.message); process.exit(2); });

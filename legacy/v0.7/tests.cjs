/* DevJourney regression suite. No application runtime dependency.
   Run: PLAYWRIGHT_MODULE=/path/to/playwright-core CHROME_PATH=/path/to/chrome node tests.cjs
   Uses an isolated browser context and an intercepted local test origin. Never touches a deployed game. */
const { chromium } = require(
  process.env.PLAYWRIGHT_MODULE || "playwright-core",
);
const fs = require("node:fs"),
  path = require("node:path"),
  assert = require("node:assert/strict");
const source = fs.readFileSync(
  process.env.DJ_SOURCE || path.join(__dirname, "index.html"),
  "utf8",
);
const evidence =
  process.env.DJ_EVIDENCE || path.join(__dirname, "test-evidence");
fs.mkdirSync(evidence, { recursive: true });
let browser,
  checks = [],
  consoleErrors = [],
  requests = [];
function check(name, actual, expected = true) {
  assert.deepEqual(actual, expected, name);
  checks.push(name);
}
async function fixture(seed = {}, options = {}) {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
    ...options,
  });
  context.on("page", (page) => {
    page.on("pageerror", (e) => consoleErrors.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error") consoleErrors.push(m.text());
    });
  });
  context.on("request", (r) => requests.push(r.url()));
  const page = await context.newPage();
  await page.route("http://devjourney.test/**", (r) =>
    r.fulfill({ contentType: "text/html", body: source }),
  );
  await page.addInitScript(
    ({ seed, blocked }) => {
      for (const [key, value] of Object.entries(seed))
        localStorage.setItem(key, value);
      if (blocked)
        Storage.prototype.setItem = function () {
          throw new DOMException("Blocked", "SecurityError");
        };
    },
    { seed, blocked: options.blockStorage || false },
  );
  await page.goto("http://devjourney.test/");
  return { context, page };
}
async function settle(page) {
  await page.evaluate(() =>
    Promise.all(
      document.getAnimations().map((a) => a.finished.catch(() => {})),
    ),
  );
}
async function command(page, text) {
  await page.locator("#term-input").fill(text);
  await page.locator(".term-entry button").click();
}
async function completeMission(page, i) {
  const answers = await page.evaluate(
    (i) => DATA[i].steps.map((s) => s.answer),
    i,
  );
  for (let step = 0; step < 3; step++) {
    await page.locator(".choice").nth(answers[step]).click();
    await page.locator("#lesson .actions .btn").first().click();
    check(
      `mission ${i + 1} step ${step + 1} correct`,
      await page
        .locator(".feedback")
        .textContent()
        .then((t) => t.includes("Resposta correta")),
    );
    await page.locator("#lesson .actions .btn").first().click();
  }
  check(
    `mission ${i + 1} completion`,
    await page.locator(".earned").isVisible(),
  );
}
(async () => {
  browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || "/usr/bin/google-chrome",
    headless: true,
    args: ["--no-sandbox"],
  });
  let { context, page } = await fixture();
  check("initial five missions", await page.locator(".mission").count(), 5);
  check("initial XP", await page.locator("#xp").textContent(), "0");
  check(
    "four locked missions",
    await page.locator(".mission button:disabled").count(),
    4,
  );
  check("lab initially locked", await page.locator("#lab-open").isDisabled());
  await page.locator("#start").click();
  check(
    "mission heading receives focus",
    await page.evaluate(() => document.activeElement.tagName),
    "H2",
  );
  check(
    "verify requires selection",
    await page.locator("#lesson .actions button").first().isDisabled(),
  );
  await page.locator("#lesson .actions button").nth(1).click();
  check("hint visible", await page.locator(".hint").isVisible());
  check("one hint recorded", await page.evaluate(() => state.hints), 1);
  await page.locator(".choice").nth(0).click();
  await page.locator("#lesson .actions button").first().click();
  check("incorrect feedback", await page.locator(".feedback.bad").isVisible());
  check(
    "incorrect answer gives no XP",
    await page.locator("#xp").textContent(),
    "0",
  );
  await completeMission(page, 0);
  check("mission XP 100", await page.locator("#xp").textContent(), "100");
  await page
    .getByRole("button", { name: "Voltar ao mapa", exact: true })
    .click();
  check(
    "close restores mission trigger focus",
    await page.evaluate(
      () => document.activeElement.closest("#missions") !== null,
    ),
  );
  await page.locator(".mission button").first().click();
  await completeMission(page, 0);
  check(
    "review gives no duplicate XP",
    await page.locator("#xp").textContent(),
    "100",
  );
  await page.keyboard.press("Escape");
  check("escape closes mission", await page.locator("#lesson").isHidden());
  await page.locator("#lab-open").click();
  check(
    "lab opens with input focus",
    await page
      .locator("#term-input")
      .evaluate((e) => e === document.activeElement),
  );
  for (const text of [
    "ajuda",
    "pwd",
    "ls",
    "ls logs",
    "cd logs",
    "pwd",
    "cd ..",
    "cat README.md",
    "grep estoque logs/erros.log",
    "status",
  ])
    await command(page, text);
  await command(page, "entregar");
  check(
    "cannot deliver without tests",
    await page
      .locator("#term-output")
      .textContent()
      .then((t) => t.includes("Antes de entregar")),
  );
  await command(page, "corrigir estoque");
  check(
    "must inspect configuration",
    await page
      .locator("#term-output")
      .textContent()
      .then((t) => t.includes("Investigue logs e regras")),
  );
  await command(page, "cat config/regras.txt");
  await command(page, "corrigir estoque");
  await command(page, "cat config/regras.txt");
  check(
    "simulated file reflects applied fix",
    await page
      .locator("#term-output")
      .textContent()
      .then((t) => t.includes("# Correção simulada aplicada")),
  );
  for (const text of ["testar", "entregar"]) await command(page, text);
  check("lab award", await page.locator("#xp").textContent(), "250");
  check("lab finish", await page.locator("#lab-finish").isVisible());
  await command(page, "entregar");
  check(
    "lab repeated delivery no duplicate XP",
    await page.locator("#xp").textContent(),
    "250",
  );
  for (const text of [
    "<img src=x onerror=alert(1)>",
    "nope",
    "grep",
    "cat /missing",
    "cd /missing",
    "ls /missing",
    'grep "nada" README.md',
    "help",
    "limpar",
    "status",
  ])
    await command(page, text);
  check(
    "terminal input is text, not markup",
    await page.locator("#term-output img").count(),
    0,
  );
  await page.locator("#term-input").press("ArrowUp");
  check(
    "terminal history",
    await page.locator("#term-input").inputValue(),
    "status",
  );
  await page.locator("#term-input").press("ArrowDown");
  check(
    "terminal history next",
    await page.locator("#term-input").inputValue(),
    "",
  );
  await page.locator(".mission button").nth(1).click();
  check("mission closes open lab", await page.locator("#lab").isHidden());
  await completeMission(page, 1);
  check(
    "three-mission achievement excludes laboratory",
    await page.locator(".achievement").nth(1).getAttribute("class"),
    "achievement",
  );
  for (let i = 2; i < 5; i++) {
    await page
      .getByRole("button", { name: "Próxima missão →", exact: true })
      .click();
    await completeMission(page, i);
  }
  check("all content XP 650", await page.locator("#xp").textContent(), "650");
  check(
    "all content progress",
    await page.locator("#completed").textContent(),
    "6/6",
  );
  check(
    "all achievements",
    await page.locator(".achievement.unlocked").count(),
    4,
  );
  // Remove initialization script by using a second tab in the same context. LocalStorage is kept.
  const reloadPage = await context.newPage();
  await reloadPage.route("http://devjourney.test/**", (r) =>
    r.fulfill({ contentType: "text/html", body: source }),
  );
  await reloadPage.goto("http://devjourney.test/");
  await reloadPage.reload();
  check(
    "progress after reload",
    await reloadPage.locator("#xp").textContent(),
    "650",
  );
  await reloadPage.close();
  await page.keyboard.press("Escape");
  await page.screenshot({
    path: path.join(evidence, "completed-desktop.png"),
    fullPage: true,
  });
  await context.close();
  for (const [name, seed, expected] of [
    [
      "v3",
      {
        "devjourney.v3": JSON.stringify({
          done: [0, 1],
          hints: 2,
          labDone: true,
        }),
      },
      350,
    ],
    ["v2", { "devjourney.v2": JSON.stringify({ done: [0], hints: 2 }) }, 100],
    ["v1", { "devjourney.mvp.v1": JSON.stringify([0, 1]) }, 200],
    [
      "corrupt-v3-fallback",
      {
        "devjourney.v3": "{broken",
        "devjourney.v2": JSON.stringify({ done: [0, 1] }),
      },
      200,
    ],
    [
      "invalid-v3-fallback",
      { "devjourney.v3": "{}", "devjourney.v2": JSON.stringify({ done: [0] }) },
      100,
    ],
    [
      "invalid-values",
      {
        "devjourney.v3": JSON.stringify({
          done: [0, 0, -1, 5, "2", null],
          hints: -10,
          labDone: "true",
        }),
      },
      100,
    ],
    ["corrupt-only", { "devjourney.v3": "broken" }, 0],
  ]) {
    const f = await fixture(seed);
    check(
      `save ${name}`,
      await f.page.locator("#xp").textContent(),
      String(expected),
    );
    if (name === "corrupt-only") {
      check(
        "corrupt save retained on startup",
        await f.page.evaluate(() => localStorage.getItem("devjourney.v3")),
        "broken",
      );
      check(
        "recovery warning shown",
        await f.page.locator("#storage-notice").isVisible(),
      );
    }
    if (name === "invalid-values")
      check("hint normalization", await f.page.evaluate(() => state.hints), 0);
    await f.context.close();
  }
  const blocked = await fixture({}, { blockStorage: true });
  await blocked.page.locator("#start").click();
  await blocked.page.locator("#lesson .actions button").nth(1).click();
  check(
    "storage denial warns player",
    await blocked.page.locator("#storage-notice").isVisible(),
  );
  await blocked.context.close();
  for (const width of [1440, 768, 390, 320]) {
    const f = await fixture(
      {},
      { viewport: { width, height: 1000 }, reducedMotion: "reduce" },
    );
    await settle(f.page);
    check(
      `no horizontal page overflow ${width}`,
      await f.page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await f.page.screenshot({
      path: path.join(evidence, `after-${width}.png`),
      fullPage: true,
    });
    await f.page.locator("#start").click();
    check(
      `mission no overflow ${width}`,
      await f.page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await f.page.screenshot({
      path: path.join(evidence, `mission-${width}.png`),
      fullPage: true,
    });
    await f.page.locator(".choice").first().focus();
    await f.page.keyboard.press("Tab");
    await f.page.keyboard.press("Shift+Tab");
    check(
      `visible focus outline ${width}`,
      await f.page
        .locator(".choice")
        .first()
        .evaluate((e) => getComputedStyle(e).outlineStyle),
      "solid",
    );
    check(
      `reduced motion ${width}`,
      await f.page.evaluate(() => document.getAnimations().length),
      0,
    );
    await f.page.keyboard.press("Tab");
    check(
      `tab advances between answers ${width}`,
      await f.page
        .locator(".choice")
        .nth(1)
        .evaluate((e) => e === document.activeElement),
    );
    await f.page.keyboard.press("Escape");
    await f.page.keyboard.press("Enter");
    check(
      `keyboard opens mission ${width}`,
      await f.page.locator("#lesson").isVisible(),
    );
    await f.context.close();
  }
  // Terminal layout on phone and large input, plus offline opening.
  const mobile = await fixture(
    { "devjourney.v3": JSON.stringify({ done: [0] }) },
    { viewport: { width: 390, height: 844 } },
  );
  await mobile.page.locator("#lab-open").click();
  await command(mobile.page, "x".repeat(180));
  check(
    "long terminal command no overflow",
    await mobile.page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await mobile.page.screenshot({
    path: path.join(evidence, "lab-mobile.png"),
    fullPage: true,
  });
  await mobile.context.close();
  const fileContext = await browser.newContext({ offline: true });
  const filePage = await fileContext.newPage();
  filePage.on("pageerror", (e) => consoleErrors.push(e.message));
  filePage.on("console", (m) => {
    if (m.type() === "error") consoleErrors.push(m.text());
  });
  await filePage.goto(
    "file://" +
      path.resolve(process.env.DJ_SOURCE || path.join(__dirname, "index.html")),
  );
  check(
    "offline file initializes",
    await filePage.locator(".mission").count(),
    5,
  );
  await fileContext.close();
  check("no JavaScript page errors", consoleErrors, []);
  check(
    "no external application requests",
    requests.filter((u) => !u.startsWith("http://devjourney.test/")),
    [],
  );
  fs.writeFileSync(
    path.join(evidence, "results.json"),
    JSON.stringify(
      {
        passed: checks.length,
        checks,
        consoleErrors,
        externalRequests: [],
        browser: await browser.version(),
      },
      null,
      2,
    ),
  );
  console.log(
    JSON.stringify(
      {
        passed: checks.length,
        consoleErrors,
        browser: await browser.version(),
      },
      null,
      2,
    ),
  );
  await browser.close();
})().catch(async (e) => {
  console.error(e);
  if (browser) await browser.close();
  process.exitCode = 1;
});

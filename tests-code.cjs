/* DevJourney v0.6: testes do laboratório de código.
   Executar: PLAYWRIGHT_MODULE=/caminho/playwright-core CHROME_PATH=/caminho/chrome node tests-code.cjs
   Não usa contas, rede externa, banco ou progresso real. */
"use strict";
const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright-core");
const source = fs.readFileSync(path.join(__dirname, "laboratorio-codigo.html"), "utf8");
const main = fs.readFileSync(path.join(__dirname, "index.html"), "utf8");
const checks = [];
function check(name, condition) { assert.ok(condition, name); checks.push(name); }
(async () => {
  const browser = await chromium.launch({executablePath: process.env.CHROME_PATH || "/usr/bin/chromium",headless:true,args:["--no-sandbox"]});
  const context = await browser.newContext({viewport:{width:390,height:844}, reducedMotion:"reduce"});
  const page = await context.newPage();
  const errors = [], requests = [];
  page.on("pageerror", e => errors.push(e.message));
  page.on("console", m => {if(m.type()==="error") errors.push(m.text())});
  page.on("request", r => {if(!r.url().startsWith("http://devjourney.test/") && !r.url().startsWith("blob:")) requests.push(r.url())});
  await page.route("http://devjourney.test/**", route => route.fulfill({status:200,contentType:"text/html",body:route.request().url().endsWith("laboratorio-codigo.html") ? source : main}));
  await page.goto("http://devjourney.test/");
  check("Link para laboratório integrado", await page.locator('a[href="./laboratorio-codigo.html"]').count()===1);
  await page.locator('a[href="./laboratorio-codigo.html"]').click();
  check("Três exercícios disponíveis", await page.locator("#task option").count()===3);
  check("XP principal não alterado", await page.evaluate(()=>localStorage.getItem("devjourney.v3"))===null);
  check("Progresso inicial 0/3", (await page.locator("#progress").textContent()).includes("0 de 3"));
  await page.locator("#run").click();
  await page.waitForFunction(()=>document.querySelector("#output").textContent.includes("testes aprovados"),null,{timeout:6000});
  check("Solução inicial reprova casos", (await page.locator("#output").textContent()).includes("Caso "));
  const solutions=[
    "function aprovarPedido(quantidade, estoque) { return Number.isInteger(quantidade) && Number.isInteger(estoque) && quantidade > 0 && quantidade <= estoque ? 'APROVADO' : 'REJEITADO'; }",
    "function calcularFrete(valor) { if(typeof valor !== 'number' || !Number.isFinite(valor) || valor < 0) return -1; return valor >= 100 ? 0 : 15; }",
    "function contarAtivos(usuarios) { if(!Array.isArray(usuarios)) return 0; return usuarios.filter(u => u !== null && typeof u === 'object' && u.ativo === true).length; }"
  ];
  for(let i=0;i<3;i++){
    await page.locator("#task").selectOption(String(i));
    await page.locator("#code").fill(solutions[i]);
    await page.locator("#run").click();
    await page.waitForFunction(()=>document.querySelector("#output").textContent.includes("testes aprovados"),null,{timeout:6000});
    check("Exercício "+(i+1)+" aprovado", (await page.locator("#output").textContent()).includes("testes aprovados") && await page.locator("#output").getAttribute("class")==="ok");
    check("Progresso do exercício "+(i+1), (await page.locator("#progress").textContent()).includes((i+1)+" de 3"));
  }
  await page.reload();
  check("Progresso dos 3 persiste no reload", (await page.locator("#progress").textContent()).includes("3 de 3"));
  check("Rascunho permanece salvo", (await page.locator("#code").inputValue())===solutions[0]);
  await page.locator("#restore").click();
  check("Restaurar editor não apaga progresso", (await page.locator("#progress").textContent()).includes("3 de 3"));
  check("Restaurar edita apenas o rascunho", (await page.locator("#code").inputValue()).includes("Escreva sua solução"));
  await page.locator("#code").fill("function aprovarPedido(){ while(true){} }");
  await page.locator("#run").click();
  await page.waitForFunction(()=>document.querySelector("#output").textContent.includes("2 segundos"),null,{timeout:6500});
  check("Loop infinito interrompido", (await page.locator("#output").textContent()).includes("2 segundos"));
  check("Botão reabilitado após timeout", await page.locator("#run").isEnabled());
  await page.locator("#code").fill("function aprovarPedido(){return 'REJEITADO';}");
  await page.locator("#run").click();
  await page.waitForFunction(()=>document.querySelector("#output").textContent.includes("testes aprovados"),null,{timeout:6000});
  check("Executor recuperado após timeout", (await page.locator("#output").textContent()).includes("Caso"));
  check("Sem estouro horizontal 390px", await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.setViewportSize({width:320,height:740});
  check("Sem estouro horizontal 320px", await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  check("Sem requisições externas observadas", requests.length===0);
  check("Sem erros de console ou JavaScript", errors.length===0);
  check("CSP impede chamadas externas", await page.evaluate(async()=>{try{await fetch("https://example.invalid/test",{mode:"no-cors"});return false}catch{return true}}));
  await context.close();
  await browser.close();
  console.log(checks.length+" verificações do laboratório passaram.");
})().catch(e=>{console.error(e);process.exitCode=1});

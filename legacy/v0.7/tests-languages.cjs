/* DevJourney v0.7: integração com interpretadores reais locais, sem CDN.
Execução: PLAYWRIGHT_MODULE=/caminho/playwright-core CHROME_PATH=/caminho/chrome node tests-languages.cjs
Não acessa ambiente de produção; usa servidor localhost efêmero e contexts descartáveis. */
"use strict";
const fs=require("node:fs"), path=require("node:path"), http=require("node:http"), assert=require("node:assert/strict");
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||"playwright-core");
const root=__dirname,valid=new Set(["/","/index.html","/laboratorio-python-sql.html","/lab-runtime.js","/laboratorio-codigo.html"]);
let passed=0;
function check(name,value){assert.ok(value,name);passed++}
async function test(){
 const server=http.createServer((req,res)=>{const p=new URL(req.url,"http://localhost").pathname;if(!valid.has(p)&&!/^\/vendor\/[a-zA-Z0-9_.-]+$/.test(p)){res.writeHead(404);res.end();return}const file=path.join(root,p==="/"?"index.html":p.slice(1));res.setHeader("Content-Type",p.endsWith(".wasm")?"application/wasm":p.endsWith(".js")?"application/javascript":p.endsWith(".json")?"application/json":p.endsWith(".zip")?"application/zip":"text/html; charset=utf-8");res.end(fs.readFileSync(file))});
 await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));const origin="http://127.0.0.1:"+server.address().port;
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||"/usr/bin/google-chrome",headless:true,args:["--no-sandbox"]});
 let context;
 try{
 context=await browser.newContext({viewport:{width:390,height:844}});
 const external=[]; await context.route("**/*",route=>route.request().url().startsWith(origin+"/")?route.continue():(external.push(route.request().url()),route.abort()));
 const page=await context.newPage(),errors=[];page.on("pageerror",e=>errors.push(e.message));
 await page.goto(origin+"/");
 check("mapa inclui laboratório 0.7",await page.locator('a[href="./laboratorio-python-sql.html"]').count()===1);
 await page.locator('a[href="./laboratorio-python-sql.html"]').click();
 check("quatro exercícios",await page.locator("#task option").count()===4);
 check("primeira missão Python",await page.locator("#task option").first().textContent().then(x=>x.includes("Python")));
 const code=[
 "def calcular_desconto(preco, percentual):\n    return preco * (1 - percentual / 100)",
 "def contar_pares(numeros):\n    return sum(1 for n in numeros if n % 2 == 0)",
 "SELECT cliente, total FROM pedidos WHERE total >= 100 ORDER BY total ASC;",
 "SELECT nome FROM produtos WHERE estoque = 0 ORDER BY nome ASC;"
 ];
 for(let i=0;i<4;i++){
  await page.locator("#task").selectOption(String(i));
  await page.locator("#code").fill(code[i]);
  await page.locator("#run").click();
  await page.waitForFunction(()=>document.querySelector("#feedback").textContent.includes("testes aprovados")||document.querySelector("#feedback").textContent.startsWith("Erro:"),null,{timeout:60000});
  const feedback=await page.locator("#feedback").textContent();
  check("resultado correto "+i,await page.locator("#feedback").getAttribute("class")==="good");
  check("progresso "+i,(await page.locator("#progress").textContent()).includes((i+1)+" de 4"));
 }
 await page.reload();
 check("progresso sobrevive reload",(await page.locator("#progress").textContent()).includes("4 de 4"));
 check("rascunho Python salvo",(await page.locator("#code").inputValue())===code[0]);
 await page.locator("#restore").click();
 check("restaurar rascunho",(await page.locator("#code").inputValue()).includes("return 0"));
 check("restauração preserva aprovação",(await page.locator("#progress").textContent()).includes("4 de 4"));
 await page.locator("#code").fill("def calcular_desconto(preco, percentual):\n    return invalido");
 await page.locator("#run").click();
 await page.waitForFunction(()=>document.querySelector("#feedback").textContent.startsWith("Erro:")||document.querySelector("#feedback").textContent.includes("testes aprovados"),null,{timeout:60000});
 check("erro não aprova",await page.locator("#feedback").getAttribute("class")==="bad");
 check("sem estouro horizontal 390",await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 await page.setViewportSize({width:320,height:740});
 check("sem estouro horizontal 320",await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 check("sem pageerrors",errors.length===0);
 check("sem solicitações externas",external.length===0);
 console.log(passed+" verificações de Python e SQL passaram (rede externa bloqueada)");
 }finally{if(context)await context.close();await browser.close();await new Promise(resolve=>server.close(resolve))}
}
test().catch(err=>{console.error(err);process.exitCode=1});

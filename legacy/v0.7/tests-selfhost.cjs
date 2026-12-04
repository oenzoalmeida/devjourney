/* Private localhost checks of the actual preview server, unmodified vendor assets and real interpreters. */
"use strict";
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto'),{spawn,spawnSync}=require('node:child_process');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const root=__dirname,out=process.env.DJ_EVIDENCE||path.join(root,'selfhost-evidence');fs.mkdirSync(out,{recursive:true});
const checks=[];function check(name,value){assert.ok(value,name);checks.push(name)}
(async()=>{
 const os=require('node:os');
 const temp=fs.mkdtempSync(path.join(os.tmpdir(),'dj-clean-'));
 try {
  fs.mkdirSync(path.join(temp,'vendor'));
  fs.copyFileSync(path.join(root,'prepare_vendor.py'),path.join(temp,'prepare_vendor.py'));
  const archive=fs.readdirSync(path.join(root,'vendor')).filter(f=>f.endsWith('devjourney-runtimes.zip'))[0];
  fs.copyFileSync(path.join(root,'vendor',archive),path.join(temp,'vendor',archive));
  let result=spawnSync(process.env.PYTHON||'python3',['prepare_vendor.py'],{cwd:temp,encoding:'utf8'});
  check('checkout limpo prepara sem rede',result.status===0);
  check('binário extraído idêntico',fs.readFileSync(path.join(temp,'vendor/pyodide.asm.wasm')).equals(fs.readFileSync(path.join(root,'vendor/pyodide.asm.wasm'))));
  const bytes=fs.readFileSync(path.join(temp,'vendor',archive));bytes[0]^=1;fs.writeFileSync(path.join(temp,'vendor',archive),bytes);
  result=spawnSync(process.env.PYTHON||'python3',['prepare_vendor.py'],{cwd:temp,encoding:'utf8'});
  check('pacote adulterado é recusado',result.status!==0&&result.stderr.includes('SHA-256'));
 } finally {fs.rmSync(temp,{recursive:true,force:true})}
 const manifest=JSON.parse(fs.readFileSync(path.join(root,'vendor/manifest.json')));
 for(const item of manifest.files){const bytes=fs.readFileSync(path.join(root,'vendor',item.file));check('SHA256 e tamanho '+item.file,bytes.length===item.bytes&&crypto.createHash('sha256').update(bytes).digest('hex')===item.sha256)}
 check('total operacional',manifest.runtime_bytes===manifest.files.filter(x=>/\.(js|wasm|zip|json)$/.test(x.file)).reduce((n,x)=>n+x.bytes,0));
 const proc=spawn(process.env.PYTHON||'python3',['preview.py','--no-open','--port','0'],{cwd:root,stdio:['ignore','pipe','pipe']});
 let browser,context;
 try{
 const origin=await new Promise((resolve,reject)=>{let text='';const timer=setTimeout(()=>reject(Error('servidor não iniciou')),10000);proc.stdout.on('data',b=>{text+=b;const m=text.match(/http:\/\/127\.0\.0\.1:\d+/);if(m){clearTimeout(timer);resolve(m[0])}});proc.on('error',reject)});
 const wasm=await fetch(origin+'/vendor/pyodide.asm.wasm');check('MIME WASM',wasm.headers.get('content-type')==='application/wasm');
 const csp=wasm.headers.get('content-security-policy');check('CSP do servidor restringe rede',csp.includes("connect-src 'self'"));
 const worker=await fetch(origin+'/lab-runtime.js');check('CSP também no Worker',worker.headers.get('content-security-policy')===csp);
 browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',headless:true,args:['--no-sandbox']});
 context=await browser.newContext({viewport:{width:1280,height:960}});const external=[],errors=[];
 await context.route('**/*',route=>route.request().url().startsWith(origin+'/')?route.continue():(external.push(route.request().url()),route.abort()));
 const p=await context.newPage();p.on('pageerror',e=>errors.push(e.message));
 async function run(task,code,expected){await p.locator('#task').selectOption(String(task));await p.locator('#code').fill(code);await p.locator('#run').click();await p.waitForFunction(()=>!document.querySelector('#run').disabled,null,{timeout:60000});check(expected,(await p.locator('#feedback').textContent()).includes(expected))}
 await p.goto(origin+'/laboratorio-python-sql.html');
 const py='def calcular_desconto(preco, percentual):\n    return preco * (1 - percentual / 100)';
 await run(0,py,'4/4 testes aprovados');
 check('aviso sem sandbox',await p.locator('body').textContent().then(t=>t.includes('não é uma sandbox')));
 await run(1,'def contar_pares(numeros):\n    return sum(1 for n in numeros if n % 2 == 0)','4/4 testes aprovados');
 await run(2,'SELECT cliente, total FROM pedidos WHERE total >= 100 ORDER BY total ASC;','4/4 testes aprovados');
 await run(3,'SELECT nome FROM produtos WHERE estoque = 0 ORDER BY nome ASC;','3/3 testes aprovados');
 check('quatro conquistas',await p.locator('#progress').textContent().then(t=>t.startsWith('4 de 4')));
 for(const width of [320,390,1280]){await p.setViewportSize({width,height:1000});check('sem overflow '+width,await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await p.screenshot({path:path.join(out,'lab-'+width+'.png'),fullPage:true})}
 await run(0,'def calcular_desconto(:','Erro:');check('sintaxe inválida não aprova',await p.locator('#feedback').getAttribute('class')==='bad');
 await run(0,'while True:\n    pass','Tempo de execução excedido');check('timeout mantém interface ativa',await p.locator('#run').isEnabled());
 await run(0,py,'4/4 testes aprovados');
 await run(2,'DROP TABLE pedidos;','uma única consulta SELECT');
 await run(2,'SELECT 1; SELECT 2;','uma única consulta SELECT');
 await run(2,'SELECT cliente, total FROM pedidos ORDER BY total DESC;','Quantidade de linhas incorreta');
 await run(0,'x'.repeat(12001),'Limite de 12 mil caracteres');
 await p.locator('#code').fill('while True:\n    pass');await p.locator('#run').click();await p.locator('#task').selectOption('2');check('troca de desafio cancela execução',await p.locator('#run').isEnabled());
 await p.locator('#code').fill('SELECT cliente, total FROM pedidos WHERE total >= 100 ORDER BY total ASC;');await p.locator('#code').press('Control+Enter');await p.waitForFunction(()=>!document.querySelector('#run').disabled,null,{timeout:60000});check('atalho executa',await p.locator('#feedback').getAttribute('class')==='good');
 await p.locator('#code').fill('SELECT');await p.locator('#code').press('End');await p.locator('#code').press('Tab');check('Tab indenta',await p.locator('#code').inputValue()==='SELECT  ');
 await p.reload();check('progresso preservado após erros',await p.locator('#progress').textContent().then(t=>t.startsWith('4 de 4')));
 await context.route('**/vendor/sql-wasm.wasm',route=>route.abort());await run(2,'SELECT 1;','Erro:');check('arquivo ausente mostra falha',await p.locator('#feedback').getAttribute('class')==='bad');await context.unroute('**/vendor/sql-wasm.wasm');
 await run(2,'SELECT cliente, total FROM pedidos WHERE total >= 100 ORDER BY total ASC;','4/4 testes aprovados');
 check('sem solicitações externas',external.length===0);check('sem pageerrors',errors.length===0);
 await p.setViewportSize({width:1280,height:960});await p.screenshot({path:path.join(out,'sql-aprovado.png'),fullPage:true});
 await p.goto(origin+'/');await p.screenshot({path:path.join(out,'mapa.png'),fullPage:true});
 const summary={passed:checks.length,checks,external,errors,browser:await browser.version(),note:'Rede externa bloqueada; servidor local real com CSP; não é auditoria completa de sandbox ou memória.'};fs.writeFileSync(path.join(out,'results.json'),JSON.stringify(summary,null,2));console.log(JSON.stringify(summary,null,2));
 }finally{if(context)await context.close();if(browser)await browser.close();proc.kill()}
})().catch(e=>{console.error(e);process.exitCode=1});

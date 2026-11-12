/* Extra independent audit coverage. Development-only, no installed runtime dependencies.
   PLAYWRIGHT_MODULE=/path/to/playwright-core CHROME_PATH=/path/to/chrome node audit-tests.cjs */
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict'), crypto = require('node:crypto');
const source = fs.readFileSync(process.env.DJ_SOURCE || path.join(__dirname, 'index.html'), 'utf8');
const out = process.env.DJ_EVIDENCE || path.join(__dirname, 'audit-evidence');
fs.mkdirSync(out,{recursive:true});
const checks=[], errors=[], external=[];
const check=(name,actual,expected=true)=>{assert.deepEqual(actual,expected,name);checks.push(name);};
let browser;
async function fixture(seed={},mode='normal',viewport={width:390,height:844}) {
  const context=await browser.newContext({viewport,reducedMotion:'reduce'});
  context.on('page',p=>{p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text());});});
  context.on('request',r=>{if(!r.url().startsWith('http://devjourney.test/'))external.push(r.url());});
  await context.route('http://devjourney.test/**',r=>r.fulfill({contentType:'text/html',body:source}));
  const page=await context.newPage();
  await page.addInitScript(({seed,mode})=>{
    for(const [k,v] of Object.entries(seed))localStorage.setItem(k,v);
    if(mode==='read-denied')Storage.prototype.getItem=()=>{throw new DOMException('Blocked','SecurityError');};
    if(mode==='quota')Storage.prototype.setItem=()=>{throw new DOMException('Full','QuotaExceededError');};
  },{seed,mode});
  await page.goto('http://devjourney.test/');
  return {context,page};
}
async function command(p,text){await p.locator('#term-input').fill(text);await p.locator('.term-entry button').click();}
(async()=>{
 browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',headless:true,args:['--no-sandbox']});
 const browserVersion=await browser.version();
 let f=await fixture();
 const dataHash=await f.page.evaluate(()=>JSON.stringify(DATA));
 check('mission content SHA256 matches v0.5',crypto.createHash('sha256').update(dataHash).digest('hex'),'412b60394c4eaa1e936557eeb49068143602167c243b7c407e9bb712587ba052');
 check('no dynamic code/network/HTML sinks',!/(\beval\s*\(|new\s+Function\s*\(|\.innerHTML\s*=|document\.write\s*\(|\bfetch\s*\(|XMLHttpRequest|WebSocket)/.test(source));
 check('no third-party script or stylesheet',await f.page.locator('script[src],link[rel=stylesheet][href]').count(),0);
 check('no duplicate rendered IDs',await f.page.evaluate(()=>{const ids=[...document.querySelectorAll('[id]')].map(e=>e.id);return ids.length===new Set(ids).size;}));
 await f.context.close();
 for(const [name,seed,xp] of [
  ['null',{'devjourney.v3':'null'},'0'],['primitive',{'devjourney.v3':'42'},'0'],
  ['nested-invalid',{'devjourney.v3':JSON.stringify({done:{0:0}}),'devjourney.mvp.v1':'[0,1,2]'},'300'],
  ['injected-data',{'devjourney.v3':JSON.stringify({done:['<img src=x onerror=alert(1)>',0],hints:'<script>',labDone:'true'})},'100'],
  ['v3-precedence',{'devjourney.v3':'{"done":[]}','devjourney.v2':'{"done":[0,1]}'},'0'],
 ]){
  f=await fixture(seed);check(`storage ${name}`,await f.page.locator('#xp').textContent(),xp);
  check(`storage ${name} no injected markup`,await f.page.locator('img,script[src]').count(),0);
  await f.context.close();
 }
 for(const mode of ['quota','read-denied']){
  f=await fixture({},mode);
  if(mode==='read-denied')check('read denial warns at startup',await f.page.locator('#storage-notice').isVisible());
  await f.page.locator('#start').click();await f.page.getByRole('button',{name:'Pedir dica',exact:true}).click();
  if(mode==='quota')check('quota denial warns after write',await f.page.locator('#storage-notice').isVisible());
  check(`${mode} remains interactive`,await f.page.locator('.choice').count(),3);
  await f.context.close();
 }
 f=await fixture({'devjourney.v3':'{"done":[0,1],"labDone":true}'});
 f.page.once('dialog',d=>d.dismiss());await f.page.locator('#reset').click();check('reset cancellation preserves XP',await f.page.locator('#xp').textContent(),'350');
 check('reset cancellation preserves stored data',await f.page.evaluate(()=>JSON.parse(localStorage.getItem('devjourney.v3')).done),[0,1]);
 f.page.once('dialog',d=>d.accept());await f.page.locator('#reset').click();check('explicit reset clears XP only in fixture',await f.page.locator('#xp').textContent(),'0');
 check('explicit reset persists empty progress',await f.page.evaluate(()=>JSON.parse(localStorage.getItem('devjourney.v3')).done),[]);
 await f.context.close();
 f=await fixture({'devjourney.v3':'{"done":[0]}'});await f.page.locator('#lab-open').click();
 for(const [i,text] of ['<svg onload=alert(1)>','cat ../../../../etc/passwd','cat __proto__','cat constructor','ls /etc','rm -rf /','node -e process.exit()','javascript:alert(1)','$(whoami)','cat README.md; ls'].entries()){
  await command(f.page,text);check(`terminal adversarial case ${i+1} no executable DOM`,await f.page.locator('#term-output img,#term-output svg,#term-output script').count(),0);
 }
 check('fictitious files remain unchanged after hostile commands',await f.page.evaluate(()=>FILES['/projetos/aurora/config/regras.txt'].startsWith('verificar_estoque=false')));
 for(let i=0;i<120;i++)await command(f.page,'status');
 check('command history capped at 100',await f.page.evaluate(()=>commandHistory.length),100);
 check('terminal output capped at 70 nodes',await f.page.locator('#term-output > *').count(),70);
 const cdp=await f.context.newCDPSession(f.page);await cdp.send('HeapProfiler.collectGarbage');
 const heapBefore=(await cdp.send('Runtime.getHeapUsage')).usedSize;
 for(let i=0;i<20;i++){await f.page.keyboard.press('Escape');await f.page.locator('#lab-open').click();}
 await cdp.send('HeapProfiler.collectGarbage');const heapAfter=(await cdp.send('Runtime.getHeapUsage')).usedSize;
 check('reopening lab resets transient history',await f.page.evaluate(()=>commandHistory.length),0);
 await f.page.screenshot({path:path.join(out,'terminal-stress.png'),fullPage:true});
 await f.context.close();
 for(const width of [320,390,768,1440]){
  f=await fixture({},'normal',{width,height:1000});
  await f.page.evaluate(()=>{for(const e of document.querySelectorAll('*')){const n=parseFloat(getComputedStyle(e).fontSize);e.dataset.auditFont=String(n);}for(const e of document.querySelectorAll('*'))e.style.fontSize=(Number(e.dataset.auditFont)*2)+'px';});
  await f.page.screenshot({path:path.join(out,`text-200-${width}.png`),fullPage:true});

  check(`200 percent text enlargement no page overflow ${width}`,await f.page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await f.page.screenshot({path:path.join(out,`text-200-${width}.png`),fullPage:true});
  await f.context.close();
 }
 check('all extra fixtures no JS or console errors',errors,[]);check('all extra fixtures no external request',external,[]);
 const result={passed:checks.length,checks,errors,external,browser:browserVersion,heapObservation:{before:heapBefore,after:heapAfter,iterations:20,note:'isolated-session diagnostic, not proof of absence of memory leaks'},textZoom:'CSS doubles each computed font size; not native browser zoom or Safari text zoom'};
 fs.writeFileSync(path.join(out,'audit-results.json'),JSON.stringify(result,null,2));console.log(JSON.stringify(result,null,2));await browser.close();
})().catch(async e=>{console.error(e);if(browser)await browser.close();process.exitCode=1;});

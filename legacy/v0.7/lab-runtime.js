/* DevJourney v0.7: worker descartável de execução educativa. NÃO é sandbox segura. */
"use strict";
const PY_BASE=new URL("./vendor/",self.location.href).href;
const SQL_BASE=PY_BASE;
let engine=null,ready=false,task=null;
const exercises={
 py1:{lang:"python",name:"calcular_desconto",cases:[[[100,10],90],[[50,0],50],[[200,25],150],[[80,100],0]]},
 py2:{lang:"python",name:"contar_pares",cases:[[[[1,2,3,4]],2],[[[]],0],[[[2,4,6]],3],[[[1,3,5]],0]]},
 sql1:{lang:"sql",setup:"CREATE TABLE pedidos(id INTEGER, cliente TEXT, total INTEGER);INSERT INTO pedidos VALUES(1,'Ana',120),(2,'Beto',40),(3,'Caio',220),(4,'Duda',100);",columns:["cliente","total"],rows:[["Duda",100],["Ana",120],["Caio",220]]},
 sql2:{lang:"sql",setup:"CREATE TABLE produtos(id INTEGER, nome TEXT, estoque INTEGER);INSERT INTO produtos VALUES(1,'Arroz',8),(2,'Feijao',0),(3,'Macarrao',2),(4,'Leite',0);",columns:["nome"],rows:[["Feijao"],["Leite"]]}
};
self.addEventListener("error",e=>{e.preventDefault()});self.addEventListener("unhandledrejection",e=>{e.preventDefault()});
self.onmessage=async event=>{
 const data=event.data||{};
 if(data.type==="init"){
  try{
   task=exercises[data.id];if(!task)throw Error("Exercício desconhecido");
   if(task.lang==="python"){
    importScripts(PY_BASE+"pyodide.js");
    engine=await loadPyodide({indexURL:PY_BASE,packageBaseUrl:PY_BASE,fullStdLib:false,stdout:()=>{},stderr:()=>{}});
   }else{
    importScripts(SQL_BASE+"sql-wasm.js");
    engine=await initSqlJs({locateFile:file=>SQL_BASE+file});
   }
   ready=true;self.postMessage({type:"ready"});
  }catch(e){self.postMessage({type:"failure",message:"Não foi possível carregar o interpretador local. Confira os arquivos vendor/ e use HTTP(S): "+String(e.message||e)})}
  return;
 }
 if(data.type!=="run"||!ready)return;
 try{
  const code=String(data.code||"");
  if(code.length>12000)throw Error("O código ultrapassa 12 mil caracteres.");
  let passed=0,issues=[],total=0;
  if(task.lang==="python"){
   engine.runPython(code);
   const fn=engine.globals.get(task.name);
   if(typeof fn!=="function")throw Error("Defina a função "+task.name+".");
   total=task.cases.length;
   for(let i=0;i<total;i++){
    const [args,expected]=task.cases[i];
    let got;
    try{got=fn(...args);if(Object.is(got,expected))passed++;else issues.push("Teste "+(i+1)+": esperado "+JSON.stringify(expected)+", recebido "+String(got))}
    catch(e){issues.push("Teste "+(i+1)+": "+String(e.message||e))}
   }
   if(typeof fn.destroy==="function")fn.destroy();
  }else{
   const scan=code.replace(/'([^']|'')*'/g,"''").replace(/"([^"]|"")*"/g,'""');if(!/^\s*select\s/i.test(code)||scan.trim().replace(/;\s*$/,"").includes(";"))throw Error("Nesta etapa use uma única consulta SELECT.");
   const db=new engine.Database();
   try{
    db.run(task.setup);
    const res=db.exec(code.trim());
    const result=res[0]||{columns:[],values:[]};
    total=task.rows.length+1;
    if(JSON.stringify(result.columns)===JSON.stringify(task.columns))passed++;
    else issues.push("Colunas esperadas: "+task.columns.join(", ")+".");
    for(let i=0;i<task.rows.length;i++){
     if(JSON.stringify(result.values[i])===JSON.stringify(task.rows[i]))passed++;
     else issues.push("Linha "+(i+1)+": esperado "+JSON.stringify(task.rows[i])+", recebido "+JSON.stringify(result.values[i]||null));
    }
    if(result.values.length!==task.rows.length)issues.push("Quantidade de linhas incorreta: "+result.values.length+" em vez de "+task.rows.length);
    if(result.values.length!==task.rows.length)passed=Math.min(passed,total-1);
   }finally{db.close()}
  }
  self.postMessage({type:"result",passed,total,issues});
 }catch(e){self.postMessage({type:"failure",message:String(e.message||e)})}
};

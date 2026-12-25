const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const AI=require("../ai.js"),baseline=require("../../tests/gist-fixtures.cjs");
class El{
  constructor(){this.children=[];this.textContent="";this.value="";this.hidden=false;this.disabled=false;this.onclick=null;}
  append(...nodes){this.children.push(...nodes);}
  replaceChildren(...nodes){this.children=nodes;}
  click(){return this.onclick?.();}
}
test("benchmark controller runs both models, renders 20 tasks and exports measured markdown (mock API)",async()=>{
  const ids={};const doc={getElementById:id=>ids[id]??=new El(),createElement:()=>new El()};
  let blob=null,count=0;
  const fakeFetch=async(_url,req)=>{
    count++;const prompt=JSON.parse(req.body).contents[0].parts[0].text;
    const t=baseline.find(x=>prompt.endsWith(x.text));assert.ok(t);
    const obj={summary:t.text,key_points:[{point:"First sentence",source_quote:t.text.slice(0,50)}]};
    return new Response("data: "+JSON.stringify({candidates:[{content:{parts:[{text:JSON.stringify(obj)}]},finishReason:"STOP"}],usageMetadata:{promptTokenCount:200,candidatesTokenCount:50}})+"\n\n");
  };
  const context={document:doc,CurioAI:{...AI,generate:options=>AI.generate({...options,fetcher:fakeFetch})},confirm:()=>true,Blob,URL:{createObjectURL:x=>{blob=x;return "blob:mock"},revokeObjectURL:()=>{}},setTimeout:()=>0,Date,console};
  vm.createContext(context);vm.runInContext(fs.readFileSync(require.resolve("../benchmark.js"),"utf8"),context);
  await ids.run.click();assert.match(ids.status.textContent,/Add a public passage/);
  for(const t of baseline){doc.getElementById('passage').value=t.text;doc.getElementById('terms').value=t.text.slice(0,10);doc.getElementById('length').value=t.length;await ids.addTask.click();}
  assert.equal(ids.summary.children.length,2);assert.equal(ids.baseline.children.length,10);
  doc.getElementById("key").value="mock";await ids.run.click();
  assert.equal(count,20);assert.equal(ids.tasks.children.length,20);assert.equal(ids.progress.value,20);assert.equal(ids.export.disabled,false);
  ids.export.click();const markdown=await blob.text();
  assert.match(markdown,/\| Gemini 3\.1 Flash-Lite \| 10\/10 \| 100% \| 100% \/ 100%/);
  assert.match(markdown,/\| Gemini 3\.5 Flash-Lite \| 10\/10 \| 100% \| 100% \/ 100%/);
});

test("quick live check is separate; selected pair only, duplicate selection blocked, partial export labeled",async()=>{
  const ids={}; const doc={getElementById:id=>ids[id]??=new El(),createElement:()=>new El()};
  const calls=[];let blob=null,stopAfterFirst=false;
  const context={document:doc,CurioAI:{...AI,generate:async o=>{
    calls.push({model:o.model,timeout:o.timeoutMs});
    if(stopAfterFirst)ids.stop.click();
    return {model:o.model,success:true,data:{summary:o.text,key_points:[]},firstValid:true,finalValid:true,attempts:[{firstMs:10}],ms:12,cost:.001};
  }},confirm:()=>true,Blob,URL:{createObjectURL:x=>{blob=x;return "blob:mock"},revokeObjectURL:()=>{}},setTimeout:()=>0,Date,console};
  vm.createContext(context);vm.runInContext(fs.readFileSync(require.resolve("../benchmark.js"),"utf8"),context);
  await ids.run.click();assert.match(ids.status.textContent,/Add a public passage/);
  for(const t of baseline){doc.getElementById('passage').value=t.text;doc.getElementById('terms').value=t.text.slice(0,10);doc.getElementById('length').value=t.length;await ids.addTask.click();}
  doc.getElementById("key").value="mock";doc.getElementById("export").disabled=true;ids.modelA.value="gemini-3.8-flash";ids.modelB.value="gemini-3.8-flash";
  await ids.run.click();assert.equal(calls.length,0);assert.match(ids.status.textContent,/different/);
  ids.modelB.value="gemini-3.1-flash-lite";
  await ids.preflight.click();assert.equal(calls.length,2);assert.equal(calls[0].timeout,45000);
  assert.match(ids.preflightResult.textContent,/Both passed/);assert.equal(ids.export.disabled,true);
  stopAfterFirst=true;await ids.run.click();assert.equal(calls.length,3);assert.equal(calls[2].model,"gemini-3.8-flash");
  ids.export.click();const md=await blob.text();assert.match(md,/Partial/);assert.match(md,/Gemini 3.8 Flash/);assert.doesNotMatch(md,/Gemini 3.6 Flash/);
});

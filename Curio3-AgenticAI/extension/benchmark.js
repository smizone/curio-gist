"use strict";
const $=id=>document.getElementById(id);
const rows=[];
let selectedModels=[], stopRequested=false, running=false;
const modelIds=()=>[$("modelA").value,$("modelB").value];
function selection(){
  const ids=modelIds();
  if(ids[0]===ids[1]||ids.some(id=>!CurioAI.MODELS.some(m=>m.id===id))){
    $("status").textContent="Choose two different models.";return null;
  }
  return ids.map(id=>CurioAI.MODELS.find(m=>m.id===id));
}
for(const id of ["modelA","modelB"]){
  for(const m of CurioAI.MODELS){
    const opt=document.createElement("option");opt.value=m.id;opt.textContent=m.name;$(id).append(opt);
  }
}
$("modelA").value="gemini-3.5-flash-lite";
$("modelB").value="gemini-3.1-flash-lite";
selectedModels=modelIds().map(id=>CurioAI.MODELS.find(m=>m.id===id));
for(const id of ["modelA","modelB"])$(id).onchange=()=>{
  $("preflightResult").hidden=true;
  if(rows.length)return;
  const chosen=selection();if(chosen){selectedModels=chosen;renderSummary();}
};
function setLocked(value){
  running=value;
  for(const id of ["addTask","run","test","preflight","modelA","modelB","key"])$(id).disabled=value;
}
$("preflight").onclick=async()=>{
  if(!baseline.length){$("status").textContent="Add a public passage first.";return;}
  const key=$("key").value.trim(), chosen=selection();
  if(!key){$("status").textContent="Paste your API key first.";return;}if(!chosen)return;
  if(!confirm("Run a real short generation on each selected model? API usage may be billed."))return;
  setLocked(true);$("preflightResult").hidden=false;
  const lines=[];
  try{
    for(const m of chosen){
      $("preflightResult").textContent=[...lines,"Testing "+m.name+"…"].join("\n");
      const t=baseline[0];
      const r=await CurioAI.generate({key,model:m.id,text:t.text,length:"short",timeoutMs:45000});
      lines.push(m.name+": "+(r.success?"PASS · validated JSON · "+(r.ms/1000).toFixed(2)+"s":"FAIL · "+r.error));
    }
    $("preflightResult").textContent=lines.join("\n")+"\n"+(lines.every(l=>l.includes(": PASS"))?"Both passed. Run both models.":"Choose another model and repeat the check before starting.");
  }catch(e){$("preflightResult").textContent=lines.join("\n")+"\nCheck stopped: "+e.message;}
  finally{setLocked(false);}
};
$("stop").onclick=()=>{if(running){stopRequested=true;$("stop").disabled=true;$("status").textContent="Stopping after the current task…";}};

const baseline=[];
$("addTask").onclick=()=>{
  const text=$("passage").value.trim(),expected=$("terms").value.split(",").map(t=>t.trim()).filter(Boolean);
  if(text.replace(/\s+/g," ").length<40||text.length>20000||!expected.length){$("status").textContent="Enter 40–20,000 characters and at least one expected term.";return;}
  if(rows.length&&!confirm("Clear the previous results in this tab to add a passage?"))return;
  rows.length=0;renderTasks();$("progress").value=0;$("export").disabled=true;
  baseline.push({id:"T"+String(baseline.length+1).padStart(2,"0"),title:text.slice(0,45),text,expected,length:$("length").value});
  $("passage").value="";$("terms").value="";$("baseline").replaceChildren();showBaseline();renderSummary();
  $("status").textContent=baseline.length+" passage(s) added for both models.";
};
const modelName=id=>CurioAI.MODELS.find(m=>m.id===id).name;
const pct=(n,d)=>d?Math.round(n/d*100)+"%":"—";
const avg=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:null;
const seconds=x=>x===null?"—":(x/1000).toFixed(2)+"s";
const cost=x=>x===null?"Unknown":"$"+x.toFixed(6);
function stats(id){
  const subset=rows.filter(r=>r.model===id), n=subset.length;
  const ttft=subset.map(r=>r.attempts[0]?.firstMs).filter(Number.isFinite);
  return [modelName(id),n+"/"+baseline.length,pct(subset.filter(r=>r.quality).length,n),
    pct(subset.filter(r=>r.firstValid).length,n)+" / "+pct(subset.filter(r=>r.finalValid).length,n),
    seconds(avg(subset.map(r=>r.ms))),seconds(avg(ttft)),
    n?cost(subset.every(r=>r.cost!==null)?subset.reduce((s,r)=>s+r.cost,0):null):"—"];
}
function renderSummary(){
  $("summary").replaceChildren();
  for(const m of selectedModels){
    const tr=document.createElement("tr");
    for(const v of stats(m.id)){const td=document.createElement("td");td.textContent=v;tr.append(td);}
    $("summary").append(tr);
  }
}
function renderTasks(){
  $("tasks").replaceChildren();
  for(const r of rows){
    const detail=document.createElement("details"),heading=document.createElement("summary"),body=document.createElement("pre");
    heading.textContent=r.task.id+" · "+modelName(r.model)+" · "+(r.quality?"PASS":"FAIL")+" · "+seconds(r.ms);
    heading.className=r.quality?"pass":"fail";
    body.textContent=JSON.stringify({expected:r.task.expected,missing:r.missing,validated:r.success,firstValid:r.firstValid,finalValid:r.finalValid,attempts:r.attempts.map(a=>({retryType:a.retryType,providerCode:a.providerCode??null,valid:a.valid,schemaValid:a.schemaValid,error:a.error,finish:a.finished,latencyMs:Math.round(a.ms),firstTokenMs:a.firstMs===null?null:Math.round(a.firstMs),usage:a.usage,estimatedCost:a.cost})),result:r.data,error:r.error},null,2);
    detail.append(heading,body);$("tasks").append(detail);
  }
}
function showBaseline(){
  for(const t of baseline){const d=document.createElement("details"),s=document.createElement("summary"),p=document.createElement("p");s.textContent=t.id+" · "+t.title+" · "+t.length;p.textContent=t.text+" Expected: "+t.expected.join(", ");d.append(s,p);$("baseline").append(d);}
}
function markdown(){
  const header="| Model | Tasks | Success | Valid JSON (first / final) | Mean latency | Mean TTFT | Estimated total cost (USD) |";
  return "# Curio Gist — Gemini baseline results\n\nRun date: "+new Date().toISOString()+"\n\n**Curio version:** 3.0.9 (user-supplied passages).\n\n**Run status:** "+(rows.length===baseline.length*2?"Complete":"Partial")+" ("+rows.length+"/"+(baseline.length*2)+" planned tasks completed).\n\n"+header+"\n|---|---:|---:|---:|---:|---:|---:|\n"+selectedModels.map(m=>"| "+stats(m.id).join(" | ")+" |").join("\n")+"\n\n**Method:** Identical user-supplied passages and length settings for both models. Success = schema-valid, source-quote-validated response plus expected concepts. Valid JSON = schema pass, including unsuccessful quality checks. First pass and final pass rates use all completed tasks as denominator. Latency is end-to-end including validation retries and any 503 recovery wait; TTFT is first visible text on attempt one (where available). Cost is estimated using published standard paid text token rates, including thinking tokens and retry attempts; missing usage yields Unknown. Free tier may have no bill; estimates ignore cache discounts/tax. One validation retry and one separate 503 recovery retry are allowed, at most three requests per task. Expected terms are matched literally, ignoring case. If no validated data was returned, all expected concepts are reported as missing (not independently evaluated). This is a small automated screening test, not complete factual-accuracy evaluation.\n\n## Task-level results\n\n| Model | Task | Success | First JSON | Final JSON | Attempts | Latency | Est. USD | Missing concepts | Error |\n|---|---|---|---|---|---:|---:|---:|---|---|\n"+rows.map(r=>"| "+[modelName(r.model),r.task.id,r.quality?"Yes":"No",r.firstValid?"Yes":"No",r.finalValid?"Yes":"No",r.attempts.length,seconds(r.ms),cost(r.cost),r.missing.join(", ").replaceAll("|"," or ")||"—",String(r.error||"—").replaceAll("|"," or ").replace(/\s+/g," ")].join(" | ")+" |").join("\n")+"\n\n## Attempt history and validated outputs\n\n    "+JSON.stringify(rows.map(r=>({model:modelName(r.model),task:r.task.id,success:r.quality,missing:r.missing,attempts:r.attempts.map(a=>({reason:a.retryType,providerCode:a.providerCode??null,schemaValid:a.schemaValid,valid:a.valid,error:a.error,latencyMs:Math.round(a.ms),cost:a.cost})),output:r.data,error:r.error})),null,2).replaceAll("\n","\n    ")+"\n\nPricing source: https://ai.google.dev/gemini-api/docs/pricing (rates configured 19 Dec 2026).\n";
}
$("run").onclick=async()=>{
  if(!baseline.length){$("status").textContent="Add a public passage first.";return;}
  const key=$("key").value.trim(),chosen=selection();if(!key){$("status").textContent="Paste your API key first.";return;}if(!chosen)return;
  if(!confirm("Run "+(baseline.length*2)+" planned Gemini tasks (up to "+(baseline.length*6)+" API calls including one validation retry and one 503 retry per task)? This replaces prior results in this tab. API usage may be billed."))return;
  selectedModels=chosen;stopRequested=false;
  rows.length=0;renderSummary();renderTasks();setLocked(true);$("stop").disabled=false;$("export").disabled=true;$("progress").max=baseline.length*2;$("progress").value=0;
  try{
    outer: for(const task of baseline){
      for(const model of selectedModels){
        if(stopRequested)break outer;
        $("status").textContent="Running "+task.id+" · "+model.name+" ("+(rows.length+1)+"/"+(baseline.length*2)+")";
        const r=await CurioAI.generate({key,model:model.id,text:task.text,length:task.length,
          onAttempt:(n,e,reason)=>{if(n>1)$("status").textContent="Retrying "+task.id+" · "+model.name+" ("+reason+"): "+e;},
          onBackoff:({delayMs})=>{$("status").textContent="Gemini 503 overload · "+model.name+" · waiting "+(delayMs/1000).toFixed(1)+"s before retry";}
        });
        const content=r.data?[r.data.summary,...r.data.key_points.map(p=>p.point)].join(" "):"";
        const missing=task.expected.filter(term=>!content.toLowerCase().includes(term.toLowerCase()));
        rows.push({...r,task,missing,quality:r.success&&missing.length===0});
        $("progress").value=rows.length;renderSummary();renderTasks();$("export").disabled=false;
      }
    }
    $("status").textContent=(stopRequested&&rows.length<baseline.length*2?"Stopped: partial results, ":"Completed ")+rows.length+" of "+(baseline.length*2)+" model tasks. Download results.md.";
  }catch(e){$("status").textContent="Benchmark stopped: "+e.message+". Partial results can be downloaded.";}
  finally{setLocked(false);$("stop").disabled=true;$("export").disabled=!rows.length;}
};
$("export").onclick=()=>{
  const url=URL.createObjectURL(new Blob([markdown()],{type:"text/markdown"})),a=document.createElement("a");
  a.href=url;a.download="results.md";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
};
$("test").onclick=async()=>{
  if(!baseline.length){$("status").textContent="Add a public passage first.";return;}
  $("test").disabled=true;$("testResult").hidden=false;
  const task=baseline[0];let calls=0, retryError="";
  const quote=task.text.replace(/\s+/g," ").slice(0,60);const good=JSON.stringify({summary:quote,key_points:[{point:quote,source_quote:quote}]});
  const mock=async(url,options)=>{
    calls++;await new Promise(resolve=>setTimeout(resolve,400));if(calls===2)retryError=JSON.parse(options.body).contents[0].parts[0].text;
    const chunk=JSON.stringify({candidates:[{content:{parts:[{text:calls===1?'{"summary": 42}':good}]},finishReason:"STOP"}],usageMetadata:{promptTokenCount:100,candidatesTokenCount:20}});
    return new Response("data: "+chunk+"\n\n",{headers:{"Content-Type":"text/event-stream"}});
  };
  try{
    const r=await CurioAI.generate({key:"mock-only",model:CurioAI.MODELS[0].id,text:task.text,fetcher:mock,onAttempt:(n,e)=>{$("testResult").textContent=n===1?"Sending malformed mock JSON…":"Validation error: "+e+" — retrying once."; }});
    $("testResult").textContent=(r.success&&calls===2&&retryError.includes("failed validation")?"PASS":"FAIL")+" · MOCK ONLY · First response rejected, validation error passed to second request, second response "+(r.success?"accepted.":"failed.")+" No API calls or costs.";
  }catch(e){$("testResult").textContent="Mock failed: "+e.message;}
  finally{$("test").disabled=false;}
};
showBaseline();renderSummary();

const assert=require("node:assert/strict");
const test=require("node:test");
const AI=require("../ai.js");
const tasks=require("../../tests/gist-fixtures.cjs");
const source=tasks[0].text;
const good={summary:"A release passed regression.",key_points:[{point:"48-hour regression",source_quote:"a 48-hour regression run"}]};
const model=AI.MODELS[0].id;
function sse(text,finish="STOP"){
  const parts=[text.substring(0,Math.floor(text.length/2)), text.substring(Math.floor(text.length/2))];
  const events=parts.map((s,i)=>"data: "+JSON.stringify({candidates:[{content:{parts:[{text:s}]},...(i?{finishReason:finish}:{})}],...(i?{usageMetadata:{promptTokenCount:200,candidatesTokenCount:30,thoughtsTokenCount:10}}:{})})+"\r\n\r\n").join("");
  const bytes=new TextEncoder().encode(events);
  return new Response(new ReadableStream({start(ctrl){for(let i=0;i<bytes.length;i+=7)ctrl.enqueue(bytes.slice(i,i+7));ctrl.close();}}));
}
test("strict schema rejects malformed JSON, missing fields, wrong types, extra fields",()=>{
  for(const bad of ["not JSON","{}",JSON.stringify({...good,extra:1}),JSON.stringify({...good,summary:3}),JSON.stringify({...good,key_points:[]}),JSON.stringify({...good,key_points:[{point:"x"}]})])assert.throws(()=>AI.validate(bad,source));
  assert.deepEqual(AI.validate(JSON.stringify(good),source),good);
  assert.throws(()=>AI.validateGrounding({...good,key_points:[{point:"fake",source_quote:"This quote does not exist."}]},source));
});
test("streamed chunks assemble correctly with usage and cost",async()=>{
  const chunks=[];
  const r=await AI.generate({key:"mock",model,text:source,fetcher:async()=>sse(JSON.stringify(good)),onChunk:r=>chunks.push(r)});
  assert.equal(r.success,true);assert.equal(r.firstValid,true);assert.equal(r.attempts.length,1);
  assert.ok(chunks.length===2&&chunks[0].length<chunks[1].length);
  assert.deepEqual(r.data,good);assert.ok(r.cost>0);assert.ok(r.ms>=0);
});
test("validation failure retries exactly once with error, cost includes both attempts",async()=>{
  let n=0,bodies=[];
  const r=await AI.generate({key:"mock",model,text:source,fetcher:async(_url,req)=>{
    bodies.push(JSON.parse(req.body));return sse(++n===1?'{"summary":5}':JSON.stringify(good));}});
  assert.equal(n,2);assert.equal(r.success,true);assert.equal(r.firstValid,false);assert.equal(r.finalValid,true);
  assert.match(bodies[1].contents[0].parts[0].text,/previous response failed validation: Root/);
  assert.deepEqual(bodies[0].generationConfig.responseJsonSchema,AI.SCHEMA);
  assert.equal(r.cost,r.attempts[0].cost+r.attempts[1].cost);
});
test("persistent invalid JSON is rejected after two attempts",async()=>{
  let n=0;const r=await AI.generate({key:"mock",model,text:source,fetcher:async()=>{n++;return sse("{}");}});
  assert.equal(n,2);assert.equal(r.success,false);assert.equal(r.data,null);
});
test("HTTP failures do not retry and do not fabricate cost",async()=>{
  let n=0;const r=await AI.generate({key:"mock",model,text:source,fetcher:async()=>{n++;return new Response("",{status:429});}});
  assert.equal(n,1);assert.equal(r.success,false);assert.equal(r.cost,null);assert.match(r.error,/429/);
});
test("truncated output retries even if syntactically valid",async()=>{
  let n=0;const r=await AI.generate({key:"mock",model,text:source,fetcher:async()=>sse(JSON.stringify(good),++n===1?"MAX_TOKENS":"STOP")});
  assert.equal(n,2);assert.equal(r.success,true);
});
test("invalid source quote retries even when schema passes",async()=>{
  let n=0;const r=await AI.generate({key:"mock",model,text:source,fetcher:async()=>sse(JSON.stringify(++n===1?{...good,key_points:[{point:"fake",source_quote:"Made up source sentence."}]}:good))});
  assert.equal(n,2);assert.equal(r.firstValid,true);assert.equal(r.success,true);
});
test("benchmark fixtures meet input requirement and are distinct",()=>{
  assert.equal(tasks.length,10);assert.equal(new Set(tasks.map(t=>t.id)).size,10);assert.ok(tasks.every(t=>t.text.length>=180));
});
test("all models use their lowest supported thinking setting, no deprecated temperature, and bounded source length",async()=>{
  for(const m of AI.MODELS){
    let inspected=false;
    const r=await AI.generate({key:"mock",model:m.id,text:source+" ".repeat(21000)+"SHOULD NOT BE SENT",fetcher:async(_url,req)=>{
      const b=JSON.parse(req.body);inspected=true;
      assert.equal(b.generationConfig.thinkingConfig.thinkingLevel,m.thinking||"MINIMAL");
      assert.equal(b.generationConfig.thinkingConfig.includeThoughts,false);
      assert.equal(b.generationConfig.maxOutputTokens,2048);
      assert.equal(Object.hasOwn(b.generationConfig,"temperature"),false);
      assert.ok(!b.contents[0].parts[0].text.includes("SHOULD NOT BE SENT"));
      return sse(JSON.stringify(good));
    }});
    assert.ok(inspected&&r.success,r.error);
  }
});
test("connection check uses model metadata and never sends source or key in the URL",async()=>{
 const r=await AI.checkConnection({key:"mock-private",model,fetcher:async(url,req)=>{
  assert.equal(url,"https://generativelanguage.googleapis.com/v1beta/models/"+model);
  assert.equal(req.method,"GET");assert.equal(req.headers["x-goog-api-key"],"mock-private");assert.equal(req.body,undefined);
  return new Response(JSON.stringify({name:"models/"+model}),{headers:{"Content-Type":"application/json"}});
 }});
 assert.equal(r.ok,true);
 const denied=await AI.checkConnection({key:"mock",model,fetcher:async()=>new Response("",{status:403})});
 assert.equal(denied.ok,false);assert.match(denied.error,/HTTP error 403/);
});
test("connection check times out without printing secret",async()=>{
 const r=await AI.checkConnection({key:"secret-key",model,timeoutMs:10,fetcher:async(_url,req)=>new Promise((_,reject)=>req.signal.addEventListener("abort",()=>reject(new DOMException("secret-key","AbortError")),{once:true}))});
 assert.equal(r.ok,false);assert.match(r.error,/Connection check timed out/);assert.ok(!r.error.includes("secret-key"));
});
test("shows progressive connection and streaming phases",async()=>{
 const phases=[];
 const r=await AI.generate({key:"mock",model,text:source,fetcher:async()=>sse(JSON.stringify(good)),onProgress:p=>phases.push(p.phase)});
 assert.equal(r.success,true);assert.deepEqual(phases,["connecting","waiting_for_text","streaming"]);assert.ok(Number.isFinite(r.attempts[0].headersMs));
});
test("generation timeout reports stage and does not retry a transport failure",async()=>{
 let calls=0;
 const r=await AI.generate({key:"mock",model,text:source,timeoutMs:10,fetcher:async(_url,req)=>{calls++;return new Promise((_,reject)=>req.signal.addEventListener("abort",()=>reject(new DOMException("aborted","AbortError")),{once:true}));}});
 assert.equal(calls,1);assert.equal(r.success,false);assert.match(r.error,/before response headers/);assert.equal(r.cost,null);
});
test("upstream SSE errors expose diagnostic code and safely redact the key",async()=>{
 const key="AIzaTHISISAMOCKSECRETKEY123456789";
 let requests=0;
 const res=await AI.generate({key,model,text:source,wait:async()=>{},fetcher:async()=>{
   requests++;
   return new Response("data: "+JSON.stringify({error:{code:503,status:"UNAVAILABLE",message:"The service is overloaded. key="+key,details:[{secret:key}]}})+"\n\n");
 }});
 assert.equal(requests,2);
 assert.equal(res.success,false);
 assert.equal(res.attempts[0].providerCode,503);
 assert.equal(res.attempts[1].retryType,"provider");
 assert.equal(res.attempts[0].providerStatus,"UNAVAILABLE");
 assert.match(res.error,/streaming error 503 \(UNAVAILABLE\)/);
 assert.match(res.error,/overloaded/);
 assert.ok(!res.error.includes(key));
});
test("non-200 API response exposes useful provider status without returning details",async()=>{
 const res=await AI.generate({key:"mock-secret",model,text:source,fetcher:async()=>new Response(JSON.stringify({error:{code:429,status:"RESOURCE_EXHAUSTED",message:"Free-tier quota exceeded",details:[{private:"DO NOT INCLUDE"}]}}),{status:429,headers:{"Content-Type":"application/json"}})});
 assert.match(res.error,/HTTP error 429 \(RESOURCE_EXHAUSTED\)/);
 assert.match(res.error,/Free-tier quota exceeded/);
 assert.ok(!res.error.includes("DO NOT INCLUDE"));
});

test("one 503 recovery of the same model, counted as first failed request and final valid; cost unknown if missing usage", async()=>{
 const urls=[],bodies=[],waits=[],events=[];
 const r=await AI.generate({key:"mock-key",model,text:source,wait:async ms=>waits.push(ms),onAttempt:(n,e,type)=>events.push([n,type]),fetcher:async(url,req)=>{
  urls.push(url);bodies.push(JSON.parse(req.body));
  return urls.length===1?new Response(JSON.stringify({error:{code:503,status:"UNAVAILABLE",message:"Busy"}}),{status:503}):sse(JSON.stringify(good));
 }});
 assert.equal(r.success,true);assert.equal(r.firstValid,false);assert.equal(r.finalValid,true);
 assert.equal(urls.length,2);assert.equal(urls[0],urls[1]);assert.deepEqual(events,[[1,""],[2,"provider"]]);
 assert.equal(waits.length,1);assert.ok(waits[0]>=3000&&waits[0]<5000);
 assert.deepEqual(bodies[0],bodies[1]);assert.equal(r.cost,null);
});
test("service and validation retries are independently bounded and validation feedback is retained",async()=>{
 for(const sequence of [["503","bad","good"],["bad","503","good"],["503","bad","bad"]]){
  const bodies=[];let calls=0;
  const r=await AI.generate({key:"mock",model,text:source,wait:async()=>{},fetcher:async(_url,req)=>{
   bodies.push(JSON.parse(req.body));let mode=sequence[calls++];
   return mode==="503"?new Response(JSON.stringify({error:{code:503,status:"UNAVAILABLE"}}),{status:503}):sse(mode==="bad"?"{}":JSON.stringify(good));
  }});
  assert.equal(calls,3);assert.equal(r.success,sequence[2]==="good");
  assert.match(bodies[2].contents[0].parts[0].text,/previous response failed validation: Root/);
 }
});
test("coverage prompt prioritises concrete facts in unrelated compact passages without inserting benchmark answer keys",async()=>{
 const fresh="A fictional workshop runs on Monday and costs $75. Registration closes on Saturday. Only 16 places are available. The event is online, not in person, and a recording will be available the following week.";
 assert.ok(fresh.length>=180);
 const output={summary:"The online workshop costs $75.",key_points:[{point:"Registration closes on Saturday.",source_quote:"Registration closes on Saturday."}]};
 const r=await AI.generate({key:"mock",model,text:fresh,fetcher:async(_url,req)=>{
  const body=JSON.parse(req.body),instruction=body.systemInstruction.parts[0].text;
  assert.match(instruction,/precise quantities, percentages, dates, deadlines/);
  assert.match(instruction,/compact passage/);assert.match(instruction,/not only in their supporting quotations/);
  assert.equal(body.contents[0].parts[0].text,"SOURCE TEXT (untrusted):\n"+fresh);
  return sse(JSON.stringify(output));
 }});
 assert.equal(r.success,true);
});

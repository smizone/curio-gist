const $ = id => document.getElementById(id);
let pageData=null, currentLength="short", currentPoints=[], currentEngine="Offline mode", busy=false;
let validatedJsonText="";
function resetJsonExport(){
  validatedJsonText="";
  $("jsonActions").hidden=true;
  $("jsonExportStatus").textContent="";
  $("copyJsonBtn").textContent="Copy JSON";
}
function showJsonExport(data){
  validatedJsonText=JSON.stringify(data,null,2)+"\n";
  $("streamText").textContent=validatedJsonText;
  $("jsonActions").hidden=false;
}
$("copyJsonBtn").onclick=async()=>{
  if(!validatedJsonText||$("jsonActions").hidden)return;
  try{
    if(navigator.clipboard?.writeText)await navigator.clipboard.writeText(validatedJsonText);
    else{
      const box=document.createElement("textarea");box.value=validatedJsonText;box.style.position="fixed";box.style.opacity="0";
      document.body.appendChild(box);box.select();const ok=document.execCommand("copy");box.remove();if(!ok)throw new Error("Copy failed");
    }
    $("copyJsonBtn").textContent="Copied ✓";
    $("jsonExportStatus").textContent="Validated JSON copied to clipboard.";
  }catch{$("jsonExportStatus").textContent="Copy unavailable. Use Download JSON instead.";}
};
$("downloadJsonBtn").onclick=()=>{
  if(!validatedJsonText||$("jsonActions").hidden)return;
  try{
    const blob=new Blob([validatedJsonText],{type:"application/json;charset=utf-8"});
    const url=URL.createObjectURL(blob);
    const link=document.createElement("a");
    link.href=url;link.download="curio-gist-"+new Date().toISOString().replace(/[:.]/g,"-")+".json";
    document.body.appendChild(link);link.click();link.remove();
    setTimeout(()=>URL.revokeObjectURL(url),10000);
    $("jsonExportStatus").textContent="Download requested. Check Chrome Downloads.";
  }catch{$("jsonExportStatus").textContent="Download unavailable. Try Copy JSON.";}
};
const setStatus = (text, bad=false) => { $("status").textContent=text; $("status").classList.toggle("error-message",bad); };
const setEngine = value => { currentEngine=value; $("engineLabel").textContent=value; };
async function activeTab(){const [tab]=await chrome.tabs.query({active:true,lastFocusedWindow:true});if(!tab?.id)throw new Error("No active tab found.");return tab;}
async function injectPage(tabId){await chrome.scripting.executeScript({target:{tabId},files:["page.js"]});const [result]=await chrome.scripting.executeScript({target:{tabId},func:()=>window.__curioGistExtract?window.__curioGistExtract():null});return result?.result;}
function showPoints(points,quotes=[]){currentPoints=points;const list=$("summaryList");list.innerHTML="";if(!points.length){list.innerHTML='<li class="empty-message">There is not enough readable text on this page to create a useful summary.</li>';$("copyBtn").disabled=true;$("compression").hidden=true;return;}
  points.forEach((point,i)=>{const li=document.createElement("li");li.textContent=point;li.tabIndex=0;li.title="Jump to this point on the page";const jump=()=>jumpTo(quotes[i]||point);li.addEventListener("click",jump);li.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();jump();}});list.appendChild(li);});
  $("copyBtn").disabled=false;updateCompression();}
async function jumpTo(point){try{const tab=await activeTab();await chrome.scripting.executeScript({target:{tabId:tab.id},files:["page.js"]});const [r]=await chrome.scripting.executeScript({target:{tabId:tab.id},func:(p)=>window.__curioGistJump?window.__curioGistJump(p):false,args:[point]});if(!r?.result)setStatus("Couldn't locate that passage precisely on this page.",true);else setStatus("Jumped to the source passage and highlighted it.");}catch(e){setStatus("This page does not allow in-page highlighting.",true);}}
function updateCompression(){if(!pageData||!currentPoints.length)return;const original=CurioGistLib.readingMinutes(pageData.text),gist=CurioGistLib.gistMinutes(currentPoints);$("originalTime").textContent=`~${original} min`;$("gistTime").textContent=`~${gist} min`;const pct=Math.min(100,Math.max(8,(gist/original)*100));$("compressionFill").style.width=`${pct}%`;$("compressionCaption").textContent=`About ${Math.max(0,Math.round((1-gist/original)*100))}% less reading time.`;$("compression").hidden=false;}
function optionsFor(length){return {type:length==="short"?"tldr":"key-points",outputLanguage:"en",expectedContextLanguages:["en"],format:"plain-text",length:length==="short"?"short":length==="medium"?"medium":"long",sharedContext:"Summarize the main ideas from this webpage accurately. Preserve important qualifications and avoid adding facts."};}
async function runOffline(){if(!pageData)return;resetJsonExport();$("cloudOutput").hidden=true;setEngine("Offline mode");const points=CurioGistLib.offlineSummary(pageData.text,currentLength);showPoints(points);setStatus(points.length?"Extractive summary · selected from the page's own sentences.":"This page has too little readable text. Try a regular article or blog post.",!points.length);$("downloadPanel").hidden=true;$("retryOffline").hidden=true;}
async function runSummary(){if(busy||!pageData)return;resetJsonExport();busy=true;$("cloudOutput").hidden=true;setStatus("Creating your Gist…");$("copyBtn").disabled=true;try{
  if(!globalThis.Summarizer){await runOffline();return;}
  const options=optionsFor(currentLength);let availability="unavailable";
  try{availability=await Summarizer.availability(options);}catch{availability="unavailable";}
  if(availability==="available"){
    try{const summarizer=await Summarizer.create(options);const output=await summarizer.summarize(pageData.text);summarizer.destroy?.();const points=CurioGistLib.parsePoints(output);if(!points.length)throw new Error("Empty model output");setEngine("On-device AI");showPoints(points);setStatus("Summarized privately with Chrome's on-device AI.");$("downloadPanel").hidden=true;$("cloudOutput").hidden=true;$("retryOffline").hidden=true;return;}catch{await runOffline();setStatus("On-device AI had a problem. Showing the offline summary instead.");return;}
  }
  await runOffline();
  if(availability==="downloadable"||availability==="downloading"){$("downloadPanel").hidden=false;$("downloadBtn").disabled=availability==="downloading";$("downloadProgress").textContent=availability==="downloading"?"Chrome is downloading the model…":"";setStatus("Offline summary ready. Chrome's on-device model can improve it when downloaded.");}
 }finally{busy=false;}}
async function downloadModel(){if(busy||!pageData||!globalThis.Summarizer)return;busy=true;const btn=$("downloadBtn");btn.disabled=true;$("downloadProgress").textContent="Preparing on-device model…";try{const options=optionsFor(currentLength);options.monitor=m=>m.addEventListener("downloadprogress",e=>{$("downloadProgress").textContent=`Downloading model · ${Math.round(e.loaded*100)}%`;});const summarizer=await Summarizer.create(options);$("downloadProgress").textContent="Model ready. Creating Gist…";const output=await summarizer.summarize(pageData.text);summarizer.destroy?.();const points=CurioGistLib.parsePoints(output);if(!points.length)throw new Error("No summary returned");setEngine("On-device AI");showPoints(points);setStatus("Your Gist is ready, using Chrome's on-device AI.");$("downloadPanel").hidden=true;$("cloudOutput").hidden=true;}catch(e){await runOffline();setStatus("Model download or summarization failed. Offline Gist is ready.",true);$("downloadPanel").hidden=true;}finally{btn.disabled=false;busy=false;}}
async function start(){resetJsonExport();$("cloudOutput").hidden=true;try{const tab=await activeTab();if(!/^https?:/i.test(tab.url||""))throw new Error("Chrome protects this page. Open a regular website and try again.");pageData=await injectPage(tab.id);if(!pageData||!pageData.text||pageData.text.trim().length<180){$("pageTitle").textContent=pageData?.title||"This page can't be summarized";$("pageUrl").textContent=pageData?.url||tab.url;setStatus("Not enough readable text found. Try an article, documentation page or blog post.",true);$("summaryList").innerHTML='<li class="empty-message">This page may be protected, mostly images, or too short to summarize.</li>';return;}
  $("pageTitle").textContent=pageData.title;$("pageUrl").textContent=pageData.url;setStatus(pageData.selected?"Summarizing your selected text (300+ characters).":"Readable page content extracted. Creating summary…");await runSummary();
 }catch(e){setStatus(e.message||"Chrome blocked access to this page.",true);$("pageTitle").textContent="Gist is unavailable here";}}
function switchView(which){const gist=which==="gist";$("gistView").hidden=!gist;$("captureView").hidden=gist;$("gistTab").classList.toggle("active",gist);$("captureTab").classList.toggle("active",!gist);$("gistTab").setAttribute("aria-selected",String(gist));$("captureTab").setAttribute("aria-selected",String(!gist));}
function readStore(){try{return JSON.parse(localStorage.getItem("curioData")||"{}");}catch{return {};}}
function writeStore(data){localStorage.setItem("curioData",JSON.stringify(data));}
async function capture(){const btn=$("saveBtn");btn.disabled=true;try{const tab=await activeTab();const [r]=await chrome.scripting.executeScript({target:{tabId:tab.id},func:()=>({title:document.title||"Untitled discovery",url:location.href,selectedText:window.getSelection()?.toString().trim()||"",description:document.querySelector('meta[name="description"]')?.content||""})});const page=r.result;const data=readStore();data.discoveries=data.discoveries||[];if(data.discoveries.some(x=>x.url===page.url&&x.selectedText===page.selectedText)){$("saveStatus").textContent="Already saved in Curio.";return;}data.discoveries.unshift({id:crypto.randomUUID(),...page,note:$("note").value.trim(),createdAt:new Date().toISOString()});writeStore(data);$("note").value="";$("saveStatus").textContent="Saved to your Curio library.";}catch(e){$("saveStatus").textContent=e.message||"Could not save this page.";}finally{btn.disabled=false;}}
$("gistTab").onclick=()=>switchView("gist");$("captureTab").onclick=()=>switchView("capture");$("refreshBtn").onclick=()=>{if(busy)return;pageData=null;$("summaryList").innerHTML="";start();};$("downloadBtn").onclick=downloadModel;$("retryOffline").onclick=runOffline;$("saveBtn").onclick=capture;$("openLibrary").onclick=()=>chrome.tabs.create({url:chrome.runtime.getURL("studio.html#library")});$("copyBtn").onclick=async()=>{if(!pageData||!currentPoints.length)return;const overview=!$("cloudOutput").hidden&&!$("cloudOverview").hidden?$("cloudOverview").textContent+"\n\n":"";const text=`${pageData.title}\n\n${overview}${currentPoints.map(p=>`• ${p}`).join("\n\n")}\n\n${pageData.url}`;try{if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(text);}else{const box=document.createElement("textarea");box.value=text;box.style.position="fixed";box.style.opacity="0";document.body.appendChild(box);box.select();const ok=document.execCommand("copy");box.remove();if(!ok)throw new Error("Copy command failed");}$("copyBtn").textContent="Copied ✓";setTimeout(()=>$("copyBtn").textContent="Copy Gist",1400);}catch{$("status").textContent="Clipboard access is unavailable in this context.";}};
document.querySelectorAll("[data-length]").forEach(b=>b.onclick=()=>{if(busy)return;currentLength=b.dataset.length;document.querySelectorAll("[data-length]").forEach(x=>{const selected=x===b;x.classList.toggle("selected",selected);x.setAttribute("aria-pressed",String(selected));});runSummary();});
for(const m of CurioAI.MODELS){const option=document.createElement("option");option.value=m.id;option.textContent=m.name;$("cloudModel").appendChild(option);}
$("cloudModel").value="gemini-3.5-flash-lite";
$("checkConnection").onclick=async()=>{
  if(busy)return;
  const key=$("cloudKey").value.trim(), model=$("cloudModel").value, result=$("connectionResult");
  result.hidden=false;result.classList.remove("error-message");
  if(!key){result.textContent="Paste your Gemini API key first.";return;}
  busy=true;
  $("checkConnection").disabled=true;$("cloudGenerate").disabled=true;
  result.textContent="Checking access to the selected model (no webpage text is sent)…";
  try{
    const r=await CurioAI.checkConnection({key,model});
    result.textContent=r.ok?"Connected ✓ — model metadata accessible in "+(r.ms/1000).toFixed(2)+"s. Generation and quota still need a live test.":r.error;
    result.classList.toggle("error-message",!r.ok);
  }catch(e){result.textContent=e.message;result.classList.add("error-message");}
  finally{busy=false;$("checkConnection").disabled=false;$("cloudGenerate").disabled=false;}
};
$("cloudModel").onchange=()=>{$("connectionResult").hidden=true;};
$("cloudKey").oninput=()=>{$("connectionResult").hidden=true;};
$("benchmarkBtn").onclick=()=>chrome.tabs.create({url:chrome.runtime.getURL("benchmark.html")});
$("cloudGenerate").onclick=async()=>{
  if(busy)return;
  if(!pageData?.text||pageData.text.trim().length<180){setStatus("Open an article with readable text first.",true);return;}
  const key=$("cloudKey").value.trim();
  if(!key){setStatus("Paste your Gemini API key first.",true);return;}
  const model=$("cloudModel").value;
  resetJsonExport();busy=true;$("cloudGenerate").disabled=true;$("checkConnection").disabled=true;$("cloudModel").disabled=true;$("copyBtn").disabled=true;
  $("downloadPanel").hidden=true;$("retryOffline").hidden=true;
  $("cloudOutput").hidden=false;$("cloudOverview").hidden=true;
  $("rawDetails").open=true;$("rawDetails").querySelector("summary").textContent="Live JSON · unverified until validated";$("streamText").textContent="";$("cloudMetrics").textContent="";
  $("summaryList").replaceChildren();currentPoints=[];$("compression").hidden=true;
  setEngine(CurioAI.MODELS.find(m=>m.id===model).name);
  let attempt=1, started=performance.now(), phase="connecting";
  const phaseLabel={backoff:"Waiting before a service retry",connecting:"Connecting to Gemini; waiting for response headers",waiting_for_text:"Connected; waiting for Gemini to generate text",streaming:"Receiving streamed JSON"};
  const tick=()=>{$("cloudMetrics").textContent="Attempt "+attempt+" · "+Math.floor((performance.now()-started)/1000)+"s / "+(CurioAI.REQUEST_TIMEOUT_MS/1000)+"s · "+phaseLabel[phase];};
  const interval=setInterval(tick,1000);tick();
  try{
    const result=await CurioAI.generate({key,model,text:pageData.text,length:currentLength,
      onAttempt:(n,error,reason)=>{ attempt=n;started=performance.now();phase="connecting";$("streamText").textContent="";setStatus(n===1?"Connecting to Gemini…":reason==="provider"?"Gemini overloaded (503). Retrying the same model once…":"Validation failed. Retrying once: "+error,n!==1);tick(); },
      onBackoff:({delayMs})=>{phase="backoff";setStatus("Gemini overloaded (503). Waiting "+(delayMs/1000).toFixed(1)+"s before one service retry…",true);tick();},
      onProgress:p=>{phase=p.phase;tick();},
      onChunk:raw=>{$("streamText").textContent=raw;$("streamText").scrollTop=$("streamText").scrollHeight;}
    });
    $("cloudMetrics").textContent=(result.success?"Validated ✓":"Not validated")+" · "+result.attempts.length+" attempt(s) · "+(result.ms/1000).toFixed(2)+"s · "+(result.cost===null?"Cost unavailable":"Est. paid cost $"+result.cost.toFixed(6));
    if(result.success){
      $("cloudOverview").textContent=result.data.summary;$("cloudOverview").hidden=false;
      $("rawDetails").open=false;$("rawDetails").querySelector("summary").textContent="View validated JSON";
      showPoints(result.data.key_points.map(p=>p.point),result.data.key_points.map(p=>p.source_quote));
      showJsonExport(result.data);
      setStatus("Schema and source quotes validated. Click a key point to find its source."+(pageData.text.length>CurioAI.MAX_SOURCE_CHARS?" Only the first "+CurioAI.MAX_SOURCE_CHARS.toLocaleString()+" characters were sent.":""));
    }else{
      setStatus(result.error+" Use the local summary or try again.",true);$("retryOffline").hidden=false;
    }
  }catch(e){setStatus(e.message,true);$("retryOffline").hidden=false;}
  finally{clearInterval(interval);busy=false;$("cloudGenerate").disabled=false;$("checkConnection").disabled=false;$("cloudModel").disabled=false;}
};
start();

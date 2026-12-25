'use strict'
const $=s=>document.querySelector(s),sheet=$('#sheet')
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const b=(act,label,cls='pill',name='')=>'<button type="button" data-act="'+esc(act)+'" class="'+cls+'" '+(name?'title="'+esc(name)+'" aria-label="'+esc(name)+'"':'')+'>'+label+'</button>'
const icon=(a,s,n,c='')=>b(a,i(s),'icon '+c,n)
const pad=n=>String(n).padStart(2,'0')
function day(d=new Date()){return [d.getFullYear(),pad(d.getMonth()+1),pad(d.getDate())].join('-')}
function shift(k,n){let d=new Date(k+'T12:00:00');d.setDate(d.getDate()+n);return day(d)}
const fmt=(k,o={weekday:'long',day:'numeric',month:'long',year:'numeric'})=>k?new Date(k+'T12:00:00').toLocaleDateString('en-GB',o):'Unscheduled'
const num=t=>Number(t.slice(0,2))*60+Number(t.slice(3))
const now=()=>new Date().toISOString()
const tabs=(values,v,key)=>'<div class="tabs">'+values.map((s,j)=>b(key+':'+j,s,v===j?'on':'')).join('')+'</div>'
const views=['Today','Library','Reading queue','Favourites','Planner','Deep Read','Agent activity','Collections','Constellation']
let db,raw,items,tasks,view=0,selected=day(),filter=0,mode=0,runLog=[],last,code='',running=false,timer,draft='',title='',sourceURL='',pref=0,previous='',userNote='',model='gemini-3.1-flash-lite'
function load(){
 raw=localStorage.getItem('curioData')
 db=JSON.parse(raw||'{}');items=db.discoveries??=[];tasks=db.plannerTasks??=[];db.collections??=[]
 if(!Array.isArray(items)||!Array.isArray(tasks)||!Array.isArray(db.collections))throw Error('Invalid backup. Open Classic to review your data.')
}
function save(msg){
 if(raw!==localStorage.getItem('curioData')){load();sheet.close();render();notice('Data changed in another tab. Review and retry.');return false}
 try{raw=JSON.stringify(db);localStorage.setItem('curioData',raw)}
 catch{load();notice('Storage full. Export a backup and try a shorter selection.');return false}
 sheet.close();render();notice(msg);return true
}
function notice(s){clearTimeout(timer);$('#toast').textContent=s;$('#toast').className='up';timer=setTimeout(()=>$('#toast').className='',3200)}
function modal(name,content,actions){sheet.innerHTML='<div class="between"><h2>'+esc(name)+'</h2>'+icon('close','close','Close')+'</div>'+content+'<p id="error" class="err" role="alert"></p><div class="actions">'+actions+'</div>';if(!sheet.open)sheet.showModal();sheet.scrollTop=0}
const link=(url,text)=>/^https?:\/\//i.test(url)?'<a rel="noreferrer" target="_blank" href="'+esc(url)+'">'+esc(text)+'</a>':''
const minutes=x=>Number.isInteger(x.minutes)&&x.minutes>0?x.minutes:0
const queue=()=>items.filter(x=>x.inReadingQueue&&!x.completed)
const eligible=()=>queue().filter(x=>minutes(x)&&!tasks.some(t=>t.discoveryId===x.id&&!t.done&&t.dueDate>=day()))
const ordered=()=>tasks.slice().sort((a,c)=>((a.dueDate||'9999')+(a.time||'')).localeCompare((c.dueDate||'9999')+(c.time||'')))
const onDay=d=>ordered().filter(t=>t.dueDate===d)
const empty=s=>'<p class="empty">'+s+'</p>'
const heart=x=>icon('heart:'+items.indexOf(x),'heart',x.favorite?'Remove from favourites':'Add to favourites',x.favorite?'loved':'')
function row(x){
 let n=items.indexOf(x)
 return '<div class="item">'+b('open:'+n,'<img class="thumb" alt="" src="'+art((n+1)%5)+'"><span class="info"><strong>'+esc(x.title)+'</strong><span class="sub">'+esc(x.collection||'Discovery')+' · '+(minutes(x)?minutes(x)+' min':'Set minutes')+(x.completed?' · Completed':'')+'</span></span>','itemmain')+heart(x)+icon('queue:'+n,x.inReadingQueue?'check':'bookmark',x.inReadingQueue?'Remove from queue':'Add to queue')+icon('schedule:'+n,'today','Schedule')+'</div>'
}
function slot(t){
 const n=tasks.indexOf(t)
 return '<div class="item">'+b('edit:'+n,'<span class="hour">'+esc(t.time||'Anytime')+'</span><span class="info"><strong>'+esc(t.title)+'</strong><span class="sub">'+esc(t.dueDate||'Undated')+' · '+esc(t.priority||'Normal')+(t.minutes?' · '+esc(t.minutes)+' min':'')+(t.done?' · Done':'')+'</span></span>','itemmain')+icon('edit:'+n,'today','Edit plan')+b('done:'+n,t.done?i('check',16):'','icon '+(t.done?'done':'ring'),t.done?'Reopen':'Mark complete')+'</div>'
}
function section(s,a=''){return '<div class="between section"><h2>'+esc(s)+'</h2>'+a+'</div>'}
const planBtn=b('suggest',i('spark',17)+' Plan my day','pill tint')
function home(){
 const x=queue()[0]||items.find(a=>!a.completed)
 return '<section class="hero"><img alt="" src="'+art(0)+'"><div><div class="labels">'+i('book',17)+' '+(x?'Up next':'Your learning space')+'</div><h2>'+esc(x?x.title.slice(0,84):'What will you learn today?')+'</h2>'+b(x?'open:'+items.indexOf(x):'view:5',x?'Open discovery':'Open Deep Read','pill')+'</div></section>'+section('Today’s plan',planBtn)+(onDay(day()).map(slot).join('')||empty('No plans today. Choose Planner to schedule another date.'))+section('Reading queue',b('view:2','View all','text'))+(queue().slice(0,4).map(row).join('')||empty('Choose Queue & plan in the popup or add a discovery.'))
}
function dates(k,id){
 return '<div class="dateControl"><label class="field">Date<input id="'+id+'" type="date" class="input" value="'+esc(k)+'"></label><div class="row">'+['Today','Tomorrow','In a week'].map((s,j)=>b('date:'+id+':'+[0,1,7][j],s,'text')).join('')+'</div></div>'
}
function planner(){
 const entries=onDay(selected),days=Array.from({length:7},(_,j)=>shift(selected,j-((new Date(selected+'T12:00:00').getDay()+6)%7)))
 const list=[entries,ordered().filter(t=>t.dueDate>=day()&&!t.done),ordered(),ordered().filter(t=>t.done)][filter]
 return '<div class="calendar">'+dates(selected,'browse')+'<div class="week">'+days.map(k=>b('day:'+k,'<span>'+fmt(k,{weekday:'short'})+'</span><strong>'+Number(k.slice(-2))+'</strong><b></b>','day '+(selected===k?'chosen ':'')+(onDay(k).length?'filled':''),fmt(k))).join('')+'</div></div><div class="between panel planpanel"><div><h3>'+entries.reduce((s,t)=>s+minutes(t),0)+' min planned</h3><p class="sub">'+entries.length+' sessions · '+esc(selected)+'</p></div>'+planBtn+'</div>'+section('Schedule',b('new','+ Add plan','text'))+tabs(['Day','Upcoming','All plans','Done'],filter,'filter')+(list.map(slot).join('')||empty('No plans here yet.'))+section('Reading queue')+queue().map(row).join('')
}
function field(label,id,type,val,extra=''){return '<label>'+esc(label)+'<input class="input" id="'+id+'" type="'+type+'" value="'+esc(val)+'" '+extra+'></label>'}
function edit(t={},x){
 window.editing={task:t,source:x}
 modal(t.id?'Edit plan':'Add plan',field('Task','task','text',t.title||x?.title||'','maxlength="250"')+dates(t.dueDate||(view===4?selected:day()),'due')+'<div class="fields">'+field('Start time','time','time',t.id?t.time||'':'18:00')+field('Minutes','length','number',t.minutes||x?.minutes||20,'min="1" max="1440"')+'</div><label>Priority<select class="input" id="priority">'+['Normal','High','Low'].map(k=>'<option '+(t.priority===k?'selected':'')+'>'+k+'</option>').join('')+'</select></label>',(t.id?b('delete','Remove plan','text'):'')+b('saveTask','Save plan','pill primary'))
}
function overlap(t,list){return t.time&&list.some(u=>u.id!==t.id&&u.dueDate===t.dueDate&&u.time&&num(t.time)<num(u.time)+minutes(u)&&num(u.time)<num(t.time)+t.minutes)}
function submitTask(){
 const {task,source}=window.editing
 const t={...task,id:task.id||crypto.randomUUID(),createdAt:task.createdAt||now(),title:$('#task').value.trim(),dueDate:$('#due').value,time:$('#time').value,minutes:+$('#length').value,priority:$('#priority').value,done:!!task.done}
 if(source)t.discoveryId=source.id
 if(!t.title||!t.dueDate||!minutes(t)||t.minutes>1440||t.time&&num(t.time)+t.minutes>1440)return $('#error').textContent='Check the title, date and duration. Finish by midnight.'
 if(overlap(t,tasks))return $('#error').textContent='That time overlaps another plan on this date. Try a different start.'
 if(task.id)Object.assign(task,t);else tasks.push(t)
 if(source&&!source.minutes)source.minutes=t.minutes
 view=4;selected=t.dueDate;filter=0;save('Plan saved')
}
function discovery(x){
 const n=items.indexOf(x),text=x.sourceText||x.selectedText||x.description||''
 modal(x.title,'<p class="meta">'+link(x.url,'Open original')+'</p><p class="prose">'+esc(x.note||text.slice(0,250))+'</p>'+collectionField(x,n)+field('Reading or viewing minutes','mins','number',minutes(x)||'','min="1" max="1440"')+'<div class="cardrow">'+b('duration:'+n,'Save minutes','text')+b('complete:'+n,x.completed?'Reopen':'Mark complete','text')+'</div>',b('queue:'+n,x.inReadingQueue?'Remove from queue':'Add to queue')+b('schedule:'+n,'Schedule')+b('study:'+n,'Deep Read','pill primary'))
}
let studyId=null
function study(x){
 studyId=x?.id||null
 title=x?.title||'';sourceURL=x?.url||'';draft=x?.sourceText||x?.selectedText||'';userNote='';pref=0
 sheet.close();view=5;render()
}
function studyForm(){
 const current=items.find(x=>x.id===studyId&&(x.sourceText||x.selectedText)===draft)
 const action=current?(current.inReadingQueue&&!current.completed?'<span class="sub">In reading queue</span>':b('enqueue','Add to queue')):b('keep','Save to library')
 return field('Title','title','text',title)+'<label>Article, selected post or timestamped transcript<textarea class="input" rows="7" id="source" placeholder="Paste your source here. For YouTube, open Show transcript and copy the text if capture was unavailable.">'+esc(draft)+'</textarea></label><div class="cardrow">'+action+b('gist','Local Gist')+b('think','Think First')+'</div><div id="local"></div>'+section('Study format')+tabs(['Unsaid','Quick Revision','Deep Learning'],pref,'format')+'<p class="sub meta">'+['Check a claim against the source and look for missing context.','A printable three-part revision guide.','A detailed guide with explanations, examples and review questions.'][pref]+'</p>'+agentControls('study')
}
function render(){
 const nav=['today','lib','queue','heart','plan','book','log','folder','stars']
 const order=[0,1,7,8,2,3,4,5,6]
 const extra=view===7?b('folderNew',i('plus',17)+'<span>New collection</span>','pill primary','New collection'):view===8?'':view===4?b('new',i('plus',17)+' Add plan','pill primary'):b('view:5',i('plus',17)+' Add','pill primary')
 let content=view===0?home():view<=3?field('Search titles, categories and notes','search','search','')+'<div id="results"></div>':view===4?planner():view===5?studyForm():view===7?collectionPage():view===8?skyPage():activity()
 $('#app').innerHTML='<div class="layout"><button class="scrim" data-act="menu" aria-label="Close menu"></button><aside><div class="brand">'+mark+'Curio</div><div>'+order.map(j=>b('view:'+j,i(nav[j])+views[j],'nav '+(j===view?'sel':''))).join('')+'</div><div class="foot">'+(CurioCleanup.review(db).length?b('review','Review practice items','nav tint'):'')+b('classic',i('side')+' Classic dashboard','nav')+'<p class="sub">Backups, weekly reflections and more</p></div></aside><main><div class="titlebar"><div class="row">'+icon('menu','side','Menu','mobile')+'<div><h1>'+views[view]+'</h1><div class="sub">'+(view===0||view===4?fmt(view===4?selected:day()):view===7?'Organise your saved discoveries':view===8?'Explore the themes in your library':'Curio · Learning workspace')+'</div></div></div>'+extra+'</div>'+content+'</main></div>'
 if(view===7||view===8)bindExplorer()
 if($('#search')){const list=view===1?items:view===2?queue():items.filter(x=>x.favorite);$('#search').oninput=()=>{$('#results').innerHTML=list.filter(x=>[x.title,x.collection,x.note].join(' ').toLowerCase().includes($('#search').value.toLowerCase())).map(row).join('')||empty('No matching items.')};$('#search').oninput()}
}
let pendingDate, requestedFormat, pendingIds, pendingData, sourceLink, sourceTitle
const prompts=['Check the main claim. Explain what the source supports and what it leaves out.','Write three concise sections divided by a line containing ===. Give a summary, key ideas, then revision questions with answers.','Teach this material in a self-contained study guide. Include chapters, worked examples, caveats and a self-check with answers. Separate chapters using a line containing ===.']
function agentControls(kind){
 const planning=kind==='plan'
 return '<div class="agentbox"><h3>'+ (planning?'Planning agent':'Learning agent')+'</h3><p class="sub tagline">Gemini receives your request and the relevant tool results. Use public material only.</p>'+
 (planning?dates(pendingDate,'agentDate')+'<div class="fields">'+field('From','start','time','18:00')+field('Until','end','time','19:00')+field('Budget in minutes','budget','number',30)+'</div>'+readingChoices():'')+
 '<label class="field">Your request<textarea id="query" class="input" rows="3">'+(planning?'Fit as much of my entire selected queue as possible without moving existing plans.':prompts[pref])+'</textarea></label>'+
 field('Python pairing code','code','password',code,'autocomplete="off"')+
 '<details><summary class="sub">Gemini model</summary>'+field('Model ID','model','text',model)+'</details>'+
 '<div class="cardrow">'+b('live:'+kind,'Run with Gemini','pill primary')+'</div><p class="sub meta">A live run can use up to 10 paid calls. '+(planning?'Titles, categories, durations and available times may be sent.':'Live study sends the full supplied text, up to 90,000 characters.')+'</p><p class="err" id="error" role="alert"></p></div>'
}
function suggest(){
 pendingDate=view===4?selected:day()
 modal('Plan my day',agentControls('plan'),'')
}
function details(r){
 if(r.kind==='request')return '<details class="line"><summary>Query '+r.turn+' · '+r.messages+' messages including history</summary><pre>'+esc(r.query)+'</pre></details>'
 if(r.kind==='final')return '<p class="state meta">Completed after '+r.calls+' '+'model calls'+'</p>'
 if(r.kind==='error')return '<p class="err">'+esc(r.message)+'</p>'
 const label=r.kind==='start'?'Original query and tool schemas':r.kind==='response'?'Response '+r.turn:'Tool · '+r.tool
 return '<details class="line" '+(r.kind==='tool'?'open':'')+'><summary>'+esc(label)+'</summary><pre>'+esc(r.kind==='response'?r.text:JSON.stringify(r,null,2))+'</pre></details>'
}
function activity(){
 if(!runLog.length&&!running)return empty('Open Deep Read with a public webpage or plan your reading queue.')+'<div class="cardrow">'+planBtn+b('view:5','Study text')+'</div>'
 let content='<p class="state">Live Gemini</p>'
 if(running)content+='<p class="meta" role="status">Working… Keep this tab open.</p>'
 if(last){
  content+='<div class="prose">'+esc(last.answer)+'</div>'
  if(last.proposal){
   let p=last.proposal
   content+='<div class="panel"><h3>'+esc(p.day)+' · '+p.total+' min</h3>'+p.sessions.map(t=>'<p>'+esc(t.time)+' · '+esc(t.title)+' · '+t.minutes+' min</p>').join('')+'<p class="sub">'+esc(p.status)+'</p></div>'
   if(p.sessions.length&&!last.approved)content+='<div class="cardrow">'+b('approve','Approve and add to plan','pill primary')+'</div>'
  }else{
   content+='<details><summary>Source excerpts</summary>'+Object.entries(last.excerpts).map(([n,s])=>'<p class="prose">['+esc(n)+'] '+timestampLink(s)+'</p>').join('')+'</details><div class="cardrow">'+b('print',i('print')+' Print / Save PDF')+'</div>'
  }
 }
 return content+section('Conversation and tools',running?'':b('export','Export log','text'))+runLog.map(details).join('')
}
async function runAgent(kind){
 if(running)return
 const error=sheet.open?sheet.querySelector('#error'):$('#app #error')
 code=$('#code').value.trim();model=$('#model').value.trim()
 if(!code){error.textContent='Start python3 server.py --live and enter the pairing code printed in Terminal.';return}
 const data={live:true,model,mode:kind,query:$('#query').value.trim()}
 if(kind==='plan'){
  const list=eligible()
  const pool=[...sheet.querySelectorAll('[data-reading]:checked')].map(z=>list[+z.dataset.reading])
  if(pool.some((row,j)=>!row||row.id!==Array.from(sheet.querySelectorAll('[data-reading]:checked'))[j].dataset.ref)){error.textContent='Your queue changed. Reopen the planner.';return}
  if(!pool.length||pool.length>40){error.textContent='Choose between 1 and 40 readings.';return}
  if(localStorage.getItem('curioData')!==raw){sheet.close();load();render();notice('Your queue changed. Reopen the planner to review.');return}
  pendingIds=pool.map(x=>x.id)
  pendingData=raw
  Object.assign(data,{day:$('#agentDate').value,start:$('#start').value,end:$('#end').value,budget:+$('#budget').value,
   items:pool.map(x=>({title:x.title,minutes:x.minutes,favourite:x.favorite,category:x.collection})),
   busy:tasks.filter(t=>t.dueDate===$('#agentDate').value).map(t=>({day:t.dueDate,time:t.time,minutes:t.minutes||30}))})
  if(!data.day||data.day<day()){error.textContent='Choose today or a future date.';return}
  if((!pool.length||!data.start||!data.end||data.end<=data.start||data.budget<1)){error.textContent='Add an unscheduled queue item with minutes and check the time window.';return}
 }else{
  captureDraft()
  if((!draft.trim()||draft.length>90000)){error.textContent='Supply 1–90,000 characters. Split a longer transcript into sections.';return}
  requestedFormat=pref;sourceTitle=title;sourceLink=sourceURL
  Object.assign(data,{source:draft,overview:true})
 }
 last=null;runLog=[];running=true;sheet.close();view=6;render();window.scrollTo(0,0)
 try{
  const res=await fetch('http://127.0.0.1:8765/run',{method:'POST',headers:{'Content-Type':'application/json','X-Curio':code},body:JSON.stringify(data)})
  if(!res.ok)throw Error()
  const reader=res.body.getReader(),decoder=new TextDecoder()
  let buffer=''
  while(true){
   const {value,done}=await reader.read()
   if(done)break
   buffer+=decoder.decode(value,{stream:true})
   let parts=buffer.split('\n');buffer=parts.pop()
   for(const line of parts){
    if(!line)continue
    const event=JSON.parse(line)
    runLog.push(event)
    if(event.kind==='final')last={...event}
   }
   render()
  }
  if(!last&&!runLog.some(e=>e.kind==='error'))throw Error()
 }catch{runLog.push({kind:'error',message:'Could not finish. Check that the Curio Python server is running on port 8765 and try again.'})}
 finally{running=false;render()}
}
function approve(){
 if(!last||!last.proposal||last.approved)return
 if(localStorage.getItem('curioData')!==pendingData){load();notice('Library changed. Replan before approval.');return}
 const p=last.proposal,newTasks=[]
 for(const s of p.sessions){
  const source=items.find(x=>x.id===pendingIds[s.id-1])
  if(!source||source.minutes!==s.minutes||!/^\d\d:\d\d$/.test(s.time))return notice('Check the queue and replan.')
  const task={id:crypto.randomUUID(),title:source.title,discoveryId:source.id,minutes:s.minutes,time:s.time,dueDate:p.day,done:false,priority:'Normal',createdAt:now()}
  if(overlap(task,tasks.concat(newTasks)))return notice('Conflict detected. Replan first.')
  newTasks.push(task)
 }
 tasks.push(...newTasks);view=4;selected=p.day;filter=0
 if(save('Approved and scheduled'))last.approved=true
}
function exportLog(){
 const transcript=runLog.filter(r=>['request','response'].includes(r.kind)).map(r=>({role:r.kind==='request'?'user':'model',parts:[{text:r.kind==='request'?r.query:r.text}]}))
 const result={mode:'live',transcript,events:runLog}
 const href=URL.createObjectURL(new Blob([JSON.stringify(result,null,2)],{type:'application/json'}))
 const a=document.createElement('a');a.href=href;a.download='curio-live-'+Date.now()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(href),3000)
 notice('Check the log for personal information before sharing.')
}
function timestampLink(text){
 const match=String(text).match(/^((?:\d{1,2}:)?\d{1,2}:\d{2})\b/)
 if(!match || !sourceLink)return esc(text)
 try{
  const url=new URL(sourceLink)
  if(!/(^|\.)youtube\.com$|^youtu\.be$/.test(url.hostname)||url.protocol!=='https:')return esc(text)
  const seconds=match[1].split(':').reduce((v,x)=>v*60+Number(x),0)
  url.searchParams.set('t',seconds+'s')
  return link(url.href,match[1])+esc(text.slice(match[1].length))
 }catch{return esc(text)}
}
function printNotes(){
 $('.paper')?.remove()
 const p=document.createElement('section');p.className='paper'
 p.innerHTML='<h1>'+esc(sourceTitle||'Curio notes')+'</h1><p>'+['Unsaid','Quick Revision','Deep Learning'][requestedFormat]+' · '+'Gemini'+'</p>'+link(sourceLink,'Original source')+last.answer.split(/^\s*===\s*$/m).map((s,j)=>'<p class="'+(j?'printsection':'prose')+'">'+esc(s)+'</p>').join('')+'<h2>Checked excerpts</h2>'+Object.entries(last.excerpts).map(([n,s])=>'<p>['+esc(n)+'] '+timestampLink(s)+'</p>').join('')
 document.body.append(p);window.print()
}
function captureDraft(){if($('#source')){if($('#source').value!==draft&&draft){sourceURL='';studyId=null};draft=$('#source').value;title=$('#title').value;code=$('#code').value.trim();model=$('#model').value.trim()}}
function reviewPractice(){
 if(raw!==localStorage.getItem('curioData')){load();render()}
 const entries=CurioCleanup.review(db)
 if(!entries.length)return notice('No marked practice items found.')
 const tick=(key,index,checked,label)=>'<label class="pick"><input type="checkbox" data-'+key+'="'+index+'" '+(checked?'checked':'')+'><span>'+esc(label)+'</span></label>'
 const list=entries.map(({index,item,linked,checked})=>'<div class="reviewRow">'+tick('practice',index,checked,item.title)+
    '<p class="sub">'+esc([item.url,item.collection,item.note].filter(Boolean).join(' · '))+'</p>'+
    linked.map(l=>tick('slot',l.index,checked&&l.checked,'Also remove session · '+[l.plan.title,l.plan.dueDate,l.plan.time].filter(Boolean).join(' · '))).join('')+'</div>').join('')
 const folder=entries.some(r=>r.lesson&&r.item.collection==='AI examples')?tick('folder',0,true,'Remove the AI examples folder if empty'):''
 modal('Review practice items','<p>Only checked items will be removed. Unchecked sessions stay as standalone plans. Your other saved items and meetings stay in place.</p><div class="reviewList">'+list+'</div>'+folder+
 '<p class="sub">Download a private backup first. Check that the JSON file is in Downloads before removing anything.</p>', b('backup','Download backup')+b('clean','Remove selected','pill primary'))
 sheet.querySelector('[data-act="clean"]').disabled=true
 for(const box of sheet.querySelectorAll('[data-practice]')){
   const sync=()=>box.closest('.reviewRow').querySelectorAll('[data-slot]').forEach(c=>{c.disabled=!box.checked;if(!box.checked)c.checked=false})
   box.onchange=sync;sync()
 }
}
function cleanupAction(download){
 if(raw!==localStorage.getItem('curioData')){sheet.close();load();render();notice('Library changed. Review again and download a new backup.');return}
 if(download){
   const a=document.createElement('a')
   a.href=URL.createObjectURL(new Blob([raw],{type:'application/json'}))
   a.download='curio-backup-'+Date.now()+'.json'
   a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
   sheet.querySelector('[data-act="clean"]').disabled=false
   return
 }
 if(sheet.querySelector('[data-act="clean"]').disabled)return
 const chosen=key=>new Set([...sheet.querySelectorAll('[data-'+key+']:checked:not(:disabled)')].map(e=>Number(e.dataset[key])))
 let next
 try{next=CurioCleanup.cleaned(db,chosen('practice'),chosen('slot'),chosen('folder').size>0)}
 catch(e){sheet.querySelector('#error').textContent=e.message;return}
 const n=items.length-next.discoveries.length,m=tasks.length-next.plannerTasks.length
 if(!confirm('Is your backup saved? Remove '+n+' practice item(s) and '+m+' linked session(s)?'))return
 db=next;items=db.discoveries;tasks=db.plannerTasks;studyId=null
 view=1;last=null;runLog=[];draft='';title='';sourceURL=''
 if(save('Cleanup complete. '+items.length+' saved items remain.'))history.replaceState(null,'','#library')
}
function readingChoices(){
 const list=eligible()
 return '<div class="between"><h3>Choose readings</h3>'+b('pickAll','Select all','text')+'</div><p class="sub">Only checked readings go to Gemini. Choose up to 40 unscheduled items with minutes set.</p><div class="reviewList">'+
 (list.map((x,n)=>'<label class="pick"><input type="checkbox" data-reading="'+n+'" data-ref="'+esc(x.id)+'"><span>'+esc(x.title)+' · '+minutes(x)+' min</span></label>').join('')||empty('Add unscheduled items to your queue first.'))+'</div>'
}
document.addEventListener('input',e=>{
 if(e.target.id==='source'&&studyId){
  const el=$('#app [data-act="enqueue"]')||$('#app .cardrow .sub')
  if(el)el.outerHTML=b('keep','Save to library')
  studyId=null;sourceURL=''
 }
})
sheet.addEventListener('close',()=>{if(!sheet.open)sheet.replaceChildren()})
document.addEventListener('click',e=>{
 const target=e.target.closest('[data-act]');if(!target)return
 if(running)return notice('Wait for this run to finish.')
 const [cmd,arg,v]=target.dataset.act.split(':'),n=+arg,x=items[n]
 captureDraft()
 switch(cmd){
 case 'view':view=n;folderOpen=null;skyTopic=null;if(view===4){selected=day();filter=0}render();window.scrollTo(0,0);return
 case 'folderNew':return folderForm(false)
 case 'folderRename':return folderForm(true)
 case 'folderSave':return storeFolder(n)
 case 'folderRemove':return removeFolder()
 case 'folderItems':return pickItems()
 case 'folderUpdate':return storePicked()
 case 'folder':folderOpen=folderNames()[n]??'';render();window.scrollTo(0,0);return
 case 'moveItem':return moveItem(n)
 case 'topic':skyTopic=n<0||skyTopic===n?null:n;return updateSky()
 case 'classic':window.open('dashboard.html','_blank','noopener');return
 case 'menu':$('.layout').classList.toggle('open');return
 case 'close':sheet.close();return
 case 'heart':x.favorite=!x.favorite;save('Updated favourites');return
 case 'queue':x.inReadingQueue=!x.inReadingQueue;if(x.inReadingQueue)x.completed=false;save('Updated queue');return
 case 'open':return discovery(x)
 case 'duration':if(!$('#mins').value||!$('#mins').checkValidity())return $('#error').textContent='Enter 1–1,440 whole minutes.';x.minutes=+$('#mins').value;save('Minutes saved');return
 case 'complete':x.completed=!x.completed;x.inReadingQueue=!x.completed;save('Reading status updated');return
 case 'schedule':return edit({},x)
 case 'edit':return edit(tasks[n])
 case 'done':tasks[n].done=!tasks[n].done;save('Updated session');return
 case 'new':return edit()
 case 'saveTask':return submitTask()
 case 'delete':if(confirm('Remove this session? The discovery stays in your library.')){tasks.splice(tasks.indexOf(window.editing.task),1);save('Session removed')}return
 case 'day':selected=arg;filter=0;render();return
 case 'filter':filter=n;render();return
 case 'date':{const input=$('#'+arg);input.value=shift(day(),+v);input.dispatchEvent(new Event('change',{bubbles:true}));return}
 case 'review':return reviewPractice()
 case 'backup':return cleanupAction(true)
 case 'clean':return cleanupAction(false)
 case 'pickAll':{
  const boxes=[...sheet.querySelectorAll('[data-reading]')],on=!boxes.some(z=>z.checked)
  boxes.forEach((z,i)=>z.checked=on&&i<40);target.textContent=on?'Clear':'Select all';return}
 case 'suggest':return suggest()
 case 'live':return runAgent(arg)
 case 'approve':return approve()
 case 'study':return study(x)
 case 'think':$('#local').innerHTML='<label class="field">What do you think the main claim is? Your note stays in this tab.<textarea class="input" id="reflection"></textarea></label>'+b('gist','Compare with Gist','text');return
 case 'gist':{
  const reflection=$('#reflection')?.value
  const points=CurioGistLib.offlineSummary(draft,'medium')
  $('#local').innerHTML='<div class="panel"><p class="prose">'+esc(reflection?'Your view\n'+reflection+'\n\n':'')+esc(points.join('\n\n')||'Try a longer passage with complete sentences.')+'</p></div>';return}
 case 'format':pref=n;render();return
 case 'enqueue':{
  const entry=items.find(y=>y.id===studyId)
  if(!entry||draft!==(entry.sourceText||entry.selectedText)||!draft.trim()){render();return notice('Check the source before adding it.')}
  entry.inReadingQueue=true;entry.completed=false
  if(!minutes(entry))entry.minutes=CurioGistLib.readingMinutes(draft)
  return save('Added to reading queue')
 }
 case 'keep':if(!draft.trim())return notice('Paste or capture the text first.')
  if(items.some(x=>x.sourceText===draft))return notice('This source is already in the library.')
  items.unshift({id:crypto.randomUUID(),title:title||draft.slice(0,70),sourceText:draft,url:sourceURL,createdAt:now(),inReadingQueue:true,minutes:CurioGistLib.readingMinutes(draft)})
  view=2;save('Added to reading queue');return
 case 'print':return printNotes()
 case 'export':return exportLog()
 }
})
document.addEventListener('change',e=>{if(e.target.id==='browse'&&e.target.value){selected=e.target.value;filter=0;render()}})
window.addEventListener('storage',e=>{if(e.key==='curioData'&&!running&&!sheet.open){captureDraft();load();render()}})
function boot(){
 load()
 const [action,id]=location.hash.slice(1).split('=')
 const x=items.find(y=>y.id===decodeURIComponent(id||''))
 if(action==='library')view=1
 if(action==='study')study(x)
 else{render();if(action==='plan'&&x)edit({},x);else if(!action&&CurioCleanup.review(db).length)reviewPractice()}
}
try{boot()}catch(e){$('#app').innerHTML='<main><h2>Unable to read the library</h2><p>Keep your backup. <a href="dashboard.html">Open Classic</a></p></main>'}

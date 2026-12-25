const {test}=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm')
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8')
const page={id:'web',title:'Public source',url:'https://example.org/source',sourceText:'Public content.',minutes:5}
const sample={id:'s',title:'Public source',exampleId:'Public source',demo:true,collection:'AI examples',note:'Synthetic lesson for planning practice.'}
const store={discoveries:[page,sample,{id:'private',title:'Personal title',inReadingQueue:true,minutes:6}],
 collections:['AI examples','Private'],plannerTasks:[{id:'t',title:'Meeting',time:'18:05',minutes:22,dueDate:'2031-01-20'},
 {id:'linked',title:sample.title,discoveryId:'s'}],other:{preserve:true}}
function env(hash=''){
 let raw=JSON.stringify(store),blob,body,confirmed=true
 const buttons={},handlers={},sheet={open:false,addEventListener(){},showModal(){this.open=true},close(){this.open=false},
 querySelector:q=>buttons[q]??={},querySelectorAll:q=>{
  if(q==='[data-reading]:checked')return [{dataset:{reading:'0',ref:'web'}}]
  if(q.includes(':checked:'))return [{dataset:{practice:'1',slot:'1',folder:'0'}}]
  return []
 }}
 const fields={'#sheet':sheet,'#app':{},'#toast':{},'#app #error':{}}
 const ctx=vm.createContext({console,history:{replaceState(){}},confirm:()=>confirmed,clearTimeout(){},setTimeout(){},location:{hash},
  localStorage:{getItem:()=>raw,setItem:(k,v)=>{assert.equal(k,'curioData');raw=v}},
  window:{addEventListener:(n,f)=>handlers[n]=f,scrollTo(){}},crypto:globalThis.crypto,Blob,TextDecoder,URL:{createObjectURL:b=>{blob=b;return 'blob:test'}},
  fetch:async(_,req)=>{
   body=JSON.parse(req.body)
   const proposal={day:body.day,total:5,sessions:[{time:'18:00',title:page.title,id:1,minutes:5}]}
   return new Response(JSON.stringify({kind:'final',calls:4,answer:'test',proposal})+'\n')
  },
  document:{createElement:()=>({click(){}}),querySelector:q=>fields[q]||null,addEventListener:(n,f)=>{handlers[n]=f}}})
 const run=s=>vm.runInContext(s,ctx)
 for(const [,f] of read('studio.html').matchAll(/script src="([^"]+)"/g)){
  if(f==='studio.js')run('art=()=> "placeholder"')
  run(read(f))
 }
 return {act:a=>handlers.click({target:{closest:()=>({dataset:{act:a}})}}),run,fields,sheet,body:()=>body,confirm:b=>confirmed=b,get:()=>JSON.parse(raw),backup:()=>blob.text(),external:d=>raw=JSON.stringify(d)}
}
test('studio requires backup and confirmation, keeps unrelated plans, fails closed on a stale tab',async()=>{
 const w=env()
 assert.ok(w.sheet.open&&w.sheet.innerHTML.includes('Review practice items'))
 w.run('cleanupAction(false)');assert.deepEqual(w.get(),store)
 w.run('cleanupAction(true)');assert.deepEqual(JSON.parse(await w.backup()),store)
 w.confirm(false);w.run('cleanupAction(false)');assert.deepEqual(w.get(),store)
 w.confirm(true);w.run('cleanupAction(false)')
 assert.deepEqual(w.get(),{...store,collections:['Private'],discoveries:[page,store.discoveries[2]],plannerTasks:[store.plannerTasks[0]]})
 const other=env();other.run('cleanupAction(true)');other.external({...store,other:2});other.run('cleanupAction(false)')
 assert.equal(other.get().other,2);assert.equal(other.get().discoveries.length,3)
})
test('study capture queues once, planner uses checked page only and writes only on approval',async()=>{
 const w=env('#study=web')
 assert.ok(w.fields['#app'].innerHTML.includes('Add to queue'))
 w.act('enqueue');assert.equal(w.get().discoveries.length,3);assert.ok(w.get().discoveries[0].inReadingQueue)
 w.run("view=4;render();suggest()")
 for(const [key,value] of Object.entries({query:'Plan',model:'gemini-test',code:'test',agentDate:'2031-01-20',budget:5,start:'18:00',end:'19:00'}))w.fields['#'+key]={value}
 await w.run("runAgent('plan')")
 assert.equal(w.body().items.length,1);assert.equal(w.body().items[0].title,page.title)
 assert.doesNotMatch(JSON.stringify(w.body()),/Personal title|Meeting|Public content/)
 assert.deepEqual(w.get().plannerTasks,store.plannerTasks)
 w.run('approve();approve()')
 assert.equal(w.get().plannerTasks.length,3)
 assert.equal(w.get().plannerTasks.at(-1).discoveryId,'web')
})

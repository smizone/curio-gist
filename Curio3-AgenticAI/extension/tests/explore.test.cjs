const {test}=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm')
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8')
const oldLibrary={
 collections:['AI & Safety','Archive'],
 discoveries:[{id:'a',title:'Machine learning',collection:'AI & Safety',favorite:true,inReadingQueue:true,minutes:8},
              {id:'b',title:'Leadership',note:'team',minutes:22,collection:'Archive'},
              {id:'c',title:'Travel <tips>',collection:'',minutes:10}],
 plannerTasks:[{id:'t',title:'Team meeting',dueDate:'2026-12-26',time:'18:08',minutes:30}],
 untouched:{n:1}
}
// Execute the actual workspace scripts with a small in-memory store and dialog stand-ins.
function workspace(data=oldLibrary,hash=''){
 let raw=JSON.stringify(data)
 const handlers={},elements={'#app':{},'#toast':{},'#sheet':{addEventListener(){},close(){},showModal(){},querySelectorAll(){return []}},'#constellation':{},'#folderName':{select(){}},'#sheet #error':{},'#moveTo':{}}
 const ctx=vm.createContext({console,confirm:()=>true,clearTimeout(){},setTimeout(){},location:{hash},
  localStorage:{getItem:()=>raw,setItem:(key,val)=>{assert.equal(key,'curioData');raw=val}},
  window:{addEventListener:(name,fn)=>{handlers[name]=fn},scrollTo(){}},
  document:{querySelectorAll:()=>[],querySelector:q=>elements[q]||null,addEventListener:(name,fn)=>{handlers[name]=fn}}})
 const run=s=>vm.runInContext(s,ctx)
 for(const [,f] of read('studio.html').matchAll(/script src="([^"]+)"/g)){
  if(f==='studio.js')run('art=()=> "placeholder"')
  run(read(f))
 }
 return {run,elements,get:()=>JSON.parse(raw),html:()=>elements['#app'].innerHTML,
  action:act=>handlers.click({target:{closest:()=>({dataset:{act}})}}),
  external:data=>{raw=JSON.stringify(data);handlers.storage({key:'curioData'})}}
}
test('sidebar uses restored collections and local topics without a migration',()=>{
 const w=workspace()
 for(const name of ['Collections','Constellation','Deep Read','Planner','Classic dashboard'])assert.ok(w.html().includes(name))
 w.action('view:7')
 assert.match(w.html(),/AI &amp; Safety/)
 w.action('folder:0')
 assert.match(w.html(),/Machine learning/)
 assert.doesNotMatch(w.html(),/Leadership/)
 w.action('view:8')
 assert.match(w.html(),/Artificial Intelligence/)
 assert.match(w.html(),/Business &amp; Leadership/)
 assert.match(w.html(),/Travel &lt;tips&gt;/)
 w.action('topic:0')
 const content=w.elements['#constellation'].innerHTML
 assert.match(content,/Machine learning/)
 assert.doesNotMatch(content,/Travel &lt;tips&gt;/)
 w.action('topic:-1')
 assert.match(w.elements['#constellation'].innerHTML,/Travel &lt;tips&gt;/)
 assert.deepEqual(w.get(),oldLibrary)
})
test('create, move, rename, reload and remove preserve unrelated user data',()=>{
 const w=workspace()
 w.action('view:7')
 w.action('folderNew')
 w.elements['#folderName'].value=' New <research> '
 w.action('folderSave:0')
 assert.match(w.html(),/New &lt;research&gt;/)
 w.action('view:1');w.action('open:0')
 assert.match(w.elements['#sheet'].innerHTML,/New &lt;research&gt;/)
 w.elements['#moveTo'].value='New <research>'
 w.action('moveItem:0')
 w.action('view:7');w.action('folder:2');w.action('folderRename')
 w.elements['#folderName'].value='Reading'
 w.action('folderSave:1')
 const restored=workspace(w.get())
 restored.action('view:7');restored.action('folder:2')
 assert.match(restored.html(),/Machine learning/)
 restored.action('folderRemove')
 const expected=structuredClone(oldLibrary)
 expected.discoveries[0].collection=''
 assert.deepEqual(restored.get(),expected)
})
test('collection editor supports batch changes and rejects duplicate names',()=>{
 const w=workspace()
 w.action('view:7');w.action('folder:0');w.action('folderRename')
 w.elements['#folderName'].value='archive'
 w.action('folderSave:1')
 assert.match(w.elements['#sheet #error'].textContent,/already exists/)
 assert.deepEqual(w.get(),oldLibrary)
 w.elements['#sheet'].querySelectorAll=()=>[{value:'0',checked:false},{value:'1',checked:true},{value:'2',checked:true}]
 w.action('folderUpdate')
 assert.deepEqual(w.get().discoveries.map(x=>x.collection),['','AI & Safety','AI & Safety'])
 assert.deepEqual(w.get().plannerTasks,oldLibrary.plannerTasks)
})
test('empty views, backup import and the popup Library link',()=>{
 const w=workspace({})
 w.action('view:8');assert.match(w.html(),/Save a discovery/)
 w.external(oldLibrary);assert.match(w.html(),/Machine learning/)
 const direct=workspace(oldLibrary,'#library')
 assert.match(direct.html(),/<h1>Library<\/h1>/)
 assert.match(read('popup.js'),/studio.html#library/)
 assert.match(read('dashboard.html'),/topics\.js.*dashboard\.js/)
})

test('topics keep original matches and classify saved excerpts when titles are generic',()=>{
 const w=workspace()
 assert.equal(w.run("classify({title:'Evaluating agents'})"),'Artificial Intelligence')
 assert.equal(w.run("classify({title:'Post',sourceText:'leadership in a team'})"),'Business & Leadership')
 assert.equal(w.run("classify({title:'Psychology',sourceText:'technology software engineering'})"),'Psychology & Behaviour')
})

const {test}=require('node:test'),assert=require('node:assert/strict')
const {review,cleaned}=require('../cleanup.js')
const practice={id:'d',title:'Shared name',demo:true,exampleId:'Shared name',collection:'AI examples',note:'Synthetic lesson for planning practice.',minutes:4}
const data={discoveries:[practice,{title:practice.title,id:'real',url:'https://example.org',note:'Personal',favorite:true,inReadingQueue:true},
  {title:'Old',demo:true,id:'sample-7',url:'https://example.com/old'}],
 plannerTasks:[{id:'practice',discoveryId:'d',title:practice.title,minutes:4,priority:'Normal'},
  {id:'mine',title:practice.title},{id:'real',discoveryId:'real',priority:'High'},{id:'custom',discoveryId:'d',title:'Personal',done:true}],
 collections:['AI examples','Keep'],other:{untouched:1}}
test('only tagged, uniquely identified records without captured content qualify',()=>{
 const more=[{...practice,id:'0',demo:false},{...practice,id:'1',sourceText:'real'},{...practice,id:'2',selectedText:'real'},
 {...practice,id:'3',url:'https://example.org'}, {...practice,id:'4'}, {id:'4'}, {...practice,id:'5',exampleId:null}]
 assert.deepEqual(review({...data,discoveries:data.discoveries.concat(more)}).map(r=>r.index),[0,2])
})
test('preserve real items, custom plans, unknown fields, originals and title collisions',()=>{
 const orig=JSON.stringify(data)
 const result=cleaned(data,new Set([0,1,2]),new Set([0,1,2]),true)
 assert.equal(JSON.stringify(data),orig)
 assert.deepEqual(result.discoveries,[data.discoveries[1]])
 assert.deepEqual(result.plannerTasks,[data.plannerTasks[1],data.plannerTasks[2],{id:'custom',title:'Personal',done:true}])
 assert.deepEqual(result.collections,['Keep']);assert.deepEqual(result.other,data.other)
 assert.deepEqual(review(result),[])
})
test('keep shared folder, suppress removal of unselected sessions, leave unmarked imports alone',()=>{
 const copy=structuredClone(data);copy.discoveries[1].collection='AI examples'
 const result=cleaned(copy,new Set([0]),new Set(),true)
 assert.deepEqual(result.collections,copy.collections)
 assert.equal(result.plannerTasks.length,4);assert.equal(result.discoveries.length,2)
 assert.throws(()=>cleaned(copy,new Set([1]),new Set(),true))
})
test('changed practice lesson and completed plan are opt-in',()=>{
 const copy=structuredClone(data);copy.discoveries[0].note='My own note'
 assert.equal(review(copy)[0].checked,false)
 assert.equal(review(copy)[0].linked[1].checked,false)
})

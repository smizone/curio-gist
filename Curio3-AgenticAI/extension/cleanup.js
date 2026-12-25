'use strict'
// Only previously marked records are candidates. Never infer origin from a title.
const CurioCleanup = (() => {
 function review(data) {
  const items=data.discoveries||[], plans=data.plannerTasks||[], counts=new Map()
  for (const x of items) counts.set(x.id,(counts.get(x.id)||0)+1)
  const candidates=[]
  items.forEach((x,index)=>{
   if(x.demo!==true || typeof x.id!=='string'||!x.id||counts.get(x.id)!==1 || x.sourceText || x.selectedText)return
   const lesson=typeof x.exampleId==='string'&&!!x.exampleId&&!x.url
   const classic=/^(sample-|demo-\d+-\d+$)/.test(x.id)&&/^https?:\/\/example\.com\//i.test(x.url||'')
   if(!lesson&&!classic)return
   const linked=[]
   plans.forEach((p,i)=>{
    if(p.discoveryId===x.id)linked.push({index:i,plan:p,
     checked:!p.done&&p.title===x.title&&p.minutes===x.minutes&&!p.note&&p.priority==='Normal'})
   })
   const checked=lesson?x.exampleId===x.title&&x.note==='Synthetic lesson for planning practice.'&&!x.completed&&!x.description&&x.collection==='AI examples'
                       :!x.collection&&!x.favorite&&!x.completed&&!x.inReadingQueue
   candidates.push({index,item:x,lesson,linked,checked})
  })
  return candidates
 }
 function cleaned(data,selected,slots,emptyFolder) {
  const drop=new Set(),detach=new Set(),remove=new Set()
  let folder=false
  for(const r of review(data)){
   if(!selected.has(r.index))continue
   drop.add(r.index)
   if(r.lesson&&r.item.collection==='AI examples')folder=true
   for(const l of r.linked)(slots.has(l.index)?remove:detach).add(l.index)
  }
  if(!drop.size)throw Error('Select at least one practice item.')
  const discoveries=data.discoveries.filter((_,i)=>!drop.has(i))
  const plannerTasks=(data.plannerTasks||[]).flatMap((p,i)=>{
   if(remove.has(i))return []
   if(!detach.has(i))return [p]
   const copy={...p};delete copy.discoveryId;return [copy]
  })
  let collections=data.collections||[]
  if(folder&&emptyFolder&&!discoveries.some(x=>x.collection==='AI examples'))
   collections=collections.filter(x=>x!=='AI examples')
  return {...data,discoveries,plannerTasks,collections}
 }
 return {review,cleaned}
})()
if(typeof module!=='undefined')module.exports=CurioCleanup

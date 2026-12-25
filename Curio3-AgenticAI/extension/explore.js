'use strict'
// Both views use the workspace store. Indices in button actions never contain user text.
icons.folder='<path d="M3 7V5a2 2 0 0 1 2-2h5l3 3h6a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Zm0 2h18"/>'
icons.stars='<circle cx="5" cy="8" r="2.3"/><circle cx="17" cy="5" r="2.3"/><circle cx="19" cy="17" r="2.3"/><circle cx="8" cy="19" r="2.3"/><path d="m7 7 8-2m2 2 2 8M7 9l10 7m-11-6 2 7"/>'
let folderOpen=null,skyTopic=null,clusters=[]
const folderNames=()=>[...new Set([...db.collections,...items.map(x=>x.collection)].filter(c=>typeof c==='string'&&c.length))].sort((a,b)=>a.localeCompare(b))
const countItems=n=>n+' '+(n===1?'discovery':'discoveries')
const searchBox=(label)=>'<div class="exploreSearch">'+i('search',17)+'<input type="search" id="browseSearch" aria-label="'+label+'" placeholder="'+label+'"></div>'
function collectionField(x,n){
 const choices=folderNames().map(c=>'<option '+(x.collection===c?'selected':'')+' value="'+esc(c)+'">'+esc(c)+'</option>').join('')
 return '<label for="moveTo">Collection</label><div class="row moveRow"><select class="input" aria-label="Collection" id="moveTo"><option value="">Unfiled</option>'+choices+'</select>'+b('moveItem:'+n,'Move','pill tint')+'</div>'
}
function moveItem(n){
 const name=$('#moveTo').value
 if(name&&!db.collections.includes(name))db.collections.push(name)
 items[n].collection=name
 save(name?'Moved to '+name:'Removed from collection')
}
function folderForm(rename){
 modal(rename?'Rename collection':'New collection',field('Collection name','folderName','text',rename?folderOpen:'','maxlength="100" autocomplete="off"'),b('folderSave:'+Number(rename),rename?'Rename':'Create','pill primary'))
 const input=$('#folderName')
 input.select()
 input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();storeFolder(rename)}}
}
function storeFolder(rename){
 const val=$('#folderName').value.trim()
 const fail=msg=>{$('#sheet #error').textContent=msg}
 if(!val)return fail('Enter a collection name.')
 if(folderNames().some(c=>(!rename||c!==folderOpen)&&c.toLowerCase()===val.toLowerCase()))return fail('A collection with this name already exists.')
 if(rename){
  db.collections=db.collections.filter(c=>c!==folderOpen)
  for(const x of items)if(x.collection===folderOpen)x.collection=val
 }
 db.collections.push(val)
 folderOpen=val
 save(rename?'Collection renamed':'Collection created')
}
function removeFolder(){
 if(!folderOpen||!confirm('Delete “'+folderOpen+'”? Its discoveries will stay in your library.'))return
 db.collections=db.collections.filter(c=>c!==folderOpen)
 for(const x of items)if(x.collection===folderOpen)x.collection=''
 folderOpen=null
 save('Collection removed. All discoveries kept.')
}
function pickItems(){
 const options=items.map((x,j)=>'<label class="pick"><input type="checkbox" value="'+j+'" '+(x.collection===folderOpen?'checked':'')+'><span>'+esc(x.title||'Untitled discovery')+'<small>'+esc(x.collection||'Unfiled')+'</small></span></label>').join('')
 modal('Edit discoveries','<p class="sub meta">Checked items move to '+esc(folderOpen)+'. Unchecking an item here keeps it in your library.</p><input id="pickSearch" type="search" class="input" placeholder="Find a discovery" aria-label="Find a discovery"><div class="picker">'+options+'</div><p class="sub" id="pickTotal"></p>',b('folderUpdate','Save changes','pill primary'))
 const update=()=>{
  const q=$('#pickSearch').value.toLowerCase().trim()
  let visible=0,checked=0
  for(const label of sheet.querySelectorAll('.pick')){
   label.hidden=!label.textContent.toLowerCase().includes(q)
   if(!label.hidden)visible++
   if(label.firstChild.checked)checked++
  }
  $('#pickTotal').textContent=checked+' selected · '+visible+' shown'
 }
 $('#pickSearch').oninput=update
 $('.picker').onchange=update
 update()
}
function storePicked(){
 for(const choice of sheet.querySelectorAll('.pick input')){
  const x=items[+choice.value]
  if(choice.checked)x.collection=folderOpen
  else if(x.collection===folderOpen)x.collection=''
 }
 if(!db.collections.includes(folderOpen))db.collections.push(folderOpen)
 save('Collection updated')
}
function collectionPage(){
 const names=folderNames()
 if(folderOpen&&!names.includes(folderOpen))folderOpen=null
 if(folderOpen===null){
  const counts=new Map()
  for(const x of items)counts.set(x.collection||'',1+(counts.get(x.collection||'')||0))
  const tiles=names.concat(['']).map((c,j)=>{
   const tally=counts.get(c)||0
   const folder='<span aria-hidden="true" class="folderArt tone'+(c?j%6:6)+'"><span></span></span>'
   return b('folder:'+j,folder+'<strong>'+esc(c||'Unfiled')+'</strong><span class="sub">'+countItems(tally)+'</span>','folderTile')
  }).join('')
  return searchBox('Search collections')+'<div class="folderGrid">'+tiles+'</div><p id="noFolder" hidden>No matching collections.</p>'
 }
 const list=items.filter(x=>(x.collection||'')===folderOpen)
 const controls=folderOpen?'<div class="row">'+b('folderRename','Rename','text')+b('folderRemove','Delete','text danger')+'</div>':''
 const editButton=folderOpen&&items.length?b('folderItems',list.length?'Edit discoveries':'Add discoveries','pill tint'):''
 const hint=items.length?'Open a discovery to move it to a collection.':'Save a discovery to your library to get started.'
 return '<div class="between">'+b('view:7','‹ All collections','text')+controls+'</div>'+section(folderOpen||'Unfiled',editButton)+
  (list.length?searchBox('Search this collection')+'<div id="collectionList">'+list.map(row).join('')+'</div><p id="noFolder" hidden>No matching discoveries.</p>':
    empty(folderOpen&&items.length?'Choose Add discoveries to fill this collection.':folderOpen?hint:'No unfiled discoveries.'))
}
function bindExplorer(){
 for(const el of document.querySelectorAll('.skyChip'))el.setAttribute('aria-pressed',String(el.classList.contains('chosen')))
 const search=$('#browseSearch')
 if(!search)return
 const entries=Array.from(document.querySelectorAll('.folderTile,#collectionList .item'))
 const labels=folderOpen===null?entries.map(el=>el.querySelector('strong').textContent):
  items.filter(x=>(x.collection||'')===folderOpen).map(textOf)
 search.oninput=()=>{
  const q=search.value.trim().toLowerCase()
  entries.forEach((el,j)=>el.hidden=!labels[j].toLowerCase().includes(q))
  $('#noFolder').hidden=entries.some(el=>!el.hidden)
 }
}

// A topic represents one keyword match per discovery, using the Classic rules.
const themeNames=Object.keys(TOPICS).concat('Unsorted discoveries')
const hues=['#86caff','#d5a9ff','#ffbc86','#69e2d4','#b0b6ff','#ff9dbf','#d2e887','#b4c5de']
function skyPage(){
 clusters=themeNames.map((label,k)=>({label,k,list:[]}))
 for(const x of items)clusters[themeNames.indexOf(classify(x))].list.push(x)
 clusters=clusters.filter(t=>t.list.length).sort((a,b)=>b.list.length-a.list.length)
 if(!clusters.length)return empty('Save a discovery to see your first theme here.')
 if(!clusters.some(t=>t.k===skyTopic))skyTopic=null
 return '<div id="constellation">'+skyContent()+'</div>'
}
function updateSky(){
 $('#constellation').innerHTML=skyContent()
 bindExplorer()
 const chip=$('#constellation .chosen')
 if(chip)chip.focus({preventScroll:true})
}
function skyContent(){
 const current=clusters.find(t=>t.k===skyTopic)
 const list=current?current.list:items
 const W=880,H=448,cx=W/2,cy=210
 let paths='',nodes='',stars=''
 for(let k=1;k<145;k++){
  const sx=k*193%W,sy=k*k*19%443
  stars+='<circle cx="'+sx+'" cy="'+sy+'" r="'+(k%5===0?1.4:.75)+'" fill="white" opacity="'+(.13+k%7*.055)+'"/>'
 }
 const chips=[b('topic:-1','All · '+items.length,'skyChip'+(!current?' chosen':''))]
 clusters.forEach(({label,k,list},j)=>{
  const count=list.length,selected=skyTopic===k
  const ang=2*Math.PI*j/clusters.length-(clusters.length===1?0:Math.PI/2)
  const x=Math.round(cx+Math.cos(ang)*300),y=Math.round(cy+Math.sin(ang)*148)
  const colour=hues[k],r=Math.min(29,17+Math.sqrt(count)*2.2)
  const at=' data-act="topic:'+k+'"'
  paths+='<path d="M440 210L'+x+' '+y+'" stroke="'+colour+'" opacity="'+(selected ? .95 : .4)+'" stroke-width="'+(selected?2:1.3)+'"/>'
  const words=label.split(' '),line1=words.slice(0,-1).join(' '),line2=words.slice(-1)[0]
  nodes+='<g class="skyNode" transform="translate('+x+' '+y+')"'+at+'><title>'+esc(label)+' · '+countItems(count)+'</title><circle r="'+(r+14)+'" fill="'+colour+'" opacity=".08"/><circle r="'+(r+6)+'" stroke="'+(selected?'white':colour)+'" fill="none" opacity="'+(selected?1:.45)+'" stroke-width="'+(selected?2:1)+'"/><circle r="'+r+'" fill="'+colour+'"/><text y="6" fill="#102442" font-size="18">'+count+'</text><text y="49" font-size="16" fill="#f4f7ff">'+esc(line1)+'<tspan x="0" dy="1.12em">'+esc(line2)+'</tspan></text></g>'
  chips.push(b('topic:'+k,'<span class="skyKey key'+k+'"></span>'+esc(label)+' · '+count,'skyChip'+(selected?' chosen':'')))
 })
 const map='<div class="skyMap"><svg viewBox="0 0 880 '+H+'" aria-hidden="true" text-anchor="middle">'+stars+
  '<g fill="none" stroke="#a8ceff" opacity=".17"><ellipse cx="440" cy="210" rx="300" ry="148" stroke-dasharray="3 6"/><ellipse cx="440" cy="210" rx="205" ry="101"/><circle cx="440" cy="210" r="68"/></g>'+paths+
  '<g class="skyNode" data-act="topic:-1"><circle cx="440" cy="210" r="50" fill="#9ac5ff" opacity=".2"/><circle cx="440" cy="210" r="42" fill="#f5faff"/><text x="440" y="214" font-size="15" fill="#122b50">Library</text></g>'+nodes+'</svg></div>'
 return map+'<div class="skyChips">'+chips.join('')+'</div><p class="sub">Themes use local keyword matching. Choose a theme to see its discoveries.</p>'+section(current?current.label:'All discoveries','<span class="sub">'+countItems(list.length)+'</span>')+list.map(row).join('')
}

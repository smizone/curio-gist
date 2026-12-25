// Keep the classic Gist popup intact. Only capture source text after an explicit click.
(()=>{
 const open=hash=>chrome.tabs.create({url:chrome.runtime.getURL('studio.html'+hash)})
 $('workspace').onclick=()=>open('')
 async function captureForAgent(plan){
  try{
   const tab=await activeTab()
   if(!/^https?:/.test(tab.url||''))return open('#study')
   const [snapshot]=await chrome.scripting.executeScript({target:{tabId:tab.id},func:()=>{
    const youtube=/(^|\.)youtube\.com$/.test(location.hostname)
    const partial=window.getSelection()?.toString().trim()
    const transcript=youtube?[...document.querySelectorAll('ytd-transcript-segment-renderer')].map(el=>el.innerText.trim()).filter(Boolean).join('\n'):''
    const video=document.querySelector('video')
    return {url:location.href,title:document.title,selectedText:partial||'',transcript,youtube,
      minutes:video&&Number.isFinite(video.duration)?Math.ceil(video.duration/60):0}
   }})
   const page=snapshot.result
   const text=page.selectedText||page.transcript||(!page.youtube&&pageData?.url===page.url?pageData.text:'')||''
   if(text.length>120000)throw Error('Select a shorter passage or paste the transcript in Open Curio.')
   const store=JSON.parse(localStorage.getItem('curioData')||'{}')
   const list=store.discoveries??=[]
   let row=list.find(x=>x.url===page.url&&x.selectedText===page.selectedText)
   if(!row){row={id:crypto.randomUUID(),title:page.title,url:page.url,selectedText:page.selectedText,createdAt:new Date().toISOString()};list.unshift(row)}
   if(text)row.sourceText=text
   if(page.minutes)row.minutes=page.minutes
   else if(text&&!row.minutes)row.minutes=CurioGistLib.readingMinutes(text)
   if(plan)row.inReadingQueue=true
   writeStore(store)
   await open('#'+(plan?'plan':'study')+'='+encodeURIComponent(row.id))
  }catch(e){$('studioMsg').textContent='Capture failed. Open Curio to paste the text. '+e.message}
 }
 $('queueSave').onclick=()=>captureForAgent(true)
 $('study').onclick=()=>captureForAgent(false)
})()

(() => {
  const SKIP = ["nav","aside","footer","form","[role='navigation']","[role='complementary']","[role='contentinfo']","[aria-hidden='true']",".comments","#comments",".comment",".comments-area",".reference",".references",".footnotes",".footnote",".citation",".citations",".related",".related-posts",".share",".social",".newsletter",".cookie",".advertisement",".ads"];
  const badText = /\b(comments?|references?|footnotes?|bibliography|related articles|leave a reply|subscribe to|cookie settings)\b/i;
  const visible = el => { const s=getComputedStyle(el);const r=el.getBoundingClientRect();return s.display!=="none"&&s.visibility!=="hidden"&&r.width>0&&r.height>0; };
  const skip = el => {
    if (!el || !visible(el)) return true;
    if (SKIP.some(sel=>el.matches(sel)||el.closest(sel))) return true;
    const id=(el.id||"").toLowerCase(), cls=String(el.className||"").toLowerCase();
    if (/(comment|reference|footnote|breadcrumb|share|social|newsletter|cookie|advert|related)/.test(id+" "+cls)) return true;
    return false;
  };
  const tidy = s => String(s||"").replace(/\[\s*\d{1,3}\s*\]/g," ").replace(/\s+/g," ").trim();
  window.__curioGistExtract = () => {
    const selection=tidy(window.getSelection()?.toString()||"");
    const selected=selection.length>=300;
    const title=document.title||"Untitled page";
    const url=location.href;
    if (selected) return {title,url,text:selection,selected:true,elements:[]};
    const root=document.querySelector("article")||document.querySelector("main")||document.querySelector("[role='main']")||document.body;
    const nodes=[...root.querySelectorAll("h1,h2,h3,p,li,blockquote")].filter(el=>!skip(el));
    const seen=new Set(), elements=[];
    for (const el of nodes) {
      if (el.querySelector("p,li,blockquote") && el.tagName==="LI") { /* retain list item as a unit */ }
      const text=tidy(el.innerText||el.textContent);
      if (text.length<25 || badText.test(text) && text.length<100) continue;
      const key=text.toLowerCase(); if(seen.has(key))continue;seen.add(key);
      elements.push({text,tag:el.tagName.toLowerCase()});
    }
    return {title,url,text:elements.map(x=>x.text).join("\n\n"),selected:false,elements};
  };
  window.__curioGistJump = phrase => {
    const target=(String(phrase||"").toLowerCase().match(/[a-z][a-z'-]{2,}/g)||[]).filter(w=>w.length>3);
    const root=document.querySelector("article")||document.querySelector("main")||document.querySelector("[role='main']")||document.body;
    const candidates=[...root.querySelectorAll("h1,h2,h3,p,li,blockquote")].filter(el=>!skip(el));
    let best=null,bestScore=0;
    for(const el of candidates){const text=tidy(el.innerText||el.textContent).toLowerCase();if(text.length<25)continue;if(text.includes(tidy(phrase).toLowerCase()) && tidy(phrase).length >= 12){best=el;bestScore=1000;break;}const ws=new Set(text.match(/[a-z][a-z'-]{2,}/g)||[]);let score=0;target.forEach(w=>{if(ws.has(w))score++;});score=score/Math.max(1,Math.sqrt(target.length));if(score>bestScore){bestScore=score;best=el;}}
    if(!best||bestScore<.35)return false;
    best.scrollIntoView({behavior:"smooth",block:"center"});
    const old=best.style.outline,oldOffset=best.style.outlineOffset,oldBg=best.style.backgroundColor;
    best.style.outline="3px solid #20a092";best.style.outlineOffset="4px";best.style.backgroundColor="rgba(32,160,146,.10)";
    setTimeout(()=>{best.style.outline=old;best.style.outlineOffset=oldOffset;best.style.backgroundColor=oldBg;},2600);
    return true;
  };
})();

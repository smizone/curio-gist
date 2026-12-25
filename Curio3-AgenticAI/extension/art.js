const icons={
today:'<rect x="3" y="3" width="18" height="18" rx="4"/><path d="M3 9h18M8 3v3m8-3v3m-8 8h3m-3 3h6"/>',
lib:'<path d="M4 4v16m5-16v16m4-15 4-1 4 15-4 1z"/>',
queue:'<path d="M8 6h13M8 12h13M8 18h13M3 6h.2M3 12h.2M3 18h.2"/>',
heart:'<path d="M12 21 3.8 12.6C-2 6.4 6.3-.7 12 6.1 17.7-.7 26 6.4 20.2 12.6Z"/>',
plan:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
log:'<path d="M2 12h5l3-9 4 18 3-9h5"/>',
plus:'<path d="M5 12h14M12 5v14"/>',
search:'<circle cx="10.5" cy="10.5" r="7.5"/><path d="m16 16 5 5"/>',
side:'<rect x="2" y="4" width="20" height="16" rx="3"/><path d="M9 4v16"/>',
spark:'<path d="M10 4c1.3 7 2 8 8 9-6 1-6.7 2-8 9-1.3-7-2-8-8-9 6-1 6.7-2 8-9ZM19 2v6m-3-3h6"/>',
chrome:'<circle cx="12" cy="12" r="9.6"/><circle cx="12" cy="12" r="4"/><path d="M12 8h8.6m-5.1 6-4.4 7.5M8.5 14 4 6.5"/>',
play:'<path fill="currentColor" d="M6 4 20 12 6 20Z"/>',
video:'<rect x="2" y="5" width="20" height="14" rx="4"/><path fill="currentColor" d="m10 9 5 3-5 3Z"/>',
bookmark:'<path d="M5 21V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16l-7-5Z"/>',
book:'<path d="M12 6C9 4 6 4 2 5v14c4-1 7-1 10 1 3-2 6-2 10-1V5c-4-1-7-1-10 1Zm0 0v14"/>',
note:'<path d="M4 3h11l5 5v13H4ZM14 3v6h6M8 13h8m-8 4h5"/>',
check:'<path d="m4 12 5 5L20 6"/>',
reset:'<path d="M3 5v6h6M3 11a9 9 0 1 1 2 7"/>',
close:'<path d="m6 6 12 12M6 18 18 6"/>',
eye:'<path d="M2 12Q12-3 22 12 12 27 2 12Z"/><circle cx="12" cy="12" r="3"/>',
print:'<path d="M6 9V3h12v6M6 17H3V9h18v8h-3M6 14h12v7H6Z"/>',
bulb:'<path d="M9 18h6C15 14 19 14 19 9a7 7 0 1 0-14 0c0 5 4 5 4 9Zm1 3h4"/>',
minus:'<path d="M5 12h14"/>'
}
function i(n,s=20){return '<svg width="'+s+'" height="'+s+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+icons[n]+'</svg>'}
const mark='<span class="mark"><svg viewBox="0 0 40 40">'+Array.from({length:10},(_,j)=>'<ellipse cx="20" cy="10.5" rx="2.6" ry="6.9" transform="rotate('+j*36+' 20 20)" fill="white" opacity="'+(1-.052*j)+'"/>').join('')+'</svg></span>'
// A layered landscape. Each illustration is drawn once at high resolution.
let gallery={}
function art(k){
 if(gallery[k])return gallery[k]
 let seed=k*923+41;function rand(){seed=seed*16807%2147483647;return seed/2147483647}
 const c=document.createElement('canvas'),w=k?720:2000,h=k?530:660
 c.width=w;c.height=h;const ctx=c.getContext('2d')
 let p=[
 ['#80b9ed','#ffdec6','#fff8e4','#a5adcd','#7c92bc','#536fa0','#315881','#173966','#0b2447'],
 ['#e7a671','#fff3ce','#fffbe7','#f8bc83','#ee926c','#cf674f','#a53b38','#692a37','#431c2c'],
 ['#82beb8','#fceabc','#fffbd9','#b4c5a2','#7eac98','#448783','#25646a','#143e51','#092d3e'],
 ['#9889ce','#fbcadc','#fff9f0','#d8a8d3','#ac8fc9','#8070b5','#5e4a91','#322c62','#1c1c44'],
 ['#86c2d9','#f9ebcc','#ffffeb','#9bbbd1','#659bbd','#417fab','#215683','#173a59','#122845']
 ][k]
 const grad=(a,b,end=h)=>{let g=ctx.createLinearGradient(0,0,0,end);g.addColorStop(0,a);g.addColorStop(1,b);return g}
 ctx.fillStyle=grad(p[0],p[1],h*.48);ctx.fillRect(0,0,w,h)
 let x=w*(k?.61:.735),y=h*.30,r=h*(k?.115:.088)
 let glow=ctx.createRadialGradient(x,y,r,x,y,r*4.4);glow.addColorStop(0,'#fff3da88');glow.addColorStop(1,'#ffe6c700');ctx.fillStyle=glow;ctx.fillRect(0,0,w,h)
 ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=p[2];ctx.fill()
 function pine(x,y,v,color){
 ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(x,y-v)
 for(let j=1;j<=10;j++){let a=v*j/10;ctx.lineTo(x+a*(.095+rand()*.095),y-v+a);ctx.lineTo(x+a*.05,y-v+a*.92)}
 ctx.lineTo(x,y+v*.03)
 for(let j=10;j>=1;j--){let a=v*j/10;ctx.lineTo(x-a*(.095+rand()*.095),y-v+a);ctx.lineTo(x-a*.05,y-v+a*.82)}ctx.fill()
 }
 let lines=[
 [.29,.3,.22,.36,.28,.34,.24,.39,.49,.35,.48,.4,.32,.46,.36,.43,.39],
 [.28,.35,.38,.46,.36,.49,.44,.48,.4,.47,.53,.49,.54,.44,.49,.42,.31],
 [.31,.45,.32,.45,.52,.57,.54,.44,.52,.6,.64,.59,.54,.57,.49,.42,.46],
 [.49,.43,.53,.51,.59,.62,.67,.63,.6,.66,.74,.69,.63,.61,.59,.53,.47],
 [.63,.66,.62,.68,.71,.78,.77,.74,.71,.76,.81,.83,.79,.74,.66,.64,.59],
 [.7,.72,.81,.75,.82,.83,.88,.84,.86,.9,.97,.93,.91,.85,.81,.75,.68]]
 for(let l=0;l<6;l++){
 let knots=lines[l],coords=[],offset=rand()*8
 for(let t=0;t<=w;t++){
 let u=t/w*15.999,j=Math.floor(u),q=u-j
 let yy=k?.4+.102*l+.092*Math.sin(t/w*5+offset)+.024*Math.sin(t/w*11+offset):knots[j]*(1-q)+knots[j+1]*q
 for(let z=1;z<=6;z++){yy+=Math.sin(t/w*45*Math.pow(2,z)+offset*z*81)*.026/Math.pow(1.83,z)}
 coords.push(yy*h)
 }
 let g=ctx.createLinearGradient(0,h*(.34+.10*l),0,h*(.61+.095*l));g.addColorStop(0,p[3+l]);g.addColorStop(1,l<5?p[3+l]+'66':p[8])
 ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(0,h);coords.forEach((v,a)=>ctx.lineTo(a,v));ctx.lineTo(w,h);ctx.fill()
 if(l>2&&k!=1)for(let t=0;t<w;t+=2)pine(t,coords[t]+4,(.2+rand())*(l-2)**2*h*.01,p[3+l])
 }
 if(!k)for(let j=0;j<34;j++){let a=Math.floor(w*(.80+rand()*.21));pine(a,h*1.04,h*(.06+rand()*.54*(a/w-.78)*4.6),p[8])}
 ctx.strokeStyle=p[7];ctx.lineWidth=2.7;ctx.lineCap='round'
 for(let j=0;j<5;j++){let a=w*(k?.21:.58)+j*19+rand()*37,b=h*.18+rand()*47,z=4+rand()*7;ctx.beginPath();ctx.moveTo(a-z,b-z*.4);ctx.quadraticCurveTo(a-z*.4,b-z*.4,a,b);ctx.quadraticCurveTo(a+z*.23,b-z*.55,a+z,b-z*.62);ctx.stroke()}
 let im=ctx.getImageData(0,0,w,h);for(let a=0;a<im.data.length;a+=4){let v=(rand()-.5)*12;for(let j=0;j<3;j++)im.data[a+j]+=v}ctx.putImageData(im,0,0)
 return gallery[k]=c.toDataURL('image/jpeg',.92)
}

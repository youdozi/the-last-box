'use strict'
// Draws our original pictures with small movement laid on top. Coordinates are those of the 1600 x 900 paintings.
const Scene=(()=>{
 const cv=document.getElementById('art'),front=cv.getContext('2d'),tmp=document.createElement('canvas'),{sin,cos,PI,min,max,floor}=Math
 const names=['bell','bellhome','crossing','home','kitchen','lamp','lamphome','late','ledger','loaf','loafhome','title'],img={}
 const STARS={title:[[832,72],[1589,77],[1518,95],[95,137],[125,142],[134,142],[155,136],[174,135],[197,141],[223,135],[242,141],[252,135],[267,141],[303,135],[307,137],[346,135],[388,139],[396,135],[1321,136],[181,139],[204,138],[274,138],[216,143],[228,144],[303,143],[340,144],[351,143],[173,141],[95,144],[155,144],[179,146],[201,143],[273,147],[372,146],[826,143],[173,148],[204,148],[99,149],[160,149],[391,149],[300,149],[89,150],[149,150],[346,151],[1563,205],[769,256],[802,281],[1573,288],[1423,291],[1096,296],[1536,296],[828,300]],late:[[143,41],[1014,44],[183,68],[1531,79],[957,89],[1580,94],[709,96],[2,97],[582,98],[949,98],[1587,110],[1476,120],[1151,137],[194,141],[259,144],[1467,159],[1433,167],[588,180],[1409,179],[875,193],[463,196],[848,198],[1517,223],[133,238],[222,254],[121,255],[619,262],[1576,284],[203,292],[640,291],[1000,298],[1478,299],[1330,299],[544,303]],home:[[20,51],[927,56],[790,64],[997,71],[1334,74],[1430,96],[205,115],[596,121],[1134,127],[718,158],[1525,159],[609,159],[618,169],[907,197],[61,203],[1371,203],[45,204],[51,204],[208,204],[218,205],[1349,206],[1362,204],[1525,204],[34,207],[225,207],[1536,206],[229,208],[1543,210],[28,212],[233,210],[1337,211],[1340,214],[1538,215],[226,215],[1344,215],[38,216],[222,216],[1351,216],[1531,216],[1559,220],[70,220],[1383,220],[1492,220],[1496,220],[1400,221],[1292,235],[572,243],[643,243],[574,262],[525,275],[592,281],[775,287],[845,288],[1099,291],[133,297],[79,303]],bellhome:[[1211,48],[35,60],[565,60],[551,64],[88,75],[322,91],[724,96],[653,114],[1509,115],[748,140],[864,153],[1177,156],[283,161],[305,166],[775,164],[694,169],[1303,184],[859,195],[61,203],[1371,203],[45,204],[51,204],[207,204],[218,205],[1349,206],[1362,204],[1524,204],[34,207],[227,207],[1537,207],[28,212],[233,210],[1337,211],[1543,210],[1340,214],[226,215],[1343,215],[1536,215],[38,216],[221,216],[1531,216],[1538,220],[182,220],[1383,220],[718,226],[318,241],[920,240],[1371,257],[789,259],[1140,259],[1311,270],[630,297],[749,308]],lamphome:[[273,41],[1422,41],[245,52],[646,56],[935,73],[1542,75],[489,99],[449,101],[28,100],[89,103],[529,144],[482,146],[61,203],[704,205],[1367,203],[45,204],[54,204],[219,205],[479,206],[1349,206],[1520,204],[1526,205],[34,207],[225,207],[1536,206],[229,208],[532,209],[1542,210],[28,212],[233,210],[1337,211],[1340,214],[1540,214],[226,215],[1344,215],[1536,215],[221,216],[1351,216],[1531,216],[71,220],[1383,220],[1492,220],[90,221],[1400,221],[916,225],[450,235],[890,247],[676,255],[339,292],[1458,297]],loafhome:[[1118,47],[161,52],[33,70],[520,80],[411,85],[1304,90],[1543,88],[163,103],[696,107],[425,156],[940,157],[1513,157],[259,162],[413,162],[1511,164],[429,186],[61,203],[1367,203],[43,205],[51,204],[209,204],[216,204],[1349,206],[1517,204],[1526,204],[222,205],[34,207],[225,207],[1541,209],[229,208],[29,212],[233,210],[1337,210],[1342,214],[227,215],[1536,215],[39,216],[221,216],[1349,216],[1532,216],[182,220],[1383,220],[1494,220],[78,229],[567,238],[196,251],[1294,252],[1523,252],[55,259],[609,262],[1230,263],[498,272],[76,303],[747,305],[191,304]]}
 const night=['title','late','home','bellhome','lamphome','loafhome']
 // where to look when the window is not 16:9: [x, y] from 0 to 1
 const look={title:[0,.25],crossing:[.55,.3],late:[.3,.35],ledger:[.5,.2],kitchen:[.55,.5],home:[.36,.5],bell:[.5,.2],lamp:[.5,.2],loaf:[.5,.2],bellhome:[.52,.45],lamphome:[.52,.45],loafhome:[.52,.5]}
 // water: left, top, right, bottom, and shapes to keep dry
 const water={crossing:[0,468,1600,900,[[575,440,1130,575]]],late:[0,468,1600,900,[[190,470,745,600]]],title:[760,468,1600,900,[[850,430,1400,530],[570,690,1130,900]]],kitchen:[20,468,1560,524,[[270,440,1400,560]]],home:[20,468,1560,524,[[240,430,770,560]]],bellhome:[20,468,1560,524,[[700,420,940,560]]],lamphome:[20,468,1560,524,[[720,420,930,560]]],loafhome:[20,468,1560,524,[[670,430,970,560]]]}
 const hang=[[130,211],[1440,211]],flame={kitchen:[1288,504],lamphome:[820,497],lamp:[800,346]}
 // raise the picture a little where the words would cover something that matters
 const lift={kitchen:100,home:70,bellhome:80,lamphome:80,loafhome:80,bell:66,lamp:66,loaf:66,late:16,crossing:10}
 const slot=(i,n)=>{const v=sin(i*127.1+n*311.7)*43758.5453;return v-floor(v)}
 let x=front,W=0,H=0,cur='title',old='',fade=1,calm=false,T=0,ring=9,flash=null,dirty=true,ready
 ready=Promise.all(names.map(n=>new Promise(r=>{const i=new Image();i.onload=i.onerror=()=>{img[n]=i;dirty=true;r()};i.src='art/'+n+'.webp'})))
 function size(){const r=cv.getBoundingClientRect(),d=min(2,devicePixelRatio||1,2560/max(1,r.width));W=max(1,Math.round(r.width*d));H=max(1,Math.round(r.height*d));if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H}dirty=true}
 function frame(n){ // how the painting sits in the window
  const a=W/H,[fx,fy]=look[n],whole=n==='title'&&a<1.25,s0=whole?W/1600:max(W/1600,H/900),drift=calm||whole?1:1.025+.012*sin(T*.05+n.length),s=s0*drift
  const free=(size,span)=>size-span,px=whole?0:free(W,1600*s)*(fx+(calm?0:.1*sin(T*.037+n.length)*(a<1.6?0:1))),py=whole?0:free(H,900*s)*fy
  return{s,x:px,y:py-(a>.84?(lift[n]||0)*s:0),whole,up:a>.84&&lift[n]}
 }
 function glow(X,Y,r,c,a){const g=x.createRadialGradient(X,Y,0,X,Y,r);g.addColorStop(0,'rgba('+c+','+a+')');g.addColorStop(1,'rgba('+c+',0)');x.fillStyle=g;x.fillRect(X-r,Y-r,2*r,2*r)}
 function life(n){
  if(calm)return
  const dark=night.includes(n),w=water[n]
  if(STARS[n])STARS[n].forEach(([a,b],i)=>{const k=max(0,sin(T*(.5+slot(i,1))+i*2.3));if(k>.55){x.globalAlpha=(k-.55)*1.5;x.fillStyle='#fff6da';x.fillRect(a-4,b-.6,8,1.2);x.fillRect(a-.6,b-4,1.2,8);x.globalAlpha=1}})
  if(w){
   x.save();x.beginPath();x.rect(w[0],w[1],w[2]-w[0],w[3]-w[1]);for(const [a,b,c,d] of w[4]){x.rect(a,b,c-a,d-b)}x.clip('evenodd')
   const tall=w[3]-w[1],n1=tall>100?70:16
   for(let i=0;i<n1;i++){const life=3+slot(i,2)*4,p=T/life+slot(i,3),k=p%1,seed=i+97*floor(p),sun=i%3===0
    const X=sun?1050+(slot(seed,4)-.5)*230:w[0]+slot(seed,4)*(w[2]-w[0]),Y=w[1]+4+slot(seed,5)**1.3*(tall-8),near=(Y-468)/432,L=(16+slot(seed,6)*70)*(.5+near)
    x.globalAlpha=sin(k*PI)*(sun?.75:.45);x.strokeStyle=sun?(dark?'#ffb85c':'#ffd89a'):dark?'#5f9c97':'#b5d5bb';x.lineWidth=1.4+near*2.6;x.lineCap='round';x.beginPath();x.moveTo(X-L/2+k*14,Y);x.lineTo(X+L/2+k*14,Y);x.stroke()}
   x.restore();x.globalAlpha=1
  }
  if(['kitchen','home','bellhome','lamphome','loafhome'].includes(n))hang.forEach(([a,b],i)=>glow(a,b+6,210,'255,184,92',(dark?.2:.13)+.02*sin(T*1.3+i*2)))
  if(dark)glow(1050,207,230,'255,237,195',.1+.02*sin(T*.4))
  if(flame[n]){const f=1+.09*sin(T*7.1)+.06*sin(T*11.7)+.05*sin(T*3.1),[a,b]=flame[n];glow(a,b,(n==='lamp'?230:170)*f,'255,196,104',.34);x.fillStyle='rgba(255,250,225,.5)';x.beginPath();x.ellipse(a,b,20*f,33*(2-f),0,0,2*PI);x.fill()}
  if(['bell','lamp','loaf'].includes(n)){ // the rings over each keepsake answer the sound
   const p=ring<3.2?ring/3.2:(T*.09)%1,g=ring<3.2?.95:.4;for(let i=0;i<7;i++){const d=Math.abs(i/6-p*1.3),k=max(0,1-d*4.2)*g;if(k){x.globalAlpha=k;x.strokeStyle='#b5d5bb';x.lineWidth=3;x.beginPath();x.ellipse(800,332,270+i*28,268+i*24,0,190*PI/180,345*PI/180);x.stroke()}}x.globalAlpha=1}
  if(n==='loaf'||n==='kitchen'){const [a,b,z]=n==='loaf'?[800,285,1]:[415,535,.7];x.lineCap='round';for(let i=-1;i<2;i++){const p=(T*.13+i*.31+1)%1;x.globalAlpha=sin(p*PI)*.3;x.strokeStyle='#ffedc3';x.lineWidth=7*z;x.beginPath();for(let k=0;k<12;k++){const Y=b-(p*70+k*7)*z,X=a+(i*44+sin(k*.55+T*.9+i)*9)*z;k?x.lineTo(X,Y):x.moveTo(X,Y)}x.stroke()}x.globalAlpha=1}
  if(n==='kitchen'){for(let i=0;i<18;i++){const p=(T*(.01+slot(i,8)*.014)+slot(i,9))%1,X=200+slot(i,7)*1200+sin(T*.3+i)*30,Y=120+p*420;x.globalAlpha=sin(p*PI)*.4;x.fillStyle='#fff3cf';x.beginPath();x.arc(X,Y,2.2,0,7);x.fill()}x.globalAlpha=1}
 }
 function paint(n,a){
  const i=img[n];if(!i||!i.naturalWidth)return;const f=frame(n)
  if(a<1){ // the arriving picture is drawn whole, movement included, then laid over the old one
   if(tmp.width!==W||tmp.height!==H){tmp.width=W;tmp.height=H}
   x=tmp.getContext('2d');x.setTransform(1,0,0,1,0,0);x.fillStyle='#162636';x.fillRect(0,0,W,H);paint(n,1);x=front;x.globalAlpha=a;x.drawImage(tmp,0,0);x.globalAlpha=1;return}
  x.save()
  x.translate(f.x,f.y);x.scale(f.s,f.s);x.drawImage(i,0,0,1600,900);if(f.up&&/kitchen|home/.test(n))x.drawImage(i,0,600,1280,120,0,899.5,1600,150);if(f.whole){const g=x.createLinearGradient(0,780,0,901);g.addColorStop(0,'rgba(22,38,54,0)');g.addColorStop(1,'#162636');x.fillStyle=g;x.fillRect(0,780,1600,122)}life(n);x.restore()
 }
 function draw(dt){
  if(!calm)T+=dt;ring+=dt;const moving=!calm||fade<1||flash
  if(fade<1)fade=min(1,fade+dt/(calm?.25:1.1))
  if(flash){flash.t+=dt;if(flash.t>flash.seq.length*.5+.3)flash=null}
  if(!moving&&!dirty)return;dirty=false
  x.setTransform(1,0,0,1,0,0);x.fillStyle='#162636';x.fillRect(0,0,W,H)
  if(fade<1&&old){paint(old,1);paint(cur,fade*fade*(3-2*fade))}else paint(cur,1)
  if(flash){const j=floor(flash.t/.5),c=flash.seq[j],k=flash.t/.5%1;if(c){const g=x.createRadialGradient(W/2,H*.4,0,W/2,H*.4,max(W,H)*.6),a=(calm?.22:.34)*sin(min(1,k*1.15)*PI)**.7;g.addColorStop(0,'rgba('+c+','+a+')');g.addColorStop(1,'rgba('+c+',0)');x.fillStyle=g;x.fillRect(0,0,W,H)}}
 }
 addEventListener('resize',size);size()
 return{ready,draw,size,get art(){return cur},show(n,now){if(n===cur)return;old=cur;cur=n;fade=now?1:0;dirty=true},ring(){ring=0},lamp(seq){const c={a:'255,176,64',b:'84,170,255',r:'214,70,52'};flash={t:0,seq:[...seq].map(k=>c[k])}},set calm(v){calm=v;dirty=true}}
})()

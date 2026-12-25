'use strict'
// The Last Box player: pages, answers, back-log, saves and settings.
const $=id=>document.getElementById(id)
const KEY='the-last-box-player-1',ENDS=['bellend0','bellend1','lampend0','lampend1','loafend0','loafend1']
let store={auto:null,slots:[null,null,null],seen:{},ends:[],tried:{},set:{}},kept=true
try{const d=JSON.parse(localStorage.getItem(KEY));if(d&&typeof d==='object')store={...store,...d}}catch{kept=false}
const set=Object.assign({speed:55,size:1,volume:70,mute:false,calm:matchMedia('(prefers-reduced-motion: reduce)').matches},store.set);store.set=set
function keep(){try{localStorage.setItem(KEY,JSON.stringify(store));kept=true}catch{kept=false}}

// where the story is: node id, first line of the page, first line of the next page
let at=null,from=0,to=0,path=[],words=[],shown=0,run=0,total=0,ready=false,skip=false,lastSkip=0,guard=0,clock=0

const route=k=>/^(bell|lamp|loaf)/.exec(k)?.[1]
function propFor(k,i){
 if(k==='start')return['post','front','front',''][i]
 if(k==='letter')return i===0||i===9?'front':i>9&&i<13?'back':''
 if(k==='dock'||k==='which'||k==='wrong1'||k==='wrong2')return'slip'
 if(k==='track')return i?'slip':''
 if(/windows$/.test(k)||/boat$/.test(k)&&i>7||STORY[k].t==='A different delivery')return'known'
 return''
}
const CUES={start:{0:'envelope'},intro:{0:'coins'},letter:{0:'paper',10:'paper'},memory:{0:'paper'},dock:{0:'paper',5:'pencil'},bellmem:{0:'bell',3:'call'},lampmem:{0:'lamp'},loafmem:{0:'loaf',6:'horn'},bell:{0:'paper',6:'door'},lamp:{0:'lamp'},loaf:{0:'loaf'},bell0:{3:'knock'},bella1:{0:'door'},bellflat:{1:'bell',3:'callfar'},bellend0:{1:'door',5:'bell'},loafend0:{1:'knock'}}
function cueFor(k,i){
 if(CUES[k]?.[i])return CUES[k][i]
 if(/boat$/.test(k))return{0:'ticket',2:'horn',8:'paper'}[i]
 if(/letters$/.test(k))return{0:'paper'}[i]
 if(/change$/.test(k))return{0:'count',1:'phone',15:'chain'}[i]
 if(/arrival$/.test(k))return{0:'door'}[i]
}
function bedFor(k,i){
 if(['track','which','wrong1','wrong2','again'].includes(k))return'river'
 const r=route(k);if(!r||/mem$/.test(k))return'bakery'
 if(k===r)return i>=STORY[k].l.length-1?'river':'bakery'
 return/(arrival|flat|final|end\d)$/.test(k)?'room':'ferry'
}
function musicFor(k){
 const e=ENDS.indexOf(k);if(e>=0)return'end'+(e+1);if(k==='again')return Sound.music_
 if(k==='right')return'tune';if(/(letters|math|debt|drain)$/.test(k)&&route(k))return'letters';return''
}
const isHead=s=>/^Ending \d of 6 /.test(s)||/^The End\b/.test(s)
const narrow=()=>innerWidth<620||innerHeight<480
function pageEnd(k,i){ // several short lines share a page, so there are fewer clicks before the first choice
 const l=STORY[k].l,room=narrow()?210:300;let n=0,c=0,j=i
 while(j<l.length){const s=l[j][0];if(j>i&&(propFor(k,j)!==propFor(k,i)||/^The End\b/.test(s)||n>=3||c+s.length>room||bedFor(k,j)!==bedFor(k,i)))break;if(!isHead(s))n++;c+=s.length;j++}
 return j
}
function lineEl([text,who],reveal){
 const p=document.createElement('p');p.className='ln'
 if(who){const b=document.createElement('b');b.textContent=who;p.append(b);if(reveal){b.className='w';words.push({e:b,at:total})}
  if(who==='Kit')p.classList.add('kit');if(who==='Me')p.classList.add('me')
  if(/^(BLUE PENCIL|MUM|KIT, AGE NINE)$/.test(who))p.classList.add('note');if(who==='MR VALE')p.classList.add('board')}
 if(isHead(text)||/^ONE FOR THE/.test(text))p.classList.add('head')
 const s=document.createElement('span');s.className='say'
 if(!reveal)s.textContent=text
 else text.split(/(\s+)/).forEach(w=>{if(!w)return;if(/^\s+$/.test(w)){s.append(w);return}const e=document.createElement('span');e.className='w';e.textContent=w;s.append(e);words.push({e,at:total});total+=w.length+1})
 p.append(s);return p
}
function scene(k,i,now){
 const n=STORY[k];if(n.bg)Scene.show(n.bg,now);Props.show(propFor(k,i));Sound.place(bedFor(k,i));Sound.music(musicFor(k));$('chapter').textContent=n.t.replace(/\s{2,}/g,'  ')
}
function backdrop(k){ // pictures stay until another replaces them, so look back along the path
 if(STORY[k].bg)return STORY[k].bg;for(let i=path.length-1;i>=0;i--)if(STORY[path[i][0]].bg)return STORY[path[i][0]].bg;return'kitchen'
}
function show(k,i=0,now=false){
 at=k;from=i;const n=STORY[k];words=[];total=0;run=0;shown=0;ready=false;guard=performance.now()
 document.body.classList.remove('attitle');$('cover').hidden=true;$('panel').hidden=false;$('text').textContent='';$('choices').textContent='';$('next').classList.remove('show');$('panel').scrollTop=0
 scene(k,i,now);$('panel').classList.toggle('asking',!!n.c)
 if(n.c){
  const p=document.createElement('p');p.className='ln wide';const s=document.createElement('span');s.className='say';s.textContent=n.p;p.append(s);$('text').append(p);to=0;ready=true;skip=false
  n.c.forEach(([t,next],j)=>{const b=document.createElement('button');b.className='slip'+(store.tried[k]?.includes(j)?' tried':'');b.textContent=t.replace(/\s{2,}/g,'  ');b.onclick=e=>{e.stopPropagation();pick(j)};$('choices').append(b)})
 }else{
  to=pageEnd(k,i);const seen=(store.seen[k]||0)>=to
  for(let j=i;j<to;j++){const a=words.length,p=lineEl(n.l[j],true),c=cueFor(k,j);if(c&&words[a])words[a].cue=c;if(!n.l.slice(i,to).some(l=>l[1]))p.classList.add('wide');$('text').append(p);total+=14}
  if(ENDS.includes(k)&&!store.ends.includes(k))store.ends.push(k)
  if(!seen)skip=false;if(!set.speed||skip)finish()
 }
 const last=path[path.length-1];if(!last||last[0]!==k||last[1]!==i)path.push([k,i,n.c?-1:to]);else last[2]=n.c?-1:to
 store.auto={k,i,path};if(!n.c)store.seen[k]=Math.max(store.seen[k]||0,to);keep();tools()
}
function cue(c){Sound.cue(c);if(/^(bell|call)$/.test(c))Scene.ring()}
function finish(){words.forEach(w=>{if(!w.e.classList.contains('in')){w.e.classList.add('in');if(w.cue&&!skip)cue(w.cue)}});shown=words.length;ready=true;$('next').classList.add('show')}
function advance(){
 if(!at||STORY[at].c||performance.now()-guard<80)return
 if(!ready){finish();return}
 if(to<STORY[at].l.length)show(at,to);else show(STORY[at].to)
}
function pick(j){
 if(performance.now()-guard<250)return;const n=STORY[at];if(!n.c||!n.c[j])return
 path[path.length-1][2]=-2-j;(store.tried[at]=store.tried[at]||[]).includes(j)||store.tried[at].push(j)
 const task=/task$/.exec(at)&&at.slice(4);if(!(task&&Sound.answer(at,j)))Sound.cue('tap');if(at==='lamptask')Scene.lamp(['aba','brb','bab'][j]);if(at==='belltask')Scene.ring()
 const next=n.c[j][1];if(next==='start')path=[];show(next)
}
function begin(){path=[];Sound.start();show('start',0)}
function open(s){if(!s||!STORY[s.k])return;path=JSON.parse(JSON.stringify(s.path||[]));path.pop();Scene.show(backdrop(s.k),true);Sound.start();show(s.k,Math.min(s.i,(STORY[s.k].l?.length||1)-1),true)}
function cover(){
 at=null;skip=false;document.body.classList.add('attitle');$('panel').hidden=true;$('cover').hidden=false;$('chapter').textContent='';Scene.show('title');Props.show('');Sound.place('river');Sound.music('title')
 $('tcontinue').hidden=!store.auto;$('tbegin').textContent=store.auto?'Start from the beginning':'Begin'
 const f=ENDS.filter(k=>store.ends.includes(k));$('found').textContent=f.length?f.length+' of 6 endings found':''
 $('found').title=f.map(k=>STORY[k].l[0][0].split('/')[1].trim()).join(', ');tools()
}
function tools(){
 $('bskip').disabled=!at||!!STORY[at].c||!(skip||canSkip());$('bskip').classList.toggle('on',skip)
 $('bmute').textContent=set.mute?'Sound off':'Sound on';$('bmute').setAttribute('aria-pressed',String(set.mute))
}
function canSkip(){if(!at||STORY[at].c)return false;const n=STORY[at];if(to<n.l.length)return(store.seen[at]||0)>=pageEnd(at,to);const x=STORY[n.to];return!!x.c||(store.seen[n.to]||0)>=pageEnd(n.to,0)}

// saves and settings
function apply(){document.documentElement.style.setProperty('--z',set.size);document.body.classList.toggle('calm',set.calm);Scene.calm=set.calm;Sound.volume=set.volume/100;Sound.muted=set.mute;$('volume').value=set.volume;$('mute').checked=set.mute;$('calm').checked=set.calm
 for(const n of ['speed','size'])for(const r of document.getElementsByName(n))r.checked=+r.value===set[n];keep();tools()}
const label=s=>{const n=STORY[s.k];return n.t.replace(/\s{2,}/g,'  ')+(s.when?'  ·  '+new Date(s.when).toLocaleString('en-GB',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}):'')}
function slots(){
 $('slots').textContent='';store.slots.forEach((s,i)=>{const li=document.createElement('li'),t=document.createElement('span'),a=document.createElement('button'),b=document.createElement('button');t.textContent=(i+1)+'.  '+(s?label(s):'Empty')
  a.textContent='Save';a.disabled=!at;a.setAttribute('aria-label','Save in slot '+(i+1));a.onclick=()=>{store.slots[i]={...JSON.parse(JSON.stringify(store.auto)),when:Date.now()};keep();slots()}
  b.textContent='Load';b.disabled=!s;b.setAttribute('aria-label','Load slot '+(i+1));b.onclick=()=>{$('menu').close();open(s)};li.append(t,a,b);$('slots').append(li)})
 if(!kept){const li=document.createElement('li');li.textContent='This browser is not keeping saves. They will last until you close the page.';$('slots').append(li)}
}
function menu(){skip=false;slots();$('mback').textContent=at?'Back to the story':'Back';$('mrestart').hidden=$('mtitle').hidden=!at;if(!$('menu').open)$('menu').showModal()}
function log(){
 skip=false;const o=$('lines');o.textContent='';let last=''
 for(const [k,i,e] of path){const n=STORY[k];if(k!==last){const h=document.createElement('h3');h.textContent=n.t.replace(/\s{2,}/g,'  ');o.append(h);last=k}
  if(n.c){const p=document.createElement('p');p.textContent=n.p;o.append(p);if(e<=-2){const c=document.createElement('p');c.className='chose';c.textContent='› '+n.c[-2-e][0].replace(/\s{2,}/g,'  ');o.append(c)}}
  else for(let j=i;j<e;j++)o.append(lineEl(n.l[j],false))}
 $('log').showModal();$('log').scrollTop=$('log').scrollHeight
}
function mute(v=!set.mute){set.mute=v;Sound.start();apply()}
const root=document.documentElement,full=root.requestFullscreen||root.webkitRequestFullscreen,isFull=()=>document.fullscreenElement||document.webkitFullscreenElement
function screen_(){try{const r=isFull()?(document.exitFullscreen||document.webkitExitFullscreen).call(document):full.call(root);r?.catch?.(()=>{})}catch{}}
if(!full)$('bfull').hidden=true
for(const e of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener(e,()=>{$('bfull').textContent=isFull()?'Leave full screen':'Full screen'})

$('tbegin').onclick=begin;$('tcontinue').onclick=()=>open(store.auto);$('tmenu').onclick=menu
$('bskip').onclick=()=>{skip=!skip;tools()};$('blog').onclick=log;$('bmute').onclick=()=>mute();$('bfull').onclick=screen_;$('bmenu').onclick=menu
$('mback').onclick=()=>$('menu').close();$('mrestart').onclick=()=>{$('menu').close();begin()};$('mtitle').onclick=()=>{$('menu').close();cover()};$('lclose').onclick=()=>$('log').close()
$('volume').oninput=e=>{set.volume=+e.target.value;if(set.volume&&set.mute)set.mute=false;Sound.start();apply()};$('mute').onchange=e=>mute(e.target.checked);$('calm').onchange=e=>{set.calm=e.target.checked;apply()}
for(const n of ['speed','size'])$(n).onchange=e=>{set[n]=+e.target.value;apply()}
for(const d of [$('menu'),$('log')])d.addEventListener('click',e=>{if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close()}})
let mouse=false // after a mouse or finger press, Space should move the story on, not press the last button again
document.addEventListener('pointerdown',()=>{mouse=true;Sound.start()});const letGo=()=>{if(mouse)setTimeout(()=>document.activeElement?.closest?.('#bar')&&document.activeElement.blur())}
$('bar').addEventListener('click',letGo);for(const d of ['menu','log'])$(d).addEventListener('close',letGo);document.addEventListener('touchend',()=>Sound.start())
document.addEventListener('click',e=>{if(e.target.closest('button,dialog,input,label'))return;if(skip){skip=false;tools();return}advance()})
document.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.metaKey||e.altKey)return;mouse=false;Sound.start();const open_=$('menu').open||$('log').open,k=e.key.toLowerCase()
 if(open_){if(k==='l'&&$('log').open)$('log').close();return}
 if(k==='escape'){e.preventDefault();if(skip){skip=false;tools()}else if(!isFull())menu();return}
 if(e.repeat)return
 if(k==='m')return mute();if(k==='f'&&full)return screen_();if(k==='l'&&at)return log()
 const b=[...$(at?'choices':'cover').querySelectorAll('button:not([hidden])')]
 if(!at&&(k===' '||k==='enter')&&!e.target.closest('button')){e.preventDefault();b[0].click();return} // Continue when there is a save, otherwise Begin
 if(b.length){
  if(at&&/^[1-4]$/.test(k)&&b[k-1]){e.preventDefault();return pick(k-1)}
  const d={arrowdown:1,arrowright:1,arrowup:-1,arrowleft:-1}[k];if(d){e.preventDefault();const i=b.indexOf(document.activeElement);b[i<0?(d>0?0:b.length-1):(i+d+b.length)%b.length].focus()}
  return
 }
 if((k===' '||k==='enter')&&!e.target.closest('button')){e.preventDefault();if(skip){skip=false;tools();return}advance()}
})
document.addEventListener('visibilitychange',()=>Sound.sleep(document.hidden))
addEventListener('resize',()=>Scene.size())

let before=0
function tick(ms){
 const dt=Math.min(.1,(ms-before)/1000||0);before=ms;clock+=dt;Scene.draw(dt);Sound.tick()
 if(at&&!ready&&!$('menu').open&&!$('log').open){run+=dt*set.speed;while(shown<words.length&&words[shown].at<=run){const w=words[shown++];w.e.classList.add('in');if(w.cue)cue(w.cue)}if(shown>=words.length)finish()}
 if(skip&&ready&&clock-lastSkip>.09){lastSkip=clock;if(canSkip()){guard=-1e3;advance()}else{skip=false;tools()}}
 requestAnimationFrame(tick)
}
apply();cover();Scene.ready.then(()=>requestAnimationFrame(tick))

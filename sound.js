'use strict'
// All sound is made here, from oscillators and noise, while the game runs. There are no audio files.
const Sound=(()=>{
 let ctx,master,wet,dry,bedBus,fxBus,musicBus,noise,brown,volume=.7,muted=false,bed=null,bedName='',piece=null,pieceName='',lit=false
 const hz=m=>440*2**((m-69)/12),rnd=(a,b)=>a+Math.random()*(b-a)
 function start(){
  if(ctx){if(ctx.state==='suspended'&&!muted)ctx.resume().catch(()=>{});return}
  const A=window.AudioContext||window.webkitAudioContext;if(!A)return
  try{ctx=new A()}catch{return}
  master=ctx.createGain();master.gain.setValueAtTime(muted?0:volume*1.8,0)
  const soft=ctx.createDynamicsCompressor();soft.threshold.value=-14;soft.ratio.value=3;soft.attack.value=.01;soft.release.value=.3
  master.connect(soft);soft.connect(ctx.destination)
  const R=ctx.sampleRate,make=(sec,f)=>{const b=ctx.createBuffer(1,R*sec,R),d=b.getChannelData(0);f(d);return b}
  noise=make(3,d=>{for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1})
  brown=make(6,d=>{let v=0;for(let i=0;i<d.length;i++){v=(v+.02*(Math.random()*2-1))/1.02;d[i]=v*3.2}const n=R*.5;for(let i=0;i<n;i++){const k=i/n;d[i]=d[i]*Math.sqrt(k)+d[d.length-n+i]*Math.sqrt(1-k)}})
  const ir=ctx.createBuffer(2,R*2.2,R);for(let c=0;c<2;c++){const d=ir.getChannelData(c);let v=0;for(let i=0;i<d.length;i++){const k=i/d.length;v+=((Math.random()*2-1)-v)*(.55-.4*k);d[i]=v*(1-k)**3.2*Math.min(1,i/(R*.006))}}
  wet=ctx.createConvolver();wet.buffer=ir;const wg=ctx.createGain();wg.gain.value=.5;wet.connect(wg);wg.connect(master)
  dry=ctx.createGain();dry.connect(master)
  bedBus=ctx.createGain();bedBus.gain.value=.3;bedBus.connect(master)
  fxBus=ctx.createGain();fxBus.gain.value=1.5;fxBus.connect(dry);const fs=ctx.createGain();fs.gain.value=.35;fxBus.connect(fs);fs.connect(wet)
  musicBus=ctx.createGain();musicBus.gain.value=1.3;musicBus.connect(dry);const ms=ctx.createGain();ms.gain.value=.6;musicBus.connect(ms);ms.connect(wet)
  if(ctx.state==='suspended')ctx.resume().catch(()=>{})
  if(bedName){const b=bedName;bedName='';place(b)}
  if(pieceName){const p=pieceName;pieceName='';music(p)}
 }
 const now=()=>ctx.currentTime
 const hold=(p,t)=>{if(p.cancelAndHoldAtTime)p.cancelAndHoldAtTime(t);else{const v=p.value;p.cancelScheduledValues(t);p.setValueAtTime(v,t)}}
 function env(g,t,peak,a,d){g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(peak,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+d)}
 function tone(o){ // one enveloped oscillator
  const t=o.t??now(),s=ctx.createOscillator(),g=ctx.createGain();s.type=o.type||'sine';s.frequency.setValueAtTime(o.f,t)
  if(o.to)s.frequency.exponentialRampToValueAtTime(o.to,t+(o.glide||o.d))
  env(g,t,o.g,o.a||.004,o.d);s.connect(g);g.connect(o.out||fxBus);s.start(t);s.stop(t+(o.a||.004)+o.d+.05);return s
 }
 function hiss(o){ // one enveloped, filtered burst of noise
  const t=o.t??now(),s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();s.buffer=noise;s.loop=true
  f.type=o.type||'bandpass';f.frequency.setValueAtTime(o.f,t);if(o.to)f.frequency.exponentialRampToValueAtTime(o.to,t+(o.a||.005)+o.d);f.Q.value=o.q??1
  env(g,t,o.g,o.a||.005,o.d);s.connect(f);f.connect(g);g.connect(o.out||fxBus);s.start(t,rnd(0,2));s.stop(t+(o.a||.005)+o.d+.05)
 }

 // Places. Each is a quiet loop plus rare small events, scheduled from tick().
 const loop=(buf,type,f,q,g,out)=>{const s=ctx.createBufferSource(),b=ctx.createBiquadFilter(),v=ctx.createGain();s.buffer=buf;s.loop=true;b.type=type;b.frequency.value=f;b.Q.value=q;v.gain.value=g;s.connect(b);b.connect(v);v.connect(out);s.start(now(),rnd(0,2));return{s,b,v}}
 const sway=(param,depth,rate,keep)=>{const o=ctx.createOscillator(),g=ctx.createGain();o.frequency.value=rate;g.gain.value=depth;o.connect(g);g.connect(param);o.start();keep.push(o)}
 const gull=(t,out,g)=>{for(let i=0,n=2+Math.floor(rnd(0,2));i<n;i++){const s=t+i*.34;tone({t:s,f:rnd(1150,1250),to:rnd(1500,1650),glide:.09,a:.03,d:.2,g:g,type:'triangle',out});tone({t:s+.1,f:1560,to:1050,a:.02,d:.2,g:g*.7,type:'sine',out})}}
 const places={
  river(out,k){const a=loop(brown,'lowpass',420,.4,.5,out),b=loop(noise,'bandpass',900,.6,.018,out);k.push(a.s,b.s);sway(a.v.gain,.2,.11,k);sway(b.v.gain,.014,.17,k)
   return[[2.2,4.5,t=>hiss({t,f:520,to:300,q:1.2,a:.25,d:.6,g:.05,out})],[14,30,t=>gull(t,out,.012)]]},
  bakery(out,k){const a=loop(brown,'lowpass',190,.3,.36,out),b=loop(noise,'bandpass',480,.5,.005,out);k.push(a.s,b.s);sway(b.v.gain,.003,.07,k)
   return[[1,1,t=>{tone({t,f:2100,d:.018,g:.0075,type:'triangle',out});tone({t:t+.004,f:620,d:.03,g:.007,out})}],[9,20,t=>tone({t,f:rnd(150,210),to:95,d:.12,g:.02,out})],[20,40,t=>gull(t,out,.006)]]},
  ferry(out,k){const a=loop(brown,'lowpass',300,.4,.55,out),b=loop(noise,'bandpass',700,.5,.022,out),e=ctx.createOscillator(),e2=ctx.createOscillator(),eg=ctx.createGain(),lp=ctx.createBiquadFilter();k.push(a.s,b.s,e,e2)
   e.type='triangle';e.frequency.value=46;e2.type='sine';e2.frequency.value=69.4;lp.type='lowpass';lp.frequency.value=170;eg.gain.value=.05;e.connect(lp);e2.connect(lp);lp.connect(eg);eg.connect(out);e.start();e2.start()
   sway(eg.gain,.03,1.25,k);sway(b.v.gain,.014,.625,k);sway(a.v.gain,.14,.13,k)
   return[[7,16,t=>{tone({t,f:rnd(210,260),to:rnd(170,200),a:.12,d:.35,g:.012,type:'sawtooth',out});}],[3,6,t=>hiss({t,f:600,to:340,q:1,a:.3,d:.8,g:.05,out})]]},
  room(out,k){const a=loop(brown,'lowpass',150,.3,.38,out),b=loop(brown,'bandpass',330,.6,.12,out);k.push(a.s,b.s);sway(b.v.gain,.06,.09,k)
   return[[3.1,5.6,t=>{tone({t,f:rnd(880,960),to:rnd(1250,1400),glide:.05,d:.07,g:.02,out});tone({t:t+.03,f:420,to:560,glide:.04,d:.06,g:.009,out})}],[11,24,t=>{for(let i=0;i<3;i++)tone({t:t+i*rnd(.1,.16),f:rnd(1500,1900),d:.025,g:.007,type:'triangle',out})}]]}
 }
 function place(name){
  if(name===bedName)return;bedName=name;if(!ctx)return
  const t=now()
  if(bed){const b=bed;hold(b.out.gain,t);b.out.gain.linearRampToValueAtTime(0,t+2.6);b.keep.forEach(s=>{try{s.stop(t+2.8)}catch{}});b.events=[]}
  bed=null;if(!places[name])return
  const out=ctx.createGain(),keep=[];out.gain.setValueAtTime(0,t);out.gain.linearRampToValueAtTime(1,t+2.6);out.connect(bedBus)
  const events=places[name](out,keep).map(([a,b,f])=>({a,b,f,next:t+rnd(a*.5,b)}));bed={out,keep,events}
 }

 // Things.
 const bell=(t,g=1,out=fxBus)=>{g*=.55;for(const [r,a,d] of [[1,.12,1.9],[2.01,.06,1.2],[2.76,.045,.9],[4.07,.03,.55],[5.43,.018,.3]])tone({t,f:1046*r,a:.002,d,g:a*g,out});hiss({t,f:5200,q:.8,d:.02,g:.05*g,out})}
 const coin=(t,g=1)=>{for(const r of [1,1.47,2.09])tone({t,f:3150*r*rnd(.97,1.03),d:.16,a:.001,g:.05*g/r})}
 const paper=(t,g=1)=>{for(let i=0;i<5;i++)hiss({t:t+i*rnd(.035,.06),f:rnd(2400,4600),q:.7,a:.012,d:rnd(.04,.1),g:.1*g})}
 const wood=(t,f=150,g=1)=>{tone({t,f,to:f*.55,d:.13,a:.002,g:.2*g});hiss({t,f:700,q:.7,d:.03,g:.09*g})}
 const lampTone=(t,m,g=.07)=>{tone({t,f:hz(m),a:.04,d:.75,g});tone({t,f:hz(m)*2,a:.04,d:.5,g:g*.3});tone({t,f:3400,d:.03,g:.012,type:'triangle'})}
 const calls={ // the three answers to "How did Kit ask for a hand?"
  belltask:[[0,2,3],[0,1,3],[0,1,2]],
  lamptask:[[76,64,76],[64,70,64],[64,76,64]], // blue low, amber high, red uneasy
  loaftask:[[0,2],[0,3],[1,2]]
 }
 const fx={
  envelope(t){wood(t,190,.5);paper(t+.05,1.2);hiss({t:t+.18,f:1800,to:700,q:.6,a:.05,d:.3,g:.05});paper(t+.55,.7);[.6,.66,.75].forEach((d,i)=>coin(t+d,.8-i*.15))},
  coins(t){coin(t+.1,.9);for(let i=0;i<16;i++)tone({t:t+.2+i*.065+i*i*.0016,f:rnd(2500,2900),d:.05,a:.001,g:.024*(1-i/18)});coin(t+1.65,.5);tone({t:t+1.9,f:980,to:480,d:.25,g:.03})},
  count(t){[0,.24,.5].forEach(d=>coin(t+d,.7))},
  paper(t){paper(t)},
  bell(t){bell(t,.9)},
  callfar(t){const g=ctx.createGain(),f=ctx.createBiquadFilter();f.type='lowpass';f.frequency.value=1500;f.connect(g);g.gain.value=.75;g.connect(fxBus);[0,.42,1.26].forEach(d=>bell(t+d,.8,f))},
  call(t){[0,.42,1.26].forEach(d=>bell(t+d,.75))},
  lamp(t){tone({t,f:1900,d:.12,g:.05,type:'triangle'});tone({t:t+.05,f:2600,d:.1,g:.035});hiss({t:t+.22,f:360,to:560,q:3,a:.12,d:.28,g:.3});hiss({t:t+.62,f:480,to:320,q:3,a:.1,d:.3,g:.2})},
  loaf(t){for(let i=0;i<13;i++)hiss({t:t+rnd(0,.75),f:rnd(1500,3800),q:2,a:.001,d:rnd(.008,.03),g:rnd(.08,.2)});tone({t,f:120,to:80,d:.12,g:.09})},
  door(t){for(const d of [0,.12])tone({t:t+d,f:1400+d*2600,d:.03,g:.03,type:'triangle'});hiss({t:t+.1,f:1900,q:2,d:.04,g:.07});wood(t+.42,120,.7);tone({t:t+.6,f:330,to:270,a:.12,d:.4,g:.012,type:'sawtooth'})},
  ticket(t){hiss({t,f:2800,q:1,d:.025,g:.16});wood(t+.015,320,.5)},
  phone(t){for(const d of [0,.32])for(const f of [147,151])tone({t:t+d,f,a:.02,d:.2,g:.05,type:'triangle'})},
  chain(t){wood(t,70,.75);for(let j=0;j<2;j++)for(let i=0;i<9;i++)tone({t:t+.55+j*1+i*.055+rnd(0,.02),f:rnd(1300,2300),d:.05,a:.001,g:.022,type:'triangle'})},
  horn(t){for(const m of [46,53])tone({t,f:hz(m),a:.18,d:1.5,g:.055,type:'triangle'})},
  knock(t){wood(t,260,.5);wood(t+.17,250,.45)},
  steps(t){[0,.36,.72,1.08].forEach((d,i)=>wood(t+d,95+i*6,.35))},
  tap(t){tone({t,f:520,to:380,d:.05,g:.05,type:'triangle'});hiss({t,f:1700,q:.8,d:.02,g:.04})},
  pencil(t){for(let i=0;i<4;i++)hiss({t:t+i*.09,f:3300,q:1.6,a:.02,d:.06,g:.12})}
 }
 function cue(name,wait=0){if(ctx&&!muted&&fx[name])fx[name](now()+.01+wait)}
 function answer(key,j){ // the sound of the answer you gave, right or wrong
  if(!ctx||muted||!calls[key])return false;const t=now()+.05,a=calls[key][j]
  if(key==='belltask')a.forEach(b=>bell(t+b*.42,.8));if(key==='lamptask')a.forEach((m,i)=>lampTone(t+i*.5,m));if(key==='loaftask')a.forEach((c,i)=>{for(let n=0;n<5;n++)hiss({t:t+i*.6+n*.07,f:1200+c*260,q:1.4,a:.02,d:.06,g:.07});wood(t+i*.6+.38,170,.5)})
  return true
 }

 // The theme: Mum's counting song, "Ear, eye, mouth". Every ending changes how it is played, not what it is.
 const TUNE=[[0,74,1],[1,76,1],[2,71,1],[3,74,1],[4,76,1],[5,79,1],[6,76,1],[7,74,1],[8,71,1],[9,69,3],[12,74,1],[13,76,1],[14,71,1],[15,74,1],[16,76,1],[17,79,1],[18,81,1],[19,79,1],[20,76,1],[21,74,3]],HOME=[[24,71,1],[25,69,1],[26,67,4]]
 const CHORDS=[[43,59,62],[48,60,64],[40,59,67],[50,57,66],[43,59,62],[48,60,64],[45,60,64],[50,60,66],[43,59,67]]
 const felt=(t,m,g,out,d=1.6)=>{tone({t,f:hz(m),a:.008,d,g:g,out});tone({t,f:hz(m)*2.001,a:.006,d:d*.55,g:g*.28,out});tone({t,f:hz(m)*3.003,a:.004,d:d*.25,g:g*.1,out});tone({t,f:hz(m)*.5,a:.01,d:d*.5,g:g*.12,out})}
 const glass=(t,m,g,out)=>{tone({t,f:hz(m),a:.02,d:2.6,g,out});tone({t,f:hz(m)*2.99,a:.01,d:.9,g:g*.12,out})}
 function held(t,m,len,g,out,kind){ // bowed or reed-like
  const o=ctx.createOscillator(),f=ctx.createBiquadFilter(),v=ctx.createGain(),l=ctx.createOscillator(),lg=ctx.createGain()
  o.type=kind==='hum'?'triangle':'sawtooth';o.frequency.value=hz(m);f.type='lowpass';f.frequency.value=kind==='reed'?1300:kind==='hum'?900:1900;l.frequency.value=5.2;lg.gain.setValueAtTime(0,t);lg.gain.linearRampToValueAtTime(hz(m)*.006,t+Math.min(.5,len));l.connect(lg);lg.connect(o.frequency)
  const a=kind==='reed'?.05:.12;v.gain.setValueAtTime(.0001,t);v.gain.linearRampToValueAtTime(g,t+a);v.gain.setValueAtTime(g,t+Math.max(a,len-.08));v.gain.linearRampToValueAtTime(.0001,t+len+.12)
  o.connect(f);f.connect(v);v.connect(out);o.start(t);l.start(t);o.stop(t+len+.2);l.stop(t+len+.2)
 }
 const at=(t0,b,list,play)=>list.forEach(([s,m,d])=>play(t0+s*b,m,d*b))
 const pads=(t0,b,o,g,sw=0,n=9)=>CHORDS.slice(0,n).forEach((c,i)=>c.forEach((m,j)=>felt(t0+i*3*b+j*sw,m,g*(j?.6:1),o,b*3.2)))
 const pieces={ // each returns its length in seconds
  title(t,o){const b=.86;at(t,b,[...TUNE,...HOME],(s,m)=>felt(s,m,.062,o,2));pads(t,b,o,.034,.05);return b*32},
  tune(t,o){at(t,.62,TUNE.slice(0,10),(s,m,d)=>held(s,m-12,d*.92,.034,o,'hum'));return 0},
  letters(t,o){const b=1.05;pads(t,b,o,.04,.09,8);at(t+b*12,b,TUNE.slice(0,10),(s,m)=>felt(s,m-12,.05,o,2.4));return b*34},
  end1(t,o){const b=.7;[0,1,3].forEach(k=>bell(t+k*b*.5,.3,o));const s=t+b*3;at(s,b,[...TUNE,...HOME],(x,m)=>{felt(x,m,.06,o,1.6);felt(x,m-12,.034,o,1.6)});pads(s,b,o,.045,.02);[0,1,3].forEach(k=>bell(s+b*(27+k*.5),.22,o));return b*36},
  end2(t,o){const b=1;at(t,b,TUNE.slice(12,17),(x,m,d)=>held(x-12*b,m-12,d*.95,.03,o,'bow'));const s=t+b*10;at(s,b,[...TUNE,...HOME],(x,m,d)=>held(x,m-12,d*.95,.03,o,'bow'));[43,43,50,43].forEach((m,i)=>felt(s+i*6*b,m,.035,o,4));return b*46},
  end3(t,o){const b=.6;at(t,b,[...TUNE,...HOME],(x,m,d)=>held(x,m-12,d*.9,.028,o,'reed'));CHORDS.forEach((c,i)=>{felt(t+i*3*b,c[0],.055,o,1.2);[1,2].forEach(k=>{felt(t+(i*3+k)*b,c[1],.026,o,.5);felt(t+(i*3+k)*b,c[2],.026,o,.5)})});return b*38},
  end4(t,o){const b=1.12;at(t,b,[...TUNE,...HOME],(x,m)=>{glass(x,m-5,.042,o);glass(x+b*.75,m+7,.012,o);glass(x+b*1.5,m-5,.012,o)});[38,43,38,45,38,43].forEach((m,i)=>glass(t+i*6*b,m,.045,o));return b*40},
  end5(t,o){const b=.58,p=TUNE.slice(0,10);for(let v=0;v<5;v++)for(let r=0;r<3-(v>2);r++)at(t+(v*3+r*12)*b,b,p,(x,m)=>felt(x,m+[0,-12,0,12,-12][v],[.05,.05,.034,.016,.04][v],o,1.1));at(t+46*b,b,[[0,71,1],[1,69,1],[2,67,4]],(x,m)=>{felt(x,m,.055,o,2.4);felt(x,m-12,.04,o,2.4)});return b*58},
  end6(t,o){const b=.76,low={74:71,76:67,71:67,79:76,69:66,81:76,67:59};let late=0;at(t,b,[...TUNE,...HOME],(x,m)=>{const q=x-t;late=q>17.5*b?.34:0;felt(x+late,m,.056,o,1.7);felt(x+late+.02,low[m]??m-12,.036,o,1.7)});CHORDS.forEach((c,i)=>felt(t+i*3*b+(i>5?.34:0),c[0],.04,o,2.2));return b*36}
 }
 function music(name){
  if(name===pieceName)return;pieceName=name;if(!ctx)return
  const t=now();if(piece){const p=piece;hold(p.out.gain,t);p.out.gain.linearRampToValueAtTime(0,t+1.8)}
  piece=null;if(!pieces[name])return
  piece={name,out:ctx.createGain(),next:0};piece.out.gain.setValueAtTime(1,t);piece.out.connect(musicBus);begin(t+.6)
 }
 function begin(t){const len=pieces[piece.name](t,piece.out);piece.next=len?t+len+(piece.name==='title'?9:14):Infinity}
 function tick(){if(!ctx||ctx.state!=='running')return;const t=now();if(bed)for(const e of bed.events)if(t>e.next-.05){e.f(Math.max(t,e.next));e.next=Math.max(t,e.next)+rnd(e.a,e.b)}
  if(piece&&t>piece.next)begin(t+.1)}
 const level=()=>{if(!ctx)return;const t=now();hold(master.gain,t);master.gain.linearRampToValueAtTime(muted?0:volume*1.8,t+.12)}
 return{start,place,music,cue,answer,tick,get on(){return !!ctx},get place_(){return bedName},get music_(){return pieceName},
  set volume(v){volume=v;level()},set muted(v){muted=v;level();if(!v&&ctx&&ctx.state==='suspended')ctx.resume().catch(()=>{})},sleep(h){if(ctx)(h?ctx.suspend():ctx.resume()).catch(()=>{})}}
})()

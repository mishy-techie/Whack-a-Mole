const LV={easy:{gap:950,lo:1100,hi:1500},normal:{gap:720,lo:800,hi:1150},fast:{gap:520,lo:600,hi:880}};
const DUR=30000;
const store={get(k){try{return localStorage.getItem(k)}catch(e){return null}},set(k,v){try{localStorage.setItem(k,v)}catch(e){}}};
const $=id=>document.getElementById(id);
const now=()=>performance.now();
const reduced=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
let lv='normal',score=0,combo=0,hits=0,miss=0,oops=0,running=false,endAt=0,tick=null,spawnT=null,soundOn=true,AC=null,best={},holes=[],lastSec=0;
try{best=JSON.parse(store.get('mp-best')||'{}')||{}}catch(e){}

const mole=(c,crown)=>'<svg viewBox="0 0 100 100" aria-hidden="true">'+(crown?'<polygon points="30,26 36,6 50,18 64,6 70,26" fill="#ff9d00" stroke="#7a4a00" stroke-width="2"/>':'')+'<circle cx="22" cy="32" r="9" fill="'+c+'"/><circle cx="78" cy="32" r="9" fill="'+c+'"/><ellipse cx="50" cy="63" rx="40" ry="37" fill="'+c+'"/><circle cx="35" cy="53" r="5.5" fill="#1b1008"/><circle cx="65" cy="53" r="5.5" fill="#1b1008"/><circle cx="36.8" cy="51.2" r="1.8" fill="#fff"/><circle cx="66.8" cy="51.2" r="1.8" fill="#fff"/><ellipse cx="50" cy="68" rx="10" ry="8" fill="#f59fb4"/><rect x="44" y="78" width="5.5" height="8" rx="1.5" fill="#fff"/><rect x="50.5" y="78" width="5.5" height="8" rx="1.5" fill="#fff"/></svg>';
const ART={mole:mole('#7a4a2b'),gold:mole('#f2b705',true),bunny:'<span class="bun">🐰</span>'};

function tone(f,d=.1,t=0,type='sine',v=.16){
  if(!soundOn)return;
  try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();
  if(AC.state==='suspended')AC.resume();
  const o=AC.createOscillator(),g=AC.createGain(),s=AC.currentTime+t;
  o.type=type;o.frequency.setValueAtTime(f,s);
  g.gain.setValueAtTime(v,s);g.gain.exponentialRampToValueAtTime(.001,s+d);
  o.connect(g);g.connect(AC.destination);o.start(s);o.stop(s+d)}catch(e){}
}
function sfx(k){
  if(k==='hit'){tone(180,.09,0,'square',.12);tone(120,.1,.04,'triangle')}
  else if(k==='gold')[700,900,1200].forEach((f,i)=>tone(f,.12,i*.06,'triangle'));
  else if(k==='bad'){tone(300,.18,0,'sawtooth',.1);tone(200,.22,.12,'sawtooth',.1)}
  else if(k==='tick')tone(900,.05,0,'square',.07);
  else if(k==='end')[523,392,330,262].forEach((f,i)=>tone(f,.2,i*.14,'triangle'));
  else if(k==='best')[523,659,784,1047,1319].forEach((f,i)=>tone(f,.18,i*.1,'triangle'));
}
function confetti(){
  if(reduced())return;
  const e=['🌟','🌼','🥕','🔨','✨'];
  for(let i=0;i<26;i++){
    const s=document.createElement('span');s.className='fall';
    s.textContent=e[i%e.length];s.style.left=Math.random()*95+'vw';
    s.style.animationDelay=Math.random()*.8+'s';
    document.body.appendChild(s);setTimeout(()=>s.remove(),3200);
  }
}
function setTheme(t){document.documentElement.dataset.theme=t;store.set('mp-theme',t);$('themeBtn').textContent=t==='dark'?'☀️ Light':'🌙 Dark'}
function setSound(on){soundOn=on;store.set('mp-sound',on?'1':'0');$('soundBtn').textContent=on?'🔊 Sound on':'🔇 Sound off'}

function build(){
  const f=$('field');f.innerHTML='';
  holes=[];
  for(let i=0;i<9;i++){
    const cell=document.createElement('div');cell.className='cell';
    const b=document.createElement('button');b.className='hole';b.setAttribute('aria-label','Hole '+(i+1));
    b.innerHTML='<span class="m"></span>';
    cell.appendChild(b);f.appendChild(cell);
    const h={cell,b,m:b.firstChild,up:false,hit:false,type:'mole',timer:null};
    b.addEventListener('pointerdown',e=>{e.preventDefault();whack(h)});
    b.addEventListener('click',e=>{if(e.detail===0)whack(h)});
    holes.push(h);
  }
}
function hud(){
  $('sc').textContent=score;
  $('bs').textContent=best[lv]||0;
  $('combo').textContent=combo>=2?'🔥 '+combo+' in a row'+(combo>=10?' ×3':combo>=5?' ×2':''):'';
}
function fx(h,text,bad){
  const s=document.createElement('span');s.className='fx'+(bad?' bad':'');s.textContent=text;
  h.cell.appendChild(s);setTimeout(()=>s.remove(),750);
}
const speed=()=>1-.35*Math.min(1,(now()-(endAt-DUR))/DUR);

function show(h){
  const r=Math.random();
  h.type=r<.07?'gold':r<.2?'bunny':'mole';
  h.up=true;h.hit=false;h.m.innerHTML=ART[h.type];h.b.classList.add('up');
  const c=LV[lv],vis=(c.lo+Math.random()*(c.hi-c.lo))*speed();
  h.timer=setTimeout(()=>hide(h,true),vis);
}
function hide(h,timedOut){
  clearTimeout(h.timer);
  if(timedOut&&h.up&&!h.hit&&h.type!=='bunny'){miss++;combo=0;hud()}
  h.up=false;h.hit=false;h.b.classList.remove('up','hit');
}
function spawn(){
  if(!running)return;
  const free=holes.filter(h=>!h.up);
  if(free.length)show(free[Math.random()*free.length|0]);
  spawnT=setTimeout(spawn,LV[lv].gap*speed()*(.7+Math.random()*.6));
}
function whack(h){
  if(!running||!h.up||h.hit)return;
  h.hit=true;clearTimeout(h.timer);h.b.classList.add('hit');
  try{navigator.vibrate&&navigator.vibrate(25)}catch(e){}
  if(h.type==='bunny'){
    score=Math.max(0,score-3);combo=0;oops++;
    fx(h,'-3',true);sfx('bad');$('msg').textContent='Oops, that’s a friendly bunny! 🐰';
  }else{
    hits++;combo++;
    const mult=combo>=10?3:combo>=5?2:1,pts=(h.type==='gold'?5:1)*mult;
    score+=pts;fx(h,'+'+pts);
    if(h.type==='gold'){sfx('gold');$('msg').textContent='Golden mole! ✨'}else{sfx('hit');$('msg').textContent='Whack! 🔨'}
  }
  hud();
  setTimeout(()=>hide(h,false),240);
}
function begin(){
  score=0;combo=0;hits=0;miss=0;oops=0;lastSec=0;running=true;
  endAt=now()+DUR;
  $('res').style.display='none';$('start').disabled=true;$('start').textContent='Go go go!';
  document.querySelectorAll('.seg button').forEach(b=>b.disabled=true);
  $('msg').textContent='Whack them!';hud();
  tick=setInterval(()=>{
    const left=endAt-now();
    $('tl').textContent=Math.max(0,Math.ceil(left/1000));
    $('fill').style.transform='scaleX('+Math.max(0,left/DUR)+')';
    $('fill').classList.toggle('low',left<6000);
    const s=Math.ceil(left/1000);
    if(left<=5000&&s!==lastSec&&s>0){lastSec=s;sfx('tick')}
    if(left<=0)end();
  },100);
  spawnT=setTimeout(spawn,400);
}
function end(){
  running=false;clearInterval(tick);clearTimeout(spawnT);
  holes.forEach(h=>hide(h,false));
  $('tl').textContent=0;$('fill').style.transform='scaleX(0)';
  const prev=best[lv]||0,isBest=score>prev&&score>0;
  if(isBest){best[lv]=score;store.set('mp-best',JSON.stringify(best))}
  hud();
  const acc=hits+miss?Math.round(hits/(hits+miss)*100):0;
  $('rb').textContent=score;
  $('rt').textContent=isBest?'New best! 🏅':'Time’s up!';
  $('rp').textContent='Whacked '+hits+' · Missed '+miss+' · Bunnies hit '+oops+' · Accuracy '+acc+'%';
  $('res').style.display='block';
  $('msg').textContent=score>=40?'Mole champion! 🏆':score>=20?'Great whacking!':'Nice try. The moles got away!';
  $('start').disabled=false;$('start').textContent='Play again';
  document.querySelectorAll('.seg button').forEach(b=>b.disabled=false);
  if(isBest){confetti();sfx('best')}else sfx('end');
  $('res').scrollIntoView({behavior:reduced()?'auto':'smooth',block:'nearest'});
}
$('start').onclick=begin;
document.querySelectorAll('.seg button').forEach(btn=>btn.onclick=()=>{
  if(running)return;
  lv=btn.dataset.l;
  document.querySelectorAll('.seg button').forEach(x=>x.setAttribute('aria-pressed',x===btn));
  $('res').style.display='none';hud();
});
const KEYS={'7':0,'8':1,'9':2,'4':3,'5':4,'6':5,'1':6,'2':7,'3':8};
document.addEventListener('keydown',e=>{if(e.key in KEYS&&running)whack(holes[KEYS[e.key]])});
$('themeBtn').onclick=()=>setTheme(document.documentElement.dataset.theme==='dark'?'light':'dark');
$('soundBtn').onclick=()=>{setSound(!soundOn);tone(660,.1)};
setTheme(store.get('mp-theme')||(matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light'));
setSound(store.get('mp-sound')!=='0');
document.querySelectorAll('.ic').forEach(e=>e.innerHTML=ART[e.dataset.a]);
build();hud();

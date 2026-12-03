// ================= Puzzle Pack app =================
const $=id=>document.getElementById(id);
const KEY='pp_v1';
const S=(()=>{try{return Object.assign({sm:{at:1,best:{}},ap:{at:1,best:{}},cs:{at:1,best:{}},bd:{best:0,state:null},md:{best:0,top:0,state:null},sound:true,seen:{}},JSON.parse(localStorage.getItem(KEY)||'{}'))}catch(e){return{sm:{at:1,best:{}},ap:{at:1,best:{}},sound:true,seen:{}}}})();
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};
const STAR='<svg viewBox="0 0 24 24"><path fill="#ffd166" d="M12 2l3 6.9 7.5.6-5.7 4.9 1.8 7.3L12 17.8 5.4 21.7l1.8-7.3L1.5 9.5 9 8.9z"/></svg>';
const GAMES={
  sm:{name:'Slide & Merge',levels:SM_LEVELS,fn:smMove,preview:false,c1:'#6a4cff',c2:'#2a8fd8',
    blurb:'Slide tiles, merge matching numbers, and get them off the board.',
    icon:'<svg viewBox="0 0 48 48"><rect x="4" y="14" width="18" height="18" rx="5" fill="#b49cff"/><rect x="26" y="14" width="18" height="18" rx="5" fill="#b49cff"/><text x="13" y="27.5" font-size="11" font-weight="900" text-anchor="middle" fill="#1b1d33" font-family="system-ui">4</text><text x="35" y="27.5" font-size="11" font-weight="900" text-anchor="middle" fill="#1b1d33" font-family="system-ui">4</text><path d="M16 40h16m-4-4 4 4-4 4" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    how:[['👉','Tap a tile. It slides the way its arrow points until it hits something.'],['➕','Slide into the <b>same number</b> to merge them: 4 + 4 = 8.'],['🚪','Tiles can only leave the board once they reach the <b>goal number</b>. They glow ✨ when ready.'],['⭐','Clear every tile. Fewer moves = more stars. Undo is free.']]},
  ap:{name:'Arrow Push',levels:AP_LEVELS,fn:apMove,preview:true,c1:'#ff5f8f',c2:'#ff9a3c',
    blurb:'Push whole rows of tiles and squash matching numbers into combos.',
    icon:'<svg viewBox="0 0 48 48"><rect x="2" y="16" width="14" height="16" rx="4" fill="#8fb8ff"/><rect x="17" y="16" width="14" height="16" rx="4" fill="#8fb8ff"/><rect x="32" y="16" width="14" height="16" rx="4" fill="#b49cff"/><path d="M6 40h30m-4-4 4 4-4 4" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M24 6l3 5h-6z" fill="#fff"/></svg>',
    how:[['👉','Tap a tile. It <b>pushes everything in front of it</b> one step.'],['💥','When the line is blocked, <b>matching numbers squash</b> together. Chains combo!'],['🚪','Tiles only leave the board at the <b>goal number</b>. They glow ✨ when ready.'],['👆','<b>Hold</b> a tile to preview the move before you commit. Undo is free.']]},
};
// ---------------- sound + haptics ----------------
let AC=null;
function ac(){if(!AC){try{AC=new (window.AudioContext||window.webkitAudioContext)()}catch(e){}}if(AC&&AC.state==='suspended')AC.resume();return AC}
function tone(f,dur,type,vol,to,delay){if(!S.sound)return;const a=ac();if(!a)return;const t=a.currentTime+(delay||0);
  const o=a.createOscillator(),g=a.createGain();o.type=type||'sine';o.frequency.setValueAtTime(f,t);if(to)o.frequency.exponentialRampToValueAtTime(to,t+dur);
  g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(vol||.06,t+.012);g.gain.exponentialRampToValueAtTime(0.0001,t+dur);o.connect(g).connect(a.destination);o.start(t);o.stop(t+dur+.02)}
const buzz=n=>{try{navigator.vibrate&&navigator.vibrate(n)}catch(e){}};
const SND={slide:()=>tone(300,.07,'triangle',.05,420),
  merge:v=>{const k=Math.log2(v);tone(330*Math.pow(1.122,k),.16,'sine',.08);tone(495*Math.pow(1.122,k),.22,'sine',.05,null,.06);buzz(12)},
  esc:()=>{tone(520,.28,'sine',.07,1250);buzz(18)},bump:()=>{tone(150,.12,'square',.035,110);buzz([8,30,8])},
  win:()=>[523,659,784,1047].forEach((f,i)=>tone(f,.3,'sine',.07,null,i*.1)),
  tick:()=>tone(880,.04,'sine',.03)};
// ---------------- hub ----------------
function starsOf(k){return Object.values(S[k].best).reduce((a,b)=>a+b,0)}
function aeLevel(){try{return JSON.parse(localStorage.getItem('ae_level'))||1}catch(e){return 1}}
function card(c1,c2,icon,name,blurb,meta,isNew,onclick){const b=document.createElement('button');b.className='gcard';b.style.setProperty('--c1',c1);b.style.setProperty('--c2',c2);
  b.innerHTML=`${isNew?'<span class="newtag">NEW</span>':''}<div class="ic">${icon}</div><div><h2>${name}</h2><p>${blurb}</p><div class="meta">${meta.map(m=>`<span>${m}</span>`).join('')}</div></div>`;
  b.onclick=()=>{ac();onclick()};$('cards').appendChild(b);return b}
function renderHub(){
  $('totalStars').textContent=starsOf('sm')+starsOf('ap')+(typeof extraStars==='function'?extraStars():0);
  const c=$('cards');c.innerHTML='';
  for(const k of ['sm','ap']){const G=GAMES[k],n=G.levels.length,done=Math.min(S[k].at-1,n);
    const b=document.createElement('button');b.className='gcard';b.style.setProperty('--c1',G.c1);b.style.setProperty('--c2',G.c2);
    b.innerHTML=`${S.seen[k]?'':'<span class="newtag">NEW</span>'}<div class="ic">${G.icon}</div><div><h2>${G.name}</h2><p>${G.blurb}</p><div class="meta"><span>Level ${Math.min(done+1,n)}/${n}</span><span>⭐ ${starsOf(k)}/${n*3}</span></div></div>`;
    b.onclick=()=>{ac();openGame(k,Math.min(S[k].at,n)-1)};c.appendChild(b)}
  if(typeof extraCards==='function')extraCards();
  const a=document.createElement('button');a.className='gcard';a.style.setProperty('--c1','#13a89e');a.style.setProperty('--c2','#2d6cdf');
  a.innerHTML=`<div class="ic"><svg viewBox="0 0 48 48"><path d="M8 24h26m-8-8 8 8-8 8" stroke="#fff" stroke-width="4.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M40 8v32" stroke="#ffd166" stroke-width="4" stroke-linecap="round" stroke-dasharray="2 7"/></svg></div><div><h2>Arrow Escape</h2><p>Clear the board by sliding every arrow out. The original!</p><div class="meta"><span>Level ${aeLevel()}</span></div></div>`;
  a.onclick=openAE;c.appendChild(a);
}
function show(id){document.querySelectorAll('.screen').forEach(s=>s.classList.toggle('on',s.id===id))}
// ---------------- arrow escape ----------------
function openAE(){show('ae');let f=$('ae').querySelector('iframe');if(!f){f=document.createElement('iframe');f.title='Arrow Escape';$('ae').appendChild(f)}f.src='../'}
$('aeBack').onclick=()=>{const f=$('ae').querySelector('iframe');if(f)f.remove();show('hub');renderHub()};
// ---------------- game ----------------
let C=null; // current game state
const PAL={2:['#a5ece2','#62c7ba'],4:['#b9d3ff','#7aa6f5'],8:['#d2c4ff','#9f86f5'],16:['#ffc2de','#f58bb8'],32:['#ffd1a1','#f59d52'],64:['#ffe39a','#f2b93b'],128:['#c6f2a6','#86d45e']};
function openGame(k,idx){
  C={k,G:GAMES[k],idx};show('game');$('gName').textContent=C.G.name;
  if(!S.seen[k]){S.seen[k]=true;save();howTo()}
  loadLevel(idx);
}
function loadLevel(idx){
  const G=C.G;C.idx=idx;const [enc,par]=G.levels[idx];const {L,g}=parseLevel(enc);
  Object.assign(C,{L,g,par,moves:0,hist:[],busy:false,won:false,divs:new Map()});
  $('gLvl').textContent=idx+1;$('gGoal').textContent='✨ Escape at '+L.t;
  $('gTip').textContent=G.preview?'Tip: hold a tile to preview the push':'';
  buildBoard();updInfo();
}
function updInfo(){$('gMoves').textContent=`Moves ${C.moves} · Par ${C.par}`;$('btnUndo').classList.toggle('off',!C.hist.length)}
function layout(){
  const st=$('stage').getBoundingClientRect();const L=C.L;
  const cs=Math.floor(Math.min((st.width-24)/L.w,(st.height-12)/L.h,96));
  C.cs=cs;C.gap=Math.max(3,Math.round(cs*.07));const b=$('board');b.style.width=cs*L.w+'px';b.style.height=cs*L.h+'px';
}
function px(x){return x*C.cs+C.gap}
function buildBoard(){
  layout();const b=$('board');b.innerHTML='';C.divs=new Map();const {L}=C,s=C.cs-2*C.gap;
  for(let y=0;y<L.h;y++)for(let x=0;x<L.w;x++){const w=C.g[y*L.w+x]===WALL;const d=document.createElement('div');d.className=w?'wall':'cell';
    Object.assign(d.style,{left:px(x)+'px',top:px(y)+'px',width:s+'px',height:s+'px'});b.appendChild(d)}
  renderTiles(true);
}
function tileDiv(t){
  let d=C.divs.get(t.id);if(d)return d;const s=C.cs-2*C.gap;
  d=document.createElement('div');d.className='tile';d.dataset.id=t.id;d.innerHTML='<div class="dir"></div><span class="num"></span>';
  Object.assign(d.style,{width:s+'px',height:s+'px'});d.style.transition='none';$('board').appendChild(d);C.divs.set(t.id,d);bindTile(d);return d}
function paint(d,t,x,y){
  const [c1,c2]=PAL[t.v]||PAL[128];d.style.background=`linear-gradient(155deg,${c1},${c2})`;
  const n=d.querySelector('.num');n.textContent=t.v;n.style.fontSize=Math.round((C.cs-2*C.gap)*(t.v>=100?.3:.38))+'px';
  d.querySelector('.dir').style.transform=`rotate(${t.d*90}deg)`;d.classList.toggle('ready',t.v>=C.L.t);
  d.style.transform=`translate(${px(x)}px,${px(y)}px)`;d.dataset.x=x;d.dataset.y=y}
function renderTiles(instant){
  const {L,g}=C;const live=new Set();
  for(let y=0;y<L.h;y++)for(let x=0;x<L.w;x++){const t=g[y*L.w+x];if(!t||t===WALL)continue;live.add(t.id);const d=tileDiv(t);
    if(instant)d.style.transition='none';paint(d,t,x,y)}
  for(const [id,d] of C.divs)if(!live.has(id)&&!d.classList.contains('dead')){d.remove();C.divs.delete(id)}
  if(instant)requestAnimationFrame(()=>requestAnimationFrame(()=>{for(const d of C.divs.values())d.style.transition=''}));
}
function burst(x,y,color,n){const b=$('board'),cx=px(x)+(C.cs-2*C.gap)/2,cy=px(y)+(C.cs-2*C.gap)/2;
  for(let i=0;i<(n||10);i++){const p=document.createElement('div');p.className='burst';p.style.background=color;p.style.left=cx+'px';p.style.top=cy+'px';b.appendChild(p);
    const a=Math.random()*Math.PI*2,r=C.cs*(.5+Math.random()*.7);
    p.animate([{transform:'translate(-50%,-50%) scale(1)',opacity:1},{transform:`translate(calc(-50% + ${Math.cos(a)*r}px),calc(-50% + ${Math.sin(a)*r}px)) scale(.2)`,opacity:0}],{duration:520+Math.random()*200,easing:'cubic-bezier(.2,.8,.3,1)'}).onfinish=()=>p.remove()}}
function toast(msg,color,small){const t=$('toast');t.textContent=msg;t.style.color=color||'#fff';t.classList.toggle('small',!!small);t.classList.remove('go');void t.offsetWidth;t.classList.add('go')}
// ----- input: tap = move, hold (Arrow Push) = preview
let press=null;
function bindTile(d){
  d.addEventListener('pointerdown',e=>{if(C.busy||C.won)return;ac();const id=+d.dataset.id;
    press={id,x0:e.clientX,y0:e.clientY,prev:false,timer:C.G.preview?setTimeout(()=>{press&&(press.prev=showPreview(id))},330):null}});
}
document.addEventListener('pointermove',e=>{if(press&&Math.hypot(e.clientX-press.x0,e.clientY-press.y0)>18){clearTimeout(press.timer);if(press.prev)clearPreview();press=null}});
document.addEventListener('pointerup',()=>{if(!press)return;clearTimeout(press.timer);const p=press;press=null;if(p.prev){clearPreview();return}doMove(p.id)});
document.addEventListener('pointercancel',()=>{if(press){clearTimeout(press.timer);if(press.prev)clearPreview();press=null}});
function findTile(id){const {L,g}=C;for(let i=0;i<g.length;i++){const t=g[i];if(t&&t!==WALL&&t.id===id)return[i%L.w,Math.floor(i/L.w),t]}return null}
function showPreview(id){
  const f=findTile(id);if(!f)return false;const r=C.G.fn(C.L,C.g,f[0],f[1]);const d=C.divs.get(id);
  if(!r){d.classList.remove('bump');void d.offsetWidth;d.classList.add('bump');SND.bump();return false}
  SND.tick();buzz(8);const b=$('board');b.classList.add('previewing');d.classList.add('src');const s=C.cs-2*C.gap,{L}=C;
  const old=new Map();C.g.forEach((t,i)=>{if(t&&t!==WALL)old.set(t.id,[i%L.w,Math.floor(i/L.w),t.v])});
  const mk=(x,y,label,esc)=>{const gh=document.createElement('div');gh.className='ghost'+(esc?' esc':'');
    Object.assign(gh.style,{width:s+'px',height:s+'px',transform:`translate(${px(x)}px,${px(y)}px)`,fontSize:Math.round(s*.34)+'px'});gh.textContent=label;b.appendChild(gh)};
  r.g.forEach((t,i)=>{if(!t||t===WALL)return;const o=old.get(t.id),x=i%L.w,y=Math.floor(i/L.w);if(!o||o[0]!==x||o[1]!==y||o[2]!==t.v)mk(x,y,t.v)});
  r.gone.forEach(o=>{if(o.k==='esc')mk(o.x,o.y,'✨',true)});
  return true}
function clearPreview(){const b=$('board');b.classList.remove('previewing');b.querySelectorAll('.ghost').forEach(g=>g.remove());b.querySelectorAll('.src').forEach(t=>t.classList.remove('src'))}
function doMove(id){
  if(C.busy||C.won)return;const f=findTile(id);if(!f)return;const [x,y]=f;const r=C.G.fn(C.L,C.g,x,y);const d=C.divs.get(id);
  if(!r){d.classList.remove('bump');void d.offsetWidth;d.classList.add('bump');SND.bump();return}
  C.busy=true;C.hist.push({g:cloneG(C.g),moves:C.moves});C.moves++;
  document.querySelectorAll('.tile.hint').forEach(t=>t.classList.remove('hint'));
  // animate disappearing tiles toward their end point
  for(const o of r.gone){const gd=C.divs.get(o.id);if(!gd)continue;gd.classList.add('dead');gd.classList.remove('ready');
    gd.style.transform=`translate(${px(o.x)}px,${px(o.y)}px)`+(o.k==='esc'?' scale(.7)':'');
    setTimeout(()=>{gd.style.opacity=0},o.k==='esc'?60:150);setTimeout(()=>{gd.remove();C.divs.delete(o.id)},380)}
  C.g=r.g;renderTiles(false);SND.slide();updInfo();
  setTimeout(()=>{
    for(const mid of r.merged){const md=C.divs.get(mid),ft=findTile(mid);if(!md||!ft)continue;md.classList.remove('pop');void md.offsetWidth;md.classList.add('pop');
      const [c1]=PAL[ft[2].v]||PAL[128];burst(ft[0],ft[1],c1,9);SND.merge(ft[2].v)}
    if(r.merged.length>1||r.gone.filter(o=>o.k==='mrg').length>1)toast('Combo! ×'+r.gone.filter(o=>o.k==='mrg').length,'#ff9ecb');
    for(const o of r.gone)if(o.k==='esc'){burst(Math.max(0,Math.min(C.L.w-1,o.x)),Math.max(0,Math.min(C.L.h-1,o.y)),'#ffd166',14);SND.esc()}
    C.busy=false;
    if(!tilesLeft(C.g))return setTimeout(win,300);
    if(!allMoves(C.L,C.g,C.G.fn).length){$('gTip').textContent='No moves left. Tap Undo or Restart.';toast('Stuck!','#8fb8ff',true)}
    else $('gTip').textContent=C.G.preview?'Tip: hold a tile to preview the push':'';
  },210);
}
function win(){
  C.won=true;const {par,moves,k,idx}=C;const st=moves<=par?3:moves<=par+Math.max(2,Math.ceil(par*.3))?2:1;
  const prevBest=S[k].best[idx+1]||0;S[k].best[idx+1]=Math.max(prevBest,st);S[k].at=Math.max(S[k].at,idx+2);save();
  const last=idx>=C.G.levels.length-1;
  $('winTitle').textContent=last?'Pack complete! 🎉':['','Cleared!','Nice work!','Perfect!'][st];
  $('winMsg').textContent=`Moves ${moves} · Par ${par}`+(st<3?` · Beat par for ⭐⭐⭐`:'')+(last?'. You beat every level. More coming soon!':'');
  const ws=$('winStars');ws.innerHTML=STAR+STAR+STAR;
  $('btnNext').textContent=last?'Back to Puzzle Pack':'Next level';$('btnReplay').style.display=st<3?'':'none';
  $('btnReplay').textContent='Replay for 3 stars';ws.style.display='';WIN={next:()=>{if(C.idx>=C.G.levels.length-1){show('hub');renderHub()}else loadLevel(C.idx+1)},again:()=>loadLevel(C.idx)};
  $('ovWin').classList.add('show');SND.win();buzz([20,40,20]);
  [...ws.children].forEach((s,i)=>setTimeout(()=>{if(i<st){s.classList.add('on');SND.tick()}},350+i*260));
}
let WIN={next:()=>{if(C.idx>=C.G.levels.length-1){show('hub');renderHub()}else loadLevel(C.idx+1)},again:()=>loadLevel(C.idx)};
$('btnNext').onclick=()=>{$('ovWin').classList.remove('show');WIN.next()};
$('btnReplay').onclick=()=>{$('ovWin').classList.remove('show');WIN.again()};
function showWin(o){WIN=o;$('winTitle').textContent=o.title;$('winMsg').textContent=o.msg;const ws=$('winStars');ws.innerHTML=STAR+STAR+STAR;ws.style.display=o.stars==null?'none':'';
  $('btnNext').textContent=o.nextLabel;$('btnReplay').textContent=o.againLabel||'Replay for 3 stars';$('btnReplay').style.display=o.showAgain?'':'none';
  $('ovWin').classList.add('show');SND.win();buzz([20,40,20]);
  if(o.stars!=null)[...ws.children].forEach((s,i)=>setTimeout(()=>{if(i<o.stars){s.classList.add('on');SND.tick()}},350+i*260))}
$('btnUndo').onclick=()=>{if(C.busy||!C.hist.length)return;const h=C.hist.pop();C.g=h.g;C.moves=h.moves;C.won=false;
  for(const d of C.divs.values())d.remove();C.divs.clear();renderTiles(true);updInfo();SND.tick();$('gTip').textContent=''};
$('btnRestart').onclick=()=>{if(C.busy)return;loadLevel(C.idx);SND.tick()};
$('btnHint').onclick=()=>{if(C.busy||C.won)return;$('gTip').textContent='Thinking…';
  setTimeout(()=>{const p=solve(C.L,C.g,C.G.fn,60000);
    if(p&&p.length){const t=C.g[p[0][1]*C.L.w+p[0][0]];const d=C.divs.get(t.id);d.classList.remove('hint');void d.offsetWidth;d.classList.add('hint');
      $('gTip').textContent=`Try this tile. ${p.length} move${p.length>1?'s':''} to clear from here.`}
    else if(p===null){$('gTip').textContent='This board can’t be cleared from here. Undo a few moves.';toast('Undo time','#8fb8ff',true)}
    else $('gTip').textContent='Too tricky to work out from here. Try Undo or Restart.';},30)};
function sndIcon(){document.querySelectorAll('.sndBtn').forEach(b=>b.classList.toggle('off',!S.sound))}
document.querySelectorAll('.sndBtn').forEach(b=>b.onclick=()=>{S.sound=!S.sound;save();sndIcon();SND.tick()});
$('btnSound').onclick=()=>{S.sound=!S.sound;save();sndIcon();SND.tick()};
$('btnBack').onclick=()=>{show('hub');renderHub()};
document.querySelectorAll('.toHub').forEach(b=>b.onclick=()=>{show('hub');renderHub()});
function howTo(){showHow(C.G.name,C.G.how)}
function showHow(name,how){$('howTitle').textContent=name;$('howBody').innerHTML=how.map(([e,t])=>`<div><b>${e}</b><span>${t}</span></div>`).join('');$('ovHow').classList.add('show')}
$('btnHowGo').onclick=()=>$('ovHow').classList.remove('show');
$('btnHow').onclick=()=>{$('ovLv').classList.remove('show');LVHOW()};
let LVHOW=()=>howTo();
function levelPicker(k,n,cur,pick,how){LVHOW=how;const g=$('lvGrid');g.innerHTML='';
  for(let i=0;i<n;i++){const b=document.createElement('button');const st=S[k].best[i+1]||0;
    b.className='lv'+(i===cur?' cur':'')+(i+1>S[k].at?' lock':'');b.innerHTML=`${i+1}<small>${'★'.repeat(st)}</small>`;
    b.onclick=()=>{$('ovLv').classList.remove('show');pick(i)};g.appendChild(b)}
  $('ovLv').classList.add('show')}
$('btnLevels').onclick=()=>levelPicker(C.k,C.G.levels.length,C.idx,loadLevel,howTo);
$('btnLvClose').onclick=()=>$('ovLv').classList.remove('show');
window.addEventListener('resize',()=>{if(C&&$('game').classList.contains('on')){for(const d of C.divs.values())d.remove();buildBoard()}});
/*GAMES2*/
sndIcon();renderHub();
if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});

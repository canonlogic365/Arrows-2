// ================= Games 2: Color Sort, Block Drop, Merge Drop =================
const fmt=v=>v<10000?String(v):v<1048576*4?Math.round(v/1024)+'K':Math.round(v/1048576)+'M';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const BD_MS=[500,1500,3000],MD_MS=[512,2048,8192];
const msStars=(v,ms)=>ms.filter(m=>v>=m).length;
function extraStars(){return starsOf('cs')+msStars(S.bd.best,BD_MS)+msStars(S.md.top||0,MD_MS)}
const ICONS={
 bd:'<svg viewBox="0 0 48 48"><g fill="#ffd166"><rect x="6" y="6" width="11" height="11" rx="3"/><rect x="18" y="6" width="11" height="11" rx="3"/><rect x="6" y="18" width="11" height="11" rx="3"/></g><g fill="#7ad3c9"><rect x="18" y="31" width="11" height="11" rx="3"/><rect x="30" y="31" width="11" height="11" rx="3"/><rect x="30" y="19" width="11" height="11" rx="3"/></g></svg>',
 md:'<svg viewBox="0 0 48 48"><rect x="6" y="28" width="16" height="16" rx="4" fill="#b49cff"/><rect x="26" y="28" width="16" height="16" rx="4" fill="#ff9ecb"/><rect x="6" y="4" width="16" height="16" rx="4" fill="#b49cff"/><path d="M14 21v4" stroke="#fff" stroke-width="3" stroke-linecap="round"/><text x="14" y="39.5" font-size="10" font-weight="900" text-anchor="middle" fill="#1b1d33" font-family="system-ui">8</text><text x="14" y="15.5" font-size="10" font-weight="900" text-anchor="middle" fill="#1b1d33" font-family="system-ui">8</text><text x="34" y="39.5" font-size="9" font-weight="900" text-anchor="middle" fill="#1b1d33" font-family="system-ui">16</text></svg>',
 cs:'<svg viewBox="0 0 48 48"><g stroke="#fff" stroke-width="2.5" fill="none"><path d="M8 6v30a6 6 0 0 0 12 0V6"/><path d="M28 6v30a6 6 0 0 0 12 0V6"/></g><rect x="10" y="26" width="8" height="15" rx="3" fill="#ff4d6d"/><rect x="10" y="16" width="8" height="9" fill="#38c6f4"/><rect x="30" y="26" width="8" height="15" rx="3" fill="#38c6f4"/><rect x="30" y="16" width="8" height="9" fill="#ff4d6d"/></svg>'};
function extraCards(){
  card('#f59e0b','#ef4444',ICONS.bd,'Block Drop','Fit the blocks, fill rows and columns, clear them. Relaxing, no timer.',[`Best ${S.bd.best}`,`⭐ ${msStars(S.bd.best,BD_MS)}/3`].concat(S.bd.state?['▶ Resume']:[]),!S.seen.bd,openBD);
  card('#8b5cf6','#ec4899',ICONS.md,'Merge Drop','Drop numbers into columns. Matching neighbours merge and chain.',[`Best ${fmt(S.md.best)}`,`⭐ ${msStars(S.md.top||0,MD_MS)}/3`].concat(S.md.state?['▶ Resume']:[]),!S.seen.md,openMD);
  const n=CS_LEVELS.length;
  card('#0ea5e9','#22c55e',ICONS.cs,'Color Sort','Pour the colours until every tube holds just one.',[`Level ${Math.min(S.cs.at,n)}/${n}`,`⭐ ${starsOf('cs')}/${n*3}`],!S.seen.cs,()=>openCS(Math.min(S.cs.at,n)-1));
}
function firstTime(k,name,how){if(!S.seen[k]){S.seen[k]=true;save();showHow(name,how)}}

// =================================================== COLOR SORT
const CS_COL=['#ff4d6d','#ff9f1c','#ffd60a','#7bd84a','#0f9d76','#38c6f4','#3a6ff7','#a855f7','#f472d0','#a5673f','#f1f5f9','#64748b'];
const CS_HOW=[['👆','Tap a tube to pick it up, then tap another tube to pour.'],['🎨','You can only pour onto the <b>same colour</b> or into an <b>empty tube</b>.'],['✅','Finish when every tube holds one colour.'],['➕','Stuck? <b>+ Tube</b> adds an empty tube once per level (max ⭐⭐). Undo is free.']];
const CS_CAP=4;let CSG=null;
function openCS(i){show('cs');firstTime('cs','Color Sort',CS_HOW);csLoad(i)}
function csLoad(i){const [enc,par]=CS_LEVELS[i];
  CSG={i,par,t:enc.split('|').map(s=>[...s].map(c=>c.charCodeAt(0)-97)),sel:-1,moves:0,hist:[],extra:false,won:false};
  $('csLvl').textContent=i+1;$('csTip').textContent='';csDraw(true)}
function csTop(a){const c=a[a.length-1];let k=1;while(k<a.length&&a[a.length-1-k]===c)k++;return[c,k]}
const csFull=a=>a.length===CS_CAP&&a.every(c=>c===a[0]);
function csDraw(fresh,newIn){
  const b=$('csBoard'),n=CSG.t.length,r0=b.getBoundingClientRect(),st={width:$('cs').clientWidth,height:r0.height};b.style.margin='0 auto';
  const perRow=n<=6?n:Math.ceil(n/2),rows=n<=6?1:2;
  const tw=Math.min(58,Math.floor((st.width-20)/perRow)-10),seg=Math.min(Math.floor(tw*1.15),Math.floor(((st.height-30)/rows-34)/CS_CAP));
  b.style.setProperty('--tg',rows>1?'34px':'14px');
  if(fresh||b.children.length!==n){b.innerHTML='';CSG.t.forEach((_,i)=>{const d=document.createElement('div');d.className='tube';d.onclick=()=>csTap(i);b.appendChild(d)})}
  [...b.children].forEach((d,i)=>{const a=CSG.t[i];d.style.width=tw+'px';d.style.height=(seg*CS_CAP+10)+'px';d.style.flexBasis=tw+'px';
    d.classList.toggle('sel',i===CSG.sel);d.classList.toggle('done',csFull(a));
    d.innerHTML=a.map((c,q)=>`<div class="seg${newIn&&newIn[0]===i&&q>=a.length-newIn[1]?' in':''}" style="bottom:${q*seg}px;height:${seg}px;background:${CS_COL[c]};${q===0?'border-radius:0 0 18px 18px;':''}"></div>`).join('')});
  // keep rows centred: force wrap after perRow
  b.style.width=(perRow*(tw+10)+10)+'px';
  $('csMoves').textContent=`Moves ${CSG.moves}`;$('csUndo').classList.toggle('off',!CSG.hist.length);$('csAdd').classList.toggle('off',CSG.extra);
}
function csTap(i){
  if(CSG.won)return;ac();const t=CSG.t;
  if(CSG.sel<0){if(!t[i].length||csFull(t[i]))return;CSG.sel=i;SND.tick();return csDraw()}
  if(CSG.sel===i){CSG.sel=-1;return csDraw()}
  const a=t[CSG.sel],b=t[i];const [c,k]=csTop(a);
  if(b.length>=CS_CAP||(b.length&&b[b.length-1]!==c)){const d=$('csBoard').children[i];d.classList.remove('no');void d.offsetWidth;d.classList.add('no');SND.bump();
    if(b.length&&!csFull(b)){CSG.sel=i;csDraw()}return}
  const m=Math.min(k,CS_CAP-b.length);CSG.hist.push(t.map(x=>x.slice()));for(let q=0;q<m;q++)b.push(a.pop());
  CSG.moves++;CSG.sel=-1;tone(260+b.length*90,.14,'sine',.07,520+b.length*110);csDraw(false,[i,m]);
  if(csFull(b)){setTimeout(()=>{SND.merge(16);const r=$('csBoard').children[i].getBoundingClientRect();csBurst(r,CS_COL[c])},200)}
  if(t.every(x=>!x.length||csFull(x))){CSG.won=true;setTimeout(csWin,650)}
  else if(!csAnyMove()){$('csTip').textContent=CSG.extra?'No moves left. Undo or restart.':'No moves left. Undo, or use + Tube.'}
  else $('csTip').textContent='';
}
function csAnyMove(){const t=CSG.t;for(let i=0;i<t.length;i++){if(!t[i].length||csFull(t[i]))continue;const [c]=csTop(t[i]);
  for(let j=0;j<t.length;j++)if(j!==i&&t[j].length<CS_CAP&&(!t[j].length||t[j][t[j].length-1]===c))return true}return false}
function csBurst(r,color){for(let q=0;q<14;q++){const p=document.createElement('div');p.className='burst';p.style.position='fixed';p.style.background=color;
  p.style.left=(r.left+r.width/2)+'px';p.style.top=(r.top+10)+'px';document.body.appendChild(p);const a=-Math.PI*Math.random(),d=40+Math.random()*50;
  p.animate([{transform:'translate(-50%,-50%)',opacity:1},{transform:`translate(calc(-50% + ${Math.cos(a)*d}px),calc(-50% + ${Math.sin(a)*d}px)) scale(.2)`,opacity:0}],{duration:600}).onfinish=()=>p.remove()}}
function csWin(){const st=CSG.extra?2:3,i=CSG.i;S.cs.best[i+1]=Math.max(S.cs.best[i+1]||0,st);S.cs.at=Math.max(S.cs.at,i+2);save();
  const last=i>=CS_LEVELS.length-1;
  showWin({title:last?'All sorted! 🎉':st===3?'Perfect!':'Sorted!',stars:st,msg:`Moves ${CSG.moves}`+(st<3?' · Solve it without + Tube for ⭐⭐⭐':''),nextLabel:last?'Back to Puzzle Pack':'Next level',showAgain:st<3,
    next:()=>{if(last){show('hub');renderHub()}else csLoad(i+1)},again:()=>csLoad(i)})}
$('csUndo').onclick=()=>{if(!CSG.hist.length)return;CSG.t=CSG.hist.pop();CSG.moves=Math.max(0,CSG.moves-1);CSG.sel=-1;CSG.won=false;$('csTip').textContent='';SND.tick();csDraw(true)};
$('csRestart').onclick=()=>{csLoad(CSG.i);SND.tick()};
$('csAdd').onclick=()=>{if(CSG.extra||CSG.won)return;CSG.extra=true;CSG.hist.forEach(h=>h.push([]));CSG.t.push([]);CSG.sel=-1;$('csTip').textContent='Extra tube added (max ⭐⭐ this level)';SND.tick();csDraw(true)};
$('csLevels').onclick=()=>levelPicker('cs',CS_LEVELS.length,CSG.i,csLoad,()=>showHow('Color Sort',CS_HOW));

// =================================================== BLOCK DROP
const BN=8,BD_COL=['#ff6b8b','#ffb35c','#ffd84d','#7bd88f','#4cc9f0','#7c8cff','#c77dff'];
const BD_HOW=[['✋','Drag a block from the tray onto the board.'],['🧹','Fill a whole <b>row or column</b> to clear it. Clear several at once for bonus points.'],['🔥','Clear on back-to-back turns for a <b>combo</b>.'],['🏁','The game ends when none of your blocks fit. No timer, take your time!']];
const SH=(()=>{const base=[[[0,0]],[[0,0],[0,1]],[[0,0],[0,1],[0,2]],[[0,0],[0,1],[0,2],[0,3]],[[0,0],[0,1],[0,2],[0,3],[0,4]],
  [[0,0],[0,1],[1,0],[1,1]],[[0,0],[0,1],[0,2],[1,0],[1,1],[1,2],[2,0],[2,1],[2,2]],[[0,0],[0,1],[0,2],[1,0],[1,1],[1,2]],
  [[0,0],[1,0],[1,1]],[[0,0],[1,0],[2,0],[2,1]],[[0,0],[0,1],[0,2],[1,1]],[[0,1],[0,2],[1,0],[1,1]],[[0,0],[1,0],[2,0],[2,1],[2,2]]];
  const W=[3,4,4,3,2,4,1,2,4,3,3,2,1];const rot=s=>s.map(([r,c])=>[c,-r]);const norm=s=>{const mr=Math.min(...s.map(p=>p[0])),mc=Math.min(...s.map(p=>p[1]));return s.map(([r,c])=>[r-mr,c-mc]).sort((a,b)=>a[0]-b[0]||a[1]-b[1])};
  const out=[];base.forEach((s,i)=>{const seen=new Set();let x=s;for(let k=0;k<4;k++){x=norm(rot(x));const key=JSON.stringify(x);if(!seen.has(key)){seen.add(key);out.push({c:x,w:W[i]/1})}}});return out})();
let BD=null;
function openBD(){show('bd');firstTime('bd','Block Drop',BD_HOW);if(S.bd.state){BD=JSON.parse(JSON.stringify(S.bd.state))}else bdNew(false);bdLayout()}
function bdNew(sound){BD={g:Array(BN*BN).fill(null),tray:[],score:0,combo:0,over:false};bdFill();bdSave();if(sound){SND.tick();bdLayout()}}
function bdFits(cells,r,c,g){return cells.every(([dr,dc])=>{const R=r+dr,C2=c+dc;return R>=0&&C2>=0&&R<BN&&C2<BN&&!g[R*BN+C2]})}
function bdFitsAny(cells,g){for(let r=0;r<BN;r++)for(let c=0;c<BN;c++)if(bdFits(cells,r,c,g))return true;return false}
function bdPick(){const tot=SH.reduce((a,s)=>a+s.w,0);let x=Math.random()*tot;for(const s of SH){x-=s.w;if(x<=0)return s.c}return SH[0].c}
function bdFill(){let tray;for(let k=0;k<40;k++){tray=[0,1,2].map(()=>({cells:bdPick(),col:BD_COL[Math.floor(Math.random()*BD_COL.length)]}));
    if(tray.some(p=>bdFitsAny(p.cells,BD.g)))break}BD.tray=tray}
function bdSave(){S.bd.state=BD.over?null:BD;S.bd.best=Math.max(S.bd.best,BD.score);save()}
let BL=null;
function bdLayout(){const st=$('bdStage').getBoundingClientRect();const size=Math.floor(Math.min(st.width-24,st.height-8));const cs=size/BN;BL={cs,gap:Math.max(2,cs*.06),size};
  const b=$('bdBoard');b.style.width=b.style.height=size+'px';b.innerHTML='';
  for(let i=0;i<BN*BN;i++){const d=document.createElement('div');d.className='bc';const r=Math.floor(i/BN),c=i%BN;
    Object.assign(d.style,{left:(c*cs+BL.gap)+'px',top:(r*cs+BL.gap)+'px',width:(cs-2*BL.gap)+'px',height:(cs-2*BL.gap)+'px'});b.appendChild(d)}
  bdPaint();bdTray()}
function bdPaint(ghost,clr){const cells=$('bdBoard').children;
  for(let i=0;i<BN*BN;i++){const d=cells[i],v=BD.g[i];let col=v,gh=false;
    if(!v&&ghost&&ghost.set.has(i)){col=ghost.col;gh=true}
    d.className='bc'+(col?' f':'')+(gh?' gh':'')+(clr&&clr.has(i)&&v?' hl':'');d.style.background=col?`linear-gradient(155deg,${col},${col}cc)`:''}
  $('bdScore').textContent=BD.score;$('bdBest').textContent='Best '+Math.max(S.bd.best,BD.score)}
function pieceDims(cells){return[Math.max(...cells.map(p=>p[0]))+1,Math.max(...cells.map(p=>p[1]))+1]}
function bdTray(){const t=$('bdTray');t.innerHTML='';
  BD.tray.forEach((p,i)=>{const s=document.createElement('div');s.className='slot';t.appendChild(s);if(!p)return;
    const [h,w]=pieceDims(p.cells),u=Math.min(22,Math.floor(96/Math.max(h,w,4)));const d=document.createElement('div');d.className='pc'+(bdFitsAny(p.cells,BD.g)?'':' no');
    d.style.width=w*u+'px';d.style.height=h*u+'px';d.innerHTML=p.cells.map(([r,c])=>`<i style="left:${c*u+1}px;top:${r*u+1}px;width:${u-2}px;height:${u-2}px;background:${p.col}"></i>`).join('');
    d.addEventListener('pointerdown',e=>bdGrab(e,i,d,u));s.appendChild(d)})}
let DR=null;
function bdGrab(e,i,el,u){if(BD.over)return;ac();e.preventDefault();const p=BD.tray[i];const [h,w]=pieceDims(p.cells);const cs=BL.cs;
  const f=document.createElement('div');f.className='drag';f.style.width=w*cs+'px';f.style.height=h*cs+'px';
  f.innerHTML=p.cells.map(([r,c])=>`<i style="left:${c*cs+BL.gap}px;top:${r*cs+BL.gap}px;width:${cs-2*BL.gap}px;height:${cs-2*BL.gap}px;background:${p.col}"></i>`).join('');
  document.body.appendChild(f);el.style.opacity=0;
  DR={i,el,f,w,h,lift:Math.max(60,h*cs*.6+40),pos:null};bdDragMove(e);SND.tick()}
function bdDragMove(e){if(!DR)return;const {f,w,h}=DR,cs=BL.cs;const x=e.clientX-w*cs/2,y=e.clientY-h*cs-DR.lift+h*cs/2;
  f.style.transform=`translate(${x}px,${y}px)`;const br=$('bdBoard').getBoundingClientRect();
  const c=Math.round((x-br.left)/cs),r=Math.round((y-br.top)/cs);const p=BD.tray[DR.i];
  if(bdFits(p.cells,r,c,BD.g)){const set=new Set(p.cells.map(([dr,dc])=>(r+dr)*BN+c+dc));DR.pos=[r,c];
    const g2=BD.g.slice();set.forEach(k=>g2[k]=1);bdPaint({set,col:p.col},bdLines(g2).cells)}else{DR.pos=null;bdPaint()}}
function bdLines(g){const rows=[],cols=[];for(let r=0;r<BN;r++){let f=true;for(let c=0;c<BN;c++)if(!g[r*BN+c]){f=false;break}if(f)rows.push(r)}
  for(let c=0;c<BN;c++){let f=true;for(let r=0;r<BN;r++)if(!g[r*BN+c]){f=false;break}if(f)cols.push(c)}
  const cells=new Set();rows.forEach(r=>{for(let c=0;c<BN;c++)cells.add(r*BN+c)});cols.forEach(c=>{for(let r=0;r<BN;r++)cells.add(r*BN+c)});return{n:rows.length+cols.length,cells}}
document.addEventListener('pointermove',e=>{if(DR){e.preventDefault();bdDragMove(e)}},{passive:false});
document.addEventListener('pointerup',()=>{if(!DR)return;const d=DR;DR=null;d.f.remove();
  if(!d.pos){d.el.style.opacity=1;bdPaint();return}bdPlace(d.i,d.pos[0],d.pos[1])});
function bdPlace(i,r,c){const p=BD.tray[i];p.cells.forEach(([dr,dc])=>BD.g[(r+dr)*BN+c+dc]=p.col);BD.tray[i]=null;BD.score+=p.cells.length;
  tone(420,.08,'triangle',.06,520);buzz(10);const L=bdLines(BD.g);
  if(L.n){BD.combo++;const pts=10*L.n*L.n*BD.combo*(L.n>1?1:1);BD.score+=pts;
    const cells=$('bdBoard').children;L.cells.forEach(k=>{cells[k].classList.add('clr')});
    L.cells.forEach(k=>BD.g[k]=null);SND.merge(Math.pow(2,2+L.n+BD.combo));
    toast(L.n>1?`${L.n} lines! +${pts}`:BD.combo>1?`Combo ×${BD.combo}! +${pts}`:`+${pts}`,L.n>1||BD.combo>1?'#ffd166':'#fff',L.n<2&&BD.combo<2);
    setTimeout(()=>{bdPaint();bdAfter()},460)}
  else{BD.combo=0;bdPaint();bdAfter()}}
function bdAfter(){if(BD.tray.every(t=>!t))bdFill();bdTray();
  const any=BD.tray.some(t=>t&&bdFitsAny(t.cells,BD.g));
  if(!any){BD.over=true;const best=BD.score>S.bd.best;bdSave();setTimeout(()=>showWin({title:best?'New best! 🎉':'Out of room!',stars:msStars(BD.score,BD_MS),
    msg:`Score ${BD.score} · Best ${S.bd.best}. Stars at ${BD_MS.join(' / ')}`,nextLabel:'Play again',showAgain:true,againLabel:'Back to Puzzle Pack',
    next:()=>{bdNew(false);bdLayout()},again:()=>{bdNew(false);show('hub');renderHub()}}),500)}
  else bdSave()}
$('bdNew').onclick=()=>{if(BD.score>0&&!BD.over&&!confirmNew())return;bdNew(true)};
let newArmed=0;function confirmNew(){if(Date.now()-newArmed<2500)return true;newArmed=Date.now();toast('Tap again to start over','#fff',true);return false}

// =================================================== MERGE DROP
const MC=5,MR=7;
const MD_HOW=[['👇','Tap a column to drop the block.'],['🔗','Touching blocks with the <b>same number merge</b>. Merge 3 at once for ×4!'],['⛓️','Merges can <b>chain</b> as blocks fall.'],['🏁','The game ends when no column has room. Plan ahead with <b>Next</b>.']];
const MD_PAL=['#a5ece2','#b9d3ff','#d2c4ff','#ffc2de','#ffd1a1','#ffe39a','#c6f2a6','#9fe8ff','#ffb3b3','#e0c3ff','#ffd6a5','#b5f5d0','#f9c6ff','#fff3a3','#ffccf9'];
const mdColor=v=>{const c=MD_PAL[(Math.log2(v)-1)%MD_PAL.length];return`linear-gradient(155deg,${c},${c}bb)`};
let MD=null,MDL=null,MID=1;
function openMD(){show('md');firstTime('md','Merge Drop',MD_HOW);if(S.md.state){MD=JSON.parse(JSON.stringify(S.md.state));MID=1+Math.max(0,...MD.g.flat().map(t=>t.id))}else mdNew(false);mdLayout()}
function mdRoll(){const hi=Math.max(8,MD.top/16);const opts=[2,4,8,16,32,64,128].filter(v=>v<=hi);const w=opts.map((v,i)=>1/(i+1));let x=Math.random()*w.reduce((a,b)=>a+b);for(let i=0;i<opts.length;i++){x-=w[i];if(x<=0)return opts[i]}return 2}
function mdNew(sound){MD={g:Array.from({length:MC},()=>[]),score:0,top:2,over:false,busy:false};MD.cur=mdRoll();MD.next=mdRoll();mdSave();if(sound){SND.tick();mdLayout()}}
function mdSave(){const s=JSON.parse(JSON.stringify(MD));s.busy=false;S.md.state=MD.over?null:s;S.md.best=Math.max(S.md.best,MD.score);S.md.top=Math.max(S.md.top||0,MD.top);save()}
function mdLayout(){const st=$('mdStage').getBoundingClientRect();const cs=Math.floor(Math.min((st.width-24)/MC,(st.height-8)/MR,84));MDL={cs,gap:Math.max(3,Math.round(cs*.06))};
  const b=$('mdBoard');b.style.width=cs*MC+'px';b.style.height=cs*MR+'px';b.innerHTML='';
  for(let c=0;c<MC;c++){const d=document.createElement('div');d.className='mcol';d.style.left=c*cs+'px';d.style.width=cs+'px';d.onclick=()=>mdDrop(c);
    d.onpointerenter=()=>d.classList.add('hov');d.onpointerleave=()=>d.classList.remove('hov');b.appendChild(d)}
  MD.divs=new Map();mdRender(true)}
function mdPos(c,r){return`translate(${c*MDL.cs+MDL.gap}px,${(MR-1-r)*MDL.cs+MDL.gap}px)`}
function mdTile(t){let d=MD.divs.get(t.id);if(d)return d;const s=MDL.cs-2*MDL.gap;d=document.createElement('div');d.className='mt';d.style.width=d.style.height=s+'px';d.style.pointerEvents='none';
  d.innerHTML='<span></span>';$('mdBoard').appendChild(d);MD.divs.set(t.id,d);return d}
function mdPaintTile(d,t){d.style.background=mdColor(t.v);const sp=d.firstChild;sp.textContent=fmt(t.v);sp.style.fontSize=Math.round((MDL.cs-2*MDL.gap)*(fmt(t.v).length>=4?.3:fmt(t.v).length===3?.34:.4))+'px'}
function mdRender(instant){const live=new Set();
  MD.g.forEach((col,c)=>col.forEach((t,r)=>{live.add(t.id);const d=mdTile(t);if(instant)d.style.transition='none';mdPaintTile(d,t);d.style.transform=mdPos(c,r);d.style.opacity=1}));
  for(const [id,d] of MD.divs)if(!live.has(id)&&!d.dataset.dead){d.remove();MD.divs.delete(id)}
  if(instant)requestAnimationFrame(()=>requestAnimationFrame(()=>{for(const d of MD.divs.values())d.style.transition=''}));
  const cur=$('mdCur'),nx=$('mdNext');cur.style.background=mdColor(MD.cur);cur.textContent=fmt(MD.cur);nx.style.background=mdColor(MD.next);nx.textContent=fmt(MD.next);
  $('mdScore').textContent=fmt(MD.score);$('mdBest').textContent='Best '+fmt(Math.max(S.md.best,MD.score))}
const mdCan=c=>MD.g[c].length<MR||MD.g[c][MR-1].v===MD.cur;
async function mdDrop(c){if(MD.busy||MD.over)return;ac();if(!mdCan(c)){SND.bump();return}
  MD.busy=true;const v=MD.cur;MD.cur=MD.next;MD.next=mdRoll();const col=MD.g[c];let act;
  if(col.length<MR){const t={id:MID++,v};col.push(t);const d=mdTile(t);mdPaintTile(d,t);d.style.transition='none';d.style.transform=mdPos(c,MR);d.style.opacity=0;
    void d.offsetWidth;d.style.transition='';mdRender();act=t;SND.slide();await sleep(170)}
  else{act=col[MR-1];act.v*=2;MD.score+=act.v;mdRender();const d=MD.divs.get(act.id);d.classList.remove('pop');void d.offsetWidth;d.classList.add('pop');SND.merge(act.v);await sleep(170)}
  await mdResolve([act]);MD.top=Math.max(MD.top,...MD.g.flat().map(t=>t.v),2);
  MD.busy=false;mdRender();
  if(!MD.g.some((_,k)=>mdCan(k))){MD.over=true;const best=MD.score>S.md.best;mdSave();
    setTimeout(()=>showWin({title:best?'New best! 🎉':'Board full!',stars:msStars(MD.top,MD_MS),msg:`Score ${fmt(MD.score)} · Top block ${fmt(MD.top)}. Stars for blocks ${MD_MS.map(fmt).join(' / ')}`,
      nextLabel:'Play again',showAgain:true,againLabel:'Back to Puzzle Pack',next:()=>{mdNew(false);mdLayout()},again:()=>{mdNew(false);show('hub');renderHub()}}),400)}
  else mdSave()}
function mdFind(t){for(let c=0;c<MC;c++){const r=MD.g[c].indexOf(t);if(r>=0)return[c,r]}return null}
async function mdResolve(active){let chain=0;
  while(active.length){const t=active.shift();const p=mdFind(t);if(!p)continue;const [c,r]=p;
    const nb=[[c-1,r],[c+1,r],[c,r-1],[c,r+1]].map(([x,y])=>x>=0&&x<MC&&MD.g[x][y]&&MD.g[x][y].v===t.v?MD.g[x][y]:null).filter(Boolean);
    if(!nb.length)continue;chain++;
    for(const n of nb){const d=MD.divs.get(n.id);d.dataset.dead=1;d.style.transform=mdPos(c,r);d.style.opacity=0;setTimeout(()=>{d.remove();MD.divs.delete(n.id)},200);
      const q=mdFind(n);MD.g[q[0]].splice(q[1],1)}
    t.v*=Math.pow(2,nb.length);MD.score+=t.v;
    // gravity: whatever moved becomes active again
    const before=new Map();MD.g.forEach((col,x)=>col.forEach((tt,y)=>before.set(tt,y)));
    await sleep(120);mdRender();const d=MD.divs.get(t.id);d.classList.remove('pop');void d.offsetWidth;d.classList.add('pop');SND.merge(t.v);
    if(chain>1)toast(`Chain ×${chain}!`,'#ff9ecb',chain<3);
    active.unshift(t);MD.g.forEach(col=>col.forEach((tt,y)=>{if(tt!==t&&before.get(tt)!==y&&!active.includes(tt))active.push(tt)}));
    // anything now sitting where a removed tile was (above it) may touch new neighbours
    MD.g.forEach(col=>col.forEach(tt=>{if(tt!==t&&!active.includes(tt)&&Math.abs((mdFind(tt)||[0,0])[0]-mdFind(t)[0])<=1)active.push(tt)}));
    await sleep(160)}
}
$('mdNew').onclick=()=>{if(MD.score>0&&!MD.over&&!confirmNew())return;mdNew(true)};

window.addEventListener('resize',()=>{if($('cs').classList.contains('on'))csDraw(true);if($('bd').classList.contains('on'))bdLayout();if($('md').classList.contains('on'))mdLayout()});

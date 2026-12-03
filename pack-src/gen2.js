const E=require('./engine.js');const W=E.WALL,D=E.DIRS;
const mode=process.argv[2];let seed=+process.argv[3]||7;
function rnd(){seed=(seed*1103515245+12345)&0x7fffffff;return seed/0x7fffffff}
const ri=n=>Math.floor(rnd()*n),pick=a=>a[ri(a.length)];
const fn=mode==='sm'?E.smMove:E.apMove;let NID=1;
const T=(v,d)=>({id:NID++,v,d});
function same(L,a,b){return E.keyOf(a)===E.keyOf(b)}
function ok(L,pre,x,y,post){const r=fn(L,pre,x,y);return r&&same(L,r.g,post)}
const at=(L,g,x,y)=>g[y*L.w+x];const inb=(L,x,y)=>x>=0&&y>=0&&x<L.w&&y<L.h;
function tiles(L,g){const o=[];for(let y=0;y<L.h;y++)for(let x=0;x<L.w;x++){const c=at(L,g,x,y);if(c&&c!==W)o.push([x,y,c])}return o}
// ---- Slide & Merge reverse steps
function smRev(L,g){
  const op=ri(3);LASTOP=op===1?2:op;const G=E.cloneG(g);
  if(op===0){ // un-escape
    const x=ri(L.w),y=ri(L.h),d=ri(4);if(at(L,G,x,y)!==null)return null;
    const pre=E.cloneG(G);pre[y*L.w+x]=T(L.t,d);return ok(L,pre,x,y,g)?pre:null}
  const ts=tiles(L,G);if(!ts.length)return null;const [x,y,c]=pick(ts);const [dx,dy]=D[c.d];
  const back=[];let px=x-dx,py=y-dy;while(inb(L,px,py)&&at(L,G,px,py)===null){back.push([px,py]);px-=dx;py-=dy}
  if(!back.length)return null;const [bx,by]=pick(back);const pre=E.cloneG(G);
  if(op===1){if(c.v<4)return null;pre[by*L.w+bx]=T(c.v/2,c.d);pre[y*L.w+x]=T(c.v/2,ri(4));return ok(L,pre,bx,by,g)?pre:null}
  pre[y*L.w+x]=null;pre[by*L.w+bx]=T(c.v,c.d);return ok(L,pre,bx,by,g)?pre:null;
}
// ---- Arrow Push reverse steps
let LASTOP=0;function apRev(L,g){
  const r0=rnd(),op=r0<0.2?0:r0<0.45?1:2;LASTOP=op;const G=E.cloneG(g);
  if(op===0){ // un-escape at an edge
    const d=ri(4);const [dx,dy]=D[d];let ex,ey;
    if(dx)ex=dx>0?L.w-1:0,ey=ri(L.h);else ey=dy>0?L.h-1:0,ex=ri(L.w);
    const run=[];let cx=ex,cy=ey;while(inb(L,cx,cy)&&at(L,G,cx,cy)&&at(L,G,cx,cy)!==W){run.unshift([cx,cy]);cx-=dx;cy-=dy}
    if(at(L,G,ex,ey)===W)return null;
    const pre=E.cloneG(G);
    if(!run.length){pre[ey*L.w+ex]=T(L.t,d);return ok(L,pre,ex,ey,g)?pre:null}
    const k=ri(run.length);const sub=run.slice(k);const [ax,ay]=sub[0];if(at(L,G,ax,ay).d!==d)return null;
    const bx=ax-dx,by=ay-dy;if(!inb(L,bx,by)||at(L,G,bx,by)!==null)return null;
    sub.forEach(([a,b])=>pre[b*L.w+a]=null);sub.forEach(([a,b])=>pre[(b-dy)*L.w+(a-dx)]=at(L,G,a,b));
    pre[ey*L.w+ex]=T(L.t,ri(4));return ok(L,pre,bx,by,g)?pre:null}
  const ts=tiles(L,G);if(!ts.length)return null;const [ax,ay,A]=pick(ts);const [dx,dy]=D[A.d];
  const bx=ax-dx,by=ay-dy;if(!inb(L,bx,by)||at(L,G,bx,by)!==null)return null;
  const run=[[ax,ay]];let cx=ax+dx,cy=ay+dy;while(inb(L,cx,cy)&&at(L,G,cx,cy)&&at(L,G,cx,cy)!==W){run.push([cx,cy]);cx+=dx;cy+=dy}
  const pre=E.cloneG(G);
  if(op===1){ // un-shift (train end anywhere)
    const sub=run.slice(0,1+ri(run.length));sub.forEach(([a,b])=>pre[b*L.w+a]=null);
    sub.forEach(([a,b])=>pre[(b-dy)*L.w+(a-dx)]=at(L,G,a,b));return ok(L,pre,bx,by,g)?pre:null}
  // un-squash: run must be blocked at its front
  const j=ri(run.length);const [qx,qy]=run[j];const B=at(L,G,qx,qy);if(B.v<4)return null;
  const behind=run.slice(0,j);behind.forEach(([a,b])=>pre[b*L.w+a]=null);
  behind.forEach(([a,b])=>pre[(b-dy)*L.w+(a-dx)]=at(L,G,a,b));
  pre[qy*L.w+qx]=T(B.v/2,B.d);pre[(qy-dy)*L.w+(qx-dx)]=T(B.v/2,j===0?A.d:ri(4));
  return ok(L,pre,bx,by,g)?pre:null;
}
const rev=mode==='sm'?smRev:apRev;
function randPlay(L,g){let cur=g;for(let s=0;s<80;s++){if(!E.tilesLeft(cur))return 1;const m=E.allMoves(L,cur,fn);if(!m.length)return 0;cur=pick(m)[2].g}return 0}
// tier: [w,h,T,walls,steps,minTiles,maxTiles,count]
const tiers=[[4,4,8,0,4,2,4,4],[4,4,8,1,6,3,6,4],[5,5,16,2,8,4,9,5],[5,5,16,3,10,5,10,4],[6,6,32,4,12,5,12,4],[6,6,32,5,15,6,14,3]];
const out=[],used=new Set();
for(const [w,h,t,walls,steps,mn,mx,count] of tiers){
  const L={w,h,t};const pool=[];let tries=0;
  while(pool.length<count*5&&tries<25000){tries++;
    let g=Array(w*h).fill(null);const wl=ri(walls+1);for(let k=0;k<wl;k++)g[ri(w*h)]=W;
    let n=0,fail=0,mg=0;while(n<steps&&fail<600){const p=rev(L,g);if(p&&tiles(L,p).length<=mx){g=p;n++;if(LASTOP===2)mg++}else fail++}
    if(mg<Math.ceil(steps/3))continue;
    const nt=tiles(L,g).length;if(n<steps||nt<mn)continue;
    const enc=E.encLevel(L,g);if(used.has(enc))continue;
    let s=0;for(let k=0;k<150;k++)s+=randPlay(L,g);const ease=s/150;
    if(mode==='sm'&&ease>0.6&&tiers.indexOf(tiers.find(z=>z[0]===w))>0)continue;
    const sol=E.solve(L,g,fn,40000);const par=sol?sol.length:steps;
    used.add(enc);pool.push({enc,par,ease,nt});}
  pool.sort((a,b)=>mode==='sm'?a.ease-b.ease:(b.par-a.par)||(a.ease-b.ease));// hardest first; take the hardest `count`, then order easy->hard
  const chosen=pool.slice(0,count).sort((a,b)=>mode==='sm'?b.ease-a.ease:a.par-b.par);out.push(...chosen);
  console.error(mode,w+'x'+h,'pool',pool.length,'tries',tries,chosen.map(c=>c.par+'/'+c.ease.toFixed(2)).join(' '));
}
console.log(JSON.stringify(out.map(o=>[o.enc,o.par])));

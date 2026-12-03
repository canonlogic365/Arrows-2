// ===== Shared engine (used by the game AND the offline level generator) =====
const DIRS=[[0,-1],[1,0],[0,1],[-1,0]]; // 0 up,1 right,2 down,3 left
const WALL='#';
function cloneG(g){return g.map(c=>c&&c!==WALL?{id:c.id,v:c.v,d:c.d}:c)}
function inb(L,x,y){return x>=0&&y>=0&&x<L.w&&y<L.h}
// Slide & Merge: tile slides until blocked. Same number = merge. Edge = escape only if v>=target.
function smMove(L,g,x,y){
  const i=y*L.w+x,t=g[i];if(!t||t===WALL)return null;
  const [dx,dy]=DIRS[t.d];let cx=x,cy=y;const G=cloneG(g),gone=[];
  while(true){
    const nx=cx+dx,ny=cy+dy;
    if(!inb(L,nx,ny)){
      if(t.v>=L.t){G[i]=null;gone.push({id:t.id,x:nx,y:ny,k:'esc'});return{g:G,gone,merged:[]};}
      break;}
    const c=G[ny*L.w+nx];
    if(c===null){cx=nx;cy=ny;continue}
    if(c!==WALL&&c.v===t.v){G[i]=null;const m=G[ny*L.w+nx];m.v*=2;m.d=t.d;gone.push({id:t.id,x:nx,y:ny,k:'mrg'});return{g:G,gone,merged:[m.id]};}
    break;}
  if(cx===x&&cy===y)return null;
  G[i]=null;G[cy*L.w+cx]={id:t.id,v:t.v,d:t.d};return{g:G,gone,merged:[]};
}
// Arrow Push: tapped tile pushes the whole train in front of it ONE step.
// If the train is blocked, matching neighbours squash together (front first, chains allowed).
function apMove(L,g,x,y){
  const t=g[y*L.w+x];if(!t||t===WALL)return null;
  const [dx,dy]=DIRS[t.d];const pos=[[x,y]];
  let cx=x,cy=y;
  while(true){const nx=cx+dx,ny=cy+dy;if(!inb(L,nx,ny))break;const c=g[ny*L.w+nx];if(c===null||c===WALL)break;pos.push([nx,ny]);cx=nx;cy=ny;}
  const G=cloneG(g),gone=[],merged=[];
  const fx=cx+dx,fy=cy+dy,tiles=pos.map(([a,b])=>G[b*L.w+a]);
  const front=tiles[tiles.length-1];
  const free=inb(L,fx,fy)&&G[fy*L.w+fx]===null;
  const esc=!inb(L,fx,fy)&&front.v>=L.t;
  if(free||esc){
    pos.forEach(([a,b])=>G[b*L.w+a]=null);
    let k=0;
    if(esc){gone.push({id:front.id,x:fx,y:fy,k:'esc'});k=1}
    for(let j=tiles.length-1-k;j>=0;j--){const [a,b]=pos[j];G[(b+dy)*L.w+(a+dx)]=tiles[j]}
    return{g:G,gone,merged};}
  // blocked: squash. list front->back
  let list=tiles.slice().reverse(),did=false;
  while(true){let f=-1;for(let j=0;j<list.length-1;j++)if(list[j].v===list[j+1].v){f=j;break}
    if(f<0)break;did=true;const keep=list[f],dead=list[f+1];keep.v*=2;merged.push(keep.id);
    gone.push({id:dead.id,mergeInto:keep.id,k:'mrg'});list.splice(f+1,1);}
  if(!did)return null;
  pos.forEach(([a,b])=>G[b*L.w+a]=null);
  const posF=pos.slice().reverse();
  list.forEach((tt,j)=>{const [a,b]=posF[j];G[b*L.w+a]=tt});
  // fill merge-target coordinates for animation
  const into={};gone.forEach(o=>{if(o.mergeInto)into[o.id]=o.mergeInto});
  gone.forEach(o=>{if(o.mergeInto){let tgt=o.mergeInto;while(into[tgt])tgt=into[tgt];o.mergeInto=tgt;const j=list.findIndex(q=>q.id===tgt);o.x=posF[j][0];o.y=posF[j][1]}});
  return{g:G,gone,merged:[...new Set(merged)].filter(id=>list.some(q=>q.id===id))};
  return{g:G,gone,merged:[...new Set(merged)]};
}
function tilesLeft(g){return g.some(c=>c&&c!==WALL)}
function keyOf(g){return g.map(c=>c===null?'.':c===WALL?'#':c.v+'_'+c.d).join(',')}
function allMoves(L,g,fn){const out=[];for(let y=0;y<L.h;y++)for(let x=0;x<L.w;x++){const c=g[y*L.w+x];if(c&&c!==WALL){const r=fn(L,g,x,y);if(r)out.push([x,y,r])}}return out}
// BFS solver -> shortest list of [x,y] taps, or null
function solve(L,g,fn,cap){
  cap=cap||200000;const start=keyOf(g);if(!tilesLeft(g))return[];
  const seen=new Map([[start,null]]);let q=[g],qi=0;const gs=[g];const keys=[start];
  const prev=new Map();
  while(qi<q.length){const cur=q[qi++];const ck=keyOf(cur);
    for(const [x,y,r] of allMoves(L,cur,fn)){const k=keyOf(r.g);if(seen.has(k))continue;seen.set(k,1);prev.set(k,[ck,x,y]);
      if(!tilesLeft(r.g)){const path=[];let kk=k;while(kk!==start){const [p,a,b]=prev.get(kk);path.unshift([a,b]);kk=p}return path}
      q.push(r.g);if(seen.size>cap)return undefined;}}
  return null;
}
// level string: "w,h,t|cells" cells: '.', '#', or 'v' + dir letter (u r d l)
function parseLevel(s){const [hd,body]=s.split('|');const [w,h,t]=hd.split(',').map(Number);let id=1;
  const g=body.split(' ').map(c=>c==='.'?null:c==='#'?WALL:{id:id++,v:+c.slice(0,-1),d:'urdl'.indexOf(c.slice(-1))});return{L:{w,h,t},g}}
function encLevel(L,g){return L.w+','+L.h+','+L.t+'|'+g.map(c=>c===null?'.':c===WALL?'#':c.v+'urdl'[c.d]).join(' ')}
if(typeof module!=='undefined')module.exports={DIRS,WALL,smMove,apMove,solve,parseLevel,encLevel,keyOf,allMoves,tilesLeft,cloneG};

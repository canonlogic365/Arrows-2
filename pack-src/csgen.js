// Color Sort level generator with a DFS solver. tubes: arrays bottom->top, capacity 4
let seed=+process.argv[2]||21;const rnd=()=>(seed=(seed*1103515245+12345)&0x7fffffff)/0x7fffffff;
const CAP=4;
function moves(t){const out=[];for(let i=0;i<t.length;i++){const a=t[i];if(!a.length)continue;const c=a[a.length-1];
  let k=1;while(k<a.length&&a[a.length-1-k]===c)k++;
  if(k===a.length&&a.length===CAP)continue; // already done
  for(let j=0;j<t.length;j++){if(i===j)continue;const b=t[j];if(b.length>=CAP)continue;
    if(b.length&&b[b.length-1]!==c)continue;if(!b.length&&k===a.length)continue; // pointless: whole tube to empty
    out.push([i,j,Math.min(k,CAP-b.length)])}}return out}
function apply(t,[i,j,n]){const u=t.map(x=>x.slice());for(let q=0;q<n;q++)u[j].push(u[i].pop());return u}
const key=t=>t.map(x=>x.join('')).sort().join('|');
const done=t=>t.every(x=>!x.length||(x.length===CAP&&x.every(c=>c===x[0])));
function solve(t,cap){const seen=new Set();let n=0;const path=[];
  function dfs(s){if(done(s))return true;if(++n>cap)return false;const k=key(s);if(seen.has(k))return false;seen.add(k);
    const ms=moves(s).sort((a,b)=>(s[b[1]].length?1:0)-(s[a[1]].length?1:0));
    for(const m of ms){path.push(m);if(dfs(apply(s,m)))return true;path.pop()}return false}
  return dfs(t)?path.length:null}
const L='abcdefghijkl';const out=[];
for(let i=0;i<40;i++){const n=Math.min(12,3+Math.floor(i/3.5));let lv=null;
  for(let tr=0;tr<500&&!lv;tr++){const segs=[];for(let c=0;c<n;c++)for(let q=0;q<CAP;q++)segs.push(L[c]);
    for(let q=segs.length-1;q>0;q--){const r=Math.floor(rnd()*(q+1));[segs[q],segs[r]]=[segs[r],segs[q]]}
    const t=[];for(let c=0;c<n;c++)t.push(segs.slice(c*CAP,c*CAP+CAP));t.push([],[]);
    if(t.some(x=>x.length===CAP&&x.every(c=>c===x[0])))continue;
    // avoid too many same-colour neighbours (too easy)
    let adj=0;t.forEach(x=>{for(let q=1;q<x.length;q++)if(x[q]===x[q-1])adj++});if(adj>n*0.6)continue;
    const s=solve(t,300000);if(s)lv=[t.map(x=>x.join('')).join('|'),s]}
  if(!lv){console.error('fail',i);process.exit(1)}out.push(lv)}
console.log(JSON.stringify(out));console.error('ok',out.length,out.map(o=>o[0].split('|').length-2).join(','));

import sys,json
from playwright.sync_api import sync_playwright
URL=sys.argv[1] if len(sys.argv)>1 else 'http://localhost:8765/pack/'
fails=[];shots='/tmp/shots'
def check(c,msg):
  print(('PASS ' if c else 'FAIL ')+msg)
  if not c:fails.append(msg)
CS_SOLVE="""(()=>{const CAP=4;const t0=CSG.t.map(x=>x.slice());
function moves(t){const out=[];for(let i=0;i<t.length;i++){const a=t[i];if(!a.length)continue;const c=a[a.length-1];let k=1;while(k<a.length&&a[a.length-1-k]===c)k++;
 if(k===a.length&&a.length===CAP)continue;for(let j=0;j<t.length;j++){if(i===j)continue;const b=t[j];if(b.length>=CAP)continue;if(b.length&&b[b.length-1]!==c)continue;if(!b.length&&k===a.length)continue;out.push([i,j,Math.min(k,CAP-b.length)])}}return out}
function apply(t,[i,j,n]){const u=t.map(x=>x.slice());for(let q=0;q<n;q++)u[j].push(u[i].pop());return u}
const key=t=>t.map(x=>x.join(',')).sort().join('|');const done=t=>t.every(x=>!x.length||(x.length===CAP&&x.every(c=>c===x[0])));
const seen=new Set(),path=[];function dfs(s){if(done(s))return true;const k=key(s);if(seen.has(k))return false;seen.add(k);
 for(const m of moves(s).sort((a,b)=>(s[b[1]].length?1:0)-(s[a[1]].length?1:0))){path.push(m);if(dfs(apply(s,m)))return true;path.pop()}return false}
return dfs(t0)?path.map(m=>[m[0],m[1]]):null})()"""
with sync_playwright() as pw:
  b=pw.chromium.launch();ctx=b.new_context(viewport={'width':390,'height':780},device_scale_factor=2);p=ctx.new_page()
  errs=[];p.on('pageerror',lambda e:errs.append(str(e)))
  p.goto(URL);p.wait_for_timeout(400)
  check(p.locator('.gcard').count()==6,'hub shows 6 games');p.screenshot(path=f'{shots}/h6.png',full_page=True)
  names=p.locator('.gcard h2').all_inner_texts();print('  order:',names)
  def open_card(name):p.locator('.gcard',has_text=name).click();p.wait_for_timeout(500)
  # ---------- COLOR SORT
  open_card('Color Sort');check(p.locator('#ovHow.show').count()==1,'CS how-to');p.click('#btnHowGo');p.wait_for_timeout(300)
  p.screenshot(path=f'{shots}/cs1.png')
  sol=p.evaluate(CS_SOLVE);check(bool(sol),'CS level 1 solvable in-page')
  for i,j in sol:
    p.locator('#csBoard .tube').nth(i).click();p.wait_for_timeout(60);p.locator('#csBoard .tube').nth(j).click();p.wait_for_timeout(120)
  p.wait_for_timeout(1500);check(p.locator('#ovWin.show').count()==1,f'CS level 1 cleared by tapping ({len(sol)} pours)')
  check(p.locator('#winStars svg.on').count()==3,'CS 3 stars without extra tube')
  sv=json.loads(p.evaluate("localStorage.getItem('pp_v1')"));check(sv['cs']['at']==2,'CS progress saved')
  p.click('#btnNext');p.wait_for_timeout(300);check(p.evaluate("CSG.i")==1,'CS next level')
  # invalid pour: pick a tube then a tube with a different top
  bad=p.evaluate("(()=>{const t=CSG.t;for(let i=0;i<t.length;i++)for(let j=0;j<t.length;j++)if(i!==j&&t[i].length&&t[j].length&&t[j].length<4&&t[i][t[i].length-1]!==t[j][t[j].length-1])return[i,j];return null})()")
  if bad:
    p.locator('#csBoard .tube').nth(bad[0]).click();p.locator('#csBoard .tube').nth(bad[1]).click();p.wait_for_timeout(100)
    check(p.evaluate("CSG.moves")==0,'CS wrong colour pour blocked')
  p.evaluate("CSG.sel=-1;csDraw()")
  n0=p.locator('#csBoard .tube').count();p.click('#csAdd');p.wait_for_timeout(100);check(p.locator('#csBoard .tube').count()==n0+1,'CS + Tube adds a tube')
  p.click('#csAdd');check(p.locator('#csBoard .tube').count()==n0+1,'CS + Tube only once')
  p.evaluate("loadLevel=null;csLoad(39)");p.wait_for_timeout(300);p.screenshot(path=f'{shots}/cs40.png')
  r=p.evaluate("(()=>{const b=document.querySelectorAll('#csBoard .tube');const R=[...b].map(x=>x.getBoundingClientRect());return{n:b.length,minTop:Math.min(...R.map(r=>r.top)),maxBot:Math.max(...R.map(r=>r.bottom)),maxR:Math.max(...R.map(r=>r.right)),minL:Math.min(...R.map(r=>r.left)),w:R[0].width}})()")
  check(r['minL']>=0 and r['maxR']<=390 and r['w']>=24,f'CS level 40 (14 tubes) fits screen {r}')
  p.locator('#cs .toHub').click();p.wait_for_timeout(200)
  # ---------- BLOCK DROP
  open_card('Block Drop');p.click('#btnHowGo');p.wait_for_timeout(300);p.screenshot(path=f'{shots}/bd1.png')
  pc=p.locator('#bdTray .pc').first;bb=pc.bounding_box();brd=p.locator('#bdBoard').bounding_box()
  p.mouse.move(bb['x']+bb['width']/2,bb['y']+bb['height']/2);p.mouse.down()
  # target the middle of the board: piece is drawn above the finger, so aim lower
  for k in range(8):p.mouse.move(brd['x']+brd['width']/2,brd['y']+brd['height']*0.75+k,steps=2)
  p.screenshot(path=f'{shots}/bd_drag.png');p.mouse.up();p.wait_for_timeout(300)
  check(p.evaluate("BD.g.filter(Boolean).length")>0 and p.evaluate("BD.score")>0,'BD drag-and-drop places a block')
  # line clear: row 0 full except col 0, single-cell piece in tray
  p.evaluate("BD.g=Array(64).fill(null);for(let c=1;c<8;c++)BD.g[c]='#7bd88f';BD.tray=[{cells:[[0,0]],col:'#ff6b8b'},null,null];BD.score=0;bdLayout()")
  sc0=p.evaluate("BD.score");p.evaluate("bdPlace(0,0,0)");p.wait_for_timeout(700)
  check(p.evaluate("BD.g.filter(Boolean).length")==0 and p.evaluate("BD.score")>=11,'BD full row clears and scores')
  check(p.evaluate("BD.tray.filter(Boolean).length")==3,'BD tray refills after all 3 used')
  # game over
  p.evaluate("BD.g=Array(64).fill(null).map((_,i)=>(Math.floor(i/8)+i%8)%2?'#7c8cff':null);BD.tray=[{cells:[[0,0],[0,1]],col:'#fff'},null,null];BD.score=42;bdAfter()");p.wait_for_timeout(900)
  check(p.locator('#ovWin.show').count()==1,'BD game over when nothing fits');p.screenshot(path=f'{shots}/bd_over.png')
  p.click('#btnNext');p.wait_for_timeout(300);check(p.evaluate("BD.score")==0 and not p.evaluate("BD.over"),'BD play again resets')
  # resume
  p.evaluate("bdPlace(0,...(()=>{for(let r=0;r<8;r++)for(let c=0;c<8;c++)if(bdFits(BD.tray[0].cells,r,c,BD.g))return[r,c]})())");p.wait_for_timeout(600)
  sc=p.evaluate("BD.score");p.reload();p.wait_for_timeout(500)
  check(p.locator('.gcard',has_text='Block Drop').inner_text().find('Resume')>=0,'hub offers Resume for Block Drop')
  open_card('Block Drop');check(p.evaluate("BD.score")==sc,'BD resumes saved game')
  p.locator('#bd .toHub').click();p.wait_for_timeout(200)
  # ---------- MERGE DROP
  open_card('Merge Drop');p.click('#btnHowGo');p.wait_for_timeout(300)
  p.evaluate("MD.g=[[{id:900,v:4}],[{id:901,v:2}],[],[],[]];MD.cur=2;MD.next=2;MD.score=0;mdLayout()");p.wait_for_timeout(200)
  cb=p.locator('#mdBoard').bounding_box();cw=cb['width']/5
  p.mouse.click(cb['x']+cw*1.5,cb['y']+cb['height']/2);p.wait_for_timeout(1500)
  g=p.evaluate("MD.g.map(c=>c.map(t=>t.v))");check(g[0]==[] and g[1]==[8],f'MD chain merge 2+2 then +4 = 8 (got {g})')
  check(p.evaluate("MD.score")==12,'MD chain scores 4 + 8')
  p.evaluate("MD.g=[[{id:910,v:2}],[{id:911,v:2}],[],[],[]];MD.cur=2;MD.score=0;mdLayout()")
  p.mouse.click(cb['x']+cw*2.5,cb['y']+cb['height']/2);p.wait_for_timeout(600)
  p.evaluate("MD.cur=2");p.wait_for_timeout(50)
  # drop a 2 between two 2s at the bottom => triple merge x4
  p.evaluate("MD.g=[[{id:920,v:2}],[],[{id:921,v:2}],[],[]];MD.cur=2;MD.score=0;mdLayout()")
  p.mouse.click(cb['x']+cw*1.5,cb['y']+cb['height']/2);p.wait_for_timeout(900)
  g=p.evaluate("MD.g.map(c=>c.map(t=>t.v))");check(g[1]==[8] and not g[0] and not g[2],f'MD triple merge makes 8 (got {g})')
  p.screenshot(path=f'{shots}/md.png')
  p.evaluate("let v=4;MD.g=MD.g.map((c,x)=>Array.from({length:7},(_,y)=>({id:1000+x*10+y,v:Math.pow(2,2+((x+y)%5))})));MD.cur=2;mdLayout()")
  p.mouse.click(cb['x']+cw*0.5,cb['y']+cb['height']/2);p.wait_for_timeout(300)
  p.evaluate("(async()=>{MD.g[4][6].v=2;MD.cur=2;MD.next=2;await mdDrop(4)})()");p.wait_for_timeout(1500)
  check(p.locator('#ovWin.show').count()==1 or p.evaluate("MD.over"),'MD game over when board full')
  p.screenshot(path=f'{shots}/md_over.png')
  check(not errs,'no page errors '+'; '.join(errs[:3]))
  b.close()
print('FAILS:',len(fails));sys.exit(1 if fails else 0)

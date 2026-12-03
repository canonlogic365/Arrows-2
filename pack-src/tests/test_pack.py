import sys,json
from playwright.sync_api import sync_playwright
URL=sys.argv[1] if len(sys.argv)>1 else 'http://localhost:8765/pack/'
fails=[];shots='/tmp/shots'
import os;os.makedirs(shots,exist_ok=True)
def check(c,msg):
  print(('PASS ' if c else 'FAIL ')+msg)
  if not c:fails.append(msg)
def tap_solution(p,key):
  # solve from current state in-page, then tap each tile with a real mouse click
  for step in range(40):
    if p.evaluate("C.won"):return step
    if not p.evaluate("tilesLeft(C.g)"):return step
    xy=p.evaluate("(()=>{const s=solve(C.L,C.g,C.G.fn,200000);return s&&s.length?s[0]:null})()")
    if not xy:return -1
    tid=p.evaluate(f"C.g[{xy[1]}*C.L.w+{xy[0]}].id")
    p.locator(f'.tile[data-id="{tid}"]:not(.dead)').click();p.wait_for_timeout(380)
  return -2
with sync_playwright() as pw:
  b=pw.chromium.launch();ctx=b.new_context(viewport={'width':390,'height':780},device_scale_factor=2,has_touch=False);p=ctx.new_page()
  errs=[];p.on('pageerror',lambda e:errs.append(str(e)))
  p.goto(URL);p.wait_for_timeout(400)
  check(p.locator('.gcard').count()==6,'hub shows 6 games')
  p.screenshot(path=f'{shots}/1_hub.png')
  # ---- Slide & Merge
  p.locator('.gcard').nth(0).click();p.wait_for_timeout(500)
  check(p.locator('#ovHow.show').count()==1,'how-to shows first time')
  p.screenshot(path=f'{shots}/2_sm_how.png')
  p.click('#btnHowGo');p.wait_for_timeout(400)
  n=p.evaluate("C.g.filter(c=>c&&c!==WALL).length");check(p.locator('.tile').count()==n,f'SM tiles rendered ({n})')
  p.screenshot(path=f'{shots}/3_sm_l1.png')
  # undo test
  xy=p.evaluate("solve(C.L,C.g,C.G.fn)[0]");tid=p.evaluate(f"C.g[{xy[1]}*C.L.w+{xy[0]}].id")
  before=p.evaluate("keyOf(C.g)");p.locator(f'.tile[data-id="{tid}"]').click();p.wait_for_timeout(400)
  check(p.evaluate("C.moves")==1,'SM move counted');p.click('#btnUndo');p.wait_for_timeout(200)
  check(p.evaluate("keyOf(C.g)")==before and p.evaluate("C.moves")==0,'undo restores board')
  r=tap_solution(p,'sm');p.wait_for_timeout(1400)
  check(r>0 and p.locator('#ovWin.show').count()==1,f'SM level 1 solved by clicking ({r} moves)')
  check(p.locator('#winStars svg.on').count()==3,'3 stars at par')
  p.screenshot(path=f'{shots}/4_sm_win.png')
  sv=json.loads(p.evaluate("localStorage.getItem('pp_v1')"));check(sv['sm']['at']==2 and sv['sm']['best']['1']==3,'progress saved')
  p.click('#btnNext');p.wait_for_timeout(400);check(p.evaluate("C.idx")==1,'next level loads')
  # play a late level via level select hack + hint
  p.evaluate("S.sm.at=24;loadLevel(23)");p.wait_for_timeout(400);p.screenshot(path=f'{shots}/5_sm_l24.png')
  p.click('#btnHint');p.wait_for_timeout(1500);check(p.locator('.tile.hint').count()==1,'hint highlights a tile on hardest SM level')
  # bump: find an invalid tile
  bad=p.evaluate("(()=>{for(let i=0;i<C.g.length;i++){const t=C.g[i];if(t&&t!==WALL&&!smMove(C.L,C.g,i%C.L.w,Math.floor(i/C.L.w)))return t.id}return null})()")
  if bad:
    p.locator(f'.tile[data-id="{bad}"]').click();p.wait_for_timeout(100);check(p.evaluate("C.moves")==0,'blocked tile does not count a move')
  p.click('#btnBack');p.wait_for_timeout(300)
  check('1' in p.locator('#totalStars').inner_text() or p.locator('#totalStars').inner_text()=='3','hub total stars updated')
  # ---- Arrow Push
  p.locator('.gcard').nth(1).click();p.wait_for_timeout(400);p.click('#btnHowGo');p.wait_for_timeout(300)
  p.screenshot(path=f'{shots}/6_ap_l1.png')
  # preview by long press
  xy=p.evaluate("solve(C.L,C.g,C.G.fn)[0]");tid=p.evaluate(f"C.g[{xy[1]}*C.L.w+{xy[0]}].id")
  box=p.locator(f'.tile[data-id="{tid}"]').bounding_box();p.mouse.move(box['x']+box['width']/2,box['y']+box['height']/2);p.mouse.down();p.wait_for_timeout(500)
  check(p.locator('.ghost').count()>=1,'hold shows push preview ghosts');p.screenshot(path=f'{shots}/7_ap_preview.png')
  p.mouse.up();p.wait_for_timeout(200);check(p.locator('.ghost').count()==0 and p.evaluate("C.moves")==0,'releasing preview does not move')
  r=tap_solution(p,'ap');p.wait_for_timeout(1400);check(r>0 and p.locator('#ovWin.show').count()==1,f'AP level 1 solved ({r} moves)')
  p.click('#btnNext');p.wait_for_timeout(300)
  p.evaluate("S.ap.at=24;loadLevel(AP_LEVELS.length-1)");p.wait_for_timeout(400);p.screenshot(path=f'{shots}/8_ap_last.png')
  r=tap_solution(p,'ap');p.wait_for_timeout(1400);check(r>0 and p.locator('#ovWin.show').count()==1,f'AP last level solvable by clicking ({r} moves)')
  p.screenshot(path=f'{shots}/9_ap_win.png')
  p.click('#btnNext');p.wait_for_timeout(300)
  # ---- Arrow Escape
  p.locator('.gcard',has_text='Arrow Escape').click();p.wait_for_timeout(1500)
  fr=p.frame_locator('#ae iframe');check(fr.locator('canvas').count()>=1,'Arrow Escape loads inside the pack')
  p.screenshot(path=f'{shots}/10_ae.png')
  p.click('#aeBack');p.wait_for_timeout(300);check(p.locator('#hub.on').count()==1,'back from Arrow Escape to hub')
  check(not errs,'no page errors '+';'.join(errs[:3]))
  b.close()
print('FAILS:',len(fails));sys.exit(1 if fails else 0)

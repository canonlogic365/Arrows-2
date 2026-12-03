import json,re,os
B=os.path.dirname(os.path.abspath(__file__));O=os.path.join(B,'..','out');os.makedirs(O,exist_ok=True)
eng=open(f'{B}/engine.js').read().replace("if(typeof module!=='undefined')module.exports=","//")
eng=re.sub(r"^//.*$","",eng,flags=re.M)
sm=json.load(open(f'{B}/sm.json'));ap=json.load(open(f'{B}/ap.json'))
cs=json.load(open(f'{B}/cs.json'))
lv=f"const SM_LEVELS={json.dumps(sm)};\nconst AP_LEVELS={json.dumps(ap)};\nconst CS_LEVELS={json.dumps(cs)};"
h=open(f'{B}/shell.html').read().replace('/*ENGINE*/',eng).replace('/*LEVELS*/',lv).replace('/*APP*/',open(f'{B}/app.js').read().replace('/*GAMES2*/',open(f'{B}/games2.js').read()))
open(f'{O}/index.html','w').write(h)
json.dump({"name":"Puzzle Pack","short_name":"Puzzle Pack","start_url":"./","scope":"./","display":"standalone","background_color":"#0b0d1a","theme_color":"#0b0d1a",
 "icons":[{"src":"icon-192.png","sizes":"192x192","type":"image/png"},{"src":"icon-512.png","sizes":"512x512","type":"image/png"}]},open(f'{O}/manifest.json','w'),indent=1)
open(f'{O}/sw.js','w').write("""const C='pp-v2';const F=['./','index.html','manifest.json','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(F)))});
self.addEventListener('activate',e=>e.waitUntil(clients.claim()));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||!e.request.url.includes('/pack/'))return;
 e.respondWith(fetch(e.request).then(r=>{const cp=r.clone();caches.open(C).then(c=>c.put(e.request,cp));return r}).catch(()=>caches.match(e.request)))});
""")
from PIL import Image,ImageDraw
for s in (192,512):
  im=Image.new('RGB',(s,s),'#0b0d1a');d=ImageDraw.Draw(im);u=s/16
  cols=['#b49cff','#8fb8ff','#ff9ecb','#ffd166']
  for i,(x,y) in enumerate([(2,2),(8.5,2),(2,8.5),(8.5,8.5)]):
    d.rounded_rectangle([x*u,y*u,(x+5.5)*u,(y+5.5)*u],radius=1.4*u,fill=cols[i])
  im.save(f'{O}/icon-{s}.png')
print('built',os.path.getsize(f'{O}/index.html'))

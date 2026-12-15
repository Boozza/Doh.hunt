import os
os.chdir(os.path.dirname(os.path.abspath(__file__)))
import json,glob,os
import datetime
VER=open('VERSION').read().strip();VD=datetime.date.today().isoformat()
t=open('app_template.html').read().replace('__VER__',VER).replace('__VERDATE__',VD)
t=t.replace("</style>",open('v44.css').read()+open('v11.css').read()+"</style>",1).replace("loadCity(sel.value);\ninitDb().then(initField);",open('v44.js').read()+"\n"+open('v11.js').read()+"\nloadCity(sel.value);\ninitDb().then(initField);",1)
d=open('data.json').read().replace('</','<\\/')
# Claude-version build: embed detailed streets when present (src/streets/<CODE>.json)
D=json.load(open('data.json'));ns=0
for f in glob.glob('streets/*.json'):
    if f.endswith('_summary.json'):continue
    S=json.load(open(f));c=next((x for x in D['cities'] if x['code']==S.get('code')),None)
    if c:c['streets']={k:S.get(k,[]) for k in ('M','m','f','L')};ns+=1
os.makedirs('../out',exist_ok=True)
open('../out/hunt_planner.html','w').write(t.replace('__FLAVOR__','Claude').replace('__DATA__',json.dumps(D,ensure_ascii=False,separators=(',',':')).replace('</','<\\/')))
print('artifact build: streets for',ns,'cities')
seed={}
for f in glob.glob('seed/*.json'):
    j=json.load(open(f)); seed[j['city']]=j['ids']
seed['SPACE']=['SPACE_02']
st=json.load(open('../site/data/status.json'));nw=json.load(open('../site/data/news.json'))
ad=open('mapstyle.js').read()+'\n'+open('adapter.js').read().replace('__SEED__',json.dumps(seed)).replace('__CHANGES__',json.dumps(st['changes'])).replace('__ITEMS__',json.dumps(nw['items']))+'\n'+open('ug.js').read()
# v12: web build logs swallowed errors (Me > Score > Problem log) instead of dropping them
import re
LOGC=lambda x:re.sub(r'catch\((\w+)\)\{\}',r'catch(\1){_dl(\1)}',x)
ad=LOGC(ad)+'\n'+open('v12.js').read()+'\n'+open('v122.js').read()
s=LOGC(t).replace('__FLAVOR__','Netlify').replace("loadCity(sel.value);\ninitDb().then(initField);",ad+"\nloadCity(sel.value);\ninitDb().then(initField);")
s=s.replace("</style>",""".leaflet-container{background:#141c3e;font-family:var(--f-body)}
.rnum{background:#0a0d1c;color:#fff;border:1px solid #ff5aa8;font-family:var(--f-mono);font-weight:600;padding:0 4px;box-shadow:none}
.rnum:before{display:none}
.flag{font-size:22px;color:#ffd90f;text-shadow:0 0 3px #000}
.maptools{z-index:500}.legend,.hint{z-index:500}.card{z-index:503}
.mic{display:none!important}
.near{position:absolute;left:50%;transform:translateX(-50%);bottom:56px;z-index:502;display:flex;align-items:center;gap:8px;max-width:calc(100% - 20px);background:rgba(10,13,28,.92);border:2px solid var(--line);border-radius:10px;padding:6px 10px;font-size:14px;white-space:nowrap}
.near.hot{border-color:var(--green);box-shadow:0 0 0 3px rgba(69,240,138,.35)}.near .arrow{font-size:22px;transition:transform .15s}
#near-cmp.on{outline:2px solid var(--yellow)}
.hunt{z-index:1000}
.sbbtn{position:relative;margin-right:0;border-top-right-radius:0;border-bottom-right-radius:0;color:var(--cyan);border-color:var(--cyan)}.sbbtn .pxi{filter:drop-shadow(1px 1px 0 #ff2a8c)}.sbbtn[aria-expanded="true"]{background:var(--cyan);color:#06121a}
.sbcar{color:var(--cyan);border-color:var(--cyan);border-left:0;border-top-left-radius:0;border-bottom-left-radius:0;padding:7px 6px;margin-right:6px;line-height:18px;font-size:12px}.sbcar[aria-expanded="true"]{background:var(--cyan);color:#06121a}
.sbbtn[data-st=sync] .pxi{animation:sbp .8s steps(2) infinite}@keyframes sbp{50%{opacity:.35}}
.sbdot{position:absolute;right:-4px;top:-4px;width:9px;height:9px;background:#7d8199;box-shadow:0 0 0 2px var(--bg)}.sbbtn[data-st=ok] .sbdot{background:var(--green)}.sbbtn[data-st=err] .sbdot{background:#ff8a1f}.sbbtn[data-st=sync] .sbdot{background:var(--yellow)}
.sbpanel input{width:100%;box-sizing:border-box}.sbpanel .muted{font-size:12px}
.hpin{width:30px;height:30px;display:grid;place-items:center;background:#0a0d1c;color:#ff5aa8;border:2px solid #ff5aa8;box-shadow:3px 3px 0 #ffd90f}
:root[data-theme="light"] .leaflet-container{background:#eef1f4}:root[data-theme="light"] .leaflet-tooltip.ilbl{background:rgba(255,255,255,.9);color:#15191e}:root[data-theme="light"] .rnum{background:#fff;color:#15191e}
.navbar{position:absolute;left:50%;transform:translateX(-50%);bottom:52px;z-index:504;width:min(560px,calc(100% - 20px));background:rgba(10,13,28,.95);border:2px solid var(--cyan);border-radius:12px;padding:8px 10px;display:grid;gap:6px;box-shadow:0 4px 18px #000a}
.navbar.hot{border-color:var(--green);box-shadow:0 0 0 3px rgba(69,240,138,.35)}
.nb-turn{display:flex;align-items:center;gap:10px;font-size:16px;font-weight:600;line-height:1.25}.nb-ic{font-size:26px;min-width:30px;text-align:center}
.nb-sub{display:flex;align-items:center;gap:6px;font-size:13px;color:var(--muted);flex-wrap:wrap}.nb-sub b{color:var(--yellow);font-family:var(--f-mono)}.nb-sub .sp{flex:1}
#screen:has(#navbar:not([hidden])) #near,#screen:has(#navbar:not([hidden])) .legend{display:none}
.leaflet-container.darkbase{background:#0b0d12}
.tiles-dark{filter:invert(1) hue-rotate(180deg) brightness(.85) contrast(.9)}
.leaflet-tooltip.ilbl{background:rgba(10,13,28,.85);color:#eef0ff;border:0;box-shadow:none;font:600 11px 'IBM Plex Mono',monospace;padding:1px 4px}.leaflet-tooltip.ilbl:before{display:none}
.leaflet-container{isolation:isolate}
.chb{width:16px;height:16px;border-radius:50%;color:#0a0d1c;font:700 11px/16px var(--f-mono);text-align:center;box-shadow:0 0 0 2px #0a0d1c}
.mpin{width:30px;height:30px;border-radius:50% 50% 50% 4px;background:#0a0d1c;border:2px solid var(--c);color:var(--c);font:700 13px/26px var(--f-mono);text-align:center;position:relative;box-shadow:0 1px 4px #000a}
.mpin i{position:absolute;right:-9px;top:-9px;min-width:17px;height:17px;padding:0 3px;border-radius:9px;background:var(--c);color:#0a0d1c;font:700 10px/17px var(--f-mono);font-style:normal}
.mpin.cur{transform:scale(1.25);box-shadow:0 0 0 3px #fff,0 2px 8px #000}
.mrow{display:flex;align-items:center;gap:8px;padding:7px 0;border-top:1px solid var(--line)}
.mrow .mtx{flex:1;min-width:0;display:flex;flex-direction:column}.mrow .mtx b{font-size:13px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.mrow .mtx span{font-size:11.5px;color:var(--muted)}
.mdot{width:10px;height:10px;border-radius:50%;flex:none}
#mh-btn.on{outline:2px solid #ffd90f}
.mpb{font:600 13px var(--f-body);padding:7px 11px;border-radius:6px;border:1px solid #0a0d1c;background:#fff;color:#0a0d1c!important;text-decoration:none;cursor:pointer}.mpb.y{background:#ffd90f}
.hotelbox>*,#mh-list,#mh-res{min-width:0}
</style>""",1)
s=s.replace('</style>',open('v12.css').read()+'</style>',1)  # v12 readability rules come last
head='''<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>D'oh! Hunt Planner</title>
<meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent"><meta name="theme-color" content="#0a0d1c">
<link rel="manifest" href="manifest.json"><link rel="apple-touch-icon" sizes="180x180" href="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAALQAAAC0CAIAAACyr5FlAAADNElEQVR4Xu3dL4tVQQDG4bOiRVnsYjFaTIKfQXCtIjaLTbCIH0EsC9sstmWxuoKfQTBZjDa7iMkiWJ2Bebkzw1z2eap313PX5Tf/zrkeXD28uUHJJT8Wavxy4JeDnHKgHOSUA+UgpxwoBznlQDnIKQfKQe5y+5f8/vKr/cUs69rdw8ZrM6xgWCGnHCgHOeVAOcgpB8pBTjlQDnLKgXKQUw6Ug5xyoBzklAPlIKccKAc55UA5yAWPJqzjyeMr/1/M6dmfRa5w8ctrZ1jBsEJOOVAOcsqBcpDby6VscdVaXEBu28Al7vy/cTLDCoYVcsqBcpBTDpSDnHJQddD+f7yt82mCP0/e7t0/6fXnzxa5Zp8mSAeGFUxIySkHykFOOVAOckvvc0T7GQ/uPyq+/Y+f3uc/liavX3wovu7V8cOmr/9n/v6HfQ46MOfAnIOccqAc5JSDqiWWstGS9YIYt8S1lKUDwwompOSUA+UgpxwoB7nZH8EQbWlEZ+J3zl+2v/2vR2/aX7xtA7959U6Dk8IFjtv8KDKsYFghpxwoBznlQDnIzV7KRqLbuPfUuJvjd2dYwbBCTjlQDnLKgXKQUw6qRj2aEB3Nz39APj37jt5OJLotoSZ6Ox5NoAPDCiak5JQD5SCnHCgHuVH7HN/O7xUv5sb3p/lF7iTaA4iM2/yo+XHrXfGPbh99br9y+xx0YM6BOQc55UA5yCkHVbMfTSguxtL1bfGYe53nGIp3IKSPINRWrTMpB+Yc5JQD5SCnHCgHOeWgavaRfSTd/2iXnuOPO53vsp/hyJ7ZDCuYkJJTDpSDnHIwfSlbU7srfXfj1r2pLqvTomjJWuPuczowrGBCSk45UA5yyoFykBt1ZB8Zt/mxv7psaRTZ56ADcw7MOcgpB8pBTjlQDnKzP4KhqLamr+1/FF8fbZakuwi7f/PovSzCsIJhhZxyoBzklAPlILf0kX264NxH85e4juzpwJwDcw5yyoFykFMOlIPcEvsczGSfgw7MOTDnIKccKAc55UA5yCkHykFOOVAOcsqBcpBTDqqCI3suGuXAnIOccqAc5JQD5SCnHCgHOeVAOcgpB8pBTjmo+gvDYpiVhmyg7gAAAABJRU5ErkJggg=="><link rel="icon" type="image/png" sizes="32x32" href="/favicon.png"><meta name="apple-mobile-web-app-title" content="D'oh! Hunt">
<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css">
<script src="https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js"></script>
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/maplibre-gl@5.24.1/dist/maplibre-gl.css" integrity="sha384-uTttxo/aOKbdE5RlD/SPzSDoDmNvGlUYPjONi2MN/b7c9HPSvW07OIuyP7uL6jxK" crossorigin="anonymous">
<script src="https://cdn.jsdelivr.net/npm/maplibre-gl@5.24.1/dist/maplibre-gl.js" integrity="sha384-nXMl9YiLoSG5KBPTFgvxVuIqQQcqIvo0bFrvoEaGJC6r7IibIzF1S36Zbf/sKBtL" crossorigin="anonymous"></script>
<script src="https://cdn.jsdelivr.net/npm/@maplibre/maplibre-gl-leaflet@0.1.4/leaflet-maplibre-gl.js" integrity="sha384-tXYNKOHx4T02jMP7YYCtBxPIv1B5gaA5mcVPBzqMp6d7VzWzxJgI2aWF/nJLrQdS" crossorigin="anonymous"></script>
<script>try{if(navigator.standalone===true||matchMedia('(display-mode: standalone)').matches)document.documentElement.classList.add('sa')}catch(e){}</script>
<style>html{padding-top:env(safe-area-inset-top);padding-bottom:env(safe-area-inset-bottom)}body{margin:0}[hidden]{display:none!important}
/* v12.2.3 · iOS 26 home-screen app (WebKit bug 301108): with the see-through status bar the page is laid out one status bar short and the strip under it is never drawn. A page that is a little taller than that short view makes iOS use the full screen. border-box keeps the page exactly one screen tall, so nothing scrolls. */
html.sa{box-sizing:border-box;min-height:min(100lvh,calc(100% + env(safe-area-inset-top,0px)))}
@media (display-mode: standalone){html{box-sizing:border-box;min-height:min(100lvh,calc(100% + env(safe-area-inset-top,0px)))}}</style>
</head><body>'''
# v12: the web map draws from vector tiles, so the old canvas outlines (rails, roads, water, rivers) are left out of the web build
DW=json.load(open('data.json'))
for c in DW['cities']:
    for k in ('rails','roads','water','rivers'):
        if k in c:c[k]=[]
dw=json.dumps(DW,ensure_ascii=False,separators=(',',':')).replace('</','<\\/')
html=head+s.replace('__DATA__',dw)+'</body></html>'
open('../site/index.html','w').write(html)

open('../site/version.json','w').write(json.dumps({'v':VER,'d':VD}))

/* v11.5 · Underground layer: invaders in metro tunnels and on platforms.
   Data is hand-collected (hunter photos, invamap's Paris metro list); no source lists exact tunnel spots. */
const UG_ST={
  'Saint-Paul':[48.85523,2.36108],'Bastille':[48.85308,2.36908],
  'Denfert-Rochereau':[48.83390,2.33273],'Mairie de Montrouge':[48.81843,2.31953],"Porte d'Orléans":[48.82319,2.32536]};
const UG_LINE={'1':{c:'#FFCD00',n:'Line 1'},'4':{c:'#BB4D98',n:'Line 4'}};
const UG={
  PA_274:{k:'tunnel',line:'1',seg:['Saint-Paul','Bastille'],how:'In the line 1 tunnel between Saint-Paul and Bastille. Flash it through the window of a moving train.'},
  PA_1491:{k:'tunnel',line:'4',seg:['Mairie de Montrouge'],how:'In a line 4 tunnel near Mairie de Montrouge. Seen only from the train; the exact section isn’t known.'},
  PA_1493:{k:'tunnel',line:'4',seg:['Mairie de Montrouge',"Porte d'Orléans"],how:'In the line 4 tunnel between Mairie de Montrouge and Porte d’Orléans. Hunters say: ride toward Clignancourt and stand at the back of the train.'},
  PA_1492:{k:'platform',line:'4',seg:["Porte d'Orléans"],how:'At the end of the line 4 platform at Porte d’Orléans. Flashable from the platform.'},
  PA_1494:{k:'platform',line:'4',seg:['Denfert-Rochereau'],how:'On the line 4 platform at Denfert-Rochereau. Flashable from the platform.'}};
const UG_SECRET={NY:{n:26,msg:'About 26 New York pieces (wave 7, 2016) hide in subway tunnels, next to REVS’s diary pages. Their spots aren’t public, so they aren’t on the map.'}};
const UG_C='#3df0ff';
if(FILTER.ug===undefined)FILTER.ug=true;
const isUG=i=>!!(i&&UG[i[0]]);
{const _v=visible;visible=function(i){if(isUG(i)&&!FILTER.ug)return false;return _v(i)}}
{const _c=candidates;candidates=function(){return _c().filter(i=>!(UG[i[0]]&&UG[i[0]].k==='tunnel'))}}
{const _rf=renderFilters;renderFilters=function(){_rf();if(!city)return;const f=$('filters');if(!f)return;
  const n=city.inv.filter(isUG).length,sec=UG_SECRET[city.code];if(!n&&!sec)return;
  const b=document.createElement('button');b.className='fchip ugchip'+(n&&FILTER.ug?' on':'');b.dataset.k='ug';b.style.setProperty('--c',UG_C);
  b.setAttribute('aria-pressed',String(!!(n&&FILTER.ug)));b.title=n?'Invaders in metro tunnels and on platforms':'Hidden in subway tunnels';
  b.innerHTML='<i></i>🚇 Underground <b>'+(n||('~'+sec.n))+'</b>';
  const first=f.querySelector('.note');first?f.insertBefore(b,first):f.appendChild(b);
  b.onclick=()=>{if(!n){toast(sec.msg);return}FILTER.ug=!FILTER.ug;try{localStorage.setItem('hp_filter',JSON.stringify(FILTER))}catch(e){};
    if(selected&&!visible(selected)){selected=null;$('card').hidden=true}renderFilters();draw();if(FILTER.ug)toast(n+' underground pieces: dashed blue rings. Tunnel ones stay out of walking routes.')}}}
const LUG=L.layerGroup().addTo(LM);
{const _d=draw;draw=function(){_d();LUG.clearLayers();if(!city||!FILTER.ug)return;
  let ov=false;try{ov=LM.getZoom()<curThr()&&!worldOn}catch(e){}if(ov)return;
  const z=LM.getZoom(),segs=new Set(),sts=new Set();
  for(const i of city.inv){const u=UG[i[0]];if(!u||!visible(i))continue;
    const ln=UG_LINE[u.line]||{c:UG_C};
    u.seg.forEach(s=>sts.add(s+'|'+u.line));if(u.seg.length===2)segs.add(u.seg.join('|')+'|'+u.line);
    L.circleMarker([i[1],i[2]],{renderer:LR,radius:15,weight:2.5,color:UG_C,dashArray:'3 4',fill:true,fillColor:ln.c,fillOpacity:.12,interactive:false}).addTo(LUG);
    if(z>=13)L.marker([i[1],i[2]],{icon:L.divIcon({className:'',html:'<div class="ugb">'+(u.k==='tunnel'?'🚇':'🚉')+'</div>',iconSize:[18,18],iconAnchor:[22,22]}),interactive:false,keyboard:false}).addTo(LUG)}
  for(const s of segs){const [a,b,l]=s.split('|'),A=UG_ST[a],B=UG_ST[b],c=(UG_LINE[l]||{c:UG_C}).c;if(!A||!B)continue;
    L.polyline([A,B],{renderer:LR,color:c,weight:12,opacity:.22,interactive:false}).addTo(LUG);
    L.polyline([A,B],{renderer:LR,color:c,weight:3,opacity:.95,dashArray:'2 7',lineCap:'square',interactive:false}).addTo(LUG)}
  for(const s of sts){const [a,l]=s.split('|'),A=UG_ST[a],c=(UG_LINE[l]||{c:UG_C}).c;if(!A)continue;
    const m=L.circleMarker(A,{renderer:LR,radius:5,weight:2,color:'#0a0d1c',fillColor:c,fillOpacity:1,interactive:false}).addTo(LUG);
    if(z>=14)m.bindTooltip('Ⓜ '+a,{permanent:true,direction:'left',className:'ilbl ugst',offset:[-7,0]})}}}
{const _ce=cardExtras;cardExtras=function(i){_ce(i);const u=UG[i[0]];if(!u)return;const c=$('card'),ln=UG_LINE[u.line]||{c:UG_C,n:'Metro'};
  const d=document.createElement('div');d.className='ugbox';d.style.setProperty('--lc',ln.c);
  d.innerHTML='<div class="ugh"><span class="ugl">'+escapeHtml(u.line)+'</span>🚇 Underground · '+(u.k==='tunnel'?'in the tunnel':'on the platform')+'</div><div>'+escapeHtml(u.how)+'</div>'+
    (u.k==='tunnel'?'<div class="ugn">The map pin is only the spot above ground. This piece stays out of walking routes. Never go onto the tracks.</div>':'<div class="ugn">The map pin is only the spot above ground: go down into the station.</div>');
  const h=c.querySelector('h3');h?h.after(d):c.appendChild(d)}}
try{const lg=$('legend');if(lg&&!lg.querySelector('.uglg'))lg.insertAdjacentHTML('beforeend','<span class="uglg"><i style="background:none;border:2px dashed '+UG_C+';border-radius:50%"></i>underground (metro)</span>')}catch(e){}
{const s=document.createElement('style');s.textContent=`.ugbox{margin:8px 0;padding:8px 10px;border:1px dashed ${UG_C};border-left:4px solid var(--lc);border-radius:8px;background:rgba(61,240,255,.07);font-size:13px;line-height:1.35;display:grid;gap:4px}
.ugh{font-weight:700;color:${UG_C};display:flex;align-items:center;gap:6px}.ugl{display:inline-grid;place-items:center;width:20px;height:20px;border-radius:50%;background:var(--lc);color:#0a0d1c;font:700 12px var(--f-mono)}
.ugn{font-size:12px;color:var(--muted)}.ugb{font-size:13px;line-height:18px;text-align:center;filter:drop-shadow(0 0 2px #000)}
.leaflet-tooltip.ugst{color:${UG_C}}`;document.head.appendChild(s)}

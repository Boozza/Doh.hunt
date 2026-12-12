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
const UG_NY=[];for(let n=190;n<=215;n++)if(n!==214)UG_NY.push('NY_'+n);
const UG_SECRET={NY:{ids:UG_NY,
  zone:[[40.7395,-74.0125],[40.7395,-73.9405],[40.7115,-73.9330],[40.6830,-73.9650],[40.6930,-74.0020],[40.7020,-74.0190]],
  tip:'🚇 ~25 in subway tunnels · area is a guess',
  msg:'Wave 7 (2016): about 25 New York pieces were put up inside subway tunnels, next to REVS’s diary pages. Nobody has published the exact spots. Hunters link REVS’s pages to the tunnels between Manhattan and Brooklyn (one is seen from the L train), so the shaded area is a guess, not a location.'}};
const UG_C='#3df0ff';
delete FILTER.ug;if(FILTER.ugo===undefined)FILTER.ugo=false;
const isUG=i=>!!(i&&UG[i[0]]);
const ugHas=()=>!!(city&&(UG_SECRET[city.code]||city.inv.some(isUG)));
const ugOn=()=>!!(FILTER.ugo&&ugHas());
{const _v=visible;visible=function(i){if(ugOn())return isUG(i);return _v(i)}}
{const _c=candidates;candidates=function(){return _c().filter(i=>!(UG[i[0]]&&UG[i[0]].k==='tunnel'))}}
function ugFit(){try{const sec=UG_SECRET[city.code];const pts=sec?sec.zone.slice():[];city.inv.filter(isUG).forEach(i=>{pts.push([i[1],i[2]]);UG[i[0]].seg.forEach(s=>UG_ST[s]&&pts.push(UG_ST[s]))});
  if(pts.length){LM.fitBounds(pts,{padding:[50,50],maxZoom:15});view.k=0}}catch(e){}}
{const _rf=renderFilters;renderFilters=function(){_rf();if(!city||!ugHas())return;const f=$('filters');if(!f)return;
  const n=city.inv.filter(isUG).length,sec=UG_SECRET[city.code],on=ugOn();
  const b=document.createElement('button');b.className='fchip ugchip'+(on?' on':'');b.dataset.k='ugo';b.style.setProperty('--c',UG_C);
  b.setAttribute('aria-pressed',String(on));b.title=on?'Show all pieces again':'Show only the pieces in the metro';
  b.innerHTML='<i></i>🚇 Underground <b>'+(n||('~'+sec.ids.length))+'</b>';
  const first=f.querySelector('.note');first?f.insertBefore(b,first):f.appendChild(b);
  b.onclick=()=>{FILTER.ugo=!FILTER.ugo;try{localStorage.setItem('hp_filter',JSON.stringify(FILTER))}catch(e){};
    if(selected&&!visible(selected)){selected=null;$('card').hidden=true}renderFilters();draw();
    if(FILTER.ugo){ugFit();toast(n?'Showing only the '+n+' pieces in the metro. Tap a piece for where to flash it. Tap 🚇 again to see all.':'Tap the shaded area for the list of tunnel pieces. Tap 🚇 again to see all.')}}}}
const LUG=L.layerGroup().addTo(LM);let ugZ13=null;
LM.on('zoomend',()=>{const k=LM.getZoom()>=13;if(k!==ugZ13){ugZ13=k;if(city&&ugHas())draw()}});
function ugSecretPopup(sec){const got=sec.ids.filter(x=>flashed.has(x)).length;
  return '<div class="ugpop"><b>🚇 New York subway pieces</b><div>'+escapeHtml(sec.msg)+'</div><div class="ugn">Flashed '+got+' of '+sec.ids.length+'.</div><div class="ugids">'+sec.ids.map(x=>'<span'+(flashed.has(x)?' class="got"':'')+'>'+x.replace('NY_','')+'</span>').join('')+'</div></div>'}
{const _d=draw;draw=function(){_d();LUG.clearLayers();if(!city||!ugHas())return;
  let ov=false;try{ov=LM.getZoom()<curThr()&&!worldOn}catch(e){}if(ov)return;
  const on=ugOn(),z=LM.getZoom(),segs=new Set(),sts=new Set(),sec=UG_SECRET[city.code];
  if(sec&&on){const pg=L.polygon(sec.zone,{color:UG_C,weight:2,dashArray:'6 6',fillColor:UG_C,fillOpacity:.13}).addTo(LUG);
    pg.bindTooltip(sec.tip,{permanent:true,direction:'center',className:'ilbl ugst ugzone'});pg.bindPopup(()=>ugSecretPopup(sec),{maxWidth:280});
    pg.on('click',e=>{L.DomEvent.stop(e);window.__lastPick=Date.now();pg.openPopup(e.latlng)})}
  for(const i of city.inv){const u=UG[i[0]];if(!u||!visible(i))continue;
    const ln=UG_LINE[u.line]||{c:UG_C};
    u.seg.forEach(s=>sts.add(s+'|'+u.line));if(u.seg.length===2)segs.add(u.seg.join('|')+'|'+u.line);
    L.circleMarker([i[1],i[2]],{renderer:LR,radius:on?18:15,weight:on?3.5:2.5,color:UG_C,dashArray:'3 4',fill:true,fillColor:ln.c,fillOpacity:on?.25:.12,interactive:false}).addTo(LUG);
    if(on||z>=13)L.marker([i[1],i[2]],{icon:L.divIcon({className:'',html:'<div class="ugb">'+(u.k==='tunnel'?'🚇':'🚉')+'</div>',iconSize:[18,18],iconAnchor:[24,24]}),interactive:false,keyboard:false}).addTo(LUG);
    if(on)L.marker([i[1],i[2]],{icon:L.divIcon({className:'',html:'',iconSize:[1,1]}),interactive:false,keyboard:false}).bindTooltip(i[0]+' · '+(u.k==='tunnel'?'tunnel':'platform'),{permanent:true,direction:'right',className:'ilbl ugst',offset:[16,0]}).addTo(LUG)}
  if(!on&&z<13)return;
  for(const s of segs){const [a,b,l]=s.split('|'),A=UG_ST[a],B=UG_ST[b],c=(UG_LINE[l]||{c:UG_C}).c;if(!A||!B)continue;
    L.polyline([A,B],{renderer:LR,color:c,weight:12,opacity:.22,interactive:false}).addTo(LUG);
    L.polyline([A,B],{renderer:LR,color:c,weight:3,opacity:.95,dashArray:'2 7',lineCap:'square',interactive:false}).addTo(LUG)}
  for(const s of sts){const [a,l]=s.split('|'),A=UG_ST[a],c=(UG_LINE[l]||{c:UG_C}).c;if(!A)continue;
    const m=L.circleMarker(A,{renderer:LR,radius:5,weight:2,color:'#0a0d1c',fillColor:c,fillOpacity:1,interactive:false}).addTo(LUG);
    if(on||z>=14)m.bindTooltip('Ⓜ '+a+' ('+(UG_LINE[l]||{n:''}).n+')',{permanent:true,direction:'left',className:'ilbl ugst',offset:[-7,0]})}}}
{const _ce=cardExtras;cardExtras=function(i){_ce(i);const u=UG[i[0]];if(!u)return;const c=$('card'),ln=UG_LINE[u.line]||{c:UG_C,n:'Metro'};
  const d=document.createElement('div');d.className='ugbox';d.style.setProperty('--lc',ln.c);
  d.innerHTML='<div class="ugh"><span class="ugl">'+escapeHtml(u.line)+'</span>🚇 Underground · '+(u.k==='tunnel'?'in the tunnel':'on the platform')+'</div><div>'+escapeHtml(u.how)+'</div>'+
    (u.k==='tunnel'?'<div class="ugn">The map pin is only the spot above ground. This piece stays out of walking routes. Never go onto the tracks.</div>':'<div class="ugn">The map pin is only the spot above ground: go down into the station.</div>');
  const h=c.querySelector('h3');h?h.after(d):c.appendChild(d)}}
try{const lg=$('legend');if(lg&&!lg.querySelector('.uglg'))lg.insertAdjacentHTML('beforeend','<span class="uglg"><i style="background:none;border:2px dashed '+UG_C+';border-radius:50%"></i>underground (metro)</span>')}catch(e){}
{const s=document.createElement('style');s.textContent=`.ugbox{margin:8px 0;padding:8px 10px;border:1px dashed ${UG_C};border-left:4px solid var(--lc);border-radius:8px;background:rgba(61,240,255,.07);font-size:13px;line-height:1.35;display:grid;gap:4px}
.ugh{font-weight:700;color:${UG_C};display:flex;align-items:center;gap:6px}.ugl{display:inline-grid;place-items:center;width:20px;height:20px;border-radius:50%;background:var(--lc);color:#0a0d1c;font:700 12px var(--f-mono)}
.ugn{font-size:12px;color:var(--muted)}.ugb{font-size:13px;line-height:18px;text-align:center;filter:drop-shadow(0 0 2px #000)}
.leaflet-tooltip.ugst{color:${UG_C}}.leaflet-tooltip.ugzone{font-size:12px;white-space:normal;max-width:160px;text-align:center}
.ugpop{display:grid;gap:6px;font-size:13px;line-height:1.35}.ugids{display:flex;flex-wrap:wrap;gap:3px}.ugids span{font:600 11px var(--f-mono);padding:1px 4px;border:1px solid ${UG_C};border-radius:4px}.ugids span.got{background:${UG_C};color:#0a0d1c}`;document.head.appendChild(s)}

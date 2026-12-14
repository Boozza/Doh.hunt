
/* v12.2 · My stats (month by month, hunting streak, when you hunt), collection card, a note on each invader,
   and the watch list for personal notifications. Web build only (added by build.py after v12.js). */
(function v122(){
const X=window.V11X;if(!X)return;
const LSg=(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){_dl(e,'v122 read');return d}};
const LSs=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){_dl(e,'v122 save')}};
const pad=n=>String(n).padStart(2,'0');
const dayStr=t=>{const d=new Date(t);return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())};
const MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const WD=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
const wdOf=d=>(new Date(d+'T12:00:00').getDay()+6)%7; // Monday = 0
const ptsId=id=>{const h=INVBY.get(id);if(h)return h[1][3]||0;const s=SPACE.inv.find(i=>i[0]===id);return s?s[3]||0:0};
const codeId=id=>{const h=INVBY.get(id);if(h)return h[0].code;return String(id).split('_')[0]};

// ---------- 1 · time of each flash (from v12.2 on), for the hours heat map ----------
let FTM=LSg('hp_fltm',{})||{};let ftmT=null;
function stamp(id){if(!id||FTM[id])return;FTM[id]=Date.now();clearTimeout(ftmT);ftmT=setTimeout(()=>LSs('hp_fltm',FTM),500);watchSoon()}
{const _tf=toggleFlash;toggleFlash=function(id,on){let was=true;try{was=flashed.has(id)}catch(e){}const r=_tf.apply(this,arguments);if(on&&!was)stamp(id);if(!on)watchSoon();return r}}
{const _fs=flashedSetFor;flashedSetFor=function(code,id,on){let was=true;try{was=flashedOf(code).has(id)}catch(e){}const r=_fs.apply(this,arguments);if(on&&!was)stamp(id);if(!on)watchSoon();return r}}
{const _bf=bulkFlash;bulkFlash=function(){const r=_bf.apply(this,arguments);watchSoon();return r}}

// ---------- 2 · my stats: month by month, streak, when you hunt ----------
// One date per flash: the day it was marked (v10+), the day log, or a one-day visit from the history file.
function flashDates(){const D={};const put=(id,d)=>{if(!id||!d||d==='0'||!/^\d{4}-\d\d-\d\d$/.test(d))return;if(!D[id]||d<D[id])D[id]=d};
  Object.entries(LSg('hp_fltime',{})||{}).forEach(([id,d])=>put(id,d));
  (LSg('hp_days',[])||[]).forEach(r=>{if(r&&r.d)(r.ids||[]).forEach(id=>put(id,r.d))});
  Object.entries(FTM).forEach(([id,t])=>put(id,dayStr(t)));
  let V=[];try{V=window.V44&&V44.mergedVisits?V44.mergedVisits():[]}catch(e){_dl(e,'v122 visits')}
  const mon={}; // multi-day visits inside one month still count for that month
  V.forEach(v=>{if(!v||!v.from)return;const to=v.to||v.from;if(to===v.from)(v.ids||[]).forEach(id=>put(id,v.from));else if(to.slice(0,7)===v.from.slice(0,7))(v.ids||[]).forEach(id=>{if(!mon[id])mon[id]=v.from.slice(0,7)})});
  // keep only flashes that are still marked
  const all=new Set();X.allCities().forEach(c=>{try{flashedOf(c.code).forEach(id=>all.add(id))}catch(e){}});
  Object.keys(D).forEach(id=>{if(!all.has(id))delete D[id]});Object.keys(mon).forEach(id=>{if(!all.has(id)||D[id])delete mon[id]});
  return {D,mon,total:all.size}}
function months(F){const M={};const add=(m,id,d)=>{const r=M[m]||(M[m]={n:0,pts:0,cities:new Set(),days:{}});r.n++;r.pts+=ptsId(id);r.cities.add(codeId(id));if(d)r.days[d]=(r.days[d]||0)+1};
  Object.entries(F.D).forEach(([id,d])=>add(d.slice(0,7),id,d));Object.entries(F.mon).forEach(([id,m])=>add(m,id,null));return M}
function streaks(days){const S=[...new Set(days)].sort();if(!S.length)return {cur:0,best:0,bestEnd:'',weeks:0,bestWeeks:0};
  const dn=d=>Math.round(Date.parse(d+'T12:00:00Z')/864e5);let best=1,run=1,bestEnd=S[0];
  for(let k=1;k<S.length;k++){run=dn(S[k])-dn(S[k-1])===1?run+1:1;if(run>best){best=run;bestEnd=S[k]}}
  const today=dn(dayStr(Date.now()));let cur=0;const set=new Set(S.map(dn));let x=set.has(today)?today:set.has(today-1)?today-1:null;if(x!=null)while(set.has(x)){cur++;x--}
  const wk=d=>Math.floor((dn(d)+3)/7); // weeks start on Monday
  const W=[...new Set(S.map(wk))].sort((a,b)=>a-b);let bw=1,rw=1;for(let k=1;k<W.length;k++){rw=W[k]-W[k-1]===1?rw+1:1;if(rw>bw)bw=rw}
  const tw=wk(dayStr(Date.now()));let cw=0;const ws=new Set(W);let y=ws.has(tw)?tw:ws.has(tw-1)?tw-1:null;if(y!=null)while(ws.has(y)){cw++;y--}
  return {cur,best,bestEnd,weeks:cw,bestWeeks:bw}}
function heat(F){const H=Array.from({length:7},()=>Array(24).fill(0));let timed=0;
  Object.entries(FTM).forEach(([id,t])=>{const d=new Date(t);H[(d.getDay()+6)%7][d.getHours()]++;timed++});
  // hunts saved before v12.2: their flashes counted at the hour the hunt started
  let hunts=0;(LSg('hp_sessions',[])||[]).forEach(s=>{if(!s||!s.t0)return;const got=(s.got||[]).filter(id=>!FTM[id]);if(!got.length)return;const d=new Date(s.t0);H[(d.getDay()+6)%7][d.getHours()]+=got.length;hunts++});
  const W=Array(7).fill(0);Object.values(F.D).forEach(d=>W[wdOf(d)]++);
  return {H,W,timed,hunts}}
const mLabel=m=>MON[+m.slice(5,7)-1]+' '+m.slice(0,4);
function openStats(){const F=flashDates(),M=months(F),days=Object.values(F.D),ST=streaks(days),HT=heat(F);
  const keys=Object.keys(M).sort().reverse();const now=dayStr(Date.now()).slice(0,7);const prevD=new Date();prevD.setDate(1);prevD.setMonth(prevD.getMonth()-1);const prev=dayStr(prevD).slice(0,7);
  const m0=M[now]||{n:0,pts:0,cities:new Set(),days:{}},m1=M[prev]||{n:0,pts:0,cities:new Set(),days:{}};
  const yr=now.slice(0,4);const yDays=new Set(days.filter(d=>d.slice(0,4)===yr)).size;
  const dated=Object.keys(F.D).length+Object.keys(F.mon).length;
  const big=(v,l,h)=>`<div class="stat${h?' hl':''}"><b>${v}</b><span>${l}</span></div>`;
  const vs=(a,b)=>b?(a>=b?`<span class="v122up">▲ ${a-b}</span>`:`<span class="v122dn">▼ ${b-a}</span>`):'';
  const maxH=Math.max(1,...HT.H.flat()),maxW=Math.max(1,...HT.W);
  const cell=(v,mx)=>`<i style="--a:${v?(0.18+0.82*v/mx).toFixed(2):0}" title="${v}">${v||''}</i>`;
  const hoursUsed=[...Array(24).keys()].filter(h=>HT.H.some(r=>r[h]));const h0=hoursUsed.length?Math.min(6,hoursUsed[0]):7,h1=hoursUsed.length?Math.max(21,hoursUsed[hoursUsed.length-1]):22;
  const HR=[];for(let h=h0;h<=h1;h++)HR.push(h);
  const b=X.openModal('MY STATS',`
   <div class="v122sec"><b class="lbl">THIS MONTH · ${mLabel(now).toUpperCase()}</b>
    <div class="stats">${big(m0.n+' '+vs(m0.n,m1.n),'Flashes',1)}${big(m0.pts.toLocaleString('en-US'),'Points')}${big(m0.cities.size,'Cities')}${big(Object.keys(m0.days).length,'Hunting days')}</div>
    <p class="note">${m1.n?`Last month: ${m1.n} ${m1.n===1?'flash':'flashes'}, ${m1.pts.toLocaleString('en-US')} pts in ${m1.cities.size} ${m1.cities.size===1?'city':'cities'}.`:'Nothing marked last month.'}</p></div>
   <div class="v122sec"><b class="lbl">HUNTING STREAK</b>
    <div class="stats">${big(ST.cur+(ST.cur===1?' day':' days'),'Current streak',1)}${big(ST.best+(ST.best===1?' day':' days'),'Best streak'+(ST.bestEnd?' · to '+X.fmtD(ST.bestEnd):''))}${big(ST.weeks+(ST.weeks===1?' week':' weeks'),'Weeks in a row')}${big(yDays,'Hunting days in '+yr)}</div>
    <p class="note">A hunting day is a day with at least one flash marked.</p></div>
   <div class="v122sec"><b class="lbl">MONTH BY MONTH</b>
    ${keys.length?`<div class="tablewrap"><table class="v122tb"><thead><tr><th>Month</th><th>Flashes</th><th>Points</th><th>Cities</th><th>Days</th><th>Best day</th></tr></thead><tbody>${keys.slice(0,24).map(k=>{const r=M[k];const bd=Math.max(0,...Object.values(r.days));
      return `<tr><td>${mLabel(k)}</td><td>${r.n}</td><td>${r.pts.toLocaleString('en-US')}</td><td title="${[...r.cities].map(c=>escapeHtml(X.cName(c))).join(', ')}">${r.cities.size}</td><td>${Object.keys(r.days).length||'–'}</td><td>${bd||'–'}</td></tr>`}).join('')}</tbody></table></div>`:'<p class="note">No dated flashes yet.</p>'}
    <p class="note">${dated} of your ${F.total} flashes have a known date. Flashes marked in bulk or imported without a date are left out.</p></div>
   <div class="v122sec"><b class="lbl">WHEN YOU HUNT</b>
    <div class="v122wd">${WD.map((d,k)=>`<div><span>${d}</span>${cell(HT.W[k],maxW)}</div>`).join('')}</div>
    <p class="note">Flashes per day of the week (every dated flash).</p>
    ${HT.timed||HT.hunts?`<div class="tablewrap"><div class="v122hm" style="--n:${HR.length}"><span></span>${HR.map(h=>`<span class="hh">${h%3===0?h:''}</span>`).join('')}${WD.map((d,k)=>`<span class="hd">${d}</span>${HR.map(h=>cell(HT.H[k][h],maxH)).join('')}`).join('')}</div></div>
    <p class="note">By hour: ${HT.timed} flashes with their exact time${HT.hunts?`, plus ${HT.hunts} earlier ${HT.hunts===1?'hunt':'hunts'} counted at the hour ${HT.hunts===1?'it':'they'} started`:''}. Times are kept for every flash from now on.</p>`:'<p class="note">The hours map fills in as you flash: from now on each flash keeps its time.</p>'}</div>`);
  return b}

// ---------- 3 · collection card: one image with your cities, percentages and badges ----------
function cityRows(){const R=[];DATA.cities.forEach(c=>{let f;try{f=flashedOf(c.code)}catch(e){return}if(!f.size)return;
    const up=c.inv.filter(i=>i[4]==='ok'||i[4]==='damaged'||i[4]==='unknown');const got=up.filter(i=>f.has(i[0])).length;
    R.push({code:c.code,n:f.size,up:up.length,pct:up.length?Math.round(100*got/up.length):100,pts:c.inv.filter(i=>f.has(i[0])).reduce((s,i)=>s+(i[3]||0),0)})});
  return R.sort((a,b)=>b.pct-a.pct||b.n-a.n)}
async function cardImage(){await X.fontsReady();const W=1080,H=1350,c=X.mkCanvas(W,H),x=c.getContext('2d');X.bg(x,W,H,true);
  const S=X.playerStats();const all=cityRows();const show=all.filter(r=>!X.isHome(r.code)); // home cities never go on the card
  const pts=all.reduce((s,r)=>s+r.pts,0)+(S.space?SPACE.inv.filter(i=>flashedOf('SPACE').has(i[0])).reduce((s,i)=>s+(i[3]||0),0):0);
  X.ct(x,'MY INVASION',W/2,140,56,'#ffd90f',940);
  const d=new Date();X.ct(x,MON[d.getMonth()].toUpperCase()+' '+d.getFullYear()+' · LEVEL '+S.level,W/2,195,22,'#ff5aa8',940);
  const st=[[S.total.toLocaleString('en-US'),'FLASHED'],[pts.toLocaleString('en-US'),'POINTS'],[String(S.level),'CITIES']];
  st.forEach(([v,l],k)=>{const cx=W/2+(k-1)*320;X.ct(x,v,cx,285,40,'#45f08a',300);X.ct(x,l,cx,322,16,'#8d94bf',300)});
  const rows=show.slice(0,8),top=380,rh=78;
  rows.forEach((r,k)=>{const y=top+k*rh;x.font=X.PF(22);x.fillStyle='#eef0ff';x.textAlign='left';let nm=X.cName(r.code).toUpperCase();while(x.measureText(nm).width>430&&nm.length>4)nm=nm.slice(0,-2)+'…';x.fillText(nm,80,y+30);
    x.font=X.PF(16);x.fillStyle='#8d94bf';x.fillText(r.n+' FLASHED',80,y+58);
    X.pixBar(x,540,y+6,330,40,r.pct/100,r.pct>=100?'#45f08a':r.pct>=50?'#22e3ff':'#ffd90f');
    x.font=X.PF(24);x.fillStyle=r.pct>=100?'#45f08a':'#eef0ff';x.textAlign='right';x.fillText(r.pct+'%',1000,y+40);x.textAlign='left'});
  let y=top+rows.length*rh+10;
  if(show.length>rows.length){X.ct(x,'+'+(show.length-rows.length)+' MORE '+(show.length-rows.length===1?'CITY':'CITIES'),W/2,y+20,18,'#8d94bf',900);y+=50}
  if(S.space){X.ct(x,'+ THE PIECE IN SPACE',W/2,y+20,18,'#ff9a3c',900);y+=50}
  const BG=X.badges();const got=X.BADGES.filter(b=>b.id in BG);
  const by=Math.max(y+40,1040);X.ct(x,'BADGES '+got.length+'/'+X.BADGES.length,W/2,by,22,'#ffd90f',900);
  const per=Math.min(8,Math.max(1,got.length)),gap=112,x0=W/2-(per-1)*gap/2;
  got.slice(0,16).forEach((b,k)=>{const row=Math.floor(k/8),col=k%8;const n=Math.min(8,got.length-row*8);const xs=W/2-(n-1)*gap/2;X.drawIcon(x,b.icon,xs+col*gap,by+70+row*100,7,b.col)});
  X.ct(x,X.HANDLE,W/2,H-60,22,'#8d94bf');return c}
async function openCard(){const b=X.openModal('COLLECTION CARD','<p class="note" style="margin:0">One image with your cities, how much of each you have, and your badges. Home cities stay off it.</p><div class="v122card"><p class="note">Drawing…</p></div><div class="inline"><button class="btn y" id="v122-cs" disabled>⬇ Save / share</button></div>');
  try{const c=await cardImage();const im=new Image();im.src=c.toDataURL('image/png');im.alt='Collection card';const box=b.querySelector('.v122card');box.innerHTML='';box.appendChild(im);
    const s=$('v122-cs');s.disabled=false;s.onclick=async()=>{try{await saveImage(await X.toBlob(c),'doh collection card.png',null);toast('Collection card saved')}catch(e){_dl(e,'v122 card save');toast('Could not save the card')}}}
  catch(e){_dl(e,'v122 card');const box=b.querySelector('.v122card');if(box)box.innerHTML='<p class="note">Could not draw the card.</p>'}}

// ---------- 4 · a personal note on each invader ----------
let NOTES=LSg('hp_notes',{})||{};
const noteOf=id=>{const n=NOTES[id];return n&&n.t?n.t:''};
function setNote(id,t){t=String(t||'').trim().slice(0,1000);const old=noteOf(id);if(t===old)return;NOTES[id]={t,u:Date.now()};LSs('hp_notes',NOTES);try{X.rerender()}catch(e){}}
window.v122notesApplied=function(){NOTES=LSg('hp_notes',{})||{};try{if(selected&&!$('card').hidden)showCard(selected)}catch(e){_dl(e,'v122 notes apply')}};
function noteBox(i){const c=$('card');if(!c||c.querySelector('.v122note'))return;const id=i[0];const box=document.createElement('div');box.className='v122note';
  const view=()=>{const t=noteOf(id);box.innerHTML=t?`<div class="v122nt"><span>📝</span><div>${escapeHtml(t).replace(/\n/g,'<br>')}</div><button class="btn" data-e>Edit</button></div>`:'<button class="btn" data-e>📝 Add a note</button>';
    box.querySelector('[data-e]').onclick=e=>{e.stopPropagation();edit()}};
  const edit=()=>{box.innerHTML=`<textarea rows="3" maxlength="1000" placeholder="Where exactly, how you got it, who you were with…">${escapeHtml(noteOf(id))}</textarea><div class="inline"><button class="btn g" data-s>Save note</button><button class="btn" data-c>Cancel</button>${noteOf(id)?'<button class="btn" data-d>Delete</button>':''}</div>`;
    const ta=box.querySelector('textarea');ta.focus();
    box.querySelector('[data-s]').onclick=e=>{e.stopPropagation();setNote(id,ta.value);toast(ta.value.trim()?'Note saved':'Note removed');view()};
    box.querySelector('[data-c]').onclick=e=>{e.stopPropagation();view()};
    const dl=box.querySelector('[data-d]');if(dl)dl.onclick=e=>{e.stopPropagation();setNote(id,'');toast('Note removed');view()}};
  view();const row=c.querySelector('.row');if(row)row.before(box);else c.appendChild(box)}
{const _sc=showCard;showCard=function(i){const r=_sc.apply(this,arguments);try{noteBox(i)}catch(e){_dl(e,'v122 note box')}return r}}
function goInv(id){const h=INVBY.get(id);if(!h){toast(id+' is not on the map');return}X.closeModal();if(city.code!==h[0].code){sel.value=h[0].code;loadCity(h[0].code)}
  view.lat=h[1][1];view.lon=h[1][2];view.k=Math.max(view.k,40000);const t=$('t-plan');if(t)t.click();setTimeout(()=>{showCard(h[1]);window.scrollTo({top:0,behavior:'smooth'})},250)}
function openNotes(){const L=Object.entries(NOTES).filter(([,n])=>n&&n.t).sort((a,b)=>b[1].u-a[1].u);
  const b=X.openModal('MY NOTES',L.length?`<p class="note" style="margin:0">Tap a note to open its invader.</p><div class="v122nl">${L.map(([id,n])=>`<button class="v122ni" data-id="${escapeHtml(id)}"><b>${escapeHtml(id)}</b><span class="note">${escapeHtml(X.cName(codeId(id)))} · ${dayStr(n.u)}</span><span>${escapeHtml(n.t)}</span></button>`).join('')}</div>`:'<p class="note">No notes yet. Open any invader on the map and tap 📝 Add a note.</p>');
  b.querySelectorAll('.v122ni').forEach(el=>el.onclick=()=>goInv(el.dataset.id))}

// Buttons on the Me card (it is redrawn often, so they are put back each time)
function addTools(){const t=document.querySelector('#v11me .v11tools');if(!t||t.querySelector('#v122-st'))return;
  const n=Object.values(NOTES).filter(x=>x&&x.t).length;
  t.insertAdjacentHTML('beforeend',`<button class="btn" id="v122-st">📊 My stats</button><button class="btn" id="v122-cc">🪪 Collection card</button><button class="btn" id="v122-nt">📝 Notes${n?' '+n:''}</button>`);
  $('v122-st').onclick=()=>{try{openStats()}catch(e){_dl(e,'v122 stats');toast('Could not open stats')}};$('v122-cc').onclick=openCard;$('v122-nt').onclick=openNotes}
{const me=$('v11me');if(me){new MutationObserver(addTools).observe(me,{childList:true});addTools()}}

// ---------- 5 · watch list for personal notifications: cities you hunt, with the pieces you already have ----------
function watchList(){const W={};const add=c=>{if(!c||c.code==='SPACE'||W[c.code])return;let f;try{f=flashedOf(c.code)}catch(e){f=new Set()}
    W[c.code]={n:c.name&&c.name!==c.code?c.name:c.code,f:[...f].map(id=>{const m=/_(\d+)$/.exec(id);return m?+m[1]:-1}).filter(x=>x>=0).sort((a,b)=>a-b)}};
  DATA.cities.forEach(c=>{try{if(flashedOf(c.code).size)add(c)}catch(e){}});
  try{add(tripCity())}catch(e){}try{if(HUNT&&HUNT.city)add(DATA.cities.find(c=>c.code===HUNT.city))}catch(e){}
  return W}
let wT=null;function watchSoon(){clearTimeout(wT);wT=setTimeout(watchSend,15000)}
async function watchSend(force){try{if(!('serviceWorker' in navigator)||!('PushManager' in window)||!navigator.serviceWorker.controller&&!force)return;
    const r=await navigator.serviceWorker.getRegistration();const s=r&&await r.pushManager.getSubscription();if(!s)return;
    const W=watchList();const sig=s.endpoint.slice(-24)+'|'+JSON.stringify(W).length+'|'+Object.values(W).reduce((a,w)=>a+w.f.length,0)+'|'+Object.keys(W).join(',');
    if(!force&&localStorage.getItem('hp_push_wsig')===sig)return;
    const res=await fetch('/__push/watch',{method:'POST',headers:{'content-type':'application/json'},credentials:'same-origin',body:JSON.stringify({sub:s.toJSON(),watch:W})});
    if(res.ok){try{localStorage.setItem('hp_push_wsig',sig)}catch(e){}}else if(res.status!==404)_dl(new Error('watch '+res.status),'push watch')}
  catch(e){_dl(e,'push watch')}}
window.v122watchNow=()=>{try{localStorage.removeItem('hp_push_wsig')}catch(e){}return watchSend(true)};
setTimeout(()=>watchSend(false),8000);
document.addEventListener('visibilitychange',()=>{if(document.hidden&&wT){clearTimeout(wT);wT=null;watchSend(false)}});
})();

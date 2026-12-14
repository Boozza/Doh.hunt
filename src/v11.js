/* ================= v11 · mission report generator, arcade sounds + combo, since your last visit, where next, badges + player level ================= */
(function v11(){
const V=window.V44||{};
const LS={get(k,d){try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const TDAY=()=>{const t=new Date();return t.getFullYear()+'-'+String(t.getMonth()+1).padStart(2,'0')+'-'+String(t.getDate()).padStart(2,'0')};
const MONS=['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'];
const cName=code=>code==='SPACE'?'Space':(V.cityName?V.cityName(code):code);
const ctryOf=code=>V.CTRY?V.CTRY[code]:'';
const ctryName=code=>(V.CNAME&&V.CNAME[ctryOf(code)])||'';
const allCities=()=>DATA.cities.concat([SPACE]);
const statusOf=id=>{const h=INVBY.get(id);if(h)return h[1][4];const s=SPACE.inv.find(i=>i[0]===id);return s?s[4]:''};
const ptsOfId=id=>{const h=INVBY.get(id);if(h)return h[1][3]||0;const s=SPACE.inv.find(i=>i[0]===id);return s?s[3]:0};

/* ---------- public-safe: home cities never named on anything meant for posting ---------- */
let PUBSAFE=LS.get('hp_pubsafe',true)!==false;
const HOME_CTRY=new Set(['IL']);
const isHome=code=>HOME_CTRY.has(ctryOf(code));
const pubName=code=>PUBSAFE&&isHome(code)?'CLASSIFIED':cName(code);

/* ---------- 3 · arcade sounds (original synth blips, Web Audio) ---------- */
let SFX_ON=LS.get('hp_sfx',true)!==false;
let AC=null;
function ac(){try{if(!AC){const C=window.AudioContext||window.webkitAudioContext;if(!C)return null;AC=new C()}if(AC.state==='suspended')AC.resume();return AC}catch(e){return null}}
function tone(f,t,d,o={}){const a=ac();if(!a)return;const t0=a.currentTime+t;const os=a.createOscillator(),g=a.createGain();os.type=o.type||'square';os.frequency.setValueAtTime(f,t0);if(o.to)os.frequency.exponentialRampToValueAtTime(o.to,t0+d);
  const v=o.vol||.07;g.gain.setValueAtTime(0.0001,t0);g.gain.exponentialRampToValueAtTime(v,t0+.008);g.gain.setValueAtTime(v,t0+d*.7);g.gain.exponentialRampToValueAtTime(0.0001,t0+d);os.connect(g).connect(a.destination);os.start(t0);os.stop(t0+d+.02)}
const SND={
  flash(){tone(523,0,.05);tone(784,.05,.05);tone(1175,.1,.09,{type:'triangle',vol:.09})},
  combo(n){const b=440*Math.pow(2,Math.min(n,8)/12);tone(b,0,.04);tone(b*1.5,.04,.04);tone(b*2,.08,.12,{to:b*2.5,type:'triangle',vol:.08})},
  level(){[392,523,659,784,1047].forEach((f,k)=>tone(f,k*.09,.09));tone(1568,.45,.35,{type:'triangle',vol:.09})},
  clear(){[659,659,659,523,784].forEach((f,k)=>tone(f,[0,.12,.24,.36,.48][k],k===4?.4:.1));tone(196,.48,.4,{type:'triangle',vol:.06})},
  badge(){tone(988,0,.07);tone(1319,.08,.25,{type:'triangle',vol:.09})},
  miss(){tone(220,0,.18,{to:110,type:'sawtooth',vol:.04})}};
const play=(k,...a)=>{if(SFX_ON)try{SND[k](...a)}catch(e){}};

/* ---------- pop-up banner (combo, level up, badge) ---------- */
const POP=document.createElement('div');POP.className='v11pop';POP.hidden=true;POP.setAttribute('role','status');document.body.appendChild(POP);
let popUntil=0,popQ=[];
function pop(big,small,cls){const big2=cls==='lvl'||cls==='bdg';const now=Date.now();
  if(now<popUntil&&POP.dataset.k==='big'){if(big2)popQ.push([big,small,cls]);return}
  popShow(big,small,cls);popUntil=now+(cls==='lvl'?2600:1500);POP.dataset.k=big2?'big':'small'}
function popShow(big,small,cls){POP.className='v11pop '+(cls||'');POP.innerHTML=`<b>${escapeHtml(big)}</b>${small?`<span>${escapeHtml(small)}</span>`:''}`;POP.hidden=false;void POP.offsetWidth;POP.classList.add('on');clearTimeout(pop.t);pop.t=setTimeout(()=>{POP.classList.remove('on');setTimeout(()=>{POP.hidden=true;popUntil=0;POP.dataset.k='';const n=popQ.shift();if(n)pop(...n)},250)},cls==='lvl'?2600:1500)}

/* ---------- combo meter: flashes less than 4 minutes apart build a streak ---------- */
const COMBO_MS=4*60*1000;
let CB=LS.get('hp_combo',{n:0,last:0,best:0})||{n:0,last:0,best:0};
const comboLive=()=>CB.n>=2&&Date.now()-CB.last<COMBO_MS;

/* ---------- flash hook: every single flash (map card, hunt mode, other city) ---------- */
let lastHook={id:'',t:0};
function onFlash(code,id){const now=Date.now();if(lastHook.id===id&&now-lastHook.t<1500)return;lastHook={id,t:now};
  CB.n=now-CB.last<COMBO_MS?CB.n+1:1;CB.last=now;if(CB.n>CB.best)CB.best=CB.n;LS.set('hp_combo',CB);
  let lvl=false;try{lvl=flashedOf(code).size===1}catch(e){}
  if(lvl){play('level');const L=playerStats().level;pop('LEVEL '+L+' UNLOCKED',cName(code).toUpperCase(),'lvl')}
  else if(CB.n>=2){play('combo',CB.n);pop('COMBO x'+CB.n+'!',CB.n>=5?'ON FIRE':'keep it going')}
  else play('flash');
  setTimeout(checkBadges,lvl?2800:CB.n>=2?1600:300);
  try{const o=$('hunt');if(o&&!o.hidden)comboChip()}catch(e){}}
{const _tf=toggleFlash;toggleFlash=function(id,on){const was=flashed.has(id);const r=_tf.apply(this,arguments);if(on&&!was&&city)onFlash(city.code,id);return r}}
{const _fs=flashedSetFor;flashedSetFor=function(code,id,on){if(city&&city.code===code)return _fs.apply(this,arguments);let was=false;try{was=flashedOf(code).has(id)}catch(e){}const r=_fs.apply(this,arguments);if(on&&!was)onFlash(code,id);return r}}
{const _hm=huntMiss;huntMiss=function(){play('miss');return _hm.apply(this,arguments)}}
{const _he=renderHuntEnd;renderHuntEnd=function(){const r=_he.apply(this,arguments);try{if(HUNT&&!HUNT._sfx){HUNT._sfx=1;if((HUNT.got||[]).length)play('clear')}}catch(e){}return r}}
function comboChip(){const top=document.querySelector('#hunt .h-top');if(!top)return;let c=top.querySelector('.cmb');if(!comboLive()){if(c)c.remove();return}
  if(!c){c=document.createElement('span');c.className='cmb';top.insertBefore(c,top.lastElementChild)}
  const left=Math.max(0,COMBO_MS-(Date.now()-CB.last));c.innerHTML=`COMBO x${CB.n}<i style="width:${(100*left/COMBO_MS).toFixed(1)}%"></i>`}
{const _rh=renderHunt;renderHunt=function(){const r=_rh.apply(this,arguments);try{comboChip()}catch(e){}return r}}
setInterval(()=>{try{const o=$('hunt');if(o&&!o.hidden)comboChip()}catch(e){}},5000);

/* ---------- 4 · since your last visit + last chance ---------- */
let LASTCH=LS.get('hp_lastchance',true)!==false;
window.planBoost=i=>LASTCH&&(i[4]==='damaged')?4:1; // read by plan(): damaged pieces you have not flashed get picked first
let CSEEN=LS.get('hp_cityseen',{})||{};
const SLVNEW={};
function lastVisit(code){let d='';const t=TDAY();try{(V.mergedVisits?V.mergedVisits():[]).forEach(v=>{const e=v.to<t?v.to:(v.from<t?v.from:'');if(v.code===code&&e>d)d=e})}catch(e){}return d}
function slvData(c){if(!c)return null;const code=c.code;const vis=lastVisit(code);const seen=CSEEN[code];const look=(seen&&seen.before)||'';const ref=vis&&vis>=look?vis:look;
  const ch={back:[],gone:[],dmg:[]};
  if(ref)Object.entries((typeof NEWS!=='undefined'&&NEWS.changes)||{}).forEach(([id,v])=>{if(!v||!v.date||v.date<=ref)return;const h=INVBY.get(id);if(!h||h[0].code!==code)return;
    if(v.type==='destroyed')ch.gone.push(id);else if(v.type==='degraded'||v.type==='damaged')ch.dmg.push(id);else ch.back.push(id)});
  const nw=(SLVNEW[code]||[]).filter(id=>!flashed.has(id));
  const last=c.inv.filter(i=>i[4]==='damaged'&&!flashed.has(i[0])).map(i=>i[0]);
  return {code,ref,vis,look,nw,back:ch.back.filter(id=>!flashed.has(id)),gone:ch.gone,dmg:ch.dmg,last}}
const SLVBOX=document.createElement('div');SLVBOX.className='slv';SLVBOX.hidden=true;$('screen').appendChild(SLVBOX);
function slvPlace(){if(SLVBOX.hidden)return;try{const mf=document.documentElement.classList.contains('mf');
  const vis=el=>el&&el.getClientRects().length&&getComputedStyle(el).visibility!=='hidden';let b=0;
  if(mf){[document.querySelector('header .citysel'),$('filters'),$('mf-filt'),$('srchbox')].forEach(el=>{if(vis(el))b=Math.max(b,el.getBoundingClientRect().bottom)});if(b)SLVBOX.style.top=Math.round(b+8)+'px'}
  else{const s=$('screen').getBoundingClientRect(),f=$('filters');b=vis(f)?f.getBoundingClientRect().bottom-s.top:0;SLVBOX.style.top=Math.round(Math.max(b,0)+8)+'px'}}catch(e){}}
addEventListener('resize',()=>setTimeout(slvPlace,60));addEventListener('orientationchange',()=>setTimeout(slvPlace,300));
document.addEventListener('click',e=>{if(e.target&&e.target.closest&&e.target.closest('#mf-filt,#srchbtn,.citysel'))setTimeout(slvPlace,60)},true);
if(window.ResizeObserver){const ro=new ResizeObserver(()=>slvPlace());['filters'].forEach(id=>{const el=$(id);if(el)ro.observe(el)});const hc=document.querySelector('header .citysel');if(hc)ro.observe(hc)}
const SLVPLAN=document.createElement('div');SLVPLAN.className='slvplan';{const pp=$('p-plan');if(pp)pp.prepend(SLVPLAN)}
const fmtD=d=>{if(!d)return '';const p=d.split('-');return (+p[2])+' '+V44mon(+p[1])+' '+p[0]};function V44mon(m){return ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][m-1]||''}
const chips=(ids,cls)=>ids.slice(0,12).map(id=>`<button class="slvchip ${cls}" data-id="${id}">${id}</button>`).join('')+(ids.length>12?`<span class="note">+${ids.length-12}</span>`:'');
function slvRender(){const d=slvData(city);if(!d){SLVBOX.hidden=true;SLVPLAN.innerHTML='';return}
  // split lost and damaged pieces by whether you had flashed them; the missed ones lead
  const split=ids=>({miss:ids.filter(id=>!flashed.has(id)),got:ids.filter(id=>flashed.has(id))});const G=split(d.gone),M=split(d.dmg);
  const note=(x,missW,gotW)=>x.miss.length&&x.got.length?` (${x.miss.length} ${missW}, ${x.got.length} flashed)`:x.miss.length?` (${missW})`:` (flashed ✓)`;
  const parts=[d.nw.length?`<b class="g">+${d.nw.length}</b> new`:'',d.back.length?`<b class="g">↑${d.back.length}</b> back up`:'',d.gone.length?`<b class="r">✕${d.gone.length}</b> destroyed${note(G,'missed','')}`:'',d.dmg.length?`<b class="o">!${d.dmg.length}</b> damaged${note(M,'not flashed','')}`:''].filter(Boolean);
  const sig=d.code+'|'+d.ref+'|'+parts.join();const dis=LS.get('hp_slv_dis',{})||{};
  const head=d.ref?`Since your ${d.vis&&d.vis>=d.look?'last visit':'last look'} (${fmtD(d.ref)})`:'';
  const body=`${d.nw.length?`<div class="slvrow"><span>New</span>${chips(d.nw,'g')}</div>`:''}${d.back.length?`<div class="slvrow"><span>Back up</span>${chips(d.back,'g')}</div>`:''}${G.miss.length?`<div class="slvrow"><span>Destroyed, missed</span>${chips(G.miss,'r')}</div>`:''}${M.miss.length?`<div class="slvrow"><span>Damaged, not flashed</span>${chips(M.miss,'o')}</div>`:''}${G.got.length?`<div class="slvrow"><span>Destroyed, flashed ✓</span>${chips(G.got,'f')}</div>`:''}${M.got.length?`<div class="slvrow"><span>Damaged, flashed ✓</span>${chips(M.got,'f')}</div>`:''}`;
  const lastRow=d.last.length?`<div class="slvrow"><span>Last chance</span>${chips(d.last,'o')}</div>`:'';
  SLVBOX.hidden=!(parts.length&&head)||dis[d.code]===sig;
  SLVBOX.innerHTML=`<div class="slvh"><b>${escapeHtml(head)}</b><span>${parts.join(' · ')}</span><button class="btn" data-x aria-label="Dismiss">✕</button></div><details><summary>Show pieces</summary>${body}</details>`;
  SLVPLAN.innerHTML=(parts.length&&head||d.last.length)?`<details class="fold slvp"${parts.length?' open':''}><summary>${parts.length&&head?escapeHtml(head)+': '+parts.join(' · '):'Last chance pieces'}${d.last.length?` · <b class="o">${d.last.length} damaged</b> not flashed`:''}</summary>${parts.length?body:''}${lastRow}<label class="check"><input type="checkbox" id="lc-first"${LASTCH?' checked':''}> Last chance first: damaged pieces go to the top of the plan</label></details>`:'';
  const bind=root=>root.querySelectorAll('.slvchip').forEach(b=>b.onclick=()=>{const h=INVBY.get(b.dataset.id);if(h)try{goInv({c:h[0],i:h[1]})}catch(e){}});
  bind(SLVBOX);bind(SLVPLAN);slvPlace();requestAnimationFrame(slvPlace);
  const x=SLVBOX.querySelector('[data-x]');if(x)x.onclick=()=>{dis[d.code]=sig;LS.set('hp_slv_dis',dis);SLVBOX.hidden=true};
  const lc=$('lc-first');if(lc)lc.onchange=()=>{LASTCH=lc.checked;LS.set('hp_lastchance',LASTCH);route=null;$('result').hidden=true;toast(LASTCH?'Damaged pieces now go first in the plan':'Damaged pieces planned like the rest')}}
{const _lc=loadCity;loadCity=function(code){const r=_lc.apply(this,arguments);try{const c=city;if(c){const t=TDAY();const nums=c.inv.map(i=>i[0]);let seen=CSEEN[c.code];
  if(seen&&seen.d!==t)seen={d:t,before:seen.d,idsBefore:seen.ids,ids:nums};else seen=Object.assign(seen||{d:t},{ids:nums});
  if(seen.idsBefore){const old=new Set(seen.idsBefore);SLVNEW[c.code]=nums.filter(id=>!old.has(id)&&statusOf(id)!=='destroyed')}else SLVNEW[c.code]=[];
  CSEEN[c.code]=seen;LS.set('hp_cityseen',CSEEN);slvRender()}}catch(e){}return r}}
{const _rf=refresh;refresh=function(){const r=_rf.apply(this,arguments);try{slvRender()}catch(e){}return r}}

/* ---------- 6 · player level + badges ---------- */
const ICONS={
 radar:['#..........#','.#...##...#.','..#......#..','.....##.....','....####....','.....##.....','.....##.....','....####....','...##..##...','..##....##..','.##......##.','############'],
 globe:['....####....','..##.##.##..','.#..#..#..#.','.##########.','#...#..#...#','############','#...#..#...#','.##########.','.#..#..#..#.','..##.##.##..','....####....','............'],
 rocket:['.....##.....','....####....','...######...','...##..##...','...##..##...','...######...','...######...','..########..','.##.####.##.','##..####..##','.....##.....','....#..#....'],
 flag:['##..........','##########..','##########..','##.##.##.#..','##########..','##########..','##..........','##..........','##..........','##..........','##..........','####........'],
 shoe:['............','..####......','..####......','..####......','..#####.....','..######....','..#######...','.##########.','############','############','#.#.#.#.#.#.','............'],
 shield:['.##########.','############','##........##','##.......###','##......#.##','##.#...#..##','.#..#.#...#.','.##..#...##.','..##....##..','...##..##...','....####....','.....##.....'],
 hourglass:['############','.##########.','..#......#..','...#....#...','....####....','.....##.....','.....##.....','....#..#....','...#....#...','..#.####.#..','.##########.','############'],
 bolt:['......####..','.....####...','....####....','...####.....','..#########.','.#########..','.....####...','....####....','...####.....','..###.......','.##.........','#...........'],
 coin:['...######...','..########..','.###....###.','.##..##..##.','.##.####.##.','.##..##..##.','.##..##..##.','.##.####.##.','.##..##..##.','.###....###.','..########..','...######...'],
 trophy:['..########..','.#.######.#.','#..######..#','#..######..#','.#.######.#.','..########..','....####....','.....##.....','.....##.....','....####....','...######...','...######...'],
 star:['.....##.....','.....##.....','....####....','....####....','############','.##########.','..########..','...######...','...######...','..###..###..','..##....##..','.##......##.']};
const BADGES=[
 {id:'first',name:'FIRST CONTACT',desc:'Flash your first piece',icon:'radar',col:'#22e3ff',t:S=>S.total>=1},
 {id:'lv5',name:'GLOBETROTTER I',desc:'Flash in 5 cities',icon:'globe',col:'#45f08a',t:S=>S.level>=5},
 {id:'lv10',name:'GLOBETROTTER II',desc:'Flash in 10 cities',icon:'globe',col:'#22e3ff',t:S=>S.level>=10},
 {id:'lv15',name:'GLOBETROTTER III',desc:'Flash in 15 cities',icon:'globe',col:'#ffd90f',t:S=>S.level>=15},
 {id:'lv25',name:'GLOBETROTTER IV',desc:'Flash in 25 cities',icon:'globe',col:'#ff5aa8',t:S=>S.level>=25},
 {id:'orbit',name:'ORBIT',desc:'Flash the piece in space',icon:'rocket',col:'#ff9a3c',t:S=>S.space},
 {id:'cleared',name:'CITY CLEARED',desc:'Flash every active piece in a city',icon:'flag',col:'#45f08a',t:S=>S.cleared.length>0},
 {id:'marathon',name:'MARATHON HUNT',desc:'15 flashes in one day',icon:'shoe',col:'#ffd90f',t:S=>S.bestDay>=15},
 {id:'ultra',name:'ULTRA HUNT',desc:'30 flashes in one day',icon:'shoe',col:'#ff5aa8',t:S=>S.bestDay>=30},
 {id:'survivor',name:'SURVIVOR',desc:'5 of your flashes are now destroyed: you got there in time',icon:'shield',col:'#22e3ff',t:S=>S.gone>=5},
 {id:'lastchance',name:'LAST CHANCE',desc:'Flash a piece while it is damaged',icon:'hourglass',col:'#ff9a3c',t:S=>S.dmgGot>=1},
 {id:'combo5',name:'COMBO MASTER',desc:'Reach COMBO x5',icon:'bolt',col:'#ffd90f',t:S=>S.bestCombo>=5},
 {id:'c100',name:'CENTURION',desc:'100 flashes',icon:'star',col:'#45f08a',t:S=>S.total>=100},
 {id:'c500',name:'LEGION',desc:'500 flashes',icon:'star',col:'#ff5aa8',t:S=>S.total>=500},
 {id:'p5k',name:'HIGH SCORER',desc:'5,000 points',icon:'coin',col:'#ffd90f',t:S=>S.pts>=5000},
 {id:'p15k',name:'HALL OF FAME',desc:'15,000 points',icon:'trophy',col:'#ffd90f',t:S=>S.pts>=15000}];
function playerStats(){const S={total:0,level:0,space:false,cleared:[],bestDay:0,gone:0,dmgGot:0,bestCombo:CB.best||0,pts:0,cities:[]};
  allCities().forEach(c=>{let f;try{f=flashedOf(c.code)}catch(e){f=new Set()}if(!f.size)return;S.total+=f.size;S.level++;S.cities.push(c.code);if(c.code==='SPACE')S.space=true;
    let alive=0,left=0;c.inv.forEach(i=>{const st=i[4];if(st==='destroyed'||st==='hidden'){if(f.has(i[0])&&st==='destroyed')S.gone++;return}alive++;if(f.has(i[0])){if(st==='damaged')S.dmgGot++}else left++});
    if(c.code!=='SPACE'&&alive&&!left)S.cleared.push(c.code)});
  try{const W=worldStats().filter(w=>w.mine);S.pts=W.reduce((s,w)=>s+(V.cityScore?V.cityScore(w):0),0);if(S.space&&V.spaceStat&&V.cityScore)S.pts+=V.cityScore(V.spaceStat())}catch(e){}
  const per={};(LS.get('hp_days',[])||[]).forEach(r=>{if(r&&r.d)per[r.d]=(per[r.d]||0)+(r.ids||[]).length});
  const per2={};Object.values(LS.get('hp_fltime',{})||{}).forEach(d=>{if(d&&d!=='0')per2[d]=(per2[d]||0)+1});
  S.bestDay=Math.max(0,...Object.values(per),...Object.values(per2));
  return S}
let BG=LS.get('hp_badges',null);
/* Dates for badges earned before v11: only where the flash history proves the day, otherwise no date */
function badgeHistDates(){const D={};const put=(id,d)=>{if(id&&d&&d!=='0'&&/^\d{4}-\d\d-\d\d$/.test(d)&&(!D[id]||d<D[id]))D[id]=d};
  (LS.get('hp_days',[])||[]).forEach(r=>{if(r&&r.d)(r.ids||[]).forEach(id=>put(id,r.d))});
  Object.entries(LS.get('hp_fltime',{})||{}).forEach(([id,d])=>put(id,d));
  const out={};let all=[],allKnown=true;const firsts=[];
  allCities().forEach(c=>{let f;try{f=flashedOf(c.code)}catch(e){f=new Set()}if(!f.size)return;const ds=[...f].map(id=>D[id]);const kn=ds.filter(Boolean).sort();
    if(kn.length<ds.length)allKnown=false;all=all.concat(kn);firsts.push(kn[0]);if(c.code==='SPACE'&&kn.length===ds.length)out.orbit=kn[0]});
  if(allKnown&&all.length){all.sort();firsts.sort();out.first=all[0];[[5,'lv5'],[10,'lv10'],[15,'lv15'],[25,'lv25']].forEach(([n,id])=>{if(firsts[n-1])out[id]=firsts[n-1]});
    [[100,'c100'],[500,'c500']].forEach(([n,id])=>{if(all[n-1])out[id]=all[n-1]});
    const per={};all.forEach(d=>per[d]=(per[d]||0)+1);const days=Object.keys(per).sort();
    [[15,'marathon'],[30,'ultra']].forEach(([n,id])=>{const d=days.find(x=>per[x]>=n);if(d)out[id]=d})}
  return out}
function badgeMigrate(){if(!BG||LS.get('hp_badges_first',null))return;const vals=Object.values(BG).filter(Boolean).sort();const f=vals[0];
  if(f){const H=badgeHistDates();Object.keys(BG).forEach(id=>{if(BG[id]===f)BG[id]=H[id]||''});LS.set('hp_badges',BG)}LS.set('hp_badges_first',f||TDAY())}
function checkBadges(silent){const S=playerStats();const first=!BG;BG=BG||{};const fresh=[];let H=null;
  if(silent&&!first)badgeMigrate();if(first)LS.set('hp_badges_first',TDAY());
  BADGES.forEach(b=>{if(!(b.id in BG)&&b.t(S)){BG[b.id]=silent?((H=H||badgeHistDates())[b.id]||''):TDAY();fresh.push(b)}});LS.set('hp_badges',BG);
  if(!first&&!silent&&fresh.length){play('badge');pop('BADGE UNLOCKED',fresh.map(b=>b.name).join(' · '),'bdg')}
  try{const s=$('v11me');if(s)renderPlayer()}catch(e){}return fresh}
setTimeout(()=>checkBadges(true),0);setTimeout(()=>checkBadges(true),6000); // after the saved and synced flashes have loaded

/* ---------- canvas helpers (pixel style, original artwork only) ---------- */
const PF=sz=>`${sz}px "Press Start 2P", monospace`;
async function fontsReady(){try{await document.fonts.load('40px "Press Start 2P"')}catch(e){}}
function mkCanvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
function ct(x,t,cx,y,sz,col,maxW){let s=sz;x.font=PF(s);while(maxW&&x.measureText(t).width>maxW&&s>12){s-=2;x.font=PF(s)}x.fillStyle=col;x.textAlign='center';x.textBaseline='alphabetic';x.fillText(t,cx,y);x.textAlign='left';return s}
function bg(x,W,H,frame){x.fillStyle='#0a0d1c';x.fillRect(0,0,W,H);for(let k=0;k<Math.round(W*H/13000);k++){x.fillStyle=k%3?'#2a3366':'#5a63a0';x.fillRect((k*7919)%W,(k*104729)%H,3,3)}
  if(frame){x.strokeStyle='#2878ff';x.lineWidth=10;x.strokeRect(24,24,W-48,H-48)}}
function drawIcon(x,name,cx,cy,cell,col){const g=ICONS[name]||ICONS.star;const w=g[0].length*cell,h=g.length*cell,x0=Math.round(cx-w/2),y0=Math.round(cy-h/2);
  g.forEach((r,yy)=>[...r].forEach((ch,xx)=>{if(ch!=='#')return;x.fillStyle='rgba(0,0,0,.55)';x.fillRect(x0+xx*cell+cell*.25,y0+yy*cell+cell*.25,cell,cell)}));
  g.forEach((r,yy)=>[...r].forEach((ch,xx)=>{if(ch!=='#')return;x.fillStyle=col;x.fillRect(x0+xx*cell,y0+yy*cell,cell,cell)}))}
function pixBar(x,X,Y,W,H,f,col){x.fillStyle='#1a2147';x.fillRect(X,Y,W,H);const n=20,gap=6,bw=(W-gap*(n+1))/n;for(let k=0;k<n;k++){x.fillStyle=k<Math.round(f*n)?col:'#2a3366';x.fillRect(X+gap+k*(bw+gap),Y+gap,bw,H-2*gap)}}
const HANDLE='@DOH.INVADERS';
const SAFE_T=260,SAFE_B=1530; // Reels: keep text out of the top 13% and bottom 20% of 1920

/* ---------- 2 · mission report generator ---------- */
function trips(){let V2=[];try{V2=V.mergedVisits?V.mergedVisits():[]}catch(e){}V2=V2.filter(v=>v.ids&&v.ids.length&&v.from).map(v=>({code:v.code,from:v.from,to:v.to||v.from,ids:[...v.ids]}));
  // one trip = days in the same city no more than 2 days apart
  const day=d=>Date.parse(d+'T12:00:00Z')/864e5;V2.sort((a,b)=>a.code.localeCompare(b.code)||a.from.localeCompare(b.from));const T=[];
  V2.forEach(v=>{const p=T[T.length-1];if(p&&p.code===v.code&&day(v.from)-day(p.to)<=2){if(v.to>p.to)p.to=v.to;v.ids.forEach(id=>{if(!p.ids.includes(id))p.ids.push(id)})}else T.push(v)});
  return T.sort((a,b)=>b.to.localeCompare(a.to)||b.from.localeCompare(a.from))}
function levelInfo(v){const T=trips();const before=new Set();
  T.forEach(t=>{if(t.to<v.from)before.add(t.code)});
  allCities().forEach(c=>{let f;try{f=flashedOf(c.code)}catch(e){return}if(f.size&&!T.some(t=>t.code===c.code))before.add(c.code)}); // flashed with no dated visit: counted as earlier
  before.delete(v.code);const isNew=!T.some(t=>t.code===v.code&&t.to<v.from);
  return {before:[...before],isNew,levelBefore:before.size,levelAfter:before.size+(isNew?1:0)}}
function monYear(v){const a=v.from.split('-'),b=(v.to||v.from).split('-');return a[1]===b[1]&&a[0]===b[0]?MONS[+a[1]-1]+' '+a[0]:MONS[+a[1]-1]+'–'+MONS[+b[1]-1]+' '+b[0]}
async function missionFrames(v){await fontsReady();const LI=levelInfo(v);const name=pubName(v.code).toUpperCase();const n=v.ids.length;const pts=v.ids.reduce((s,id)=>s+ptsOfId(id),0);
  const F=[];const cityList=LI.before.concat(LI.isNew?[v.code]:[]).map(pubName);
  // carousel 1 · mission report (1080×1350)
  {const W=1080,H=1350,c=mkCanvas(W,H),x=c.getContext('2d');bg(x,W,H,true);
   ct(x,'MISSION REPORT',W/2,170,52,'#ffd90f',940);ct(x,name,W/2,265,60,'#22e3ff',940);ct(x,monYear(v),W/2,325,26,'#8d94bf');
   ct(x,LI.isNew?'LEVEL '+LI.levelAfter+' CLEARED':'CITY REVISITED',W/2,430,40,'#ff5aa8',940);
   ct(x,String(n),W/2,610,150,'#eef0ff');ct(x,'INVADERS FLASHED',W/2,680,30,'#45f08a');ct(x,'+'+pts.toLocaleString('en-US')+' PTS',W/2,745,36,'#ffd90f');
   const ids=v.ids.slice().sort((a,b)=>(+(a.split('_')[1])||0)-(+(b.split('_')[1])||0));const show=ids.slice(0,24);const cols=4,cw=210,ch=58,x0=W/2-cols*cw/2;
   show.forEach((id,k)=>{const cx=x0+(k%cols)*cw+cw/2,cy=830+Math.floor(k/cols)*ch;x.fillStyle='#121733';x.fillRect(cx-cw/2+8,cy-38,cw-16,48);ct(x,id,cx,cy,20,'#eef0ff',cw-30)});
   if(ids.length>24)ct(x,'+'+(ids.length-24)+' MORE',W/2,830+6*ch,22,'#8d94bf');
   ct(x,HANDLE,W/2,H-70,22,'#8d94bf');F.push({c,name:'01 carousel - mission report.png',kind:'Carousel 1'})}
  // carousel 2 · where next (1080×1350)
  {const W=1080,H=1350,c=mkCanvas(W,H),x=c.getContext('2d');bg(x,W,H,true);
   ct(x,'NEXT LEVEL',W/2,200,60,'#ffd90f');ct(x,'LEVEL '+(LI.levelAfter+1),W/2,300,44,'#ff5aa8');
   drawIcon(x,'globe',W/2,560,22,'#22e3ff');ct(x,'WHERE NEXT?',W/2,830,56,'#eef0ff',940);ct(x,'DROP A CITY IN THE',W/2,930,28,'#8d94bf');ct(x,'COMMENTS',W/2,980,28,'#8d94bf');
   pixBar(x,140,1060,800,56,LI.levelAfter/(LI.levelAfter+1),'#45f08a');ct(x,HANDLE,W/2,H-70,22,'#8d94bf');F.push({c,name:'02 carousel - where next.png',kind:'Carousel 2'})}
  // reel 1 · hook / cover (1080×1920)
  {const W=1080,H=1920,c=mkCanvas(W,H),x=c.getContext('2d');bg(x,W,H,true);
   ct(x,'PLAYER 1',W/2,SAFE_T+80,40,'#8d94bf');ct(x,LI.isNew?'LEVEL '+LI.levelAfter:'BONUS',W/2,SAFE_T+300,110,'#ffd90f',960);ct(x,LI.isNew?'UNLOCKED':'ROUND',W/2,SAFE_T+430,80,'#ff5aa8',960);
   ct(x,name,W/2,SAFE_T+620,64,'#22e3ff',960);ct(x,monYear(v),W/2,SAFE_T+700,30,'#8d94bf');drawIcon(x,'trophy',W/2,SAFE_T+960,20,'#ffd90f');
   ct(x,HANDLE,W/2,SAFE_B-20,26,'#8d94bf');F.push({c,name:'03 reel - cover.png',kind:'Reel cover'})}
  // reel 2 · FLASHED counter overlays (transparent)
  for(let k=1;k<=n;k++){const W=1080,H=1920,c=mkCanvas(W,H),x=c.getContext('2d');const y=SAFE_B-230;
   x.fillStyle='rgba(10,13,28,.82)';x.fillRect(110,y-120,860,190);x.strokeStyle='#ff5aa8';x.lineWidth=8;x.strokeRect(110,y-120,860,190);
   ct(x,'FLASHED',W/2,y-40,40,'#45f08a');ct(x,String(k).padStart(2,'0')+'/'+String(n).padStart(2,'0'),W/2,y+45,70,'#eef0ff');
   F.push({c,name:'04 reel - flashed '+String(k).padStart(2,'0')+'.png',kind:'Counter',counter:k})}
  // reel 3 · cities before → after
  {const W=1080,H=1920,c=mkCanvas(W,H),x=c.getContext('2d');bg(x,W,H,true);
   ct(x,'CITIES',W/2,SAFE_T+90,50,'#8d94bf');ct(x,LI.levelBefore+' → '+LI.levelAfter,W/2,SAFE_T+260,120,'#ffd90f',960);
   const L=cityList.map(s=>s.toUpperCase());const half=Math.ceil(L.length/2),rows=Math.max(half,1),lh=Math.min(64,Math.floor(760/rows));
   L.forEach((s,k)=>{const col=L.length>8?(k<half?0:1):0.5,cx=L.length>8?(col===0?300:780):W/2,cy=SAFE_T+400+(L.length>8?(k%half):k)*lh;ct(x,s,cx,cy,Math.min(30,lh-14),k===L.length-1&&LI.isNew?'#45f08a':'#eef0ff',L.length>8?440:900)});
   ct(x,HANDLE,W/2,SAFE_B-20,26,'#8d94bf');F.push({c,name:'05 reel - cities.png',kind:'Cities'})}
  // reel 4 · end card
  {const W=1080,H=1920,c=mkCanvas(W,H),x=c.getContext('2d');bg(x,W,H,true);
   ct(x,'PLAYER 1',W/2,SAFE_T+260,80,'#ffd90f');ct(x,'CONTINUE?',W/2,SAFE_T+400,70,'#eef0ff');drawIcon(x,'star',W/2,SAFE_T+700,22,'#ff5aa8');
   ct(x,'INSERT COIN',W/2,SAFE_T+980,40,'#45f08a');ct(x,'FOLLOW FOR LEVEL '+(LI.levelAfter+1),W/2,SAFE_T+1060,28,'#8d94bf',960);ct(x,HANDLE,W/2,SAFE_B-20,26,'#8d94bf');F.push({c,name:'06 reel - end card.png',kind:'End card'})}
  const pre=v.from+' '+(PUBSAFE&&isHome(v.code)?'mission':v.code)+' ';F.forEach(f=>f.name=pre+f.name);return {frames:F,LI,pts}}
const toBlob=c=>new Promise(r=>c.toBlob(b=>r(b),'image/png'));
async function saveAll(frames,msg){msg.textContent='Preparing…';const files=[];for(const f of frames){const b=await toBlob(f.c);files.push(new File([b],f.name,{type:'image/png'}))}
  try{if(navigator.canShare&&navigator.canShare({files})){await navigator.share({files});msg.textContent='Shared '+files.length+' images.';return}}catch(e){if(e&&e.name==='AbortError'){msg.textContent='Cancelled.';return}}
  for(let k=0;k<files.length;k++){await saveImage(files[k],files[k].name,null);await new Promise(r=>setTimeout(r,450))}msg.textContent='Saved '+files.length+' images.'}

/* ---------- modal ---------- */
const MOD=document.createElement('div');MOD.className='v11m';MOD.hidden=true;MOD.setAttribute('role','dialog');document.body.appendChild(MOD);
function openModal(title,html){MOD.innerHTML=`<div class="v11in"><div class="v11grab" aria-hidden="true"></div><div class="v11h"><b>${escapeHtml(title)}</b><button class="btn" id="v11x" aria-label="Close">✕</button></div><div class="v11b">${html}</div></div>`;MOD.hidden=false;document.documentElement.classList.add('v11open');$('v11x').onclick=closeModal;
  const inn=MOD.querySelector('.v11in'),body=MOD.querySelector('.v11b');let y0=null,dy=0;
  inn.addEventListener('touchstart',e=>{const onTop=e.target.closest('.v11h,.v11grab');y0=(onTop||body.scrollTop<=0)?e.touches[0].clientY:null;dy=0},{passive:true});
  inn.addEventListener('touchmove',e=>{if(y0==null)return;dy=e.touches[0].clientY-y0;if(dy>0){inn.style.transform=`translateY(${dy}px)`;inn.style.transition='none'}},{passive:true});
  inn.addEventListener('touchend',()=>{if(y0==null)return;inn.style.transition='';if(dy>90)closeModal();else inn.style.transform='';y0=null},{passive:true});
  return body}
MOD.addEventListener('click',e=>{if(e.target===MOD)closeModal()});
function closeModal(){MOD.hidden=true;MOD.innerHTML='';document.documentElement.classList.remove('v11open')}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!MOD.hidden)closeModal()});
const thumbs=(F,box)=>{box.innerHTML='';F.forEach((f,k)=>{const fig=document.createElement('figure');fig.className='v11th'+(f.c.height===1920?' tall':'');const im=document.createElement('img');im.src=f.c.toDataURL('image/png');im.alt=f.kind;fig.appendChild(im);fig.insertAdjacentHTML('beforeend',`<figcaption>${escapeHtml(f.kind)}${f.counter?' '+f.counter:''} ⬇</figcaption>`);fig.onclick=async()=>{await saveImage(await toBlob(f.c),f.name,null);toast('Saved '+f.name)};box.appendChild(fig)})};
async function openMission(){const T=trips();
  const b=openModal('MISSION REPORT',T.length?`<label class="v11lbl">Trip <select id="mr-trip">${T.map((v,k)=>`<option value="${k}">${escapeHtml(cName(v.code))} · ${v.from===v.to?v.from:v.from+' → '+v.to} · ${v.ids.length} flashed</option>`).join('')}</select></label>
    <label class="check"><input type="checkbox" id="mr-safe"${PUBSAFE?' checked':''}> Public-safe: never name home cities</label>
    <p class="note" style="margin:0">Makes 2 carousel slides (4:5) and Reel frames (9:16): cover, a FLASHED counter overlay for each piece (transparent, to lay over your clips), cities count and end card. Reel text stays out of the top 13% and bottom 20%.</p>
    <div class="inline"><button class="btn y" id="mr-all">⬇ Save all</button><span class="note" id="mr-msg"></span></div><div class="v11grid" id="mr-grid"><p class="note">Drawing…</p></div>`:'<p class="note">No trips with dates yet. Flashes you mark (or a loaded hunt history file) show up here as trips.</p>');
  if(!T.length)return;let cur=null;
  const go=async()=>{const v=T[+$('mr-trip').value];cur=await missionFrames(v);const F=cur.frames;const show=F.filter(f=>!f.counter||f.counter===1||f.counter===F.filter(g=>g.counter).length);thumbs(show,$('mr-grid'));
    const nC=F.filter(f=>f.counter).length;if(nC>2)$('mr-grid').insertAdjacentHTML('beforeend',`<p class="note" style="grid-column:1/-1;margin:0">Counter overlays 02 to ${String(nC-1).padStart(2,'0')} are included in Save all.</p>`);$('mr-msg').textContent=F.length+' images'};
  $('mr-trip').onchange=go;$('mr-safe').onchange=()=>{PUBSAFE=$('mr-safe').checked;LS.set('hp_pubsafe',PUBSAFE);go()};
  $('mr-all').onclick=()=>{if(cur)saveAll(cur.frames,$('mr-msg'))};go()}

/* ---------- 5 · where next? points per hour on foot ---------- */
const WALK_KMH=4.5,STOP_MIN=2,HOURS=3;
function centerOf(c){const b=c.bbox||[0,0,0,0];return [(b[1]+b[3])/2,(b[0]+b[2])/2]}
function cityValue(c){const act=c.inv.filter(i=>(i[4]==='ok'||i[4]==='damaged'||i[4]==='unknown')&&(i[1]||i[2]));let f;try{f=flashedOf(c.code)}catch(e){f=new Set()}
  const todo=act.filter(i=>!f.has(i[0]));if(!todo.length)return null;
  const p0=[median(todo.map(i=>i[1])),median(todo.map(i=>i[2]))];let pos=p0,mins=0,pts=0,got=0;const left=todo.slice();const budget=HOURS*60;
  while(left.length){let best=-1,bs=-1,bm=0;for(let k=0;k<left.length;k++){const m=hav(pos,[left[k][1],left[k][2]])*1.3/WALK_KMH*60+STOP_MIN;if(mins+m>budget)continue;const s=(left[k][3]||5)/m;if(s>bs){bs=s;best=k;bm=m}}
    if(best<0)break;const i=left.splice(best,1)[0];mins+=bm;pts+=i[3]||0;got++;pos=[i[1],i[2]]}
  const bonus=f.size?0:100;const hrs=Math.max(mins,30)/60;
  return {c,todo:todo.length,ptsLeft:todo.reduce((s,i)=>s+(i[3]||0),0),got,pts,mins,pph:Math.round((pts+bonus)/hrs),bonus,started:f.size>0,ctr:centerOf(c)}}
let WNF='new';
function openWhereNext(){const b=openModal('WHERE NEXT?',`<div class="seg" id="wn-f"><button data-f="new"${WNF==='new'?' class="on"':''}>Not started</button><button data-f="all"${WNF==='all'?' class="on"':''}>Unfinished too</button></div>
   <p class="note" style="margin:0">Ranked by points per hour on foot: the best ${HOURS} hours of walking from the middle of what is left (${WALK_KMH} km/h, ${STOP_MIN} min per flash), plus the +100 city bonus for a new city.</p><ol class="wn" id="wn-list"><li class="note">Working it out…</li></ol>`);
  const run=()=>{const R=DATA.cities.filter(c=>WNF==='all'||!isMine(c)).map(cityValue).filter(Boolean).sort((a,b)=>b.pph-a.pph);
    const near=r=>R.filter(o=>o!==r).map(o=>({o,km:hav(r.ctr,o.ctr)})).filter(x=>x.km<=350).sort((a,b)=>a.km-b.km).slice(0,2);
    $('wn-list').innerHTML=R.slice(0,30).map((r,k)=>{const nb=near(r);const ct=ctryName(r.c.code);
      return `<li><button class="wnrow" data-c="${r.c.code}"><span class="wnk">${k+1}</span><span class="wnt"><b>${escapeHtml(cName(r.c.code))}${ct?` <small>${escapeHtml(ct)}</small>`:''}</b><span>≈ ${r.pts.toLocaleString('en-US')}${r.bonus?' + 100':''} pts in ${fmtMin(Math.round(r.mins))} · ${r.got} of ${r.todo} pieces</span>${nb.length?`<span class="wnp">Pairs with ${nb.map(x=>escapeHtml(cName(x.o.c.code))+' ('+Math.round(x.km)+' km)').join(', ')}</span>`:''}</span><span class="wnv"><b>${r.pph.toLocaleString('en-US')}</b><small>pts/h</small></span></button></li>`}).join('')||'<li class="note">Nothing left to rank.</li>';
    $('wn-list').querySelectorAll('[data-c]').forEach(x=>x.onclick=()=>{closeModal();try{navGo('map')}catch(e){}goCity(x.dataset.c)})};
  $('wn-f').onclick=e=>{const t=e.target.closest('button');if(!t)return;WNF=t.dataset.f;$('wn-f').querySelectorAll('button').forEach(z=>z.classList.toggle('on',z===t));$('wn-list').innerHTML='<li class="note">Working it out…</li>';setTimeout(run,30)};
  setTimeout(run,30)}

/* ---------- badges screen + badge post images ---------- */
async function badgeImage(b){await fontsReady();const W=1080,H=1350,c=mkCanvas(W,H),x=c.getContext('2d');bg(x,W,H,true);const S=playerStats();
  ct(x,'BADGE UNLOCKED',W/2,190,52,'#ffd90f',940);drawIcon(x,b.icon,W/2,520,30,b.col);ct(x,b.name,W/2,850,56,b.col,960);
  let sub=b.desc.toUpperCase();if(b.id==='cleared'){const L=S.cleared.map(pubName).filter(n=>n!=='CLASSIFIED');sub=L.length?L.join(' · ').toUpperCase():'CITY CLEARED'}
  const words=sub.split(' ');const lines=[];let ln='';x.font=PF(26);words.forEach(w=>{const t=ln?ln+' '+w:w;if(x.measureText(t).width>900){lines.push(ln);ln=w}else ln=t});if(ln)lines.push(ln);
  lines.slice(0,3).forEach((l,k)=>ct(x,l,W/2,940+k*48,26,'#eef0ff',940));
  ct(x,'PLAYER LEVEL '+S.level,W/2,1150,30,'#ff5aa8');ct(x,HANDLE,W/2,H-70,22,'#8d94bf');return c}
function iconSvg(name,col,sz){const g=ICONS[name]||ICONS.star;let d='';g.forEach((r,y)=>[...r].forEach((ch,xx)=>{if(ch==='#')d+=`M${xx} ${y}h1v1h-1z`}));return `<svg viewBox="0 0 12 12" width="${sz}" height="${sz}" aria-hidden="true" shape-rendering="crispEdges"><path d="${d}" fill="${col}"/></svg>`}
function openBadges(){const S=playerStats();BG=BG||{};
  const b=openModal('BADGES',`<p class="note" style="margin:0">Tap an unlocked badge to save it as a post image (4:5).</p><div class="bdgrid">${BADGES.map(x=>{const on=x.id in BG;return `<button class="bdg${on?' on':''}" data-b="${x.id}" ${on?'':'aria-disabled="true"'}>${iconSvg(x.icon,on?x.col:'#3a4270',40)}<b>${x.name}</b><span>${escapeHtml(x.desc)}${on&&BG[x.id]?' · '+fmtD(BG[x.id]):''}</span></button>`}).join('')}</div>`);
  b.querySelectorAll('.bdg.on').forEach(el=>el.onclick=async()=>{const x=BADGES.find(z=>z.id===el.dataset.b);const c=await badgeImage(x);await saveImage(await toBlob(c),'badge - '+x.name.toLowerCase()+'.png',null);toast('Saved badge: '+x.name)})}

/* ---------- Me: player card with the new tools ---------- */
const ME=document.createElement('div');ME.id='v11me';ME.className='v11me';
function renderPlayer(){const S=playerStats();const tiers=[5,10,15,25,40,60];const nxt=tiers.find(t=>t>S.level)||S.level+5;const prev=[0].concat(tiers).filter(t=>t<=S.level).pop()||0;const f=(S.level-prev)/Math.max(1,nxt-prev);
  const got=BADGES.filter(b=>BG&&(b.id in BG)).length;
  ME.innerHTML=`<div class="v11pl"><div><span class="lbl">PLAYER LEVEL</span><b class="v11lv">${S.level}</b></div><div class="v11plr"><span>${S.total.toLocaleString('en-US')} flashes · ${S.pts.toLocaleString('en-US')} pts</span><div class="v11bar" aria-label="${S.level} of ${nxt} cities to the next badge"><i style="width:${(f*100).toFixed(1)}%"></i></div><span class="note">${nxt-S.level} more ${nxt-S.level===1?'city':'cities'} to level ${nxt} · best combo x${CB.best||0}</span></div></div>
   <div class="v11tools"><button class="btn y" id="v11-mr">🎞 Mission report</button><button class="btn" id="v11-bd">🏅 Badges ${got}/${BADGES.length}</button><button class="btn" id="v11-wn">🎯 Where next?</button><button class="btn" id="v11-sfx" aria-pressed="${SFX_ON}">${SFX_ON?'🔊 Sounds on':'🔇 Sounds off'}</button></div>`;
  $('v11-mr').onclick=openMission;$('v11-bd').onclick=openBadges;$('v11-wn').onclick=openWhereNext;
  $('v11-sfx').onclick=()=>{SFX_ON=!SFX_ON;LS.set('hp_sfx',SFX_ON);if(SFX_ON)play('flash');renderPlayer()}}
function mountMe(){const h=$('mehub');if(!h)return;const head=h.querySelector('.mehead');if(ME.parentNode!==h||(head&&head.nextSibling!==ME)){if(head)head.after(ME);else h.prepend(ME)}renderPlayer()}
{const h=$('mehub');if(h){new MutationObserver(()=>{if(!h.contains(ME))mountMe()}).observe(h,{childList:true});mountMe()}}
// Cities page: Where next button next to search
{const pg=$('citiespg');if(pg)new MutationObserver(()=>{const row=pg.querySelector('.cp-row');if(row&&!row.querySelector('#cp-wn')){const b=document.createElement('button');b.className='btn';b.id='cp-wn';b.textContent='🎯 Next?';b.title='Where next? Cities ranked by points per hour';b.onclick=openWhereNext;row.appendChild(b)}}).observe(pg,{childList:true})}
window.openMission=openMission;window.openWhereNext=openWhereNext;window.openBadges=openBadges;
// v12.2 (web build) reuses the pixel-art helpers for its collection card and stats
window.V11X={BADGES,ICONS,playerStats,bg,ct,drawIcon,pixBar,mkCanvas,fontsReady,toBlob,pubName,isHome,cName,PF,HANDLE,openModal,closeModal,iconSvg,fmtD,badges:()=>BG||{},allCities,rerender:()=>{try{renderPlayer()}catch(e){}}};
})();

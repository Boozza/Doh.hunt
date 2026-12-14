/* v12 · Refresh before the move: full transfer backup, problem log, quick plan, clearer names.
   Web build only (added by build.py after ug.js). */
function _dl(e,w){try{const q=window.__dlq||(window.__dlq=[]);if(q.length<300)q.push([Date.now(),e,w||'']);if(window.__dlf)window.__dlf()}catch(x){}}
window.addEventListener('error',ev=>_dl(ev.error||ev.message,'page'));
window.addEventListener('unhandledrejection',ev=>_dl(ev.reason,'promise'));
(function v12(){
const VER=(($('appver')||{}).textContent||'').trim();
// ---------- Problem log: every swallowed error is counted here instead of vanishing ----------
let LOG=[];try{LOG=JSON.parse(localStorage.getItem('hp_errlog')||'[]')||[]}catch(x){LOG=[]}
let saveT=null;const logSave=()=>{saveT=null;try{localStorage.setItem('hp_errlog',JSON.stringify(LOG.slice(-40)))}catch(x){}};
function logAdd(t,e,w){const m=String(e&&(e.message||e.name)||e||'unknown').slice(0,160);
  const s=String(e&&e.stack||'').split('\n').slice(0,2).join(' | ').slice(0,220);
  const hit=LOG.find(r=>r.m===m&&r.w===w);
  if(hit){hit.n=(hit.n||1)+1;hit.t=t}else LOG.push({t,m,s,w,v:VER,n:1});
  if(LOG.length>60)LOG=LOG.slice(-40)}
window.__dlf=()=>{const q=window.__dlq||[];window.__dlq=[];q.forEach(([t,e,w])=>logAdd(t,e,w));if(!saveT)saveT=setTimeout(logSave,4000);logBadge()};
window.__dlf();
function logBadge(){const c=$('v12-logn');if(c)c.textContent=LOG.length?`(${LOG.length})`:''}
function logRender(){const b=$('v12-logbody');if(!b)return;
  if(!LOG.length){b.innerHTML='<p class="note">No problems recorded.</p>';return}
  b.innerHTML='<ul class="v12log">'+LOG.slice().reverse().map(r=>`<li><b>${escapeHtml(r.m)}</b><span>${new Date(r.t).toLocaleString()} · ${escapeHtml(r.w||'code')}${r.n>1?` · ×${r.n}`:''} · ${escapeHtml(r.v||'')}</span></li>`).join('')+'</ul>'+
   '<div class="inline"><button class="btn" id="v12-logcp">Copy for Claude</button><button class="btn" id="v12-logclr">Clear</button></div>';
  $('v12-logcp').onclick=async()=>{const txt=LOG.map(r=>`${new Date(r.t).toISOString()} [${r.w||'code'}] x${r.n||1} ${r.v||''}: ${r.m}${r.s?' :: '+r.s:''}`).join('\n');
    try{await navigator.clipboard.writeText(txt);toast('Problem log copied')}catch(x){toast('Copy did not work on this phone')}};
  $('v12-logclr').onclick=()=>{LOG=[];logSave();logRender();logBadge()}}

// ---------- Full transfer backup (v3): everything the app keeps on this phone ----------
const SKIP=/^hp_(fl_|fixes$|hist$|reports$|cimg|sb_|undo$|lastbk$|a2hs$|errlog$)/;
function storeDump(){const o={};try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k&&k.startsWith('hp_')&&!SKIP.test(k))o[k]=localStorage.getItem(k)}}catch(x){}return o}
const isObj=v=>v&&typeof v==='object'&&!Array.isArray(v);
function storeMerge(st){let n=0;
  for(const [k,v] of Object.entries(st||{})){if(!k.startsWith('hp_')||SKIP.test(k)||typeof v!=='string')continue;
    let cur=null;try{cur=localStorage.getItem(k)}catch(x){}
    if(cur==null){try{localStorage.setItem(k,v);n++}catch(x){}continue}
    if(cur===v)continue;
    let a,b;try{a=JSON.parse(v);b=JSON.parse(cur)}catch(x){continue}
    let out=null;
    if(isObj(a)&&isObj(b))out=k==='hp_badges_first'?Object.assign({},b,a):Object.assign({},a,b); // first-earned dates: keep the older ones
    else if(Array.isArray(a)&&Array.isArray(b)){const seen=new Set(b.map(x=>JSON.stringify(x)));out=b.concat(a.filter(x=>!seen.has(JSON.stringify(x))))}
    if(out){const s=JSON.stringify(out);if(s!==cur){try{localStorage.setItem(k,s);n++}catch(x){}}}}
  return n}
fullBackup=async function(){impShow('Preparing backup…');
  const fl={};DATA.cities.concat([SPACE]).forEach(c=>{const s=flashedOf(c.code);if(s.size)fl[c.code]=[...s].sort()});
  const ph={};const ids=Object.keys(PHOTOS);
  for(let k=0;k<ids.length;k++){const id=ids[k];impShow(`Packing photos… ${k+1} / ${ids.length}`);
    try{const b=await fetch(blobUrl(PHOTOS[id])).then(r=>r.blob());const d=await toDataUrl(b);if(d)ph[id]={date:PHOTOS[id].date||'',data:d}}catch(e){_dl(e,'backup photo')}}
  let fx={},hi=null,rp={};try{fx=JSON.parse(localStorage.getItem('hp_fixes')||'{}');hi=JSON.parse(localStorage.getItem('hp_hist')||'null');rp=JSON.parse(localStorage.getItem('hp_reports')||'{}')}catch(e){_dl(e,'backup read')}
  const store=storeDump();
  const n=Object.values(fl).reduce((s,a)=>s+a.length,0);
  const out={app:'doh-hunt-planner',v:3,ver:VER,date:TODAY(),flashed:fl,fixes:fx,photos:ph,history:hi,reports:rp,store};
  const ok=await saveImage(new Blob([JSON.stringify(out)],{type:'application/json'}),'doh-hunt-backup-'+TODAY()+'.json',null);
  impShow(ok?`Backup saved: ${n} flashed invaders, ${Object.keys(ph).length} photos, and ${Object.keys(store).length} settings and records (badges, days, hotels, favourites, routes). Keep the file in iCloud Drive – ♻ Restore loads all of it on any device or address.`:'Backup was not saved.');
  if(ok)try{localStorage.setItem('hp_lastbk',TODAY())}catch(e){}};
// ---------- Restore with clear feedback (v12.0.1): result shows next to the button you pressed, plus a toast ----------
function rsBox(){let b=$('v12-rsres');if(!b){const bk=$('bkup');if(!bk)return null;b=document.createElement('div');b.id='v12-rsres';b.className='note v12rs';b.hidden=true;b.setAttribute('role','status');const row=bk.closest('.inline')||bk.parentNode;row.after(b)}return b}
function rsShow(html,done){try{impShow(html)}catch(x){}const b=rsBox();if(b){b.hidden=false;b.innerHTML=html;if(done)try{b.scrollIntoView({block:'nearest',behavior:'smooth'})}catch(x){}}
  document.querySelectorAll('.v12-rl').forEach(x=>x.onclick=()=>location.reload());
  document.querySelectorAll('.v12-rsx').forEach(x=>x.onclick=()=>{const r=rsBox();if(r)r.hidden=true;const a=$('alb-impres');if(a)a.hidden=true})}
function rsBusy(on){['v12-rs','alb-rs'].forEach(id=>{const x=$(id);if(!x)return;x.disabled=on;x.textContent=on?'Restoring…':'♻ Restore'})}
restoreBackup=async function(file){
  rsBusy(true);const R={nf:0,hadf:0,np:0,skip:0,pf:0,st:0,fx:false,hi:false,hiHad:false,rp:false};let step='the file';
  try{
    rsShow('Reading the backup file…');
    let j=null;try{j=JSON.parse(await file.text())}catch(e){}
    if(!j||j.app!=='doh-hunt-planner'){rsShow(`<b>✗ Nothing was restored.</b> “${escapeHtml(file&&file.name||'This file')}” is not a D'oh! Hunt backup. Pick a file named doh-hunt-backup-….json. <button class="btn v12-rsx">Close</button>`,true);toast('Restore failed – not a backup file');return}
    step='flashed invaders';
    Object.entries(j.flashed||{}).forEach(([c,ids])=>{if(!Array.isArray(ids))return;const s=flashedOf(c);const add=ids.filter(id=>!s.has(id));R.nf+=add.length;R.hadf+=ids.length-add.length;bulkFlash(c,add)});
    step='photos';
    const ph=Object.entries(j.photos||{});
    for(let k=0;k<ph.length;k++){const [id,v]=ph[k];if(PHOTOS[id]){R.skip++;continue}
      rsShow(`Restoring photos… ${k+1} / ${ph.length}`);
      try{const bl=await fetch(v.data).then(r=>r.blob());await storePhoto(id,bl,v.date);R.np++}catch(e){R.pf++;_dl(e,'restore photo')}}
    step='fixes, history and reports';
    if(j.fixes&&typeof applyFixes==='function'&&Object.keys(j.fixes).length){try{applyFixes(j.fixes,true);R.fx=true}catch(e){_dl(e,'restore fixes')}}
    if(j.history&&j.history.cities&&typeof setHist==='function'){if(typeof getHist==='function'&&getHist())R.hiHad=true;else{try{setHist(j.history);histChanged(j.history);R.hi=true}catch(e){_dl(e,'restore history')}}}
    if(j.reports&&typeof applyReports==='function'&&Object.keys(j.reports).length){try{applyReports(Object.assign({},j.reports,getReports()),true);reportsChanged(getReports());R.rp=true}catch(e){_dl(e,'restore reports')}}
    step='settings and records';
    if(j.store)R.st=storeMerge(j.store);
    try{renderGallery()}catch(e){_dl(e,'restore gallery')}try{refresh()}catch(e){_dl(e,'restore refresh')}try{renderScore()}catch(e){_dl(e,'restore score')}
    const any=R.nf||R.np||R.st||R.hi||R.fx||R.rp;
    const li=[`<b>${R.nf}</b> flashed invaders added${R.hadf?` (${R.hadf} were already marked)`:''}`,
      `<b>${R.np}</b> photos added${R.skip?` (${R.skip} were already here)`:''}${R.pf?` · <b>${R.pf} could not be read</b>`:''}`,
      j.store?`<b>${R.st}</b> settings and records (badges, days, hotels, favourites, routes)${R.st?'':' – already up to date'}`:'Settings and records were not in this older backup',
      R.hi?'Hunt history restored':R.hiHad?'Hunt history: this phone already had one, so it was kept':'',
      R.fx?'Location fixes restored':'',R.rp?'Reports restored':''].filter(Boolean);
    rsShow(`<b>✓ Restore done</b> – backup from ${escapeHtml(j.date||'an unknown date')}<ul style="margin:6px 0;padding-left:18px">${li.map(x=>`<li>${x}</li>`).join('')}</ul>Nothing on this phone was removed.<div class="inline" style="flex-wrap:wrap;gap:6px;margin-top:6px">${R.st?'<button class="btn y v12-rl">Reload to apply</button>':''}<button class="btn v12-rsx">Close</button></div>`,true);
    toast(any?`✓ Restored: ${R.nf} flashes, ${R.np} photos, ${R.st} settings`:'✓ Restore done – everything was already here');
  }catch(e){_dl(e,'restore');
    rsShow(`<b>✗ Restore stopped</b> while restoring ${step}: ${escapeHtml(String(e&&e.message||e))}. What was restored before this stays (${R.nf} flashes, ${R.np} photos). Try again, or open Problem log › Copy for Claude. <button class="btn v12-rsx">Close</button>`,true);
    toast('Restore stopped – see the message')}
  finally{rsBusy(false)}};
bkNote=function(){let t='';try{t=localStorage.getItem('hp_lastbk')||''}catch(e){}
  $('bknote').textContent=(t?'Last backup: '+t+'. ':'')+'One file with everything: flashes, photos, history, reports, badges, days, hotels, routes and settings. ♻ Restore brings it all back, also on a new web address.'};
try{bkNote()}catch(e){_dl(e,'v12 bknote')}
// Restore + problem log next to "Backup everything"
{const bk=$('bkup');if(bk){const rs=document.createElement('button');rs.className='btn';rs.id='v12-rs';rs.textContent='♻ Restore';rs.onclick=()=>{const r=$('alb-rs');if(r)r.click()};bk.after(rs);
  const d=document.createElement('details');d.className='fold v12logw';d.innerHTML='<summary>Problem log <span id="v12-logn"></span></summary><div id="v12-logbody"></div>';
  d.addEventListener('toggle',()=>{if(d.open)logRender()});const row=bk.closest('.inline')||bk.parentNode;row.after(d);logBadge()}}

// ---------- Quick plan: start + time up top, the rest folded ----------
{const ad=$('adjust');if(ad){const ss=$('startsrc'),sf=ss&&ss.closest('.field'),bf=$('mode')&&$('mode').closest('.field'),sn=$('startnote');
  const box=document.createElement('div');box.className='v12quick';[sf,sn,bf].forEach(x=>{if(x)box.appendChild(x)});ad.before(box);
  const sm=ad.querySelector('summary');if(sm)sm.textContent='More options · hotel, speed, transport, days';}}

// ---------- Names that match the bottom bar ----------
{const L={'t-plan':'HUNT','t-list':'MAP'};Object.entries(L).forEach(([id,l])=>{const t=$(id);if(t&&t.firstChild&&t.firstChild.nodeType===3)t.firstChild.textContent=l});
 const mk=document.querySelector('#mesub [data-t="t-mark"]');if(mk)mk.textContent='Mark flashed'}
})();

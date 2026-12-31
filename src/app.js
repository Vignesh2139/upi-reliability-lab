const $=id=>document.getElementById(id),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=(n,d=0)=>Number.isFinite(n)?n.toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d}):'—';
function short(n,d=2){
 if(!Number.isFinite(n))return '—';
 for(const [base,unit] of [[1e12,'T'],[1e9,'B'],[1e6,'M'],[1e3,'K']])if(Math.abs(n)>=base)return fmt(n/base,d)+unit;
 return fmt(n)
}
const pct=(n,d=2)=>Number.isFinite(n)?fmt(n,d)+'%':'—';
const signed=(n,unit=' bp',d=2)=>Number.isFinite(n)?(Math.abs(n)<.5*10**-d?'':n>0?'+':'−')+fmt(Math.abs(n),d)+unit:'—';
const month=(t,full=false)=>new Date(Date.UTC(Math.floor(t/12),t%12,1)).toLocaleDateString('en-US',{month:full?'long':'short',year:'numeric',timeZone:'UTC'});
const icons={
 overview:'M3 3h7v8H3zM14 3h7v5h-7zM3 15h7v6H3zM14 12h7v9h-7z',
 bank:'M2 9l10-6 10 6H2zm2 11h16M6 12v5m6-5v5m6-5v5',
 change:'M3 20V4M3 20h18M7 15l4-5 4 3 6-8m-5 0h5v5',
 calc:'M4 3h16v18H4zM8 7h8M8 12h1m3 0h1m3 0h.2M8 16h1m3 0h1m3 0h.2',
 data:'M4 6c0-5 16-5 16 0s-16 5-16 0v12c0 5 16 5 16 0V6M4 12c0 5 16 5 16 0',
 info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 11v6m0-10v.1',
 moon:'M20 15a9 9 0 0 1-11-11 9 9 0 1 0 11 11z',
 sun:'M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1',
 up:'M12 16V3m-5 5 5-5 5 5M4 14v6h16v-6',
 down:'M12 3v13m-5-5 5 5 5-5M4 16v5h16v-5',
 search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 5 6 6',
 pulse:'M2 12h5l3-8 4 16 3-8h5',
 volume:'M4 18v-6m5 6V4m5 14V8m5 10V6',
 check:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M8 12l3 3 6-7',
 flag:'M5 21V4c5-4 9 4 15 0v10c-6 4-10-4-15 0',
 print:'M7 8V3h10v5M7 17H3V9h18v8h-4m-10-3h10v7H7z',
 arrow:'M4 12h16m-6-6 6 6-6 6'
};
const icon=k=>`<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="${icons[k]}"/></svg>`;
const btn=(action,text,cls='',attrs='')=>`<button type="button" class="${cls}" data-act="${esc(action)}" ${attrs}>${text}</button>`;
const opts=(items,v)=>items.map(([a,b])=>`<option value="${esc(a)}" ${a==v?'selected':''}>${esc(b)}</option>`).join('');
const select=(id,l,items,v,show=true)=>{let s=`<select id="${id}" aria-label="${esc(l)}">${opts(items,v)}</select>`;return show?`<label>${l}${s}</label>`:s};
const seg=(key,items)=>`<div class="seg">${items.map(([id,v])=>btn(key+':'+id,v,'','aria-pressed="'+(state[key]==id)+'"')).join('')}</div>`;
let db=synthetic(),mode='demo',state;
const names=['Overview','Banks','Drivers','Scenario','Data'],navIcons=['overview','bank','change','calc','data'];
const titles=['Reliability overview','Bank comparison','Change drivers','Scenario planner','Data & methods'];
const descriptions=['Outgoing UPI attempts across reporting banks','Compare the same months and inspect missing readings','Separate bank rate changes from shifts in volume','Model a relative reduction in technical declines','Review the local snapshot and calculation rules'];
function reset(){
 state={t:db.last,page:0,min:0,limit:.5,q:'',sort:'count',asc:false,metric:'rate',period:12,a:'',b:'',solo:false,reduction:25,scope:'one',plot:'rate',only:false};
 reconcile()
}
function current(){return db.all(state.t).filter(r=>r.v>=state.min)}
function reconcile(){
 const rows=current().sort((a,b)=>b.count-a.count);
 if(!rows.some(r=>r.id===state.a))state.a=rows[0]?.id||'';
 if(state.solo){state.b='';return}
 if(state.a===state.b||!rows.some(r=>r.id===state.b))state.b=rows.filter(r=>r.id!==state.a).sort((a,b)=>b.rate-a.rate)[0]?.id||''
}
function origin(){return mode==='demo'?'Synthetic demo':mode==='v1'?'V1 snapshot':'Imported CSV'}
function header(){
 $('nav').innerHTML=names.map((n,i)=>btn('page:'+i,icon(navIcons[i])+n,'',state.page===i?'aria-current="page"':'')).join('');
 const dark=document.documentElement.classList.contains('dark');
 $('rail').innerHTML=`<div class="railbox"><strong>${origin()}</strong><small>${db.banks.size} bank${db.banks.size===1?"":"s"} · ${db.months.length} month${db.months.length===1?"":"s"}</small>${btn('import','Open local file '+icon('arrow'))}</div>`+
 btn('theme',icon(dark?'sun':'moon')+(dark?'Light mode':'Dark mode'),'','aria-label="Toggle colour theme"')+btn('guide',icon('info')+'Quick guide','','aria-label="Quick guide"')+btn('print',icon('print')+'Print / PDF','','aria-label="Print or save PDF"');
 $('header').innerHTML=`<div><h1>${titles[state.page]}</h1><p>${descriptions[state.page]}</p></div><div class="controls">${state.page===4?'':select('month','Reporting month',db.months.slice().reverse().map(t=>[t,month(t)]),state.t,false)}${btn('import',icon('up')+'Import data','primary')}</div>`;
 $('footer').innerHTML=`<span>${origin()} · ${month(state.t)} · Independent analysis · Estimates from reported rates</span>${btn('page:4','Sources & limitations','link')}`
}
function printScope(){
 const parts=[origin(),state.page===4?'Full dataset':month(state.t,true)];
 if(state.page!==4)parts.push(state.min?'Minimum '+short(state.min,0)+' attempts':'All volumes');
 if(state.page===0&&state.q)parts.push('Search “'+esc(state.q)+'”');
 if(state.page===0&&state.only)parts.push('Watch ≥ '+pct(state.limit));
 if(mode==='v1')parts.push('NPCI via Payments Report (payments.report) · Compilation CC BY 4.0');
 return '<div class="paper">'+parts.join(' · ')+'</div>'
}
const scopeLine=()=>printScope()+`<div class="spread scope"><div class="row"><span class="pill ${mode==='demo'?'demo':''}">${origin()}</span><span class="dim">${mode==='demo'?'Fictional bank data':mode==='v1'?'Historical remitter data · NPCI via Payments Report':'Local file · Source not independently verified'}</span></div>${state.page===4?'':select('minimum','Minimum monthly attempts',[[0,'All volumes'],[1e6,'≥ 1M attempts'],[5e7,'≥ 50M attempts'],[1e8,'≥ 100M attempts'],[5e8,'≥ 500M attempts'],[1e9,'≥ 1B attempts']],state.min,false)}</div>`;
function draw(){
 header();$('content').innerHTML=scopeLine()+[overview,banks,change,planner,methods][state.page]();
 if(state.page===0&&$('queue'))queue();
 if(state.page===3&&$('reduction'))scenarioResult();
 paintCharts()
}
function trend(db,t,n,read){return list(Math.min(n,t-db.first+1)).reverse().map(i=>({t:t-i,value:read(t-i)??null}))}
const aggregate=t=>summary(db.all(t).filter(x=>x.v>=state.min));
function lines(points,x,y){
 let move=true,s='';
 points.forEach((v,i)=>{if(!Number.isFinite(v)){move=true;return}s+=(move?'M':'L')+x(i).toFixed(1)+' '+y(v).toFixed(1);move=false});return s
}
function spark(values,c){
 const a=values.filter(Number.isFinite);if(a.length<2)return '';
 const min=Math.min(...a),max=Math.max(...a);
 return `<svg aria-hidden="true" class="spark" viewBox="0 0 82 34"><path d="${lines(values,i=>2+78*i/(values.length-1),v=>max===min?17:30-26*(v-min)/(max-min))}" fill="none" stroke="var(--${c})" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/></svg>`
}
const kpi=(key,val,foot,ic='pulse',sparkline='')=>`<div class="kpi"><div class="key">${icon(ic)}${key}</div><div class="spread"><b class="number">${val}</b>${sparkline}</div><small>${foot}</small></div>`;
function delta(x,higherIsBetter=false,unit=' bp',d=2){
 const kind=unit==='%'||Math.abs(x)<.5*10**-d?'':(higherIsBetter?x>0:x<0)?'good':'bad';
 return `<span class="delta ${kind}">${signed(x,unit,d)}</span>`
}
function kpis(){
 const a=aggregate(state.t),p=aggregate(state.t-1);
 const series=trend(db,state.t,12,aggregate).map(x=>x.value);
 const last=k=>{
  if(!a||!p)return 'No prior month';
  let text;
  if(k==='v'||k==='count'){if(!p[k])return 'No prior denominator';let v=(a[k]/p[k]-1)*100;text=delta(v,false,'%',1)}
  else text=delta((a[k]-p[k])*100,k==='approved');
  return text+' vs '+month(state.t-1).slice(0,3)
 };
 return `<section class="kpis">${[['Payment attempts','v','volume','blue'],['Approved rate','approved','check','plot'],['Technical decline rate','rate','pulse','plot'],['Est. technical declines','count','flag','coral']].map(([name,k,ic,c])=>kpi(name,k==='v'||k==='count'?short(a[k]):pct(a[k],k==='rate'?3:2),last(k),ic,spark(series.map(o=>o?.[k]),c))).join('')}</section>`
}
function chart(box,series,format){
 const w=Math.max(220,Math.floor(box.clientWidth||520)),h=218,l=w<370?48:58,r=24,b=33,top=15;
 const values=series.flatMap(s=>s.values.map(x=>x.value)).filter(Number.isFinite);
 if(!values.length){box.innerHTML='<p class="empty">No readings for this time window.</p>';return}
 const raw=Math.max(.000001,Math.max(...values)||1),exp=10**Math.floor(Math.log10(raw/4)),unit=[1,1.5,2,2.5,3,4,5,6,8,10].find(q=>q*exp*4>=raw)*exp;
 const n=series[0].values.length,x=i=>l+(w-l-r)*(n===1?.5:i/(n-1)),y=v=>top+(h-b-top)*(1-v/(unit*4));
 let html=`<svg viewBox="0 0 ${w} ${h}" role="group" aria-label="Monthly trend. Focus a point for details.">`;
 for(let j=0;j<=4;j++){
  const py=y(j*unit);
  html+=`<path d="M${l} ${py}H${w-r}" stroke="var(--line)" stroke-dasharray="${j?'3 4':'none'}"/><text x="${l-8}" y="${py+4}" text-anchor="end">${format(j*unit,true,unit)}</text>`
 }
 series.forEach((s,index)=>{
  const a=s.values.map(z=>z.value),c=index?'var(--blue)':'var(--plot)',d=lines(a,x,y);
  if(!index&&n>1&&a.every(Number.isFinite))html+=`<defs><linearGradient id="wash" x2="0" y2="1"><stop stop-color="var(--plot)" stop-opacity=".17"/><stop offset="1" stop-color="var(--plot)" stop-opacity=".01"/></linearGradient></defs><path d="${d} L${x(n-1)} ${h-b} H${l} Z" fill="url(#wash)"/>`;
  html+=`<path d="${d}" stroke="${c}" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.7" fill="none"/>`;
  a.forEach((v,i)=>{if(Number.isFinite(v))html+=`<circle cx="${x(i)}" cy="${y(v)}" r="${i===n-1?4.5:n<20?3.2:2.1}" stroke="var(--card)" stroke-width="1.6" fill="${c}"/>`})
 });
 // Space labels by their actual pixel distance. Always keep the endpoints.
 const show=new Set([0,n-1]);
 let prev=0;
 for(let i=1;i<n-1;i++){
  if(x(i)-x(prev)>=57 && x(n-1)-x(i)>=57){show.add(i);prev=i}
 }
 let tips=[];
 series[0].values.forEach((v,i)=>{
  if(show.has(i))html+=`<text x="${x(i)}" y="${h-8}" text-anchor="middle">${month(v.t).replace(/ (?:19|20)/,' ’')}</text>`;
  const info=series.map(s=>s.label+' · '+(s.values[i].value==null?'No reading':format(s.values[i].value)));
  tips.push(`<b>${month(v.t)}</b>${info.map(esc).join('<br>')}`);
  const step=(w-l-r)/Math.max(1,n-1);
  html+=`<rect role="img" tabindex="0" data-index="${i}" aria-label="${esc(month(v.t)+' '+info.join(', '))}" x="${Math.max(l-7,x(i)-step/2)}" y="0" height="${h-b+4}" width="${n===1?step:(i===0||i===n-1)?step/2+7:step}" fill="transparent"/>`
 });
 box.innerHTML=html+'</svg><div class="tip" hidden></div>';
 const tip=box.lastElementChild;
 function display(e){const i=e.target.dataset.index;if(i===undefined)return;tip.innerHTML=tips[i];tip.hidden=false;tip.style.left=Math.max(0,Math.min(w-tip.offsetWidth,x(+i)-tip.offsetWidth/2))+'px'}
 box.onpointermove=box.onfocusin=box.onclick=display;box.onpointerleave=box.onfocusout=()=>tip.hidden=true
}
function paintCharts(){
 const el=$('trend');if(!el)return;
 const k=state.page===0?state.metric:state.plot;
 const f=(n,axis,step)=>{
  if(!axis)return k==='rate'?pct(n,4):fmt(n,2);
  if(step<.001&&n>0)return n.toExponential(1)+(k==='rate'?'%':'');
  return k==='rate'?pct(n,step<.01?3:2):n<1000?fmt(n,step<.01?3:step<1?2:step<10?1:0):short(n,1)
 };
 const points=fn=>trend(db,state.t,state.period,t=>fn(t)?.[k]);
 const series=state.page===0?[{label:k==='rate'?'Weighted rate':'Est. declines',values:points(aggregate)}]:[state.a,state.b].filter(Boolean).map(id=>({label:db.banks.get(id),values:points(t=>db.get(t,id))}));
 chart(el,series,f)
}
const range=()=>seg('period',[[6,'6M'],[12,'12M'],[24,'24M']]);
function trendPanel(){
 const bank=state.page===1,k=bank?state.plot:state.metric;
 return `<section class="card"><div class="spread"><h2>${bank?'Bank history':'Technical declines'}</h2>${range()}</div>
 <div class="spread"><div class="legend">${bank?[state.a,state.b].filter(Boolean).map((id,i)=>`<span><i class="dot ${i?'alt':''}"></i>${esc(db.banks.get(id))}</span>`).join(''):`<span><i class="dot"></i>${k==='rate'?'Volume-weighted rate':'Estimated declines'}</span>`}</div>${seg(bank?'plot':'metric',[['rate','Rate'],['count','Count']])}</div>
 <div class="chart" id="trend"></div><small>${bank?'All available readings for the selected banks. Gaps indicate missing observations.':'Each month uses its own eligible banks. Use Drivers for a like-for-like comparison.'}</small></section>`
}
const byId=id=>db.get(state.t,id);
const goBank=r=>btn('bank:'+r.id,esc(r.name),'link');
function insight(s){
 if(!s.count)return '<div class="brief">All selected banks report a zero technical decline rate. Check source precision before interpreting zeros.</div>';
 const rows=current(),m=state.t;
 const high=rows.filter(r=>r.rate>=state.limit);
 const repeating=high.filter(r=>watch(db,m,r.id,state.limit).hit>=3);
 const driver=drivers(db,m,state.min);
 const share=sum(high,r=>r.count)*100/s.count;
 let sentence=high.length+' of '+s.n+(s.n===1?' bank':' banks')+' at or above '+pct(state.limit)+(high.length===1?' accounts':' account')+' for '+pct(share,1)+' of estimated declines.';
 if(s.n===1)sentence='The selected bank is '+(high.length?'at or above ':'below ')+pct(state.limit)+'.';
 if(high.length&&s.n>1)sentence+=' '+repeating.length+' reached that level in at least three of the last six calendar months.';
 const link=driver?btn('page:2','Explain the change '+icon('arrow'),'link'):'';
 return `<section class="brief"><div><h2>Watch threshold</h2><p>${sentence}</p></div>${link}</section>`
}
function overview(){
 if(!current().length)return noRows();
 const a=current().sort((a,b)=>b.count-a.count)[0],b=current().sort((a,b)=>b.rate-a.rate)[0],s=aggregate(state.t);
 return kpis()+`<div class="grid">${trendPanel()}<section class="card priority"><h2>Investigation priorities</h2>
 <div class="spot"><span class="tag">Largest estimated impact</span>${s.count?goBank(a):'<b>No estimated declines</b>'}<div class="spread"><strong>${short(a.count)}</strong><small>${s.count?pct(a.count/s.count*100,1)+' of declines':'Rounded estimate'}</small></div></div>
 <div class="spot second"><span class="tag">Highest reported rate</span>${b.rate?goBank(b):'<b>All rates are zero</b>'}<div class="spread"><strong>${pct(b.rate)}</strong><small>${b.rate?short(b.v)+' attempts':'Reported precision'}</small></div></div></section></div>
 <div id="insight">${insight(s)}</div><section class="card tablecard"><div class="tablehead"><div class="spread"><div><h2>Bank triage</h2><p class="note">${s.n} of ${db.banks.size} banks in scope · Select a bank to compare it.</p></div>${btn('export',icon('down')+'Export CSV')}</div>
 <div class="controls"><div class="search">${icon('search')}<input id="search" aria-label="Search bank names" placeholder="Search banks" type="search" value="${esc(state.q)}"></div>${select('limit','Watch threshold',[.1,.25,.5,1,2].map(n=>[n,'Watch ≥ '+pct(n)]),state.limit,false)}${btn('only',state.only?'Watching only ✓':'Watch only','','aria-pressed="'+state.only+'"')}</div></div>
 <div id="queue"></div></section>`
}
function noRows(){
 return `<div class="card empty"><h2>No banks meet this volume filter</h2><p class="note">Try a lower minimum or another month.</p>${btn('clear','Show all volumes','link')}</div>`
}
function filtered(){
 const s=state.sort,dir=state.asc?1:-1;
 return current().filter(x=>x.name.toLowerCase().includes(state.q.trim().toLowerCase())&&(!state.only||x.rate>=state.limit)).map(r=>{
  const prev=db.get(state.t-1,r.id),w=watch(db,state.t,r.id,state.limit);
  return {...r,change:prev?(r.rate-prev.rate)*100:null,watch:w.hit/w.total,...w}
 }).sort((a,b)=>{
  if(a[s]==null||b[s]==null)return (a[s]==null)-(b[s]==null);
  return dir*(s==='name'?a.name.localeCompare(b.name):a[s]-b[s])||a.name.localeCompare(b.name)
 })
}
const cols=[['name','Bank'],['v','Attempts'],['rate','Tech rate'],['count','Est. declines'],['change','Δ rate (bp)'],['watch','6M watch']];
function queue(){
 const rows=filtered(),max=Math.max(1,...rows.map(r=>r.count));
 $('queue').innerHTML=rows.length?`<div class="scroller" tabindex="0" role="region" aria-label="Bank queue"><table><thead><tr>${cols.map(([k,n])=>`<th scope="col" aria-sort="${k!==state.sort?'none':state.asc?'ascending':'descending'}">${btn('sort:'+k,n+(state.sort===k?state.asc?' ↑':' ↓':' ↕'))}</th>`).join('')}</tr></thead><tbody>
 ${rows.map(r=>`<tr><td>${goBank(r)}</td><td title="${fmt(r.v)}">${short(r.v)}</td><td><span class="pill ${r.rate>=state.limit?'bad':'quiet'}">${pct(r.rate)}</span></td><td><span class="tinybar"><i style="width:${r.count/max*100}%"></i></span>${short(r.count)}</td><td>${r.change==null?'—':delta(r.change,false,'')}</td><td>${r.hit} / ${r.total}</td></tr>`).join('')}</tbody></table></div>
 <div class="strip">${rows.length} shown · Δ vs previous calendar month. Watch counts months at or above ${pct(state.limit)} out of observed months in the last six. Search and watch filters affect this table and its CSV only.</div>`:`<div class="empty">No matching banks. ${btn('clearQueue','Clear table filters','link')}</div>`;
 $('content').querySelector('[data-act="export"]').disabled=!rows.length
}

const bankOptions=()=>current().map(r=>[r.id,r.name]).sort((a,b)=>a[1].localeCompare(b[1]));
const entry=(label,value,foot='')=>`<div class="entry"><div class="spread"><span>${label}</span><b>${value}</b></div>${foot?'<small>'+foot+'</small>':''}</div>`;
function bankDetail(r,i){
 const prior=db.get(state.t-1,r.id),w=watch(db,state.t,r.id,state.limit);
 const lo=r.v*Math.max(0,r.rate-.005)/100,hi=r.v*Math.min(100,r.rate+.005)/100;
 return `<section class="card"><div class="row"><i class="dot ${i?'alt':''}"></i><h2>${esc(r.name)}</h2></div>
 <div class="spread"><b class="value">${pct(r.rate)}</b>${prior?delta((r.rate-prior.rate)*100,false):'No prior month'}</div>
 ${entry('Estimated technical declines',fmt(r.count))}${entry('Attempts',fmt(r.v))}${entry('Approved',pct(r.approved))}${entry('Business declines',pct(r.business))}${entry('Technical per 10,000',fmt(r.rate*100,2))}${entry('Watch ≥ '+pct(state.limit),w.hit+' / '+w.total+' months')}
 <details><summary>How precise is this count?</summary><p>If the rate was rounded to two decimal places, ±0.005 percentage points gives approximately ${fmt(lo)} to ${fmt(hi)} technical declines. This is rounding sensitivity only.</p></details>
 ${btn('model:'+r.id,'Model a reduction '+icon('arrow'),'link')}</section>`
}
function banks(){
 if(!current().length)return noRows();
 const a=byId(state.a),b=byId(state.b);
 return `<section class="card"><div class="pair">${select('a','Primary bank',bankOptions(),state.a)}${select('b','Compare with',[['','No comparison'],...bankOptions().filter(x=>x[0]!==state.a)],state.b)}</div>
 ${b?`<p class="note">${esc(a.name)} vs ${esc(b.name)} in ${month(state.t)} · Rate difference ${signed((a.rate-b.rate)*100)} · Estimated count difference ${signed(a.count-b.count,'',0)}.</p>`:''}</section>
 ${trendPanel()}<div class="${b?'pair':'stack'}">${bankDetail(a,0)}${b?bankDetail(b,1):''}</div>`
}
function change(){
 const d=drivers(db,state.t,state.min);
 if(!d)return `<section class="card empty"><h2>No matched pair for ${month(state.t)}</h2><p class="note">This view requires banks meeting the volume filter in two consecutive months. Missing months are never filled with zeros.</p>${btn('clear','Reset volume filter','link')}</section>`;
 const max=Math.max(.001,...d.items.map(x=>Math.abs(x.net)));
 const effect=(num,lab,info)=>kpi(lab,signed(num),info,'change');
 return `<section class="card"><div class="spread"><h2>${month(state.t-1)} → ${month(state.t)}</h2><span class="pill">${d.items.length} matched banks</span></div>
 <p class="note">Weighted technical decline rate moved from ${pct(d.before.rate,4)} to ${pct(d.after.rate,4)}. Only banks meeting the minimum in both months are included.</p></section>
 <div class="trio">${effect(d.delta,'Matched change','1 basis point (bp) = 0.01 percentage points')}${effect(d.within,'Within-bank rates','Changes in each bank’s technical decline rate')}${effect(d.mix,'Payment mix','Shifts in the share of attempts by bank')}</div>
 <section class="card"><h2>Largest contributions to the change</h2><p class="note">Ranked by absolute contribution. A positive value raises the matched rate. This breakdown does not establish a cause.</p>
 ${d.items.slice(0,6).map(x=>`<div class="entry"><div class="spread">${goBank(x)}${delta(x.net,false,' bp',3)}</div><div class="track"><i style="width:${Math.abs(x.net)/max*100}%;background:var(--${x.net>0?'coral':'plot'})"></i></div></div>`).join('')}
 <details><summary>How the two effects reconcile</summary><p>Within-bank effect = average of the two volume shares × change in rate. Mix effect = average of the two rates × change in share. Summing across banks gives the matched change before rounding.</p></details></section>
 <section class="card tablecard"><div class="tablehead spread"><h2>Matched banks</h2>${btn('driversCSV',icon('down')+'Export CSV')}</div><div class="scroller"><table><thead><tr><th>Bank</th><th>Prior rate</th><th>New rate</th><th>Within (bp)</th><th>Mix (bp)</th><th>Net (bp)</th></tr></thead><tbody>${d.items.map(r=>`<tr><td>${goBank(r)}</td><td>${pct(r.oldRate)}</td><td>${pct(r.newRate)}</td><td>${signed(r.within,'',3)}</td><td>${signed(r.mix,'',3)}</td><td>${delta(r.net,false,'',3)}</td></tr>`).join('')}</tbody></table></div></section>`
}
function planner(){
 if(!current().length)return noRows();
 return `<div class="grid"><section class="card"><h2>Choose a scope</h2><div class="fields">${select('scope','Apply to',[['one','Selected bank'],['all','All eligible banks']],state.scope)}${state.scope==='one'?select('a','Bank',bankOptions(),state.a):'<span class="note">'+current().length+' banks meet the volume threshold.</span>'}</div>
 <label for="reduction" class="spread">Relative reduction <b class="value" id="redValue">${state.reduction}%</b></label><input type="range" min="0" max="100" step="1" id="reduction" value="${state.reduction}">
 <div class="presets">${[0,10,25,50,75,100].map(v=>btn('set:'+v,v+'%')).join('')}</div>
 <div class="box">The model holds attempts constant. A 25% relative reduction changes 0.40% to 0.30%. The avoided counts do not predict successful payments, unique people or recovered revenue.</div></section>
 <section class="card" id="outcome" aria-live="polite"></section></div>
 <section class="card tablecard"><div class="tablehead spread"><h2>Reduction scenarios</h2>${btn('scenarioCSV',icon('down')+'Export CSV')}</div><div class="scroller" id="ladder"></div></section>`
}
const base=()=>state.scope==='one'?byId(state.a):summary(current());
function cases(){
 const r=base();return [...new Set([0,10,25,50,75,100,state.reduction])].sort((a,b)=>a-b).map(p=>({p,...scenario(r,p)}))
}
function scenarioResult(){
 const r=base(),s=scenario(r,state.reduction);
 $('redValue').textContent=state.reduction+'%';
 $('outcome').innerHTML=`<h2>${state.scope==='one'?esc(r.name):'Eligible banks'}</h2><p class="note">${fmt(r.v)} attempts · ${month(state.t)}</p>
 <div class="box inform"><strong class="value">${fmt(s.fewer)}</strong>fewer estimated technical declines</div>
 ${entry('Baseline rate',pct(r.rate,4))}${entry('Modelled rate',pct(s.rate,4))}${entry('Estimated remaining',fmt(s.left))}`;
 $('ladder').innerHTML=`<table><thead><tr><th>Reduction</th><th>Modelled rate</th><th>Est. remaining</th><th>Est. avoided</th></tr></thead><tbody>${cases().map(c=>`<tr class="${c.p===state.reduction?'inform':''}"><td>${c.p}%</td><td>${pct(c.rate,4)}</td><td>${fmt(c.left)}</td><td>${fmt(c.fewer)}</td></tr>`).join('')}</tbody></table>`
}
function methods(){
 const n=db.last-db.first+1,missing=n*db.banks.size-db.size;
 return `<section class="card"><div class="spread"><h2>${origin()}</h2><div class="row">${btn('template',icon('down')+'CSV template')}${mode==='demo'?'':btn('demo','Unload & use demo')}</div></div>
 <p class="note">${month(db.first)} – ${month(db.last)} · ${mode==='demo'?'Simulated observations for practice. No real bank is represented.':'Read only in this tab. Refresh the page to return to the demo.'}</p>
 <div class="fields">${entry('Observed bank-months',fmt(db.size))}${entry('Distinct banks',db.banks.size)}${entry('Unobserved bank-months',fmt(missing))}${entry('Rate-sum flags',db.flags.length)}</div>
 <p>Missing cells are counted against the full bank × calendar month grid. A missing bank may be outside the reported cohort. Rates summing more than 0.02 percentage points away from 100 are flagged. Deviations above 0.05 are rejected.</p>
 ${db.flags.length?'<details><summary>See flagged rows</summary>'+db.flags.slice(0,100).map(([id,t,v])=>entry(esc(db.banks.get(id))+' · '+t,signed(v,' pp',4))).join('')+'<small>Up to 100 flags shown.</small></details>':''}</section>
 <section class="card tablecard"><div class="tablehead spread"><h2>Monthly coverage</h2>${btn('coverage',icon('down')+'Export CSV')}</div><div class="scroller"><table><thead><tr><th>Month</th><th>Banks</th><th>Attempts</th><th>Approved</th><th>Business</th><th>Technical</th><th>Est. technical</th></tr></thead><tbody>
 ${list(n).map(i=>{let t=db.last-i,s=summary(db.all(t));return s?`<tr><td>${btn('time:'+t,month(t),'link')}</td><td>${s.n}</td><td>${fmt(s.v)}</td><td>${pct(s.approved,3)}</td><td>${pct(s.business,3)}</td><td>${pct(s.rate,4)}</td><td>${fmt(s.count)}</td></tr>`:`<tr><td>${month(t)}</td><td colspan="6">No observations</td></tr>`}).join('')}</tbody></table></div><div class="strip">All observed records before dashboard filters. Choose a month to view it with all volumes.</div></section>
 <section class="card prose"><h2>How to interpret the data</h2>
 <p>Use outgoing remitter-bank data only. App, payer and beneficiary views may overlap. Technical declines can involve bank or NPCI systems and network issues. Business declines can include limits or insufficient funds. This analysis cannot identify which party caused a failure.</p>
 <p>Estimated count = attempts × reported rate ÷ 100. The overall rate uses total estimated declines divided by total attempts. Rates are rounded by their publisher. A reported 0.00% does not prove there were no failures. Comparisons use unrounded calculations.</p>
 <p>Overview compares each month’s eligible set. Drivers matches banks in adjacent months. Watch counts use up to six calendar months for each bank, independent of prior volume filters. Thresholds are investigation aids, with no regulatory significance.</p>
 <h3>Historical import and attribution</h3><p>The original V1 file follows the 50 remitter banks listed in November 2026 back to December 2024 where observed. This is a fixed selection, not a national total. Imported data is not checked against the publisher in real time.</p>
 <p>V1 uses NPCI data compiled by Payments Report (payments.report/data), CC BY 4.0 for the compilation. This independent tool recalculates estimates, comparisons and scenarios. The compilation licence does not grant rights to underlying NPCI material. Keep those records and derived exports private unless you have permission. Custom CSV provenance remains the file provider’s responsibility.</p>
 <p>All controls run locally. No tracking, GPS, cookies or uploads. Downloaded reports remain on the device. Independent project, unaffiliated with NPCI, any regulator or any bank. Historical analysis only.</p></section>`
}
function popup(title,html){
 $('dialog').innerHTML=`<div class="spread"><h2 id="dtitle">${title}</h2>${btn('close','Close')}</div>${html}`;
 if(!$('dialog').open)$('dialog').showModal();$('dialog').scrollTop=0
}
function importDialog(){
 popup('Open a local snapshot',`<p>Open your existing <b>OPEN_DASHBOARD.html</b> from V1 or <b>npci_remitter_snapshot.csv</b>. Only data is read from the V1 file. Imported code is never executed.</p>
 <div class="row">${btn('choose',icon('up')+'Choose local file','primary')}${btn('template',icon('down')+'CSV template')}</div>
 <p id="problem" role="alert" class="bad"></p><div class="box">CSV files need seven columns for bank ID, bank name, month, attempts, approval rate, business decline rate and technical decline rate. Use YYYY-MM, whole attempts and percentage points, e.g. 0.27 for 0.27%. Up to 5 MB, 500 banks and 120 calendar months.</div><p class="note">You can also drop one CSV or V1 HTML file here. Use aggregate data you have permission to process. No payment IDs or customer details. Import replaces the active view in memory. Reload to clear it.</p>${mode==='demo'?'':btn('demo','Unload & use demo','link')}`)
}
function guide(){
 popup('Quick guide',`<p><b>1. Pick a dataset.</b> The default demo uses fictional banks. Import a local snapshot to analyse your own records.</p><p><b>2. Prioritise.</b> Compare the largest estimated impact with the highest rate. Select a bank in the queue to inspect its history. A basis point (bp) is 0.01 percentage points.</p><p><b>3. Investigate.</b> Drivers compares the same banks in consecutive months. Scenario models possible reductions at constant volume.</p><p><b>4. Export.</b> Each CSV reflects the scope of its table. Print or save the current view as a PDF from your browser.</p>${btn('import','Import data','primary')} ${btn('page:4','Data & methods')}`)
}
function csvCell(value){
 let s=value==null?'':String(value);
 if(typeof value==='string'&&/^[\s\uFEFF]*[=+\-@]/.test(s))s="'"+s;
 return '"'+s.replaceAll('"','""')+'"'
}
function download(name,records){
 const text=records.map(row=>row.map(csvCell).join(',')).join('\r\n');
 const link=document.createElement('a');link.download='upi-'+name+'.csv';
 link.href=URL.createObjectURL(new Blob(['\uFEFF'+text],{type:'text/csv;charset=utf-8'}));document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(link.href),5000)
}
function exportTable(key){
 const meta=[origin(),mode==='v1'?'NPCI via Payments Report (payments.report), compilation CC BY 4.0 · independent calculations':mode==='demo'?'Simulated':'Local input'];
 const send=(name,fields,values)=>download(name+'-'+mode+'-'+iso(state.t),[['dataset','source',...fields],...values.map(row=>[...meta,...row])]);
 if(key==='template')return download('template',[headers,['sample-1','Example bank','2026-01',1000000,94,5.7,.3]]);
 if(key==='export')return send('queue',[...headers,'estimated_technical','delta_bp','threshold_pct','watch_count','observed_months'],filtered().map(r=>[r.id,r.name,iso(state.t),r.v,r.approved,r.business,r.rate,r.count,r.change,state.limit,r.hit,r.total]));
 if(key==='driversCSV')return send('drivers',['bank_id','bank','previous_month','month','old_rate_pct','new_rate_pct','within_bp','mix_bp','net_bp','minimum_attempts'],drivers(db,state.t,state.min).items.map(r=>[r.id,r.name,iso(state.t-1),iso(state.t),r.oldRate,r.newRate,r.within,r.mix,r.net,state.min]));
 if(key==='coverage')return send('coverage',['month','banks','attempts','approved_pct','business_pct','technical_pct','estimated_technical'],list(db.last-db.first+1).map(i=>{const t=db.first+i,s=summary(db.all(t));return [iso(t),s?.n??0,s?.v,s?.approved,s?.business,s?.rate,s?.count]}));
 if(key==='scenarioCSV'){let r=base();return send('scenario',['month','scope','attempts','minimum_attempts','baseline_rate_pct','reduction_pct','new_rate_pct','estimated_remaining','estimated_avoided'],cases().map(c=>[iso(state.t),r.name||'All eligible banks',r.v,state.min,r.rate,c.p,c.rate,c.left,c.fewer]))}
}
function go(page){state.page=page;draw();window.scrollTo(0,0);$('main').focus({preventScroll:true})}
document.addEventListener('click',e=>{
 const button=e.target.closest('[data-act]');if(!button)return;
 const [key,v]=button.dataset.act.split(':');
 if(['export','template','coverage','driversCSV','scenarioCSV'].includes(key)){exportTable(key);return}
 if(key==='import'){importDialog();return}
 if(key==='choose'){$('file').click();return}
 if($('dialog').open)$('dialog').close();
 switch(key){
 case 'close':return;
 case 'page':go(+v);return;
 case 'guide':guide();return;
 case 'theme':document.documentElement.classList.toggle('dark');header();document.querySelector('[data-act="theme"]').focus({preventScroll:true});return;
 case 'print':window.print();return;
 case 'time':state.t=+v;state.min=0;state.q='';state.only=false;reconcile();go(0);return;
 case 'bank':case 'model':state.a=v;reconcile();state.scope='one';go(key==='bank'?1:3);return;
 case 'sort':state.asc=state.sort===v?!state.asc:v==='name';state.sort=v;queue();document.querySelector('[data-act="sort:'+v+'"]').focus({preventScroll:true});return;
 case 'clear':state.min=0;reconcile();break;
 case 'clearQueue':state.q='';state.only=false;break;
 case 'only':state.only=!state.only;break;
 case 'set':state.reduction=+v;$('reduction').value=v;scenarioResult();return;
 case 'period':state.period=+v;break;
 case 'metric':case 'plot':state[key]=v;break;
 case 'demo':db=synthetic();mode='demo';reset();go(0);return;
 default:return
 }
 draw();
 if(['period','metric','plot','only'].includes(key))document.querySelector('[data-act="'+button.dataset.act+'"]')?.focus({preventScroll:true})
});
document.addEventListener('input',e=>{
 if(e.target.id==='search'){state.q=e.target.value;queue()}
 if(e.target.id==='reduction'){state.reduction=+e.target.value;scenarioResult()}
});
document.addEventListener('change',e=>{
 const {id,value}=e.target;
 switch(id){
 case 'month':state.t=+value;reconcile();break;
 case 'minimum':state.min=+value;reconcile();break;
 case 'limit':state.limit=+value;queue();$('insight').innerHTML=insight(aggregate(state.t));return;
 case 'a':state.a=value;reconcile();break;
 case 'b':state.b=value;state.solo=!value;break;
 case 'scope':state.scope=value;break;
 default:return
 }
 draw();$(id)?.focus({preventScroll:true})
});
$('file').onchange=()=>loadFile($('file').files[0]);
let request=0;
async function loadFile(file){
 if(!file)return;
 const id=++request;
 try{
  if(file.size>5000000)throw Error('Maximum file size is 5 MB.');
  const raw=await file.text(),incoming=readInput(raw);
  if(id!==request||!$('problem')||!$('dialog').open)return;
  db=incoming;mode=raw.trimStart().startsWith('<')?'v1':'csv';reset();$('dialog').close();go(0)
 }catch(e){if(id===request&&$('problem'))$('problem').textContent=e.message+' Existing data is unchanged.'}
 finally{$('file').value=''}
};
$('dialog').addEventListener('close',()=>request++);
document.addEventListener('dragover',e=>{if(e.dataTransfer.types.includes('Files'))e.preventDefault()});
document.addEventListener('drop',e=>{
 if(!e.dataTransfer.files.length)return;
 e.preventDefault();
 importDialog();
 if(e.dataTransfer.files.length!==1){$('problem').textContent='Drop one file at a time.';return}
 loadFile(e.dataTransfer.files[0])
});
let tick;window.addEventListener('resize',()=>{cancelAnimationFrame(tick);tick=requestAnimationFrame(paintCharts)});
reset();draw();

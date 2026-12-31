'use strict';
// Input rates are percentage points. Calendar indices preserve absent months.
const headers=['bank_id','bank','month','volume','approved_pct','business_decline_pct','technical_decline_pct'];
const pad=n=>String(n).padStart(2,'0');
const iso=t=>Math.floor(t/12)+'-'+pad(t%12+1);
const yearMonth=s=>Number(s.slice(0,4))*12+Number(s.slice(5))-1;
const sum=(rows,fn)=>rows.reduce((a,r)=>a+fn(r),0);
const list=n=>Array.from({length:n},(_,i)=>i);

function csv(text){
 const rows=[], error=()=>{throw Error('Check CSV quotes near record '+(rows.length+1)+'.')};
 let row=[],cell='',inQuote=false,closed=false;
 for(let i=0;i<text.length;i++){
  const c=text[i];
  if(inQuote){
   if(c!=='"')cell+=c;
   else if(text[i+1]==='"'){cell+='"';i++}
   else {inQuote=false;closed=true}
  }else if(c===','||c==='\r'||c==='\n'){
   row.push(cell);cell='';closed=false;
   if(row.length>60)throw Error('Too many fields. Use the template headers.');
   if(c!==','){if(row.length>1||row[0].trim())rows.push(row);row=[];if(c==='\r'&&text[i+1]==='\n')i++}
  }else if(closed)error();
  else if(c==='"'){if(cell)error();inQuote=true}
  else cell+=c
 }
 if(inQuote)error();
 if(cell||closed||row.length){row.push(cell);rows.push(row)}
 const cols=(rows.shift()||[]).map(x=>x.trim().toLowerCase());
 const missing=headers.filter(x=>!cols.includes(x));
 if(missing.length)throw Error('Missing columns: '+missing.join(', ')+'. Download the CSV template for the format.');
 if(new Set(cols).size!==cols.length)throw Error('Column names must be unique.');
 return rows.map((row,i)=>{
  if(row.length!==cols.length)throw Error('Record '+(i+2)+' has the wrong number of fields.');
  return headers.map(h=>row[cols.indexOf(h)].trim())
 })
}
function readInput(text){
 if(typeof text!=='string'||text.length>5000000)throw Error('Choose one file under 5 MB.');
 text=text.replace(/^\uFEFF/,'').trim();
 if(!text.startsWith('<'))return dataset(csv(text));
 // Read a single inert JSON payload. Never open or evaluate imported HTML.
 const match=text.match(/<script\s+id="data"\s+type="application\/json"\s*>([\s\S]*?)<\/script>/i);
 if(!match)throw Error('Use the original V1 OPEN_DASHBOARD.html or a snapshot CSV.');
 let obj;try{obj=JSON.parse(match[1])}catch{throw Error('Invalid V1 data. Try the original CSV instead.')}
 return dataset(obj.rows)
}
function dataset(rows){
 if(!Array.isArray(rows)||!rows.length||rows.length>30000)throw Error('Expected 1 to 30,000 bank-month rows.');
 const byTime=new Map(),banks=new Map(),flags=[];
 let first=Infinity,last=-Infinity;
 rows.forEach((a,i)=>{
  const bad=s=>{throw Error('Data row '+(i+1)+': '+s+'.')};
  if(!Array.isArray(a)||a.length<7)bad('incomplete record');
  let [id,name,m,...raw]=a;
  if(typeof id!=='string'||!/^[\w][\w.-]{0,100}$/.test(id))bad('use a short letter or number ID with optional underscores, stops and hyphens');
  if(typeof name!=='string'||!name.trim()||name.length>120||/[<>\u0000-\u001f\u202a-\u202e\u2066-\u2069]/.test(name))bad('invalid bank name');
  name=name.trim();
  if(banks.has(id)&&banks.get(id)!==name)bad('different names for the same ID');
  banks.set(id,name);
  if(typeof m!=='string'||!/^(19|20)\d\d-(0[1-9]|1[0-2])$/.test(m))bad('use YYYY-MM');
  const t=yearMonth(m);first=Math.min(first,t);last=Math.max(last,t);
  if(!byTime.has(t))byTime.set(t,new Map());
  if(byTime.get(t).has(id))bad('duplicate bank-month');
  const [v,approved,business,rate]=raw.slice(0,4).map(x=>{
   if(!['string','number'].includes(typeof x)||!/^(?:\d+(?:\.\d+)?|\.\d+)$/.test(String(x)))bad('use plain numbers, with no commas or percent signs');
   return Number(x)
  });
  if(!Number.isSafeInteger(v)||v<1||v>1e12)bad('attempts must be a positive whole count up to 1 trillion');
  if([approved,business,rate].some(x=>x>100)||Math.abs(approved+business+rate-100)>.0500001)bad('the three percentages must sum to 100 within 0.05 points');
  const diff=approved+business+rate-100;
  if(Math.abs(diff)>.0200001)flags.push([id,m,diff]);
  const row={t,id,name,v,approved,business,rate,count:v*rate/100};
  byTime.get(t).set(id,row)
 });
 if(banks.size>500||last-first>119)throw Error('Use up to 500 banks and 120 calendar months.');
 const months=[...byTime.keys()].sort((a,b)=>a-b);
 const all=t=>[...(byTime.get(t)?.values()||[])];
 const get=(t,id)=>byTime.get(t)?.get(id);
 return {byTime,banks,months,first,last,all,get,flags,size:rows.length}
}
function summary(rows){
 const v=sum(rows,r=>r.v),count=sum(rows,r=>r.count);
 return !v?null:{v,count,rate:100*count/v,approved:sum(rows,r=>r.v*r.approved)/v,business:sum(rows,r=>r.v*r.business)/v,n:rows.length}
}
function drivers(db,t,minimum=0){
 const pairs=db.all(t).map(b=>[db.get(t-1,b.id),b]).filter(([a,b])=>a&&a.v>=minimum&&b.v>=minimum);
 if(!pairs.length)return null;
 const before=summary(pairs.map(p=>p[0])),after=summary(pairs.map(p=>p[1]));
 const items=pairs.map(([a,b])=>{
  let oldShare=a.v/before.v,newShare=b.v/after.v;
  let within=50*(oldShare+newShare)*(b.rate-a.rate);
  let mix=50*(a.rate+b.rate)*(newShare-oldShare);
  return {name:b.name,id:b.id,oldRate:a.rate,newRate:b.rate,within,mix,net:within+mix}
 }).sort((a,b)=>Math.abs(b.net)-Math.abs(a.net));
 return {items,before,after,delta:100*(after.rate-before.rate),within:sum(items,r=>r.within),mix:sum(items,r=>r.mix)}
}
function watch(db,t,id,limit){
 const slice=list(6).map(i=>db.get(t-i,id)).filter(Boolean);
 return {hit:slice.filter(x=>x.rate>=limit).length,total:slice.length}
}
function scenario(row,reduction){
 const rate=row.rate*(1-reduction/100),left=row.v*rate/100;
 return {rate,left,fewer:row.count*reduction/100}
}
function synthetic(){
 // Invented training data. No bank or real transaction is represented.
 let rows=[],baseline=[.33,.38,.31,.37,.41,.35,.49,.40,.36,.33,.28,.44,.42,.35,.39,.32,.29,.34,.48,.39,.31,.36,.51,.28];
 const start=yearMonth('2024-12');
 for(let j=0;j<24;j++)for(let i=0;i<50;i++){
  if(i>44&&j<(i-44)*2)continue;
  let v=Math.round(4600000000*(.67+.016*j)*(1+.08*Math.sin(i+j/2))/Math.pow(i+1,1.02));
  let rate=baseline[j]*(.36+.8*(1+Math.sin(i*7.19+j*.45)))+.01;
  if(i===0)rate=baseline[j]*.87;
  if(i===23)rate=1.21+.35*Math.sin(j*.82);
  if(i===39)rate=j===23?2.14:.23+.06*Math.cos(j);
  if(i===6)rate=j===23?.89:.15+.04*Math.cos(j);
  if(i===18&&j===20)rate=0;
  const td=+rate.toFixed(2),bd=+(5+5*(1+Math.sin(i*2+.11*j))).toFixed(2);
  rows.push(['demo-'+pad(i+1),'Bank '+pad(i+1),iso(start+j),v,+(100-td-bd).toFixed(2),bd,td])
 }
 return dataset(rows)
}

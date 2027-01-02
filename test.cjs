// Run with node --test test.cjs. No packages or network needed.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const read = name => fs.readFileSync(path.join(__dirname,name),'utf8');
const app = read('src/app.js');
const model = read('src/model.js');
const html = read('UPI-Reliability-Lab.html');
const api = vm.runInNewContext(model + '\n' + app.split('function go(page)')[0] + `
({dataset,headers,readInput,summary,drivers,watch,scenario,synthetic,yearMonth,iso,
  csvCell,esc,lines,trend,reset,filtered,insight,delta,bankDetail,change,
  exported(key){
    reset();
    let records;
    download=(name,rows)=>{records=rows};
    exportTable(key);
    return records;
  }
})`);
const {dataset,readInput,summary,drivers,watch,scenario,iso,yearMonth} = api;
const header = api.headers.join(',');
const close = (a,b) => assert.ok(Math.abs(a-b)<1e-8, a+' differs from '+b);
const row = (id='a',m='2026-01',v=10000,r=.5) => [id,'Bank '+id,m,v,90-r,10,r];

test('site contains current sources and no remote runtime dependencies',()=>{
  for(const code of [model,app,read('src/style.css')]) assert.ok(html.includes(code));
  assert.doesNotMatch(html, /<(?:link|script|iframe|img)\b[^>]*\b(?:src|href)=/i);
  assert.doesNotMatch(app, /fetch\(|XMLHttpRequest|WebSocket|localStorage|sendBeacon/);
  assert.match(html,/connect-src 'none'/);
  new vm.Script(html.split('<script>')[1].split('</script>')[0]);
});
test('weighted rates, counts and units',()=>{
  const d=dataset([row('a','2026-02',1000,1),row('b','2026-02',9000,2)]);
  const totals=summary(d.all(d.last));
  close(totals.rate,1.9); close(totals.count,190);
  close(totals.approved,88.1); close(totals.business,10);
  assert.equal(summary([]),null);
});
test('pure mix effect, unmatched bank, and minimum in both months',()=>{
  const d=dataset([row('a','2026-01',90,1),row('b','2026-01',10,2),
    row('a','2026-02',10,1),row('b','2026-02',90,2),row('c','2026-02',500,5)]);
  const x=drivers(d,d.last);
  assert.equal(x.items.length,2); close(x.mix,80); close(x.within,0); close(x.delta,80);
  assert.equal(drivers(d,d.last,11),null);
});
test('rate-only change crosses year boundary',()=>{
  const d=dataset([row('a','2025-12',100,2),row('a','2026-01',100,1)]);
  const x=drivers(d,d.last);
  close(x.delta,-100); close(x.within,-100); close(x.mix,0);
  assert.equal(iso(d.last-1),'2025-12');
});
test('a zero reading, a missing month, and the six-month boundary',()=>{
  const d=dataset([row(),row('a','2026-02',100,0),row('a','2026-07')]);
  const w=watch(d,d.last,'a',.5);
  assert.equal(w.hit,1); assert.equal(w.total,2);
  assert.equal(drivers(d,d.last),null);
  const points=api.trend(d,d.last,6,t=>d.get(t,'a')?.rate);
  assert.equal(points[0].value,0); assert.equal(points[1].value,null);
  assert.equal(api.lines([0,null,3],i=>i,v=>v),'M0.0 0.0M2.0 3.0');
});
test('quoted CSV fields, BOM, extra columns and escaped quotes',()=>{
  const d=readInput('\uFEFF'+header+',info\r\na,"A, ""B""",2026-03,5,90,9,1,ok\r\n');
  assert.equal(d.banks.get('a'),'A, "B"');
});
test('reject malformed CSV, unsafe labels and impossible observations',()=>{
  for(const text of ['a,b,c',header,header+'\na,"abc',header+',bank\n'+row().join(','),
    header+'\na,Bank,2026-12,1,95,5,0,extra']) assert.throws(()=>readInput(text));
  for(const [i,value] of [[0,'a:x'],[1,'<img>'],[1,' '],[2,'2026-13'],[3,0],[3,1.5],
    [3,'1e7'],[4,-1],[4,92],[6,''],[6,101],[6,null]]){
    const r=row();r[i]=value;assert.throws(()=>dataset([r]));
  }
  assert.throws(()=>dataset([row(),row()]),/duplicate/);
  assert.throws(()=>dataset([row(),row('a','2040-01')]),/120 calendar/);
  const b=row('a','2026-02');b[1]='Other';assert.throws(()=>dataset([row(),b]),/different names/);
});
test('rounding tolerance and warnings',()=>{
  const r=row(); r[4]+=0.03;assert.equal(dataset([r]).flags.length,1);
  r[4]+=.03;assert.throws(()=>dataset([r]));
});
test('V1 import accepts inert data with no script execution',()=>{
  const text='<script>throw Error("must never run")</script><script id="data" type="application/json">'+JSON.stringify({rows:[row()]})+'</script>';
  assert.equal(readInput(text).size,1);
  assert.throws(()=>readInput('<html>Missing payload</html>'));
  assert.throws(()=>readInput(text.replace('"rows"','rows')));
});
test('relative reduction at 0%, 25% and 100%',()=>{
  const d=dataset([row('x','2025-10',1000000,.4)]);
  const r=d.get(d.last,'x');
  close(scenario(r,0).left,4000); close(scenario(r,100).left,0);
  close(scenario(r,25).rate,.3); close(scenario(r,25).fewer,1000);
});
test('CSV labels and HTML are escaped, numeric negatives stay numeric',()=>{
  for(const s of [' =1','-1','+2','@name']) assert.equal(api.csvCell(s),'"'+"'"+s+'"');
  assert.equal(api.csvCell(-9),'"-9"'); assert.equal(api.csvCell('a"b'),'"a""b"');
  assert.equal(api.esc('<b>&'),'&lt;b&gt;&amp;');
});
test('five CSV outputs keep consistent column counts and template imports',()=>{
  for(const [key,n] of Object.entries({coverage:24,driversCSV:50,scenarioCSV:6,export:50,template:1})){
    const rows=api.exported(key);
    assert.equal(rows.length,n+1);
    assert.ok(rows.every(r=>r.length===rows[0].length));
    if(key==='template'||key==='export'){
      assert.equal(readInput(rows.map(r=>r.map(api.csvCell).join(',')).join('\n')).size,n);
    }
  }
});
test('demo monthly decomposition reconciles under all volume filters',()=>{
  const db=api.synthetic();
  assert.equal(db.size,1170); assert.equal(db.months.length,24);
  for(const t of db.months)for(const min of [0,1e6,5e7,1e8,5e8,1e9]){
    const d=drivers(db,t,min);if(!d)continue;
    close(d.mix+d.within,d.delta);close(d.items.reduce((a,b)=>a+b.net,0),d.delta);
  }
});
test('threshold summary uses the weighted decline count',()=>{
  api.reset();
  const d=api.synthetic(),rows=d.all(d.last),high=rows.filter(r=>r.rate>=.5);
  const report=api.insight(summary(rows));
  const total=rows.reduce((n,r)=>n+r.v*r.rate,0);
  const share=100*high.reduce((n,r)=>n+r.v*r.rate,0)/total;
  assert.ok(report.includes(high.length+' of 50'));
  assert.ok(report.includes(share.toFixed(1)+'%'));
  const recurring=high.filter(r=>d.months.slice(-6).filter(t=>d.get(t,r.id)?.rate>=.5).length>=3);
  assert.ok(report.includes(recurring.length+' reached'));
});

test('rising declines are adverse while higher approval is favourable',()=>{
  api.reset();
  assert.match(api.delta(1,true),/delta good/);
  assert.match(api.delta(-1,false),/delta good/);
  assert.match(api.delta(1,false),/delta bad/);
  assert.doesNotMatch(api.delta(0),/delta (good|bad)/);
  const d=api.synthetic(), bank=d.get(d.last,'demo-07');
  assert.match(api.bankDetail(bank,0),/delta bad[^>]*>\+78.00 bp/);
  assert.doesNotMatch(api.change(),/delta good[^>]*>\+/);
});

test('file handler accepts a template, recovers from empty scope and preserves data on error',async()=>{
  const nodes=new Map();
  const make=id=>({id,innerHTML:'',addEventListener(){},focus(){},
    querySelector(){return {}},close(){this.open=false},showModal(){this.open=true}});
  const document={
    documentElement:{classList:{contains(){return false}}},
    getElementById(id){
      if(['queue','reduction','trend'].includes(id)&&!nodes.get('content')?.innerHTML.includes('id="'+id+'"'))return null;
      if(!nodes.has(id))nodes.set(id,make(id));
      return nodes.get(id);
    },
    addEventListener(){}
  };
  const window={addEventListener(){},scrollTo(){}};
  const ctx=vm.createContext({document,window});
  const run=s=>vm.runInContext(s,ctx);
  run(model+'\n'+app);
  const upload=async data=>{
    run('importDialog()');
    const input=document.getElementById('file');
    input.files=[{size:data.length,text:async()=>data}];
    await input.onchange();
  };
  await upload(api.exported('template').map(r=>r.map(api.csvCell).join(',')).join('\r\n'));
  assert.equal(run('mode'),'csv');
  assert.match(nodes.get('content').innerHTML,/Example bank/);
  run('state.min=1e9;reconcile();draw()');
  assert.match(nodes.get('content').innerHTML,/No banks meet/);
  run('state.min=0;reconcile();draw()');
  await upload('bad header');
  assert.match(nodes.get('problem').textContent,/unchanged/);
  assert.equal(run('db.size'),1);
  await upload('<script id="data" type="application/json">'+JSON.stringify({rows:[row(),row('a','2026-02')]})+'</script>');
  assert.equal(run('mode'),'v1');
  assert.equal(run('db.size'),2);
  for(let i=0;i<5;i++){
    run('go('+i+')');
    assert.doesNotMatch(nodes.get('content').innerHTML,/NaN|undefined|Infinity/);
  }
});

test('reordered and case-insensitive CSV headers preserve the bank-month values',()=>{
  const csv=' Technical_Decline_Pct , Bank , Volume , Month , Bank_ID , Business_Decline_Pct , Approved_Pct , Extra\r\n'+
    '2.5,"Example, Bank",8000,2026-04,fixture-01,5,92.5,ignored\r\n\r\n';
  const db=readInput(csv), record=db.get(db.last,'fixture-01');
  assert.equal(db.size,1);
  assert.equal(iso(db.last),'2026-04');
  assert.equal(record.name,'Example, Bank');
  assert.equal(record.v,8000);
  close(record.rate,2.5); close(record.approved,92.5); close(record.business,5);
  close(record.count,200);
  assert.throws(()=>readInput(csv.replace(' Extra',' BANK_ID')),/Column names must be unique/);
});

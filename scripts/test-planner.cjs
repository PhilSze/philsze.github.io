'use strict';
const assert=require('node:assert/strict');
const C=require('../js/planner-core.js');
const excel=require('../js/planner-xlsx.js');
const pdf=require('../js/planner-pdf.js');
const close=(a,b)=>assert(Math.abs(a-b)<Math.max(.0000001,Math.abs(a)*1e-10),a+' ≠ '+b);
assert.equal(C.validDate('2026-02-29'),false);
assert.equal(C.shift('2028-02-28',2),'2028-03-01');
assert.equal(C.validNum('cpm',0),false);
assert.equal(C.validNum('net',1.001),false);
const p=C.demo();
const base=C.calculate(p);
assert.equal(base.total.spend,150000);
assert.deepEqual(p.fees,[0,0,0]);
assert.equal(base.total.fees,0);
assert.equal(base.total.gross,150000);
assert.equal(C.week(base,0).spend,19000);
assert.equal(base.period.weeks,6);
assert.equal(C.valid({...p,rows:[]}),false);
assert.equal(C.valid({...p,rows:[{...p.rows[0],end:'2026-01-01'}]}),false);
const small=C.demo();
small.rows=[0,1].map(platform=>({...C.line('2028-02-29','2028-02-29',1000000,500,platform),cpm:5,frequency:2,ctr:1,cvr:2,vtr:10,tags:[true,false,true]}));
small.audience=100000;
small.fixed=150;
small.fees=[1,2,3];
const x=C.calculate(small);
assert.equal(x.total.reach,75000);
assert.equal(x.total.views,20000);
assert.equal(x.total.clicks,2000);
assert.equal(x.total.conversions,40);
assert.equal(x.total.gross,1950);
assert.equal(C.calculate({...small,overlap:100}).total.reach,50000);
assert.equal(C.calculate({...small,overlap:50}).total.reach,62500);
assert.equal(C.week(x,0).spend,1000);
const empty={...small,rows:small.rows.map(r=>({...r,net:0}))};
assert.equal(C.calculate(empty).total.gross,150);
assert.equal(C.calculate(empty).total.reach,0);
const many={...p,rows:Array.from({length:40},(_,i)=>({...p.rows[i%4],start:C.shift('2027-01-04',i*15),end:C.shift('2027-01-04',i*15+10)}))};
let tested=0;
for(let i=0;i<256;i++){
  const plan={...p,overlap:((i*37)%1001)/10,low:10+i%90,high:101+i%245, fixed:i/100,
    rows:p.rows.map((r,j)=>({...r,net:(i*5639+j*555)%76000+i/100,cpm:((i*327+j*35)%15000+10)/1000,
      tags:[i%2===0,j%2===1,i%3===0],start:C.shift(r.start,-i%30),end:C.shift(r.end,i%31)}))};
  let previous=0;
  for(let id=0;id<3;id++){
    const a=C.calculate(plan,id),q=a.total;
    assert(q.reach>=previous&&q.reach<=plan.audience);
    assert(q.reach>=Math.max(...a.rows.map(r=>r.reach))-.00001);
    previous=q.reach;
    close(q.spend+q.fees,q.gross);
    close(q.fees,plan.fixed+q.costs.reduce((x,y)=>x+y,0));
    close(q.spend,Array.from({length:a.period.weeks},(_,j)=>C.week(a,j).spend).reduce((x,y)=>x+y,0));
    for(const r of a.rows){
      assert(r.reach<=r.potential&&r.reach<=plan.audience);
      assert(r.clicks>=r.conversions&&r.imp>=r.views);
    }
    tested++;
  }
}
for(const plan of [p,small,empty,many])for(const en of [true,false]){
  const data=Buffer.from(excel(plan,en));
  assert.equal(data.readUInt32LE(0),0x04034b50);
  assert(data.includes('Scenarios!')&&data.includes('fullCalcOnLoad="1"')&&!data.includes('NaN'));
  const document=Buffer.from(pdf(plan,en)).toString('latin1');
  assert(document.startsWith('%PDF-1.4')&&document.endsWith('%%EOF\n'));
  assert.equal((document.match(/\/Type \/Page /g)||[]).length,2+Math.ceil(plan.rows.length/7)*2);
  assert(!document.includes('NaN'));
}
console.log(tested+' scenarios, 8 workbooks and 8 presentations verified.');

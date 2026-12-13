'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const C=require('../js/funnel-core.js');
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-8*Math.max(1,Math.abs(y)),x+' ≠ '+y);
const fails=(fn,code)=>assert.throws(fn,err=>err.code===code);

assert.equal(C.parseValue('','clicks'),null);
assert.equal(C.parseValue('0','clicks'),0);
assert.equal(C.parseValue('12 345,12 €','spend'),12345.12);
for(const [v,k,code] of [['1,000','clicks','count'],['-1','clicks','number'],['NaN','lpv','number'],['0.5','atc','count'],['12,456','spend','currency'],['1 12','lpv','number'],['1000000000001','spend','limit']])fails(()=>C.parseValue(v,k),code);

const [a,b]=C.readTable('\uFEFFlabel;spend;impressions;clicks;lpv;atc;purchases;revenue\r\n"A; ""test""";100;10000;800;650;150;10;110\r\nB;200;11000;700;680;80;11;132');
assert.equal(a.label,'A; "test"');
const r=C.compare(a,b);
assert.equal(r.parts.length,5);
near(r.rates[0].a,.08);
near(r.left.cpa,10);near(r.left.cvr,.0125);near(r.left.roas,1.1);near(r.left.basket,11);
near(r.parts.reduce((n,p)=>n+p.value,0),r.delta);
assert.equal(C.readTable('Période\tDépenses (€)\tClics lien\tAchats\nAlpha\t20,15\t125\t4')[0].spend,20.15);
assert.equal(C.readTable('name,purchases,spend\n"One, two",0,"1,29"')[0].purchases,0);
for(const [text,code] of [['spend,achats,purchases\n1,1,1','header'],['spend;purchases\n1','columns'],['label;spend;purchases\n"abc;1;2','columns'],['spend,purchases\n,','empty'],['spend,purchases\n1,2.4','count'],['spend,purchases\n'+'1,1\n'.repeat(5001),'size']])fails(()=>C.readTable(text),code);

const missing=C.compare({...a,lpv:null},b);
assert.equal(missing.rates[1].from,'clicks');assert.equal(missing.rates[1].to,'atc');
assert.deepEqual(missing.oneSided,['lpv']);
near(missing.rates[1].a,150/800);
const zero=C.compare(a,{...b,purchases:0,revenue:0});
assert.equal(zero.right.cpa,null);assert.equal(zero.right.roas,0);assert.equal(zero.delta,null);assert.equal(zero.parts.length,0);
assert.equal(C.compare(a,{...b,atc:0}).parts.length,0);
assert.equal(C.compare(a,{...b,spend:0}).parts.length,0);
assert.equal(C.compare(a,{purchases:1,spend:2}).parts.length,0);
assert.equal(C.compare(a,{...a,spend:200}).parts[0].value,10);
const equal=C.compare(a,{...a,impressions:5000});
assert.equal(equal.delta,0);assert.equal(equal.parts.length,5);
near(equal.parts[0].value+equal.parts[1].value,0);
let count=0;
for(let mask=1;mask<16;mask++) for(let i=1;i<=200;i++) {
  const x={...a},y={...b,spend:i/10,purchases:1+i%64};
  C.stages.slice(0,4).forEach((key,j)=>{if(!(mask&(1<<j)))x[key]=null;});
  const f=C.compare(x,y),g=C.compare(y,x);
  assert.ok(f.parts.length>=2);
  near(f.parts.reduce((n,p)=>n+p.value,0),f.delta);
  f.parts.forEach((p,j)=>near(p.value,-g.parts[j].value));
  count++;
}
for(const suffix of ['','-en']){
 const html=fs.readFileSync('funnel'+suffix+'.html','utf8');
 assert.match(html,/connect-src 'none'/);
 assert.doesNotMatch(html,/js\/(tracking|consent)|googletagmanager|google-analytics/);
 for(const key of C.columns)for(const side of ['A','B'])assert.ok(html.includes('id="'+side+'-'+key+'"'));
 assert.ok(fs.readFileSync('media-lab'+suffix+'.html','utf8').includes('href="funnel'+suffix+'.html"'));
}
console.log('Funnel Explorer OK · '+count+' comparisons and reversals · CSV, TSV, zeroes, missing steps, consistency flags, FR/EN');

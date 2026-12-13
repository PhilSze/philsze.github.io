'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const C=require('../js/academy-core.js');
const lessons=require('../data/academy.cjs');
global.window={};
require('../js/campaign-monitor-core.js');
const {parseCsv}=window.PSMonitorCore;
for(const en of [false,true]){
 const data=lessons(en),suffix=en?'-en.html':'.html';
 const course=fs.readFileSync('media-academy'+suffix,'utf8');
 const lab=fs.readFileSync('media-lab'+suffix,'utf8');
 const bench=fs.readFileSync('benchmarks'+suffix,'utf8');
 assert.equal(new Set(data.map(a=>a.id)).size,7);
 assert.deepEqual(data.map(a=>a.answer),[1,2,0,1,2,0,1]);
 assert.deepEqual(data.map(a=>a.id),lessons(!en).map(a=>a.id));
 for(const page of [course,bench]){
  assert.ok(page.includes("connect-src 'none'"));
  assert.doesNotMatch(page,/src="(?:https?:|js\/tracking)/);
  assert.match(page,/js\/theme.js/);
 }
 for(const a of data){
  assert.ok(a.hint&&a.solution&&a.formula&&a.quiz&&a.choices[a.answer]&&a.choices.length===3);
  assert.ok(course.includes('id="'+a.id+'"')&&course.includes(a.title)&&course.includes('media-lab'+suffix+'#'+a.tool));
  assert.ok(lab.includes('id="'+a.tool+'"'));
  assert.ok(a.source.startsWith('https://'));
  const check=(values,i)=>{
    if(i===a.controls.length){
      const out=C.simulate(a.id,values);
      assert.ok(Object.values(out).flat().every(Number.isFinite));
      if(a.id==='brand-lift')assert.ok(out.low>=-25&&out.high<=30&&out.low<out.delta&&out.high>out.delta);
      return;
    }
    const [,min,max,step,v]=a.controls[i];
    assert.ok(v>=min&&v<=max&&step>0);
    for(const n of [min,v,max])check([...values,n],i+1);
  };
  check([],0);
 }
}
assert.deepEqual(C.simulate('cpm',[.75]),{a:600,b:600});
for(let n=5000;n<=45000;n+=1000){
 const d=C.simulate('reach',[n]);
 assert.equal(d.onlyA+d.both+d.onlyB,d.reach);
 assert.equal(d.reach+d.unseen,100000);
 assert.ok(Math.min(...Object.values(d))>=0);
}
assert.equal(C.simulate('reach',[15000]).onlyB,30000);
const small=C.simulate('brand-lift',[36,100]),large=C.simulate('brand-lift',[36,4000]);
assert.ok(small.low<0&&large.low>0&&large.high<small.high);
assert.equal(large.relative,20);
assert.equal(C.simulate('incrementality',[720]).lift,120);
assert.equal(C.simulate('incrementality',[360]).lift,-240);
const start=C.simulate('attribution',[1]),end=C.simulate('attribution',[7]);
assert.equal(end.credited-start.credited,210);
assert.equal(end.extra,start.extra);
assert.deepEqual(C.simulate('auction',[4,15]),{a:.6,b:.48});
assert.equal(C.simulate('fatigue',[1]).delta,0);
assert.ok(C.simulate('fatigue',[6]).delta<0);
assert.equal(C.stats([null,NaN]),null);
assert.deepEqual(C.stats([null,3,1,0,2,Infinity]),{min:0,max:3,median:1.5,q1:.75,q3:2.25,n:4,values:[0,1,2,3]});
assert.equal(C.stats([0,0,0,0]).median,0);
assert.deepEqual(C.parseColumn('0;2,3 %\t1.5\n10 000\r\n',true),[0,2.3,1.5,10000]);
for(const raw of ['12%','3x','.','-1','1,2.3','=1+2','Infinity','1e9'])assert.equal(C.parseNumber(raw,false),null);
assert.throws(()=>C.parseColumn('1\n2\n3',false),/count/);
assert.throws(()=>C.parseColumn('1\n2\n3\n-1',false),/value/);
assert.throws(()=>C.parseColumn('1\n'.repeat(50001),false),/count/);
const demo=C.demo();
assert.equal(demo.length,108);
assert.deepEqual(C.demo(),demo);
assert.equal(Object.keys(C.metrics).length,8);
for(const metric of Object.keys(C.metrics)){
 assert.equal(C.stats(demo.map(d=>d.scores[metric])).n,108);
 assert.equal(C.metricValue({impressions:0,clicks:0,spend:0},metric),null);
}
const header='date;platform;objective;audience;creative;planned_spend;planned_impressions;spend;impressions;video_starts;views_2s;views_100;clicks;conversions;revenue';
const csv=[header,'2026-01-01;A;O;G;V;;;10;1000;500;300;50;20;2;30','2026-01-02;A;O;G;V;10;1000;;;;;;;;'].join('\n');
const [actual,planned]=parseCsv(csv);
assert.deepEqual(Object.keys(C.metrics).map(k=>C.metricValue(actual,k)),[2,30,10,10,10,.5,5,3]);
for(const metric of Object.keys(C.metrics))assert.equal(C.metricValue(planned,metric),null);
assert.throws(()=>parseCsv('a,b,c\n1,2,3'));
console.log('Academy & Benchmarks OK · 2 languages · 7 models · 8 metrics · quartiles and import validation');

// Several rows from one campaign form one observation within each combination.
const benchHead='campaign;platform;objective;optimization;format;placement;spend;impressions;clicks';
const lines=['A;P;O;X;F;L;4;100;10','A;P;O;X;F;L;9;900;0','B;P;O;X;F;L;8;100;2','C;P;O;X;F;L;2;100;3','D;P;O;X;F;L;6;100;4'];
const varied=['P','O','X','F','L'].map(label=>lines[0].replace(';'+label+';',';other;'));
const testCsv=[benchHead,...lines,...varied].join('\n');
const parsed=parseCsv(testCsv,true);
const groups=C.cohorts(parsed,'ctr');
assert.equal(groups.length,6);
assert.equal(groups[0].total,4);
assert.deepEqual(groups[0].summary.values,[1,2,3,4]);
assert.equal(groups[0].summary.median,2.5);
assert.ok(groups.slice(1).every(g=>g.n===1&&!g.summary));
assert.equal(C.cohorts(parsed,'roas')[0].summary,null);
assert.equal(C.cohorts(parseCsv(csv,true),'ctr')[0].total,1);
assert.throws(()=>parseCsv(testCsv));
assert.throws(()=>parseCsv(testCsv.replace(';X;',';;'),true),/label/);
assert.equal(parseCsv(testCsv.replace('optimization','optimisation').replaceAll(';',','),true)[0].optimization,'X');
const blank=fs.readFileSync('downloads/benchmarks.csv','utf8');
assert.throws(()=>parseCsv(blank,true),/empty/);
assert.equal(parseCsv(blank+'A;P;O;;;;12;100;;;;;;;;;\n',true)[0].campaign,'A');
console.log('Campaign aggregation, missing values, 5 grouping dimensions and CSV compatibility OK');

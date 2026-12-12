'use strict';
const assert=require('node:assert/strict');
const S=require('../js/simulator-core.js');
let runs=0;
for(const [id,c] of Object.entries(S.clients)){
  const wins={flat:0,planned:0,baseline:0};
  for(let seed=0;seed<256;seed++){
    const events=S.schedule(seed);
    assert.equal(new Set(events).size,6);
    assert.equal(events.at(-1),'final');
    for(const mode of ['flat','planned','stress']){
      let t=S.initial(),plans=[],results=[];
      for(let i=0;i<6;i++){
        const p=S.draft(c,t);
        assert.equal(S.valid(c,t,{...p,amount:0}),false);
        if(i===0)assert.equal(S.valid(c,t,{...p,audience:2}),false);
        if(mode==='planned'){
          p.boost=[0,1,0,2,0,0][i];
          p.creative=[0,1,2,1,2,1][i];
          if(id==='luma'){
            p.objective=[0,1,1,1,1,0][i];
            p.mix=[30,45,20,5];
          }else if(id==='vesper'){
            p.objective=2;p.audience=1;p.mix=[40,20,0,40];
          }else{
            p.objective=[0,0,2,2,2,2][i];
            p.audience=i<2?0:1;
            p.mix=i<2?[25,25,25,25]:[40,10,0,50];
          }
        }
        if(mode==='stress'){
          p.amount=S.limits(c,t)[(seed+i)%2?'max':'min'];
          p.mix=S.distribute(p.mix,seed%4,100);
          p.audience=i?2:0;
        }
        const pre=S.simulate(c,seed,t,p,true);
        const r=S.simulate(c,seed,t,p);
        for(const x of [pre,r]){
          const a=x.total;
          assert(a.reach>=t.reach&&a.reach<=c.audience&&a.views<=a.imp&&a.sales<=a.visits&&a.visits<=a.clicks);
          assert(a.spent<=c.budget&&a.spent>t.spent);
          if(p.audience===2){assert.equal(t.reach,a.reach);assert(x.delta.imp<=6*t.pool);}
          assert(Math.abs(x.rows.reduce((x,k)=>x+k.spent,0)-p.amount)<1e-6);
          for(const row of x.rows)assert(Object.values(row).every(Number.isFinite));
          if(i>0&&t.used.length)assert(!S.valid(c,t,{...p,boost:t.used[0]}));
        }
        t=r.total;plans.push(p);results.push(r);
      }
      assert.equal(t.spent,c.budget);
      assert.deepEqual(S.replay(c,seed,JSON.parse(JSON.stringify(plans))),results);
      if(S.score(c,t).won&&mode!=='stress')wins[mode]++;
      runs++;
    }
    wins.baseline+=Number(S.score(c,S.baseline(c,seed).at(-1).total).won);
  }
  console.log(id,wins);
  assert(wins.planned>0&&wins.flat===0);
}
for(const mix of [[100,0,0,0],[1,1,1,97],[21,52,13,14]]){
  for(let i=0;i<4;i++)for(let v=0;v<=100;v++){
    const a=S.distribute(mix,i,v);
    assert(a.every(x=>Number.isInteger(x)&&x>=0));assert.equal(a[i],v);assert.equal(a.reduce((a,b)=>a+b),100);
  }
}
console.log(runs,'simulations complete');

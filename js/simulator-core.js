/* Campaign Simulator. All companies, costs and response curves are fictional.
   A seed and a list of decisions reproduce a game without network access. */
(function (root, build) {
  'use strict';
  const api = build();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Campaign = api;
})(this, function () {
  'use strict';
  const weeks = 6;
  const clients = {
    luma:   { name: 'Luma',   budget: 150000, audience: 10000000, price: 18, goals: {coverage:65, views:4200000}, fit:[1,1.12,1.1,.78] },
    vesper: { name: 'Vesper', budget: 90000,  audience: 6500000, price:119, goals: {sales:3000, visits:145000}, fit:[1.12,1,.76,1.04] },
    alta:   { name: 'Alta',   budget: 120000, audience: 7500000, price:169, goals: {roas:4.4, coverage:58}, fit:[1.03,.86,.72,1.27] }
  };
  // CPM, platform penetration, six-second view rate, click rate, purchase rate per visit.
  const channels = [
    {name:'Meta',      cpm:5.6, cap:.73, view:.117, ctr:.0096, cvr:.0115},
    {name:'TikTok',    cpm:4.7, cap:.58, view:.161, ctr:.0082, cvr:.0084},
    {name:'Snapchat',  cpm:3.8, cap:.41, view:.088, ctr:.0067, cvr:.0064},
    {name:'Pinterest', cpm:5.1, cap:.35, view:.106, ctr:.0108, cvr:.0102}
  ];
  // Factors: CPM, net reach, views, clicks, conversion.
  const objectives = [[.82,1,.73,.68,.59],[1.04,.78,1.65,.91,.72],[1.32,.52,.76,1.49,1.74]];
  const audiences = [[1,1,1,1,1],[1.15,.74,1.06,1.17,1.2],[1.27,0,.92,1.38,1.62]];
  const creatives = [[.95,1.05,.72,.83,.88],[1,1,1.35,.96,.98],[1.06,.96,1.03,1.17,1.12]];
  // A format can perform differently across platforms even at the same spend.
  const affinity = [[1,.92,1.19,.9],[1.04,.93,.87,1.18],[.96,1.24,1,.9]];
  const sum = (arr,key) => arr.reduce((n,r)=>n+r[key],0);
  const clamp = (x,lo,hi) => Math.min(hi,Math.max(lo,x));
  const divide=(a,b)=>b?a/b:0;
  function rng(n) {
    return function () {
      n=(Math.imul(n,1664525)+1013904223)>>>0;
      return n / 4294967296;
    };
  }
  function schedule(seed) {
    const rand=rng(seed);
    const pool=['auction','snap','trend','intent','slow','spotlight','cost','fatigue'];
    const events=['launch'];
    while(events.length<5)events.push(pool.splice(Math.floor(rand()*pool.length),1)[0]);
    return events.concat('final');
  }
  function initial(){
    return {spent:0,imp:0,reach:0,coverage:0,views:0,visits:0,sales:0,clicks:0,revenue:0,roas:0,
      pool:0, pressure:[0,0,0,0],uses:[0,0,0],used:[],week:0};
  }
  function limits(c,t) {
    const rest=c.budget-t.spent;
    const avg=Math.round(rest/(weeks-t.week));
    const last=t.week===weeks-1;
    return {avg,rest,min:last?rest:Math.round(avg*.5),max:last?rest:Math.round(avg*1.5)};
  }
  function draft(c,t,previous) {
    const {avg}=limits(c,t);
    return {amount:avg,mix:previous?[...previous.mix]:[40,30,20,10],objective:previous?.objective??0,
      audience:previous?.audience??0,creative:previous?.creative??0,boost:0};
  }
  function valid(c,t,p) {
    if(!p||t.week>=weeks)return false;
    const {min,max}=limits(c,t);
    return Number.isInteger(p.amount)&&p.amount>=min&&p.amount<=max&&
      Array.isArray(p.mix)&&p.mix.length===4&&p.mix.every(x=>Number.isInteger(x)&&x>=0)&&
      p.mix.reduce((a,b)=>a+b,0)===100&&[p.objective,p.audience,p.creative,p.boost].every(v=>[0,1,2].includes(v))&&
      !(p.audience===2&&!t.pool)&&!t.used.includes(p.boost);
  }
  // Largest-remainder allocation keeps every slider change at a total of 100%.
  function distribute(mix,index,value) {
    const others=mix.map((_,i)=>i).filter(i=>i!==index);
    const rest=100-mix[index];
    const raw=others.map(i=>(100-value)*(rest?mix[i]/rest:1/3));
    const out=mix.slice();out[index]=value;
    others.forEach((i,j)=>out[i]=Math.floor(raw[j]));
    const needed=100-out.reduce((n,x)=>n+x,0);
    const order=[0,1,2].sort((a,b)=>(raw[b]%1)-(raw[a]%1));
    for(let i=0;i<needed;i++)out[others[order[i]]]++;
    return out;
  }
  function wear(t,plan,event) {
    return Math.max(.54,1-Math.max(0,t.uses[plan.creative]-1)*.16-(event==='fatigue'&&t.uses[plan.creative]? .2:0));
  }
  function simulate(c,seed,t,p,forecast=false) {
    if(!valid(c,t,p))throw Error('Invalid campaign decision');
    const event=schedule(seed)[t.week];
    const rand=rng((seed^Math.imul(t.week+1,0x9e3779b9))>>>0);
    const noise=()=>forecast?1:.91+rand()*.18;
    const factor=i=>objectives[p.objective][i]*audiences[p.audience][i]*creatives[p.creative][i];
    const freshness=wear(t,p,event);
    const pressure=t.pressure.slice();
    const rows=channels.map((ch,i)=>{
      const spent=p.amount*p.mix[i]/100;
      const fit=c.fit[i]*affinity[p.creative][i];
      const auction=event==='auction'&&i===0?1.35:event==='snap'&&i===2 ? .72 : event==='cost'?1.2:1;
      const base=ch.cpm*factor(0)*auction*(p.boost===1 ? .85 : 1)*noise();
      // Competing for narrow audiences raises marginal costs.
      const saturation=1+.22*Math.max(0,p.mix[i]/100-.45)**1.25;
      const poolCost=p.audience===2?Math.max(1,p.amount*1000/(6*t.pool*base)):1;
      const cpm=base*saturation*poolCost;
      const imp=Math.floor(spent*1000/cpm);
      pressure[i]+=imp*factor(1)*.61/(c.audience*ch.cap);
      const video=event==='trend'&&i===1?1.5:1;
      const intent=event==='intent'&&i===3?1.45:1;
      const creator=event==='spotlight'&&p.creative===2?1.3:1;
      const viewRate=ch.view*factor(2)*fit*freshness*video*creator*(p.boost===2?1.4:1)*noise();
      const ctr=ch.ctr*factor(3)*fit*freshness*creator*(p.boost===2?1.15:1)*noise();
      const views=Math.round(imp*Math.min(.94,viewRate));
      const clicks=Math.round(imp*Math.min(.5,ctr));
      const visits=Math.round(clicks*(event==='slow' ? .6 : .82));
      const cvr=ch.cvr*factor(4)*intent*(event==='final'?1.25:1)*noise();
      const sales=Math.round(visits*Math.min(.5,cvr));
      return {spent,cpm,imp,views,clicks,visits,sales,revenue:sales*c.price};
    });
    const uncovered=channels.reduce((n,ch,i)=>n*(1-ch.cap*(1-Math.exp(-pressure[i]))),1);
    const reach=Math.round(c.audience*(1-uncovered));
    const delta={spent:p.amount,reach:reach-t.reach};
    const total={...t,pressure,uses:t.uses.slice(),used:t.used.slice(),week:t.week+1};
    for(const key of ['imp','views','clicks','visits','sales','revenue'])delta[key]=sum(rows,key);
    for(const key of Object.keys(delta))total[key]+=delta[key];
    total.uses[p.creative]++;
    if(p.boost)total.used.push(p.boost);
    for(const bucket of [delta,total]){
      bucket.coverage=bucket.reach/c.audience*100;
      bucket.roas=divide(bucket.revenue,bucket.spent);
      bucket.cpm=divide(bucket.spent*1000,bucket.imp);
      bucket.cpa=divide(bucket.spent,bucket.sales);
    }
    total.pool=Math.min(reach,Math.round(t.pool*.78+(p.audience===2?0:delta.views*.5+delta.visits*.6)));
    total.frequency=divide(total.imp,reach);
    return {total,rows,delta,event,freshness,plan:p};
  }
  function replay(c,seed,plans) {
    let t=initial();
    return plans.map(plan=>{const r=simulate(c,seed,t,plan);t=r.total;return r;});
  }
  function score(c,t) {
    const ratios=Object.entries(c.goals).map(([k,v])=>t[k]/v);
    const won=ratios.every(x=>x>=1)&&t.week===weeks;
    const points=ratios.reduce((s,x)=>s+Math.min(1,x)*50,0);
    return {won,points:won?100:Math.min(99,Math.round(points))};
  }
  function baseline(c,seed) {
    // A fixed comparison plan with no privileged knowledge of weekly events.
    const plans=Array.from({length:weeks},(_,i)=>({
      amount:c.budget/weeks,mix:[40,30,20,10],objective:i<2?0:i<4?1:2,
      audience:0,creative:[0,1,2,0,1,2][i],boost:0
    }));
    return replay(c,seed,plans);
  }
  return {weeks,clients,channels,initial,limits,draft,valid,schedule,distribute,wear,simulate,replay,score,baseline};
});

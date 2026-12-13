/* Teaching models only. No platform prices or third-party calls. */
(function(root,make){
  if(typeof module==='object'&&module.exports)module.exports=make();
  else root.AcademyCore=make();
})(this,function(){
  'use strict';
  function simulate(id,[v,n]){
    switch(id){
      case 'cpm':return {a:600,b:Math.round(800*v)};
      case 'reach':return {onlyA:60000-v,both:v,onlyB:45000-v,unseen:v-5000,reach:105000-v};
      case 'brand-lift':{
        const test=v/100,delta=v-30,se=Math.sqrt((.3*.7+test*(1-test))/n)*100;
        return {delta,relative:delta/.3,low:delta-1.96*se,high:delta+1.96*se};
      }
      case 'incrementality':return {a:600,b:v,lift:v-600,relative:(v-600)/6};
      case 'attribution':return {credited:[180,240,290,330,355,375,390][v-1],extra:100};
      case 'auction':return {a:v*n/100,b:.48};
      case 'fatigue':{
        const ctr=[1.6,1.52,1.44,1.13,.97,.86],frequency=[1.4,2.1,2.9,3.3,4.2,5.1];
        return {ctr,frequency,delta:ctr[v-1]-ctr[0]};
      }
      default:throw Error('Unknown lesson');
    }
  }
  function quantile(sorted,q){
    const pos=(sorted.length-1)*q,lo=Math.floor(pos),hi=Math.ceil(pos);
    return sorted[lo]+(pos-lo)*(sorted[hi]-sorted[lo]);
  }
  function stats(list){
    const values=list.filter(Number.isFinite).sort((a,b)=>a-b);
    if(!values.length)return null;
    return {n:values.length,min:values[0],q1:quantile(values,.25),median:quantile(values,.5),
      q3:quantile(values,.75),max:values.at(-1),values};
  }
  const metrics={
    ctr:['clicks','impressions',100],hook:['views_2s','impressions',100],completion:['views_100','video_starts',100],
    cvr:['conversions','clicks',100],cpm:['spend','impressions',1000],cpc:['spend','clicks',1],
    cpa:['spend','conversions',1],roas:['revenue','spend',1]
  };
  function metricValue(row,key){
    const [a,b,m]=metrics[key];
    return Number.isFinite(row[a])&&Number.isFinite(row[b])&&row[b]>0?row[a]*m/row[b]:null;
  }
  function parseNumber(raw,percent){
    const str=raw.trim().replace(/[\u00a0\u202f ]/g,'').replace(',','.');
    if(!/^(?:\d+(\.\d+)?|\.\d+)%?$/.test(str)||(!percent&&str.endsWith('%')))return null;
    const value=Number.parseFloat(str);
    return value<=1e12?value:null;
  }
  function parseColumn(raw,percent){
    const cells=raw.split(/[\n\r;\t]/).map(s=>s.trim()).filter(Boolean);
    if(cells.length<4||cells.length>50000)throw Error('count');
    return cells.map((v,i)=>{
      const x=parseNumber(v,percent);
      if(x===null)throw Object.assign(Error('value'),{row:i+1});
      return x;
    });
  }
  // A cohort is always derived from labels in the file, never from ad names.
  const dimensions=['platform','objective','optimization','format','placement'];
  function cohorts(rows,key){
    const byGroup=new Map(),[a,b,m]=metrics[key];
    for(const row of rows){
      const labels=dimensions.map(k=>row[k]||'');
      const id=JSON.stringify(labels);
      if(!byGroup.has(id))byGroup.set(id,{id,labels,units:new Map()});
      const g=byGroup.get(id),unit=row.campaign||row;
      if(!g.units.has(unit))g.units.set(unit,{x:0,y:0,valid:true});
      const u=g.units.get(unit);
      if(!Number.isFinite(row[a])||!Number.isFinite(row[b]))u.valid=false;
      else{u.x+=row[a];u.y+=row[b];}
    }
    return [...byGroup.values()].map(({id,labels,units})=>{
      const values=[...units.values()].map(u=>u.valid&&u.y>0?u.x*m/u.y:null);
      const summary=stats(values);
      return {id,labels,total:units.size,n:summary?.n||0,summary:summary?.n>=4?summary:null};
    }).sort((a,b)=>b.n-a.n||a.id.localeCompare(b.id));
  }

  // Anonymous teaching indices with no implied taxonomy.
  // An index of 100 is the hypothetical target for a given observation.
  function demo(){
    let seed=217;
    function draw(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
    return Array.from({length:108},()=>{
      const scores=Object.fromEntries(Object.keys(metrics).map(k=>[k,Math.round(100+36*(draw()+draw()+draw()-1.5))]));
      return {scores};
    });
  }
  return {simulate,stats,metrics,dimensions,cohorts,metricValue,parseNumber,parseColumn,demo};
});

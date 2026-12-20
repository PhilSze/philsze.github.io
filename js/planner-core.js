/* Independent of the DOM. Rates are entered in percentage points, amounts in EUR. */
(function(root,build){
  const api=build();
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.MediaPlan=api;
})(this,function(){
  'use strict';
  const platforms=['Meta','TikTok','Snapchat','Pinterest','LinkedIn','YouTube','Reddit','X'];
  const colors=['#4877e6','#17a695','#edb636','#eb705c','#8363d4','#cc477c','#e47724','#718994'];
  const tags=[0,1,2];
  const day=86400000;
  const iso=n=>new Date(n*day).toISOString().slice(0,10);
  const numberOfDay=s=>Date.parse(s+'T00:00:00Z')/day;
  const shift=(s,n)=>iso(numberOfDay(s)+n);
  const validDate=s=>typeof s==='string'&&/^(19[5-9]\d|20\d\d)-\d\d-\d\d$/.test(s)&&
    Number.isInteger(numberOfDay(s))&&shift(s,0)===s;
  const money=n=>Math.round((n+Number.EPSILON*n)*100)/100;
  const sum=(rows,k)=>rows.reduce((v,r)=>v+r[k],0);
  const div=(n,d)=>d?n/d:0;
  const maxRows=150;
  let extra;
  const validExtra=r=>(extra ||= window.PlanInsights(window.MediaPlan,false)).valid(r);
  const limits={
    audience:[1,1000000000,1],overlap:[0,100,0.1],low:[1,100,.1],high:[100,500,.1],
    fixed:[0,10000000,.01],fee:[0,100,.001],
    net:[0,100000000,.01],cpm:[.01,10000,.001],frequency:[1,1000,.01],
    vtr:[0,100,.001],ctr:[0,100,.001],cvr:[0,100,.001],potential:[1,1000000000,1]
  };
  function validNum(k,v){
    const [min,max,step]=limits[k];
    return Number.isFinite(v)&&v>=min&&v<=max&&Math.abs(v-Math.round(v/step)*step)<1e-7;
  }
  function validRow(r){
    return r&&(typeof window==='undefined'||!window.PlanInsights||validExtra(r))&&Number.isInteger(r.platform)&&!!platforms[r.platform]&&[0,1,2,3].includes(r.objective)&&
      ['net','cpm','frequency','vtr','ctr','cvr','potential'].every(k=>validNum(k,r[k]))&&
      validDate(r.start)&&validDate(r.end)&&r.end>=r.start&&Array.isArray(r.tags)&&r.tags.length===3&&
      r.tags.every(x=>typeof x==='boolean');
  }
  function valid(p){
    return p&&[0,1,2].includes(p.active)&&['name','target','goal'].every((k,i)=>typeof p[k]==='string'&&p[k].trim()&&p[k].length<=[70,90,160][i])&&
      ['audience','overlap','low','high','fixed'].every(k=>validNum(k,p[k]))&&
      Array.isArray(p.fees)&&p.fees.length===3&&p.fees.every(v=>validNum('fee',v))&&
      Array.isArray(p.rows)&&p.rows.length>=1&&p.rows.length<=maxRows&&p.rows.every(validRow);
  }
  function line(start,end,potential,net=10000,platform=0,objective=0){
    return {start,end,potential,net,platform,objective,cpm:5,frequency:4,vtr:15,ctr:.8,cvr:1.5,tags:[true,true,true]};
  }
  function demo(en=false){
    const start='2027-01-04';
    const make=(platform,objective,net,a,b,potential,cpm,frequency,vtr,ctr,cvr)=>
      ({...line(shift(start,a),shift(start,b),potential,net,platform,objective),cpm,frequency,vtr,ctr,cvr});
    return {
      name:en?'Luma · National launch':'Luma · Lancement national',
      target:en?'France · Ages 18–34':'France · 18–34 ans',
      goal:en?'Reach 70% of the audience in six weeks and drive 4 million six-second views.':
        'Toucher 70 % de la cible en six semaines et générer 4 millions de vues à 6 secondes.',
      audience:10000000,overlap:0,low:80,high:120,active:1,fixed:0,fees:[0,0,0],
      rows:[
        make(0,0,60000,0,41,7400000,3.8,4,9,.55,1.1),
        make(1,1,45000,7,34,6100000,5.1,3.5,26,.85,1.4),
        make(2,0,27000,0,20,3900000,3.1,4,11,.6,.9),
        make(3,2,18000,21,41,3200000,4.6,3,13,1.3,1.8)
      ].map((r,i)=>({...r,wave:i<2?'A':'B',placement:['Feed','In-Feed','Stories','Home'][i],
        segment:i===3?'Retargeting':'Prospecting',buy:i===0?'R&F':'Auction',format:i===3?'Video Pin':'Video',
        hook:[25,42,30,28][i],long:[4,9,5,6][i],complete:[3,7,4,4][i],landing:76,basket:8,quality:65,value:80,weekly:3
        }))
    };
  }
  function period(p){
    const starts=p.rows.map(r=>numberOfDay(r.start)),ends=p.rows.map(r=>numberOfDay(r.end));
    const a=Math.min(...starts),b=Math.max(...ends);
    return {a,b,start:iso(a),end:iso(b),days:b-a+1,weeks:Math.ceil((b-a+1)/7)};
  }
  function calculate(p,index=p.active){
    if(!valid(p)||![0,1,2].includes(index))throw Error('Invalid media plan');
    const scale=[p.low,100,p.high][index]/100;
    const rows=p.rows.map(r=>{
      const spend=money(r.net*scale),imp=1000*spend/r.cpm;
      const costs=p.fees.map((v,i)=>r.tags[i]?money(v*imp/1000):0);
      const fees=money(costs.reduce((x,y)=>x+y,0)),gross=money(spend+fees);
      const reach=Math.min(p.audience,r.potential,imp/r.frequency);
      const clicks=imp*r.ctr/100,views=imp*r.vtr/100,conversions=clicks*r.cvr/100;
      const days=numberOfDay(r.end)-numberOfDay(r.start)+1;
      return {...r,spend,imp,costs,fees,gross,reach,clicks,views,conversions,days,
        daily:spend/days,actual:div(imp,reach),capped:imp/r.frequency>reach};
    });
    const total={};
    for(const k of ['spend','fees','gross'])total[k]=money(sum(rows,k));
    for(const k of ['imp','views','clicks','conversions'])total[k]=sum(rows,k);
    total.costs=tags.map((_,i)=>money(rows.reduce((v,r)=>v+r.costs[i],0)));
    total.fees=money(total.fees+p.fixed);
    total.gross=money(total.gross+p.fixed);
    const largest=Math.max(...rows.map(r=>r.reach));
    const independent=rows.reduce((union,r)=>union+r.reach*(1-union/p.audience),0);
    total.reach=independent-(independent-largest)*p.overlap/100;
    total.coverage=total.reach/p.audience*100;
    total.frequency=div(total.imp,total.reach);
    total.cpm=div(total.spend*1000,total.imp);
    total.cpa=div(total.spend,total.conversions);
    return {index,scale,rows,total,period:period(p)};
  }
  // Inclusive UTC dates. Keep partial-week pacing unrounded until display.
  function week(plan,i){
    const {period,rows}=plan;
    const a=period.a+7*i,b=Math.min(a+6,period.b);
    const flights=rows.map(r=>{
      const days=Math.max(0,Math.min(numberOfDay(r.end),b)-Math.max(numberOfDay(r.start),a)+1);
      return {days,spend:days*r.daily};
    });
    return {start:iso(a),end:iso(b),flights,spend:sum(flights,'spend')};
  }
  function dictionary(en){
    const t=(fr,eng)=>en?eng:fr,locale=t('fr-FR','en-IE');
    const num=(v,d=0)=>v.toLocaleString(locale,{maximumFractionDigits:d});
    const cash=(v,d=2)=>en?'€'+num(v,d):num(v,d)+' €';
    const pct=(v,d=1)=>num(v,d)+t(' %','%');
    const date=(s,year=true)=>new Date(s+'T00:00:00Z').toLocaleDateString(locale,{day:'numeric',month:'short',year:year?'numeric':undefined,timeZone:'UTC'});
    const period=(a,b)=>date(a,a.slice(0,4)!==b.slice(0,4))+' – '+date(b);
    const scenarios=t(['Réduit','Référence','Renforcé'],['Lean','Base','Expanded']);
    const objectives=t(['Couverture','Vues vidéo','Trafic','Conversions'],['Reach','Video views','Traffic','Conversions']);
    const labels={charges:tags.map(i=>t('Frais ','Fee ')+'ABC'[i]),imp:'Impressions',views:t('Vues à 6 s','6s views'),clicks:t('Clics','Clicks'),conversions:'Conversions',
      spend:t('Net média','Net media'),gross:t('Total HT','Total excl. tax'),fees:t('Frais techniques','Technical fees'),
      reach:t('Couverture dédupliquée','Unique reach'),coverage:t('Taux de couverture','Reach rate'),frequency:t('Fréquence','Frequency'),
      cpa:t('Coût par conversion','Cost per conversion'),cpm:'CPM',potential:t('Potentiel','Potential'),platform:t('Plateforme','Platform'),
      objective:t('Objectif','Objective'),fixed:t('Frais fixes','Fixed fees'),target:t('Cible','Target'),audience:t('Taille de la cible','Audience size'),
      start:t('Début','Start'),end:t('Fin','End'),scenario:t('Scénario','Scenario'),days:t('Jours','Days'),daily:t('Net par jour','Daily net')};
    return {t,num,cash,pct,date,period,scenarios,objectives,labels};
  }
  return {platforms,colors,tags,limits,maxRows,validDate,validRow,validNum,valid,line,demo,period,calculate,week,dictionary,shift,iso,numberOfDay,money};
});


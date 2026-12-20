/* Extended plan fields and reporting. Missing observations stay null, including in totals. */
window.PlanInsights = function(C,en){
  const {t,objectives,labels:L}=C.dictionary(en);
  const dims={wave:t('Vague','Flight'),segment:'Audience',placement:'Placement',format:'Format',buy:t('Achat','Buying'),optim:t('Optimisation','Optimization'),asset:t('Création','Creative'),event:t('Événement de conversion','Conversion event')};
  const rates={hook:'Hook 2 s',long:'VTR 15 s',complete:'VTR 100%',landing:t('LPV / clics','LPV / clicks'),basket:'ATC / LPV',quality:t('Impressions qualifiées','Quality impressions')};
  const counts={spend:L.spend,imp:L.imp,reach:'Reach',two:'2 s',views:'6 s',fifteen:'15 s',full:'100%',clicks:L.clicks,lpv:'LPV',atc:'ATC',conversions:'Conversions',sales:t('CA','Revenue'),good:t('Impr. qualifiées','Quality impr.')};
  const specs={
    cpm:['CPM','spend','imp',1000],freq:[L.frequency,'imp','reach'],coverage:[L.coverage,'reach','potential',100],
    hook:['Hook 2 s','two','imp',100],vtr:['VTR 6 s','views','imp',100],long:['VTR 15 s','fifteen','imp',100],complete:['VTR 100%','full','imp',100],
    cp2:['CPV 2 s','spend','two'],cp6:['CPV 6 s','spend','views'],cp15:['CPV 15 s','spend','fifteen'],cpcv:['CPCV','spend','full'],
    ctr:['CTR','clicks','imp',100],cpc:['CPC','spend','clicks'],landing:['LPV / clic','lpv','clicks',100],cplpv:['CPLPV','spend','lpv'],
    basket:['ATC / LPV','atc','lpv',100],cpatc:['CPATC','spend','atc'],cvr:['CVR','conversions','clicks',100],
    cpa:['CPA / CPL','spend','conversions'],roas:['ROAS','sales','spend'],quality:[rates.quality,'good','imp',100],qcpm:['qCPM','spend','good',1000]
  };
  const labels={...counts,...Object.fromEntries(Object.entries(specs).map(([k,v])=>[k,v[0]]))};
  const sets={
    [t('Diffusion','Delivery')]:['spend','imp','cpm','reach','coverage','freq','good','quality','qcpm'],
    [t('Vidéo','Video')]:['spend','two','hook','cp2','views','vtr','cp6','fifteen','long','cp15','full','complete','cpcv'],
    [t('Trafic','Traffic')]:['spend','clicks','ctr','cpc','lpv','landing','cplpv','atc','basket','cpatc'],
    [t('Performance','Performance')]:['spend','clicks','conversions','cvr','cpa','sales','roas']
  };
  function forecast(r){
    const by=(v,k)=>v==null||r[k]==null?null:v*r[k]/100;
    const lpv=by(r.clicks,'landing');
    return {...r,two:by(r.imp,'hook'),fifteen:by(r.imp,'long'),full:by(r.imp,'complete'),lpv,atc:by(lpv,'basket'),good:by(r.imp,'quality'),sales:r.value==null?null:r.value*r.conversions};
  }
  function aggregate(rows){
    const x={};
    for(const k of [...Object.keys(counts),'potential']){
      x[k]=(!rows.length||rows.some(r=>r[k]==null)||(['reach','potential'].includes(k)&&rows.length>1))?null:rows.reduce((s,r)=>s+r[k],0);
    }
    for(const [k,[,a,b,m=1]] of Object.entries(specs))x[k]=x[a]!=null&&x[b]>0?x[a]*m/x[b]:null;
    return x;
  }
  const measure=(r,real)=>aggregate([real?{...r.real,potential:r.potential}:forecast(r)]);
  const dimensions=r=>[C.platforms[r.platform],objectives[r.objective],...Object.keys(dims).map(k=>r[k]||'')];
  function snapshot(plan,real){
    const header=['#',L.platform,L.objective,...Object.values(dims),L.start,L.end,...Object.values(labels).map((v,i)=>v+(specs[Object.keys(labels)[i]]?.[3]===100?' (%)':''))];
    return [header,...plan.rows.map((r,i)=>{const values=measure(r,real);return [i+1,...dimensions(r),r.start,r.end,...Object.keys(labels).map(k=>values[k])];})];
  }
  const valid=r=>(r.weeks==null||Array.isArray(r.weeks)&&r.weeks.every(w=>Array.isArray(w)&&w.length===3&&C.validDate(w[0])&&w[0]<=r.end&&C.shift(w[0],6)>=r.start&&new Date(w[0]).getUTCDay()===1&&Number.isSafeInteger(w[1])&&Number.isSafeInteger(w[2])&&w[1]>=w[2]&&w[2]>0))&&
    Object.keys(dims).every(k=>r[k]==null||typeof r[k]==='string'&&r[k].length<=90)&&
    [...Object.keys(rates),'value','weekly'].every(k=>r[k]==null||Number.isFinite(r[k])&&r[k]>=0&&r[k]<=(k==='value'?1e8:k==='weekly'?1000:100))&&
    (r.real==null||typeof r.real==='object'&&!Array.isArray(r.real)&&Object.keys(counts).every(k=>r.real[k]==null||Number.isFinite(r.real[k])&&r.real[k]>=0&&r.real[k]<=1e13));
  return {dims,rates,counts,specs,labels,sets,forecast,aggregate,measure,snapshot,valid};
};

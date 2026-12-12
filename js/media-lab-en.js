/* PS Media Lab. Calculs locaux, sans API et sans collecte des hypothèses. */
(() => {
'use strict';
function safeDiv(a,b){return b>0?a/b:null}
function fail(message){throw new Error(message)}
function assert(ok,message){if(!ok)fail(message)}
function planning(rows){
  assert(Array.isArray(rows)&&rows.length>0&&rows.length<=12,"Add between 1 and 12 rows.");
  const details=rows.map(r=>{
    assert([r.budget,r.cpm,r.frequency].every(Number.isFinite)&&r.budget>=0&&r.cpm>0&&r.frequency>=1,"Enter a non-negative budget, positive CPM and frequency ≥ 1.");
    assert(r.audience===null||(Number.isSafeInteger(r.audience)&&r.audience>0),"The addressable audience must be a positive integer or left blank.");
    const imp=r.budget/r.cpm*1000, theoretical=imp/r.frequency, reach=r.audience===null?theoretical:Math.min(theoretical,r.audience);
    assert([imp,reach].every(Number.isFinite),"The inputs exceed the calculation range.");
    return {...r,imp,reach,actualFrequency:safeDiv(imp,reach),capped:r.audience!==null&&theoretical>r.audience};
  });
  const spend=details.reduce((s,r)=>s+r.budget,0),imp=details.reduce((s,r)=>s+r.imp,0),sumReach=details.reduce((s,r)=>s+r.reach,0);
  return {values:{spend,imp,cpm:imp>0?spend/imp*1000:null,sumReach},details,insight:details.some(r=>r.capped)?"At least one row reaches its addressable audience limit. At constant impressions, the required frequency rises: adjust the budget, targeting or objectives.":"Each row represents a delivery assumption. The sum of reach estimates is not unique cross-platform reach."};
}
function reach(v){
  assert(v.audience>=0&&v.coverage>=0&&v.coverage<=100&&v.frequency>=1&&v.cpm>0,"Check the addressable audience, coverage (0–100%), frequency and CPM.");
  const reach=v.audience*v.coverage/100,imp=reach*v.frequency,budget=imp*v.cpm/1000;
  return {values:{reach,imp,budget,cost1000:reach>0?v.cpm*v.frequency:null},insight:reach>0?"In this model, the budget varies proportionally with coverage, frequency and CPM.":"Zero coverage requires no impressions in this model."};
}
function pacing(v){
  const day=86400000;
  const start=Date.parse(v.start+"T00:00:00Z"),end=Date.parse(v.end+"T00:00:00Z"),asof=Date.parse(v.asof+"T00:00:00Z");
  assert([start,end,asof].every(Number.isFinite)&&end>=start,"Enter valid dates; the end date must be on or after the start date.");
  assert(v.budget>0&&v.spent>=0,"The budget must be positive and spend must be non-negative.");
  const total=(end-start)/day+1,elapsed=Math.max(0,Math.min(total,(asof-start)/day+1)),left=total-elapsed;
  assert(elapsed>0||v.spent===0,"Before launch, cumulative spend must be zero.");
  const expected=v.budget*elapsed/total,delta=v.spent-expected,remaining=v.budget-v.spent,pace=safeDiv(v.spent,expected),daily=left>0?Math.max(0,remaining)/left:null,forecast=elapsed>0?v.spent/elapsed*total:null;
  let insight;
  if(left===0)insight=remaining>0?"Campaign completed: budget underspent.":remaining<0?"Campaign completed: budget exceeded.":"Campaign completed: budget met.";
  else if(remaining<0)insight="The total budget has already been exceeded. No further spend is required.";
  else if(elapsed===0)insight="Upcoming campaign. The required rate is the average spend across the full period.";
  else if(delta<-.005)insight="Behind the linear plan: compare the required rate with observed spend before deciding how to optimise.";
  else if(delta>.005)insight="Ahead of the linear plan: monitor the remaining budget and spending pace over the coming days.";
  else insight="Spend is aligned with the linear plan.";
  return {values:{expected,delta,pacing:pace===null?null:pace*100,remaining,daily,forecast,timePct:elapsed/total*100,spendPct:v.spent/v.budget*100},insight,details:{total,elapsed,left}};
}
function conversion(v){
  assert(v.budget>0&&v.cpm>0&&[v.ctr,v.lpv,v.atc,v.purchase].every(x=>x>=0&&x<=100)&&v.aov>=0&&v.target>=0,"Enter rates between 0 and 100%, a positive budget and a positive CPM.");
  const imp=v.budget/v.cpm*1000,clicks=imp*v.ctr/100,lpv=clicks*v.lpv/100,atc=lpv*v.atc/100,purchases=atc*v.purchase/100,revenue=purchases*v.aov,roas=revenue/v.budget,required=v.target===0?0:v.aov>0?Math.ceil(v.target*v.budget/v.aov):null;
  return {values:{imp,clicks,lpv,atc,purchases,cpa:safeDiv(v.budget,purchases),revenue,roas,required},insight:required===null?"A positive ROAS is not possible with a zero average order value.":roas>=v.target?"The scenario meets the target ROAS under these assumptions. This is not a performance guarantee.":"Estimated ROAS is below target. Test alternative cost, conversion or order value assumptions."};
}
function overlap(v){
  const three=v.mode==="3";const counts=three?[v.a,v.b,v.c,v.ab,v.ac,v.bc,v.abc]:[v.a,v.b,v.ab];
  assert(counts.every(x=>Number.isSafeInteger(x)&&x>=0),"Reach figures must be non-negative integers.");
  const ab=v.a+v.b-v.ab;let regions,union,all,total;
  if(three){
    const ac=v.a+v.c-v.ac,bc=v.b+v.c-v.bc,t=v.abc-v.a-v.b-v.c+ab+ac+bc;
    regions=[["A only",v.a-ab-ac+t],["B only",v.b-ab-bc+t],["C only",v.c-ac-bc+t],["A and B only",ab-t],["A and C only",ac-t],["B and C only",bc-t],["A, B and C",t]];
    union=v.abc;all=t;total=v.a+v.b+v.c;
  }else{
    regions=[["A only",v.a-ab],["B only",v.b-ab],["A and B",ab]];union=v.ab;all=ab;total=v.a+v.b;
  }
  assert(regions.every(r=>Number.isSafeInteger(r[1])&&r[1]>=0)&&regions.reduce((s,r)=>s+r[1],0)===union&&Number.isSafeInteger(total),"Incompatible reach figures: an exclusive segment is negative or out of range. Check scope, dates and rounding.");
  const onlyone=regions.slice(0,three?3:2).reduce((s,r)=>s+r[1],0);
  return {values:{union,all,onlyone,multi:union-onlyone,allPct:union>0?all/union*100:null,duplicates:total-union},details:regions,insight:"The exclusive segments add up to total reach. The result inherits the uncertainty of the platform reach estimates."};
}
function kpi(v){
  const pct=(a,b)=>b>0?a/b*100:null;
  const values={cpm:v.imp>0?v.spend/v.imp*1000:null,freq:safeDiv(v.imp,v.reach),ctr:pct(v.clicks,v.imp),cpc:safeDiv(v.spend,v.clicks),cplpv:safeDiv(v.spend,v.lpv),lpvr:pct(v.lpv,v.clicks),hook:pct(v.hooks,v.imp),vtr:pct(v.complete,v.imp),completion:pct(v.complete,v.starts),cpv:safeDiv(v.spend,v.complete),cpa:safeDiv(v.spend,v.conversions),roas:safeDiv(v.value,v.spend)};
  const warning=[];
  if(v.reach>v.imp)warning.push("reach exceeds impressions");
  if(v.complete>v.starts)warning.push("completed views exceed video starts");
  if(v.lpv>v.clicks)warning.push("LPVs exceed clicks");
  if(v.hooks>v.imp)warning.push("short views exceed impressions");
  return {values,insight:warning.length?"Check definitions and scope: "+warning.join(", ")+".":"VTR based on impressions and completion based on starts answer different questions. A dash indicates a zero denominator."};
}
function confidenceParams(confidence){
 const z=({"90":1.6448536269514722,"95":1.959963984540054,"99":2.5758293035489004})[confidence];
 assert(Number.isFinite(z),"Choose a valid confidence level.");
 return {z,alpha:(100-Number(confidence))/100,confidence:Number(confidence)};
}
function wilson(x,n,z){
 const p=x/n,z2=z*z,den=1+z2/n,center=(p+z2/(2*n))/den,half=z*Math.sqrt(p*(1-p)/n+z2/(4*n*n))/den;
 return [Math.max(0,center-half),Math.min(1,center+half)];
}
function normalTail(absZ){
 // Approximation de erfc, stable dans les queues de la distribution.
 if(absZ===0)return .5;
 const x=Math.abs(absZ)/Math.SQRT2,t=1/(1+.5*x);
 const erfc=t*Math.exp(-x*x-1.26551223+t*(1.00002368+t*(.37409196+t*(.09678418+t*(-.18628806+t*(.27886807+t*(-1.13520398+t*(1.48851587+t*(-.82215223+t*.17087277)))))))));
 return Math.max(Number.MIN_VALUE,Math.min(.5,erfc/2));
}
function compareProportions(v){
 const {nC,xC,nT,xT}=v;
 assert([nC,xC,nT,xT].every(Number.isSafeInteger)&&nC>0&&nT>0&&nC<=1000000000&&nT<=1000000000&&xC>=0&&xT>=0&&xC<=nC&&xT<=nT,"Groups must contain between 1 and 1 billion participants. Success counts must be integers between zero and the group size.");
 const params=confidenceParams(v.confidence),c=xC/nC,t=xT/nT,d=t-c,pooled=(xC+xT)/(nC+nT);
 const [lc,uc]=wilson(xC,nC,params.z),[lt,ut]=wilson(xT,nT,params.z);
 const low=Math.max(-1,d-Math.hypot(t-lt,uc-c)),high=Math.min(1,d+Math.hypot(ut-t,c-lc));
 const enough=[xC,nC-xC,xT,nT-xT,nC*pooled,nC*(1-pooled),nT*pooled,nT*(1-pooled)].every(x=>x>=10-1e-10);
 const se=Math.sqrt(pooled*(1-pooled)*(1/nC+1/nT)),z=enough&&se>0?d/se:null;
 const p=z===null?null:Math.min(1,2*normalTail(Math.abs(z))),relative=c>0?(d/c)*100:null;
 const significant=p!==null&&p<=params.alpha;
 const excludesZero=low>0||high<0;
 return {values:{rateC:c*100,rateT:t*100,lift:d*100,relative,lo:low*100,hi:high*100,p,z},details:{c,t,d,low,high,alpha:params.alpha,confidence:params.confidence,significant,excludesZero}};
}
function studyInsight(result){
 const {values:v,details:d}=result;
 let message;
 if(v.p===null)message="The z-test is not calculated: at least one event or non-event count is below 10. Treat the difference and interval as descriptive; prefer an exact method or one suited to sparse data.";
 else if(d.significant)message="Difference is "+(v.lift>0?"positive":"negative")+" and statistically significant at the "+Math.round(d.alpha*100)+"% level (two-sided test). This alone does not establish a causal or commercially meaningful effect.";
 else message="The difference is not statistically significant at the "+Math.round(d.alpha*100)+"% level. The data do not support rejecting equality of the rates; this does not demonstrate the absence of an effect.";
 if(v.p!==null&&d.significant!==d.excludesZero)message+=" The z-test and Newcombe interval disagree near the threshold; interpret cautiously.";
 if(v.relative===null)message+=" The control rate is zero, so relative lift is undefined.";
 return message;
}
function brandLift(v){
 const r=compareProportions(v);
 return {...r,insight:studyInsight(r)+" Check randomisation, non-response and questionnaire comparability before attributing the difference to the campaign."};
}
function conversionLift(v){
 assert(Number.isFinite(v.spend)&&v.spend>=0&&(v.value===null||(Number.isFinite(v.value)&&v.value>=0)),"Spend and assumed revenue per converter must be non-negative; revenue may be left blank.");
 const r=compareProportions(v),expected=r.details.c*v.nT;
 // Différence observée moins le contrefactuel ajusté à la taille du test.
 const incremental=v.xT-expected,incRevenue=v.value===null?null:incremental*v.value,iroas=incRevenue===null||v.spend<=0?null:incRevenue/v.spend;
 let extra;
 if(incremental<=0)extra=" The point estimate shows no positive uplift, so cost per incremental converter is undefined.";
 else if(r.values.p===null||!r.details.significant||!r.details.excludesZero)extra=" Incremental conversions and economic metrics are uncertain point estimates; a positive gain has not been robustly established.";
 else extra=" Additional conversions are estimated by scaling the control rate to the test group size. Check the experimental design.";
 if(v.value!==null)extra+=" Revenue and iROAS use an assumed constant monetary value, not measured incremental revenue.";
 return {values:{...r.values,expected,incremental,incLo:r.details.low*v.nT,incHi:r.details.high*v.nT,cpic:incremental>0?v.spend/incremental:null,incRevenue,iroas},details:r.details,insight:studyInsight(r)+extra};
}
function significance(v){
 if(v.mode==="observed"){const r=compareProportions(v);return {...r,insight:studyInsight(r)+" Set the threshold before analysis; repeated unadjusted tests increase the risk of false positives."};}
 assert(v.mode==="plan","Choose a calculation mode.");
 const {z,alpha}=confidenceParams(v.confidence),zPower=({"80":.8416212335729143,"90":1.2815515655446004})[v.power];
 const a=v.baseline/100,d=v.mde/100,b=a+d,m=(a+b)/2;
 assert(Number.isFinite(zPower)&&a>0&&a<1&&d>0&&b<1,"The baseline and minimum increase must be positive; their sum must be strictly below 100%.");
 const n=Math.ceil(Math.pow(z*Math.sqrt(2*m*(1-m))+zPower*Math.sqrt(a*(1-a)+b*(1-b)),2)/(d*d));
 assert(Number.isSafeInteger(n)&&n>=1&&n<=Number.MAX_SAFE_INTEGER/2,"This combination requires a sample too large for reliable calculation.");
 const enough=[n*a,n*(1-a),n*b,n*(1-b),n*m,n*(1-m)].every(x=>x>=10);
 return {values:{sample:n,total:2*n,rateC:a*100,rateT:b*100,relative:d/a*100,eventsC:n*a,eventsT:n*b},details:{planned:true},insight:"With a 50/50 allocation, this is an approximate sample size needed to detect the selected minimum increase, with "+v.power+"% power and a two-sided threshold of "+Math.round(alpha*100)+"%. "+(enough?"Allow for attrition, non-response and measurement losses.":"Expected events are rare: the normal approximation is fragile. Use an exact method or appropriate simulation before setting sample size.")};
}
const engines={planning,reach,pacing,conversion,overlap,kpi,"brand-lift":brandLift,"conversion-lift":conversionLift,significance};
const scienceIds=new Set(["brand-lift","conversion-lift","significance"]);
const $=(root,s)=>root.querySelector(s), $$=(root,s)=>Array.from(root.querySelectorAll(s));
const number=new Intl.NumberFormat('en-GB',{maximumFractionDigits:0});
const decimal=new Intl.NumberFormat('en-GB',{minimumFractionDigits:2,maximumFractionDigits:2});
const money=new Intl.NumberFormat('en-GB',{style:'currency',currency:'EUR',minimumFractionDigits:2,maximumFractionDigits:2});
const moneySmall=new Intl.NumberFormat('en-GB',{style:'currency',currency:'EUR',minimumFractionDigits:2,maximumFractionDigits:4});
const moneyKeys={planning:['spend','cpm'],reach:['budget','cost1000'],pacing:['expected','delta','remaining','daily','forecast'],conversion:['cpa','revenue'],overlap:[],kpi:['cpm','cpc','cplpv','cpv','cpa'],'brand-lift':[],'conversion-lift':['cpic','incRevenue'],significance:[]};
const percentKeys={planning:[],reach:[],pacing:['pacing','timePct','spendPct'],conversion:[],overlap:['allPct'],kpi:['ctr','lpvr','hook','vtr','completion'],'brand-lift':['rateC','rateT','relative'],'conversion-lift':['rateC','rateT','relative'],significance:['rateC','rateT','relative']};
function format(id,key,val){
 if(val===null||val===undefined||!Number.isFinite(val))return '—';
 if(moneyKeys[id].includes(key))return (id==='kpi'&&['cpc','cplpv','cpv'].includes(key)?moneySmall:money).format(val);
 if(percentKeys[id].includes(key))return decimal.format(val)+'%';
 if(key==='roas'||key==='iroas')return decimal.format(val)+'×';
 if(scienceIds.has(id)&&['lift','lo','hi'].includes(key))return (val>0?'+':'')+decimal.format(Math.abs(val)<1e-12?0:val)+' pp';
 if(scienceIds.has(id)&&key==='p')return val<.0001?'< 0.0001':new Intl.NumberFormat('en-GB',{minimumFractionDigits:4,maximumFractionDigits:4}).format(val);
 if(scienceIds.has(id)&&['z','expected','incremental','incLo','incHi','eventsC','eventsT'].includes(key))return new Intl.NumberFormat('en-GB',{maximumFractionDigits:2}).format(val);
 if(key==='freq')return decimal.format(val);
 return number.format(val);
}
const platforms=['Meta','TikTok','Snapchat','LinkedIn','Pinterest','YouTube','Other'];
const defaults=[{platform:'Meta',budget:12000,cpm:5,frequency:4,audience:null},{platform:'TikTok',budget:8000,cpm:4,frequency:4,audience:null},{platform:'Snapchat',budget:5000,cpm:3.5,frequency:3,audience:null}];
function make(tag,content,cls){const node=document.createElement(tag);if(content!==undefined)node.textContent=content;if(cls)node.className=cls;return node;}
// Reuse the column headings as visible captions on narrow screens.
function cell(tr,node){
 const td=make('td');
 if(node.tagName!=='BUTTON'){
   const heading=document.querySelectorAll('.lab-plan-table thead th')[tr.cells.length];
   const caption=make('span',heading.textContent,'lab-plan-caption');
   caption.setAttribute('aria-hidden','true');
   td.appendChild(caption);
 }
 td.appendChild(node);
 tr.appendChild(td);
}
function makePlanRow(root,row){
 const tr=make('tr'),sel=make('select');sel.dataset.plan='platform';sel.setAttribute('aria-label','Platform');
 platforms.forEach(p=>{const o=make('option',p);o.value=p;sel.appendChild(o)});sel.value=row.platform;cell(tr,sel);
 [['budget','Media budget in euros',0,'any'],['cpm','CPM in euros',0.01,'any'],['frequency','Frequency',1,'any'],['audience','Addressable audience (optional)',1,'1']].forEach(([key,label,min,step])=>{
 const input=make('input');input.type='number';input.min=String(min);input.step=step;input.inputMode=step==='1'?'numeric':'decimal';input.required=key!=='audience';input.dataset.plan=key;input.setAttribute('aria-label',label);input.value=row[key]===null?'':String(row[key]);if(key==='audience')input.placeholder='—';cell(tr,input);});
 const remove=make('button','×');remove.type='button';remove.dataset.removeRow='';remove.setAttribute('aria-label','Remove row');cell(tr,remove);$(root,'[data-plan-rows]').appendChild(tr);
}
function planReset(root){$(root,'[data-plan-rows]').replaceChildren();defaults.forEach(r=>makePlanRow(root,r));updatePlanButtons(root)}
function updatePlanButtons(root){const rows=$$(root,'[data-plan-rows] tr');rows.forEach(tr=>$(tr,'[data-remove-row]').disabled=rows.length===1);$(root,'[data-add-row]').disabled=rows.length>=12;}
function readField(el){
 if(el.type==='number'){
  if(el.value.trim()===''&&!el.required)return null;
  assert(el.value.trim()!==''&&el.validity.valid&&Number.isFinite(el.valueAsNumber),'Check numeric fields: required values, bounds and integers.');
  assert(Math.abs(el.valueAsNumber)<=Number.MAX_SAFE_INTEGER,'A value is too large for reliable calculation.');
  return el.valueAsNumber;
 }
 assert(el.value!==''&&el.validity.valid,'Complete the required fields.');
 return el.value;
}
function read(root,id){
 if(id==='planning')return $$(root,'[data-plan-rows] tr').map(tr=>Object.fromEntries($$(tr,'[data-plan]').map(el=>[el.dataset.plan,readField(el)])));
 return Object.fromEntries($$(root,'[data-field]').filter(el=>!el.closest('[hidden]')).map(el=>[el.dataset.field,readField(el)]));
}
function table(container,headers,rows){container.replaceChildren();if(!rows.length)return;const t=make('table'),head=make('thead'),hr=make('tr');headers.forEach(v=>{const th=make('th',v);th.scope='col';hr.appendChild(th)});head.appendChild(hr);t.appendChild(head);const tbody=make('tbody');rows.forEach(row=>{const tr=make('tr');row.forEach((v,i)=>{const td=make(i===0?'th':'td',v);if(i===0)td.scope='row';tr.appendChild(td)});tbody.appendChild(tr)});t.appendChild(tbody);container.appendChild(t)}
function showStudy(root,id,result){
 const wrap=$(root,'[data-study-plot]');if(!wrap)return;wrap.replaceChildren();
 if(!result||result.details.planned)return;
 const v=result.values,d=result.details;
 const rates=make('div',undefined,'lab-study-rates'),scale=Math.min(100,Math.max(1,v.rateC,v.rateT)*1.25);
 rates.appendChild(make('p','Observed rates · common scale from 0 to '+new Intl.NumberFormat('en-GB',{maximumFractionDigits:2}).format(scale)+' %','lab-small'));
 [['rateC',id==='significance'?'Group A':'Control'],['rateT',id==='significance'?'Group B':'Test']].forEach(([key,label])=>{
  const row=make('div',undefined,'lab-study-rate'),head=make('div',undefined,'lab-study-rate-label'),track=make('div',undefined,'lab-track'),bar=make('div');head.append(make('span',label),make('strong',format(id,key,v[key])));track.setAttribute('aria-hidden','true');bar.style.width=(v[key]/scale*100)+'%';track.appendChild(bar);row.append(head,track);rates.appendChild(row);
 });
 wrap.appendChild(rates);
 const ci=make('div',undefined,'lab-ci'),label=make('p','Confidence interval: '+d.confidence+'% · difference in percentage points','lab-small');
 ci.appendChild(label);
 const lo=Math.min(0,v.lo,v.lift),hi=Math.max(0,v.hi,v.lift),margin=Math.max((hi-lo)*.12,.0001),min=lo-margin,max=hi+margin,pct=x=>100*(x-min)/(max-min);
 const axis=make('div',undefined,'lab-ci-axis');axis.setAttribute('aria-hidden','true');
 const zero=make('div',undefined,'lab-ci-zero');zero.style.left=pct(0)+'%';
 const interval=make('div',undefined,'lab-ci-interval');interval.style.left=pct(v.lo)+'%';interval.style.width=(pct(v.hi)-pct(v.lo))+'%';
 const point=make('div',undefined,'lab-ci-point');point.style.left=pct(v.lift)+'%';
 axis.append(zero,interval,point);
 const legend=make('div',undefined,'lab-ci-legend');legend.append(make('span','Reference: 0 pp'),make('strong',format(id,'lo',v.lo)+' to '+format(id,'hi',v.hi)));
 ci.append(axis,legend);wrap.appendChild(ci);
}
function showDetails(root,id,result){
 if(scienceIds.has(id))showStudy(root,id,result);
 if(id==='planning')table($(root,'[data-plan-output]'),['Platform','Impressions','Estimated reach','Implied frequency'],result?result.details.map(r=>[r.platform+(r.capped?' *':''),number.format(r.imp),number.format(r.reach),r.actualFrequency===null?'—':decimal.format(r.actualFrequency)]):[]);
 if(id==='overlap')table($(root,'[data-overlap-output]'),['Exclusive segment','Reach','Share of total'],result?result.details.map(([label,count])=>[label,number.format(count),result.values.union>0?decimal.format(count/result.values.union*100)+' %':'—']):[]);
 if(id==='pacing'){
  ['time','spend'].forEach(key=>{$(root,'[data-bar="'+key+'"]').style.width=result?Math.min(100,Math.max(0,result.values[key+'Pct']))+'%':'0%'});
 }
 if(id==='conversion'){
  const wrap=$(root,'[data-funnel]');wrap.replaceChildren();
  if(result){const val=result.values;[['imp','Impressions'],['clicks','Clicks'],['lpv','LPV'],['atc','ATC'],['purchases','Purchases']].forEach(([key,label])=>{const row=make('div',undefined,'lab-funnel-row'),track=make('div',undefined,'lab-track'),bar=make('div');bar.style.width=(val.imp>0?Math.min(100,100*val[key]/val.imp):0)+'%';track.appendChild(bar);row.append(make('span',label),track,make('strong',number.format(val[key])));wrap.appendChild(row);});}
 }
}
function csvCell(value){const str=value===null||value===undefined?'':typeof value==='number'?String(value):String(value);const clean=typeof value==='string'&&/^[=+@\-]/.test(str)?"'"+str:str;return '"'+clean.replace(/"/g,'""')+'"';}
function exportCsv(root,id,inputs,result){
 const rows=[['PS Media Lab – '+$(root,'h2').textContent],['Illustrative scenario / locally entered data'],[],['Inputs','Value']];
 if(id==='planning'){rows.push(['Platform','Budget EUR','CPM EUR','Target frequency','Addressable audience']);inputs.forEach(r=>rows.push([r.platform,r.budget,r.cpm,r.frequency,r.audience]));}
 else Object.entries(inputs).forEach(([key,value])=>{const el=$(root,'[data-field="'+key+'"]');rows.push([$(el.closest('label'),'span').textContent,value]);});
 rows.push([],['Results','Value']);
 $$(root,'[data-output]').filter(el=>!el.closest('[hidden]')).forEach(el=>{const key=el.dataset.output,label=el.closest('.lab-metric')?$(el.closest('.lab-metric'),'dt').textContent:key==='timePct'?'Time elapsed (%)':'Budget spent (%)';rows.push([label,result.values[key]]);});
 if(id==='planning'){rows.push([],['Platform','Impressions','Estimated reach','Implied frequency','Reach capped']);result.details.forEach(r=>rows.push([r.platform,r.imp,r.reach,r.actualFrequency,r.capped?'Yes':'No']));}
 if(id==='overlap'){rows.push([],['Exclusive segment','Reach']);result.details.forEach(r=>rows.push(r));}
 if(id==='pacing'){rows.push([],['Total days','Elapsed days','Remaining days'],[result.details.total,result.details.elapsed,result.details.left]);}
 rows.push([],['Interpretation',result.insight]);
 const csv='\uFEFF'+rows.map(row=>row.map(csvCell).join(',')).join('\r\n'),url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8;'})),a=make('a');a.href=url;a.download='ps-media-lab-'+id+'.csv';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function mount(root){
 const id=root.dataset.tool,reset=$(root,'[data-reset]'),exportButton=$(root,'[data-export]'),error=$(root,'[data-error]'),insight=$(root,'[data-insight]');let current=null;
 const initial=$$(root,'[data-field]').map(el=>[el,el.value]);
 if(id==='planning')planReset(root);
 const refresh=()=>{
  if(id==='overlap')$(root,'[data-third]').hidden=$(root,'[data-field="mode"]').value!=='3';
  if(id==='significance'){const mode=$(root,'[data-field="mode"]').value;$$(root,'[data-study-mode]').forEach(el=>el.hidden=el.dataset.studyMode!==mode);}
  try{
    const inputs=read(root,id),result=engines[id](inputs);
    assert(Object.values(result.values).every(v=>v===null||Number.isFinite(v)),'The inputs exceed the calculation range.');
    current={inputs,result};error.hidden=true;error.textContent='';exportButton.disabled=false;
    $$(root,'[data-output]').forEach(el=>{
      const next=format(id,el.dataset.output,result.values[el.dataset.output]);
      if(el.textContent===next)return;
      if(el.textContent!=='—' && el.closest('.lab-metric'))el.classList.add('lab-updated');
      el.textContent=next;
    });
    insight.textContent=result.insight;showDetails(root,id,result);
  }catch(e){current=null;exportButton.disabled=true;error.hidden=false;error.textContent=e.message||'Check your inputs.';insight.textContent='';$$(root,'[data-output]').forEach(el=>el.textContent='—');showDetails(root,id,null);}
 };
 root.addEventListener('animationend',event=>{
   if(event.animationName==='lab-update')event.target.classList.remove('lab-updated');
 });
 root.addEventListener('input',refresh);
 root.addEventListener('change',refresh);
 reset.addEventListener('click',()=>{if(id==='planning')planReset(root);else initial.forEach(([el,value])=>el.value=value);refresh();});
 exportButton.addEventListener('click',()=>{if(current)exportCsv(root,id,current.inputs,current.result);});
 if(id==='planning'){
   $(root,'[data-add-row]').addEventListener('click',()=>{if($$(root,'[data-plan-rows] tr').length<12){makePlanRow(root,{platform:'Other',budget:0,cpm:5,frequency:3,audience:null});updatePlanButtons(root);refresh();const list=$$(root,'[data-plan-rows] tr');$(list[list.length-1],'select').focus();}});
   $(root,'[data-plan-rows]').addEventListener('click',e=>{const button=e.target.closest('[data-remove-row]');if(!button||button.disabled)return;button.closest('tr').remove();updatePlanButtons(root);refresh();$(root,'[data-add-row]').focus();});
 }
 refresh();
}
$$(document,'[data-tool]').forEach(mount);
})();

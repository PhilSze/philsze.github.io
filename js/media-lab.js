/* PS Media Lab. Calculs locaux, sans API et sans collecte des hypothèses. */
(() => {
'use strict';
function safeDiv(a,b){return b>0?a/b:null}
function fail(message){throw new Error(message)}
function assert(ok,message){if(!ok)fail(message)}
function planning(rows){
  assert(Array.isArray(rows)&&rows.length>0&&rows.length<=12,"Ajoutez entre 1 et 12 lignes.");
  const details=rows.map(r=>{
    assert([r.budget,r.cpm,r.frequency].every(Number.isFinite)&&r.budget>=0&&r.cpm>0&&r.frequency>=1,"Budget positif ou nul, CPM strictement positif et fréquence ≥ 1 requis.");
    assert(r.audience===null||(Number.isSafeInteger(r.audience)&&r.audience>0),"L’audience potentielle doit être un entier positif, ou rester vide.");
    const imp=r.budget/r.cpm*1000, theoretical=imp/r.frequency, reach=r.audience===null?theoretical:Math.min(theoretical,r.audience);
    assert([imp,reach].every(Number.isFinite),"Les hypothèses dépassent la plage de calcul.");
    return {...r,imp,reach,actualFrequency:safeDiv(imp,reach),capped:r.audience!==null&&theoretical>r.audience};
  });
  const spend=details.reduce((s,r)=>s+r.budget,0),imp=details.reduce((s,r)=>s+r.imp,0),sumReach=details.reduce((s,r)=>s+r.reach,0);
  return {values:{spend,imp,cpm:imp>0?spend/imp*1000:null,sumReach},details,insight:details.some(r=>r.capped)?"Au moins une ligne atteint son potentiel d’audience. À impressions constantes, la fréquence nécessaire augmente : ajustez le budget, le ciblage ou les objectifs.":"Chaque ligne représente une hypothèse de diffusion. La somme des reaches ne constitue pas un reach unique multiplateforme."};
}
function reach(v){
  assert(v.audience>=0&&v.coverage>=0&&v.coverage<=100&&v.frequency>=1&&v.cpm>0,"Vérifiez le potentiel, la couverture (0–100 %), la fréquence et le CPM.");
  const reach=v.audience*v.coverage/100,imp=reach*v.frequency,budget=imp*v.cpm/1000;
  return {values:{reach,imp,budget,cost1000:reach>0?v.cpm*v.frequency:null},insight:reach>0?"Le budget varie proportionnellement à la couverture, à la fréquence et au CPM dans ce modèle.":"Une couverture nulle ne nécessite aucune impression dans ce modèle."};
}
function pacing(v){
  const day=86400000;
  const start=Date.parse(v.start+"T00:00:00Z"),end=Date.parse(v.end+"T00:00:00Z"),asof=Date.parse(v.asof+"T00:00:00Z");
  assert([start,end,asof].every(Number.isFinite)&&end>=start,"Renseignez des dates valides ; la fin doit être postérieure ou égale au début.");
  assert(v.budget>0&&v.spent>=0,"Le budget doit être positif et la dépense positive ou nulle.");
  const total=(end-start)/day+1,elapsed=Math.max(0,Math.min(total,(asof-start)/day+1)),left=total-elapsed;
  assert(elapsed>0||v.spent===0,"Avant le lancement, la dépense cumulée doit être nulle.");
  const expected=v.budget*elapsed/total,delta=v.spent-expected,remaining=v.budget-v.spent,pace=safeDiv(v.spent,expected),daily=left>0?Math.max(0,remaining)/left:null,forecast=elapsed>0?v.spent/elapsed*total:null;
  let insight;
  if(left===0)insight=remaining>0?"Campagne terminée : budget non consommé.":remaining<0?"Campagne terminée : dépassement du budget.":"Campagne terminée : budget atteint.";
  else if(remaining<0)insight="Le budget total est déjà dépassé. Aucun investissement supplémentaire n’est requis.";
  else if(elapsed===0)insight="Campagne à venir. Le rythme requis correspond à la dépense moyenne sur toute la période.";
  else if(delta<-.005)insight="Retard par rapport au plan linéaire : comparez le rythme requis au rythme réellement observé avant de décider d’une optimisation.";
  else if(delta>.005)insight="Dépense en avance sur le plan linéaire : surveillez le reliquat et le rythme des prochains jours.";
  else insight="Dépense alignée sur le plan linéaire.";
  return {values:{expected,delta,pacing:pace===null?null:pace*100,remaining,daily,forecast,timePct:elapsed/total*100,spendPct:v.spent/v.budget*100},insight,details:{total,elapsed,left}};
}
function conversion(v){
  assert(v.budget>0&&v.cpm>0&&[v.ctr,v.lpv,v.atc,v.purchase].every(x=>x>=0&&x<=100)&&v.aov>=0&&v.target>=0,"Renseignez des taux compris entre 0 et 100 %, un budget et un CPM positifs.");
  const imp=v.budget/v.cpm*1000,clicks=imp*v.ctr/100,lpv=clicks*v.lpv/100,atc=lpv*v.atc/100,purchases=atc*v.purchase/100,revenue=purchases*v.aov,roas=revenue/v.budget,required=v.target===0?0:v.aov>0?Math.ceil(v.target*v.budget/v.aov):null;
  return {values:{imp,clicks,lpv,atc,purchases,cpa:safeDiv(v.budget,purchases),revenue,roas,required},insight:required===null?"Avec un panier moyen nul, un ROAS positif ne peut pas être atteint.":roas>=v.target?"Le scénario atteint le ROAS cible selon les hypothèses saisies. Ce n’est pas une garantie de performance.":"Le ROAS estimé reste inférieur à la cible. Testez d’autres hypothèses de coût, de conversion ou de panier moyen."};
}
function overlap(v){
  const three=v.mode==="3";const counts=three?[v.a,v.b,v.c,v.ab,v.ac,v.bc,v.abc]:[v.a,v.b,v.ab];
  assert(counts.every(x=>Number.isSafeInteger(x)&&x>=0),"Les reaches doivent être des entiers positifs ou nuls.");
  const ab=v.a+v.b-v.ab;let regions,union,all,total;
  if(three){
    const ac=v.a+v.c-v.ac,bc=v.b+v.c-v.bc,t=v.abc-v.a-v.b-v.c+ab+ac+bc;
    regions=[["A uniquement",v.a-ab-ac+t],["B uniquement",v.b-ab-bc+t],["C uniquement",v.c-ac-bc+t],["A et B uniquement",ab-t],["A et C uniquement",ac-t],["B et C uniquement",bc-t],["A, B et C",t]];
    union=v.abc;all=t;total=v.a+v.b+v.c;
  }else{
    regions=[["A uniquement",v.a-ab],["B uniquement",v.b-ab],["A et B",ab]];union=v.ab;all=ab;total=v.a+v.b;
  }
  assert(regions.every(r=>Number.isSafeInteger(r[1])&&r[1]>=0)&&regions.reduce((s,r)=>s+r[1],0)===union&&Number.isSafeInteger(total),"Reaches incompatibles : un segment exclusif est négatif ou hors plage. Vérifiez les périmètres, périodes et arrondis.");
  const onlyone=regions.slice(0,three?3:2).reduce((s,r)=>s+r[1],0);
  return {values:{union,all,onlyone,multi:union-onlyone,allPct:union>0?all/union*100:null,duplicates:total-union},details:regions,insight:"Les segments exclusifs reconstituent le reach global. Le résultat hérite de l’incertitude des estimations de reach fournies par la plateforme."};
}
function kpi(v){
  const pct=(a,b)=>b>0?a/b*100:null;
  const values={cpm:v.imp>0?v.spend/v.imp*1000:null,freq:safeDiv(v.imp,v.reach),ctr:pct(v.clicks,v.imp),cpc:safeDiv(v.spend,v.clicks),cplpv:safeDiv(v.spend,v.lpv),lpvr:pct(v.lpv,v.clicks),hook:pct(v.hooks,v.imp),vtr:pct(v.complete,v.imp),completion:pct(v.complete,v.starts),cpv:safeDiv(v.spend,v.complete),cpa:safeDiv(v.spend,v.conversions),roas:safeDiv(v.value,v.spend)};
  const warning=[];
  if(v.reach>v.imp)warning.push("reach supérieur aux impressions");
  if(v.complete>v.starts)warning.push("vues complètes supérieures aux démarrages");
  if(v.lpv>v.clicks)warning.push("LPV supérieures aux clics");
  if(v.hooks>v.imp)warning.push("vues courtes supérieures aux impressions");
  return {values,insight:warning.length?"Contrôlez les définitions et périmètres : "+warning.join(", ")+".":"Le VTR sur impressions et la complétion sur démarrages répondent à deux questions différentes. Un « — » signale un dénominateur nul."};
}
function confidenceParams(confidence){
 const z=({"90":1.6448536269514722,"95":1.959963984540054,"99":2.5758293035489004})[confidence];
 assert(Number.isFinite(z),"Choisissez un niveau de confiance valide.");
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
 assert([nC,xC,nT,xT].every(Number.isSafeInteger)&&nC>0&&nT>0&&nC<=1000000000&&nT<=1000000000&&xC>=0&&xT>=0&&xC<=nC&&xT<=nT,"Les groupes doivent compter entre 1 et 1 milliard de participants. Les succès doivent être des entiers compris entre zéro et la taille de leur groupe.");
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
 if(v.p===null)message="Test z non calculé : au moins un effectif d’événements ou de non-événements est inférieur à 10. L’écart et son intervalle restent descriptifs ; privilégiez une méthode exacte ou adaptée aux données rares.";
 else if(d.significant)message="Écart "+(v.lift>0?"positif":"négatif")+" statistiquement significatif au seuil de "+Math.round(d.alpha*100)+" % (test bilatéral). Cela ne prouve pas à lui seul un effet causal ni une pertinence métier.";
 else message="Écart non statistiquement significatif au seuil de "+Math.round(d.alpha*100)+" %. Les données ne permettent pas de rejeter l’égalité des taux ; cela ne démontre pas l’absence d’effet.";
 if(v.p!==null&&d.significant!==d.excludesZero)message+=" Le test z et l’intervalle de Newcombe ne donnent pas la même conclusion au voisinage du seuil : interprétez prudemment.";
 if(v.relative===null)message+=" Le taux contrôle est nul : le lift relatif n’est pas défini.";
 return message;
}
function brandLift(v){
 const r=compareProportions(v);
 return {...r,insight:studyInsight(r)+" Vérifiez la randomisation, la non-réponse et la comparabilité des questionnaires avant d’attribuer cet écart à la campagne."};
}
function conversionLift(v){
 assert(Number.isFinite(v.spend)&&v.spend>=0&&(v.value===null||(Number.isFinite(v.value)&&v.value>=0)),"La dépense et le CA supposé par personne doivent être positifs ou nuls ; le CA peut rester vide.");
 const r=compareProportions(v),expected=r.details.c*v.nT;
 // Différence observée moins le contrefactuel ajusté à la taille du test.
 const incremental=v.xT-expected,incRevenue=v.value===null?null:incremental*v.value,iroas=incRevenue===null||v.spend<=0?null:incRevenue/v.spend;
 let extra;
 if(incremental<=0)extra=" L’estimation ponctuelle n’indique pas de gain positif ; le coût par conversion incrémentale n’est donc pas calculable.";
 else if(r.values.p===null||!r.details.significant||!r.details.excludesZero)extra=" Les conversions incrémentales et les indicateurs économiques sont des estimations ponctuelles incertaines : aucun gain positif n’est établi de façon robuste.";
 else extra=" Les conversions additionnelles sont estimées en standardisant le taux contrôle à la taille du groupe test. Vérifiez le protocole expérimental.";
 if(v.value!==null)extra+=" Le chiffre d’affaires et l’iROAS utilisent une valeur monétaire supposée constante, non un revenu incrémental mesuré.";
 return {values:{...r.values,expected,incremental,incLo:r.details.low*v.nT,incHi:r.details.high*v.nT,cpic:incremental>0?v.spend/incremental:null,incRevenue,iroas},details:r.details,insight:studyInsight(r)+extra};
}
function significance(v){
 if(v.mode==="observed"){const r=compareProportions(v);return {...r,insight:studyInsight(r)+" Le seuil doit être fixé avant l’analyse ; répéter les tests sans ajustement augmente le risque de faux positifs."};}
 assert(v.mode==="plan","Choisissez un mode de calcul.");
 const {z,alpha}=confidenceParams(v.confidence),zPower=({"80":.8416212335729143,"90":1.2815515655446004})[v.power];
 const a=v.baseline/100,d=v.mde/100,b=a+d,m=(a+b)/2;
 assert(Number.isFinite(zPower)&&a>0&&a<1&&d>0&&b<1,"Le taux de référence et la hausse minimale doivent être positifs ; leur somme doit être strictement inférieure à 100 %.");
 const n=Math.ceil(Math.pow(z*Math.sqrt(2*m*(1-m))+zPower*Math.sqrt(a*(1-a)+b*(1-b)),2)/(d*d));
 assert(Number.isSafeInteger(n)&&n>=1&&n<=Number.MAX_SAFE_INTEGER/2,"Cette combinaison exige un échantillon trop grand pour un calcul fiable.");
 const enough=[n*a,n*(1-a),n*b,n*(1-b),n*m,n*(1-m)].every(x=>x>=10);
 return {values:{sample:n,total:2*n,rateC:a*100,rateT:b*100,relative:d/a*100,eventsC:n*a,eventsT:n*b},details:{planned:true},insight:"Avec une allocation 50/50, ce volume est une approximation du nombre de participants nécessaire pour détecter la hausse minimale choisie, avec "+v.power+" % de puissance et un seuil bilatéral de "+Math.round(alpha*100)+" %. "+(enough?"Prévoyez une marge pour attrition, non-réponse et pertes de mesure.":"Les événements attendus sont rares : cette approximation normale est fragile ; utilisez une méthode exacte ou une simulation adaptée avant de fixer le volume.")};
}
const engines={planning,reach,pacing,conversion,overlap,kpi,"brand-lift":brandLift,"conversion-lift":conversionLift,significance};
const scienceIds=new Set(["brand-lift","conversion-lift","significance"]);
const $=(root,s)=>root.querySelector(s), $$=(root,s)=>Array.from(root.querySelectorAll(s));
const number=new Intl.NumberFormat('fr-FR',{maximumFractionDigits:0});
const decimal=new Intl.NumberFormat('fr-FR',{minimumFractionDigits:2,maximumFractionDigits:2});
const money=new Intl.NumberFormat('fr-FR',{style:'currency',currency:'EUR',minimumFractionDigits:2,maximumFractionDigits:2});
const moneySmall=new Intl.NumberFormat('fr-FR',{style:'currency',currency:'EUR',minimumFractionDigits:2,maximumFractionDigits:4});
const moneyKeys={planning:['spend','cpm'],reach:['budget','cost1000'],pacing:['expected','delta','remaining','daily','forecast'],conversion:['cpa','revenue'],overlap:[],kpi:['cpm','cpc','cplpv','cpv','cpa'],'brand-lift':[],'conversion-lift':['cpic','incRevenue'],significance:[]};
const percentKeys={planning:[],reach:[],pacing:['pacing','timePct','spendPct'],conversion:[],overlap:['allPct'],kpi:['ctr','lpvr','hook','vtr','completion'],'brand-lift':['rateC','rateT','relative'],'conversion-lift':['rateC','rateT','relative'],significance:['rateC','rateT','relative']};
function format(id,key,val){
 if(val===null||val===undefined||!Number.isFinite(val))return '—';
 if(moneyKeys[id].includes(key))return (id==='kpi'&&['cpc','cplpv','cpv'].includes(key)?moneySmall:money).format(val);
 if(percentKeys[id].includes(key))return decimal.format(val)+' %';
 if(key==='roas'||key==='iroas')return decimal.format(val)+'×';
 if(scienceIds.has(id)&&['lift','lo','hi'].includes(key))return (val>0?'+':'')+decimal.format(Math.abs(val)<1e-12?0:val)+' pts';
 if(scienceIds.has(id)&&key==='p')return val<.0001?'< 0,0001':new Intl.NumberFormat('fr-FR',{minimumFractionDigits:4,maximumFractionDigits:4}).format(val);
 if(scienceIds.has(id)&&['z','expected','incremental','incLo','incHi','eventsC','eventsT'].includes(key))return new Intl.NumberFormat('fr-FR',{maximumFractionDigits:2}).format(val);
 if(key==='freq')return decimal.format(val);
 return number.format(val);
}
const platforms=['Meta','TikTok','Snapchat','LinkedIn','Pinterest','YouTube','Autre'];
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
 const tr=make('tr'),sel=make('select');sel.dataset.plan='platform';sel.setAttribute('aria-label','Plateforme');
 platforms.forEach(p=>{const o=make('option',p);o.value=p;sel.appendChild(o)});sel.value=row.platform;cell(tr,sel);
 [['budget','Budget média en euros',0,'any'],['cpm','CPM en euros',0.01,'any'],['frequency','Fréquence',1,'any'],['audience','Audience potentielle (facultative)',1,'1']].forEach(([key,label,min,step])=>{
 const input=make('input');input.type='number';input.min=String(min);input.step=step;input.inputMode=step==='1'?'numeric':'decimal';input.required=key!=='audience';input.dataset.plan=key;input.setAttribute('aria-label',label);input.value=row[key]===null?'':String(row[key]);if(key==='audience')input.placeholder='—';cell(tr,input);});
 const remove=make('button','×');remove.type='button';remove.dataset.removeRow='';remove.setAttribute('aria-label','Supprimer la ligne');cell(tr,remove);$(root,'[data-plan-rows]').appendChild(tr);
}
function planReset(root){$(root,'[data-plan-rows]').replaceChildren();defaults.forEach(r=>makePlanRow(root,r));updatePlanButtons(root)}
function updatePlanButtons(root){const rows=$$(root,'[data-plan-rows] tr');rows.forEach(tr=>$(tr,'[data-remove-row]').disabled=rows.length===1);$(root,'[data-add-row]').disabled=rows.length>=12;}
function readField(el){
 if(el.type==='number'){
  if(el.value.trim()===''&&!el.required)return null;
  assert(el.value.trim()!==''&&el.validity.valid&&Number.isFinite(el.valueAsNumber),'Vérifiez les champs numériques : valeurs requises, bornes et nombres entiers.');
  assert(Math.abs(el.valueAsNumber)<=Number.MAX_SAFE_INTEGER,'Une valeur est trop grande pour être calculée de façon fiable.');
  return el.valueAsNumber;
 }
 assert(el.value!==''&&el.validity.valid,'Renseignez les champs obligatoires.');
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
 rates.appendChild(make('p','Taux observés · échelle commune de 0 à '+new Intl.NumberFormat('fr-FR',{maximumFractionDigits:2}).format(scale)+' %','lab-small'));
 [['rateC',id==='significance'?'Groupe A':'Contrôle'],['rateT',id==='significance'?'Groupe B':'Test']].forEach(([key,label])=>{
  const row=make('div',undefined,'lab-study-rate'),head=make('div',undefined,'lab-study-rate-label'),track=make('div',undefined,'lab-track'),bar=make('div');head.append(make('span',label),make('strong',format(id,key,v[key])));track.setAttribute('aria-hidden','true');bar.style.width=(v[key]/scale*100)+'%';track.appendChild(bar);row.append(head,track);rates.appendChild(row);
 });
 wrap.appendChild(rates);
 const ci=make('div',undefined,'lab-ci'),label=make('p','Intervalle de confiance à '+d.confidence+' % · écart en points','lab-small');
 ci.appendChild(label);
 const lo=Math.min(0,v.lo,v.lift),hi=Math.max(0,v.hi,v.lift),margin=Math.max((hi-lo)*.12,.0001),min=lo-margin,max=hi+margin,pct=x=>100*(x-min)/(max-min);
 const axis=make('div',undefined,'lab-ci-axis');axis.setAttribute('aria-hidden','true');
 const zero=make('div',undefined,'lab-ci-zero');zero.style.left=pct(0)+'%';
 const interval=make('div',undefined,'lab-ci-interval');interval.style.left=pct(v.lo)+'%';interval.style.width=(pct(v.hi)-pct(v.lo))+'%';
 const point=make('div',undefined,'lab-ci-point');point.style.left=pct(v.lift)+'%';
 axis.append(zero,interval,point);
 const legend=make('div',undefined,'lab-ci-legend');legend.append(make('span','Référence : 0 point'),make('strong',format(id,'lo',v.lo)+' à '+format(id,'hi',v.hi)));
 ci.append(axis,legend);wrap.appendChild(ci);
}
function showDetails(root,id,result){
 if(scienceIds.has(id))showStudy(root,id,result);
 if(id==='planning')table($(root,'[data-plan-output]'),['Plateforme','Impressions','Reach estimé','Fréq. impliquée'],result?result.details.map(r=>[r.platform+(r.capped?' *':''),number.format(r.imp),number.format(r.reach),r.actualFrequency===null?'—':decimal.format(r.actualFrequency)]):[]);
 if(id==='overlap')table($(root,'[data-overlap-output]'),['Segment exclusif','Reach','Part du total'],result?result.details.map(([label,count])=>[label,number.format(count),result.values.union>0?decimal.format(count/result.values.union*100)+' %':'—']):[]);
 if(id==='pacing'){
  ['time','spend'].forEach(key=>{$(root,'[data-bar="'+key+'"]').style.width=result?Math.min(100,Math.max(0,result.values[key+'Pct']))+'%':'0%'});
 }
 if(id==='conversion'){
  const wrap=$(root,'[data-funnel]');wrap.replaceChildren();
  if(result){const val=result.values;[['imp','Impressions'],['clicks','Clics'],['lpv','LPV'],['atc','ATC'],['purchases','Achats']].forEach(([key,label])=>{const row=make('div',undefined,'lab-funnel-row'),track=make('div',undefined,'lab-track'),bar=make('div');bar.style.width=(val.imp>0?Math.min(100,100*val[key]/val.imp):0)+'%';track.appendChild(bar);row.append(make('span',label),track,make('strong',number.format(val[key])));wrap.appendChild(row);});}
 }
}
function csvCell(value){const str=value===null||value===undefined?'':typeof value==='number'?String(value).replace('.',','):String(value);const clean=typeof value==='string'&&/^[=+@\-]/.test(str)?"'"+str:str;return '"'+clean.replace(/"/g,'""')+'"';}
function exportCsv(root,id,inputs,result){
 const rows=[['PS Media Lab – '+$(root,'h2').textContent],['Scénario indicatif / données saisies localement'],[],['Hypothèses','Valeur']];
 if(id==='planning'){rows.push(['Plateforme','Budget EUR','CPM EUR','Fréquence cible','Audience potentielle']);inputs.forEach(r=>rows.push([r.platform,r.budget,r.cpm,r.frequency,r.audience]));}
 else Object.entries(inputs).forEach(([key,value])=>{const el=$(root,'[data-field="'+key+'"]');rows.push([$(el.closest('label'),'span').textContent,value]);});
 rows.push([],['Résultats','Valeur']);
 $$(root,'[data-output]').filter(el=>!el.closest('[hidden]')).forEach(el=>{const key=el.dataset.output,label=el.closest('.lab-metric')?$(el.closest('.lab-metric'),'dt').textContent:key==='timePct'?'Temps écoulé (%)':'Budget consommé (%)';rows.push([label,result.values[key]]);});
 if(id==='planning'){rows.push([],['Plateforme','Impressions','Reach estimé','Fréquence impliquée','Reach plafonné']);result.details.forEach(r=>rows.push([r.platform,r.imp,r.reach,r.actualFrequency,r.capped?'Oui':'Non']));}
 if(id==='overlap'){rows.push([],['Segment exclusif','Reach']);result.details.forEach(r=>rows.push(r));}
 if(id==='pacing'){rows.push([],['Jours totaux','Jours écoulés','Jours restants'],[result.details.total,result.details.elapsed,result.details.left]);}
 rows.push([],['Interprétation',result.insight]);
 const csv='\uFEFF'+rows.map(row=>row.map(csvCell).join(';')).join('\r\n'),url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8;'})),a=make('a');a.href=url;a.download='ps-media-lab-'+id+'.csv';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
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
    assert(Object.values(result.values).every(v=>v===null||Number.isFinite(v)),'Les hypothèses dépassent la plage de calcul.');
    current={inputs,result};error.hidden=true;error.textContent='';exportButton.disabled=false;
    $$(root,'[data-output]').forEach(el=>{
      const next=format(id,el.dataset.output,result.values[el.dataset.output]);
      if(el.textContent===next)return;
      if(el.textContent!=='—' && el.closest('.lab-metric'))el.classList.add('lab-updated');
      el.textContent=next;
    });
    insight.textContent=result.insight;showDetails(root,id,result);
  }catch(e){current=null;exportButton.disabled=true;error.hidden=false;error.textContent=e.message||'Vérifiez vos hypothèses.';insight.textContent='';$$(root,'[data-output]').forEach(el=>el.textContent='—');showDetails(root,id,null);}
 };
 root.addEventListener('animationend',event=>{
   if(event.animationName==='lab-update')event.target.classList.remove('lab-updated');
 });
 root.addEventListener('input',refresh);
 root.addEventListener('change',refresh);
 reset.addEventListener('click',()=>{if(id==='planning')planReset(root);else initial.forEach(([el,value])=>el.value=value);refresh();});
 exportButton.addEventListener('click',()=>{if(current)exportCsv(root,id,current.inputs,current.result);});
 if(id==='planning'){
   $(root,'[data-add-row]').addEventListener('click',()=>{if($$(root,'[data-plan-rows] tr').length<12){makePlanRow(root,{platform:'Autre',budget:0,cpm:5,frequency:3,audience:null});updatePlanButtons(root);refresh();const list=$$(root,'[data-plan-rows] tr');$(list[list.length-1],'select').focus();}});
   $(root,'[data-plan-rows]').addEventListener('click',e=>{const button=e.target.closest('[data-remove-row]');if(!button||button.disabled)return;button.closest('tr').remove();updatePlanButtons(root);refresh();$(root,'[data-add-row]').focus();});
 }
 refresh();
}
$$(document,'[data-tool]').forEach(mount);
})();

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
const engines={planning,reach,pacing,conversion,overlap,kpi};
const $=(root,s)=>root.querySelector(s), $$=(root,s)=>Array.from(root.querySelectorAll(s));
const number=new Intl.NumberFormat('fr-FR',{maximumFractionDigits:0});
const decimal=new Intl.NumberFormat('fr-FR',{minimumFractionDigits:2,maximumFractionDigits:2});
const money=new Intl.NumberFormat('fr-FR',{style:'currency',currency:'EUR',minimumFractionDigits:2,maximumFractionDigits:2});
const moneySmall=new Intl.NumberFormat('fr-FR',{style:'currency',currency:'EUR',minimumFractionDigits:2,maximumFractionDigits:4});
const moneyKeys={planning:['spend','cpm'],reach:['budget','cost1000'],pacing:['expected','delta','remaining','daily','forecast'],conversion:['cpa','revenue'],overlap:[],kpi:['cpm','cpc','cplpv','cpv','cpa']};
const percentKeys={planning:[],reach:[],pacing:['pacing','timePct','spendPct'],conversion:[],overlap:['allPct'],kpi:['ctr','lpvr','hook','vtr','completion']};
function format(id,key,val){
 if(val===null||val===undefined||!Number.isFinite(val))return '—';
 if(moneyKeys[id].includes(key))return (id==='kpi'&&['cpc','cplpv','cpv'].includes(key)?moneySmall:money).format(val);
 if(percentKeys[id].includes(key))return decimal.format(val)+' %';
 if(key==='roas')return decimal.format(val)+'×';
 if(key==='freq')return decimal.format(val);
 return number.format(val);
}
const platforms=['Meta','TikTok','Snapchat','LinkedIn','Pinterest','YouTube','Autre'];
const defaults=[{platform:'Meta',budget:12000,cpm:5,frequency:4,audience:null},{platform:'TikTok',budget:8000,cpm:4,frequency:4,audience:null},{platform:'Snapchat',budget:5000,cpm:3.5,frequency:3,audience:null}];
function make(tag,content,cls){const node=document.createElement(tag);if(content!==undefined)node.textContent=content;if(cls)node.className=cls;return node;}
function cell(tr,node){const td=make('td');td.appendChild(node);tr.appendChild(td)}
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
function showDetails(root,id,result){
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
 $$(root,'[data-output]').forEach(el=>{const key=el.dataset.output,label=el.closest('.lab-metric')?$(el.closest('.lab-metric'),'dt').textContent:key==='timePct'?'Temps écoulé (%)':'Budget consommé (%)';rows.push([label,result.values[key]]);});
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
  try{
    const inputs=read(root,id),result=engines[id](inputs);
    assert(Object.values(result.values).every(v=>v===null||Number.isFinite(v)),'Les hypothèses dépassent la plage de calcul.');
    current={inputs,result};error.hidden=true;error.textContent='';exportButton.disabled=false;
    $$(root,'[data-output]').forEach(el=>el.textContent=format(id,el.dataset.output,result.values[el.dataset.output]));
    insight.textContent=result.insight;showDetails(root,id,result);
  }catch(e){current=null;exportButton.disabled=true;error.hidden=false;error.textContent=e.message||'Vérifiez vos hypothèses.';insight.textContent='';$$(root,'[data-output]').forEach(el=>el.textContent='—');showDetails(root,id,null);}
 };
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

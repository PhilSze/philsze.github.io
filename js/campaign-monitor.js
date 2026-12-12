/* Shared bilingual dashboard UI; all imports and exports remain on device. */
(function app(){
 "use strict";
 const C=window.PSMonitorCore;
 const en=document.documentElement.lang==="en",lang=en?"en":"fr",locale=en?"en-GB":"fr-FR";
 const t=(fr,english)=>en?english:fr;
 const $=id=>document.getElementById(id);
 const node=(tag,text,cls)=>{const el=document.createElement(tag);if(text!==undefined&&text!==null)el.textContent=String(text);if(cls)el.className=cls;return el;};
 const money=new Intl.NumberFormat(locale,{style:"currency",currency:"EUR",minimumFractionDigits:2,maximumFractionDigits:2});
 const microMoney=new Intl.NumberFormat(locale,{style:"currency",currency:"EUR",minimumFractionDigits:2,maximumFractionDigits:4});
 const num=new Intl.NumberFormat(locale,{maximumFractionDigits:0});
 const dec=new Intl.NumberFormat(locale,{maximumFractionDigits:2,minimumFractionDigits:2});
 const short=new Intl.NumberFormat(locale,{notation:"compact",maximumFractionDigits:1});
 const dateFmt=new Intl.DateTimeFormat(locale,{day:"2-digit",month:"short",year:"numeric",timeZone:"UTC"});
 const smallDate=new Intl.DateTimeFormat(locale,{day:"2-digit",month:"short",timeZone:"UTC"});
 const dateText=s=>dateFmt.format(new Date(C.dateMs(s)));
 const fmt=(v,type="num")=>v===null||v===undefined||!Number.isFinite(v)?"—":type==="money"?money.format(v):type==="micro"?microMoney.format(v):type==="pct"?dec.format(v)+(en?"%":" %"):type==="mult"?dec.format(v)+"×":type==="dec"?dec.format(v):num.format(v);
 const signed=(v,type="pct")=>v===null||!Number.isFinite(v)?"—":(v>0?"+":"")+fmt(v,type);
 const allLabel=t("Tous / toutes","All");
 const labels={platform:t("Plateforme","Platform"),objective:t("Objectif","Objective"),audience:"Audience",creative:t("Créative","Creative"),spend:t("Dépense","Spend"),impressions:"Impressions",cpm:"CPM",hook:"Hook rate 2s",vtr:"VTR 100%",planned:t("Plan","Plan"),actual:t("Réalisé","Actual"),views:t("Vues 100 %","100% views")};
 const displayDim=(k,v)=>source==="demo"&&!en&&({objective:{"Reach":"Couverture","Video Views":"Vues vidéo","Sales":"Ventes"},audience:{"Core audience":"Cœur de cible","Interest audience":"Centres d’intérêt"},creative:{"Brand 6s":"Marque 6s","Product 10s":"Produit 10s"}})[k]?.[v]||v;
 let rows=[],source="empty",bound=null,current=null,scopeKey="",loadToken=0,reachSample=false;
 function setStatus(message,isError=false){const el=$("import-status");el.hidden=!message;el.textContent=message||"";el.classList.toggle("is-error",isError);}
 function download(filename,text){
  const blob=new Blob([text],{type:"text/csv;charset=utf-8"}),url=URL.createObjectURL(blob),a=node("a");a.href=url;a.download=filename;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);
 }
 function dataCsv(data){return C.csv([C.columns,...data.map(r=>C.columns.map(k=>r[k]))],lang);}
 function refreshOptions(){
  for(const key of C.dims){const sel=$("filter-"+key);sel.replaceChildren();const all=node("option",allLabel);all.value="";sel.append(all);
   const values=[...new Set(rows.map(r=>r[key]))].sort((a,b)=>a.localeCompare(b,locale));
   for(const v of values){const option=node("option",displayDim(key,v));option.value=v;sel.append(option);}
   sel.value="";sel.disabled=!rows.length;
  }
 }
 function resetFilters(){
  for(const k of C.dims)$("filter-"+k).value="";
  for(const [id,key] of [["filter-start","min"],["filter-end","max"],["filter-asof","asof"]]){
   const el=$(id);el.value=bound?bound[key]:"";el.min=bound?bound.min:"";el.max=bound?bound.max:"";el.disabled=!bound;
  }
  scopeKey="";$("unique-reach").value="";$("audience-potential").value="";render();
 }
 function loadData(data,kind){
  rows=data;source=kind;bound=C.bounds(rows);current=null;
  $("data-source").textContent=kind==="demo"?t("Scénario de démonstration · données fictives","Demo scenario · synthetic data"):kind==="csv"?t("Fichier CSV local · session privée","Local CSV file · private session"):t("Aucune donnée chargée","No data loaded");
  $("data-info").textContent=bound?num.format(rows.length)+t(" lignes · "," rows · ")+dateText(bound.min)+" – "+dateText(bound.max):t("Importez un fichier ou rechargez le scénario de démonstration.","Import a file or reload the demo scenario.");
  $("reset-filters").disabled=!bound;refreshOptions();resetFilters();
 }
 function getFilters(){
  const f=Object.fromEntries(C.dims.map(k=>[k,$("filter-"+k).value]));
  for(const k of ["start","end","asof"])f[k]=$("filter-"+k).value;
  return f;
 }
 function metric(id,value,type,note="",tone=""){
  $("kpi-"+id).textContent=fmt(value,type);const el=$("note-"+id);el.textContent=note;el.className=tone;
 }
 function planNote(v){return v===null?t("Comparaison non disponible","Comparison unavailable"):signed(v)+t(" vs plan à date"," vs plan to date");}
 function stats(container,pairs){
  const dl=node("dl",null,"mon-stats");for(const [label,val] of pairs){const box=node("div");box.append(node("dt",label),node("dd",val));dl.append(box);}container.replaceChildren(dl);
 }
 function makeTable(container,headers,data,limit=100){
  container.replaceChildren();container.tabIndex=0;
  if(!data.length){container.append(node("p",t("Aucune donnée sur ce périmètre.","No data in this scope."),"mon-muted"));return;}
  const table=node("table",null,"mon-table"),thead=node("thead"),tr=node("tr");
  for(const h of headers){const th=node("th",h);th.scope="col";tr.append(th);}thead.append(tr);table.append(thead);
  const tbody=node("tbody");
  for(const item of data.slice(0,limit)){
   const r=node("tr");item.forEach((value,i)=>{const v=value&&typeof value==="object"?value:{text:value},el=node(i===0?"th":"td",v.text,v.cls||"");if(i===0)el.scope="row";if(v.sub)el.append(node("small",v.sub));r.append(el);});tbody.append(r);
  }
  table.append(tbody);container.append(table);
  if(data.length>limit)container.append(node("p",t("Affichage des "+limit+" premières lignes sur ","Showing the first "+limit+" rows of ")+num.format(data.length)+t(". La synthèse CSV contient toutes les lignes."," . The summary CSV contains all rows."),"mon-muted mon-footnote"));
 }
 function sortedGroups(data,keys,f){
  return C.groups(data,keys).map(g=>({...g,result:C.calculate(g.rows,f.asof)})).sort((a,b)=>(b.result.actual.spend??b.result.plan.planned_spend??0)-(a.result.actual.spend??a.result.plan.planned_spend??0)||a.labels.join(" ").localeCompare(b.labels.join(" "),locale));
 }
 function groupName(g,keys){return g.labels.map((v,i)=>displayDim(keys[i],v));}
 function svgEl(tag,attrs={},text){
  const el=document.createElementNS("http://www.w3.org/2000/svg",tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,String(v));if(text!==undefined)el.textContent=text;return el;
 }
 function chart(container,points,series,type,description,detailPoints=points){
  container.replaceChildren();
  const values=[];for(const p of points)for(const s of series)if(Number.isFinite(p[s.key]))values.push(p[s.key]);
  if(!values.length){container.append(node("p",t("Données insuffisantes pour tracer le graphique.","Not enough data to draw this chart."),"mon-muted"));return;}
  const legend=node("div",null,"mon-legend");for(const s of series)legend.append(node("span",s.label,s.key==="plan"?"planned":""));container.append(legend);
  // Resize the plot without rebuilding the values table or changing its open state.
  const svg=svgEl("svg",{role:"img","aria-label":description});
  let previousWidth=0;
  function draw(){
   const width=Math.max(260,Math.min(600,container.clientWidth));
   if(width===previousWidth)return;
   previousWidth=width;
   svg.setAttribute("viewBox","0 0 "+width+" 220");
   svg.replaceChildren();
   svg.append(svgEl("title",{},description));
   const left=68,right=width-12,top=12,bottom=188,w=right-left,h=bottom-top,max=Math.max(...values,0)*1.06||1;
   const x=i=>points.length===1?(left+right)/2:left+w*i/(points.length-1),y=v=>bottom-h*v/max;
   function tick(v){return type==="money"?short.format(v)+"€":type==="pct"?new Intl.NumberFormat(locale,{maximumFractionDigits:1}).format(v)+"%":short.format(v);}
   for(let i=0;i<=4;i++){const v=max*i/4,yy=y(v);svg.append(svgEl("line",{x1:left,x2:right,y1:yy,y2:yy,class:"gridline"}),svgEl("text",{x:left-8,y:yy+4,"text-anchor":"end"},tick(v)));}
   for(const s of series){
    let segment=[];const flush=()=>{if(segment.length>1)svg.append(svgEl("polyline",{points:segment.map(p=>p.join(",")).join(" "),class:s.key==="plan"?"plan":"actual"}));if(segment.length===1&&s.key==="plan")svg.append(svgEl("circle",{cx:segment[0][0],cy:segment[0][1],r:3,class:"plan"}));if(s.key!=="plan"&&segment.length<=9)segment.forEach(p=>svg.append(svgEl("circle",{cx:p[0],cy:p[1],r:3})));segment=[];};
    for(let i=0;i<points.length;i++){const v=points[i][s.key];if(Number.isFinite(v))segment.push([x(i),y(v)]);else flush();}flush();
   }
   const intervals=Math.min(points.length-1,Math.max(1,Math.floor(w/90)));
   const labelIndices=new Set([0,points.length-1]);
   for(let i=1;i<intervals;i++)labelIndices.add(Math.round(i*(points.length-1)/intervals));
   [...labelIndices].sort((a,b)=>a-b).forEach(i=>{svg.append(svgEl("text",{x:x(i),y:209,"text-anchor":i===0?"start":i===points.length-1?"end":"middle"},points[i].label));});
  }
  draw();
  if(window.ResizeObserver){
   const observer=new ResizeObserver(()=>{
    if(!svg.isConnected){observer.disconnect();return;}
    draw();
   });
   observer.observe(svg);
  }
  container.append(svg);
  const details=node("details",null,"mon-method"),summary=node("summary",t("Voir les valeurs du graphique","View chart values")),wrap=node("div",null,"mon-table-wrap");details.append(summary,wrap);container.append(details);
  makeTable(wrap,[t("Période","Period"),...series.map(s=>s.label)],detailPoints.map(p=>[p.fullLabel||p.label,...series.map(s=>fmt(p[s.key],type))]),3660);
 }
 function dailyPacing(data,f){
  const map=new Map();for(const r of data){if(!map.has(r.date))map.set(r.date,[]);map.get(r.date).push(r);}
  const points=[];let pCum=0,aCum=0,pOK=true,aOK=true,aSeen=false;
  const count=C.days(f.start,f.end);
  for(let i=0;i<count;i++){
   const date=C.addDays(f.start,i),day=map.get(date)||[];
   if(day.length){const r=C.calculate(day,date);if(r.plan.planned_spend===null)pOK=false;else pCum+=r.plan.planned_spend;
    if(date<=f.asof){if(!r.complete)aOK=false;else if(r.actual.spend!==null){aCum+=r.actual.spend;aSeen=true;}}
   }
   points.push({label:smallDate.format(new Date(C.dateMs(date))),fullLabel:date,plan:pOK?pCum:null,actual:date<=f.asof&&aOK&&aSeen?aCum:null});
  }
  return points;
 }
 function showTrend(){
  if(!current)return;const {data,f}=current,key=$("trend-metric").value,ratio=key==="cpm"||key==="hook"||key==="vtr",typ=key==="cpm"||key==="spend"?"money":key==="hook"||key==="vtr"?"pct":"num",hasPlan=key==="cpm"||key==="spend"||key==="impressions";
  const points=C.weeks(data,f).filter(w=>!w.future).map(w=>{
   const r=w.result;const label=smallDate.format(new Date(C.dateMs(w.start)))+(w.partial||C.days(w.start,w.end)<7?"*":"");
   const actual=r.complete?(ratio?r.ratios[key]:r.actual[key]):null;
   const plan=hasPlan?(key==="cpm"?r.planCpm:r.toDate[key==="spend"?"planned_spend":"planned_impressions"]):null;
   return {label,fullLabel:w.start+" – "+w.actualEnd+(w.partial?" *":""),actual,plan};
  });
  chart($("trend-chart"),points,[{key:"actual",label:labels.actual},...(hasPlan?[{key:"plan",label:labels.planned}]:[])],typ,labels[key]+t(" par semaine"," by week"));
  $("trend-note").textContent=t("Semaines de 7 jours à partir du début du plan. * Période partielle ; le plan comparé est arrêté à la même date. Les semaines sans réalisé complet ne sont pas tracées.","Seven-day weeks from the plan start. * Partial period; the plan is cut off at the same date. Weeks without complete actuals are not plotted.");
 }
 function showBreakdown(){
  if(!current)return;const key=$("breakdown-dimension").value,{data,f}=current,gs=sortedGroups(data,[key],f);
  makeTable($("breakdown-table"),[labels[key],t("Dépense à date","Spend to date"),t("Plan à date","Plan to date"),t("Écart dép.","Spend var."),"Imp.",t("Imp. plan","Plan imp."),"Δ imp.","CPM",t("CPM plan","Plan CPM"),"Δ CPM",labels.views],gs.map(g=>{
   const r=g.result;return [groupName(g,[key])[0],fmt(r.actual.spend,"money"),fmt(r.toDate.planned_spend,"money"),signed(r.variance.spend),fmt(r.actual.impressions),fmt(r.toDate.planned_impressions),{text:signed(r.variance.impressions),cls:r.variance.impressions===null?"":r.variance.impressions>=0?"good":"warn"},fmt(r.ratios.cpm,"money"),fmt(r.planCpm,"money"),{text:signed(r.variance.cpm),cls:r.variance.cpm===null?"":r.variance.cpm<=0?"good":"warn"},fmt(r.actual.views_100)];
  }));
 }
 function scopeDescription(f){
  return [f.platform?displayDim("platform",f.platform):t("Toutes plateformes","All platforms"),...C.dims.slice(1).filter(k=>f[k]).map(k=>displayDim(k,f[k])),dateText(f.start)+" – "+dateText(f.asof)].join(" · ");
 }
 function autoReach(f,result){
  const demoValues={"":[2800000,7500000],Meta:[1600000,4500000],TikTok:[1300000,3900000],Snapchat:[650000,2100000]};
  if(source==="demo"&&bound&&f.start===bound.min&&f.end===bound.max&&f.asof===bound.asof&&!f.objective&&!f.audience&&!f.creative&&demoValues[f.platform]){
   const [reach,potential]=demoValues[f.platform];if(result.actual.impressions!==null&&reach<=result.actual.impressions){$("unique-reach").value=String(reach);$("audience-potential").value=String(potential);return true;}
  }
  return false;
 }
 function readReach(){
  if(!current)return {reach:null,frequency:null,coverage:null,error:null};
  const get=id=>$(id).value===""?null:$(id).valueAsNumber;
  if(!current.result.complete)return {reach:null,frequency:null,coverage:null,error:"incomplete"};
  return C.reachStats(current.result.actual.impressions,get("unique-reach"),get("audience-potential"));
 }
 function showReach(){
  if(!current)return;
  const r=readReach();stats($("reach-result"),[[t("Reach unique","Unique reach"),fmt(r.reach)],[t("Fréquence moyenne","Average frequency"),fmt(r.frequency,"mult")],[t("Reach / potentiel","Reach / potential"),fmt(r.coverage,"pct")]]);
  const msg={reach:t("Reach incompatible avec les impressions : vérifiez la période, le périmètre et les valeurs saisies.","Reach is inconsistent with impressions: check the period, scope and inputs."),potential:t("Le potentiel doit être un entier strictement positif.","Potential must be a positive integer."),overpotential:t("Le reach dépasse le potentiel. Le ratio affiché ne constitue pas un taux de couverture fiable ; actualisez le potentiel et vérifiez le périmètre.","Reach exceeds potential. The displayed ratio is not a reliable coverage rate; refresh the potential and check scope."),incomplete:t("Le réalisé est incomplet sur le périmètre : fréquence et couverture non calculées.","Actuals are incomplete for this scope: frequency and coverage are not calculated.")}[r.error];
  if(msg)$("reach-result").append(node("p",msg,"mon-status is-error"));
 }
 function renderLearnings(){
  const {result:r,f,creatives}=current,pairs=[];
  if(!r.observed)pairs.push([t("Données","Data"),t("Aucun réalisé sur cette période","No actuals for this period"),t("Importez le réalisé ou ajustez la date de situation. Ne déduisez pas une sous-diffusion d’une absence de reporting.","Import actuals or adjust the reporting date. Do not infer underdelivery from missing reporting.")]);
  else if(!r.complete)pairs.push([t("Qualité des données","Data quality"),t("Réalisé incomplet","Incomplete actuals"),t(num.format(r.missing)+" lignes attendues sans réalisé. Les comparaisons au plan et la projection globale sont suspendues.","Actuals are missing for "+num.format(r.missing)+" expected rows. Global plan comparisons and forecast are suspended.")]);
  else if(r.pacing!==null){
   const below=r.pacing<95,above=r.pacing>105;
   pairs.push([t("Pacing","Pacing"),below?t("Retard budgétaire","Spend behind plan"):above?t("Avance budgétaire","Spend ahead of plan"):t("Dépense proche du plan","Spend close to plan"),fmt(r.pacing,"pct")+t(" du budget prévu à date. "," of planned spend to date. ")+(below?t("Vérifiez les contraintes de diffusion et le rythme journalier requis.","Check delivery constraints and required daily spend."):above?t("Surveillez le reliquat et le rythme des prochains jours.","Monitor remaining budget and upcoming spending pace."):t("Maintenez le suivi du rythme et des KPI cibles.","Continue monitoring pace and target KPIs."))]);
  }else pairs.push(["Pacing",t("Plan non disponible","Plan unavailable"),t("Renseignez le plan journalier pour calculer les écarts budgétaires à date.","Provide daily plan data to calculate budget variance to date.")]);
  if(r.variance.cpm!==null){const v=r.variance.cpm,i=r.variance.impressions;let msg=signed(v)+t(" de CPM vs plan à date. "," CPM vs plan to date. ");if(i!==null)msg+=signed(i)+t(" d’impressions vs plan. "," impressions vs plan. ");msg+=v<=-5?t("Les coûts sont plus économiques ; vérifiez la qualité des contacts et la répétition.","Costs are lower; check contact quality and repetition."):v>=5?t("Analysez les effets du mix, des enchères et de l’inventaire avant d’arbitrer.","Review mix, bidding and inventory effects before making changes."):t("Les coûts sont proches des estimations.","Costs are close to estimates.");pairs.push([t("Diffusion","Delivery"),v<=-5?t("CPM plus économique","Lower CPM"):v>=5?t("CPM au-dessus du plan","CPM above plan"):t("CPM proche du plan","CPM close to plan"),msg]);}
  const flagged=creatives.filter(x=>x.signal.flag).sort((a,b)=>a.signal.change-b.signal.change);
  if(flagged.length){const g=flagged[0],name=groupName(g,["platform","objective","creative"]).join(" · ");pairs.push([t("Créatives","Creatives"),t("Signal de fatigue à investiguer","Fatigue signal to investigate"),name+" : "+signed(g.signal.change)+t(" de variation relative du hook rate. Comparez le mix, la fréquence et les placements ; testez un refresh si le signal se confirme."," relative change in hook rate. Compare mix, frequency and placements; test a creative refresh if the signal persists.")]);}
  else pairs.push([t("Créatives","Creatives"),t("Pas de signal fort selon la règle","No strong signal under this rule"),t("Aucun recul éligible d’au moins 15 %. Cela ne démontre pas l’absence de fatigue ; vérifiez la disponibilité des vues 2s et les volumes.","No eligible decline of at least 15%. This does not rule out fatigue; check availability of 2s views and volumes.")]);
  if(r.ratios.vtr!==null&&r.ratios.completion!==null)pairs.push([t("Vidéo","Video"),t("Distinguer exposition et rétention","Distinguish exposure and retention"),"VTR "+fmt(r.ratios.vtr,"pct")+t(" sur impressions ; complétion "," on impressions; completion ")+fmt(r.ratios.completion,"pct")+t(" sur démarrages. Comparez les formats et optimisations à définition constante."," on starts. Compare formats and optimisations using consistent definitions.")]);
  const el=$("learnings");el.replaceChildren();for(const [category,title,body] of pairs){const article=node("article",null,"mon-learning");article.append(node("p",category,"eyebrow"),node("h3",title),node("p",body));el.append(article);}
 }
 function render(){
  current=null;
  const f=getFilters(),msg=$("filter-status"),results=$("monitor-results");
  if(!bound){results.hidden=true;msg.textContent=t("Aucune donnée chargée.","No data loaded.");return;}
  if(![f.start,f.end,f.asof].every(x=>Number.isFinite(C.dateMs(x)))||f.start<bound.min||f.end>bound.max||f.start>f.end||f.asof<f.start||f.asof>f.end){results.hidden=true;msg.textContent=t("Vérifiez les dates : début ≤ date de situation ≤ fin, dans les dates du fichier.","Check dates: start ≤ reporting date ≤ end, within the dataset dates.");return;}
  const data=C.filtered(rows,f);if(!data.length){results.hidden=true;msg.textContent=t("Aucune ligne ne correspond aux filtres sélectionnés.","No rows match the selected filters.");return;}
  const r=C.calculate(data,f.asof),p=C.forecast(r,f),creativeKeys=["platform","objective","creative"],creatives=sortedGroups(data,creativeKeys,f).map(g=>({...g,signal:C.creativeSignal(g.rows,f)}));
  current={data,f,result:r,forecast:p,creatives};results.hidden=false;
  msg.textContent=num.format(r.rows)+t(" lignes dans le plan sélectionné · "," rows in the selected plan · ")+num.format(r.observed)+t(" lignes réalisées à date."," actual rows to date.");
  const key=JSON.stringify([source,...Object.values(f)]);
  if(scopeKey!==key){scopeKey=key;$("unique-reach").value="";$("audience-potential").value="";reachSample=autoReach(f,r);}
  $("reach-scope").textContent=scopeDescription(f)+(reachSample?t(" · Exemple dédupliqué fictif prérempli"," · Prefilled synthetic deduplicated example"):"");
  metric("spent",r.actual.spend,"money",r.plan.planned_spend===null?t("Budget total non renseigné","Total budget unavailable"):t("Budget total : ","Total budget: ")+fmt(r.plan.planned_spend,"money"));
  metric("impressions",r.actual.impressions,"num",planNote(r.variance.impressions),r.variance.impressions===null?"":r.variance.impressions>=0?"good":"warn");
  metric("cpm",r.ratios.cpm,"money",planNote(r.variance.cpm),r.variance.cpm===null?"":r.variance.cpm<=0?"good":"warn");
  metric("pacing",r.pacing,"pct",r.toDate.planned_spend===null?t("Plan à date non renseigné","Plan to date unavailable"):t("Attendu : ","Expected: ")+fmt(r.toDate.planned_spend,"money"),r.pacing===null?"":r.pacing>=95&&r.pacing<=105?"good":"warn");
  metric("views",r.actual.views_100,"num","VTR : "+fmt(r.ratios.vtr,"pct"));metric("cpv",r.ratios.cpv,"micro",t("Coût / vue complète","Cost per completed view"));
  metric("ctr",r.ratios.ctr,"pct",t("CPC lien : ","Link CPC: ")+fmt(r.ratios.cpc,"micro"));metric("roas",r.ratios.roas,"mult",t("CA attribué : ","Attributed revenue: ")+fmt(r.actual.revenue,"money"));
  const quality=[];if(r.missing)quality.push(t(num.format(r.missing)+" lignes attendues sans réalisé : volumes affichés partiels, écarts au plan suspendus.",num.format(r.missing)+" expected rows lack actuals: displayed volumes are partial; plan variances are suspended."));
  const missingMetrics=C.actualKeys.filter(k=>r.actual[k]===null);if(missingMetrics.length)quality.push(t("Métriques non disponibles sur tout le réalisé : ","Metrics unavailable across all actual rows: ")+missingMetrics.join(", ")+".");
  if(data.some(x=>x.date<=f.asof&&x.spend!==null&&(x.views_100!==null&&x.video_starts!==null&&x.views_100>x.video_starts||x.views_2s!==null&&x.views_2s>x.impressions||x.views_100!==null&&x.views_100>x.impressions)))quality.push(t("Certains compteurs vidéo dépassent leur dénominateur habituel : contrôlez les définitions de régie.","Some video counts exceed their usual denominator: check platform definitions."));
  if(!quality.length)quality.push(t("KPI recalculés à partir des volumes bruts. Les mesures d’événements multi-plateformes supposent des définitions compatibles.","KPIs recalculated from raw volumes. Cross-platform event metrics assume compatible definitions."));
  $("quality-note").textContent=quality.join(" ");
  stats($("pacing-detail"),[[t("Budget total planifié","Total planned budget"),fmt(p.budget,"money")],[t("Écart dépense à date","Spend variance to date"),signed(p.variance,"money")],[t("Budget restant","Remaining budget"),fmt(p.remaining,"money")],[t("Projection fin de plan","End-of-plan forecast"),fmt(p.forecast,"money")],[t("Rythme journalier requis","Required daily spend"),fmt(p.daily,"money")],[t("Jours restants","Days remaining"),fmt(p.left)]]);
  const daily=dailyPacing(data,f);chart($("pacing-chart"),daily,[{key:"actual",label:labels.actual},{key:"plan",label:labels.planned}],"money",t("Dépenses cumulées quotidiennes : réalisé et plan","Daily cumulative spend: actual and plan"));
  showTrend();showBreakdown();
  makeTable($("creative-table"),[t("Créative / plateforme / objectif","Creative / platform / objective"),labels.spend,"Imp.","Hook 2s","VTR 100%",t("Complétion","Completion"),"CPV 100%",t("Δ hook 7j/7j","Hook Δ 7d/7d")],creatives.map(g=>{
   const n=groupName(g,creativeKeys),r=g.result;return [{text:n[2],sub:n[0]+" · "+n[1]},fmt(r.actual.spend,"money"),fmt(r.actual.impressions),fmt(r.ratios.hook,"pct"),fmt(r.ratios.vtr,"pct"),fmt(r.ratios.completion,"pct"),fmt(r.ratios.cpv,"micro"),{text:signed(g.signal.change)+(g.signal.flag?" · "+t("À vérifier","Check"):""),cls:g.signal.flag?"warn":""}];
  }));
  const audiences=sortedGroups(data,["audience"],f);makeTable($("audience-table"),["Audience",labels.spend,"Imp.",t("Part imp.","Imp. share"),"CPM"],audiences.map(g=>[groupName(g,["audience"])[0],fmt(g.result.actual.spend,"money"),fmt(g.result.actual.impressions),fmt(C.div(g.result.actual.impressions,r.actual.impressions,100),"pct"),fmt(g.result.ratios.cpm,"money")]));
  showReach();renderLearnings();
 }
 function exportSummary(){
  if(!current)return;const {data,f,result:r,forecast:p,creatives}=current,reach=readReach();
  const out=[["PS Media Lab – Campaign Performance Monitor"],[t("Source","Source"),source==="demo"?t("Données fictives","Synthetic data"):t("CSV local","Local CSV")],[t("Périmètre","Scope"),scopeDescription(f)],[t("Début du plan","Plan start"),f.start],[t("Fin du plan","Plan end"),f.end],[t("Situation au","As of"),f.asof],[t("Réalisé complet","Actuals complete"),r.complete?t("Oui","Yes"):t("Non","No")],[t("Lignes sans réalisé","Rows missing actuals"),r.missing],[],[t("Indicateur","Metric"),t("Valeur","Value")]];
  for(const [k,v] of Object.entries({...r.actual,...r.ratios,planned_spend:r.plan.planned_spend,planned_impressions:r.plan.planned_impressions,planned_spend_to_date:r.toDate.planned_spend,planned_impressions_to_date:r.toDate.planned_impressions,planned_cpm:r.planCpm,pacing_pct:r.pacing,spend_variance_pct:r.variance.spend,impression_variance_pct:r.variance.impressions,cpm_variance_pct:r.variance.cpm,remaining_budget:p.remaining,daily_required:p.daily,end_forecast:p.forecast,unique_reach:reach.reach,frequency:reach.frequency,coverage_ratio_pct:reach.coverage,reach_warning:reach.error}))out.push([k,v]);
  const dim=$("breakdown-dimension").value;
  out.push([],["Breakdown / "+dim],["segment","spend","planned_spend_to_date","impressions","planned_impressions_to_date","cpm","planned_cpm","cpm_variance_pct","views_100","actuals_complete"]);
  sortedGroups(data,[dim],f).forEach(g=>{const x=g.result;out.push([groupName(g,[dim])[0],x.actual.spend,x.toDate.planned_spend,x.actual.impressions,x.toDate.planned_impressions,x.ratios.cpm,x.planCpm,x.variance.cpm,x.actual.views_100,x.complete?"yes":"no"]);});
  out.push([],["Creative analytics"],["platform","objective","creative","spend","impressions","hook_rate_pct","vtr100_pct","completion_pct","cpv100","hook_change_pct","fatigue_signal"]);
  creatives.forEach(g=>{const x=g.result;out.push([...groupName(g,["platform","objective","creative"]),x.actual.spend,x.actual.impressions,x.ratios.hook,x.ratios.vtr,x.ratios.completion,x.ratios.cpv,g.signal.change,g.signal.flag?"check":""]);});
  out.push([],["Audience delivery"],["audience","spend","impressions","impression_share_pct","cpm"]);
  sortedGroups(data,["audience"],f).forEach(g=>{const x=g.result;out.push([groupName(g,["audience"])[0],x.actual.spend,x.actual.impressions,C.div(x.actual.impressions,r.actual.impressions,100),x.ratios.cpm]);});
  out.push([],["Weekly trend"],["week_start","actuals_through","spend","planned_spend","impressions","planned_impressions","cpm","planned_cpm","hook_rate_pct","vtr100_pct","actuals_complete"]);
  C.weeks(data,f).filter(w=>!w.future).forEach(w=>{const x=w.result;out.push([w.start,w.actualEnd,x.actual.spend,x.toDate.planned_spend,x.actual.impressions,x.toDate.planned_impressions,x.ratios.cpm,x.planCpm,x.ratios.hook,x.ratios.vtr,x.complete?"yes":"no"]);});
  out.push([],["Learnings"]);for(const item of $("learnings").querySelectorAll(".mon-learning"))out.push([item.querySelector("h3").textContent,item.lastElementChild.textContent]);
  download("ps-media-lab-monitor-"+lang+".csv",C.csv(out,lang));
 }
 const errors={header:t("En-têtes invalides. Utilisez les neuf colonnes de base du modèle ; les six colonnes de performance complémentaires sont facultatives.","Invalid headers. Use the nine core template columns; the six additional performance columns are optional."),empty:t("Le fichier ne contient aucune ligne de données.","The file contains no data rows."),columns:t("Nombre de colonnes incohérent.","Inconsistent column count."),quotes:t("Guillemets CSV invalides.","Invalid CSV quotes."),date:t("Date invalide (AAAA-MM-JJ).","Invalid date (YYYY-MM-DD)."),label:t("Libellé vide, invalide ou ligne de total.","Empty or invalid label, or a total row."),number:t("Nombre invalide : valeurs positives ou nulles, compteurs entiers.","Invalid number: non-negative values, integer counts."),actual:t("Dépense et impressions sont toutes deux requises pour une ligne réalisée.","Spend and impressions are both required on an actual row."),emptyrow:t("Ligne sans plan ni réalisé.","Row has neither plan nor actuals."),duplicate:t("Doublon de date × plateforme × objectif × audience × créative.","Duplicate date × platform × objective × audience × creative."),range:t("Période maximale : 10 ans (3 660 jours).","Maximum period: 10 years (3,660 days)."),limit:t("Limite : 5 Mio et 50 000 lignes.","Limit: 5 MiB and 50,000 rows.")};
 $("csv-file").addEventListener("change",async e=>{
  const file=e.target.files?.[0],token=++loadToken;if(!file)return;
  try{
   if(file.size>5*1024*1024){const x=new Error("limit");x.code="limit";throw x;}
   const input=await file.text();if(token!==loadToken)return;const data=C.parseCsv(input);loadData(data,"csv");setStatus(t("CSV importé avec succès. Les données restent en mémoire sur cette page.","CSV imported successfully. Data remains in memory on this page."));
  }catch(err){if(token!==loadToken)return;setStatus(t("Import refusé : ","Import rejected: ")+(errors[err.code]||t("lecture du fichier impossible.","file could not be read."))+(err.row?t(" Ligne de données "," Data record ")+err.row+".":"")+(err.field?" ("+err.field+")":"")+t(" Les données précédentes sont conservées."," Previous data is retained."),true);}
  finally{if(token===loadToken)e.target.value="";}
 });
 $("demo-reset").addEventListener("click",()=>{++loadToken;$("csv-file").value="";setStatus("");loadData(C.demo(),"demo");});
 $("clear-data").addEventListener("click",()=>{++loadToken;$("csv-file").value="";loadData([],"empty");for(const id of ["pacing-detail","pacing-chart","trend-chart","breakdown-table","creative-table","audience-table","reach-result","learnings"])$(id).replaceChildren();$("reach-scope").textContent="";$("quality-note").textContent="";for(const id of ["spent","impressions","cpm","pacing","views","cpv","ctr","roas"])metric(id,null,"num");setStatus(t("Session effacée. Aucun fichier n’a été sauvegardé par le tableau de bord.","Session cleared. No file was stored by the dashboard."));});
 $("reset-filters").addEventListener("click",resetFilters);
 for(const key of [...C.dims,"start","end","asof"])$("filter-"+key).addEventListener("change",render);
 $("trend-metric").addEventListener("change",showTrend);$("breakdown-dimension").addEventListener("change",showBreakdown);
 for(const id of ["unique-reach","audience-potential"])$(id).addEventListener("input",()=>{reachSample=false;if(current)$("reach-scope").textContent=scopeDescription(current.f);showReach();});
 $("download-template").addEventListener("click",()=>download("ps-media-lab-template.csv",C.csv([C.columns],lang)));
 $("download-example").addEventListener("click",()=>download("ps-media-lab-demo.csv",dataCsv(C.demo())));
 $("export-summary").addEventListener("click",exportSummary);
 // Independent navigation: do not load the site's analytics or consent scripts.
 const menu=document.querySelector(".menu-toggle"),nav=$("navigation");
 if(menu&&nav){
  document.documentElement.classList.add("js");menu.hidden=false;
  const setMenu=open=>{menu.setAttribute("aria-expanded",String(open));nav.classList.toggle("is-open",open);const span=menu.querySelector("span");if(span)span.textContent=open?"−":"+";};
  menu.addEventListener("click",()=>setMenu(menu.getAttribute("aria-expanded")!=="true"));
  nav.querySelectorAll("a").forEach(a=>a.addEventListener("click",()=>setMenu(false)));
  document.addEventListener("keydown",event=>{if(event.key==="Escape"&&menu.getAttribute("aria-expanded")==="true"){setMenu(false);menu.focus();}});
 }
 const top=$("mon-top"),updateTop=()=>{top.hidden=window.scrollY<450;};window.addEventListener("scroll",updateTop,{passive:true});updateTop();
 loadData(C.demo(),"demo");
})();

/* Shared FR/EN calculation engine. No network, DOM or storage. */
window.PSMonitorCore = (function createCore(){
 "use strict";
 const columns=["date","platform","objective","audience","creative","planned_spend","planned_impressions","spend","impressions","video_starts","views_2s","views_100","clicks","conversions","revenue"];
 const dims=columns.slice(1,5), planKeys=columns.slice(5,7), actualKeys=columns.slice(7), moneyKeys=new Set(["planned_spend","spend","revenue"]);
 const DAY=86400000;
 const error=(code,row=0,field="")=>{const e=new Error(code);e.code=code;e.row=row;e.field=field;throw e;};
 const dateMs=s=>{if(typeof s!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(s))return NaN;const n=Date.parse(s+"T00:00:00Z");return Number.isFinite(n)&&new Date(n).toISOString().slice(0,10)===s?n:NaN;};
 const iso=n=>new Date(n).toISOString().slice(0,10);
 const addDays=(s,n)=>iso(dateMs(s)+n*DAY);
 const days=(a,b)=>Math.round((dateMs(b)-dateMs(a))/DAY)+1;
 const roundMoney=n=>Math.round((n+Number.EPSILON)*100)/100;
 const div=(a,b,m=1)=>a!==null&&b!==null&&b>0?a/b*m:null;
 const delta=(a,b)=>a!==null&&b!==null&&b>0?(a/b-1)*100:null;
 const sum=(rows,key)=>rows.length&&rows.every(r=>Number.isFinite(r[key]))?rows.reduce((s,r)=>s+r[key],0):null;
 const diff=(a,b)=>a!==null&&b!==null?a-b:null;
 function splitCsv(input,separator){
  let rows=[],row=[],cell="",state=0;
  const pushCell=()=>{row.push(cell);cell="";state=0;if(row.length>80)error("columns",rows.length+1);};
  const pushRow=()=>{pushCell();if(row.some(v=>v.trim()!==""))rows.push(row);row=[];if(rows.length>50001)error("limit");};
  for(let i=0;i<input.length;i++){
   const ch=input[i];
   if(state===1){if(ch==='"'){if(input[i+1]==='"'){cell+='"';i++;}else state=2;}else cell+=ch;continue;}
   if(ch===separator){pushCell();continue;}
   if(ch==="\n"||ch==="\r"){if(ch==="\r"&&input[i+1]==="\n")i++;pushRow();continue;}
   if(state===2){if(ch===" "||ch==="\t")continue;error("quotes",rows.length+1);}
   if(ch==='"'){if(cell.trim()!=="")error("quotes",rows.length+1);cell="";state=1;continue;}
   cell+=ch;
  }
  if(state===1)error("quotes",rows.length+1);
  if(cell!==""||row.length||state===2)pushRow();
  return rows;
 }
 function parseCsv(input,bench=false){
  if(typeof input!=="string"||input.length>5*1024*1024)error("limit");
  input=input.replace(/^\uFEFF/,"");
  let table=null,header=null,parseFailure=null;
  for(const delim of [";",","]){
   try{
    const rows=splitCsv(input,delim);if(!rows.length)continue;
    const h=rows[0].map(x=>x.trim().toLowerCase());
    if(bench)for(let i=0;i<h.length;i++)h[i]=({optimisation:'optimization',campaign_id:'campaign',campagne:'campaign',plateforme:'platform',objectif:'objective'})[h[i]]||h[i];
    if(columns.slice(0,9).every(x=>h.includes(x))||(bench&&["platform","objective","spend","impressions"].every(x=>h.includes(x)))){table=rows;header=h;break;}
   }catch(e){parseFailure=e;}
  }
  if(!table){if(parseFailure&&parseFailure.code==="limit")throw parseFailure;error("header");}
  if(new Set(header).size!==header.length)error("header");
  if(table.length<2)error("empty");
  const index=new Map(header.map((h,i)=>[h,i]));
  const labels=bench?[...dims,"campaign","optimization","format","placement"].filter(k=>index.has(k)&&table.slice(1).some(row=>row[index.get(k)]?.trim())):dims;
  if(bench&&(!labels.includes("platform")||!labels.includes("objective")))error("label");
  const dated=!bench||(index.has("date")&&table.slice(1).some(row=>row[index.get("date")]?.trim()));
  const seen=new Set(),out=[];
  for(let i=1;i<table.length;i++){
   const row=table[i],line=i+1;if(row.length!==header.length)error("columns",line);
   const get=k=>index.has(k)?row[index.get(k)].trim():"";
   const date=get("date");if(dated&&!Number.isFinite(dateMs(date)))error("date",line,"date");
   const obj={date};
   for(const key of labels){const val=get(key);if(!val||val.length>150||/[\u0000-\u001f\u007f]/.test(val)||/^(total|grand total|total général)$/i.test(val))error("label",line,key);obj[key]=val;}
   for(const key of [...planKeys,...actualKeys]){
    const raw=get(key).replace(/[\u00A0\u202F ]/g,"");
    if(raw===""){obj[key]=null;continue;}
    if(!/^\d+(?:[.,]\d+)?$/.test(raw))error("number",line,key);
    const n=Number(raw.replace(",","."));
    if(!Number.isFinite(n)||n<0||n>1e10||(!moneyKeys.has(key)&&!Number.isSafeInteger(n)))error("number",line,key);
    obj[key]=n;
   }
   const actual=actualKeys.some(k=>obj[k]!==null);
   if(actual&&(obj.spend===null||obj.impressions===null))error("actual",line);
   if(!actual&&planKeys.every(k=>obj[k]===null))error("emptyrow",line);
   if(bench&&!actual)continue;
   const key=JSON.stringify([date,...labels.map(k=>obj[k])]);if(dated&&(!bench||labels.includes('campaign')||dims.every(k=>labels.includes(k)))&&seen.has(key))error("duplicate",line);seen.add(key);
   out.push(obj);
  }
  if(bench&&!out.length)error("empty");
  if(!dated)return out;
  const dates=out.map(r=>r.date).sort();if(days(dates[0],dates[dates.length-1])>3660)error("range");
  return out.sort((a,b)=>a.date.localeCompare(b.date));
 }
 function bounds(rows){
  if(!rows.length)return null;
  let min=rows[0].date,max=min,asof=null;
  for(const r of rows){if(r.date<min)min=r.date;if(r.date>max)max=r.date;if(r.spend!==null&&(!asof||r.date>asof))asof=r.date;}
  return {min,max,asof:asof||min};
 }
 function filtered(rows,filters){
  return rows.filter(r=>r.date>=filters.start&&r.date<=filters.end&&dims.every(k=>!filters[k]||r[k]===filters[k]));
 }
 function calculate(rows,asof){
  const elapsed=rows.filter(r=>r.date<=asof),observed=elapsed.filter(r=>r.spend!==null&&r.impressions!==null),missing=elapsed.length-observed.length;
  const plan=Object.fromEntries(planKeys.map(k=>[k,sum(rows,k)])),toDate=Object.fromEntries(planKeys.map(k=>[k,sum(elapsed,k)]));
  const actual=Object.fromEntries(actualKeys.map(k=>[k,sum(observed,k)]));
  const complete=elapsed.length>0&&missing===0;
  const ratios={cpm:div(actual.spend,actual.impressions,1000),cpv:div(actual.spend,actual.views_100),ctr:div(actual.clicks,actual.impressions,100),cpc:div(actual.spend,actual.clicks),hook:div(actual.views_2s,actual.impressions,100),vtr:div(actual.views_100,actual.impressions,100),completion:div(actual.views_100,actual.video_starts,100),cpa:div(actual.spend,actual.conversions),roas:div(actual.revenue,actual.spend)};
  const planCpm=div(toDate.planned_spend,toDate.planned_impressions,1000);
  const variance={spend:complete?delta(actual.spend,toDate.planned_spend):null,impressions:complete?delta(actual.impressions,toDate.planned_impressions):null,cpm:complete?delta(ratios.cpm,planCpm):null};
  return {plan,toDate,actual,ratios,planCpm,variance,pacing:complete?div(actual.spend,toDate.planned_spend,100):null,complete,missing,observed:observed.length,elapsed:elapsed.length,rows:rows.length};
 }
 function forecast(result,filters){
  const total=days(filters.start,filters.end),elapsed=days(filters.start,filters.asof),left=total-elapsed,spend=result.actual.spend,budget=result.plan.planned_spend;
  const reliable=result.complete&&total>0&&elapsed>0&&left>=0;
  return {total,elapsed,left,budget,remaining:reliable?diff(budget,spend):null,daily:reliable&&left>0&&budget!==null&&spend!==null?Math.max(0,budget-spend)/left:null,forecast:reliable&&spend!==null?spend/elapsed*total:null,expected:result.toDate.planned_spend,spent:spend,variance:reliable?diff(spend,result.toDate.planned_spend):null};
 }
 function groups(rows,fields){
  const map=new Map();
  for(const r of rows){const labels=fields.map(k=>r[k]),key=JSON.stringify(labels);if(!map.has(key))map.set(key,{labels,rows:[]});map.get(key).rows.push(r);}
  return [...map.values()];
 }
 function weeks(rows,filters){
  const count=days(filters.start,filters.end),byWeek=new Map();
  for(const r of rows){const i=Math.floor((dateMs(r.date)-dateMs(filters.start))/DAY/7);if(!byWeek.has(i))byWeek.set(i,[]);byWeek.get(i).push(r);}
  let planCum=0,actualCum=0,planValid=true,actualValid=true;
  const out=[];
  for(let i=0;i<Math.ceil(count/7);i++){
   const start=addDays(filters.start,i*7),end=addDays(start,Math.min(7,count-i*7)-1),future=start>filters.asof,partial=!future&&end>filters.asof;
   const source=byWeek.get(i)||[],actualEnd=partial?filters.asof:end;
   const r=calculate(source,filters.asof);
   if(source.length===0){/* A day/week without rows is unscheduled under the CSV convention. */}
   else if(r.plan.planned_spend===null)planValid=false;else planCum+=r.plan.planned_spend;
   if(!future&&source.some(x=>x.date<=filters.asof)){if(!r.complete||r.actual.spend===null)actualValid=false;else actualCum+=r.actual.spend;}
   const planForActual=r.toDate.planned_spend;
   out.push({start,end,actualEnd,future,partial,result:r,planCum:planValid?planCum:null,actualCum:!future&&actualValid?actualCum:null,planForActual});
  }
  return out;
 }
 function creativeSignal(rows,filters){
  const previousStart=addDays(filters.asof,-13),split=addDays(filters.asof,-7),recentStart=addDays(filters.asof,-6);
  if(previousStart<filters.start)return {change:null,flag:false};
  const a=calculate(rows.filter(r=>r.date>=previousStart&&r.date<=split),split);
  const b=calculate(rows.filter(r=>r.date>=recentStart&&r.date<=filters.asof),filters.asof);
  const eligible=a.complete&&b.complete&&a.actual.impressions>=10000&&b.actual.impressions>=10000&&a.ratios.hook!==null&&a.ratios.hook>0&&b.ratios.hook!==null;
  const change=eligible?delta(b.ratios.hook,a.ratios.hook):null;
  return {change,flag:change!==null&&change<=-15,old:a.ratios.hook,recent:b.ratios.hook};
 }
 function reachStats(impressions,reach,potential){
  if(reach===null)return {reach:null,frequency:null,coverage:null,error:null};
  if(!Number.isSafeInteger(reach)||reach<0||impressions===null||reach>impressions||(reach===0&&impressions>0))return {reach:null,frequency:null,coverage:null,error:"reach"};
  if(potential!==null&&(!Number.isSafeInteger(potential)||potential<=0))return {reach:null,frequency:null,coverage:null,error:"potential"};
  return {reach,frequency:div(impressions,reach),coverage:div(reach,potential,100),error:potential!==null&&reach>potential?"overpotential":null};
 }
 function csv(rows,lang="en"){
  const delim=lang==="fr"?";":",";
  const cell=v=>{
   if(v===null||v===undefined)return '""';
   let s=typeof v==="number"?(lang==="fr"?String(v).replace(".",","):String(v)):String(v);
   if(typeof v!=="number"&&/^[\s]*[=+\-@\t\r\n]/.test(s))s="'"+s;
   return '"'+s.replace(/"/g,'""')+'"';
  };
  return "\uFEFF"+rows.map(row=>row.map(cell).join(delim)).join("\r\n");
 }
 function demo(){
  const rows=[],start="2026-09-07",platforms=[["Meta",.45,4.5],["TikTok",.35,3.3],["Snapchat",.2,5.1]],objectives=[["Reach",.5,.87],["Video Views",.3,1.15],["Sales",.2,1.4]],audiences=[["Core audience",.65],["Interest audience",.35]],creatives=[["Brand 6s",.5],["Product 10s",.5]];
  for(let d=0;d<42;d++)for(let pi=0;pi<platforms.length;pi++)for(let oi=0;oi<objectives.length;oi++)for(let ai=0;ai<audiences.length;ai++)for(let ci=0;ci<creatives.length;ci++){
   const [platform,pw,pc]=platforms[pi],[objective,ow,oc]=objectives[oi],[audience,aw]=audiences[ai],[creative,cw]=creatives[ci];
   const plan=roundMoney(2000*pw*ow*aw*cw*(d<14?1.15:d<28?1:.85)),plannedCPM=pc*oc;
   const row={date:addDays(start,d),platform,objective,audience,creative,planned_spend:plan,planned_impressions:Math.round(plan/plannedCPM*1000)};
   if(d<32){
    const wobble=1+(((d*13+pi*7+oi*3+ai*5+ci*2)%9)-4)*.014;
    const spend=roundMoney(plan*(.91+pi*.045+oi*.018)*wobble),cpm=plannedCPM*(1.16-.011*d+pi*.018)*wobble;
    const imp=Math.round(spend/cpm*1000),starts=Math.round(imp*(.66+pi*.05)),hook=(.16+pi*.032+oi*.024+ci*.016)*(pi===1&&ci===1&&d>=25?.70:1)*(1+((d%5)-2)*.018);
    const v2=Math.min(starts,Math.round(imp*hook)),v100=Math.min(v2,Math.round(v2*(ci===0?.37:.25)*(1+oi*.12)));
    const clicks=Math.round(imp*(.0038+oi*.003+ai*.0007)),conversions=Math.round(clicks*(.014+oi*.012)),revenue=roundMoney(conversions*(52+pi*5+ci*3));
    Object.assign(row,{spend,impressions:imp,video_starts:starts,views_2s:v2,views_100:v100,clicks,conversions,revenue});
   }else for(const k of actualKeys)row[k]=null;
   rows.push(row);
  }
  return rows;
 }
 return {columns,dims,planKeys,actualKeys,dateMs,iso,addDays,days,div,delta,parseCsv,bounds,filtered,calculate,forecast,groups,weeks,creativeSignal,reachStats,csv,demo};
})();

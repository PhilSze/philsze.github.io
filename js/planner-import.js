/* Local OOXML reader. Only worksheet values, workbook relationships and shared
   strings are read. No formula evaluation, remote resources, macros or HTML. */
window.ReadMediaBook=(()=>{
  'use strict';
  const decode=bytes=>new TextDecoder().decode(bytes);
  const norm=v=>String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9%]+/g,' ').trim();
  const fail=()=>{throw Error('format')};
  const tags=(node,name)=>node.getElementsByTagNameNS('*',name);
  async function archive(file){
    if(file.size>32*1024*1024)throw Error('size');
    const buf=await file.arrayBuffer(),dv=new DataView(buf),u16=n=>dv.getUint16(n,true),u32=n=>dv.getUint32(n,true);
    let pos=buf.byteLength-22;
    while(pos>=0&&pos>buf.byteLength-65560&&u32(pos)!==0x06054b50)pos--;
    if(pos<0||u32(pos)!==0x06054b50)fail();
    const count=u16(pos+10),entries=new Map();
    if(count>4000)throw Error('size');
    pos=u32(pos+16);
    for(let i=0;i<count;i++){
      if(u32(pos)!==0x02014b50)fail();
      const n=u16(pos+28),path=decode(new Uint8Array(buf,pos+46,n));
      entries.set(path,[u32(pos+42),u32(pos+20),u16(pos+10),u32(pos+24)]);
      pos+=46+n+u16(pos+30)+u16(pos+32);
    }
    let left=64*1024*1024;
    return async path=>{
      if(!entries.has(path))return null;
      const [offset,length,method,size]=entries.get(path);
      if(size>left||size>24*1024*1024)throw Error('size');
      if(u32(offset)!==0x04034b50||![0,8].includes(method))fail();
      const start=offset+30+u16(offset+26)+u16(offset+28);
      let stream=new Blob([new Uint8Array(buf,start,length)]).stream();
      if(method===8)stream=stream.pipeThrough(new DecompressionStream('deflate-raw'));
      const reader=stream.getReader(),out=new Uint8Array(size);
      let used=0;
      for(;;){
        const {done,value}=await reader.read();
        if(done)break;
        if(used+value.length>size){await reader.cancel();fail();}
        out.set(value,used);used+=value.length;
      }
      left-=size;
      const xml=decode(out);
      if(used!==size||/<!DOCTYPE|<!ENTITY/i.test(xml))fail();
      const doc=new DOMParser().parseFromString(xml,'application/xml');
      if(tags(doc,'parsererror').length)fail();
      return doc;
    };
  }
  const fields={
    spend:'depenses|cout media|total spent|amount spent eur|montant depense eur|montant depense|spend|net media|media spend|cost|depenses reelles',
    imp:'impressions|impressions reelles|impr',reach:'reach|couverture|portee|reach deduplique',
    platform:'plateforme|platform|plateforme et format|regie|partner',format:'format|placement|campaign|plateforme et format|ad set type',
    segment:'audience|segment|ad set name|ad group name|nom groupe brut|nom du groupe d annonces',
    creative:'creative|creation|ad name|nom de l annonce|nom annonce brut|annonce',
    campaign:'activation|campagne|campaign name|nom de la campagne|marque|volet|phase',
    objective:'objectif|objective|ad set objective|optimisation',period:'mois|phase|vague|flight|volet',
    clicks:'clics destination|link clicks|clics lien|clics sur un lien|clics|clicks',
    two:'vues 2 secondes|vues 2s tiktok|vues 2 s|vues de 2 secondes de la video|2 second continuous video plays|2 s',
    three:'vues 3s meta|vues 3 s|3 second video plays',thru:'thruplays meta|thruplays|15 second thruplays',
    views:'vues 6 secondes|vues 6s tiktok|vues 6s|vues 6 s|vues de 6 secondes de la video|6 s',
    fifteen:'vues 15s payantes|vues 15 secondes|vues 15s|15 s',results15:'resultats 15 secondes|resultats 15s tiktok',
    full:'vues completes|video completions|vues 100%|video plays at 100%|vues de la video a 100 %|100%',
    lpv:'lpv|landing page views|vues de page de destination',atc:'atc|ajouts au panier|adds to cart',
    conversions:'leads retenus|leads|achats|purchases|conversions',rawLeads:'leads',sales:'revenue|ca|chiffre d affaires|valeur de conversion des achats',
    currency:'currency|devise|account currency'
  };
  const numeric=['spend','imp','reach','clicks','two','three','thru','views','fifteen','results15','full','lpv','atc','conversions','rawLeads','sales'];
  const num=v=>{
    if(v==null||v==='')return null;
    const s=String(v).replace(/[\s€]/g,'').replace(',','.');
    return /^\d+(?:\.\d+)?(?:e[+-]?\d+)?$/i.test(s)&&+s<=1e14?+s:null;
  };
  function scan(sheet,grid){
    const choices=[];
    for(let i=0;i<Math.min(300,grid.length);i++){
      const header=grid[i].cells.map(norm);
      if(!header.includes('impressions')&&!header.includes('impressions reelles')&&!header.includes('impr'))continue;
      const idx={};
      for(const [k,names] of Object.entries(fields)){
        for(const name of names.split('|')){
          const col=header.indexOf(name);
          if(col>=0){idx[k]=col;break;}
        }
      }
      if(idx.spend==null||idx.imp==null||(!('platform'in idx)&&!('creative'in idx)&&!('campaign'in idx)))continue;
      const rows=[],linkedin=header.includes('ad set objective')&&header.includes('total spent');
      let last=grid[i].n,skipped=0;
      for(let j=i+1;j<grid.length;j++){
        const {cells,n}=grid[j];
        if(n>last+1||norm(cells[idx.imp])==='impressions')break;
        last=n;
        if(!cells.some(v=>v!=null&&v!==''))break;
        const val=k=>String(cells[idx[k]]??'').trim().slice(0,200);
        if(cells.slice(0,6).some(v=>/^(grand total|total|sous total|subtotal|toutes)( |$)/.test(norm(v)))){skipped++;continue;}
        const r={};
        for(const k of numeric)r[k]=num(cells[idx[k]]);
        if(r.spend==null||r.imp==null||val('currency')&&!/^EUR$/i.test(val('currency'))){skipped++;continue;}
        for(const k of ['campaign','format','segment','creative','objective','period'])r[k]=val(k);
        let platform=val('platform')||(linkedin?'LinkedIn':header.includes('thruplays')||header.includes('link clicks')?'Meta':header.includes('clics destination')?'TikTok':'');
        const match=platform.match(/^(TikTok|Meta|Facebook|Instagram|Snapchat|LinkedIn|Pinterest|YouTube|Reddit|X)\b/i);
        r.platform=match?(/facebook|instagram/i.test(match[1])?'Meta':match[1]):platform;
        if(idx.format===idx.platform&&platform)r.format=platform.slice(r.platform.length).trim();
        r.event=idx.conversions==null?'':String(grid[i].cells[idx.conversions]);
        rows.push(r);
      }
      if(rows.length){
        const score=(idx.creative!=null?1000:0)+(idx.platform!=null?200:0)+(linkedin?200:0)+Math.min(rows.length,100);
        choices.push({sheet,start:grid[i].n,end:last,rows,score,skipped,headers:Object.fromEntries(Object.entries(idx).map(([k,j])=>[k,String(grid[i].cells[j])]))});
      }
    }
    return choices;
  }
  return async file=>{
    const xml=await archive(file);
    const book=await xml('xl/workbook.xml'),rels=await xml('xl/_rels/workbook.xml.rels');
    if(!book||!rels)fail();
    const shared=await xml('xl/sharedStrings.xml');
    const rich=x=>Array.from(tags(x,'t'),v=>v.textContent).join('');
    const strings=shared?Array.from(tags(shared,'si'),rich):[];
    const paths=new Map(Array.from(tags(rels,'Relationship'),r=>[r.getAttribute('Id'),r.getAttribute('Target')]));
    const sheets=Array.from(tags(book,'sheet'),node=>({name:node.getAttribute('name'),path:paths.get(node.getAttribute('r:id')||Array.from(node.attributes).find(a=>a.localName==='id')?.value)}));
    const priority=s=>/^(data social|data|datas|donnees|semaines|actuals|realise|raw data)$/.test(norm(s.name));
    sheets.sort((a,b)=>Number(priority(b))-Number(priority(a)));
    let best;
    for(const s of sheets){
      if(!s.path||/^(forecast|previsions|plan|brief|scenarios|schedule|calendrier)$/.test(norm(s.name)))continue;
      const path=s.path.startsWith('/')?s.path.slice(1):'xl/'+s.path;
      if(!/^xl\/worksheets\/[^/]+\.xml$/.test(path))continue;
      const doc=await xml(path);
      if(!doc)continue;
      const grid=[];
      for(const row of tags(doc,'row')){
        const cells=[];
        for(const cell of tags(row,'c')){
          const letters=(cell.getAttribute('r')||'').match(/^[A-Z]+/)?.[0];
          const col=letters?[...letters].reduce((a,c)=>a*26+c.charCodeAt(0)-64,0)-1:cells.length;
          if(col>255)continue;
          const type=cell.getAttribute('t'),v=tags(cell,'v')[0]?.textContent;
          cells[col]=type==='s'?strings[+v]:type==='inlineStr'?rich(cell):v;
        }
        grid.push({n:+row.getAttribute('r')||grid.length+1,cells});
      }
      const top=scan(s.name,grid).sort((a,b)=>b.score-a.score)[0];
      if(top&&(!best||top.score>best.score))best=top;
      if(top&&priority(s))break;
    }
    if(!best)throw Error('headers');
    return best;
  };
})();

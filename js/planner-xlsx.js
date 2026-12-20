/* Offline XLSX export. Small OOXML workbook in a standard, uncompressed ZIP.
   Text uses inline strings only. Every formula has a numeric cached value. */
(function(root,build){
  if(typeof module==='object'&&module.exports)module.exports=build(require('./planner-core.js'));
  else root.PlannerXLSX=build(root.MediaPlan);
})(this,function(C){
  'use strict';
  function zip(files){
    const encode=s=>new TextEncoder().encode(s);
    const ints=(...values)=>Uint8Array.from(values.flatMap(v=>[v&255,v>>>8&255]));
    const uint=v=>ints(v,v>>>16);
    const chunks=[],directory=[];
    let offset=0,size=0;
    for(const [name,xml] of Object.entries(files)){
      const path=encode(name),data=encode(xml);
      let crc=-1;
      for(const byte of data){
        crc^=byte;
        for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);
      }
      const fields=[...ints(20,0,0,0,0x21),...uint(~crc),...uint(data.length),...uint(data.length),...ints(path.length,0)];
      const local=Uint8Array.from([...uint(0x04034b50),...fields,...path]);
      const central=Uint8Array.from([...uint(0x02014b50),...ints(20),...fields,...ints(0,0,0,0,0),...uint(offset),...path]);
      chunks.push(local,data);directory.push(central);
      size+=central.length;offset+=local.length+data.length;
    }
    const count=directory.length;
    const end=Uint8Array.from([...uint(0x06054b50),...ints(0,0,count,count),...uint(size),...uint(offset),0,0]);
    const file=new Uint8Array(offset+size+end.length);
    let at=0;
    for(const part of [...chunks,...directory,end]){file.set(part,at);at+=part.length;}
    return file;
  }
  const xml=s=>String(s).replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g,'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  const main='http://schemas.openxmlformats.org/spreadsheetml/2006/main';
  const rel='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  const pkg='http://schemas.openxmlformats.org/package/2006/relationships';
  const type='application/vnd.openxmlformats-officedocument.spreadsheetml.';
  const col=n=>(n>26?col(Math.floor((n-1)/26)):'')+String.fromCharCode(65+(n-1)%26);
  const excelDay=s=>C.numberOfDay(s)+25569;
  function styles(){
    const fmt=['#,##0.00" €";[Red](#,##0.00" €");"–"','0.0%','dd mmm yyyy','0.000','0.000%'];
    const formats=[0,3,164,165,166,2,167,168];
    const fonts=[['203834',11],['FFFFFF',16],['FFFFFF',10],['16473C',11],['1B59AE',11],['466159',10]];
    const fills=['173D3A','24655B','DFEEE6','EDF5FF','F1F4F0'];
    const xfs=[[0,0,0],[1,2,0],[2,3,0],[5,6,0]];
    for(const [font,fill] of [[0,0],[4,5],[3,4]])for(const format of formats)xfs.push([font,fill,format]);
    return `<styleSheet xmlns="${main}"><numFmts count="${fmt.length}">${fmt.map((f,i)=>`<numFmt numFmtId="${164+i}" formatCode="${xml(f)}"/>`).join('')}</numFmts>
      <fonts count="${fonts.length}">${fonts.map(([color,size],i)=>`<font>${i>0&&i<4?'<b/>':''}<sz val="${size}"/><color rgb="FF${color}"/><name val="Calibri"/></font>`).join('')}</fonts>
      <fills count="7"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>${fills.map(c=>`<fill><patternFill patternType="solid"><fgColor rgb="FF${c}"/><bgColor indexed="64"/></patternFill></fill>`).join('')}</fills>
      <borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>
      <cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
      <cellXfs count="${xfs.length}">${xfs.map(([font,fill,fmt],i)=>`<xf numFmtId="${fmt}" fontId="${font}" fillId="${fill}" borderId="0" xfId="0" applyFont="1" applyFill="1" applyNumberFormat="1" applyAlignment="1"><alignment vertical="center" ${i===2||i===3?'wrapText="1"':'shrinkToFit="1"'}/></xf>`).join('')}</cellXfs>
      <cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
  }
  const cell=(value,style=4,formula)=>({value,style,formula});
  const fx=(formula,value,style=5)=>cell(value,style,formula);
  const inputs=(value,style)=>cell(value,style+8);
  const title=text=>cell(text,1);
  const note=text=>cell(text,3);
  const headers=values=>values.map(v=>cell(v,2));
  function sheet(widths,freezeX,freezeY){
    const data=[],merges=[];
    function row(n,items,h=23){
      const cells=items.map((entry,i)=>{
        if(entry==null)return '';
        const {value,style,formula}=typeof entry==='object'?entry:cell(entry);
        const attr=`r="${col(i+1)}${n}" s="${style}"`;
        if(typeof value==='string'){
          if(formula)return `<c ${attr} t="str"><f>${xml(formula)}</f><v>${xml(value)}</v></c>`;
          return `<c ${attr} t="inlineStr"><is><t xml:space="preserve">${xml(value)}</t></is></c>`;
        }
        if(!Number.isFinite(value))throw Error('Missing numeric value');
        return `<c ${attr}>${formula?'<f>'+xml(formula)+'</f>':''}<v>${value}</v></c>`;
      });
      data.push(`<row r="${n}" ht="${h}" customHeight="1">${cells.join('')}</row>`);
    }
    function banner(n,value,end=widths.length,height=32){
      row(n,[value],height);merges.push('A'+n+':'+col(end)+n);
    }
    function output(){
      const pane=freezeY?`<pane ${freezeX?'xSplit="'+freezeX+'"':''} ySplit="${freezeY}" topLeftCell="${col(freezeX+1)}${freezeY+1}" activePane="${freezeX?'bottomRight':'bottomLeft'}" state="frozen"/>`:'';
      return `<worksheet xmlns="${main}"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><sheetViews><sheetView workbookViewId="0" showGridLines="0">${pane}</sheetView></sheetViews>
        <cols>${widths.map((v,i)=>`<col min="${i+1}" max="${i+1}" width="${v}" customWidth="1"/>`).join('')}</cols><sheetData>${data.join('')}</sheetData>
        <mergeCells count="${merges.length}">${merges.map(r=>'<mergeCell ref="'+r+'"/>').join('')}</mergeCells>
        <pageMargins left="0.35" right="0.35" top="0.5" bottom="0.5" header="0.2" footer="0.2"/><pageSetup orientation="landscape" paperSize="8" fitToWidth="1" fitToHeight="0"/></worksheet>`;
    }
    return {row,banner,output};
  }
  return function exportPlan(p,en){
    const {t,labels:L,scenarios,objectives}=C.dictionary(en);
    const names=['Brief','Plan','Scenarios',t('Calendrier','Schedule')];
    const cases=[0,1,2].map(i=>C.calculate(p,i)),selected=cases[p.active],x=selected.total;
    const count=p.rows.length,s=p.active+5;
    const brief=sheet([25,20,22,18,24,18,18],0,0);
    brief.banner(1,title('PS Media Planner   /   '+p.name),7,41);
    brief.banner(2,note(p.target+'   ·   '+scenarios[p.active]));
    brief.banner(3,note(p.goal),7,42);
    brief.row(5,headers([t('Hypothèses','Assumptions'),L.audience,'','Overlap',L.scenario,t('Indice','Index'),'']),30);
    brief.row(6,[t('Cible commune','Audience'),inputs(p.audience,5),t('Recouvrement','Overlap'),inputs(p.overlap/100,7),scenarios[p.active],fx('Scenarios!B'+s,selected.scale,7)]);
    brief.row(8,headers([L.fees,L.charges[0],t('Unité','Unit'),L.charges[1],t('Unité','Unit'),L.charges[2],L.fixed]),28);
    brief.row(9,['CPM (€)',inputs(p.fees[0],10),'€ / 1 000',inputs(p.fees[1],10),'€ / 1 000',inputs(p.fees[2],10),inputs(p.fixed,6)]);
    brief.row(11,headers([t('Projection','Projection'),L.spend,L.fees,L.gross,L.reach,L.coverage,L.frequency]),33);
    const ref=(k,v,style)=>fx('Scenarios!'+k+s,v,style+16);
    brief.row(12,[cell(scenarios[p.active],20),ref('C',x.spend,6),ref('D',x.fees,6),ref('E',x.gross,6),ref('G',x.reach,5),ref('H',x.coverage/100,7),ref('I',x.frequency,9)],31);
    brief.row(14,headers(['',L.imp,L.views,L.clicks,L.conversions,'CPA (€)','CPM (€)']));
    brief.row(15,[t('Volumes et coûts','Volume and cost'),ref('F',x.imp,5),ref('J',x.views,5),ref('K',x.clicks,5),ref('L',x.conversions,5),ref('M',x.cpa,6),fx('IF(B15=0,0,B12*1000/B15)',x.cpm,22)]);
    brief.banner(17,note(t('En bleu, les hypothèses à modifier. Dans Plan, les frais activés valent 1. Saisissez 0 pour les désactiver. Les pourcentages se saisissent avec le signe %.','Blue cells are inputs. In Plan, fees are enabled with 1 and disabled with 0. Enter percentages with the % symbol.')),7,38);
    brief.banner(18,note(t('Les scénarios conservent le mix et les taux. Le recouvrement varie entre indépendance des audiences (0 %) et inclusion complète (100 %).','Scenarios hold the split and rates constant. Overlap ranges from independent audiences (0%) to full nesting (100%).')),7,36);
    brief.banner(19,note(t('Les volumes affichés sont arrondis. Les vues à 6 s et les clics sont calculés sur impressions, les conversions sur clics. Un coût à dénominateur nul est affiché par un tiret.','Displayed volumes are rounded. Views and clicks are impression-based. Conversion rates apply to clicks. A dash indicates a zero cost or missing denominator.')),7,38);
    const sheetPlan=sheet([18,19,17,17,19,14,14,17,13,13,13,14,10,10,19,18,17,16,16,16,16,16,16,16,19],2,4);
    sheetPlan.banner(1,title(t('01   /   Plan média','01   /   Media plan')+'   ·   '+scenarios[p.active]),10);
    sheetPlan.banner(2,note(t('Colonnes A à N modifiables. Les montants à partir de O suivent le scénario retenu. Les frais fixes figurent uniquement dans le total.','Edit columns A through N. Outputs from O follow the selected scenario. Fixed fees are included only in the total.')),12);
    sheetPlan.row(4,headers([L.platform,L.objective,L.start,L.end,t('Net de base','Base net'),'CPM (€)',t('Fréq. cible','Target freq.'),L.potential,'VTR 6s','CTR','CVR',...L.charges,L.spend,L.imp,t('Reach ligne','Line reach'),L.frequency,L.views,L.clicks,L.conversions,...L.charges.map(v=>v+' (€)'),L.gross]),32);
    const compare=sheet([19,14,19,18,19,18,18,19,16,17,16,16,16,16,16],1,4);
    compare.banner(1,title(t('02   /   Comparaison des budgets','02   /   Budget scenarios')),10);
    compare.banner(2,note(t('Les trois scénarios sont recalculés séparément. La couverture dédupliquée est une estimation fondée sur le recouvrement du brief.','Each budget is calculated independently. Unique reach is modelled using the brief’s overlap assumption.')),10);
    compare.row(4,headers([L.scenario,t('Indice','Index'),L.spend,L.fees,L.gross,L.imp,L.reach,L.coverage,L.frequency,L.views,L.clicks,L.conversions,'CPA']),32);
    const start=i=>12+i*(count+3);
    const detailCols=['C','F','G','I','J','K','L','M','N','O','E'];
    const rowValues=r=>[r.spend,r.imp,r.reach,r.actual,r.views,r.clicks,r.conversions,...r.costs,r.gross];
    const rowStyles=[6,5,5,9,5,5,5,6,6,6,6];
    selected.rows.forEach((r,i)=>{
      const j=start(p.active)+i;
      sheetPlan.row(5+i,[inputs(C.platforms[r.platform],4),inputs(objectives[r.objective],4),inputs(excelDay(r.start),8),inputs(excelDay(r.end),8),
        inputs(r.net,6),inputs(r.cpm,10),inputs(r.frequency,9),inputs(r.potential,5),...[r.vtr,r.ctr,r.cvr].map(v=>inputs(v/100,11)),
        ...r.tags.map(b=>inputs(+b,5)),...rowValues(r).map((v,k)=>fx('Scenarios!'+detailCols[k]+j,v,rowStyles[k]))]);
    });
    const sum=(c,a,b)=>'SUM('+c+a+':'+c+b+')';
    const end=count+4;
    const totalLine=[cell('Total',20),null,null,null,fx(sum('E',5,end),cases[1].total.spend,22),...Array(9).fill(null),
      ref('C',x.spend,6),ref('F',x.imp,5),ref('G',x.reach,5),ref('I',x.frequency,9),ref('J',x.views,5),ref('K',x.clicks,5),ref('L',x.conversions,5),
      ...x.costs.map((v,i)=>fx(sum('VWX'[i],5,end),v,22)),ref('E',x.gross,6)];
    sheetPlan.row(end+1,totalLine,28);
    cases.forEach(({total:q,index:i,scale},j)=>{
      const a=start(i),b=a+count-1,n=5+j;
      const style=i===p.active?16:0;
      const f=(expr,v,fmt=5)=>fx(expr,v,fmt+style);
      const biggest='MAX(G'+a+':G'+b+')';
      compare.row(n,[cell(scenarios[i],4+style),i===1?cell(1,7+style):inputs(scale,7),
        f(sum('C',a,b),q.spend,6),f(sum('D',a,b)+'+Brief!$G$9',q.fees,6),f('C'+n+'+D'+n,q.gross,6),f(sum('F',a,b),q.imp),
        f('H'+b+'-Brief!$D$6*(H'+b+'-'+biggest+')',q.reach),f('IF(Brief!$B$6=0,0,G'+n+'/Brief!$B$6)',q.coverage/100,7),
        f('IF(G'+n+'=0,0,F'+n+'/G'+n+')',q.frequency,9),f(sum('J',a,b),q.views),f(sum('K',a,b),q.clicks),f(sum('L',a,b),q.conversions),
        f('IF(L'+n+'=0,0,C'+n+'/L'+n+')',q.cpa,6)],30);
    });
    for(const {rows,scale,index:i} of cases){
      const a=start(i);
      compare.banner(a-2,title(scenarios[i]),7);
      compare.row(a-1,headers([L.platform,t('Indice','Index'),L.spend,L.fees,L.gross,L.imp,t('Reach ligne','Line reach'),t('Union indépendante','Independent union'),L.frequency,L.views,L.clicks,L.conversions,...L.charges]),31);
      let union=0;
      rows.forEach((r,j)=>{
        const n=a+j,k=j+5;
        union+=r.reach*(1-union/p.audience);
        const prev=j?'H'+(n-1):'0';
        compare.row(n,[fx('Plan!A'+k,C.platforms[r.platform],4),fx('$B$'+(i+5),scale,7),
          fx(`ROUND(Plan!E${k}*B${n},2)`,r.spend,6),fx(`SUM(M${n}:O${n})`,r.fees,6),fx(`C${n}+D${n}`,r.gross,6),
          fx(`IF(Plan!F${k}>0,C${n}*1000/Plan!F${k},0)`,r.imp),
          fx(`MIN(Brief!$B$6,Plan!H${k},F${n}/MAX(1,Plan!G${k}))`,r.reach),
          fx(`IF(Brief!$B$6>0,${prev}+G${n}*(1-${prev}/Brief!$B$6),0)`,union),
          fx(`IF(G${n}>0,F${n}/G${n},0)`,r.actual,9),fx(`F${n}*Plan!I${k}`,r.views),fx(`F${n}*Plan!J${k}`,r.clicks),fx(`K${n}*Plan!K${k}`,r.conversions),
          ...r.costs.map((v,m)=>fx(`IF(Plan!${'LMN'[m]}${k}=1,ROUND(F${n}*Brief!$${'BDF'[m]}$9/1000,2),0)`,v,6))]);
      });
    }

    const d=selected.period,numPeriods=Math.min(52,d.weeks),stride=Math.max(7,Math.ceil(d.days/numPeriods));
    const schedule=sheet([18,19,17,17,12,17,17,...Array(numPeriods).fill(17)],2,5);
    schedule.banner(1,title('03   /   '+names[3]+'   ·   '+scenarios[p.active]),7);
    schedule.banner(2,note(t('Net réparti uniformément. Chaque colonne commence à la date indiquée. Périodes hebdomadaires, élargies au-delà de 52 semaines.','Even net spend. Each column starts on its header date. Weekly periods are extended when the schedule exceeds 52 weeks.')),8,38);
    schedule.row(3,[L.start,fx(`MIN(C6:C${count+5})`,excelDay(d.start),8),L.end,fx(`MAX(D6:D${count+5})`,excelDay(d.end),8),
      L.days,fx(`MAX(7,ROUNDUP((D3-B3+1)/${numPeriods},0))`,stride)]);
    const buckets=Array.from({length:numPeriods},(_,i)=>i);
    schedule.row(5,[...headers([L.platform,L.objective,L.start,L.end,L.days,L.spend,L.daily]),...buckets.map(i=>fx(`$B$3+${i}*$F$3`,excelDay(d.start)+i*stride,24))],30);
    const amounts=buckets.map(()=>0);
    selected.rows.forEach((r,i)=>{
      const n=i+6,k=i+5;
      schedule.row(n,[fx('Plan!A'+k,C.platforms[r.platform],4),fx('Plan!B'+k,objectives[r.objective],4),fx('Plan!C'+k,excelDay(r.start),8),fx('Plan!D'+k,excelDay(r.end),8),
        fx(`MAX(0,D${n}-C${n}+1)`,r.days),fx('Plan!O'+k,r.spend,6),fx(`IF(E${n}>0,F${n}/E${n},0)`,r.daily,6),
        ...buckets.map(j=>{
          const v=d.a+j*stride,h=col(8+j)+'$5';
          const value=Math.max(0,Math.min(v+stride-1,C.numberOfDay(r.end))-Math.max(v,C.numberOfDay(r.start))+1)*r.daily;
          amounts[j]+=value;
          return fx(`MAX(0,MIN($D${n},${h}+$F$3-1)-MAX($C${n},${h})+1)*$G${n}`,value,6);
        })]);
    });
    schedule.row(count+6,[cell('Total',20),null,null,null,null,fx(sum('F',6,5+count),x.spend,22),null,
      ...amounts.map((v,i)=>fx(sum(col(i+8),6,5+count),v,22))],30);
    const sheets=[brief,sheetPlan,compare,schedule];
    if(typeof window!=="undefined"&&window.PlanInsights){
      const api=window.PlanInsights(C,en);
      for(const actual of [false,true]){
        const [cols,...rows]=api.snapshot(selected,actual);
        const ws=sheet(cols.map((_,i)=>i===0?8:23),2,2);
        ws.banner(1,title(t('Instantané à l’export • taux en points de % • ','Export snapshot • rates in percentage points • ')+scenarios[p.active]),10);
        ws.row(2,headers(cols));
        rows.forEach((row,i)=>ws.row(i+3,row.map(v=>typeof v==='number'?cell(v,4):v)));
        sheets.push(ws);
        names.push(actual?t('Réalisé','Actuals'):t('Prévisions','Forecast'));
      }
    }
    const weekly=sheet([9,20,20,19,19,18,18,18],2,1);
    weekly.row(1,headers(['#',L.platform,t('Lundi','Monday'),L.imp,'Reach',L.frequency,t('Cible / 7 j','Target / 7 days'),t('Écart','Gap')]));
    let numWeek=2;
    selected.rows.forEach((r,i)=>(r.weeks||[]).forEach(([date,imp,reach])=>{
      weekly.row(numWeek++,[i+1,C.platforms[r.platform],date,imp,reach,imp/reach,r.weekly||null,r.weekly?imp/reach-r.weekly:null]);
    }));
    sheets.push(weekly);names.push(t('Répétition','Frequency'));
    const files={
      '[Content_Types].xml':`<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${type}sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="${type}styles+xml"/>${names.map((_,i)=>`<Override PartName="/xl/worksheets/sheet${i+1}.xml" ContentType="${type}worksheet+xml"/>`).join('')}</Types>`,
      '_rels/.rels':`<Relationships xmlns="${pkg}"><Relationship Id="rId1" Type="${rel}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
      'xl/workbook.xml':`<workbook xmlns="${main}" xmlns:r="${rel}"><bookViews><workbookView/></bookViews><sheets>${names.map((name,i)=>`<sheet name="${name}" sheetId="${i+1}" r:id="rId${i+1}"/>`).join('')}</sheets><calcPr calcId="191029" calcMode="auto" fullCalcOnLoad="1"/></workbook>`,
      'xl/_rels/workbook.xml.rels':`<Relationships xmlns="${pkg}">${names.map((_,i)=>`<Relationship Id="rId${i+1}" Type="${rel}/worksheet" Target="worksheets/sheet${i+1}.xml"/>`).join('')}<Relationship Id="rId${names.length+1}" Type="${rel}/styles" Target="styles.xml"/></Relationships>`,
      'xl/styles.xml':styles()
    };
    sheets.forEach((s,i)=>files['xl/worksheets/sheet'+(i+1)+'.xml']=s.output());
    return zip(files);
  };
});


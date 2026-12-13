/* Local slide export, with vector charts and text in the PDF standard fonts. */
(function(root,build){
  if(typeof module==='object'&&module.exports)module.exports=build(require('./planner-core.js'));
  else root.PlannerPDF=build(root.MediaPlan);
})(this,function(C){
  'use strict';
  const fonts=['Helvetica','Helvetica-Bold','Times-Roman'];
  const widths=[[278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584,0,556,1000,222,556,333,1000,556,556,333,1000,667,333,1000,1000,611,1000,1000,222,222,333,333,350,556,1000,333,1000,500,333,944,1000,500,667,278,333,556,556,556,556,260,556,333,737,370,556,584,333,737,333,400,584,333,333,333,556,537,278,333,333,365,556,834,834,834,611,667,667,667,667,667,667,1000,722,667,667,667,667,278,278,278,278,722,722,778,778,778,778,778,584,778,722,722,722,722,667,667,611,556,556,556,556,556,556,889,500,556,556,556,556,278,278,278,278,556,556,556,556,556,556,556,584,611,556,556,556,556,500,556,500],[278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,333,333,584,584,584,611,975,722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,667,778,722,667,611,722,667,944,667,667,611,333,278,333,584,556,333,556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,611,611,389,556,333,611,556,778,556,556,500,389,280,389,584,0,556,1000,278,556,500,1000,556,556,333,1000,667,333,1000,1000,611,1000,1000,278,278,500,500,350,556,1000,333,1000,556,333,944,1000,500,667,278,333,556,556,556,556,280,556,333,737,370,556,584,333,737,333,400,584,333,333,333,611,556,278,333,333,365,556,834,834,834,611,722,722,722,722,722,722,1000,722,667,667,667,667,278,278,278,278,722,722,778,778,778,778,778,584,778,722,722,722,722,667,667,611,556,556,556,556,556,556,889,556,556,556,556,556,278,278,278,278,611,611,611,611,611,611,611,584,611,611,611,611,611,556,611,556],[250,333,408,500,500,833,778,180,333,333,500,564,250,333,250,278,500,500,500,500,500,500,500,500,500,500,278,278,564,564,564,444,921,722,667,667,722,611,556,722,722,333,389,722,611,889,722,722,556,722,667,556,611,722,722,944,722,722,611,333,278,333,469,500,333,444,500,444,500,444,333,500,500,278,278,500,278,778,500,500,500,500,333,389,278,500,500,722,500,500,444,480,200,480,541,0,500,1000,333,500,444,1000,500,500,333,1000,556,333,889,1000,611,1000,1000,333,333,444,444,350,500,1000,333,980,389,333,722,1000,444,722,250,333,500,500,500,500,200,500,333,760,276,500,564,333,760,333,400,564,300,300,333,500,453,250,333,300,310,500,750,750,750,444,722,722,722,722,722,722,889,667,611,611,611,611,333,333,333,333,722,722,722,722,722,722,722,564,722,722,722,722,722,722,556,500,444,444,444,444,444,444,667,444,444,444,444,444,278,278,278,278,500,500,500,500,500,500,500,564,500,500,500,500,500,500,500,500]];
  const special='€\0‚ƒ„…†‡ˆ‰Š‹Œ\0Ž\0\0‘’“”•–—˜™š›œ\0žŸ';
  const encode=s=>Array.from(s,ch=>{
    const c=ch.codePointAt(0);
    if(c<128||(c>=160&&c<256))return c;
    const i=special.indexOf(ch);
    return i<0?null:i+128;
  });
  const col=c=>[1,3,5].map(i=>(parseInt(c.slice(i,i+2),16)/255).toFixed(3)).join(' ');
  const round=v=>Math.round(v*1000)/1000;
  const ink='#143b34',paper='#f7f6f0',slate='#52665f',mint='#e0f77c',soft='#dde9df',green='#00685e',white='#ffffff';
  return function presentation(p,en){
    const {t,num,cash,pct,period,date,scenarios,objectives,labels:L}=C.dictionary(en);
    const scenariosData=[0,1,2].map(i=>C.calculate(p,i));
    const selected=scenariosData[p.active],{rows,total:x,period:span}=selected;
    const selectedName=scenarios[p.active];
    const objects=['<< /Type /Catalog /Pages 2 0 R >>','',
      ...fonts.map(f=>`<< /Type /Font /Subtype /Type1 /BaseFont /${f} /Encoding /WinAnsiEncoding >>`)];
    const pages=[];
    let stream='',images=[];
    const rect=(a,y,w,h,c)=>{stream+=`${col(c)} rg ${round(a)} ${round(540-y-h)} ${round(w)} ${round(h)} re f\n`;};
    // Preserve user-entered names outside WinAnsi as high-resolution inline images.
    function unicode(value,a,y,size,font,color,limit,right){
      const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
      const family=(font===1?'bold ':'')+(size*3)+'px '+(font===2?'Georgia':'Arial');
      ctx.font=family;
      canvas.width=Math.ceil(ctx.measureText(value).width+8);canvas.height=Math.ceil(size*4.4);
      ctx.font=family;ctx.fillStyle=paper;ctx.fillRect(0,0,canvas.width,canvas.height);
      ctx.fillStyle=color;ctx.fillText(value,2,size*3.25);
      const bytes=atob(canvas.toDataURL('image/jpeg',.97).split(',')[1]);
      objects.push(`<< /Type /XObject /Subtype /Image /Width ${canvas.width} /Height ${canvas.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${bytes.length} >>\nstream\n${bytes}\nendstream`);
      images.push('/I'+objects.length+' '+objects.length+' 0 R');
      const w=Math.min(limit,canvas.width/3),h=w*canvas.height/canvas.width;
      stream+=`q ${w} 0 0 ${h} ${right?a-w:a} ${540-y-h*.26} cm /I${objects.length} Do Q\n`;
    }
    function text(value,a,y,size=14,font=0,color=ink,limit=860,right=false){
      const str=String(value).normalize('NFC').replace(/[\s\u202f]/g,' ').replace(/[\x00-\x1f]/g,'');
      const bytes=encode(str);
      if(bytes.includes(null)&&typeof document!=='undefined')return unicode(str,a,y,size,font,color,limit,right);
      const chars=bytes.map(b=>b??63);
      const units=chars.reduce((v,b)=>v+(widths[font][b-32]||600),0)/1000;
      const fs=round(Math.min(size,units?limit/units:size));
      const hex=chars.map(b=>b.toString(16).padStart(2,'0')).join('');
      stream+=`BT /F${font} ${fs} Tf ${col(color)} rg 1 0 0 1 ${round(right?a-fs*units:a)} ${540-y} Tm <${hex}> Tj ET\n`;
    }
    function begin(kicker,title,subtitle){
      stream='';images=[];rect(0,0,960,540,paper);
      rect(44,30,9,9,green);text('PS MEDIA PLANNER    /    '+kicker,63,39,12,1,green,585);
      text(selectedName.toUpperCase(),916,39,12,1,green,220,true);
      text(title,44,96,44,2,ink,868);
      text(subtitle,45,125,16,0,slate,865);
    }
    function finish(){
      rect(44,493,872,1,'#c7d4cb');
      text(t('Projections indicatives · Hors taxes','Illustrative estimates · Before tax'),44,518,12,0,slate);
      text('philippeszelag.fr     /     '+String(pages.length+1).padStart(2,'0'),916,518,12,1,ink,300,true);
      objects.push(`<< /Length ${stream.length} >>\nstream\n${stream}endstream`);
      objects.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 960 540] /Resources << /Font << /F0 3 0 R /F1 4 0 R /F2 5 0 R >> /XObject << ${images.join(' ')} >> >> /Contents ${objects.length} 0 R >>`);
      pages.push(objects.length+' 0 R');
    }
    const dates=period(span.start,span.end);
    begin(t('SYNTHÈSE','OVERVIEW'),p.name,p.target+'    /    '+num(p.audience)+' '+t('personnes','people')+'    /    '+dates);
    let goal=p.goal.trim(),goal2='';
    if(goal.length>100){
      let cut=goal.lastIndexOf(' ',91);
      if(cut<60)cut=90;
      if(/[\ud800-\udbff]/.test(goal[cut-1]))cut--;
      goal2=goal.slice(cut).trim();goal=goal.slice(0,cut);
    }
    text(goal,44,161,19,0,ink,870);if(goal2)text(goal2,44,185,19,0,ink,870);
    rect(44,207,872,112,ink);
    [[L.spend,cash(x.spend)],[L.fees,cash(x.fees)],[L.gross,cash(x.gross)]].forEach(([label,value],i)=>{
      const a=67+289*i;text(label,a,242,14,0,soft);text(value,a,292,35,2,i===2?mint:white,254);
    });
    text(t('PART DE LA CIBLE TOUCHÉE','SHARE OF AUDIENCE REACHED'),44,358,12,1,green);
    text(pct(x.coverage),44,409,46,2,ink);
    rect(44,428,300,9,soft);rect(44,428,300*x.coverage/100,9,green);
    text(num(x.reach)+' '+t('personnes estimées','people estimated'),44,465,15,0,slate);
    ['imp','views','clicks','conversions'].forEach((k,i)=>{
      const a=416+(i%2)*269,y=360+Math.floor(i/2)*69;
      text(L[k],a,y,14,0,slate);text(num(x[k]),a,y+34,30,2,ink,230);
    });
    finish();
    const chunks=[];
    for(let i=0;i<rows.length;i+=7)chunks.push(rows.slice(i,i+7));
    const section=(title,i)=>title+(chunks.length>1?'   /   '+(i+1)+' – '+chunks.length:'');
    chunks.forEach((batch,j)=>{
      begin(t('INVESTISSEMENTS','INVESTMENT'),section(t('Plan média','Media plan'),j),dates+'    /    '+t('Les volumes par ligne sont arrondis.','Volumes are rounded by line.'));
      const cols=[56,312,400,523,624,715,816,906],limits=[143,104,75,111,90,83,91,80];
      const data=(v,y,font=0,color=ink)=>v.forEach((s,i)=>text(s,cols[i],y,font===1?12:14,font,color,limits[i],!!i));
      rect(44,149,872,33,ink);
      data([L.platform,L.spend,'CPM',L.imp,L.views,L.clicks,t('Conv.','Conv.'),t('Frais','Fees')],171,1,white);
      batch.forEach((r,i)=>{
        const y=206+39*i;
        rect(44,y-15,4,27,C.colors[r.platform]);
        data([C.platforms[r.platform],cash(r.spend),cash(r.cpm,3),num(r.imp),num(r.views),num(r.clicks),num(r.conversions),cash(r.fees)],y);
        text(objectives[r.objective],56,y+13,10,0,slate);
        rect(52,y+18,864,.8,'#d7ded6');
      });
      if(j===chunks.length-1){
        const y=211+39*batch.length-14;
        rect(44,y-12,872,29,soft);
        data(['Total',cash(x.spend),x.imp?cash(x.cpm):'–',num(x.imp),num(x.views),num(x.clicks),num(x.conversions),cash(x.fees)],y+7,1);
      }
      finish();
    });
    chunks.forEach((batch,j)=>{
      begin(t('DIFFUSION','SCHEDULE'),section(t('Calendrier de campagne','Campaign schedule'),j),
        dates+'    /    '+span.days+' '+t('jours · Budget réparti uniformément par ligne','days · Even spend per flight'));
      const left=280,length=475;
      text(L.platform,44,164,13,1,slate);
      text(date(span.start),left,164,13,1,slate);
      text(date(span.end),left+length,164,13,1,slate,125,true);
      text(L.daily,916,164,13,1,slate,115,true);
      rect(44,175,872,1,green);
      batch.forEach((r,i)=>{
        const y=202+41*i;
        text(C.platforms[r.platform]+'  /  '+objectives[r.objective],44,y,14,1,ink,213);
        text(period(r.start,r.end),44,y+15,12,0,slate,212);
        rect(left,y-5,length,12,soft);
        rect(left+length*(C.numberOfDay(r.start)-span.a)/span.days,y-5,Math.max(1,r.days/span.days*length),12,C.colors[r.platform]);
        text(cash(r.daily),916,y+6,15,1,ink,140,true);
      });
      if(rows.length<=5){
        const y=230+41*batch.length;
        text(t('RÉPARTITION DU NET MÉDIA','SHARE OF NET MEDIA'),44,y,12,1,green);
        let cursor=44;
        batch.forEach(r=>{
          const w=x.spend?r.spend/x.spend*872:0;rect(cursor,y+14,w,13,C.colors[r.platform]);cursor+=w;
        });
        batch.forEach((r,i)=>text(C.platforms[r.platform]+'  '+pct(x.spend?r.spend/x.spend*100:0),44+i*175,y+48,13,1,ink,165));
      }
      finish();
    });
    begin(t('ARBITRAGE','OPTIONS'),t('Trois scénarios budgétaires','Three budget scenarios'),
      t('À mix, CPM et taux constants. La couverture est une estimation dédupliquée.','Mix, CPM and rates held constant. Reach is a modelled estimate.'));
    scenariosData.forEach(({index:i,total:z,scale})=>{
      const a=44+i*295,active=i===p.active,fg=active?white:ink;
      rect(a,151,282,260,active?ink:soft);
      text(scenarios[i],a+17,182,21,1,fg);
      text(pct(scale*100),a+264,182,16,1,active?mint:green,76,true);
      text(cash(z.gross),a+17,226,32,2,active?mint:green,245);
      text(L.gross,a+18,246,13,0,fg);
      ['spend','coverage','views','clicks','conversions'].forEach((k,j)=>{
        const y=279+27*j;
        text(L[k],a+17,y,13,0,fg,122);
        text(k==='spend'?cash(z[k]):k==='coverage'?pct(z[k]):num(z[k]),a+264,y,14,1,fg,122,true);
      });
    });
    text(t('Frais du plan retenu','Selected plan fees')+'    /    '+[...L.charges,L.fixed].map((s,i)=>s+' '+cash([...x.costs,p.fixed][i])).join('    ·    '),44,443,14,1,green,870);
    text(t('Recouvrement supplémentaire','Extra overlap')+' '+pct(p.overlap)+'    ·    '+t('De 0 % (indépendance) à 100 % (inclusion complète). Les frais fixes figurent uniquement dans les totaux.','0% assumes independence and 100% full nesting. Fixed fees appear only in totals.'),44,470,13,0,slate,870);
    finish();
    objects[1]=`<< /Type /Pages /Count ${pages.length} /Kids [${pages.join(' ')}] >>`;
    let file='%PDF-1.4\n%\xe2\xe3\xcf\xd3\n';
    const offsets=[];
    objects.forEach((obj,i)=>{offsets.push(file.length);file+=`${i+1} 0 obj\n${obj}\nendobj\n`;});
    const offset=file.length;
    file+='xref\n0 '+(objects.length+1)+'\n0000000000 65535 f \n'+offsets.map(v=>String(v).padStart(10,'0')+' 00000 n \n').join('')+
      `trailer\n<< /Size ${objects.length+1} /Root 1 0 R >>\nstartxref\n${offset}\n%%EOF\n`;
    return Uint8Array.from(file,ch=>ch.charCodeAt(0));
  };
});

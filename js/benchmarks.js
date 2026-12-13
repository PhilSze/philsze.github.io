/* Personal benchmarks live in this document's memory only. */
(()=>{
 'use strict';
 const C=window.AcademyCore,M=window.PSMonitorCore,en=document.documentElement.lang==='en';
 const t=(fr,english)=>en?english:fr,$=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)];
 const entries={
   ctr:['CTR',t('Taux de clic','Click-through rate'),t('Clics ÷ impressions × 100. Utilisez la même définition du clic pour toutes les lignes.','Clicks ÷ impressions × 100. Use the same click definition across observations.'),'%','cpm'],
   hook:[t('Vues à 2 s','2s views'),t('Taux de vues à 2 secondes','Two-second view rate'),t('Vues à 2 secondes ÷ impressions × 100. Vérifiez la durée de vue et le périmètre des impressions vidéo.','Two-second views ÷ impressions × 100. Check the viewing threshold and video impression scope.'),'%','fatigue'],
   completion:[t('Complétion','Completion'),t('Taux de complétion','Completion rate'),t('Vidéos vues en entier ÷ démarrages vidéo × 100. Comparez des films de durées proches.','Completed views ÷ video starts × 100. Compare videos of similar length.'),'%','fatigue'],
   cvr:['CVR',t('Taux de conversion après clic','Post-click conversion rate'),t('Conversions ÷ clics × 100. Conservez les mêmes événements et fenêtres d’attribution.','Conversions ÷ clicks × 100. Keep events and attribution windows consistent.'),'%','attribution'],
   cpm:['CPM',t('Coût pour mille impressions','Cost per thousand impressions'),t('Dépense × 1 000 ÷ impressions. À comparer à objectif et ciblage proches.','Spend × 1,000 ÷ impressions. Compare similar goals and targeting.'),'€','cpm'],
   cpc:['CPC',t('Coût par clic','Cost per click'),t('Dépense ÷ clics. Un coût plus faible peut masquer des différences de qualité du trafic.','Spend ÷ clicks. A lower cost can hide differences in traffic quality.'),'€','cpm'],
   cpa:['CPA',t('Coût par acquisition','Cost per acquisition'),t('Dépense ÷ conversions. Vérifiez que chaque ligne mesure le même type de conversion.','Spend ÷ conversions. Check that each row measures the same type of conversion.'),'€','attribution'],
   roas:['ROAS',t('Retour sur dépenses publicitaires','Return on ad spend'),t('Chiffre d’affaires attribué ÷ dépense. Vérifiez si les ventes auraient eu lieu sans la campagne avec un test d’incrémentalité.','Attributed revenue ÷ spend. Use an incrementality test to estimate how many sales would have occurred without the campaign.'),'×','incrementality']
 };
 const keys=Object.keys(entries),format=new Intl.NumberFormat(t('fr-FR','en-IE'),{maximumFractionDigits:4});
 const num=v=>format.format(v);
 const demo=C.demo(),initial=location.hash.slice(1);
 const goals=t(['Couverture','Vues vidéo','Trafic'],['Reach','Video views','Traffic']);
 const placements=t(['Fil','Stories','Vidéo verticale'],['Feed','Stories','Vertical video']);
 let key=keys.includes(initial)?initial:'ctr',data=demo,mode='demo',inputMode='paste',indexData,stats,filters={},columnKey='',serial=0;
 const opt=(value,text)=>new Option(text,value);
 const unit=()=>indexData?t('indice','index'):entries[key][3];
 function fmt(v){
   if(indexData)return num(v);
   const u=unit();
   if(u==='€'&&en)return '€'+num(v);
   return num(v)+(u==='×'||en?'':' ')+u;
 }
 function metricMenu(){
   const list=$('#metric-list'),jump=$('#jump');
   list.replaceChildren();jump.replaceChildren();
   keys.forEach((k,i)=>{
     const a=document.createElement('a'),n=document.createElement('span'),b=document.createElement('b');
     n.textContent=String(i+1).padStart(2,'0');b.textContent='↗';b.setAttribute('aria-hidden','true');
     a.href='#'+k;a.append(n,entries[k][0],b);a.dataset.metric=k;
     a.onclick=e=>{
       if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||e.button!==0)return;
       e.preventDefault();change(k,true);
     };
     list.append(a);
     jump.add(opt(k,entries[k][0]));
     $('#column-metric').add(opt(k,entries[k][0]+' · '+entries[k][1]));
   });
 }
 function change(k,push=false){
   key=keys.includes(k)?k:'ctr';
   if(push&&location.hash!=='#'+key)history.pushState(null,'','#'+key);
   $('#language').hash=key;$('#jump').value=key;
   all('[data-metric]').forEach(a=>a.setAttribute('aria-current',key===a.dataset.metric?'true':'false'));
   $('#metric-name').textContent=entries[key][1];
   $('#definition').textContent=entries[key][2];
   $('#lesson-link').hash=entries[key][4];
   indexData=mode==='demo'||(mode==='paste'&&columnKey!==key);
   if(mode==='paste'&&!indexData)filters={};
   $('#clear').hidden=mode==='demo';
   $('#source-name').textContent=indexData?t('Exemple fictif · Base 100','Fictional example · Base 100'):mode==='csv'?t('Mon CSV · Campaign Monitor','My CSV · Campaign Monitor'):t('Ma série','My series')+' · '+entries[key][0];
   $('#provenance').textContent=indexData?
      (mode==='paste'?t('Votre série reste disponible pour ','Your series is still available for ')+entries[columnKey][0]+'. ':'')+
      t('100 représente la cible fictive de chaque observation. 120 signifie 20 % au-dessus de cette cible. Ces simulations ne décrivent aucun marché.','100 is each observation’s fictional target. 120 means 20% above that target. The simulated values do not describe a market.'):
      mode==='csv'?t('Chaque ligne du fichier a le même poids. Choisissez des lignes comparables.','Every file row has equal weight. Choose comparable rows.'):
      t('Une valeur par observation. Aucun envoi ni enregistrement de vos données.','One value per observation. Your data is neither sent nor saved.');
   $('#filters').replaceChildren();
   if(indexData||mode==='csv'){
      const source=indexData?demo:data;
      for(const field of ['objective','platform']){
        const label=document.createElement('label'),select=document.createElement('select');
        const options=Array.from(new Set(source.map(r=>r[field])));
        label.textContent=field==='objective'?t('Objectif','Objective'):indexData?t('Format','Format'):t('Plateforme','Platform');
        select.add(opt('',t('Tous','All')));
        for(const v of options){
          const name=indexData?(field==='objective'?goals:placements)[v]:v;
          select.add(opt(String(v),name));
        }
        select.value=filters[field]??'';
        select.onchange=()=>{filters[field]=select.value;render($('#mine')?.value);};
        label.append(select);$('#filters').append(label);
      }
   }
   render();
 }
 function render(previous){
   const source=indexData?demo:data;
   const rows=source.filter(r=>Object.entries(filters).every(([k,s])=>!s||String(r[k])===s));
   const values=rows.map(r=>indexData?r.scores[key]:mode==='paste'?r:C.metricValue(r,key));
   stats=C.stats(values);
   const area=$('.benchmark-body');
   if(!stats||stats.n<4){
     area.innerHTML=`<div class="empty"><h3>${t('Échantillon insuffisant','Not enough data')}</h3>
       <p>${stats?.n||0} / ${rows.length} ${t('lignes exploitables. Il en faut au moins quatre. Élargissez vos filtres ou vérifiez les colonnes.','usable rows. At least four are required. Widen your filters or check the columns.')}</p>
       <button class="outline" id="remove-filters">${t('Retirer les filtres','Clear filters')}</button></div>`;
     $('#remove-filters').onclick=()=>{filters={};change(key);};return;
   }
   const s=stats;
   area.innerHTML=`<section class="experiment distribution">
       <div class="experiment-top"><span class="eyebrow">${indexData?t('Indice fictif','Fictional index'):entries[key][0]} · ${num(s.n)} ${t('observations','observations')}</span>
       <span>${indexData?t('Base 100','Base 100'):unit()}</span></div>
       <div class="figures">${[[t('1er quartile','1st quartile'),s.q1],[t('Médiane','Median'),s.median],[t('3e quartile','3rd quartile'),s.q3]].map(([l,x])=>`<div><span>${l}</span><strong>${fmt(x)}</strong></div>`).join('')}</div>
       <div id="chart"></div>
       <div class="compare"><label for="mine">${indexData?t('Votre indice','Your index'):t('Ma valeur','My value')+' ('+unit()+')'}</label>
         <input type="text" autocomplete="off" id="mine" maxlength="24" inputmode="decimal" value="${indexData?'100':''}">
       </div>
       <p class="interpretation" id="feedback" aria-live="polite"></p>
     </section>
     <p class="smallprint">${rows.length-s.n?t('Lignes exclues','Excluded rows')+' · '+num(rows.length-s.n)+'. ':''}${s.n<10?t('Série courte. Les quartiles peuvent varier fortement. ','Small sample. Quartiles can vary considerably. '):''}${t('La bande verte couvre la moitié centrale. Le trait blanc indique la médiane et le point jaune votre position.','The green band covers the middle half. The white mark shows the median and the yellow dot shows your position.')}</p>`;
   if(previous!==undefined)$('#mine').value=previous;
   $('#mine').oninput=compare;
   compare();
 }
 function compare(){
   const input=$('#mine'),raw=input.value.trim(),s=stats;
   const value=raw?C.parseNumber(raw,!indexData&&unit()==='%'):null;
   const lo=Math.min(s.min,value??s.min),hi=Math.max(s.max,value??s.max);
   const pos=n=>lo===hi?50:3+(n-lo)*94/(hi-lo);
   const bins=Array(32).fill(0);
   for(const v of s.values)bins[Math.min(31,Math.floor(pos(v)*.32))]++;
   const tallest=Math.max(...bins);
   $('#chart').innerHTML=`<div class="histogram" aria-hidden="true">${bins.map(()=>'<i></i>').join('')}</div>
    <div class="distribution-track" aria-hidden="true"><i></i><b></b><span></span></div>
    <div class="extremes"><span>${t('Min.','Min.')} ${fmt(s.min)}</span><span>${t('Max.','Max.')} ${fmt(s.max)}</span></div>`;
   all('.histogram i').forEach((el,i)=>el.style.height=bins[i]*100/tallest+'%');
   const band=$('.distribution-track i'),dot=$('.distribution-track span');
   band.style.left=pos(s.q1)+'%';band.style.width=(pos(s.q3)-pos(s.q1))+'%';
   $('.distribution-track b').style.left=pos(s.median)+'%';
   dot.hidden=value===null;if(!dot.hidden)dot.style.left=pos(value)+'%';
   input.setAttribute('aria-invalid',String(!!raw&&value===null));
   const info=$('#feedback');
   if(value===null){
     info.textContent=raw?t('Saisissez un nombre positif ou nul dans l’unité indiquée.','Enter a non-negative number in the specified unit.'):
       t('Saisissez une valeur pour la situer dans la série.','Enter a value to place it in the distribution.');return;
   }
   const diff=Math.abs(value-s.median)<1e-10?0:value-s.median;
   const status=value<s.q1?t('Sous le premier quartile','Below the first quartile'):value>s.q3?t('Au-dessus du troisième quartile','Above the third quartile'):t('Dans la moitié centrale','In the middle half');
   const delta=diff===0?t('à la médiane','at the median'):
     (diff>0?'+':'−')+(indexData?num(Math.abs(diff))+t(' pts d’indice',' index pts'):unit()==='%'?num(Math.abs(diff))+' pts':fmt(Math.abs(diff)))+t(' par rapport à la médiane',' vs. median');
   info.textContent=status+' · '+delta+'. '+(['cpm','cpc','cpa'].includes(key)?t('Une valeur plus basse correspond à un coût unitaire plus faible.','A lower value indicates lower unit cost.'):'');
 }
 const modal=$('dialog');
 function columnLabel(){
   const u=entries[$('#column-metric').value][3];
   $('#column-label').textContent=t('Valeurs','Values')+' ('+u+')'+(u==='%'?t(' · Saisissez 2,5 pour 2,5 %.',' · Enter 2.5 for 2.5%.'):'');
 }
 function selectMode(m){
   inputMode=m;
   $('#error').textContent='';$('#column').hidden=m!=='paste';$('#file-panel').hidden=m!=='csv';
   all('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(m===b.dataset.mode)));
 }
 function discard(){serial++;$('#values').value='';$('#file').value='';$('#error').textContent='';$('#apply').disabled=false;}
 function clear(){discard();data=demo;mode='demo';filters={};columnKey='';change(key);}
 function open(){
   discard();$('#column-metric').value=key;columnLabel();selectMode('paste');modal.showModal();$('#values').focus();
 }
 async function apply(){
   const token=++serial;
   try{
     let rows,newKey=$('#column-metric').value;
     const kind=inputMode;
     if(kind==='paste')rows=C.parseColumn($('#values').value,entries[newKey][3]==='%');
     else{
       const file=$('#file').files[0];
       if(!file)throw Error('missing');
       if(file.size>5*1024*1024)throw Error('size');
       $('#apply').disabled=true;
       const text=await file.text();
       if(token!==serial||!modal.open)return;
       rows=M.parseCsv(text);
       const available=k=>rows.filter(r=>C.metricValue(r,k)!==null).length>=4;
       newKey=available(key)?key:keys.find(available);
       if(!newKey)throw Error('usable');
     }
     mode=kind;data=rows;columnKey=mode==='paste'?newKey:'';filters={};
     modal.close();discard();change(newKey,true);
   }catch(e){
     if(token!==serial)return;
     const messages={
       count:t('Saisissez entre 4 et 50 000 valeurs.','Enter between 4 and 50,000 values.'),
       value:t('Vérifiez la valeur n° ','Check value number ')+(e.row||'')+'.',
       missing:t('Choisissez un CSV.','Choose a CSV.'),
       size:t('Le fichier dépasse 5 Mo.','File exceeds 5 MB.'),
       usable:t('Il faut quatre lignes exploitables pour un même indicateur.','At least four valid rows for one metric are required.')
     };
     $('#error').textContent=messages[e.message]||t('CSV incompatible avec le format du Campaign Monitor.','Invalid Campaign Monitor CSV format.')+(e.code&&e.row?' '+t('Ligne ','Row ')+e.row+'.':'');
   }finally{if(token===serial)$('#apply').disabled=false;}
 }
 metricMenu();change(key);
 $('#jump').onchange=e=>change(e.target.value,true);
 $('#import').onclick=open;$('#clear').onclick=clear;
 $('#column-metric').onchange=columnLabel;
 all('[data-mode]').forEach(b=>b.onclick=()=>{serial++;$('#apply').disabled=false;selectMode(b.dataset.mode);});
 $('#cancel').onclick=()=>modal.close();modal.onclose=discard;
 $('#apply').onclick=apply;
 window.addEventListener('hashchange',()=>{if(location.hash!=='#content')change(location.hash.slice(1));});
 window.addEventListener('pagehide',()=>{if(modal.open)modal.close();clear();});
})();

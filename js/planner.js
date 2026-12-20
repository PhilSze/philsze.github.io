/* PS Media Planner. One per-tab plan shared by French and English. */
(()=>{
  'use strict';
  const C=window.MediaPlan,en=document.documentElement.lang==='en';
  const {t,num,cash,pct,date,period,scenarios,objectives,labels:L}=C.dictionary(en);
  const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)];
  const escape=s=>String(s).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[ch]);
  const modal=$('#modal'),key='ps.planner.v1';
  const icon='<svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24"><path d="M4 20l5-1L21 7l-4-4L5 15zM14 6l4 4"/></svg>';
  const flag=r=>`<i class="swatch p${r.platform}"></i>${C.platforms[r.platform]}`;
  const rowName=(r,i)=>C.platforms[r.platform]+' · '+objectives[r.objective]+' · '+(i+1);
  const button=(action,label,cls='plain',i=0,aria='')=>`<button type="button" class="${cls}" data-do="${action}" data-i="${i}" ${aria?'aria-label="'+aria+'"':''}>${label}</button>`;
  const head=(label,other='')=>`<div class="section-head"><h2>${label}</h2>${other}</div>`;
  const metric=(k,v)=>['spend','fees','gross','cpa'].includes(k)?cash(v):k==='coverage'?pct(v):num(v,k==='frequency'?2:0);
  const box=(label,value)=>`<div><span>${label}</span><strong>${value}</strong></div>`;
  const empty=t('Saisissez une valeur valide.','Enter a valid value.');
  const fields={
    name:t('Nom de la campagne','Campaign name'),target:t('Marché et cible','Market and audience'),
    goal:t('Enjeu et objectifs du brief','Brief and objectives'),potential:t('Audience potentielle de la ligne','Potential audience for this line'),
    frequency:t('Fréquence visée','Target frequency'),cpm:'CPM (€)',net:t('Net de référence (€)','Base spend (€)'),
    ctr:'CTR (%)',cvr:t('Conversion après clic (%)','Post-click conversion (%)'),vtr:t('Taux de vues à 6 s (%)','6s view rate (%)'),
    start:L.start,end:L.end,audience:L.audience,overlap:t('Recouvrement supplémentaire (%)','Extra overlap (%)')
  };
  let p=C.demo(en),tab=0,weekIndex=0,plan,variants,timeout,local=true;
  const warn=()=>{local=false;$('#issue').hidden=false;$('#issue').textContent=t('Stockage indisponible. Exportez votre plan avant de quitter cette page.','Storage unavailable. Export your plan before leaving this page.');};
  function load(){
    try{
      const data=JSON.parse(sessionStorage.getItem(key));
      if(C.valid(data)){
        p=data;
        if(p.version!==2){p.fees=[0,0,0];save();}
      }
    }catch(e){if(!(e instanceof SyntaxError))warn();}
  }
  function save(){if(beforeImport)return;if(local)try{sessionStorage.setItem(key,JSON.stringify({...p,version:2}));}catch{warn();}}
  function message(s){
    const n=$('#notice');n.textContent=s;
    clearTimeout(timeout);timeout=setTimeout(()=>n.textContent='',3600);
  }
  function compute(){
    variants=[0,1,2].map(i=>C.calculate(p,i));plan=variants[p.active];
    weekIndex=Math.min(plan.period.weeks-1,weekIndex);
  }
  function raw(v){return num(v,3);}
  function input(k,v,label,attrs=''){
    const [min,max,step]=C.limits[k];
    const hint=num(min,3)+' – '+num(max,3)+(step===1?t(' · entier',' · whole number'):t(' · pas de ',' · step ')+num(step,3));
    return `<input type="text" inputmode="${step===1?'numeric':'decimal'}" autocomplete="off" data-number="${k}" aria-label="${label}" title="${hint}" value="${raw(v)}" ${attrs} required>`;
  }
  function read(el){
    const rawText=el.value.trim().replace(/[\u202f\u00a0 ]/g,'');
    const text=en&&/^[1-9]\d{0,2}(,\d{3})+(\.\d+)?$/.test(rawText)?rawText.replaceAll(',',''):rawText.replace(',','.');
    const n=/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(text)?Number(text):NaN;
    const valid=C.validNum(el.dataset.number,n);
    el.setCustomValidity(valid?'':empty+' '+el.title);
    el.setAttribute('aria-invalid',String(!valid));
    return valid?n:null;
  }
  function brief(){
    const d=plan.period;
    $('#brief').innerHTML=`<div class="brief-info">
      <div><h2>${escape(p.name)}</h2><p>${escape(p.target)} · ${num(p.audience)} ${t('personnes','people')}</p>
        <p class="brief-goal">${escape(p.goal)}</p></div>
      <div class="brief-date"><strong>${period(d.start,d.end)}</strong><p>${num(d.days)} ${t('jours de campagne','campaign days')}</p></div>
      ${button('brief',icon+' '+t('Modifier le brief','Edit brief'),'outline')}</div>`;
  }
  function projection(){
    const {total:x,rows}=plan;
    $('#quick').innerHTML='<b>'+scenarios[p.active]+' ↓</b>'+box(L.gross,cash(x.gross))+box(t('Couverture','Reach'),pct(x.coverage));
    const split=C.platforms.map((_,j)=>rows.reduce((v,r)=>v+(r.platform===j?r.spend:0),0));
    let offset=0;
    const arcs=split.map((v,i)=>{
      if(!v)return '';
      const share=v/x.spend*100;
      const gap=share<100?Math.min(.6,share/5):0;
      const a=`<circle cx="71" cy="71" r="61" class="p${i}" pathLength="100" stroke-dasharray="${share-gap} ${100-share+gap}" stroke-dashoffset="${-offset}" />`;
      offset+=share;return a;
    }).join('');
    $('#summary').innerHTML=`<div class="summary-head"><p class="eyebrow">${t('Projection','Forecast')}</p>
      ${button('scenarios',scenarios[p.active]+' ↗','scenario-link')}</div>
      <div class="mix"><svg viewBox="0 0 142 142" aria-hidden="true"><circle cx="71" cy="71" r="61"/>${arcs}</svg>
        <div><span>${L.spend}</span><strong>${cash(x.spend)}</strong><button type="button" data-do="fees" class="cost-link">+ ${cash(x.fees)} ${t('de frais','fees')} ↗</button></div></div>
      <div class="grand"><span>${L.gross}</span><strong>${cash(x.gross)}</strong></div>
      <div class="reach"><span>${L.reach} ${t('estimée','estimate')}</span><div><strong>${num(x.reach)}</strong><b>${pct(x.coverage)}</b></div>
        <progress value="${x.coverage}" max="100" aria-label="${L.coverage}"></progress></div>
      <div class="summary-grid">${['imp','views','clicks','conversions'].map(k=>box(L[k],num(x[k]))).join('')}</div>
      <p class="sub">${L.frequency} ${x.reach?num(x.frequency,2):'—'} &nbsp; · &nbsp; CPM ${x.imp?cash(x.cpm):'—'}</p>`;
  }
  function table(cols,body,foot='',name=''){
    return `<div class="scroller" role="region" aria-label="${name}" tabindex="0"><table><thead><tr>${cols.map(c=>'<th scope="col">'+c+'</th>').join('')}</tr></thead><tbody>${body}</tbody>${foot?'<tfoot><tr>'+foot+'</tr></tfoot>':''}</table></div>`;
  }
  function detail(){
    const {rows,total}=plan,ks=['spend','imp','reach','frequency','views','clicks','conversions','fees','gross'];
    const title=t('Résultats estimés','Estimated results');
    const cells=r=>ks.map(k=>'<td>'+(k==='frequency'&&!r.reach?'—':metric(k,k==='frequency'?(r.actual??r.frequency):r[k]))+'</td>').join('');
    $('#detail').innerHTML=head(title,button('help',t('Méthode de calcul','How it works'),'link'))+
      `<p class="sub">${scenarios[p.active]} · ${t('Volumes arrondis à l’affichage. Frais fixes inclus dans le total uniquement.','Volumes rounded for display. Only the total includes fixed fees.')}</p>`+
      table([L.platform,...ks.map(k=>k==='fees'?t('Frais','Fees'):k==='reach'?'Reach':L[k])],
        rows.map((r,i)=>`<tr><th scope="row">${flag(r)}<small>${objectives[r.objective]}</small></th>${cells(r)}</tr>`).join(''),
        '<th>Total</th>'+cells(total),title)+
      `<p class="sub foot-note">${t('Coût net par conversion','Net cost per conversion')} <b>${total.conversions?cash(total.cpa):'—'}</b> · ${t('Seule la ligne Total déduplique la couverture entre les lignes.','Only the Total row accounts for overlap between lines.')}</p>`+
      (rows.some(r=>r.capped)?'<p class="hint">'+t('Le potentiel est atteint sur au moins une ligne. La fréquence estimée dépasse alors la fréquence visée.','At least one line reaches its audience cap, so its projected frequency exceeds the target.')+'</p>':'');
  }
  function editor(){
    return head(t('Investissements','Investment'),p.rows.length<C.maxRows?button('add','+ '+t('Ajouter une ligne','Add line'),'outline'):'')+
      `<div id="base-note"></div>
      <div class="grid-row captions"><span>${L.platform} / ${L.objective.toLowerCase()}</span><span>${t('Net de base (€)','Base net (€)')}</span><span>CPM (€)</span><span>${t('Part','Share')}</span></div>
      ${p.rows.map((r,i)=>{
        const id=rowName(r,i),edit=t('Modifier ','Edit ')+id;
        return `<div class="grid-row allocation">
          ${button('row','<strong>'+flag(r)+'</strong><small>'+escape([objectives[r.objective],r.placement,r.asset||r.segment].filter(Boolean).join(' · '))+'</small>','channel',i,edit)}
          <label><span>${t('Net de base (€)','Base net (€)')}</span>${input('net',r.net,fields.net+' · '+id,'data-row="'+i+'"')}</label>
          <label><span>CPM (€)</span>${input('cpm',r.cpm,'CPM · '+id,'data-row="'+i+'"')}</label>
          <span data-share="${i}"></span>
          ${button('row',icon,'edit',i,t('Paramètres de ','Settings for ')+id)}
        </div>`;
      }).join('')}
      <div id="base-total"></div>
      <p class="sub">${t('Ouvrez une ligne pour régler l’objectif, les dates, les taux et les frais.','Open a line to set its objective, dates, rates and fees.')}</p>`;
  }
  function updateBase(){
    const base=variants[1],x=base.total.spend;
    const ratio=r=>x?r.spend/x*100:0;
    $('#base-note').innerHTML=p.active===1?'':`<p class="hint">${t('Ces budgets de référence sont multipliés par ','These base amounts are scaled to ')}${pct(plan.scale*100)} ${t('pour la projection et les exports.','for the forecast and exports.')}</p>`;
    base.rows.forEach((r,i)=>$('[data-share="'+i+'"]').textContent=pct(ratio(r)));
    $('#base-total').innerHTML=`<div class="split">${base.rows.map(r=>`<i class="p${r.platform}" data-length="${ratio(r)}"></i>`).join('')}</div>
      <div class="base-foot"><b>${t('Budget net de référence','Base net budget')}</b><strong>${cash(x)}</strong></div>`;
    lengths();
  }
  function lengths(){
    all('[data-length]').forEach(el=>{
      el.style.width=el.dataset.length+'%';
      if(el.dataset.offset)el.style.left=el.dataset.offset+'%';
    });
  }
  function calendar(){
    const {rows,period:d}=plan,w=C.week(plan,weekIndex);
    const prev=button('prev','←','edit',0,t('Semaine précédente','Previous week'));
    const next=button('next','→','edit',0,t('Semaine suivante','Next week'));
    return head(t('Calendrier de diffusion','Flight calendar'),`<span class="badge">${scenarios[p.active]}</span>`)+
      `<div class="week-select">${prev}<label>${t('Semaine','Week')} <select id="week" aria-label="${t('Semaine','Week')}">${Array.from({length:d.weeks},(_,i)=>`<option value="${i}" ${i===weekIndex?'selected':''}>${i+1} / ${d.weeks}</option>`).join('')}</select></label>${next}<span>${period(w.start,w.end)}</span></div>
      <div class="base-foot"><span>${t('Net sur la semaine','Weekly net')}</span><strong>${cash(w.spend)}</strong></div>
      <div class="timeline"><div class="axis"><span>${date(d.start)}</span><span>${date(d.end)}</span></div>
      ${rows.map((r,i)=>{
        const f=w.flights[i];
        return `<button class="flight" data-i="${i}" data-do="row">
          <span><b>${flag(r)} · ${objectives[r.objective]}</b><span>${cash(f.spend)}</span></span>
          <span class="track"><i class="p${r.platform}" data-offset="${(C.numberOfDay(r.start)-d.a)*100/d.days}" data-length="${r.days*100/d.days}"></i><b data-offset="${weekIndex*700/d.days}" data-length="${Math.min(7,d.days-weekIndex*7)*100/d.days}"></b></span>
          <span>${period(r.start,r.end)} · ${r.days} ${t('j','days')} ${icon}</span></button>`;
      }).join('')}</div>
      <p class="sub">${t('Le cadre indique la semaine sélectionnée. Cliquez sur une barre pour éditer ses dates. Répartition uniforme par jour, dates incluses.','The outline marks the selected week. Select a bar to change its dates. Spend is spread evenly over all days, including both endpoints.')}</p>`;
  }
  function fees(){
    return head(L.fees)+`<p class="sub">${t('Tous les frais sont à zéro par défaut. Saisissez vos propres CPM pour les lignes cochées. Les frais fixes s’ajoutent une seule fois au plan.','All fees default to zero. Enter your own CPMs for the checked lines. Fixed fees are added once to the plan.')}</p>
      <div class="rates">${[...L.charges,L.fixed].map((s,i)=>`<label>${s}${i===3?' (€)':' · CPM (€)'}${input(i===3?'fixed':'fee',i===3?p.fixed:p.fees[i],s,'data-fee="'+i+'"')}<span data-cost="${i}"></span></label>`).join('')}</div>
      <div class="toggles"><div><b>${L.platform}</b>${L.charges.map(tag=>'<b>'+tag+'</b>').join('')}</div>
        ${p.rows.map((r,i)=>`<div><span>${flag(r)}<small>${objectives[r.objective]}</small></span>${L.charges.map((tag,j)=>`<label><input type="checkbox" data-channel="${i}" data-tag="${j}" aria-label="${tag+' · '+rowName(r,i)}" ${r.tags[j]?'checked':''}></label>`).join('')}</div>`).join('')}</div>
        <div class="base-foot"><b>${t('Total des frais','Total fees')}</b><strong id="fee-total"></strong></div>`;
  }
  function choices(){
    return head(t('Scénarios budgétaires','Budget scenarios'))+
      `<p class="sub">${t('Ajustez les pourcentages du budget de référence à mix et taux constants. Choisissez le scénario à afficher et à exporter.','Adjust percentages of the base budget with a constant split and rates. Choose which scenario to display and export.')}</p>
      <div class="rates factors">${['low','high','overlap'].map((k,i)=>{
        const label=i===2?fields.overlap:scenarios[i*2]+' (%)';
        return `<label>${label}${input(k,p[k],label,'data-plan="'+k+'"')}</label>`;
      }).join('')}</div>
      <div id="compare"></div><p class="sub">${t('À 0 %, les audiences des lignes sont supposées indépendantes. À 100 %, elles sont entièrement imbriquées.','At 0%, line audiences are assumed independent. At 100%, smaller audiences are entirely inside the largest.')}</p>`;
  }
  function compare(){
    const ks=['spend','gross','coverage','imp','views','clicks','conversions'];
    $('#compare').innerHTML=`<div class="options">${variants.map(({index:i,total:x})=>
      `<button type="button" data-i="${i}" data-do="choose" aria-pressed="${i===p.active}">
      <strong>${scenarios[i]} ${p.active===i?'✓':''}</strong>
      ${ks.map(k=>box(L[k],metric(k,x[k]))).join('')}</button>`).join('')}</div>`;
  }

  function update(){
    if(tab===0)updateBase();
    if(tab===2){
      [...plan.total.costs,p.fixed].forEach((v,i)=>$('[data-cost="'+i+'"]').textContent=cash(v));
      $('#fee-total').textContent=cash(plan.total.fees);
    }
    if(tab===3)compare();
    projection();detail();
  }
  function paint(focus){
    compute();brief();
    $('#private').hidden=!beforeImport;
    $('#private').innerHTML=beforeImport?t('Mode privé · Le rechargement efface les imports et les modifications depuis le premier import. Seuls les exports manuels créent des fichiers.','Private mode · Reload clears imports and edits since first import. Only manual exports create files.')+button('erase',t('Effacer et revenir au plan','Erase and return to plan'),'outline'):'';
    $('.workspace').classList.toggle('reporting',tab>=4);
    $('#detail').hidden=tab>=4;
    all('.tabs button').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===tab)));
    $('#panel').innerHTML=[editor,calendar,fees,choices,report,benchmarks,simulate][tab]();
    if(tab===1){
      lengths();
      $('[data-do=prev]').disabled=!weekIndex;
      $('[data-do=next]').disabled=weekIndex===plan.period.weeks-1;
    }
    update();
    if(focus)$(focus)?.focus({preventScroll:true});
  }
  function open(title,html,apply=null,saveLabel=t('Enregistrer','Save'),extra=''){
    const close=button('close','×','edit',0,t('Fermer','Close'));
    modal.innerHTML=`<form id="form"><header><h2 id="modal-title">${title}</h2>${close}</header>
      <div class="form-content">${html}<p id="error" role="alert"></p></div>
      <footer>${extra}${button('close',apply?t('Annuler','Cancel'):t('Fermer','Close'),'outline')}${apply?'<button type="submit" class="solid">'+saveLabel+'</button>':''}</footer></form>`;
    const form=$('#form');
    form.onsubmit=e=>{
      e.preventDefault();
      if(!apply)return;
      const data={};
      for(const field of form.querySelectorAll('[name]')){
        if(field.dataset.number){
          data[field.name]=read(field);
          if(data[field.name]===null){field.reportValidity();return;}
        }else data[field.name]=field.type==='checkbox'?field.checked:field.value.trim();
      }
      const result=apply(data);
      if(typeof result==='string'){$('#error').textContent=result;return;}
      if(!C.valid(result)){$('#error').textContent=t('Vérifiez les dates et les champs obligatoires.','Check required fields and dates.');return;}
      p=result;save();modal.close();paint();message(t('Plan mis à jour','Plan updated'));
    };
    form.oninput=e=>{
      $('#error').textContent='';
      if(e.target.dataset.number)read(e.target);
    };
    if(!modal.open)modal.showModal();
    modal.scrollTop=0;
    (form.querySelector('input,select')||form.querySelector('button')).focus({preventScroll:true});
  }
  const dates=(k,v)=>`<label>${fields[k]}<input type="date" name="${k}" required min="1950-01-01" max="2099-12-31" value="${v}"></label>`;
  const sel=(k,options,v)=>`<label>${L[k]}<select name="${k}">${options.map((s,i)=>`<option value="${i}" ${i===v?'selected':''}>${s}</option>`).join('')}</select></label>`;
  const editNum=(k,v)=>`<label>${fields[k]}${input(k,v,fields[k],'name="'+k+'"')}</label>`;
  const dateError=t('La fin doit être postérieure ou égale au début.','The end date must be on or after the start.');
  function editBrief(fresh){
    const text=(k,max)=>{
      const value=fresh?'':escape(p[k]);
      const attr='name="'+k+'" maxlength="'+max+'" required';
      return '<label class="wide">'+fields[k]+(k==='goal'?'<textarea rows="3" '+attr+'>'+value+'</textarea>':'<input '+attr+' value="'+value+'">')+'</label>';
    };
    const today=new Date(),dateNow=C.iso(Math.floor((Date.now()-today.getTimezoneOffset()*60000)/86400000));
    const a=fresh?dateNow:plan.period.start;
    const content=`<div class="form-fields">${text('name',70)}${text('target',90)}${text('goal',160)}
      ${editNum('audience',fresh?1000000:p.audience)}${dates('start',a)}
      ${fresh?'<h3 class="wide">'+t('Première ligne','First line')+'</h3>'+sel('platform',C.platforms,0)+sel('objective',objectives,0)+editNum('net',10000)+dates('end',C.shift(a,27)):''}</div>
      <p class="sub">${fresh?t('Le nouveau plan remplacera le plan courant. Les frais démarrent à zéro et les taux sont modifiables sur chaque ligne.','This will replace the current plan. Fees start at zero. Edit each line to customise rates.'):
        t('Modifier la date de début décale toutes les lignes. Le potentiel de chaque ligne reste plafonné par la taille de la cible.','Changing the start date shifts all flights. Reach on each line is capped at the audience size.')}</p>`;
    open(fresh?t('Nouveau plan','New plan'):t('Brief de campagne','Campaign brief'),content,d=>{
      if(!d.name||!d.goal||!d.target)return empty;
      const {name,target,goal,audience,start}=d;
      if(fresh){
        if(d.end<start)return dateError;
        clearReport();tab=0;weekIndex=0;
        return {name,target,goal,audience,active:1,overlap:0,low:80,high:120,fees:[0,0,0],fixed:0,
          rows:[C.line(start,d.end,audience,d.net,+d.platform,+d.objective)]};
      }
      const delta=C.numberOfDay(start)-C.numberOfDay(a);
      if(delta&&p.rows.some(r=>r.weeks?.length))return t('Des relevés hebdomadaires sont liés aux dates actuelles.','Weekly data is linked to current dates.');
      if(!C.validDate(C.shift(plan.period.end,delta)))return t('La dernière ligne dépasserait 2099.','The last flight would end after 2099.');
      const rows=p.rows.map(r=>({...r,start:C.shift(r.start,delta),end:C.shift(r.end,delta)}));
      return {...p,name,target,goal,audience,rows};
    },fresh?t('Créer le plan','Create plan'):t('Enregistrer','Save'));
  }
  function editLine(i,copy=false){
    const add=copy||i===p.rows.length;
    const r=p.rows[i]||C.line(plan.period.start,plan.period.end,p.audience);
    const extra=add?'':(p.rows.length>1?button('delete',t('Supprimer','Delete'),'danger',i):'')+
      (p.rows.length<C.maxRows?button('copy',t('Dupliquer','Duplicate'),'plain',i):'');
    open(add?t('Ajouter une ligne','Add line'):t('Modifier la ligne','Edit line'),
      `<div class="form-fields">
       ${sel('platform',C.platforms,r.platform)}${sel('objective',objectives,r.objective)}
       ${dates('start',r.start)}${dates('end',r.end)}
       ${['net','cpm','potential','frequency','vtr','ctr','cvr'].map(k=>editNum(k,r[k])).join('')}
       ${advanced(r)}
       <fieldset class="wide"><legend>${L.fees}</legend>${L.charges.map((s,j)=>`<label><input type="checkbox" name="tag${j}" ${r.tags[j]?'checked':''}>${s}</label>`).join('')}</fieldset>
       </div><p class="sub">${t('L’objectif décrit la ligne. Renseignez les CPM et les taux correspondant à votre stratégie. Le CTR et le taux de vues s’appliquent aux impressions.','The objective labels the line. Set CPM and rates to match your strategy. CTR and view rate apply to impressions.')}</p>`,
      d=>{
        if(d.end<d.start)return dateError;
        const tags=L.charges.map((_,j)=>d['tag'+j]);
        tags.forEach((_,j)=>delete d['tag'+j]);
        const rows=p.rows.slice();
        for(const k of [...Object.keys(A.rates),'value','weekly'])d[k]=parseOptional(d[k]);
        if(!add&&r.weeks?.some(([day])=>day>d.end||C.shift(day,6)<d.start))return t('Relevé hebdomadaire hors période.','Weekly data outside flight.');
        rows[add?rows.length:i]={...(add?{}:r),...d,platform:+d.platform,objective:+d.objective,tags};
        return {...p,rows};
      },add?t('Ajouter','Add'):t('Enregistrer','Save'),extra);
  }
  function help(){
    const items=[
      [t('Analyse et bilan','Analysis and reporting'),t('Dans Analyse & bilan, renseignez les cumuls par ligne et les relevés par semaine séparément. Comparez uniquement des événements, fenêtres d’attribution et définitions vidéo compatibles. Les écarts comparent les cumuls au plan complet du scénario actif. Le fichier JSON permet de reprendre le travail. Les feuilles détaillées Excel sont des instantanés du plan entier, hors filtres.','Enter cumulative results and weekly data separately. Compare like events, attribution windows and video definitions. Variances compare actuals to the full selected scenario. Use JSON to resume work. Detailed Excel tabs capture the entire unfiltered plan at export time.')],
      [t('Construction du plan','Building a plan'),t('Le brief fixe la cible commune. Chaque ligne précise une plateforme, une optimisation, des dates et ses propres hypothèses. Les objectifs ne modifient pas les taux saisis. Une ligne à 0 € est en pause.','The brief defines a shared audience. Each line has a platform, objective, schedule and assumptions. Objectives do not override the entered rates. A line with €0 spend is paused.')],
      [t('Coûts et volumes','Costs and volumes'),t('Impressions = net média × 1 000 / CPM. Les vues à 6 s et les clics utilisent les taux sur impressions. Les conversions sont calculées sur les clics. La fréquence visée est une hypothèse minimale lorsque l’audience sature.','Impressions = net spend × 1,000 / CPM. Six-second views and clicks use impression-based rates. Conversions use clicks. Target frequency is a floor when the audience saturates.')],
      [L.fees,t('Chaque tarif activé est multiplié par les impressions de la ligne puis divisé par 1 000 et arrondi au centime. Le total HT ajoute ces frais et le forfait fixe au net média.','Multiply each enabled rate by line impressions, divide by 1,000 and round to cents. Total before tax includes media, these charges and the fixed fee.')],
      [L.reach,t('Par ligne, le reach vaut le minimum entre impressions / fréquence, potentiel de la ligne et taille de la cible. Le modèle indépendant multiplie les parts non touchées pour estimer la part non exposée. Le réglage de recouvrement rapproche le résultat du reach de la plus grande ligne. À 50 %, ces deux résultats ont le même poids.','Line reach is the minimum of impressions / frequency, line potential and audience size. The independent model multiplies unreached shares to estimate the unexposed audience. The overlap setting moves that estimate toward the largest line’s reach. At 50%, the two estimates have equal weight.')],
      [t('Limites','Limitations'),t('Les lignes, même sur une même régie, partagent cette hypothèse. Si leurs audiences sont très proches, augmentez le recouvrement dans Scénarios. Seule une mesure dédupliquée peut confirmer la couverture réelle. Les scénarios gardent les CPM et taux saisis et répartissent le net uniformément sur les jours de chaque ligne.','All lines use the same assumption, including lines on the same platform. For similar audiences, increase overlap under Scenarios. Only deduplicated measurement can establish actual reach. Scenarios hold CPM and rates constant and pace each line evenly over its dates.')],
      [t('Confidentialité et exports','Privacy and exports'),t('Avant import Excel, le plan reste dans la session de cet onglet. Après import, les données et modifications restent uniquement en mémoire jusqu’au rechargement, au départ de la page ou à l’effacement. Pour le conserver, téléchargez le classeur Excel. Les cellules bleues y sont modifiables. Le PDF reprend le scénario retenu et la comparaison des trois budgets.','Before importing Excel this tab stores the plan for the session. After import all edits and imported data stay in memory until you reload, leave or clear. Download the Excel workbook to keep it. Blue cells are editable. The PDF includes the selected plan and compares all three budgets.')]
    ];
    open(t('Méthode de calcul','How it works'),items.map(([a,b])=>'<h3>'+a+'</h3><p>'+b+'</p>').join(''));
  }
  function download(kind){
    try{
      const data=kind==='pdf'?window.PlannerPDF(p,en):window.PlannerXLSX(p,en);
      const url=URL.createObjectURL(new Blob([data],{type:kind==='pdf'?'application/pdf':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));
      const link=document.createElement('a');
      link.href=url;link.download='PS-Media-Planner-'+p.name.replace(/[^\p{L}\d]+/gu,'-').slice(0,55)+'-'+scenarios[p.active]+'.'+kind;
      document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),20000);
      message(t('Export généré','Export generated')+' · '+kind.toUpperCase());
    }catch{message(t('Impossible de générer le fichier. Rechargez la page puis réessayez.','Unable to generate file. Reload and retry.'));}
  }
  const A=window.PlanInsights(C,en);
  const dimensions={platform:L.platform,objective:L.objective,...A.dims};
  const dim=(r,k)=>k==='platform'?C.platforms[r.platform]:k==='objective'?objectives[r.objective]:r[k]||'—';
  let from='',until='';
  const filter={},sets=Object.keys(A.sets);
  let group='',view=sets[0],mode='plan',sort='',ascending=false;
  const optional=(k,label,v,max=100)=>`<label>${label}<input type="number" min="0" max="${max}" step="any" name="${k}" value="${v??''}"></label>`;
  function advanced(r){
    return `<h3 class="wide">${t('Découpage du plan','Breakdowns')}</h3>`+
      Object.entries(A.dims).map(([k,l])=>`<label>${l}<input name="${k}" maxlength="90" value="${escape(r[k]||'')}"></label>`).join('')+
      `<h3 class="wide">${t('Hypothèses facultatives','Optional assumptions')}</h3>`+
      Object.entries(A.rates).map(([k,l])=>optional(k,l+' (%)',r[k])).join('')+
      optional('value',t('Valeur par conversion (€)','Conversion value (€)'),r.value,1e8)+
      optional('weekly',t('Fréquence visée / 7 j','Target frequency / 7 days'),r.weekly,1000);
  }
  const parseOptional=v=>v===''?null:Number(v);
  function actuals(i){
    const r=p.rows[i];
    open(rowName(r,i),`<p class="sub">${t('Saisissez les cumuls de la ligne. Laissez vides les données inconnues. Utilisez les clics de destination.','Enter cumulative line results. Leave unknowns blank. Use destination clicks.')}</p><div class="form-fields">`+
      Object.entries(A.counts).map(([k,l])=>optional(k,l+(['spend','sales'].includes(k)?' (€)':''),r.real?.[k],1e13)).join('')+'</div>',d=>{
        const real=Object.fromEntries(Object.entries(d).map(([k,v])=>[k,parseOptional(v)]));
        if(real.imp!=null&&real.reach>real.imp)return t('Le reach dépasse les impressions.','Reach exceeds impressions.');
        return {...p,rows:p.rows.map((v,j)=>j===i?{...v,real}:v)};
      });
  }
  function reverse(i){
    const r=p.rows[i],x=A.forecast(plan.rows[i]);
    const options={reach:1000/r.cpm/r.frequency,imp:1000/r.cpm,views:10*r.vtr/r.cpm,clicks:10*r.ctr/r.cpm,conversions:r.ctr*r.cvr/(10*r.cpm)};
    const quote=d=>{
      if(!options[d.kpi]||!d.amount)return null;
      if(d.kpi==='reach'&&+d.amount>Math.min(r.potential,p.audience))return null;
      const net=Math.ceil(+d.amount/options[d.kpi]/plan.scale*100)/100;
      if(!C.validNum('net',net))return null;
      return {...p,rows:p.rows.map((v,j)=>i===j?{...v,net}:v)};
    };
    const error=t('Vérifiez le potentiel, le taux et le volume cible.','Check potential, rate and target volume.');
    open(t('Budget par objectif','Budget by goal')+' · '+C.platforms[r.platform],
      `<div class="form-fields"><label>KPI<select name="kpi">${Object.keys(options).map(k=>`<option value="${k}">${A.labels[k]}</option>`).join('')}</select></label>
      <label>${t('Volume visé','Target volume')}<input type="number" min="1" required name="amount" value="${Math.max(1,Math.round(x.reach))}"></label></div>
      <p class="sub">${scenarios[p.active]} · ${t('CPM et taux constants. Appliquer modifie le budget de référence de cette ligne pour tous les scénarios.','Constant CPM and rates. Applying changes this line’s base budget for all scenarios.')}</p><strong id="quote"></strong>`,d=>quote(d)||error,t('Appliquer','Apply'));
    function preview(){
      const result=quote(Object.fromEntries(new FormData($('#form'))));
      if(!result){$('#quote').textContent=error;return;}
      const next=C.calculate(result);
      $('#quote').textContent=L.spend+' '+cash(next.rows[i].spend)+' · '+t('Plan HT','Plan excl. tax')+' '+cash(next.total.gross);
    }
    $('#form').addEventListener('input',preview);preview();
  }
  const fmt=(k,v)=>v==null?'—':A.specs[k]?.[3]===100?pct(v,2):['spend','sales'].includes(k)||A.specs[k]?.[1]==='spend'?cash(v,4):num(v,A.specs[k]?2:0);
  const picker=(id,label,opts,val)=>`<label>${label}<select data-pick="${id}">${Object.entries(opts).map(([k,l])=>`<option value="${escape(k)}" ${val===k?'selected':''}>${escape(l)}</option>`).join('')}</select></label>`;
  const nameOf=(r,i)=>[i+1,C.platforms[r.platform],r.wave,r.placement,r.asset||r.segment].filter(Boolean).join(' · ');
  function report(){
    const any=t('Tous','All'),keys=A.sets[view];
    let filters='';
    for(const [k,l] of Object.entries(dimensions)){
      const values=[...new Set(plan.rows.map(r=>dim(r,k)))].sort();
      if(!values.includes(filter[k]))delete filter[k];
      if(values.length>1)filters+=picker(k,l,{'':any,...Object.fromEntries(values.map(v=>[v,v]))},filter[k]||'');
    }
    filters+='<label>'+t('Actif à partir du','Active from')+'<input type="date" data-pick="from" value="'+from+'"></label><label>'+t('Jusqu’au','Through')+'<input type="date" data-pick="until" value="'+until+'"></label>';
    const activeFilters=Object.keys(filter).length+Number(!!from)+Number(!!until);
    const rows=plan.rows.map((r,i)=>({...r,i})).filter(r=>(!from||r.end>=from)&&(!until||r.start<=until)&&(!from||!until||from<=until)&&Object.entries(filter).every(([k,v])=>!v||dim(r,k)===v));
    const groups=new Map();
    for(const r of rows){
      const id=group?dim(r,group):nameOf(r,r.i);
      if(!groups.has(id))groups.set(id,[]);
      groups.get(id).push(r);
    }
    function pair(lines){
      const est=A.aggregate(lines.map(A.forecast)),real=A.aggregate(lines.map(r=>({...r.real,potential:r.potential})));
      if(new Set(lines.map(r=>r.event||'')).size>1){
        for(const k of ['conversions','cvr','cpa'])est[k]=real[k]=null;
      }
      return {est,real};
    }
    const list=Array.from(groups,([id,lines])=>({id,lines,...pair(lines)}));
    const value=(item,k)=>mode==='plan'?item.est[k]:item.real[k];
    if(sort)list.sort((a,b)=>{
      const x=value(a,sort),y=value(b,sort);
      return x==null?+(y!=null):y==null?-1:(ascending?1:-1)*(x-y);
    });
    const cells=item=>keys.map(k=>{
      const a=item.est[k],b=item.real[k],delta=a>0&&b!=null?(b/a-1)*100:null;
      return '<td>'+fmt(k,value(item,k))+(mode==='compare'?'<small>'+fmt(k,a)+' · '+(delta==null?'—':(delta>0?'+':'')+pct(delta,1))+'</small>':'')+'</td>';
    }).join('');
    const body=list.map(item=>{
      const i=item.lines[0].i;
      return `<tr><th scope="row">${escape(item.id)}${group?' ('+item.lines.length+')':'<small>'+button('actuals',t('Saisir le réel','Enter actuals'),'link',i)+' · '+button('reverse',t('Budget cible','Goal budget'),'link',i)+'</small>'}</th>${cells(item)}</tr>`;
    }).join('');
    const totals=pair(rows),logged=rows.filter(r=>r.real?.spend!=null);
    const spent=logged.reduce((s,r)=>s+r.real.spend,0),budget=logged.reduce((s,r)=>s+r.spend,0);
    const recap=[box(t('Lignes retenues','Selected lines'),rows.length+' / '+plan.rows.length),box(t('Net prévu','Planned net'),cash(totals.est.spend||0)),box(t('Dépensé','Spent')+' · '+logged.length+'/'+rows.length,logged.length?cash(spent):'—'),box(t('Solde renseigné','Reported balance'),logged.length?cash(budget-spent):'—')].join('');
    return `<div class="insight">${head(t('Analyse du plan','Plan analysis'),button('clear',t('Réinitialiser','Reset'),'link'))}
      <div class="picks">${picker('mode',t('Lecture','Mode'),{plan:t('Prévu','Forecast'),real:t('Réalisé','Actuals'),compare:t('Réel vs prévu','Actual vs plan')},mode)}
      ${picker('view',t('Indicateurs','Metrics'),Object.fromEntries(sets.map(s=>[s,s])),view)}
      ${picker('group',t('Regrouper par','Group by'),{'':t('Ligne','Line'),...dimensions},group)}</div>
      <details ${activeFilters?'open':''}><summary>${t('Filtres','Filters')} · ${activeFilters}</summary><div class="picks">${filters||t('Aucune dimension variable.','No varying dimensions.')}</div><p class="sub">${t('Les dates sélectionnent des lignes actives, sans proratiser les cumuls.','Dates select intersecting flights without prorating totals.')}</p></details>
      <div class="section-head">${button('bulk',t('Coller le réalisé','Paste actuals'),'outline')}<span>${button('backup',t('Sauvegarder (.json)','Save (.json)'),'link')} · ${button('restore',t('Rouvrir','Reopen'),'link')}</span></div>
      <div class="recap">${recap}</div>
      <p class="sub">${scenarios[p.active]} · ${t('Solde sur les lignes renseignées uniquement. Cliquez sur un indicateur pour trier.','Balance covers reported lines only. Click a metric to sort.')}
      ${mode==='compare'?t('En dessous du réel, prévision et écart relatif.','Forecast and relative variance appear below actuals.'):''}</p>
      ${rows.length?table([dimensions[group]||t('Ligne','Line'),...keys.map(k=>button('sort',A.labels[k]+(sort===k?ascending?' ↑':' ↓':' ↕'),'plain',keys.indexOf(k)))],body,'<th>Total</th>'+cells(totals),view):t('Aucune ligne. Retirez un filtre.','No lines. Remove a filter.')}
      <p class="sub">${t('Les ratios utilisent les volumes cumulés. Un tiret indique une donnée manquante ou non agrégeable. Reach et fréquence restent par ligne. La couverture utilise le potentiel de la ligne. CVR = conversions / clics. Les VTR utilisent les impressions.','Ratios use summed volumes. Dashes indicate missing or non-additive data. Reach and frequency stay at line level. Coverage uses line potential. CVR = conversions / clicks. VTRs use impressions.')}</p>
      ${weeklyReport(rows)}
      </div>`;
  }
  function clearReport(){
    for(const k of Object.keys(filter))delete filter[k];
    from=until=group=sort='';mode='plan';view=sets[0];ascending=false;
  }
  $('#panel').addEventListener('change',e=>{
    const k=e.target.dataset.pick,v=e.target.value;
    if(!k||k.startsWith('lab-'))return;
    if(k==='from')from=v;else if(k==='until')until=v;else if(k==='mode')mode=v;
    else if(k==='view'){view=v;sort='';}
    else if(k==='group')group=v;
    else if(v)filter[k]=v;else delete filter[k];
    paint('[data-pick="'+k+'"]');
  });
  function bulk(){
    const keys=Object.keys(A.counts);
    open(t('Importer les cumuls','Import cumulative results'),
      `<p class="sub">${t('Collez les colonnes Excel dans cet ordre, sans en-tête. Le numéro correspond à la ligne du plan. Les cellules vides conservent les valeurs précédentes. Saisissez 0 pour un zéro mesuré.','Paste spreadsheet columns in this order without headers. Use plan row numbers. Blanks preserve previous values. Enter 0 for measured zero.')}</p>
      <p># · ${Object.values(A.counts).join(' · ')}</p><div class="form-fields"><label class="wide">${t('Données cumulées','Cumulative results')}<textarea required name="data" rows="7" placeholder="1&#9;1200&#9;240000&#9;80000"></textarea></label></div>`,d=>{
        const rows=p.rows.slice(),used=new Set();
        for(const [j,line] of d.data.split(/\r?\n/).entries()){
          const [id,...values]=line.split(/\t|;/),i=Number(id)-1;
          const error=t('Vérifiez les colonnes et le numéro à la ligne ','Check columns and ID on row ')+(j+1);
          if(!rows[i]||used.has(i)||!values.length||values.length>keys.length)return error;
          used.add(i);
          const real={...rows[i].real};
          for(const [n,raw] of values.entries()){
            if(!raw.trim())continue;
            const v=raw.replace(/[\s€]/g,'').replace(',','.');
            if(!/^\d+(\.\d+)?$/.test(v)||+v>1e13)return error;
            real[keys[n]]=Number(v);
          }
          if(real.imp!=null&&real.reach>real.imp)return error;
          rows[i]={...rows[i],real};
        }
        mode='compare';return {...p,rows};
      },t('Mettre à jour','Update'));
  }
  function backup(){
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob([JSON.stringify({...p,version:2})],{type:'application/json'}));
    a.download='PS-Media-Plan.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  }
  function restore(){
    let data;
    open(t('Rouvrir un plan','Reopen plan'),`<p>${t('Le fichier JSON remplacera le plan actuel dans cet onglet.','The JSON file will replace the current plan in this tab.')}</p><input type="file" id="source" accept=".json" required>`,()=>{
      if(!data)return t('Sélectionnez un fichier de plan valide.','Choose a valid plan file.');
      clearReport();tab=weekIndex=0;
      return data;
    },t('Remplacer','Replace'));
    const source=$('#source');
    source.onchange=async()=>{
      data=null;
      const file=source.files[0];
      try{
        if(!file||file.size>4000000)throw Error();
        const obj=JSON.parse(await file.text());
        if(!C.valid(obj)||obj.version!==2||obj.rows.some(r=>!A.valid(r)))throw Error();
        if(source.files[0]===file)data=obj;
      }catch{$('#error').textContent=t('Fichier invalide ou trop volumineux.','Invalid or oversized file.');}
    };
  }
  function weeklyReport(rows){
    const data=rows.flatMap(r=>(r.weeks||[]).filter(([day])=>(!from||C.shift(day,6)>=from)&&(!until||day<=until)).map(([date,imp,reach])=>({r,date,imp,reach,f:imp/reach}))).sort((a,b)=>a.date.localeCompare(b.date));
    const title=t('Répétition hebdomadaire','Weekly frequency');
    return head(title,button('weekly',t('Coller depuis Excel','Paste from Excel'),'outline'))+
      (data.length?table([t('Ligne','Line'),t('Lundi','Monday'),L.imp,'Reach',L.frequency,t('Cible / 7 j','Target / 7 days'),t('Écart','Gap')],
      data.map(({r,date,imp,reach,f})=>`<tr><th>${escape(nameOf(r,r.i))}</th><td>${date}</td><td>${num(imp)}</td><td>${num(reach)}</td><td>${num(f,2)}</td><td>${r.weekly||'—'}</td><td>${r.weekly?(f>r.weekly?'▲ +':'')+num(f-r.weekly,2):'—'}</td></tr>`).join(''),'',title):
      '<p class="sub">'+t('Importez les impressions et le reach de chaque semaine. Définissez la cible sur la ligne du plan.','Import each week’s impressions and reach. Set a target in line settings.')+'</p>');
  }
  function weekly(){
    open(t('Relevés hebdomadaires','Weekly data'),`<div class="form-fields"><label class="wide">${t('Ligne','Line')}<select name="line">${p.rows.map((r,i)=>`<option value="${i}">${escape(nameOf(r,i))}</option>`).join('')}</select></label>
      <label class="wide">${t('Lundi (AAAA-MM-JJ), impressions, reach. Trois colonnes Excel sans en-tête. Remplace le relevé de cette ligne uniquement.','Monday (YYYY-MM-DD), impressions, reach. Three spreadsheet columns without headers. Replaces this line’s weekly data only.')}<textarea name="weeks" rows="8" placeholder="2027-01-04&#9;300000&#9;100000"></textarea></label></div>`,d=>{
        const i=+d.line,r=p.rows[i],weeks=[],seen=new Set();
        for(const line of d.weeks?d.weeks.split(/\r?\n/):[]){
          const parts=line.split(/[;\t]/),date=parts[0].trim();
          const [imp,reach]=parts.slice(1).map(s=>Number(s.replace(/\s/g,'')));
          if(parts.length!==3||!C.validDate(date)||new Date(date).getUTCDay()!==1||date>r.end||C.shift(date,6)<r.start||seen.has(date)||!Number.isSafeInteger(imp)||!Number.isSafeInteger(reach)||reach<=0||imp<reach)return t('Vérifiez la semaine, la période et les volumes, ligne ','Check week, dates and volumes on row ')+(weeks.length+1);
          weeks.push([date,imp,reach]);seen.add(date);
        }
        return {...p,rows:p.rows.map((r,j)=>i===j?{...r,weeks}:r)};
      });
    const f=$('#form').elements;
    f.line.onchange=()=>{f.weeks.value=(p.rows[+f.line.value].weeks||[]).map(w=>w.join('\t')).join('\n');};
    f.line.onchange();
  }
  // An import forks the current plan in RAM. The original session is untouched.
  let books=[],beforeImport=null,generation=0,loading=false,errors=[],selection={},by='platform',target='',indicator='cpm';
  let goal='views',scope='all',bound=20,pressure=50,curve=0,source='forecast',proposal=null,undo=null;
  const M=window.MediaResponse;
  const options=(k,l,values,v)=>picker('lab-'+k,l,values,String(v));
  const controls={file:t('Fichier','File'),platform:L.platform,campaign:t('Activation / campagne','Activation / campaign'),objective:L.objective,format:'Format',segment:'Audience',period:t('Période / volet','Period / segment'),creative:t('Création','Creative'),event:t('Conversion suivie','Conversion event')};
  const ratios={...A.specs,threeRate:['VTR 3 s','three','imp',100],thruRate:['ThruPlay / imp.','thru','imp',100],resultRate:[t('Résultats 15 s / imp.','15s results / imp.'),'results15','imp',100],rawCpl:['CPL plateforme','spend','rawLeads']};
  delete ratios.coverage;
  const totalOf=(rows,k)=>rows.reduce((s,r)=>s+(r[k]??0),0);
  function reference(rows,k){
    const [,a,b,m=1]=ratios[k];
    const valid=rows.filter(r=>r[a]!=null&&r[b]!=null);
    const denominator=totalOf(valid,b);
    const mixed=(a==='conversions'||b==='conversions')&&new Set(valid.map(r=>r.event)).size>1;
    const value=!denominator||mixed?null:totalOf(valid,a)*m/denominator;
    const values=valid.filter(r=>r[b]>0).map(r=>r[a]*m/r[b]).sort((a,b)=>a-b);
    const q=p=>{const x=p*(values.length-1),i=Math.floor(x);return values.length?values[i]+(x-i)*(values[Math.ceil(x)]-values[i]):null;};
    return {value,n:valid.length,p25:q(.25),median:q(.5),p75:q(.75),mixed};
  }
  const formatRef=(k,v)=>v==null?'—':ratios[k][3]===100?pct(v,3):ratios[k][1]==='spend'?cash(v,4):num(v,3);
  const allRows=()=>books.flatMap(b=>b.rows);
  const chosen=()=>allRows().filter(r=>Object.entries(selection).every(([k,v])=>!v||(r[k]||'—')===v));
  const samePlatform=(a,b)=>a.toLowerCase()===b.toLowerCase();
  function candidates(rows){
    const platforms=[...new Set(rows.map(r=>r.platform))];
    if(platforms.length!==1||!platforms[0])return {};
    return Object.fromEntries(p.rows.flatMap((r,i)=>samePlatform(C.platforms[r.platform],platforms[0])?[[i,nameOf(r,i)]]:[]));
  }
  function assumptions(rows){
    const result={};
    for(const k of ['cpm','ctr','vtr','hook','long','complete','landing','basket','quality','cvr']){
      const {value,n}=reference(rows,k);
      if(value==null||n!==rows.length)continue;
      const v=Math.round(value*1000)/1000;
      if(k==='cpm'?C.validNum('cpm',v):v>=0&&v<=100)result[k]=v;
    }
    return result;
  }
  function makeHistorical(){
    const groups=new Map();
    for(const r of chosen()){
      const platform=C.platforms.findIndex(name=>samePlatform(r.platform,name));
      if(platform<0)return t('Plateforme inconnue. Filtrez les plateformes reconnues.','Unknown platform. Filter to supported platforms.');
      const key=JSON.stringify([platform,r[by],r.event]);
      if(!groups.has(key))groups.set(key,{platform,label:r[by]||'—',list:[]});
      groups.get(key).list.push(r);
    }
    const rows=[];
    for(const {platform,label,list} of groups.values()){
      const spend=C.money(totalOf(list,'spend')),values=assumptions(list);
      if(!spend)continue;
      if(!values.cpm||!C.validNum('net',spend))return t('CPM ou budget hors limites. Changez de regroupement.','CPM or budget outside limits. Change the grouping.');
      const real={};
      for(const k of Object.keys(A.counts)){
        if(k==='reach'&&list.length>1)continue;
        if(list.every(r=>r[k]!=null))real[k]=totalOf(list,k);
      }
      const objective=real.conversions?3:real.views||real.full?1:real.clicks?2:0;
      const row=C.line(plan.period.start,plan.period.end,p.audience,spend,platform,objective);
      const frequency=real.reach?Math.round(real.imp/real.reach*100)/100:0;
      if(C.validNum('frequency',frequency))row.frequency=frequency;
      rows.push({...row,vtr:0,ctr:0,cvr:0,...values,real,wave:label.slice(0,90),event:list[0].event.slice(0,90)});
    }
    if(!rows.length||rows.length>C.maxRows)return t('Choisissez entre 1 et 150 groupes avec dépenses.','Select 1–150 groups with spend.');
    return {...p,name:t('Simulation privée','Private simulation'),goal:t('Simulation sur les résultats importés','Scenario based on imported results'),rows,active:1,fees:[0,0,0],fixed:0};
  }
  function historical(){
    const next=makeHistorical();
    if(typeof next==='string'){open(t('Sélection à ajuster','Adjust selection'),'<p>'+next+'</p>');return;}
    const summary=table([L.platform,controls[by],L.spend],next.rows.map(r=>'<tr><th>'+C.platforms[r.platform]+'</th><td>'+escape(r.wave)+'</td><td>'+cash(r.net)+'</td></tr>').join(''),'','Preview');
    open(t('Créer une simulation privée','Create a private simulation'),`<p>${next.rows.length} ${t('lignes','lines')} · ${cash(totalOf(next.rows,'net'))}</p>${summary}
      <p>${t('Remplace le plan de travail temporaire. Une ligne par groupe, plateforme et événement avec dépenses. Les cumuls alimentent le réalisé. Dates et cible du plan courant, frais à zéro. Vérifiez la fréquence (4 par défaut sans reach unique), les objectifs et les taux manquants (0 pour CTR, CVR ou VTR 6 s). Effacer rétablit le plan antérieur au premier import.','Replaces the temporary working plan. One line per group, platform and event with spend. Totals populate actuals. Current dates and audience, zero fees. Review frequency (default 4 without unique reach), objectives and missing rates (0 for CTR, CVR or 6s VTR). Erasing restores the plan before the first import.')}</p>`,()=>{
        source='actual';scope='all';target='';curve=0;undo=null;tab=6;weekIndex=0;clearReport();
        goal=['conversions','views','full','lpv','clicks','atc','sales'].find(k=>next.rows.some(r=>r.real[k]>0))||'clicks';
        return next;
      },t('Simuler','Simulate'));
  }
  function applyReference(){
    const rows=chosen(),i=+target,values=assumptions(rows);
    if(!Object.hasOwn(candidates(rows),target)||!values.cpm)return;
    const checks=Object.entries(values).map(([k,v])=>`<label class="metric-check"><input type="checkbox" name="${k}" ${k==='cvr'?'':'checked'}>${ratios[k][0]} · ${formatRef(k,p.rows[i][k])} → ${formatRef(k,v)}</label>`).join('');
    open(t('Reprendre les hypothèses','Use assumptions'),`<p>${escape(nameOf(p.rows[i],i))}</p>${checks}<p class="sub">${t('Vérifiez les définitions de clics et de conversions. Seuls les taux disponibles sur toutes les lignes sont proposés. Le budget reste inchangé.','Check click and conversion definitions. Only fully covered rates are offered. Budget stays unchanged.')}</p>`,d=>{
      const next={...p.rows[i]};
      for(const [k,v] of Object.entries(values))if(d[k])next[k]=v;
      undo=null;
      return {...p,rows:p.rows.map((r,j)=>i===j?next:r)};
    });
  }
  function clearBooks(){
    generation++;loading=false;source='forecast';goal='views';scope='all';curve=0;books=[];errors=[];selection={};target='';by='platform';indicator='cpm';undo=proposal=null;
    if(beforeImport){p=beforeImport;beforeImport=null;clearReport();weekIndex=0;}
    modal.close();modal.replaceChildren();
    paint();
  }
  async function importFiles(input){
    const files=Array.from(input.files),id=++generation;
    input.value='';
    if(!files.length)return;
    if(!beforeImport){beforeImport=structuredClone(p);undo=null;}
    loading=true;errors=[];paint();
    for(const f of files){
      if(id!==generation)return;
      if(books.length>=12){errors.push(t('Limite de 12 classeurs.','12 workbook limit.'));break;}
      try{
        const book=await window.ReadMediaBook(f);
        if(id!==generation)return;
        if(books.some(b=>b.file===f.name||JSON.stringify(b.rows.map(({file,...r})=>r))===JSON.stringify(book.rows))){
          errors.push(f.name+' · '+t('Doublon ignoré','Duplicate ignored'));continue;
        }
        book.file=f.name;
        book.rows.forEach(r=>r.file=f.name);
        books.push(book);
      }catch(e){
        if(id!==generation)return;
        errors.push(f.name+' · '+(e.message==='size'?t('Classeur trop volumineux','Workbook too large'):e.message==='headers'?t('Tableau réel non reconnu. Vérifiez les colonnes de dépenses et impressions.','No actuals table recognized. Check spend and impressions.'):t('Fichier illisible, protégé ou navigateur incompatible.','Unreadable or protected file, or unsupported browser.')));
      }
    }
    if(id===generation){
      loading=false;selection={};target='';
      const data=allRows();
      by=['platform','format','campaign','segment','creative'].find(k=>new Set(data.map(r=>r[k]).filter(Boolean)).size>1)||'platform';
      paint();
    }
  }
  function benchmarks(){
    const rows=chosen(),all=allRows();
    let html=`<div class="insight lab">${head(t('Benchmarks privés','Private benchmarks'),books.length?button('resetBench',t('Tous les résultats','All results'),'link'):'')}
      <p class="sub">${t('Sélectionnez un ou plusieurs bilans Excel. Lecture dans cet onglet, sans envoi ni sauvegarde automatique. Les macros ne sont pas exécutées.','Select one or more Excel reports. Read in this tab without uploads or autosave. Macros never run.')}</p>
      <label class="pickfile">${loading?t('Lecture en cours…','Reading…'):t('Importer des bilans','Import reports')} · XLSX / XLSM
      <input id="reports" type="file" autocomplete="off" multiple accept=".xlsx,.xlsm" ${loading?'disabled':''}></label>
      <p class="sub">${t('32 Mo par fichier. Un tableau de détail par classeur. Valeurs Excel enregistrées, montants en euros. Évitez les périodes en double.','32 MB per file. One detail table per workbook. Saved cell values, amounts in EUR. Avoid overlapping reports.')}</p>
      ${errors.map(s=>'<p role="alert">'+escape(s)+'</p>').join('')}`;
    if(!books.length)return html+`<p>${t('Feuilles prioritaires','Preferred sheets')} · Datas, Données, DATA SOCIAL, Semaines, Réalisé.</p></div>`;
    html+=books.map((b,i)=>`<details class="book"><summary>${escape(b.file)} · ${b.rows.length} ${t('lignes','rows')} · ${cash(totalOf(b.rows,'spend'))}</summary>
      <p>${escape(b.sheet)} · ${b.start}–${b.end} · ${num(totalOf(b.rows,'imp'))} impressions · ${b.skipped} ${t('écartées','skipped')}</p>
      <p class="sub">${Object.entries(b.headers).map(([k,v])=>escape((controls[k]||A.labels[k]||k)+' ← '+v)).join(' · ')}</p>
      ${button('removeBook',t('Retirer du calcul','Exclude workbook'),'outline',i)}</details>`).join('');
    const filters=Object.entries(controls).map(([k,l])=>{
      const values=[...new Set(all.map(r=>r[k]||'—'))].sort();
      return values.length>1?options('f-'+k,l,{'':t('Tous','All'),...Object.fromEntries(values.map(v=>[v,v]))},selection[k]||''):'';
    }).join('');
    const available=Object.fromEntries(Object.entries(ratios).filter(([k,[,a,b]])=>all.some(r=>r[a]!=null&&r[b]!=null)).map(([k,[name]])=>[k,name]));
    if(!available[indicator])indicator='cpm';
    const stats=reference(rows,indicator);
    html+=`<details open><summary>${t('Filtres','Filters')}</summary><div class="picks">${filters}</div></details>
      <div class="picks">${options('indicator','KPI',available,indicator)}${options('by',t('Regrouper par','Group by'),controls,by)}</div>
      <div class="recap">${box(t('Sélection','Selected'),rows.length+' / '+all.length)}${box(L.spend,cash(totalOf(rows,'spend')))}${box('Impressions',num(totalOf(rows,'imp')))}${box(ratios[indicator][0],formatRef(indicator,stats.value))}</div>`;
    if(!rows.length)return html+'<p>'+t('Aucun résultat. Retirez un filtre.','No results. Remove a filter.')+'</p></div>';
    const groups=new Map();
    for(const r of rows){const key=r[by]||'—';if(!groups.has(key))groups.set(key,[]);groups.get(key).push(r);}
    const lines=[...groups].map(([key,list])=>{
      const s=reference(list,indicator),f=v=>formatRef(indicator,v);
      return '<tr><th>'+escape(key)+'</th><td>'+s.n+' / '+list.length+'</td><td>'+cash(totalOf(list,'spend'))+'</td><td>'+f(s.value)+'</td>'+[s.p25,s.median,s.p75].map(v=>'<td>'+f(s.mixed?null:v)+'</td>').join('')+'</tr>';
    }).join('');
    const targets=candidates(rows),values=assumptions(rows);
    if(!Object.hasOwn(targets,target))target='';
    if(books.length>1&&!selection.file)html+='<p class="sub">'+t('Plusieurs bilans sélectionnés. Vérifiez le périmètre et les éventuels doublons avant de simuler.','Multiple reports selected. Check scope and potential overlaps before simulating.')+'</p>';
    html+=button('historical',t('Simuler avec cette sélection','Simulate selection'),'solid');
    return html+table([controls[by],t('Exploitables','Usable'),L.spend,ratios[indicator][0],'P25',t('Médiane','Median'),'P75'],lines,'','Benchmarks')+
      `<p class="sub">${t('KPI sur les sommes des lignes renseignées. Quartiles par ligne avec dénominateur positif. Les lignes peuvent représenter des jours ou des créations. Fréquence = impressions / somme des reach par ligne, sans déduplication. Les événements différents ne sont pas cumulés.','KPI uses totals for reported rows. Quartiles use rows with positive denominators. Rows can represent days or creatives. Frequency uses summed line reach without deduplication. Different events are kept separate.')}</p>
      <details><summary>${t('Tous les indicateurs','All metrics')}</summary>${table(['KPI',t('Valeur','Value'),t('Lignes','Rows')],Object.entries(available).map(([k,l])=>{const x=reference(rows,k);return '<tr><th>'+l+'</th><td>'+formatRef(k,x.value)+'</td><td>'+x.n+' / '+rows.length+'</td></tr>';}).join(''),'','KPI')}</details>
      ${head(t('Calibrer une ligne','Calibrate a line'))}
      ${Object.keys(targets).length&&values.cpm?'<div class="picks">'+options('target',t('Ligne du plan','Plan line'),{'':t('Choisir une ligne','Choose a line'),...targets},target)+'</div>'+(target!==''?button('applyReference',t('Comparer les hypothèses','Compare assumptions'),'outline'):''):t('Filtrez une seule plateforme présente au plan avec un CPM exploitable.','Filter to one platform present in the plan with a usable CPM.')}
      </div>`;
  }
  function chart(l,next){
    const y=v=>183-158*M.response(l,l.base*v)/M.response(l,l.base*2);
    const x=v=>52+260*v;
    const points=Array.from({length:101},(_,i)=>x(i/50)+','+y(i/50)).join(' ');
    const tick=v=>`<text x="${x(v)}" y="207" text-anchor="middle">${v*100}%</text>`;
    return `<svg class="curve" role="img" aria-label="${t('Volume simulé selon le budget','Simulated volume by spend')}" viewBox="0 0 620 222">
    <rect x="${x(l.min/l.base)}" y="14" width="${260*(l.max-l.min)/l.base}" height="169" fill="currentColor" opacity=".08"/>
    <path d="M52 14V183H572 M52 ${y(1)}H572" stroke="currentColor" opacity=".35"/>
    <polyline points="${points}" stroke="currentColor" stroke-width="3" fill="none"/>
    <path d="M312 183V${y(1)}" stroke="currentColor" stroke-dasharray="4 4"/>
    <circle cx="312" cy="${y(1)}" r="6" fill="currentColor"/>
    <circle cx="${x(next/l.base)}" cy="${y(next/l.base)}" r="9" stroke="#dc7b29" stroke-width="4" fill="none"/>
    <g fill="currentColor" stroke="none" font-size="14">${[0,.5,1,1.5,2].map(tick).join('')}<text x="45" y="${y(1)+4}" text-anchor="end">100%</text></g></svg>`;
  }
  function simulate(){
    proposal=null;
    const goals={views:A.labels.views,full:t('Vues complètes','Completions'),clicks:L.clicks,lpv:'LPV',atc:'ATC',conversions:'Conversions',sales:A.labels.sales};
    const lines=[];
    let missing=0;
    plan.rows.forEach((r,i)=>{
      if(!r.net||scope!=='all'&&String(r.objective)!==scope)return;
      const real=source==='actual';
      const volume=real?(r.real?.spend>0&&r.real[goal]!=null?r.real[goal]*r.spend/r.real.spend:null):A.forecast(r)[goal];
      if(!(volume>0)){missing++;return;}
      const base=Math.round(r.net*100),change=Math.floor(base*bound/100);
      lines.push({i,base,volume,min:base-change,max:Math.min(1e10,base+change),h:pressure/100});
    });
    let html=`<div class="insight lab">${head(t('Réallocation du budget','Budget reallocation'),undo&&undo.after===JSON.stringify(p)?button('undoBudget',t('Annuler le transfert','Undo transfer'),'outline'):'')}
    <p class="sub">${t('Simulez une redistribution du net de référence à budget constant. Les lignes en pause, sans résultat positif ou hors périmètre restent inchangées.','Redistribute a fixed base budget. Paused, out-of-scope and nonpositive lines remain unchanged.')}</p>
    <div class="picks">${options('goal','KPI',goals,goal)}
    ${options('scope',L.objective,{all:t('Tous','All'),...objectives},scope)}
    ${options('source','Base',{forecast:t('Hypothèses du plan','Plan assumptions'),actual:t('Efficacité réalisée','Actual efficiency')},source)}
    ${options('bound',t('Variation max. par ligne','Max change per line'),{5:'±5%',10:'±10%',20:'±20%',30:'±30%',50:'±50%'},bound)}
    ${options('pressure',t('Saturation supposée','Assumed saturation'),{15:t('Faible','Low')+' · 0.15',50:t('Moyenne','Medium')+' · 0.50',100:t('Forte','High')+' · 1',200:t('Très forte','Very high')+' · 2'},pressure)}</div>
    <p class="sub">${scenarios[p.active]} · ${lines.length} ${t('lignes éligibles','eligible lines')} · ${missing} ${t('sans volume exploitable. Comparez des périodes et définitions identiques.','without usable volume. Compare matching periods and definitions.')}</p>`;
    if(lines.length===1)html+='<p>'+t('Une ligne suffit pour explorer la courbe. Pour une réallocation, sélectionnez plusieurs groupes avec un volume positif.','One line supports a curve. Use multiple groups with positive volume for reallocation.')+'</p>';
    if(!lines.length)return html+t('Renseignez les taux ou le réalisé des lignes concernées.','Enter rates or actuals for the relevant lines.')+'</div>';
    if(goal==='conversions'&&new Set(lines.map(l=>p.rows[l.i].event||'')).size>1)return html+t('Isolez un seul événement de conversion.','Select a single conversion event.')+'</div>';
    const amounts=M.allocate(lines),next=structuredClone(p);
    let initial=0,after=0,transfer=0;
    lines.forEach((l,j)=>{
      next.rows[l.i].net=amounts[j]/100;
      initial+=l.volume;after+=M.response(l,amounts[j]);transfer+=Math.max(0,amounts[j]-l.base);
    });
    const future=C.calculate(next),display=v=>goal==='sales'?cash(v):num(v,1);
    const gain=after-initial,delta=future.total.gross-plan.total.gross;
    if(transfer>0&&gain>1e-6)proposal=next;
    html+=`<div class="recap">${box(t('Net à déplacer · base','Base transfer'),cash(transfer/100))}${box(goals[goal],display(initial)+' → '+display(after))}${box(t('Gain simulé','Modeled gain'),pct(gain/initial*100,2))}${box(t('Écart HT','Gross change'),cash(delta))}</div>`;
    if(!lines.some(l=>l.i===curve))curve=lines[0].i;
    const j=lines.findIndex(l=>l.i===curve),l=lines[j],b=amounts[j];
    const marginal=(l,b)=>display(M.slope(l,b)*10000/plan.scale);
    const names=Object.fromEntries(lines.map(l=>[l.i,nameOf(p.rows[l.i],l.i)]));
    html+=head(t('Saturation et rendement marginal','Saturation and marginal yield'))+
      `<div class="picks">${options('curve',t('Ligne à explorer','Explore line'),names,curve)}</div>
       <div class="curveGrid"><div>${chart(l,b)}<p class="sub">${t('Budget en % du niveau actuel · point plein actuel · cercle orange proposé · zone autorisée en fond','Spend as % of current · filled point current · orange ring proposed · shaded range allowed')}</p></div>
       <div><p>${goals[goal]} · ${display(l.volume)} → ${display(M.response(l,b))}</p><p>${t('Rendement marginal pour 100 €','Marginal yield per €100')} · ${marginal(l,l.base)} → ${marginal(l,b)}</p>
       ${table([t('Budget','Spend'),goals[goal]], [.5,.75,1,1.25,1.5,2].map(v=>'<tr><th>'+cash(l.base*v*plan.scale/100)+'</th><td>'+display(M.response(l,l.base*v))+'</td></tr>').join(''),'','Simulation')}</div></div>`;
    html+=table([t('Ligne','Line'),t('Net de base','Base net'),t('Proposé','Proposed'),'Δ €','Δ '+goals[goal],t('Marginal / 100 € avant','Current / €100')],lines.map((l,i)=>{
      const d=(amounts[i]-l.base)/100;
      return '<tr><th>'+escape(names[l.i])+'</th><td>'+cash(l.base/100)+'</td><td>'+cash(amounts[i]/100)+'</td><td>'+(d>0?'+':'')+cash(d)+'</td><td>'+display(M.response(l,amounts[i])-l.volume)+'</td><td>'+marginal(l,l.base)+'</td></tr>';
    }).join(''),'','Allocation');
    return html+`<p class="sub">${t('Simulation, pas une prévision causale. Le choix de saturation est une hypothèse. Volume relatif = x × (1 + h) / (1 + h × x), x étant le ratio de budget et h la saturation. Le réalisé est extrapolé au budget actif. Le calcul favorise le meilleur rendement marginal dans les bornes choisies. Seuls les budgets changent, les projections standard du plan restent linéaires.','Scenario only. Saturation is assumed, not estimated. Relative volume = x × (1 + h) / (1 + h × x), with spend ratio x and saturation h. Actual efficiency is scaled to active spend. The calculation favors marginal yield within bounds. Only budgets change. Standard plan projections remain linear.')}</p>
    ${proposal?button('adopt',t('Appliquer les budgets','Apply budgets'),'solid'):t('Aucun transfert avantageux dans ce périmètre.','No beneficial transfer in this selection.')}</div>`;
  }
  function adopt(){
    if(!proposal)return;
    const next=proposal;
    open(t('Appliquer la réallocation ?','Apply allocation?'),'<p>'+t('Les budgets de référence changent pour les trois scénarios. Vérifiez le total HT du scénario actif.','Base amounts change for all scenarios. Check the active scenario total.')+'</p><strong>'+cash(plan.total.gross)+' → '+cash(C.calculate(next).total.gross)+'</strong>',()=>{
      undo={before:structuredClone(p),after:JSON.stringify(next)};return next;
    },t('Appliquer','Apply'));
  }
  $('#panel').addEventListener('change',e=>{
    if(e.target.id==='reports'){importFiles(e.target);return;}
    const pick=e.target.dataset.pick;
    if(!pick?.startsWith('lab-'))return;
    const k=pick.slice(4),v=e.target.value;
    if(k.startsWith('f-')){selection[k.slice(2)]=v;target='';}
    else if(k==='by')by=v;
    else if(k==='indicator')indicator=v;
    else if(k==='target')target=v;
    else if(k==='source')source=v;
    else if(k==='goal')goal=v;
    else if(k==='scope')scope=v;
    else if(k==='bound')bound=+v;
    else if(k==='pressure')pressure=+v;
    else if(k==='curve')curve=+v;
    paint('[data-pick="'+pick+'"]');
  });
  function go(i){
    tab=i;paint('.tabs [data-i="'+tab+'"]');
    if($('.tabs').getBoundingClientRect().top<0||$('.tabs').getBoundingClientRect().top>innerHeight/2)$('.tabs').scrollIntoView();
  }
  const actions={
    historical,applyReference,adopt,undoBudget:()=>{if(undo&&undo.after===JSON.stringify(p)){p=undo.before;undo=null;save();paint();}},
    erase:()=>{tab=0;clearBooks();},
    resetBench:()=>{selection={};target='';paint();},
    removeBook:i=>{books.splice(i,1);selection={};target='';paint();},
    backup,restore,bulk,actuals,reverse,weekly,clear:()=>{clearReport();paint();},
    sort:i=>{const k=A.sets[view][i];ascending=sort===k?!ascending:false;sort=k;paint();},
    tab:go,fees:()=>go(2),scenarios:()=>go(3),help,close:()=>modal.close(),
    summary:()=>{$('#summary').focus({preventScroll:true});$('#summary').scrollIntoView({block:'center'});},
    brief:()=>editBrief(false),new:()=>editBrief(true),row:i=>editLine(i),add:()=>editLine(p.rows.length),
    copy:i=>editLine(i,true),
    delete:i=>open(t('Supprimer la ligne ?','Remove this line?'),'<p>'+rowName(p.rows[i],i)+' · '+cash(p.rows[i].net)+'</p>',
      ()=>({...p,rows:p.rows.filter((_,j)=>i!==j)}),t('Supprimer','Delete')),
    reset:()=>open(t('Recharger l’exemple ?','Restore example?'),'<p>'+t('Le plan courant sera remplacé par le brief Luma.','The Luma brief will replace your current plan.')+'</p>',
      ()=>{clearReport();tab=weekIndex=0;return C.demo(en);},t('Recharger','Restore')),
    choose:i=>{p.active=i;save();paint('[data-do=choose][data-i="'+i+'"]');message(t('Scénario sélectionné','Selected scenario')+' · '+scenarios[i]);},
    prev:()=>{weekIndex=Math.max(0,weekIndex-1);paint('[data-do=prev]');},
    next:()=>{weekIndex++;paint('[data-do=next]');},
    pdf:()=>download('pdf'),xlsx:()=>download('xlsx')
  };
  document.addEventListener('click',e=>{
    const b=e.target.closest('button[data-do]');
    if(!b)return;
    const invalid=$('#panel input:invalid');
    if(invalid&&b.dataset.do!=='reset'&&b.dataset.do!=='close'){invalid.reportValidity();return;}
    if(Object.hasOwn(actions,b.dataset.do))actions[b.dataset.do](Number(b.dataset.i));
  });
  $('#panel').addEventListener('input',e=>{
    const el=e.target,d=el.dataset;
    if(el.id==='week'){weekIndex=+el.value;paint('#week');return;}
    if(el.type==='checkbox')p.rows[+d.channel].tags[+d.tag]=el.checked;
    else if(d.number){
      const v=read(el);
      if(v===null)return;
      if(d.row!==undefined)p.rows[+d.row][d.number]=v;
      else if(d.plan)p[d.plan]=v;
      else if(d.number==='fee')p.fees[+d.fee]=v;
      else p.fixed=v;
    }else return;
    save();compute();update();
  });
  document.addEventListener('focusin',e=>{
    const el=e.target;
    if(el.dataset.number&&el.validity.valid){
      el.value=el.value.replace(en?/,/g:/[\u202f\u00a0 ]/g,'');
      el.select();
    }
  });
  document.addEventListener('focusout',e=>{
    const el=e.target;
    if(!el.dataset.number)return;
    const v=read(el);
    if(v!==null)el.value=raw(v);
  });
  $('#panel').addEventListener('change',e=>{if(e.target.dataset.number)e.target.reportValidity();});
  $('#panel').addEventListener('keydown',e=>{if(e.key==='Escape'&&e.target.dataset.number)paint();});
  window.addEventListener('pageshow',e=>{if(e.persisted&&local&&!beforeImport){load();paint();}});
  window.addEventListener('pagehide',()=>{if(beforeImport){tab=0;clearBooks();}});
  if(location.hash==='#benchmarks')tab=5;
  if(location.hash==='#optimization')tab=6;
  load();paint();
})();


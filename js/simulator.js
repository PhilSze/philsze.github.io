/* Campaign Simulator UI. Only validated choices, not rendered results, are saved. */
(() => {
  'use strict';
  const C=window.Campaign;
  const en=document.documentElement.lang==='en';
  const T=(fr,english)=>en?english:fr;
  const locale=T('fr-FR','en-IE');
  const $=s=>document.querySelector(s);
  const $$=s=>Array.from(document.querySelectorAll(s));
  const game=$('#game'), lobby=$('#lobby'), modal=$('#modal');
  const key='ps.simulator.v1', ids=Object.keys(C.clients);
  const n=(v,d=0)=>v.toLocaleString(locale,{maximumFractionDigits:d});
  const cash=(v,d=0)=>en?'€'+n(v,d):n(v,d)+' €';
  const pct=(v,d=1)=>n(v,d)+T(' %','%');
  const fmt=(k,v)=>k==='coverage'?pct(v):k==='roas'?n(v,2)+'×':
    ['spent','cpm','cpa','revenue'].includes(k)?cash(v,2):n(v);
  // Avoid displaying an unmet goal as reached due to rounding.
  const goalValue=(k,v,goal)=>v<goal&&fmt(k,v)===fmt(k,goal)?'\u003c '+fmt(k,goal):fmt(k,v);
  const metrics={coverage:T('Couverture','Reach rate'),reach:T('Personnes touchées','People reached'),
    imp:'Impressions',views:T('Vues à 6 s','6s views'),visits:T('Visites','Visits'),sales:T('Ventes','Sales'),
    roas:'ROAS',revenue:T('Chiffre d’affaires','Revenue'),spent:T('Budget investi','Spend'),cpm:'CPM',cpa:'CPA',clicks:T('Clics','Clicks')};
  const titles=T(['Consultant junior','Consultant','Consultant senior','Directeur conseil'],['Junior consultant','Consultant','Senior consultant','Account director']);
  const team=T(['Lou · Conseil','Sam · Trading','Camille · Création','Alex · E-commerce'],['Lou · Strategy','Sam · Trading','Camille · Creative','Alex · E-commerce']);
  const mission={
    luma:T('Luma lance son soda au citron en France. Touchez 65 % des 10 millions de 18–34 ans et obtenez 4,2 millions de vues à six secondes.','Luma is launching a citrus soda in France. Reach 65% of 10 million people aged 18–34 and deliver 4.2 million six-second views.'),
    vesper:T('Vesper vend son casque à 119 €. Obtenez 3 000 ventes et 145 000 visites sur le site parmi 6,5 millions de passionnés de musique.','Vesper sells its headphones for €119. Deliver 3,000 sales and 145,000 site visits from an audience of 6.5 million music fans.'),
    alta:T('Alta lance un sac à 169 €. Couvrez 58 % des 7,5 millions de randonneurs et générez 4,40 € de revenus par euro investi.','Alta is launching a €169 backpack. Reach 58% of 7.5 million hikers and generate €4.40 in revenue per euro spent.')
  };
  const hints={
    luma:T('Commencez en couverture, puis testez la vidéo de 15 s optimisée pour les vues.','Start with reach, then try the 15s video optimised for views.'),
    vesper:T('Meta et Pinterest convertissent bien. Surveillez aussi le volume de visites.','Meta and Pinterest convert well. Keep an eye on visit volume too.'),
    alta:T('Construisez une audience avant de la recibler. Pinterest a une forte affinité avec Alta.','Build an audience before retargeting it. Pinterest is a strong fit for Alta.')
  };
  const events={
    auction:[1,T('Enchères sous tension','Auction pressure'),T('Le CPM Meta augmente de 35 % cette semaine. Faut-il maintenir votre présence ou déplacer le budget ?','Meta CPM is up 35% this week. Keep your presence or move budget elsewhere?')],
    snap:[1,T('Une offre chez Snapchat','Snapchat has an offer'),T('Snapchat propose 28 % de remise sur le CPM de la semaine. Vérifiez le gain de couverture avant de vous engager.','Snapchat offers 28% off CPM this week. Check the extra reach before committing.')],
    trend:[2,T('Un son décolle sur TikTok','A sound takes off on TikTok'),T('Votre bande-son devient virale. Le taux de vues à 6 s sur TikTok progresse de 50 % cette semaine.','Your soundtrack is trending. TikTok’s six-second view rate is up 50% this week.')],
    intent:[3,T('Les recherches se précisent','Search intent is rising'),T('Les visiteurs issus de Pinterest ont 45 % de chances en plus d’acheter cette semaine.','Visitors from Pinterest are 45% more likely to buy this week.')],
    slow:[3,T('Site au ralenti','Slow website'),T('La page produit charge mal. Seuls 60 % des clics génèrent une visite, contre 82 % habituellement. Le site sera rétabli la semaine prochaine.','The product page is slow. Only 60% of clicks turn into visits instead of the usual 82%. The site will be fixed next week.')],
    spotlight:[2,T('Un créateur vous cite','A creator mentions you'),T('Cette semaine, le format créateur gagne 30 % sur les taux de clic et de vues à 6 s.','This week the creator format gets a 30% lift in click and six-second view rates.')],
    cost:[1,T('Les annonceurs accélèrent','Advertisers are spending more'),T('Tous les CPM augmentent de 20 % cette semaine. Vous pouvez lisser votre investissement ou négocier une remise.','All CPMs are up 20% this week. You can shift spend to later weeks or negotiate a discount.')],
    fatigue:[2,T('Déjà vu','Seen it before'),T('Les formats déjà diffusés perdent 20 points de fraîcheur cette semaine. Les formats inédits restent intacts.','Previously used formats lose 20 freshness points this week. New formats are unaffected.')],
    final:[0,T('Dernière ligne droite','The final stretch'),T('Le client lance une promotion. Le taux d’achat par visite gagne 25 %. Tout le budget restant sera investi cette semaine.','A promotion raises the purchase rate per visit by 25%. All remaining budget will be spent this week.')]
  };
  const options={
    objective:[T('Optimisation','Optimisation'),T(['Couverture','Vues vidéo','Ventes'],['Reach','Video views','Sales']),
      T(['Plus de personnes à moindre coût.','Plus de vues à six secondes.','Plus de clics et d’achats, avec un CPM plus élevé.'],['Reach more people at a lower cost.','More six-second views.','More clicks and purchases at a higher CPM.'])],
    audience:[T('Audience','Audience'),T(['Large','Intérêts','Reciblage'],['Broad','Interests','Retargeting']),
      T(['Le plus grand potentiel de couverture.','Plus de visites qualifiées, moins de portée.','Aucune nouvelle personne touchée. La pression fait grimper le CPM.'],['The largest potential reach.','More qualified visits, less reach.','No new reach. Repeated exposure pushes up CPM.'])],
    creative:[T('Création','Creative'),T(['Spot 6 s','Film 15 s','Créateur'],['6s spot','15s film','Creator']),
      T(['Économique, particulièrement sur Snapchat.','Fort taux de vues à 6 s, surtout sur Pinterest.','Génère des clics, surtout sur TikTok.'],['Cost-efficient, particularly on Snapchat.','Strong six-second views, especially on Pinterest.','Drives clicks, especially on TikTok.'])],
    boost:[T('Atout · une utilisation chacun','Perk · one use each'),T(['Aucun','Remise','Amplification'],['None','Discount','Amplify']),
      T(['Gardez vos atouts pour une autre semaine.','−15 % sur tous les CPM cette semaine.','+40 % sur le taux de vues et +15 % sur le taux de clic.'],['Save your perks for later.','15% off all CPMs this week.','+40% to view rate and +15% to click rate.'])]
  };
  const icon={
    reset:'<path d="M4 10a8 8 0 1 1 2 7M4 4v6h6"/>',
    brief:'<rect x="3" y="6" width="18" height="14" rx="2"/><path d="M8 6V3h8v3M3 11q9 5 18 0M12 12v3"/>',
    list:'<path d="M8 6h13M8 12h13M8 18h13M3 6h.1M3 12h.1M3 18h.1"/>',
    message:'<path d="M5 4h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-5 3v-3a2 2 0 0 1-1-2V6a2 2 0 0 1 2-2Z"/><path d="M7 9h10M7 13h6"/>',
    check:'<path d="m5 12 4 4L19 6"/>',
    close:'<path d="m6 6 12 12M6 18 18 6"/>',
    chart:'<path d="M4 20V10m8 10V4m8 16v-7"/>',
    file:'<path d="M5 3h10l4 4v14H5zM9 10h6m-6 4h6"/>'
  };
  function svg(name){return '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" aria-hidden="true">'+icon[name]+'</svg>';}
  function btn(action,label,style='sim-plain',ic=''){
    return `<button type="button" class="${style}" data-action="${action}">${ic?svg(ic):''}${label}</button>`;
  }
  const validSeed=s=>Number.isInteger(s)&&s>=0&&s<=4294967295;
  function seed(){return crypto.getRandomValues(new Uint32Array(1))[0];}
  let local=true;
  function warn(){local=false;$('#storage-warning').hidden=false;}
  function restore(){
    const saved={};
    try{
      const data=JSON.parse(localStorage.getItem(key)||'{}');
      for(const id of ids){
        const g=data?.[id],c=C.clients[id];
        if(!g||!validSeed(g.seed)||!Array.isArray(g.plans)||g.plans.length>C.weeks)continue;
        try{
          const rows=C.replay(c,g.seed,g.plans),t=rows.at(-1)?.total||C.initial();
          const best=Number.isInteger(g.best)&&g.best>=0&&g.best<=100?g.best:null;
          const previous=Array.isArray(g.previous)&&g.previous.length===C.weeks?g.previous:null;
          if(previous)C.replay(c,g.seed,previous);
          saved[id]={seed:g.seed,plans:g.plans,best,previous,promoted:g.promoted===true,
            report:t.week>0&&(g.report===true||t.week===C.weeks),
            draft:t.week===C.weeks?null:C.valid(c,t,g.draft)?g.draft:C.draft(c,t,g.plans.at(-1))};
        }catch{/* An invalid save should not block other clients. */}
      }
    }catch(e){if(!(e instanceof SyntaxError))warn();}
    return saved;
  }
  let store=restore(),id,c,g,rows,t,plan,forecast;
  function save(){
    if(!local)return;
    try{localStorage.setItem(key,JSON.stringify(store));}catch{warn();}
  }
  function newGame(same=false){
    const old=store[id];
    g=store[id]={seed:same?old.seed:seed(),plans:[],report:false,best:old?.best??null,
      previous:same?(old.plans.length===6?old.plans:old.previous):null,draft:C.draft(c,C.initial())};
    if(id==='vesper')g.draft.objective=2;
    save();
  }
  function wins(){return ids.filter(k=>store[k]?.best===100).length;}
  const week=i=>T('Semaine ','Week ')+i;
  function renderLobby(){
    $('#rank').textContent=titles[wins()];
    $('.sim-emblem').dataset.level=wins();
    for(const a of $$('[data-client]')){
      const s=store[a.dataset.client],record=a.querySelector('.sim-record');
      record.hidden=s?.best==null;
      record.textContent=record.hidden?'':(s.best===100?'✓ ':T('Record ','Best '))+s.best+'/100';
      const w=s?.plans.length||0;
      a.querySelector('[data-start]').textContent=w===6?T('Revoir le bilan','Review results'):s?T('Reprendre','Resume')+' · '+week(s.report?w:w+1):T('Piloter la campagne','Run campaign');
    }
  }
  function route(){
    const next=location.hash.slice(1);
    if(next==='content')return;
    if(modal.open)modal.close();
    id=ids.includes(next)?next:null;
    $('#language').hash=id||'';
    lobby.hidden=!!id;game.hidden=!id;
    if(!id){game.replaceChildren();renderLobby();}
    else{
      c=C.clients[id];g=store[id];
      if(!g)newGame();
      renderGame();
    }
    window.scrollTo({top:0,behavior:'instant'});
  }
  function advance(){
    if(g.report||g.plans.length>=6)return;
    g.plans.push(plan);g.draft=null;g.report=true;
    if(g.plans.length===6){
      const points=C.score(c,C.replay(c,g.seed,g.plans).at(-1).total).points;
      g.promoted=points===100&&g.best!==100;
      g.best=Math.max(g.best||0,points);
    }
    save();renderGame();
  }
  function nextWeek(){
    if(!g.report||t.week>=6)return;
    g.draft=C.draft(c,t,g.plans.at(-1));g.report=false;save();renderGame();
  }
  function header(){
    const w=g.report?t.week:t.week+1,done=t.week===6;
    return `<div class="sim-tools">
      <a href="#campaigns">${svg('list')}${T('Campagnes','Campaigns')}</a>
      ${btn('brief',T('Brief','Brief'),'sim-plain','brief')}
      ${t.week?btn('log',T('Journal','History'),'sim-plain','chart'):''}
      ${done?'':btn('restart',T('Recommencer','Restart'),'sim-plain','reset')}
    </div>
    <div class="sim-round">
      <div class="sim-thumb ${id}"><div class="sim-art"></div></div>
      <div><p class="sim-kicker">Campaign Simulator</p><h1>${c.name}<em>.</em></h1></div>
      <div class="sim-clock"><strong>${done?T('Bilan final','Final results'):week(w)+' / 6'}</strong>
      <span class="sim-track" aria-hidden="true">${Array.from({length:6},(_,i)=>`<i class="${i<t.week?'done':i===t.week&&!g.report?'current':''}"></i>`).join('')}</span></div>
    </div>`;
  }
  function eventBox(){
    const name=C.schedule(g.seed)[t.week];
    const [from,title,body]=name==='launch'?[0,T('Le brief','The brief'),mission[id]+' '+hints[id]]:events[name];
    return `<aside class="sim-news"><span class="sim-news-icon">${svg('message')}</span><div><div class="sim-news-heading"><h2>${title}</h2><span>${team[from]}</span></div><p>${body}</p></div></aside>`;
  }
  function mixPanel(){
    const l=C.limits(c,t);
    return `<section class="sim-panel sim-budget">
      <h2>${T('Budget de la semaine','Weekly budget')}</h2>
      <div class="sim-money"><strong id="amount"></strong><span>${T('sur ','of ')}${cash(l.rest)} ${T('restants','left')}</span></div>
      ${l.min===l.max?'':`<input type="range" id="budget" aria-label="${T('Budget de la semaine en euros','Weekly budget in euros')}" min="${l.min}" max="${l.max}" value="${plan.amount}" step="1">
      <div class="sim-ends"><span>${cash(l.min)}</span>${btn('pace',T('Budget linéaire','Even pacing')+' · '+cash(l.avg))}<span>${cash(l.max)}</span></div>`}
      <div class="sim-split"><h3>${T('Répartition','Channel mix')}</h3>${btn('even',T('Répartir à parts égales','Split equally'))}</div>
      <div class="sim-mixbar" aria-hidden="true">${C.channels.map((_,i)=>`<i class="ch${i}"></i>`).join('')}</div>
      ${C.channels.map((ch,i)=>`<div class="sim-channel ch${i}">
        <label for="mix${i}"><i></i>${ch.name}</label>
        <span data-spend="${i}"></span>
        <strong data-perc="${i}"></strong>
        <input id="mix${i}" type="range" value="${plan.mix[i]}" min="0" max="100" step="1" data-mix="${i}">
        <small data-cpm="${i}"></small>
      </div>`).join('')}
      <p class="sim-note">${T('Les autres parts s’ajustent automatiquement pour atteindre 100 %.','Other shares adjust automatically to keep the total at 100%.')}</p>
    </section>`;
  }
  function strategy(){
    return `<section class="sim-panel sim-strategy"><h2>${T('Stratégie de diffusion','Delivery strategy')}</h2>
      ${Object.entries(options).map(([field,[label,items]])=>`<fieldset>
      <legend>${label}</legend>
      <div class="sim-options">${items.map((item,i)=>{
        const disabled=field==='audience'&&i===2&&!t.pool||field==='boost'&&t.used.includes(i);
        return `<label><input type="radio" name="${field}" value="${i}" ${plan[field]===i?'checked':''} ${disabled?'disabled':''}>
          <span>${item}${field==='boost'&&disabled?' ✓':''}</span></label>`;
      }).join('')}</div>
      <p id="tip-${field}" class="sim-note"></p></fieldset>`).join('')}
    </section>`;
  }
  function targetBars(total,future){
    return Object.entries(c.goals).map(([k,goal])=>{
      const value=total[k],progress=value/goal*100;
      return `<div class="sim-goal"><div>${metrics[k]}<span>${T('Objectif','Goal')} ${fmt(k,goal)}</span></div>
       <strong>${goalValue(k,value,goal)}</strong> <span>${progress>=100?'✓ ':''}${pct(progress<100?Math.min(progress,99.9):progress)}</span>
       <progress value="${Math.min(value,goal)}" max="${goal}" aria-label="${metrics[k]}"></progress>
       ${future?`<small>${T('Avant diffusion','Before delivery')} · ${fmt(k,t[k])}</small>`:''}</div>`;
    }).join('');
  }
  function outlook(){
    return `<aside class="sim-outlook" tabindex="-1"><h2>${T('Projection','Forecast')}</h2>
    <p>${T('Cumul estimé en fin de semaine','Estimated total after week')} ${t.week+1}</p>
    <div id="targets" aria-live="polite" aria-atomic="true"></div>
    <p class="sim-advice" id="advice"></p>
    ${btn('run',T('Valider la semaine ','Run week ')+(t.week+1),'sim-primary','check')}
    <small>${T('Les résultats simulés peuvent varier.','Simulated results may vary.')}</small></aside>`;
  }
  function refresh(persist=true){
    forecast=C.simulate(c,g.seed,t,plan,true);
    const {total,rows:platforms,freshness}=forecast;
    $('#amount').textContent=cash(plan.amount);
    if($('#budget')){
      $('#budget').value=plan.amount;
      $('#budget').setAttribute('aria-valuetext',cash(plan.amount));
    }
    for(const [i,p] of platforms.entries()){
      const x=plan.mix[i],range=$('#mix'+i);
      range.value=x;range.setAttribute('aria-valuetext',pct(x)+' · '+cash(p.spent,2));
      $('[data-spend="'+i+'"]').textContent=cash(p.spent,2);
      $('[data-perc="'+i+'"]').textContent=pct(x);
      $('[data-cpm="'+i+'"]').textContent='CPM '+cash(p.cpm,2);
      $('.sim-mixbar .ch'+i).style.width=x+'%';
    }
    for(const input of $$('input[type="range"]')){
      input.style.setProperty('--pos',(input.value-input.min)/(input.max-input.min)*100+'%');
    }
    for(const field of Object.keys(options)){
      let tip=options[field][2][plan[field]];
      if(field==='audience')tip+=t.pool?' '+T('Reciblage disponible : ','Retargeting pool: ')+n(t.pool)+'.':T(' Reciblage dès la semaine 2.',' Retargeting from week 2.');
      if(field==='creative')tip+=' '+T('Fraîcheur','Freshness')+' '+pct(freshness*100,0)+'.';
      if(field==='boost'&&!plan.boost&&(t.week===5||t.used.length===2))tip=t.used.length===2?T('Les deux atouts ont été utilisés.','Both perks have been used.'):T('Dernière occasion d’utiliser un atout.','Last chance to use a perk.');
      $('#tip-'+field).textContent=tip;
    }
    $('#targets').innerHTML=targetBars(total,true);
    for(const [k,goal] of Object.entries(c.goals)){
      $('#quick-'+k).textContent=goalValue(k,total[k],goal);
    }
    const ratios=Object.entries(c.goals).map(([k,v])=>[k,total[k]/v]).sort((a,b)=>a[1]-b[1]);
    let tip;
    if(freshness<1)tip=T('La fatigue réduit les taux de clic et de vue de ','Fatigue reduces click and view rates by ')+pct((1-freshness)*100,0)+'. '+T('Testez un autre format.','Try another format.');
    else if(ratios[0][1]>=1)tip=T('Les deux objectifs sont à portée. Gardez une marge pour les aléas.','Both goals are in sight. Allow a margin for fluctuations.');
    else if(plan.audience===2&&c.goals.coverage&&total.coverage<c.goals.coverage)tip=T('En reciblage, la couverture reste inchangée.','Retargeting cannot increase reach.');
    else tip={
      coverage:T('Une audience large et plusieurs plateformes limitent la répétition.','A broad audience across platforms limits repeat exposure.'),
      views:T('Comparez la projection avec le film de 15 s en vues vidéo.','Compare this forecast with the 15s film optimised for views.'),
      sales:T('Testez les ventes par centres d’intérêt. Comparez le CPM et les achats.','Test sales with interest targeting. Compare CPM and purchases.'),
      visits:T('Le format créateur stimule les clics. Vérifiez aussi le volume de visites.','Creator content drives clicks. Check how many convert to visits.'),
      roas:T('Pour améliorer le rendement, comparez les ventes sur Meta et Pinterest.','To improve returns, compare sales on Meta and Pinterest.')
    }[ratios[0][0]];
    $('#advice').textContent=tip;
    if(persist)save();
  }
  function platformTable(list){
    const fields=['spent','imp','cpm','views','visits','sales'];
    const values=C.channels.map((_,i)=>{
      const r={};
      for(const k of fields)r[k]=list.reduce((v,w)=>v+w.rows[i][k],0);
      r.cpm=r.imp?r.spent*1000/r.imp:0;
      return r;
    });
    const label=T('Résultats par plateforme','Results by channel');
    return `<section class="sim-panel sim-table"><h2>${label}</h2><div tabindex="0" role="region" aria-label="${label}"><table>
      <thead><tr><th scope="col">${T('Plateforme','Channel')}</th>${fields.map(k=>'<th scope="col">'+metrics[k]+'</th>').join('')}</tr></thead>
      <tbody>${values.map((r,i)=>`<tr><th scope="row" class="ch${i}"><i></i>${C.channels[i].name}</th>${fields.map(k=>'<td>'+(r.spent?fmt(k,r[k]):'–')+'</td>').join('')}</tr>`).join('')}</tbody></table></div></section>`;
  }
  function comparison(){
    const base=C.baseline(c,g.seed).at(-1).total;
    const prev=g.previous&&C.replay(c,g.seed,g.previous).at(-1).total;
    const label=T('Comparaison à conditions égales','Same conditions, different plans');
    const data=[...Object.keys(c.goals),...['spent','reach','views','visits','sales','roas','revenue'].filter(k=>!(k in c.goals))];
    return `<section class="sim-panel sim-table"><h2>${label}</h2>
      <p class="sim-note">${T('Même budget, mêmes imprévus. Le témoin répartit 40 % sur Meta, 30 % sur TikTok, 20 % sur Snapchat et 10 % sur Pinterest. Il passe de la couverture aux vues, puis aux ventes, sans atout.','Same budget and events. The baseline uses 40% Meta, 30% TikTok, 20% Snapchat and 10% Pinterest, moving from reach to views and then sales without perks.')}</p>
      <div tabindex="0" role="region" aria-label="${label}"><table><thead><tr><th scope="col">KPI</th><th scope="col">${T('Votre plan','Your plan')}</th>
      ${prev?'<th scope="col">'+T('Partie précédente','Previous run')+'</th>':''}<th scope="col">${T('Plan témoin','Baseline')}</th><th scope="col">${T('Écart au témoin','vs. baseline')}</th></tr></thead><tbody>
      ${data.map(k=>{const diff=t[k]-base[k];return `<tr><th scope="row">${metrics[k]}</th><td><strong>${fmt(k,t[k])}</strong></td>${prev?'<td>'+fmt(k,prev[k])+'</td>':''}<td>${fmt(k,base[k])}</td><td>${diff>0?'+':''}${k==='coverage'?n(diff,2)+' pts':fmt(k,diff)}</td></tr>`;}).join('')}
      </tbody></table></div></section>`;
  }
  function analysis(){
    // Hold the auction draw and every other decision constant, change one setting.
    const last=rows.at(-1),before=rows.at(-2)?.total||C.initial();
    const [main]=Object.keys(c.goals).sort((a,b)=>t[a]/c.goals[a]-t[b]/c.goals[b]);
    const alternate=[];
    for(const field of ['objective','audience','creative']){
      for(let i=0;i<3;i++){
        const p={...last.plan,[field]:i};
        if(last.plan[field]===i||!C.valid(c,before,p))continue;
        const outcome=C.simulate(c,g.seed,before,p).total;
        alternate.push({name:options[field][0]+' · '+options[field][1][i],outcome});
      }
    }
    const best=alternate.sort((a,b)=>b.outcome[main]-a.outcome[main])[0];
    const other=Object.keys(c.goals).find(k=>main!==k);
    const alt=best.outcome;
    const sentence=alt[main]>t[main]?
      T(`Avec « ${best.name} » en semaine ${t.week}, le cumul pour « ${metrics[main]} » aurait atteint ${fmt(main,alt[main])} au lieu de ${fmt(main,t[main])}. Pour « ${metrics[other]} », le résultat aurait été de ${fmt(other,alt[other])} contre ${fmt(other,t[other])}.`,
        `Changing only “${best.name}” in week ${t.week} would have brought ${metrics[main].toLowerCase()} to ${fmt(main,alt[main])} instead of ${fmt(main,t[main])}. ${metrics[other]} would have been ${fmt(other,alt[other])} instead of ${fmt(other,t[other])}.`):
      T(`À budget et mix constants, changer uniquement l’optimisation, l’audience ou la création cette semaine n’aurait pas amélioré « ${metrics[main]} ». Testez une autre répartition pour aller plus loin.`,
        `With the same budget and platform split, no single change to the objective, audience or creative this week would have improved ${metrics[main].toLowerCase()}. Try a different split next time.`);
    return `<div class="sim-insight"><p class="sim-kicker">${T('Et si…','What if…')}</p><p>${sentence}</p></div>`;
  }
  function plot(){
    const keys=Object.keys(c.goals);
    const ceiling=Math.max(1.05,...rows.flatMap(r=>keys.map(k=>r.total[k]/c.goals[k])));
    const h=x=>Math.round(x/ceiling*100);
    return `<section class="sim-panel sim-chart"><h2>${T('Progression des objectifs','Goal progress')}</h2>
     <p class="sim-note">${T('Part de chaque objectif atteinte à la fin de chaque semaine.','Share of each target reached at the end of each week.')}</p>
     <div class="sim-legend">${keys.map((k,i)=>`<span class="serie${i}"><i></i>${metrics[k]}</span>`).join('')}</div>
     <div class="sim-plot"><span class="sim-line">100%</span>
      ${rows.map((r,i)=>`<div class="sim-bars"><span>${T('S','W')+(i+1)}</span>${keys.map((k,j)=>{
        const value=r.total[k]/c.goals[k];const label=week(i+1)+' · '+metrics[k]+' '+pct(100*value);
        return `<i class="serie${j}" role="img" aria-label="${label}" title="${label}" data-height="${h(value)}"></i>`;
      }).join('')}</div>`).join('')}
     </div></section>`;
  }
  function report(){
    const last=rows.at(-1),done=t.week===6;
    const verdict=C.score(c,t);
    const heading=done?(verdict.won?T('Brief rempli !','Brief achieved!'):T('Campagne terminée','Campaign complete')):T('Résultats de la semaine','Weekly results');
    const stats=done?t:last.delta;
    const previous=t.week>1?rows.at(-2).total:C.initial();
    const expected=C.simulate(c,g.seed,previous,last.plan,true);
    const newRank=wins(),promotion=done&&verdict.won&&g.promoted;
    const actions=done?btn('replay',T('Rejouer ce scénario','Replay same events'),'sim-primary','reset')+
     btn('new',T('Nouveaux imprévus','New events'),'sim-secondary')+'<a class="sim-secondary" href="#campaigns">'+T('Autre client','Switch client')+'</a>':
     btn('next',T('Préparer la semaine ','Plan week ')+(t.week+1),'sim-primary');
    return `<section class="sim-result ${done?'finish':''}">
      <div class="sim-verdict"><div><p class="sim-kicker">${done?T('Score final','Final score'):week(t.week)}</p><h2>${heading}</h2>
      <p>${done?(promotion?T('Promotion obtenue · ','Promoted to ')+titles[newRank]:T('Chaque objectif vaut 50 points.','Each goal is worth 50 points.')):cash(stats.spent)+T(' investis · ',' spent · ')+cash(c.budget-t.spent)+T(' restants',' left')}</p></div>
      ${done?`<strong class="sim-score">${verdict.points}<small> / 100</small></strong>`:''}</div>
      <div class="sim-progress">${targetBars(t,false)}</div>
      <p class="sim-summary">${done?T('Budget investi','Budget spent')+' · '+cash(t.spent):T('Cumul après diffusion. Projection avant validation','Cumulative results. Pre-launch forecast')+' · '+Object.keys(c.goals).map(k=>metrics[k]+' '+fmt(k,expected.total[k])).join(' / ')}</p>
      <div class="sim-actions">${actions}</div></section>
      <div class="sim-stat-strip">${['imp','reach','views','visits','sales','roas'].map(k=>`<div><span>${!done&&k==='reach'?T('Nouvelles personnes','New people'):metrics[k]}</span><strong>${fmt(k,stats[k])}</strong></div>`).join('')}</div>
      <p class="sim-note">${done?T('Toute la campagne','Full campaign'):week(t.week)} · CPM ${cash(stats.cpm,2)} · CPA ${stats.sales?cash(stats.cpa,2):'–'} · ${metrics.revenue} ${cash(stats.revenue)} · ${T('Fréquence cumulée','Overall frequency')} ${n(t.frequency,2)}</p>
      <div class="sim-review">${plot()}${analysis()}</div>
      ${platformTable(done?rows:[last])}
      ${done?comparison():''}
      <div class="sim-actions">${btn('log',T('Journal de campagne','Campaign history'),'sim-secondary','list')}
      ${btn('csv',T('Exporter en CSV','Export CSV'),'sim-secondary','file')}
      ${!done?btn('next',T('Semaine suivante','Next week'),'sim-primary'):''}</div>`;
  }
  function decisions(){
    const quick=`<button type="button" class="sim-quick" data-action="forecast">
      <span>${T('Projection','Forecast')} <span aria-hidden="true">↓</span></span>
      ${Object.keys(c.goals).map(k=>`<span>${metrics[k]}<strong id="quick-${k}"></strong></span>`).join('')}
    </button>`;
    return eventBox()+'<div class="sim-work"><div class="sim-decisions">'+quick+mixPanel()+strategy()+'</div>'+outlook()+'</div>';
  }
  function renderGame(){
    rows=C.replay(c,g.seed,g.plans);t=rows.at(-1)?.total||C.initial();plan=g.draft;
    game.innerHTML=header()+(g.report?report():decisions());
    if(!g.report)refresh(false);
    else{
      const k=Object.keys(c.goals);
      const max=Math.max(1.05,...rows.flatMap(w=>k.map(x=>w.total[x]/c.goals[x])));
      $('.sim-line').style.bottom=(100/max)+'%';
      for(const bar of $$('[data-height]'))bar.style.height=bar.dataset.height+'%';
    }
    game.querySelector('h1').tabIndex=-1;
    game.querySelector('h1').focus({preventScroll:true});
    $('#announcement').textContent=c.name+' · '+week(g.report?t.week:t.week+1)+' · '+(g.report?T('Résultats','Results'):T('Décisions','Decisions'));
    window.scrollTo({top:0,behavior:'instant'});
  }
  function show(title,html){
    modal.innerHTML=`<div class="sim-dialog-title"><h2 id="modal-heading">${title}</h2><button type="button" class="sim-close" data-action="close" aria-label="${T('Fermer','Close')}">${svg('close')}</button></div><div class="sim-dialog-body">${html}</div>`;
    if(!modal.open)modal.showModal();
    modal.scrollTop=0;$('.sim-close').focus({preventScroll:true});
  }
  function rules(){
    show(T('Règles du jeu','How to play'),`
      <h3>${T('1. Prenez un brief','1. Pick a brief')}</h3>
      <p>${T('Choisissez une marque. Deux objectifs à remplir en six semaines, 50 points chacun au prorata du résultat, sans dépasser 50. Pour gagner, atteignez les deux objectifs.','Choose a brand. You have six weeks to meet two goals. Each earns up to 50 points in proportion to performance. Meet both to win.')}</p>
      <h3>${T('2. Préparez votre semaine','2. Plan each week')}</h3>
      <p>${T('Lisez le message de l’équipe, ajustez la dépense et les parts des plateformes. Elles totalisent toujours 100 %. Vous pouvez investir entre 50 et 150 % du budget moyen restant. Le solde est investi la dernière semaine.','Read the team message, choose your spend and split it across platforms. Shares always total 100%. Spend 50–150% of the average remaining weekly budget. All remaining funds go into the last week.')}</p>
      <p>${T('Choisissez une optimisation, une audience et une création communes à toutes les plateformes. Testez vos hypothèses en regardant la projection. Chaque atout peut être joué une fois, un seul par semaine.','Choose one objective, audience and creative across all channels. Watch the forecast while you experiment. Each perk is available once, with at most one per week.')}</p>
      <h3>${T('3. Validez et ajustez','3. Commit and adapt')}</h3>
      <p>${T('Une semaine validée est définitive. Consultez le bilan et le scénario alternatif, puis ajustez votre stratégie. Rejouez avec les mêmes imprévus pour comparer vos plans ou tirez une nouvelle série.','A week is final once confirmed. Review results and the alternative scenario before adapting. Repeat the same events to compare plans or draw a new sequence.')}</p>
      <p>${T('Une partie par marque est conservée dans ce navigateur. Les deux langues partagent la sauvegarde.','This browser saves one run per brand. French and English share the same progress.')}</p>
      <div class="sim-actions">${btn('model',T('Calculs et définitions','Model and terms'),'sim-secondary')}${btn('close',T('Compris','Got it'),'sim-primary')}</div>`);
  }
  function model(){
    show(T('Le modèle de simulation','Simulation model'),`
      <p>${T('Ces hypothèses de jeu sont fictives. Les chiffres ne sont ni des prévisions commerciales ni des références de marché.','These fictional game assumptions are not business forecasts or market benchmarks.')}</p>
      <h3>${T('Coûts et taux de départ','Starting costs and rates')}</h3>
      <div class="sim-table"><div tabindex="0"><table><thead><tr><th>${T('Régie','Channel')}</th><th>CPM</th><th>VTR 6s</th><th>CTR</th><th>CVR</th></tr></thead><tbody>${C.channels.map(ch=>`<tr><th>${ch.name}</th><td>${cash(ch.cpm,2)}</td><td>${pct(ch.view*100)}</td><td>${pct(ch.ctr*100,2)}</td><td>${pct(ch.cvr*100,2)}</td></tr>`).join('')}</tbody></table></div></div>
      <p>${T('Le CPM est le prix de mille impressions. Le VTR à 6 s mesure la part des impressions vues six secondes. Ce signal d’attention ne mesure pas la mémorisation. Le CTR est la part de clics. 82 % des clics génèrent normalement une visite. Le CVR est la part de visites suivies d’un achat.','CPM is cost per thousand impressions. Six-second VTR measures the share watched for six seconds, a proxy for attention, not ad recall. CTR is clicks per impression. Normally 82% of clicks lead to a visit. CVR is purchases per visit.')}</p>
      <p>${T('CPA = dépense divisée par les ventes. ROAS = chiffre d’affaires divisé par la dépense. Paniers fictifs de 18 € pour Luma, 119 € pour Vesper et 169 € pour Alta.','CPA is spend per sale. ROAS is revenue divided by spend. Assumed order values are €18 for Luma, €119 for Vesper and €169 for Alta.')}</p>
      <h3>${T('Couverture et fatigue','Reach and fatigue')}</h3>
      <p>${T('La couverture progresse de moins en moins vite à mesure que chaque plateforme sature. Le modèle suppose des audiences indépendantes et déduplique en multipliant les parts non touchées. La fréquence est le nombre d’impressions par personne touchée.','Reach grows more slowly as each platform saturates. The model assumes independent audiences and multiplies unreached shares to estimate overlap. Frequency is impressions per person reached.')}</p>
      <p>${T('Le reciblage s’appuie sur les vues et visites précédentes, sans couverture supplémentaire. Le volume est plafonné à six impressions par personne du bassin sur la semaine. Dès la troisième utilisation du même format, ses taux de clic et de vue perdent 16 points de fraîcheur par utilisation, avec un plancher à 54 %.','Retargeting uses past views and visits, adding no new reach. Weekly impressions are capped at six per person in the pool. From the third use of a format, freshness drops by 16 points per use down to 54%, reducing its click and view rates.')}</p>
      <h3>${T('Aléas','Uncertainty')}</h3>
      <p>${T('Les objectifs, les affinités par marque et les événements modifient ces bases. Au-delà de 45 % sur une plateforme, le CPM augmente progressivement. À la validation, chaque CPM et chaque taux de vue, de clic et d’achat varient indépendamment de ±9 % au maximum. Ces écarts se cumulent.','Campaign objectives, brand fit and events modify these starting values. Beyond a 45% share on one channel, CPM rises gradually. When a week is committed, each CPM, view, click and purchase rate varies independently by up to ±9%. These effects compound.')}</p>
      ${btn('close',T('Fermer','Close'),'sim-secondary')}`);
  }
  function career(){
    show(T('Ma carrière','My career'),`<p>${T('Chaque nouveau brief réussi vous fait progresser d’un niveau. Les records sont conservés sur cet appareil.','Win a new client brief to advance one level. Best scores are saved on this device.')}</p>
      <ol class="sim-levels">${titles.map((title,i)=>`<li class="${i===wins()?'active':''}">${title}<span>${i} / 3 ${i<=wins()?'✓':''}</span></li>`).join('')}</ol>
      <h3>${T('Meilleurs scores','Best scores')}</h3>
      <ul class="sim-levels">${ids.map(k=>`<li>${C.clients[k].name}<span>${store[k]?.best==null?'–':store[k].best+' / 100'}</span></li>`).join('')}</ul>
      <div class="sim-actions">${btn('close',T('Fermer','Close'),'sim-primary')}${btn('clear',T('Effacer ma progression','Clear progress'))}</div>`);
  }
  function log(){
    show(T('Journal de campagne','Campaign history'),rows.map((r,i)=>{
      const p=r.plan;
      return `<details ${i===rows.length-1?'open':''}><summary>${week(i+1)} · ${cash(p.amount)}</summary>
        <h3>${events[r.event]?.[1]||T('Lancement','Launch')}</h3>
        <p>${p.mix.map((v,j)=>C.channels[j].name+' '+pct(v)).join(' · ')}</p>
        <p>${Object.keys(options).map(f=>options[f][1][p[f]]).join(' / ')}</p>
        <p>${T('Cumul','To date')} · ${Object.keys(c.goals).map(k=>metrics[k]+' '+fmt(k,r.total[k])).join(' · ')}</p>
      </details>`;
    }).join('')+btn('csv',T('Exporter en CSV','Export CSV'),'sim-secondary','file'));
  }
  function csv(){
    const dataset=[['week','event','platform','share_pct','objective','audience','creative','boost','spend_eur','impressions','views_6s','clicks','visits','sales','revenue_eur','campaign_reach_to_date','campaign_roas_to_date']];
    rows.forEach((r,i)=>r.rows.forEach((ch,j)=>dataset.push([i+1,r.event,C.channels[j].name,r.plan.mix[j],...Object.keys(options).map(f=>options[f][1][r.plan[f]]),ch.spent,ch.imp,ch.views,ch.clicks,ch.visits,ch.sales,ch.revenue,r.total.reach,Number(r.total.roas.toFixed(4))])));
    const value=v=>'"'+(typeof v==='number'&&!en?String(v).replace('.',','):String(v)).replaceAll('"','""')+'"';
    const blob=new Blob(['\uFEFF',dataset.map(row=>row.map(value).join(en?',':';')).join('\r\n')],{type:'text/csv;charset=utf-8'});
    const link=document.createElement('a');link.download='campaign-simulator-'+id+'.csv';link.href=URL.createObjectURL(blob);
    (modal.open?modal:document.body).append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(link.href),3000);
  }
  function confirm(title,description,action){
    show(title,`<p>${description}</p><div class="sim-actions">${btn('close',T('Annuler','Cancel'),'sim-secondary')}${btn(action,T('Confirmer','Confirm'),'sim-primary')}</div>`);
  }
  const actions={
    help:rules,model,career,log,csv,close:()=>modal.close(),
    brief:()=>show(c.name+' · '+cash(c.budget),`<p>${mission[id]}</p><p>${hints[id]}</p>${targetBars(t,false)}${btn('close',T('Retour au jeu','Back to game'),'sim-secondary')}`),
    run:advance,next:nextWeek,
    forecast:()=>{
      const panel=$('.sim-outlook');
      panel.focus({preventScroll:true});
      panel.scrollIntoView({block:'center'});
    },
    pace:()=>{plan.amount=C.limits(c,t).avg;refresh();},
    even:()=>{plan.mix=[25,25,25,25];refresh();},
    restart:()=>confirm(T('Recommencer la campagne ?','Restart campaign?'),T('La partie en cours sera remplacée avec les mêmes imprévus. Votre record sera conservé.','The current run will be replaced with the same events. Your best score will be kept.'),'replay'),
    replay:()=>{modal.close();newGame(true);renderGame();},
    new:()=>{newGame();renderGame();},
    clear:()=>confirm(T('Effacer les trois sauvegardes ?','Clear all three saves?'),T('Les parties et records des trois marques seront effacés de ce navigateur.','All three campaigns and their records will be removed from this browser.'),'erase'),
    erase:()=>{modal.close();store={};try{localStorage.removeItem(key);}catch{warn();}renderLobby();}
  };
  document.addEventListener('click',e=>{
    const action=e.target.closest('button[data-action]')?.dataset.action;
    if(action&&Object.hasOwn(actions,action))actions[action]();
  });
  // Rebalance against the original split throughout a drag, avoiding cumulative rounding.
  let drag;
  game.addEventListener('pointerdown',e=>{
    if(e.target.dataset.mix!==undefined)drag={slider:e.target,mix:plan.mix};
  });
  for(const name of ['pointerup','pointercancel'])window.addEventListener(name,()=>{drag=null;});
  game.addEventListener('input',e=>{
    const el=e.target;
    if(el.id==='budget')plan.amount=Number(el.value);
    else if(el.dataset.mix!==undefined)plan.mix=C.distribute(drag?.slider===el?drag.mix:plan.mix,Number(el.dataset.mix),Number(el.value));
    else if(el.type==='radio')plan[el.name]=Number(el.value);
    else return;
    refresh();
  });
  window.addEventListener('hashchange',route);
  window.addEventListener('pageshow',e=>{if(e.persisted&&local){store=restore();route();}});
  window.addEventListener('storage',e=>{if(e.key===key||e.key===null){store=restore();route();}});
  // The skip link must not change the campaign fragment.
  $('.skip-link').addEventListener('click',e=>{e.preventDefault();$('#content').focus();});
  route();
})();

/* Live examples and per-browser exercise progress. */
(()=>{
 'use strict';
 const en=document.documentElement.lang==='en',t=(a,b)=>en?b:a;
 const $=(s,root=document)=>root.querySelector(s),all=(s,root=document)=>[...root.querySelectorAll(s)];
 const num=(v,d=2)=>v.toLocaleString(t('fr-FR','en-IE'),{maximumFractionDigits:d});
 const pct=v=>num(v)+t(' %','%'),signed=v=>(v>0?'+':'')+num(v);
 const modules=all('.lesson'),nav=all('.syllabus nav a'),ids=modules.map(m=>m.id);
 const storeKey='ps.academy.v1',completed=t('validé','complete');
 let solved=new Set();
 function unavailable(){$('.storage').textContent=t('Stockage indisponible. Progression temporaire.','Storage unavailable. Progress is temporary.');}
 function read(){
   try{
     const list=JSON.parse(localStorage.getItem(storeKey)||'[]');
     solved=new Set(Array.isArray(list)?list.filter(id=>ids.includes(id)):[]);
   }catch{unavailable();}
 }
 function save(){
   try{
     if(solved.size)localStorage.setItem(storeKey,JSON.stringify([...solved]));
     else localStorage.removeItem(storeKey);
   }catch{unavailable();}
 }
 const fact=(label,value)=>`<div><span>${label}</span><strong>${value}</strong></div>`;
 function paired(a,b,l1,l2,largest,format=num){
   return `<div class="pairs">${[a,b].map((x,i)=>`<div><span>${i?l2:l1}</span><strong>${format(x)}</strong><div class="rail"><i data-w="${x/largest*100}"></i></div></div>`).join('')}</div>`;
 }
 function viz(id,[v,n]){
   const d=AcademyCore.simulate(id,[v,n]);
   let visual='',note='';
   switch(id){
     case 'cpm':
       visual=paired(d.a,d.b,'A · '+pct(.6),'B · '+pct(v),1600,x=>num(x)+t(' clics',' clicks'));
       note=d.a===d.b?t('Même nombre de clics pour les deux campagnes.','Both campaigns deliver the same number of clicks.'):
         'B '+t('génère ','delivers ')+num(Math.abs(d.b-d.a))+(d.b>d.a?t(' clics de plus que A.',' more clicks than A.'):t(' clics de moins que A.',' fewer clicks than A.'));
       break;
     case 'reach':{
       const items=[['A',d.onlyA],['A + B',d.both],['B',d.onlyB],[t('Hors couverture','Unreached'),d.unseen]];
       visual=`<div class="audience"><div class="big-stat">${num(d.reach)} <span>${t('personnes uniques','unique people')}</span></div>
        <div class="partition">${items.map(([,x])=>`<i data-w="${x/1000}"></i>`).join('')}</div>
        <div class="parts">${items.map(([s,x],i)=>`<span><i></i>${i===0||i===2?s+t(' seul',' only'):i===1?t('Les deux','Both'):s} <b>${num(x)}</b></span>`).join('')}</div></div>`;
       note=t('B apporte ','B adds ')+num(d.onlyB)+t(' personnes supplémentaires à A.',' people to A’s reach.');
       break;
     }
     case 'brand-lift':{
       const pos=x=>100*(x+25)/55;
       visual=`<div class="figures">${fact(t('Lift absolu','Absolute lift'),signed(d.delta)+' pts')+fact(t('Lift relatif','Relative lift'),signed(d.relative)+t(' %','%'))}</div>
        <div class="interval"><div class="zero" data-left="${pos(0)}">0</div><div class="band" data-left="${pos(d.low)}" data-w="${pos(d.high)-pos(d.low)}"><i></i></div></div>
        <p>${t('IC à 95 %','95% CI')} · ${signed(d.low)} ${t('à','to')} ${signed(d.high)} pts</p>`;
       note=d.low<=0&&d.high>=0?t('L’intervalle inclut zéro. Un effet nul reste plausible.','The interval includes zero. A null effect remains plausible.'):
         d.low>0?t('L’intervalle reste entièrement au-dessus de zéro.','The entire interval is above zero.'):t('L’intervalle reste entièrement sous zéro.','The entire interval is below zero.');
       break;
     }
     case 'incrementality':
       visual=paired(d.a,d.b,t('Sans campagne · estimation','Estimated without ads'),t('Test · achats observés','Test · observed purchases'),960);
       note=t('Écart estimé','Estimated difference')+' · '+signed(d.lift)+t(' achats',' purchases')+' ('+signed(d.relative)+t(' %)','%)');
       break;
     case 'attribution':
       visual=paired(d.credited,d.extra,t('Ventes attribuées','Attributed sales'),t('Ventes additionnelles estimées','Estimated incremental sales'),400);
       note=t('Le groupe test conserve ses 800 ventes, quelle que soit la fenêtre.','The test group still has 800 sales at every window length.');
       break;
     case 'auction':
       visual=paired(d.a,d.b,'A · '+v+' × '+pct(n),'B · 6 × '+pct(8),Math.max(.7,d.a),x=>num(x));
       note=d.a===d.b?t('Égalité des scores.','The scores are tied.'):(d.a>d.b?'A':'B')+t(' remporte cette enchère fictive.',' wins this fictional auction.');
       break;
     case 'fatigue':{
       const points=d.ctr.map((c,i)=>[18+i*98,95-(c-.8)*95]);
       visual=`<div class="figures">${fact('CTR',pct(d.ctr[v-1]))+fact(t('Fréquence cumulée','Cumulative frequency'),num(d.frequency[v-1]))}</div>
       <svg viewBox="0 0 526 123" role="img" aria-label="${t('Taux de clic hebdomadaire','Weekly CTR')} · ${d.ctr.map(pct).join(' / ')}">
        <path d="M18 94H508M18 55H508M18 16H508" stroke="#487068" fill="none" stroke-dasharray="3 5"/>
        <path d="M312 6V97" stroke="#c5e0d6" stroke-dasharray="3 4"/>
        <polyline points="${points.join(' ')}" fill="none" stroke="#dcf47b" stroke-width="3"/>
        ${points.map(([x,y],i)=>`<circle cx="${x}" cy="${y}" r="${v===i+1?7:4}" fill="${v===i+1?'#dcf47b':'#123b34'}" stroke="#dcf47b" stroke-width="2"/><text x="${x}" y="118" fill="white" text-anchor="middle" font-size="16">${t('S','W')}${i+1}</text>`).join('')}</svg>`;
       note=v===1?t('Semaine de référence.','Baseline week.'):signed(d.delta)+t(' pt de CTR depuis S1. ',' pp in CTR since W1. ')+(v>=4?t('La cible a changé en S4.','Targeting changed in W4.'):t('La cible reste identique.','Targeting is unchanged.'));
       break;
     }
   }
   return {visual,note};
 }
 function draw(m){
   const controls=all('input',m),values=controls.map(el=>+el.value);
   controls.forEach((el,i)=>{
     const x=values[i],unit=el.dataset.unit;
     const label=unit==='pct'?pct(x):unit==='days'?x+t(' jour',' day')+(x>1?'s':''):num(x);
     $('output',el.parentElement).textContent=label;
     el.setAttribute('aria-valuetext',label);
     el.style.setProperty('--pos',(x-el.min)/(el.max-el.min)*100+'%');
   });
   const {visual,note}=viz(m.id,values),out=$('.output',m);
   out.innerHTML=visual+'<p class="interpretation" aria-live="polite">'+note+'</p>';
   for(const el of all('[data-w],[data-left]',out)){
     if(el.dataset.w)el.style.width=el.dataset.w+'%';
     if(el.dataset.left)el.style.left=el.dataset.left+'%';
   }
 }
 function update(){
   const count=solved.size;
   $('#score').textContent=count+' / '+ids.length;
   $('#restart').disabled=!count;
   const complete=$('#complete');
   complete.hidden=count!==ids.length;
   complete.textContent=t('Parcours terminé · 7 exercices validés. Retrouvez vos explications sous chaque graphique.','Course complete · 7 exercises solved. Review explanations under each chart.');
   modules.forEach((m,i)=>{
     const ok=solved.has(m.id);
     $('#segments').children[i].classList.toggle('done',ok);
     $('b',nav[i]).textContent=ok?'✓':'↗';
     nav[i].setAttribute('aria-label',nav[i].childNodes[1].textContent+(ok?' · '+completed:''));
     $('#jump').options[i].textContent=$('#jump').options[i].textContent.replace(/^✓ /,'').replace(/^/,ok?'✓ ':'');
   });
   const next=modules.find(m=>!solved.has(m.id));
   if(next&&solved.has(modules.at(-1).id)){
     lastButton.textContent=t('Reprendre le parcours →','Resume lessons →');
     lastButton.href='#'+next.id;
     lastButton.dataset.lesson='';
   }else{
     lastButton.href=lastHref;lastButton.textContent=lastText;delete lastButton.dataset.lesson;
   }
 }
 function result(m,choice){
   const quiz=$('.quiz',m),right=+quiz.dataset.key,ok=choice===right;
   all('[data-choice]',quiz).forEach((el,i)=>{
     el.classList.toggle('good',ok&&choice===i);
     el.classList.toggle('bad',!ok&&choice===i);
     el.setAttribute('aria-pressed',String(i===choice));
     el.disabled=ok;
   });
   const message=$('.response',quiz);
   message.textContent=choice===null?'':(ok?t('Bien joué. ','Correct. '):t('Réessayez. ','Try again. '))+
     $(ok?'.solution':'.hint',quiz).content.textContent;
   message.classList.toggle('success',ok);
   if(ok&&!solved.has(m.id)){solved.add(m.id);save();update();}
 }
 function show(id,focus=false){
   const i=Math.max(0,ids.indexOf(id)),m=modules[i];
   modules.forEach((x,j)=>{x.hidden=i!==j;nav[j].setAttribute('aria-current',i===j?'step':'false');});
   $('#jump').value=m.id;
   $('#language').hash=m.id;
   draw(m);
   if(focus){
     $('h2',m).focus({preventScroll:true});
     (matchMedia('(max-width:820px)').matches?$('.mobile-select'):$('.course-layout')).scrollIntoView({block:'start'});
   }
 }
 function go(id){
   if(location.hash!=='#'+id)history.pushState(null,'','#'+id);
   show(id,true);
 }
 read();
 for(const m of modules){
   $('.experiment',m).hidden=$('.quiz',m).hidden=false;
   m.addEventListener('input',()=>draw(m));
   $('.reset',m).addEventListener('click',()=>{all('input',m).forEach(el=>el.value=el.defaultValue);draw(m);});
   all('[data-choice]',m).forEach(b=>b.addEventListener('click',()=>result(m,+b.dataset.choice)));
 }
 const lastButton=$('.lesson-end .main-link',modules.at(-1)),lastHref=lastButton.href,lastText=lastButton.textContent;
 function restore(){
   modules.forEach(m=>result(m,solved.has(m.id)?+$('.quiz',m).dataset.key:null));
   update();
 }
 restore();show(location.hash.slice(1));
 $('.progress-box').hidden=false;$('.mobile-select').hidden=false;
 document.body.classList.add('enhanced');
 document.addEventListener('click',e=>{
   const a=e.target.closest('a[data-lesson]');
   if(a&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey&&e.button===0){e.preventDefault();go(a.hash.slice(1));}
 });
 $('#jump').addEventListener('change',e=>go(e.target.value));
 window.addEventListener('hashchange',()=>{if(location.hash!=='#content')show(location.hash.slice(1),true);});
 window.addEventListener('storage',e=>{if(e.key===storeKey||e.key===null){read();restore();}});
 window.addEventListener('pageshow',e=>{if(e.persisted){read();restore();show(location.hash.slice(1));}});
 $('#restart').onclick=()=>$('dialog').showModal();
 $('#cancel').onclick=()=>$('dialog').close();
 $('#confirm').onclick=()=>{
   $('dialog').close();solved.clear();save();restore();all('.lesson input').forEach(el=>el.value=el.defaultValue);
   go(ids[0]);
 };
})();

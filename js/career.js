/* Filter and expand milestones. The chronological content works without JavaScript. */
(() => {
 'use strict';
 const en=document.documentElement.lang==='en',controls=document.getElementById('career-controls');
 if(!controls)return;
 const events=[...document.querySelectorAll('[data-event]')],buttons=[...controls.querySelectorAll('[data-filter]')],count=document.getElementById('career-count');
 let active='all';
 function filter(category){
  active=category;let shown=0;
  events.forEach(event=>{event.hidden=category!=='all'&&event.dataset.category!==category;if(!event.hidden)shown++;});
  buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.filter===active)));
  count.textContent=en?shown+' of '+events.length+' milestones':shown+' étape'+(shown===1?'':'s')+' sur '+events.length;
 }
 buttons.forEach(b=>b.addEventListener('click',()=>filter(b.dataset.filter)));
 function expand(open){events.filter(e=>!e.hidden).forEach(e=>{e.querySelector('details').open=open;});}
 document.getElementById('career-expand').addEventListener('click',()=>expand(true));
 document.getElementById('career-collapse').addEventListener('click',()=>expand(false));
 function revealHash(){
  const target=events.find(e=>e.id===location.hash.slice(1));if(!target)return;
  if(target.hidden)filter('all');target.querySelector('details').open=true;
  target.scrollIntoView({block:'start',behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'auto'});
 }
 window.addEventListener('hashchange',revealHash);
 // Also reveal when an overview link points to the already active hash.
 document.querySelectorAll('.career-overview a,.career-anchor').forEach(a=>a.addEventListener('click',()=>{if(a.getAttribute('href')===location.hash)revealHash();}));
 controls.hidden=false;filter('all');if(location.hash)revealHash();
})();

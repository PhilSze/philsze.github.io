/* Filter static bilingual editorial entries. No external data or analytics payloads. */
(() => {
  'use strict';
  const en=document.documentElement.lang==='en',controls=document.getElementById('insight-controls');
  if(!controls)return;
  const query=document.getElementById('insight-query'),category=document.getElementById('insight-category'),kind=document.getElementById('insight-kind'),count=document.getElementById('insight-count'),empty=document.getElementById('insight-empty');
  const normalise=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  const entries=[...document.querySelectorAll('[data-entry]')],search=entries.map(e=>normalise(e.textContent));
  const refresh=()=>{
    const terms=normalise(query.value.trim()).split(/\s+/).filter(Boolean);
    let shown=0;entries.forEach((e,i)=>{const match=(!category.value||e.dataset.category===category.value)&&(!kind.value||e.dataset.kind===kind.value)&&terms.every(term=>search[i].includes(term));e.hidden=!match;if(match)shown++;});
    document.querySelectorAll('[data-entry-section]').forEach(s=>s.hidden=![...s.querySelectorAll('[data-entry]')].some(e=>!e.hidden));
    empty.hidden=shown!==0;count.textContent=en?shown+' of '+entries.length+' notes':shown+' note'+(shown===1?'':'s')+' sur '+entries.length;
  };
  const reset=()=>{query.value='';category.value='';kind.value='';refresh();};
  query.addEventListener('input',refresh);category.addEventListener('change',refresh);kind.addEventListener('change',refresh);
  document.getElementById('insight-reset').addEventListener('click',reset);
  window.addEventListener('hashchange',()=>{const id=location.hash.slice(1);const entry=entries.find(e=>e.id===id);if(entry&&entry.hidden)reset();});
  controls.hidden=false;refresh();
})();

/* Public resume interactions. Downloads always contain the complete CV. */
(() => {
 'use strict';
 const en=document.documentElement.lang==='en',controls=document.getElementById('cv-actions');
 if(!controls)return;
 const full=document.getElementById('cv-full'),compact=document.getElementById('cv-compact'),copy=document.getElementById('cv-copy'),print=document.getElementById('cv-print'),fallback=document.getElementById('cv-copy-fallback'),plain=document.getElementById('cv-plain'),close=document.getElementById('cv-close-copy'),status=document.getElementById('cv-status'),doc=document.getElementById('cv-document');
 function mode(isCompact){
  doc.classList.toggle('cv-compact-mode',isCompact);full.setAttribute('aria-pressed',String(!isCompact));compact.setAttribute('aria-pressed',String(isCompact));
  status.textContent=isCompact?(en?'Compact display. Downloads still include all details.':'Vue synthétique. Les téléchargements incluent toujours tous les détails.'):'';
 }
 full.addEventListener('click',()=>mode(false));compact.addEventListener('click',()=>mode(true));
 function showFallback(){fallback.hidden=false;plain.focus();plain.select();status.textContent=en?'Clipboard access is unavailable. Copy the selected text manually.':'Accès au presse-papiers indisponible. Copiez le texte sélectionné manuellement.';}
 copy.addEventListener('click',async()=>{
  try{if(!navigator.clipboard||typeof navigator.clipboard.writeText!=='function')throw Error('clipboard');await navigator.clipboard.writeText(plain.value);fallback.hidden=true;status.textContent=en?'Complete resume copied.':'CV complet copié.';}catch(_){showFallback();}
 });
 close.addEventListener('click',()=>{fallback.hidden=true;status.textContent='';copy.focus();});
 print.addEventListener('click',()=>window.print());
 const links=[...document.querySelectorAll('.cv-index nav a')];const sectionIds=links.map(a=>a.getAttribute('href').slice(1));
 function updateIndex(){const id=location.hash.slice(1);links.forEach((a,i)=>{if(sectionIds[i]===id)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');});}
 window.addEventListener('hashchange',updateIndex);updateIndex();
 controls.hidden=false;
})();

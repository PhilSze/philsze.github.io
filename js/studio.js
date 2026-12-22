/* Project links stay usable without the gallery script. */
(()=>{
 'use strict';
 const $=(s,r=document)=>r.querySelector(s),all=(s,r=document)=>[...r.querySelectorAll(s)];
 const en=document.documentElement.lang==='en',t=(a,b)=>en?b:a;
 const viewer=$('.viewer'),strip=$('.view-strip'),box=$('.view-art'),root=$('.plates'),language=$('.language-switch');
 const plates=all('.plate'),filters=all('[data-filter]'),pad=n=>String(n).padStart(2,'0');
 let selected=plates,index=0,start=null;
 function filter(key){
   const f=filters.find(el=>el.dataset.filter===key)||filters[0];
   root.dataset.filter=f.dataset.filter;
   filters.forEach(el=>el.setAttribute('aria-pressed',String(f===el)));
   selected=plates.filter(el=>{
     el.hidden=f!==filters[0]&&el.dataset.group!==f.dataset.filter;
     return !el.hidden;
   });
   $('#wall-count').textContent=pad(selected.length);
 }
 function view(i){
   index=(i+selected.length)%selected.length;
   const plate=selected[index],pic=$('img',plate).cloneNode(),link=$('.plate-link',plate);
   pic.loading='eager';pic.draggable=false;
   box.replaceChildren(pic);
   $('#view-step').textContent=t('Galerie','Gallery')+'   /   '+pad(index+1)+' — '+pad(selected.length);
   $('#view-tag').textContent=$('.eyebrow',plate).lastChild.textContent;
   $('#view-title').textContent=$('h3',plate).firstChild.textContent.trim();
   $('#view-note').textContent=$('.plate-note',plate).textContent;
   const go=$('#view-link');
   go.href=link.href;
   Object.assign(go.dataset,link.dataset);
   Array.from(strip.children).forEach((el,j)=>el.setAttribute('aria-current',String(j===index)));
   const thumb=strip.children[index];
   strip.scrollLeft=thumb.offsetLeft-strip.offsetLeft-(strip.clientWidth-thumb.clientWidth)/2;
 }
 function open(i){
   strip.replaceChildren();
   selected.forEach((plate,j)=>{
     const button=document.createElement('button'),pic=$('img',plate).cloneNode();
     pic.loading='eager';pic.alt='';
     button.setAttribute('aria-label',$('h3',plate).firstChild.textContent.trim());
     button.append(pic);button.onclick=()=>view(j);strip.append(button);
   });
   viewer.showModal();viewer.scrollTop=0;view(i);
 }
 function syncNavigation(){
   const hash=location.hash;
   const section=hash.startsWith('#galerie-')?'#galerie':hash;
   if(language)language.hash=['#galerie','#roman','#interactif','#contact'].includes(section)?hash:'';
   for(const link of all('#navigation a[href^="#"]')){
     if(link.hash===section)link.setAttribute('aria-current','location');
     else link.removeAttribute('aria-current');
   }
 }
 function fromLink(){
   const key=location.hash.match(/^#galerie-(design|illustration|writing)$/)?.[1];
   if(key||location.hash==='#galerie'||!root.dataset.filter)filter(key||'all');
   if(key)$('#galerie').scrollIntoView({behavior:'instant'});
   syncNavigation();
 }
 fromLink();
 window.addEventListener('hashchange',fromLink);
 for(const b of filters)b.onclick=()=>{
   filter(b.dataset.filter);
   history.replaceState(history.state,'',b===filters[0]?'#galerie':'#galerie-'+b.dataset.filter);
   syncNavigation();
 };
 $('.wall-tools').hidden=false;
 if(!viewer.showModal){$('.open-viewer').hidden=true;return;}
 $('.open-viewer').onclick=()=>open(0);
 for(const p of plates){
   const b=$('.expand-plate',p);b.hidden=false;
   b.onclick=()=>open(selected.indexOf(p));
 }
 $('.viewer-close').onclick=()=>viewer.close();
 for(const button of all('[data-dir]'))button.onclick=()=>view(index+Number(button.dataset.dir));
 viewer.onkeydown=e=>{
   if(e.altKey||e.ctrlKey||e.metaKey)return;
   const choices={ArrowLeft:index-1,ArrowRight:index+1,Home:0,End:selected.length-1};
   if(Object.hasOwn(choices,e.key)){e.preventDefault();view(choices[e.key]);}
 };
 box.onpointerdown=e=>{
   if(!e.isPrimary){start=null;return;}
   start=[e.clientX,e.clientY];box.setPointerCapture(e.pointerId);
 };
 box.onpointercancel=()=>{start=null;};
 box.onpointerup=e=>{
   if(!start)return;
   const dx=e.clientX-start[0],dy=e.clientY-start[1];
   if(Math.abs(dx)>40&&Math.abs(dx)>1.35*Math.abs(dy))view(index-Math.sign(dx));
   start=null;
 };
})();

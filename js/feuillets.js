/* Feuillets — three studies of a stack of coloured sheets on a closed 3D path. */
(()=>{
 'use strict';
 const host=document.querySelector('#feuillets'),canvas=host.querySelector('canvas'),ctx=canvas.getContext('2d');
 if(!ctx)return;
 const play=host.querySelector('.art-motion'),variant=host.querySelector('.art-next'),label=host.querySelector('#art-label');
 const en=document.documentElement.lang==='en',reduce=matchMedia('(prefers-reduced-motion: reduce)');
 const {sin,cos,PI}=Math,tau=2*PI;
 const sets=[
   {sheets:100,turn:1.5,depth:.19,rx:.5,ry:.29,slant:.62,pigments:[[37,12,100],[85,44,218],[255,95,34],[255,196,133]]},
   {sheets:76,turn:2,depth:.28,rx:.39,ry:.38,slant:.82,pigments:[[8,48,53],[9,116,112],[94,195,169],[236,237,147]]},
   {sheets:124,turn:.5,depth:.11,rx:.54,ry:.22,slant:.42,pigments:[[67,11,62],[181,19,75],[242,66,33],[255,178,143]]}
 ];
 let style=0,spin=-.33,tilt=.03,phase=.6,velocity=0,grip=null,playing=!reduce.matches,visible=true,last=0,request=0;
 const clamp=(n,lo,hi)=>Math.max(lo,Math.min(n,hi));
 function draw(){
   const w=canvas.width,h=canvas.height,size=Math.min(w*.311,h*.347),p=sets[style],pages=[];
   const xAngle=tilt+p.slant,cx=cos(xAngle),sx=sin(xAngle),cz=cos(spin),sz=sin(spin);
   // Rotate about the x and z axes before the perspective divide.
   function model(x,y,z){
     const y1=y*cx-z*sx,z1=y*sx+z*cx;
     const k=size*6.8/(6.8-z1);
     return [w*.5+k*(x*cz-y1*sz),h*.49+k*(x*sz+y1*cz),z1];
   }
   function ink(t,lift){
     const stop=clamp(t,0,.9999)*3,i=Math.floor(stop),q=stop-i;
     return 'rgb('+p.pigments[i].map((c,k)=>Math.round((c*(1-q)+p.pigments[i+1][k]*q)*lift)).join(',')+')';
   }
   ctx.clearRect(0,0,w,h);
   for(let j=0;j<p.sheets;j++){
     const a=tau*j/p.sheets,ca=cos(a),sa=sin(a);
     const z=p.depth*sin(3*a+phase),r=.89+.044*sin(3*a+phase);
     const turn=p.turn*a+.41*sin(2*a+phase)+phase*.37,ct=cos(turn),st=sin(turn);
     const corner=(u,v)=>{
       const radius=r+ct*u-st*v;
       return model(radius*ca,radius*sa,z+st*u+ct*v);
     };
     const corners=[corner(-p.rx,-p.ry),corner(p.rx,-p.ry),corner(p.rx,p.ry),corner(-p.rx,p.ry)];
     const center=model(r*ca,r*sa,z);
     pages.push({corners,z:center[2],tone:.46+.29*sin(a+phase*.28)+.11*sin(3*a-.45),light:.72+.25*Math.abs(sin(a+.44))+.08*cos(turn*2)});
   }
   // Keep the entire silhouette in frame when the user turns it on edge.
   let extent=1;
   for(const page of pages)for(const [x,y] of page.corners)
     extent=Math.max(extent,Math.abs(x/w-.5)/.474,Math.abs(y/h-.5)/.474);
   ctx.save();ctx.translate(w/2,h/2);ctx.scale(1/extent,1/extent);ctx.translate(-w/2,-h/2);
   pages.sort((a,b)=>a.z-b.z);
   ctx.lineJoin='round';
   for(const {corners,z,tone,light} of pages){
     const [a,b,c,d]=corners;
     const grad=ctx.createLinearGradient((a[0]+d[0])/2,(a[1]+d[1])/2,(b[0]+c[0])/2,(b[1]+c[1])/2);
     grad.addColorStop(0,ink(tone-.24,light*.55));
     grad.addColorStop(.52,ink(tone-.05,light*.88));
     grad.addColorStop(1,ink(tone+.18,light*1.12));
     ctx.beginPath();
     corners.forEach(([x,y])=>ctx.lineTo(x,y));ctx.closePath();
     ctx.fillStyle=grad;ctx.fill();
     ctx.strokeStyle='rgba(25,10,35,.6)';ctx.lineWidth=Math.max(.85,size*.008);ctx.stroke();
     ctx.strokeStyle=ink(tone+.26,1.3+z*.13);ctx.lineWidth=Math.max(.5,size*.0047);ctx.stroke();
   }
   ctx.restore();
 }
 function schedule(){
   if(request||document.hidden||!visible||grip||(!playing&&Math.abs(velocity)<.001))return;
   request=requestAnimationFrame(frame);
 }
 function frame(now){
   request=0;
   if(!visible||document.hidden||grip)return;
   if(now-last>32){
     const dt=Math.min(.066,(now-last)/1000);last=now;
     if(playing){phase+=dt*.32;spin+=dt*.078;}
     spin+=velocity*dt;velocity*=Math.exp(-5.4*dt);
     draw();
   }
   schedule();
 }
 function motion(value){
   playing=value;velocity=0;
   play.textContent=value?'Pause':en?'Play':'Animer';
   play.setAttribute('aria-label',value?(en?'Pause rotation':'Suspendre la rotation'):(en?'Animate sculpture':'Animer la sculpture'));
   schedule();
 }
 play.onclick=()=>motion(!playing);
 variant.onclick=()=>{
   style=(style+1)%sets.length;tilt=.03;phase=.6;spin=-.33;velocity=0;
   label.textContent=(en?'Leaves':'Feuillets')+' · 0'+(style+1)+' / 03';draw();
 };
 canvas.onpointerdown=e=>{
   if(!e.isPrimary||e.button!==0)return;
   canvas.setPointerCapture(e.pointerId);grip={x:e.clientX,y:e.clientY,time:e.timeStamp};velocity=0;
 };
 canvas.onpointermove=e=>{
   if(!grip||!e.isPrimary)return;
   const step=(e.clientX-grip.x)*4/canvas.clientWidth;
   spin+=step;tilt=clamp(tilt-(e.clientY-grip.y)*3/canvas.clientHeight,-1.7,1.3);
   velocity=playing&&!reduce.matches?clamp(step*1000/Math.max(10,e.timeStamp-grip.time),-3,3):0;
   grip={x:e.clientX,y:e.clientY,time:e.timeStamp};draw();
 };
 canvas.onlostpointercapture=()=>{grip=null;schedule();};
 canvas.onkeydown=e=>{
   if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown',' '].includes(e.key))return;
   e.preventDefault();
   if(e.key===' ')motion(!playing);
   if(e.key==='ArrowRight'||e.key==='ArrowLeft')spin+=e.key==='ArrowRight' ? .2 : -.2;
   else if(e.key!==' ')tilt=clamp(tilt+(e.key==='ArrowUp' ? .15 : -.15),-1.7,1.3);
   draw();
 };
 function resize(){
   const r=Math.min(2,devicePixelRatio||1);
   canvas.width=Math.max(1,Math.round(canvas.clientWidth*r));canvas.height=Math.max(1,Math.round(canvas.clientHeight*r));draw();
 }
 canvas.hidden=false;resize();
 host.querySelector('img').hidden=true;host.querySelector('figcaption').hidden=false;
 new ResizeObserver(resize).observe(canvas);
 new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;schedule();}).observe(canvas);
 document.addEventListener('visibilitychange',schedule);
 reduce.addEventListener('change',()=>motion(!reduce.matches));
 motion(playing);
})();

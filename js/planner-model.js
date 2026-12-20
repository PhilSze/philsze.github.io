/* Scenario model. All budgets are integer base cents. Response is normalized to
   the chosen forecast or the current spend times historical efficiency. */
window.MediaResponse=(()=>{
  function response(line,b){
    const x=b/line.base;
    return line.volume*(1+line.h)*x/(1+line.h*x);
  }
  function slope(line,b){
    return line.volume*(1+line.h)/line.base/(1+line.h*b/line.base)**2;
  }
  function allocate(lines){
    // Solve the common marginal yield, respecting every line's bounds.
    const total=lines.reduce((s,l)=>s+l.base,0);
    if(!total)return [];
    const amount=(l,m)=>Math.min(l.max,Math.max(l.min,l.base*(Math.sqrt(slope(l,0)/m)-1)/l.h));
    let lo=0,hi=Math.max(...lines.map(l=>slope(l,0)));
    if(!hi)return lines.map(l=>l.base);
    for(let i=0;i<80;i++){
      const m=(lo+hi)/2;
      if(lines.reduce((sum,l)=>sum+amount(l,m),0)>total)lo=m;
      else hi=m;
    }
    const result=lines.map(l=>Math.floor(amount(l,hi)));
    let remainder=total-result.reduce((a,b)=>a+b,0);
    const order=lines.map((l,i)=>i).sort((a,b)=>slope(lines[b],result[b])-slope(lines[a],result[a]));
    for(const i of order){
      const extra=Math.min(remainder,lines[i].max-result[i]);
      result[i]+=extra;remainder-=extra;
    }
    if(remainder||result.some((v,i)=>!Number.isSafeInteger(v)||v<lines[i].min||v>lines[i].max))return lines.map(l=>l.base);
    return result;
  }
  return {response,slope,allocate};
})();

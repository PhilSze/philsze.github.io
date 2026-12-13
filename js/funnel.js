/* Local, in-memory comparisons only. No campaign values in navigation or storage. */
(() => {
  'use strict';
  const C = window.FunnelCore, en = document.documentElement.lang === 'en';
  const t = (fr,english) => en ? english : fr, $ = id => document.getElementById(id);
  const known = Number.isFinite, sides = ['A','B'];
  const fields = Object.fromEntries(C.columns.map(k => [k,$('name-'+k).firstChild.textContent.trim()]));
  const short = {...fields, lpv:'LPV',atc:'ATC', clicks:t('Clics','Clicks')};
  const cost = {impressions:'CPM', clicks:'CPC', lpv:t('Coût / LPV','Cost / LPV'), atc:t('Coût / ATC','Cost / ATC'), purchases:'CPA'};
  const title = {cpa:t('Coût par achat','Cost per purchase'), cvr:t('Achats / clics','Purchases / clicks'), roas:'ROAS',basket:t('Panier moyen','Avg. order value')};
  const format = digits => new Intl.NumberFormat(t('fr-FR','en-IE'),{maximumFractionDigits:digits});
  const normal = format(2), fine = format(5);
  const num = n => !known(n) ? '—' : (n!==0 && Math.abs(n)<.01 ? fine : normal).format(n);
  const value = (n,unit='') => !known(n) ? '—' : unit==='%' ? num(n*100)+t(' %','%')
    : unit==='€' ? (en?'€'+num(n):num(n)+' €') : num(n)+unit;
  const signed = (n,unit) => known(n) ? (n>0?'+':n<0?'−':'')+value(Math.abs(n),unit) : '—';
  const gap = r => r.unit==='%' ? (known(r.a)&&known(r.b) ? (r.b-r.a)*100 : null) : C.relative(r.a,r.b);
  const gapUnit = r => r.unit==='%' ? ' pt' : '%';
  const name = p => p.from==='spend' ? cost[p.to] : short[p.from]+' → '+short[p.to];
  const initialHint = $('hint').textContent;
  let mode='rates', imported=[], current=null, pending=0;
  const node = (tag, cls, text) => {
    const el = document.createElement(tag);
    if (cls) el.className=cls;
    if (text!==undefined) el.textContent=text;
    return el;
  };
  const cell = (s,k) => $(s+'-'+k);
  const source = s => $('select-'+s);
  const seriesName = (s,row) => row.label ? s+' · '+row.label : s;
  const messages = {
    number:t('Nombre positif ou nul attendu. Utilisez des espaces pour les milliers.', 'Enter a non-negative number. Separate thousands with spaces.'),
    count:t('Utilisez des entiers avec des espaces pour les milliers.', 'Use whole event counts and spaces for thousands.'),
    currency:t('Utilisez deux décimales au maximum et des espaces pour les milliers.', 'Use up to two decimals and spaces for thousands.'),
    limit:t('Valeur trop élevée (maximum 10¹²).','Value too large (maximum 10¹²).'),
    size:t('Limite de 5 000 lignes ou 2 Mio dépassée.','Limit of 5,000 rows or 2 MiB exceeded.'),
    header:t('Vérifiez les en-têtes du modèle. Incluez spend et purchases. Retirez les autres colonnes non reconnues et les doublons.', 'Check the template headers. Include spend and purchases. Remove unknown or duplicate columns.'),
    columns:t('Vérifiez le séparateur, les guillemets et le nombre de colonnes.', 'Check delimiters, quotation marks and column count.'),
    empty:t('Ajoutez au moins une ligne de chiffres sous les en-têtes.', 'Add at least one row of figures below the headers.'),
    label:t('Limitez le nom à 64 caractères sur une ligne.', 'Use up to 64 characters on one line for the name.'),
    read:t('Lecture impossible. Utilisez un CSV UTF-8 ou collez les cellules.', 'Could not read the file. Use a UTF-8 CSV or paste cells.')
  };
  function message(err) {
    return [err.line ? t('Ligne ','Row ')+err.line : '',fields[err.field],messages[err.code]||messages.read].filter(Boolean).join(' · ');
  }
  function fill(s,row={}) {
    for (const k of C.columns) {
      const raw = row[k] ?? '';
      cell(s,k).value = typeof raw==='number' && !en ? String(raw).replace('.',',') : raw;
    }
  }
  function read(s, errors) {
    const row={label:cell(s,'label').value.trim()};
    for (const k of C.keys) {
      const input=cell(s,k);
      input.removeAttribute('aria-invalid');
      try { row[k]=C.parseValue(input.value,k); }
      catch (err) {
        input.setAttribute('aria-invalid','true');
        errors.push(s+' · '+message(err));
      }
    }
    return row;
  }

  function build(a,b) {
    const result=C.compare(a,b), {left,right,parts,rates}=result;
    const visible=C.stages.filter(k=>known(a[k])||known(b[k]));
    const metrics=Object.keys(title).map(k=>({name:title[k],a:left[k],b:right[k],unit:k==='roas'?'×':k==='cvr'?'%':'€'}));
    const groups={
      rates:rates.map(r=>({...r,name:name(r),unit:'%'})),
      volumes:visible.map(k=>({name:fields[k],a:a[k],b:b[k],unit:''})),
      costs:visible.map(k=>({name:cost[k],a:left.costs[k],b:right.costs[k],unit:'€'}))
    };
    const warnings=[];
    [left,right].forEach((side,i)=>{
      for (const [from,to] of side.rises) warnings.push(sides[i]+' · '+short[from]+' → '+short[to]+t(' dépasse le volume amont. Vérifiez les événements multiples et l’attribution.',' exceeds the previous count. Check repeat events and attribution.'));
    });
    if (a.purchases===0||b.purchases===0) warnings.push(t('Avec zéro achat, le CPA est indéfini.', 'With zero purchases, cost per purchase is undefined.'));
    if (result.oneSided.length && C.stages.some(k=>known(a[k])) && C.stages.some(k=>known(b[k]))) {
      warnings.push(t('Étapes exclues des taux comparés faute de données communes','Steps excluded from rate comparisons due to missing values')+' · '+result.oneSided.map(k=>short[k]).join(', ')+'.');
    }
    const skipped = [];
    for (const r of rates) {
      skipped.push(...C.stages.slice(C.stages.indexOf(r.from)+1,C.stages.indexOf(r.to)).filter(k=>!visible.includes(k)));
    }
    if (skipped.length) warnings.push(t('Étapes intermédiaires non renseignées','Missing intermediate steps')+' · '+skipped.map(k=>short[k]).join(', ')+'.');
    const reason = left.rises.length || right.rises.length
      ? t('La décomposition est suspendue car les volumes ne suivent pas un parcours séquentiel.', 'The breakdown is paused because the counts do not follow a sequential funnel.')
      : t('Pour décomposer l’écart, indiquez pour A et B des dépenses et achats positifs et au moins une même étape avant l’achat.', 'For a breakdown, enter positive spend and purchases for both groups and at least one shared step before purchase.');
    return {a,b,metrics,groups,warnings,parts,reason,delta:result.delta};
  }
  function renderPairs() {
    const out=$('pairs');
    out.replaceChildren();
    for (const btn of document.querySelectorAll('[data-mode]')) btn.setAttribute('aria-pressed',String(btn.dataset.mode===mode));
    if (!current) return;
    const {a,b,groups}=current;
    if (!groups[mode].length) {
      out.append(node('p','f-help',t('Ajoutez deux étapes successives ou consultez les volumes et les coûts.','Add two funnel steps or review volumes and costs.')));
      return;
    }
    const legend=node('div','f-row f-legend');
    legend.append(node('span','',t('Étape','Step')),node('span','f-a',seriesName('A',a)),node('span','f-b',seriesName('B',b)),node('span','',t('Écart','Change')));
    out.append(legend);
    for (const r of groups[mode]) {
      const line=node('div','f-row');
      line.append(node('span','',r.name));
      const max=Math.max(r.a||0,r.b||0);
      for (const [i,n] of [r.a,r.b].entries()) {
        const col=node('div','f-measure',value(n,r.unit));
        if (known(n)) {
          const rail=node('div','f-rail'),bar=node('i',i?'f-b':'f-a');
          bar.style.width=(max ? n/max*100 : 0)+'%';
          rail.append(bar);col.append(rail);
        }
        line.append(col);
      }
      line.append(node('span','f-change',signed(gap(r),gapUnit(r))));
      out.append(line);
    }
    out.append(node('p','f-help',t('Barres à l’échelle de chaque ligne. ','Bars scale within each row. ')+(mode==='rates'
      ? t('Écart B − A en points de pourcentage.', 'B − A in percentage points.')
      : t('Variation de B par rapport à A.', 'Change from A to B.'))));
  }
  function renderBridge() {
    const out=$('bridge'), {delta,parts,reason}=current;
    out.replaceChildren();
    $('delta').textContent=known(delta)?signed(delta,'€'):'';
    if (!parts.length) {out.append(node('p','f-help',reason));return;}
    const maximum=Math.max(...parts.map(p=>Math.abs(p.value)));
    const biggest=parts.filter(p=>Math.abs(Math.abs(p.value)-maximum)<.00001);
    if (maximum>=.01 && biggest.length===1) {
      const p=biggest[0], unit=p.from==='spend'?'€':'%';
      const metric=p.from==='spend' ? name(p) : t('Taux ','Rate · ')+name(p);
      const text=metric+' · '+value(p.a,unit)+' → '+value(p.b,unit)+'. ';
      out.append(node('p','f-driver',text+t('C’est la plus forte contribution à l’écart de CPA en valeur absolue','This is the largest absolute contribution to the CPA gap')+' ('+signed(p.value,'€')+').'));
    }
    out.append(node('p','f-help',t('Contribution à l’écart B − A. À gauche, le CPA diminue. À droite, il augmente.', 'Contributions to B − A. Left lowers cost per purchase, right raises it.')));
    for (const p of parts) {
      const row=node('div','f-part'), axis=node('div','f-axis');
      const bar=node('i',p.value<0?'f-down':'f-up');
      bar.style.width=(maximum?50*Math.abs(p.value)/maximum:0)+'%';
      axis.append(bar);
      row.append(node('span','',name(p)),axis,node('b','',signed(p.value,'€')));
      out.append(row);
    }
    out.append(node('p','f-help',t('Les contributions sont arrondies. Elles décrivent un écart comptable et ne démontrent pas de causalité.', 'Contributions are rounded. This arithmetic breakdown does not establish cause and effect.')));
  }

  function refresh() {
    const errors=[], a=read('A',errors), b=read('B',errors);
    const enough=[a,b].some(r=>C.keys.filter(k=>known(r[k])).length>=2);
    current=errors.length||!enough ? null : build(a,b);
    $('validation').textContent=errors[0]||'';
    $('guide').hidden=!!current;
    $('analysis').hidden=$('jump-results').hidden=!current;
    $('hint').textContent=errors.length?t('Corrigez la saisie pour actualiser les résultats.','Correct the input to update results.'):initialHint;
    for (const id of ['totals','warnings','pairs','bridge','delta','feedback']) $(id).replaceChildren();
    $('manual').hidden=true;$('manual').value='';
    if (!current) return;
    const totals=$('totals');
    const main=C.keys.some(k=>known(b[k])) ? 'b':'a', other=main==='b'?'a':'b';
    for (const r of current.metrics.slice(0,3)) {
      const el=node('div');
      const prominent=node('strong');
      prominent.append(node('i','',main.toUpperCase()+' · '),value(r[main],r.unit));
      el.append(node('span','',r.name),prominent,node('span','',other.toUpperCase()+' · '+value(r[other],r.unit)));
      if (known(gap(r))) el.append(node('small','',signed(gap(r),gapUnit(r))));
      totals.append(el);
    }
    $('warnings').replaceChildren(...current.warnings.map(msg=>node('p','',msg)));
    renderPairs();renderBridge();
  }
  for (const btn of document.querySelectorAll('[data-mode]')) btn.onclick=()=>{mode=btn.dataset.mode;renderPairs();};
  for (const s of sides) {
    for (const k of C.columns) cell(s,k).oninput=()=>{source(s).value='';refresh();};
    source(s).onchange=()=>{
      if (source(s).value==='') return;
      fill(s,imported[Number(source(s).value)]);
      refresh();
    };
  }
  $('swap').onclick=()=>{
    for (const k of C.columns) [cell('A',k).value,cell('B',k).value]=[cell('B',k).value,cell('A',k).value];
    [source('A').value,source('B').value]=[source('B').value,source('A').value];
    refresh();
  };
  function replace(rows) {
    imported=rows;
    $('sources').hidden=rows.length<2;
    sides.forEach((s,i)=>{
      const sel=source(s),options=document.createDocumentFragment();
      const manual=new Option(t('Saisie manuelle','Manual input'),'');manual.disabled=true;
      options.append(manual);
      if (rows.length>1) rows.forEach((r,j)=>options.append(new Option((j+1)+' · '+(r.label||t('Sans nom','Unnamed')),String(j))));
      sel.replaceChildren(options);
      sel.value=rows.length>1 ? String(i) : '';
      fill(s,rows[i]);
    });
    mode='rates';refresh();
  }
  const dialog=$('importer');
  function clearDraft() {
    pending++;$('file').value='';$('paste').value='';$('error').textContent='';$('apply').disabled=false;
  }
  $('reset').onclick=()=>{clearDraft();replace([]);cell('A','spend').focus({preventScroll:true});};
  $('import').onclick=()=>dialog.showModal();
  $('cancel').onclick=$('close').onclick=()=>dialog.close();
  dialog.onclose=clearDraft;
  $('paste').oninput=()=>{$('file').value='';$('error').textContent='';pending++;$('apply').disabled=false;};
  $('file').onchange=()=>{if ($('file').files.length) $('paste').value='';$('error').textContent='';pending++;$('apply').disabled=false;};
  $('apply').onclick=async()=>{
    const file=$('file').files[0],ticket=++pending;
    $('apply').disabled=true;
    try {
      if (file && file.size>2097152) throw {code:'size'};
      const text=file?await file.text():$('paste').value;
      if (ticket!==pending||!dialog.open) return;
      if (text.includes('\uFFFD')) throw {code:'read'};
      const rows=C.readTable(text);
      replace(rows);dialog.close();
      if (current && matchMedia('(max-width: 900px)').matches) $('results').focus();
    } catch (e) {
      if (ticket===pending) $('error').textContent=message(e);
    } finally { if (ticket===pending) $('apply').disabled=false; }
  };
  function download(filename,text) {
    const link=document.createElement('a');
    link.href=URL.createObjectURL(new Blob(['\uFEFF',text],{type:'text/csv;charset=utf-8'}));
    link.download=filename;document.body.append(link);link.click();link.remove();
    setTimeout(()=>URL.revokeObjectURL(link.href),1000);
  }
  $('template').onclick=()=>download('funnel-template.csv',C.columns.join(';')+'\r\n');
  function summary() {
    const {a,b,metrics,groups,warnings,parts,delta}=current;
    const lines=[seriesName('A',a)+' → '+seriesName('B',b),...warnings];
    for (const k of ['spend','purchases']) {
      if (known(a[k]) || known(b[k])) lines.push(fields[k]+' · '+num(a[k])+' → '+num(b[k]));
    }
    for (const r of [...metrics,...groups.rates]) {
      if (!known(r.a)&&!known(r.b)) continue;
      lines.push(r.name+' · '+value(r.a,r.unit)+' → '+value(r.b,r.unit)+(known(gap(r))?' ('+signed(gap(r),gapUnit(r))+')':''));
    }
    if (known(delta)) lines.push(t('Écart de CPA','CPA gap')+' · '+signed(delta,'€'));
    if (parts.length) {
      lines.push(t('Contributions comptables arrondies, sans interprétation causale','Rounded arithmetic contributions, without causal interpretation'));
      for (const p of parts) lines.push(name(p)+' · '+signed(p.value,'€'));
    }
    return lines.join('\n');
  }
  $('copy').onclick=async()=>{
    const snapshot=current, text=summary();
    try {
      await navigator.clipboard.writeText(text);
      if (snapshot===current) $('feedback').textContent=t('Synthèse copiée.','Summary copied.');
    } catch {
      if (snapshot!==current) return;
      $('manual').value=text;$('manual').hidden=false;$('manual').select();
      $('feedback').textContent=t('Copiez le texte sélectionné.', 'Copy the selected text.');
    }
  };
  $('download').onclick=()=>{
    const {a,b,metrics,groups,parts,warnings,delta}=current;
    // Prefix each free-form label with a fixed letter, including in the CSV.
    const rows=[['Funnel Explorer', seriesName('A',a), seriesName('B',b), t('Écart','Change'),t('Unité','Unit'),t('Unité écart','Change unit')]];
    for (const r of [...C.keys.map(k=>({name:fields[k],a:a[k],b:b[k],unit:['spend','revenue'].includes(k)?'€':''})),...metrics,...groups.rates,...groups.costs]) {
      const scale=r.unit==='%'?100:1, d=gap(r);
      rows.push([r.name, known(r.a)?r.a*scale:null, known(r.b)?r.b*scale:null, known(d)?d*(scale===1?100:1):null, r.unit,gapUnit(r).trim()]);
    }
    if (known(delta)) rows.push(['CPA B − A','','',delta,'','€']);
    for (const p of parts) rows.push(['Contribution · '+name(p),'','',p.value,'','€']);
    for (const warning of warnings) rows.push([warning,'','','','','']);
    const sep=en?',':';';
    const csv=rows.map(row=>row.map(x=>typeof x==='number' ? (en?String(x):String(x).replace('.',',')) : '"'+String(x??'').replaceAll('"','""')+'"').join(sep)).join('\r\n');
    download('funnel-comparison.csv',csv);
  };
  window.addEventListener('pagehide',()=>{clearDraft();replace([]);});
  refresh();
})();

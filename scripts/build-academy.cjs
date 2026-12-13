/* From the repository root, run node scripts/build-academy.cjs then node scripts/seo.cjs. */
'use strict';
const fs=require('node:fs');
const {applySeo}=require('./seo.cjs');
const content=require('../data/academy.cjs');
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const no=i=>String(i+1).padStart(2,'0');
for(const en of [false,true]){
  const t=(fr,english)=>en?english:fr,lang=t('fr','en'),other=t('en','fr');
  const path=(name,alt=false)=>name+((alt?!en:en)?'-en':'')+'.html';
  const lab=path('media-lab'),course=path('media-academy'),bench=path('benchmarks');
  const lessons=content(en);
  const cross=(isCourse)=>isCourse?'Benchmarks':'Media Academy';
  function build(name,title,description,hero,html,scripts){
    const isCourse=name==='media-academy',file=path(name);
    const page=`<!doctype html>
<html lang="${lang}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'none'; base-uri 'none'; form-action 'none'">
  <meta name="referrer" content="no-referrer">
  <meta name="theme-color" content="#173d3a">
  <title>${esc(title)} – Philippe Szelag</title>
  <meta name="description" content="${esc(description)}">
  <link rel="icon" href="img/favicon.svg?v=ps-2026" type="image/svg+xml">
  <link rel="stylesheet" href="css/home.css">
  <link rel="stylesheet" href="css/academy.css?v=2">
  ${['academy-core',...scripts].map(s=>'<script defer src="js/'+s+'.js?v=2"></script>').join('\n  ')}
</head>
<body class="learn ${isCourse?'course':'bench'}">
  <a class="skip-link" href="#content">${t('Aller au contenu','Skip to content')}</a>
  <header class="site-header wrap">
    <a class="wordmark" href="${t('index','en')}.html">philippe szelag<span>.</span></a>
    <a class="lab-home" href="${lab}">Media Lab</a>
    <a class="cross" href="${isCourse?bench:course}">${cross(isCourse)} ↗</a>
    <a class="language-switch" id="language" href="${path(name,true)}" hreflang="${other}" lang="${other}" aria-label="${t('English version','Version française')}">${other.toUpperCase()}</a>
  </header>
  <main class="wrap" id="content" tabindex="-1">
    ${hero}
    <noscript>${t('Activez JavaScript pour manipuler les graphiques et tester vos réponses.','Enable JavaScript to interact with charts and check answers.')}</noscript>
    ${html}
  </main>
  <footer class="learn-foot wrap">
    <span>© Philippe Szelag</span><a href="${lab}">PS Media Lab</a><a href="${isCourse?bench:course}">${cross(isCourse)}</a><a href="${t('confidentialite','privacy-en')}.html">${t('Confidentialité','Privacy')}</a>
  </footer>
</body>
</html>
`;
    fs.writeFileSync(file,applySeo(page,file));
  }
  const goBench=t('Explorer les benchmarks','Explore benchmarks');
  const intro=`<div class="learn-intro"><div>
      <p class="eyebrow"><i></i> PS Media Lab &nbsp; / &nbsp; Marketing Science</p>
      <h1>Media <em>Academy.</em></h1>
      <p>${t('Sept questions de campagne. Faites varier les chiffres, puis testez votre raisonnement.','Seven campaign questions. Change the numbers, then test your reasoning.')}</p>
    </div>
    <div class="progress-box" hidden>
      <div><strong>${t('Ma progression','My progress')}</strong><span id="score">0 / 7</span></div>
      <div id="segments" aria-hidden="true">${lessons.map(()=>'<i></i>').join('')}</div>
      <button id="restart" class="under" disabled>${t('Recommencer','Start over')}</button>
    </div></div>`;
  const modules=lessons.map((a,i)=>{
    const source=a.source.includes('tiktok')?'TikTok for Business':'Google Ads';
    const control=([label,min,max,step,v,unit],j)=>`<label class="variable" for="${a.id}-${j}"><span>${esc(label)} <output for="${a.id}-${j}"></output></span>
           <input type="range" id="${a.id}-${j}" min="${min}" max="${max}" step="${step}" value="${v}" data-unit="${unit}" aria-label="${esc(label)}"></label>`;
    return `<article id="${a.id}" class="lesson" aria-labelledby="heading-${a.id}">
        <p class="eyebrow">${t('Module','Lesson')} ${no(i)} &nbsp; / &nbsp; ${esc(a.name)}</p>
        <h2 tabindex="-1" id="heading-${a.id}">${esc(a.title)}</h2>
        <p class="lead">${esc(a.text)}</p>
        <section class="experiment" aria-label="${t('Expérience','Interactive example')}" hidden>
          <div class="experiment-top"><span class="eyebrow">${t('Simulation fictive','Illustrative simulation')}</span>
            <button type="button" class="reset under">↺ ${t('Réinitialiser','Reset')}</button></div>
          <div class="output"></div>
          <div class="variables">${a.controls.map(control).join('\n          ')}</div>
        </section>
        <p class="formula">${esc(a.formula)}</p>
        <section class="quiz" aria-labelledby="q-${a.id}" data-key="${a.answer}" hidden>
          <p class="eyebrow">${t('À vous de jouer','Your turn')} &nbsp; / &nbsp; ${no(i)}</p>
          <h3 id="q-${a.id}">${esc(a.quiz)}</h3>
          <div class="answers">${a.choices.map((s,j)=>`<button type="button" data-choice="${j}"><b>${'ABC'[j]}</b><span>${esc(s)}</span></button>`).join('')}</div>
          <div class="response" role="status" aria-atomic="true"></div>
          <template class="hint">${esc(a.hint)}</template><template class="solution">${esc(a.solution)}</template>
        </section>
        <div class="references"><a href="${lab}#${a.tool}">${t('Ouvrir le calculateur','Open calculator')} ↗</a>
          <a href="${esc(a.source)}" target="_blank" rel="noopener noreferrer">${t('Pour approfondir','Further reading')} · ${source} ↗</a></div>
        <div class="lesson-end">
          ${i?`<a data-lesson href="#${lessons[i-1].id}">← ${t('Précédent','Previous')}</a>`:'<span></span>'}
          ${i===lessons.length-1?`<a class="main-link" href="${bench}">${goBench} →</a>`:`<a class="main-link" data-lesson href="#${lessons[i+1].id}">${t('Module suivant','Next lesson')} →</a>`}
        </div>
      </article>`;
  }).join('\n      ');
  build('media-academy',t('PS Media Academy | Apprendre le Paid Social','PS Media Academy | Learn paid social'),
    t('Sept leçons interactives et exercices corrigés pour comprendre le CPM, la couverture, le Brand Lift, l’incrémentalité, l’attribution, les enchères et la fatigue créative.',
      'Explore CPM, reach, Brand Lift, incrementality, attribution, auctions and creative fatigue with seven interactive lessons and worked exercises.'),intro,
    `<div class="course-layout">
      <aside class="syllabus">
        <p class="eyebrow">${t('Le parcours','Lesson guide')}</p>
        <nav aria-label="${t('Modules','Lessons')}">
          ${lessons.map((a,i)=>`<a href="#${a.id}" data-lesson><span>${no(i)}</span>${esc(a.name)}<b aria-hidden="true">↗</b></a>`).join('\n          ')}
        </nav>
        <label class="mobile-select" hidden>${t('Choisir un module','Choose lesson')}<select id="jump">${lessons.map((a,i)=>`<option value="${a.id}">${no(i)} · ${esc(a.name)}</option>`).join('')}</select></label>
        <a class="side-link" href="${bench}">${goBench} ↗</a>
        <p class="storage">${t('Progression enregistrée sur ce navigateur.','Progress saved in this browser.')}</p>
      </aside>
      <div class="reading">
        <div id="complete" hidden></div>
        ${modules}
      </div>
    </div>
    <dialog aria-labelledby="reset-title"><h2 id="reset-title">${t('Recommencer le parcours ?','Restart the course?')}</h2>
      <p>${t('Les exercices validés seront effacés de ce navigateur.','This clears completed exercises from this browser.')}</p>
      <div class="actions"><button id="cancel" class="outline">${t('Annuler','Cancel')}</button><button id="confirm" class="main-link">${t('Recommencer','Start over')}</button></div>
    </dialog>`,['academy']);
  build('benchmarks',t('PS Benchmarks | Comparer ses indicateurs Paid Social','PS Benchmarks | Compare paid social metrics'),
    t('Explorez huit indicateurs média, comparez une valeur à la médiane et aux quartiles de vos données, ou entraînez-vous sur des indices fictifs.',
      'Explore eight media metrics and compare results with the median and quartiles of your own data or practise with fictional indices.'),
    `<div class="learn-intro"><div>
      <p class="eyebrow"><i></i> PS Media Lab &nbsp; / &nbsp; ${t('Références internes','Internal benchmarks')}</p>
      <h1>Bench<em>marks.</em></h1>
      <p>${t('Comparez vos campagnes par plateforme, objectif, optimisation, format et placement.','Compare your campaigns by platform, objective, optimisation, format and placement.')}</p></div>
      <div class="actions"><button class="main-link" id="import">${t('Utiliser mes données','Use my data')} ↗</button></div>
    </div>`,
    `<section class="data-note"><div><strong id="source-name">${t('Exemple fictif · Base 100','Fictional example · Base 100')}</strong><p id="provenance"></p></div>
      <button class="under" type="button" id="clear" hidden>${t('Effacer mes données','Clear my data')}</button></section>
    <div class="course-layout">
      <aside class="syllabus"><p class="eyebrow">${t('Indicateurs','Metrics')}</p><nav id="metric-list" aria-label="${t('Indicateurs','Metrics')}"></nav>
        <label class="mobile-select">${t('Indicateur','Metric')}<select id="jump"></select></label>
        <a class="side-link" href="${course}">Media Academy ↗</a>
      </aside>
      <div class="reading">
        <h2 id="metric-name"></h2><p class="lead" id="definition"></p>
        <div id="filters"></div><div id="cohorts"></div><div class="benchmark-body" tabindex="-1"></div>
        <details id="method"><summary>${t('Comment lire les chiffres ?','How to read the chart')}</summary>
          <p>${t('La médiane partage la série triée en deux. Les premier et troisième quartiles (Q1 et Q3) délimitent la moitié centrale. On interpole entre les observations voisines à la position (n − 1) × p, en partant de zéro. Chaque observation a le même poids. Pour un CSV avec identifiants de campagne, une observation correspond à une campagne dans son groupe. Une campagne dont le KPI est incomplet ou dont le dénominateur total est nul est exclue pour cet indicateur.',
            'The median splits the ordered series in half. The first and third quartiles (Q1 and Q3) bound the middle half. Values are interpolated between observations at zero-based position (n − 1) × p. Each observation carries equal weight. For a CSV with campaign IDs, an observation is one campaign in its group. An incomplete metric or zero total denominator excludes the campaign from that metric.')}</p>
          <p>${t('Comparez des périodes, audiences, objectifs et définitions identiques. Une médiane de taux par ligne peut différer du taux global pondéré par le volume. Les calculs gardent les décimales jusqu’à l’affichage.',
            'Compare matching periods, audiences, goals and definitions. The median of row-level rates may differ from a volume-weighted overall rate. Values are rounded only for display.')}</p>
          <p>${t('Après import, les données restent en mémoire sur cette page. Changer de page ou la recharger efface les données. Le site ne les envoie à aucun serveur.',
            'Imported values stay in memory on this page. Leaving or reloading the page clears them. No values are sent to a server.')}</p>
        </details>
        <div class="references"><a id="lesson-link" href="${course}">Media Academy ↗</a><a href="${lab}#kpi">${t('Calculateur de KPI','KPI calculator')} ↗</a></div>
      </div>
    </div>
    <dialog aria-labelledby="import-title">
      <h2 id="import-title">${t('Mes références','My own benchmarks')}</h2>
      <p>${t('Les valeurs restent dans la mémoire de cette page. La navigation et le rechargement effacent les données importées.','Values stay in memory on this page. Navigating away or reloading clears imported data.')}</p>
      <div class="mode"><button data-mode="csv">${t('Importer un CSV','Import CSV')}</button><button data-mode="paste">${t('Coller une colonne','Paste a column')}</button></div>
      <div id="column"><label>${t('Indicateur','Metric')}<select id="column-metric"></select></label>
        <label id="column-label" for="values"></label><textarea autocomplete="off" id="values" rows="5" spellcheck="false"></textarea>
        <p>${t('De 4 à 50 000 valeurs, une par ligne, sans en-tête. Les tabulations et points-virgules sont aussi acceptés.','Enter 4 to 50,000 values, one per line without a header. Tabs and semicolons are also accepted.')}</p>
      </div>
      <div id="file-panel" hidden>
        <label>${t('Fichier CSV · 5 Mo max.','CSV file · up to 5 MB')}<input type="file" id="file" accept=".csv,text/csv"></label>
        <a download href="downloads/benchmarks.csv">${t('Télécharger le modèle CSV vierge','Download the blank CSV template')} ↓</a>
        <p>${t('Renseignez platform, objective, spend et impressions, puis les volumes utiles au KPI. Les noms de colonnes figurent dans le modèle.','Fill in platform, objective, spend and impressions plus the counts needed for your metric. Use the template headers.')}</p>
        <p>${t('Utilisez un identifiant anonyme stable dans campaign. Indiquez vos propres libellés dans optimization, format et placement. Laissez les colonnes inconnues entièrement vides.','Use a stable anonymous ID in campaign. Add your own labels in optimization, format and placement. Leave unknown columns entirely blank.')}</p>
        <p>${t('Prévoyez au moins 4 campagnes comparables par groupe. Sans identifiant, chaque ligne compte une fois. Le CSV du Campaign Monitor reste accepté.','Use at least 4 comparable campaigns per group. Without IDs, each row counts once. Campaign Monitor CSVs are also supported.')}</p>
      </div>
      <p id="error" role="alert"></p>
      <div class="actions"><button id="cancel" class="outline">${t('Annuler','Cancel')}</button><button class="main-link" id="apply">${t('Comparer','Compare')}</button></div>
    </dialog>`,['campaign-monitor-core','benchmarks']);
}

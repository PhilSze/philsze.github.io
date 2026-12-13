'use strict';
const fs=require('node:fs');
const {applySeo}=require('./seo.cjs');
for(const en of [false,true]){
  const t=(fr,eng)=>en?eng:fr;
  const file='media-planner'+t('','-en')+'.html',lab='media-lab'+t('','-en')+'.html';
  const download='<svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24"><path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/></svg>';
  const html=`<!doctype html>
<html lang="${t('fr','en')}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'none'; form-action 'none'; base-uri 'none'">
  <meta name="referrer" content="no-referrer">
  <title>PS Media Planner | ${t('Créer un plan média Paid Social','Paid social media planning')} – Philippe Szelag</title>
  <meta name="description" content="${t('Préparez un plan média Paid Social, estimez les frais et la couverture dédupliquée, comparez trois budgets et exportez votre plan en Excel ou PDF.', 'Build a paid social media plan, estimate fees and unique reach, compare three budgets and export your plan to Excel or PDF.')}">
  <meta name="theme-color" content="#173d3a">
  <link rel="icon" href="img/favicon.svg?v=ps-2026" type="image/svg+xml">
  <link rel="stylesheet" href="css/home.css">
  <link rel="stylesheet" href="css/planner.css?v=1">
  ${['planner-core','planner-xlsx','planner-pdf','planner'].map(name=>'<'+'script defer src="js/'+name+'.js?v=1"></script>').join('\n  ')}
</head>
<body class="mp">
  <a class="skip-link" href="#content">${t('Aller au plan','Skip to plan')}</a>
  <header class="site-header wrap">
    <a class="wordmark" href="${t('index','en')}.html">philippe szelag<span>.</span></a>
    <a class="mp-lab" href="${lab}">Media Lab</a>
    <button class="plain" data-do="help" type="button">${t('Méthode','Method')}</button>
    <a class="language-switch" id="language" lang="${t('en','fr')}" href="media-planner${t('-en','')}.html" aria-label="${t('English version','Version française')}">${t('EN','FR')}</a>
  </header>
  <main class="wrap" id="content">
    <div class="mp-hero">
      <div>
        <p class="eyebrow"><i></i> PS Media Lab &nbsp; / &nbsp; ${t('Planification','Planning')}</p>
        <h1>Media <em>Planner.</em></h1>
      </div>
      <div class="actions">
        <button data-do="new" class="plain">+ ${t('Nouveau plan','New plan')}</button>
        <button data-do="xlsx" class="outline">${download} Excel</button>
        <button data-do="pdf" class="solid">${download} ${t('Présentation PDF','PDF presentation')}</button>
      </div>
    </div>
    <noscript>${t('Activez JavaScript pour ouvrir le plan média et générer vos fichiers.','Enable JavaScript to edit the plan and generate files.')}</noscript>
    <p id="issue" role="alert" hidden></p>
    <div id="brief"></div>
    <div class="workspace">
      <div class="editor">
        <nav class="tabs" aria-label="${t('Sections du plan','Plan sections')}">
          ${t(['Plan média','Calendrier','Frais','Scénarios'],['Media plan','Schedule','Fees','Scenarios']).map((tab,i)=>'<button data-do="tab" data-i="'+i+'">'+tab+'</button>').join('\n          ')}
        </nav>
        <button id="quick" type="button" data-do="summary"></button>
        <div id="panel"></div>
      </div>
      <aside id="summary" tabindex="-1" aria-label="${t('Projection du plan','Plan forecast')}"></aside>
    </div>
    <section id="detail"></section>
    <div class="mp-note">
      <p>${t('Les coûts et les taux de l’exemple sont fictifs. Adaptez-les à vos hypothèses. Le plan reste dans cet onglet.','The sample costs and rates are fictional. Replace them with your own assumptions. The plan stays in this tab.')}</p>
      <button data-do="reset" class="link">${t('Recharger l’exemple','Restore example')}</button>
    </div>
    <div role="status" id="notice"></div>
  </main>
  <footer class="wrap mp-foot"><span>© Philippe Szelag</span><a href="${lab}">PS Media Lab</a><a href="${t('confidentialite','privacy-en')}.html">${t('Confidentialité','Privacy')}</a></footer>
  <dialog id="modal" aria-labelledby="modal-title"></dialog>
</body>
</html>
`;
  fs.writeFileSync(file,applySeo(html,file));
}

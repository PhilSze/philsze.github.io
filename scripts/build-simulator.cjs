'use strict';
const fs=require('node:fs');
const {applySeo}=require('./seo.cjs');
const {clients}=require('../js/simulator-core.js');

for(const en of [false,true]){
  const T=(fr,english)=>en?english:fr;
  const lang=T('fr','en'), other=T('en','fr');
  const home=T('index','en')+'.html',lab=T('media-lab','media-lab-en')+'.html';
  const file='campaign-simulator'+T('','-en')+'.html';
  const second='campaign-simulator'+T('-en','')+'.html';
  const title=T('Campaign Simulator | Jeu de stratégie Paid Social – Philippe Szelag','Campaign Simulator | Paid social strategy game – Philippe Szelag');
  const description=T('Pilotez six semaines de campagne Paid Social pour trois marques fictives. Gérez le budget, ajustez les créations et comparez vos résultats à un plan témoin.','Run six weeks of paid social campaigns for three fictional brands. Manage budgets, adapt your creative and compare your results with a baseline plan.');
  const levels=T(['Découverte','Intermédiaire','Expert'],['Beginner','Intermediate','Expert']);
  const stories=T(['Lancement d’un soda au citron','Vente en ligne d’un casque audio','Nouvelle gamme de sacs de randonnée'],['Launching a citrus soda','Selling headphones online','Launching a hiking backpack range']);
  const goals=T(['Couvrir 65 % de la cible et générer 4,2 M de vues à 6 s.','Générer 3 000 ventes et 145 000 visites sur le site.','Atteindre un ROAS de 4,4 et couvrir 58 % de la cible.'],['Reach 65% of the audience and deliver 4.2M six-second views.','Generate 3,000 sales and 145,000 website visits.','Achieve a 4.4× ROAS and reach 58% of the audience.']);
  const cards=Object.entries(clients).map(([id,c],i)=>`
    <a id="${id}" class="sim-case ${id}" data-client="${id}" href="#${id}">
      <div class="sim-photo">
        <div class="sim-art"></div>
        <span class="sim-level"><i aria-hidden="true"><b></b><b></b><b></b></i>${levels[i]}</span>
        <span class="sim-record" hidden></span>
      </div>
      <div class="sim-copy">
        <div class="sim-row"><h2>${c.name}</h2><strong>${new Intl.NumberFormat(T('fr-FR','en-IE'),{style:'currency',currency:'EUR',maximumFractionDigits:0}).format(c.budget)}</strong></div>
        <p class="sim-story">${stories[i]}</p>
        <p class="sim-request">${goals[i]}</p>
        <span class="sim-primary"><svg width="16" height="16" aria-hidden="true" viewBox="0 0 16 16" fill="currentColor"><path d="M3 2q0-1 1-.5l10 6q.8.5 0 1l-10 6Q3 15 3 14Z"/></svg><span data-start>${T('Piloter la campagne','Run campaign')}</span></span>
      </div>
    </a>`).join('');
  const html=`<!doctype html>
<html lang="${lang}">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'none'; form-action 'none'; base-uri 'none'">
  <meta name="referrer" content="no-referrer">
  <title>${title}</title>
  <meta name="description" content="${description}">
  <meta name="theme-color" content="#173d3a">
  <meta property="og:image" content="https://philippeszelag.fr/img/campaign-simulator.webp">
  <meta property="og:image:alt" content="${T('Canette de Luma, casque Vesper et sac Alta','Luma drink, Vesper headphones and Alta backpack')}">
  <link rel="icon" href="img/favicon.svg?v=ps-2026" type="image/svg+xml">
  <link rel="stylesheet" href="css/home.css">
  <link rel="stylesheet" href="css/simulator.css?v=sim1">
  <script src="js/simulator-core.js?v=sim1" defer></script>
  <script src="js/simulator.js?v=sim1" defer></script>
</head>
<body class="sim">
  <a class="skip-link" href="#content">${T('Aller au jeu','Skip to game')}</a>
  <header class="site-header wrap">
    <a class="wordmark" href="${home}">philippe szelag<span>.</span></a>
    <a class="sim-lab" href="${lab}">Media Lab</a>
    <button class="sim-how" data-action="help" type="button" aria-haspopup="dialog"><span aria-hidden="true">?</span> ${T('Règles du jeu','How to play')}</button>
    <a id="language" class="language-switch" href="${second}" lang="${other}" hreflang="${other}" aria-label="${T('English version','Version française')}">${other.toUpperCase()}</a>
  </header>
  <main class="wrap" id="content" tabindex="-1">
    <noscript>${T('Le jeu nécessite JavaScript. Activez-le pour commencer.','Enable JavaScript to play.')}</noscript>
    <p id="storage-warning" role="status" hidden>${T('Stockage local indisponible. Gardez cet onglet ouvert pour conserver la partie.','Local storage unavailable. Keep this tab open to keep playing.')}</p>
    <div id="lobby">
      <section class="sim-intro">
        <div>
          <p class="sim-kicker"><span class="sim-signal"></span>PS MEDIA LAB &nbsp; / &nbsp; ${T('Jeu de stratégie','Strategy game')}</p>
          <h1>Campaign <em>Simulator.</em></h1>
          <p>${T('Choisissez votre client et pilotez six semaines de campagne Paid Social.','Choose a client and run six weeks of paid social advertising.')}</p>
        </div>
        <button class="sim-rank" data-action="career" type="button" aria-haspopup="dialog">
          <span class="sim-emblem" aria-hidden="true"><i></i><i></i><i></i></span>
          <span><small>${T('Ma carrière','My career')}</small><strong id="rank"></strong></span>
        </button>
      </section>
      <section class="sim-cases" aria-label="${T('Les campagnes','Campaigns')}">${cards}
      </section>
      <div class="sim-caption">
        <span>${T('Environ 5 min par partie · Sauvegarde locale','About 5 min per game · Saved locally')}</span>
        <button type="button" data-action="model">${T('Comment sont simulés les résultats ?', 'How are results simulated?')}</button>
      </div>
    </div>
    <div id="game" hidden></div>
    <div id="announcement" class="sim-sr" role="status"></div>
  </main>
  <footer class="wrap sim-footer"><span>© Philippe Szelag</span><a href="${lab}">PS Media Lab</a><a href="${T('confidentialite','privacy-en')}.html">${T('Confidentialité','Privacy')}</a>
    <span>${T('Marques et données fictives. Aucun achat média réel.','Fictional brands and data. No real ad spend.')}</span>
  </footer>
  <dialog id="modal" aria-labelledby="modal-heading"></dialog>
</body>
</html>
`;
  fs.writeFileSync(file,applySeo(html,file).replace(/^[ \t]+$/gm,''));
}

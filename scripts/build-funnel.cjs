/* From the site root run node scripts/build-funnel.cjs, then node scripts/seo.cjs. */
'use strict';
const fs = require('node:fs');
const {applySeo} = require('./seo.cjs');
const {columns, stages} = require('../js/funnel-core.js');

for (const en of [false,true]) {
  const t = (fr,english) => en ? english : fr;
  const path = name => name + t('', '-en') + '.html';
  const file = path('funnel'), lab = path('media-lab'), lang = t('fr','en'), other = t('en','fr');
  const labels = {
    label:t('Nom','Name'), spend:t('Dépenses (€)','Spend (€)'), impressions:'Impressions',
    clicks:t('Clics lien','Link clicks'), lpv:t('Vues de page','Landing views'),
    atc:t('Ajouts au panier','Adds to cart'), purchases:t('Achats','Purchases'), revenue:t('CA attribué (€)','Revenue (€)')
  };
  const icon = d => `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.7" aria-hidden="true"><path d="${d}"/></svg>`;
  const sides = ['A','B'];
  const grid = columns.map(key => {
    const input = s => `<input id="${s}-${key}" aria-label="${s} · ${labels[key]}" autocomplete="off" type="text" ${key==='label'
      ? `maxlength="64" spellcheck="false" placeholder="${s==='A'?t('Série A','Set A'):t('Série B','Set B')}"`
      : `inputmode="${['spend','revenue'].includes(key)?'decimal':'numeric'}" maxlength="24" placeholder="—"`}>`;
    return `<span class="f-name" id="name-${key}">${labels[key]}${key==='lpv'?' <small>LPV</small>':key==='atc'?' <small>ATC</small>':''}</span>${sides.map(input).join('')}`;
  }).join('\n      ');
  // Schematic with fixed geometry. Never scaled to look like measured volumes.
  const rings = stages.map((key,i) => {
    const y=43+i*57, r=[137,111,85,59,33][i], size=r*.24;
    return `<g transform="translate(152 ${y})">
      <path d="M-${r} 0v13a${r} ${size} 0 0 0 ${r*2} 0V0" fill="#204b43" stroke="#92bbab"/>
      <ellipse rx="${r}" ry="${size}" stroke="${i===4?'#dff77c':'#b0d6c6'}" fill="${i===4?'#dff77c':'#306055'}"/>
      <ellipse rx="${r-10}" ry="${size*.76}" stroke="#88ac9f" fill="#123b34"/>
      <path d="M${r} 4H159" stroke="#95b9a9" stroke-dasharray="3 4"/>
      <circle cx="${r}" cy="4" r="3.6" fill="#dff77c"/>
      <text x="174" y="10" fill="#f3f5e8" font-size="18">${labels[key]}</text>
    </g>`;
  }).join('');
  const page = `<!doctype html>
<html lang="${lang}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'none'; base-uri 'none'; form-action 'none'">
  <meta name="referrer" content="no-referrer">
  <meta name="theme-color" content="#173d3a">
  <title>Funnel Explorer | ${t('Comparer deux tunnels de conversion','Compare two conversion funnels')} – Philippe Szelag</title>
  <meta name="description" content="${t('Comparez deux campagnes Paid Social du CPM au coût par achat. Analysez les taux par étape et le ROAS avec vos chiffres, saisis ou importés localement en CSV.','Compare two paid social campaigns from CPM to cost per purchase. Explore step rates, acquisition costs and ROAS from your own data or a local CSV.')}">
  <link rel="icon" href="img/favicon.svg?v=ps-2026" type="image/svg+xml">
  <link rel="stylesheet" href="css/home.css">
  <link rel="stylesheet" href="css/academy.css?v=2">
  <link rel="stylesheet" href="css/funnel.css?v=1">
  <script defer src="js/funnel-core.js?v=1"></script>
  <script defer src="js/funnel.js?v=1"></script>
</head>
<body class="learn funnel">
  <a class="skip-link" href="#content">${t('Aller au contenu','Skip to content')}</a>
  <header class="site-header wrap">
    <a class="wordmark" href="${t('index','en')}.html">philippe szelag<span>.</span></a>
    <a class="lab-home" href="${lab}">Media Lab</a>
    <a class="cross" href="${path('benchmarks')}">PS Benchmarks ↗</a>
    <a class="language-switch" href="${t('funnel-en','funnel')}.html" hreflang="${other}" lang="${other}" aria-label="${t('English version','Version française')}">${other.toUpperCase()}</a>
  </header>
  <main class="wrap" id="content" tabindex="-1">
    <div class="learn-intro">
      <div>
        <p class="eyebrow"><i></i> <a href="${lab}">PS Media Lab</a> &nbsp; / &nbsp; Conversion</p>
        <h1>Funnel <em>Explorer.</em></h1>
        <p>${t('Quel écart de coût par achat entre deux périodes, formats ou optimisations ? Comparez vos résultats à chaque étape, de l’impression à l’achat.','How does cost per purchase differ across periods, formats or optimisation goals? Compare your results at each step from impression to purchase.')}</p>
      </div>
      <aside class="f-local">
        <b>${icon('M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3M12 14v3')} ${t('Données locales','Local data')}</b>
        <p>${t('Vos chiffres restent dans cet onglet. Un rechargement ou un changement de langue efface la saisie.','Your numbers stay in this tab. Reloading or switching languages clears your inputs.')}</p>
      </aside>
    </div>
    <noscript>${t('Activez JavaScript pour comparer vos données.','Enable JavaScript to compare your data.')}</noscript>
    <div class="f-layout">
      <section id="editor" aria-labelledby="f-title">
        <div class="f-heading">
          <h2 id="f-title">${t('Vos données','Your data')}</h2>
          <button type="button" class="main-link" id="import">${icon('M12 16V3M7 8l5-5 5 5M4 14v6h16v-6')} ${t('Coller / CSV','Paste / CSV')}</button>
        </div>
        <p class="f-help">${t('Saisissez les dépenses et les achats ou collez un tableau Excel. Laissez vides les étapes non mesurées.','Enter spend and purchases or paste an Excel table. Leave unmeasured steps blank.')}</p>
        <div id="sources" hidden>
          ${sides.map(s=>`<label>${t('Ligne','Row')} ${s}<select id="select-${s}"></select></label>`).join('')}
        </div>
        <div class="f-grid">
          <button type="button" class="under" id="swap">${icon('M3 7h17l-4-4M21 17H4l4 4')} ${t('Inverser','Swap')}</button>
          <span class="f-a">A</span><span class="f-b">B</span>
          ${grid}
        </div>
        <p id="validation" role="alert"></p>
        <div class="f-actions">
          <button type="button" class="under" id="reset">${t('Tout effacer','Clear all')}</button>
          <a id="jump-results" href="#results" hidden>${t('Voir les résultats','View results')} ↓</a>
        </div>
      </section>
      <section id="results" tabindex="-1" aria-label="${t('Résultats','Results')}">
        <div class="f-intro" id="guide">
          <p class="eyebrow">${t('Schéma du parcours','Funnel diagram')}</p>
          <h2>${t('De l’impression à l’achat','From impression to purchase')}</h2>
          <svg viewBox="0 0 480 306" aria-hidden="true">${rings}</svg>
          <p id="hint">${t('Entrez vos chiffres dans la colonne A, puis ajoutez B pour comparer les taux de passage et décomposer l’écart de coût par achat.','Enter figures in A, then add B to compare step rates and break down the difference in cost per purchase.')}</p>
        </div>
        <div id="analysis" hidden>
          <div class="f-totals" id="totals" aria-live="polite" aria-atomic="true"></div>
          <div class="f-heading f-bar">
            <h2>${t('Par étape','By stage')}</h2>
            <div class="f-modes" role="group" aria-label="${t('Indicateur','Metric')}">
              <button data-mode="rates" aria-pressed="true">${t('Taux','Rates')}</button>
              <button data-mode="volumes" aria-pressed="false">Volumes</button>
              <button data-mode="costs" aria-pressed="false">${t('Coûts','Costs')}</button>
            </div>
          </div>
          <div id="warnings" role="status"></div>
          <div id="pairs"></div>
          <section aria-labelledby="gap-title" class="f-gap">
            <div class="f-heading"><h2 id="gap-title">${t('Écart de coût par achat','Cost per purchase gap')}</h2><strong id="delta"></strong></div>
            <div id="bridge"></div>
          </section>
          <div class="f-actions">
            <button type="button" id="copy" class="outline">${icon('M9 9h11v12H9zM5 15H3V3h11v2')} ${t('Copier la synthèse','Copy summary')}</button>
            <button type="button" id="download" class="under">${t('Exporter en CSV','Export CSV')} ↓</button>
          </div>
          <p id="feedback" role="status"></p>
          <textarea id="manual" hidden readonly rows="6" aria-label="${t('Synthèse à copier','Summary to copy')}"></textarea>
        </div>
      </section>
    </div>
    <details class="f-method">
      <summary>${t('Calculs et limites de la comparaison','Calculations and limits')}</summary>
      <p>${t('Alignez les sources, les événements, les fenêtres d’attribution et la devise. Les comptes d’événements ne permettent pas de suivre des personnes uniques. Un écart peut refléter un changement de mesure ou de mix média.','Match sources, event definitions, attribution windows and currency. Event counts cannot track unique people. Differences can reflect a change in measurement or media mix.')}</p>
      <p>${t('Le taux de passage divise le volume d’une étape par celui de l’étape précédente disponible. Le CTR utilise les clics lien. Les vues de page correspondent aux chargements de la page de destination. La conversion après clic divise les achats par les clics lien. Les écarts de taux sont exprimés en points de pourcentage.','Step rates divide each volume by the previous available volume. CTR uses link clicks. Landing views count landing page loads. Post-click conversion divides purchases by link clicks. Rate differences are in percentage points.')}</p>
      <p>${t('Le CPM correspond à la dépense pour mille impressions. Le coût unitaire divise les dépenses par le nombre d’événements. Le ROAS divise le chiffre d’affaires attribué par les dépenses. Une cellule vide ou un dénominateur nul donne un tiret.','CPM is spend per thousand impressions. Unit cost divides spend by event count. ROAS divides attributed revenue by spend. A blank cell or zero denominator yields a dash.')}</p>
      <p>${t('Le coût par achat (CPA) est le coût unitaire de la première étape commune divisé par le produit des taux suivants. Pour les impressions, on utilise le CPM divisé par mille. Chaque facteur contribue à l’écart B − A selon le logarithme du rapport B/A, avec un signe inversé pour les taux.','Cost per purchase (CPA) is the cost per unit at the first shared stage divided by all subsequent step rates. For impressions we use CPM divided by 1,000. Each factor contributes to B − A according to the log of its B/A ratio, with a reversed sign for rates.')}</p>
      <p>${t('Chaque logarithme est multiplié par (CPA B − CPA A) ÷ ln(CPA B ÷ CPA A), ou par le CPA commun en cas d’égalité. Les contributions s’additionnent à l’écart exact avant arrondi. Cette décomposition comptable ne prouve aucun lien causal.','Each log is multiplied by (CPA B − CPA A) ÷ ln(CPA B ÷ CPA A), or by the common CPA when both are equal. Contributions sum to the exact difference before rounding. This arithmetic breakdown does not establish causality.')}</p>
    </details>
    <p class="f-related"><a href="${lab}#conversion">${t('Projeter un tunnel avec des hypothèses','Project a funnel using assumptions')} ↗</a><a href="${path('benchmarks')}">${t('Étudier vos benchmarks','Explore your benchmarks')} ↗</a></p>
  </main>
  <dialog id="importer" aria-labelledby="import-title">
    <div class="f-heading"><h2 id="import-title">${t('Importer vos données','Import your data')}</h2><button id="close" aria-label="${t('Fermer','Close')}">×</button></div>
    <p>${t('Copiez les cellules depuis Excel avec les en-têtes ou ouvrez un CSV UTF-8. Utilisez une ligne par période ou groupe à comparer. L’import remplace la saisie actuelle.','Paste cells with headers from Excel or open a UTF-8 CSV. Use one row per period or group to compare. Importing replaces current inputs.')}</p>
    <code>${columns.join(';')}</code>
    <p>${t('Conservez au minimum les colonnes spend et purchases. Nombres entiers pour les volumes, deux décimales au maximum pour les montants en euros. Utilisez des espaces pour les milliers.','Keep at least the spend and purchases headers. Use whole event counts and up to two decimals for euro amounts. Separate thousands with spaces.')}</p>
    <button class="under" id="template">${t('Modèle CSV vierge','Blank CSV template')} ↓</button>
    <label>${t('Coller le tableau','Paste your table')}<textarea id="paste" rows="4" autocomplete="off" spellcheck="false" maxlength="2097153"></textarea></label>
    <label>${t('Ou choisir un fichier CSV ou TSV','Or choose a CSV or TSV file')}<input id="file" type="file" accept=".csv,.tsv,.txt,text/csv,text/tab-separated-values"></label>
    <p class="f-help">${t('Séparateurs acceptés · point-virgule, virgule et tabulation. 5 000 lignes et 2 Mio maximum.','Use semicolons, commas or tabs. Up to 5,000 rows and 2 MiB.')}</p>
    <p id="error" role="alert"></p>
    <div class="actions"><button type="button" class="outline" id="cancel">${t('Annuler','Cancel')}</button><button type="button" class="main-link" id="apply">${t('Importer','Import')}</button></div>
  </dialog>
  <footer class="learn-foot wrap">
    <span>© Philippe Szelag</span><a href="${lab}">PS Media Lab</a><a href="${t('confidentialite','privacy-en')}.html">${t('Confidentialité','Privacy')}</a>
  </footer>
</body>
</html>
`;
  fs.writeFileSync(file, applySeo(page,file));
}

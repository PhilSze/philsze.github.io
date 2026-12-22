/* Keep the existing language, consent, contact form and individual project routes. */
const fs=require('node:fs');
const {applySeo}=require('./seo.cjs');
const projects=require('../data/studio.json');
const esc=s=>s.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const no=i=>String(i+1).padStart(2,'0');
const featured=projects.find(p=>p.id==='invention_mag_vendee_globe_map');
const style='<link rel="stylesheet" href="css/studio.css?v=2">';
function styled(html){
 const updated=html.replace(/<link rel="stylesheet" href="css\/studio\.css(?:\?[^"]*)?">/,style)
  .replace(/src="(js\/home(?:-en)?\.js)(?:\?[^"]*)?"/,'src="$1?v=20261222-nav"');
 return updated.includes(style)?updated:updated.replace('<!-- PS SEO: BEGIN -->',style+'\n<!-- PS SEO: BEGIN -->');
}
for(const en of [false,true]){
 const t=(fr,english)=>en?english:fr,lang=t('fr','en');
 const home=t('index.html','en.html'),catalog=t('portfolio-item.html','portfolio-en.html');
 const switcher=creative=>`<nav class="mode-switch" aria-label="${t('Les deux univers','Choose a portfolio')}">
          <a href="${home}" ${creative?'':'aria-current="page" '}data-track-content="consultant" data-content-name="Consultant" data-content-type="collection" data-placement="hero"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 14V9h2v5zm5 0V2h2v12zm5 0V6h2v8z"/></svg>Consultant</a>
          <a href="${catalog}" ${creative?'aria-current="page" ':''}data-track-content="portfolio_catalog" data-content-name="${t('Créations','Creative work')}" data-content-type="collection" data-placement="hero"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M7 0h2v5.6l4-4L14.4 3l-4 4H16v2h-5.6l4 4-1.4 1.4-4-4V16H7v-5.6l-4 4L1.6 13l4-4H0V7h5.6l-4-4L3 1.6l4 4z"/></svg>${t('Créatif','Creative')}</a>
        </nav>`;
 const first=styled(fs.readFileSync(home,'utf8')).replace(/(<div class="hero-copy">)(?:\s*<nav class="mode-switch"[\s\S]*?<\/nav>)?/,(_,start)=>start+'\n        '+switcher(false));
 fs.writeFileSync(home,applySeo(first,home));
 const feature=featured[lang];
 const gallery=projects.map((p,i)=>{
   const a=p[lang];
   return `<article class="plate" data-group="${p.group}" data-slug="${p.id}">
          <a class="plate-link" href="${a.href}" data-track-content="project_${p.id}" data-content-name="${esc(p.tracking)}" data-content-type="portfolio" data-placement="catalog">
            <img src="${p.image}" alt="${esc(a.alt)}" width="900" height="900" loading="lazy">
            <p class="eyebrow"><span>${no(i)}</span>${esc(a.tag)}</p>
            <h3>${esc(a.title)} <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M3 17 17 3M5 3h12v12"/></svg></h3>
          </a>
          <p class="plate-note" hidden>${esc(a.note)}</p>
          <button type="button" class="expand-plate" hidden aria-label="${t('Agrandir','Enlarge')} · ${esc(a.title)}" aria-haspopup="dialog"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10V4h6m4 0h6v6m0 4v6h-6m-4 0H4v-6"/></svg></button>
        </article>`;
 }).join('\n        ');
 const fragment=`    <section class="studio-intro wrap" aria-labelledby="catalog-title">
      <div class="studio-copy">
        ${switcher(true)}
        <p class="eyebrow">${t('Création éditoriale et numérique','Editorial and digital work')}</p>
        <h1 id="catalog-title">${t('Écrire, illustrer,<br><em>mettre en forme.</em>','Writing, illustrating,<br><em>shaping ideas.</em>')}</h1>
        <p class="studio-bio">${t('Comment faire tenir un tour du monde sur une double page ? C’est en écrivant pour <cite>Invention Magazine</cite> et <cite>Football Live</cite> que je me suis mis à illustrer mes articles.','How do you fit a trip around the world on a double-page spread? I started illustrating my own stories while writing for <cite>Invention Magazine</cite> and <cite>Football Live</cite>.')}</p>
        <div class="actions">
          <a class="button button-dark" href="#galerie">${t('Voir la galerie','View gallery')} <span aria-hidden="true">↓</span></a>
          <a class="text-link" href="#roman">${t('Mon roman','My novel')}</a>
          <a class="text-link" href="#interactif">${t('Mes jeux','My games')}</a>
        </div>
      </div>
      <a class="featured-work" href="${feature.href}" data-track-content="project_${featured.id}" data-content-name="${esc(featured.tracking)}" data-content-type="portfolio" data-placement="hero">
        <figure>
          <img src="${featured.image}" alt="${esc(feature.alt)}" width="900" height="900" fetchpriority="high">
          <figcaption><span>${t('La route du Vendée Globe','The Vendée Globe route')} <span aria-hidden="true">↗</span></span><cite>Invention Magazine</cite></figcaption>
        </figure>
      </a>
    </section>
    <section class="studio-novel wrap" id="roman" aria-labelledby="novel-title">
      <div>
        <p class="eyebrow">${t('En ce moment','Work in progress')}</p>
        <h2 id="novel-title">${t('J’écris <em>un roman.</em>','I’m writing <em>a novel.</em>')}</h2>
      </div>
      <p>${t('Lena, photographe, s’arrête sous la pluie pour aider un inconnu. Le temps de lire un message de son frère, elle le perd de vue. À ses pieds, une veste de costume. Dans une poche, un numéro de téléphone. Elle hésite sur un chiffre. <em>Un sept ou un deux ?</em>','Lena, a photographer, stops in the rain to help a stranger. She looks down to read a text from her brother. When she looks up, the man is gone. At her feet lies a suit jacket. In one pocket she finds a phone number. One digit gives her pause. <em>Is that a seven or a two?</em>')}</p>
    </section>
    <section class="wall wrap" id="galerie" aria-labelledby="wall-title">
      <div class="wall-head">
        <h2 id="wall-title">${t('Galerie','Gallery')}<sup id="wall-count" aria-live="polite" aria-atomic="true">${projects.length}</sup></h2>
        <div class="wall-tools" hidden>
          <div class="wall-filters" role="group" aria-label="${t('Filtrer les créations','Filter projects')}">${[['all',t('Tout','All')],['design',t('Graphisme','Design')],['illustration','Illustration'],['writing',t('Journalisme','Journalism')]].map(([key,l])=>`<button data-filter="${key}" aria-pressed="${key==='all'}">${l}</button>`).join('')}</div>
          <button class="open-viewer" aria-haspopup="dialog">${t('Plein écran','Full screen')} <span aria-hidden="true">⤢</span></button>
        </div>
      </div>
      <div class="plates">
        ${gallery}
      </div>
      <p class="reading-room"><a href="portfolio-item_football_live_articles.html" hreflang="fr">${t('Lire aussi les 21 articles publiés sur Football Live','Read all 21 Football Live articles in French')} ↗</a></p>
    </section>
    <section class="studio-play wrap" id="interactif" aria-labelledby="play-title">
      <p class="eyebrow">${t('Jeux de gestion et de stratégie','Management and strategy games')}</p>
      <h2 id="play-title">${t('À vous de jouer.','Your turn.')}</h2>
      <div class="play-duo">
        <a href="pitch-shift.html" hreflang="fr" data-track-content="pitch_shift" data-content-name="Pitch Shift" data-content-type="collection" data-placement="catalog"><img src="img/pitch-shift-cover.jpg" loading="lazy" alt=""><span><small>${t('Gestion d’agence','Agency management · In French')}</small><strong>Pitch Shift ↗</strong>${t('Montez votre agence média à Paris, recrutez votre équipe et défendez vos idées en compétition.','Start a media agency in Paris, hire your team and pitch for new clients.')}</span></a>
        <a href="${t('campaign-simulator.html','campaign-simulator-en.html')}" data-track-content="campaign_simulator" data-content-name="Campaign Simulator" data-content-type="collection" data-placement="catalog"><img src="img/campaign-simulator.webp" loading="lazy" alt=""><span><small>${t('Jeu de stratégie','Strategy game')}</small><strong>Campaign Simulator ↗</strong>${t('Six semaines pour piloter une campagne fictive. Choisissez où investir et voyez les effets de chaque décision.','Run a fictional campaign for six weeks. Choose where to invest and see the impact of your decisions.')}</span></a>
      </div>
    </section>
    <nav class="wrap project-breadcrumb" aria-label="${t('Fil d’Ariane','Breadcrumb')}"><a href="${home}">${t('Accueil','Home')}</a><span aria-hidden="true">/</span><span aria-current="page">${t('Créations','Creative work')}</span></nav>
    <dialog class="viewer" aria-labelledby="view-title">
      <div class="viewer-shell">
        <header><span id="view-step" class="eyebrow"></span><button class="viewer-close" type="button" autofocus>${t('Fermer','Close')} ×</button></header>
        <div class="view-art"></div>
        <div class="view-summary" aria-live="polite">
          <p class="eyebrow" id="view-tag"></p>
          <h2 id="view-title"></h2>
          <p id="view-note"></p>
          <a id="view-link" class="text-link" href="${projects[0][lang].href}">${t('Voir la fiche','View project')} ↗</a>
        </div>
        <div class="view-actions">
          <button data-dir="-1" aria-label="${t('Projet précédent','Previous project')}">←</button>
          <div class="view-strip"></div>
          <button data-dir="1" aria-label="${t('Projet suivant','Next project')}">→</button>
        </div>
      </div>
    </dialog>
`;
 let html=styled(fs.readFileSync(catalog,'utf8')).replace('<body class="project-page">','<body class="project-page studio">');
 const title=t('Illustration, journalisme, roman et jeux','Illustration, journalism, fiction and games');
 html=html.replace(/<title>.*?<\/title>/,'<title>'+title+' | Philippe Szelag</title>')
   .replace(/<meta name="description" content="[^"]*">/, '<meta name="description" content="'+t('Mes illustrations pour Invention Magazine, mes articles pour Football Live, le roman que j’écris et deux jeux de gestion et de stratégie.','My illustrations for Invention Magazine, articles for Football Live, the novel I’m writing and two games about working in media.')+'">')
   .replace(/<meta property="og:image" content="[^"]*">/, '<meta property="og:image" content="https://philippeszelag.fr/'+featured.image+'">')
   .replace(/<meta property="og:image:alt" content="[^"]*">/,'<meta property="og:image:alt" content="'+esc(feature.alt)+'">');
 const script='<script defer src="js/studio.js?v=2"></script>';
 html=html.replace(/<script defer src="js\/studio\.js(?:\?[^"]*)?"><\/script>/,script);
 if(!html.includes(script))html=html.replace(style,style+'\n  '+script);
 const start=html.indexOf('\n',html.indexOf('<main id="contenu">')),end=html.indexOf('    <section class="contact-section"');
 if(start<0||end<=start)throw Error('Missing layout anchors');
 html=html.slice(0,start+1)+fragment+html.slice(end);
 html=html.replace(/(<nav id="navigation"[^>]*>)[\s\S]*?(?=<a class="language-switch")/,
  (_,nav)=>nav+`\n      <a href="#galerie">${t('Galerie','Gallery')}</a><a href="#roman">${t('Roman','Novel')}</a><a href="#interactif">${t('Jeux','Games')}</a>
      <a href="${t('media-lab.html','media-lab-en.html')}">Media Lab</a>`);
 html=html.replace(/(<section class="contact-section"[\s\S]*?<p class="eyebrow">)(?:05 \/ )?Contact</,'$1Contact<');
 html=html.replace('Stratégie média, Social Ads, mesure de la performance<br>ou simplement une conversation autour de nos métiers.', 'Une question sur un projet, une idée d’illustration ou un sujet à creuser ensemble ?');
 html=html.replace('Media strategy, paid social, performance measurement<br>or simply a conversation about our work.', 'A question about a project, an illustration idea or a story to explore together?');
 fs.writeFileSync(catalog,applySeo(html,catalog));
}

/* Generate FR/EN HTML and TXT from public resume data. Re-export and verify PDF files separately whenever content changes. */
'use strict';
const fs=require('node:fs');
const {applySeo}=require('./seo.cjs');
function plain(data,lang){
 const d=data[lang],l=d.labels;
 const lines=[data.name,d.title,data.location,data.email,data.site,data.linkedin,"",l.profile.toUpperCase(),d.profile,"",l.experiences.toUpperCase()];
 for(const e of d.experiences)lines.push(e.company+" — "+e.role,e.date,...e.bullets.map(b=>"- "+b),"");
 for(const key of ["skills","education","certifications","languages","project"])lines.push(l[key].toUpperCase(),...(Array.isArray(d[key])?d[key]:[d[key]]),"");
 return lines.join("\n")+"\n";
}
function page(data,lang){
 const en=lang==="en",t=(fr,enText)=>en?enText:fr,home=t("index.html","en.html"),career=t("parcours.html","career.html"),lab=t("media-lab.html","media-lab-en.html"),insights=t("insights.html","insights-en.html"),self=t("cv.html","resume.html"),other=t("resume.html","cv.html"),file="downloads/Philippe_Szelag_CV_"+lang.toUpperCase(),d=data[lang],l=d.labels;
 const esc=s=>String(s??"").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;").replaceAll("'","&#39;");
 const title=t("CV | Philippe Szelag – Senior Paid Social Consultant","Resume | Philippe Szelag – Senior Paid Social Consultant"),desc=t("CV de Philippe Szelag, Senior Paid Social Consultant : expériences en agence, compétences, formation et certifications. PDF et texte à télécharger.","Philippe Szelag’s resume: agency-side Paid Social consulting, skills, education and professional certifications. Download PDF or plain text.");
 const keys=["profile","experiences","skills","education","certifications","languages","project"];
 const date=new Intl.DateTimeFormat(t("fr-FR","en-GB"),{day:"numeric",month:"long",year:"numeric",timeZone:"UTC"}).format(new Date(data.updated+"T00:00:00Z"));
 const milestones=["wpp","iprospect","concours-lepine","football-live"];
 const exp=d.experiences.map((e,i)=>`<article class="cv-experience"><p class="cv-date">${esc(e.date)}</p><h3>${esc(e.company)}</h3><p class="cv-role">${esc(e.role)}</p><ul class="cv-detail">${e.bullets.map(b=>`<li>${esc(b)}</li>`).join("")}</ul><a class="cv-context cv-detail" href="${career}#${milestones[i]}">${t("Voir dans mon parcours","View in career timeline")} ↗</a></article>`).join("");
 const section=(k,body)=>`<section class="cv-section" id="${k}" aria-labelledby="${k}-title"><h2 id="${k}-title">${esc(l[k])}</h2>${body}</section>`;
 const list=k=>`<ul class="cv-lines">${d[k].map(a=>`<li>${esc(a)}</li>`).join("")}</ul>`;
 return `<!doctype html>
<html lang="${lang}"><head>
<meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(title)}</title><meta name="description" content="${esc(desc)}"><meta name="theme-color" content="#173d3a">
<link rel="canonical" href="https://philippeszelag.fr/${self}"><link rel="alternate" hreflang="fr" href="https://philippeszelag.fr/cv.html"><link rel="alternate" hreflang="en" href="https://philippeszelag.fr/resume.html"><link rel="alternate" hreflang="x-default" href="https://philippeszelag.fr/cv.html">
<meta property="og:type" content="profile"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:locale" content="${t("fr_FR","en_GB")}"><meta property="og:url" content="https://philippeszelag.fr/${self}">
<link rel="icon" href="img/favicon.svg?v=ps-2026" type="image/svg+xml"><link rel="stylesheet" href="css/home.css?v=20261211-insights"><link rel="stylesheet" href="css/consent.css"><link rel="stylesheet" href="css/resume.css?v=1">
<script src="js/consent${t("","-en")}.js?v=20261211-resume" defer></script><script src="js/home${t("","-en")}.js?v=20261211-resume" defer></script><script src="js/tracking.js" defer></script><script src="js/resume.js?v=1" defer></script>
</head><body class="resume-page"><a class="skip-link" href="#contenu">${t("Aller au contenu","Skip to content")}</a>
<header class="site-header wrap" id="haut"><a class="wordmark" href="${home}" aria-label="${t("Philippe Szelag, accueil","Philippe Szelag, home")}">philippe szelag<span aria-hidden="true">.</span></a><button class="menu-toggle" type="button" aria-controls="navigation" aria-expanded="false" hidden>Menu <span aria-hidden="true">+</span></button><nav id="navigation" aria-label="${t("Navigation principale","Main navigation")}"><a href="${home}#services">${t("Expertises","Expertise")}</a><a href="${home}#travail">${t("Études de cas","Case studies")}</a><a href="${lab}">Media Lab</a><a href="${insights}">Insights</a><a href="${career}">${t("Parcours","Career")}</a><a href="${self}" aria-current="page">CV</a><a class="language-switch" href="${other}" hreflang="${t("en","fr")}" lang="${t("en","fr")}" aria-label="${t("English version","Version française")}">${t("EN","FR")}</a><a class="nav-contact" href="${home}#contact">${t("Échanger","Get in touch")} <span aria-hidden="true">↗</span></a></nav></header>
<main id="contenu" class="wrap">
<section class="cv-hero"><div><p class="eyebrow">CURRICULUM VITAE / PARIS / 2026</p><h1>${esc(data.name)}<em>.</em></h1><p class="cv-headline">${esc(d.title)}</p><p class="cv-updated">${t("Version publique · Mise à jour le","Public version · Updated")} <time datetime="${data.updated}">${esc(date)}</time></p></div><div class="cv-download"><p class="eyebrow">${t("Documents à télécharger","Download documents")}</p><a class="button button-dark" href="${file}.pdf" download data-track-content="resume_pdf_${lang}" data-content-name="CV PDF" data-content-type="collection" data-placement="about">${t("Télécharger le CV PDF","Download PDF resume")} <span aria-hidden="true">↓</span></a><a class="cv-text-download" href="${file}.txt" download>${t("Version texte brut (.txt)","Plain-text version (.txt)")} ↓</a><p>${t("PDF A4 · une page · texte sélectionnable · sans photo","A4 PDF · one page · selectable text · no photo")}</p></div></section>
<div class="cv-contact-strip"><span>${esc(data.location)}</span><a href="mailto:${esc(data.email)}" data-track-contact="email" data-placement="contact">${esc(data.email)}</a><a href="https://${esc(data.linkedin)}" data-track-content="linkedin_profile" data-content-name="LinkedIn" data-content-type="profile" data-placement="about">LinkedIn ↗</a><a href="${home}">${esc(data.site)}</a></div>
<div class="cv-actions" id="cv-actions" hidden><div class="cv-view" role="group" aria-label="${t("Mode d’affichage","Display mode")}"><button id="cv-full" type="button" aria-pressed="true">${t("Vue détaillée","Detailed view")}</button><button id="cv-compact" type="button" aria-pressed="false">${t("Vue synthétique","Compact view")}</button></div><div class="cv-util"><button id="cv-copy" type="button">${t("Copier le CV","Copy resume")}</button><button id="cv-print" type="button">${t("Imprimer","Print")}</button></div><p id="cv-status" role="status" aria-live="polite"></p></div>
<div class="cv-copy-fallback" id="cv-copy-fallback" hidden><label for="cv-plain">${t("CV complet en texte brut : sélectionner et copier.","Full plain-text resume: select and copy.")}</label><textarea id="cv-plain" rows="8" readonly>${esc(plain(data,lang))}</textarea><button type="button" id="cv-close-copy">${t("Fermer","Close")}</button></div>
<div class="cv-layout"><aside class="cv-index"><nav aria-label="${t("Sommaire du CV","Resume contents")}"><p class="eyebrow">${t("Dans ce CV","In this resume")}</p>${keys.map((k,i)=>`<a href="#${k}"><span>${String(i+1).padStart(2,"0")}</span>${esc(l[k])}</a>`).join("")}</nav><div class="cv-index-more"><p class="eyebrow">${t("Pour aller plus loin","Explore further")}</p><a href="${career}">${t("Frise du parcours","Career timeline")} ↗</a><a href="${home}#travail">${t("Études de cas","Case studies")} ↗</a></div></aside>
<div id="cv-document" class="cv-document">
${section("profile",`<p>${esc(d.profile)}</p>`)}
${section("experiences",exp)}
${section("skills",list("skills"))}
${section("education",list("education"))}
${section("certifications",list("certifications")+`<a class="cv-context" href="${home}#certifications">${t("Historique des certifications et badges","Certification and badge history")} ↗</a>`)}
${section("languages",`<p>${esc(d.languages)}</p>`)}
${section("project",`<p>${esc(d.project)}</p><div class="cv-project-links"><a href="${lab}">PS Media Lab ↗</a><a href="${t("campaign-monitor.html","campaign-monitor-en.html")}">Campaign Performance Monitor ↗</a><a href="${insights}">PS Insights ↗</a></div>`)}
</div></div>
<section class="cv-end"><p class="eyebrow">${t("Échanger","Get in touch")}</p><h2>${t("Du parcours à la conversation.","From resume to conversation.")}</h2><p>${t("Pour parler de stratégie média, de pilotage et de mesure de la performance.","To discuss media strategy, campaign management and performance measurement.")}</p><a class="button button-dark" href="${home}#contact" data-track-contact="section" data-placement="contact">${t("Me contacter","Contact me")} ↗</a></section>
</main><footer class="site-footer wrap"><span>© 2026 Philippe Szelag</span><a href="${home}">${t("Retour au portfolio","Back to portfolio")}</a><a href="#haut">${t("Retour en haut","Back to top")} ↑</a><a href="${t("confidentialite.html","privacy-en.html")}">${t("Confidentialité","Privacy")}</a><button type="button" class="footer-consent" data-open-consent>${t("Mes préférences de mesure","Analytics preferences")}</button></footer></body></html>`;
}
const data=JSON.parse(fs.readFileSync('data/resume.json','utf8'));
fs.mkdirSync('downloads',{recursive:true});
for(const lang of ['fr','en']){const path=lang==='fr'?'cv.html':'resume.html';fs.writeFileSync(path,applySeo(page(data,lang),path));fs.writeFileSync('downloads/Philippe_Szelag_CV_'+lang.toUpperCase()+'.txt',plain(data,lang));}

# Site personnel de Philippe Szelag

Site statique servi par GitHub Pages sur `https://philippeszelag.fr/`.

## Structure du site

- `index.html` / `en.html` : accueil et études de cas anonymisées.
- `media-lab.html` / `media-lab-en.html` : neuf calculateurs média et Marketing Science, le planificateur, le tableau de bord et les jeux Campaign Simulator et Pitch Shift.
- [PS Media Academy](media-academy.html) et [PS Benchmarks](benchmarks.html) proposent des exercices interactifs et un outil de comparaison en français et en anglais.
- [PS Media Planner](media-planner.html) et [version anglaise](media-planner-en.html) permettent de préparer un plan média et de l’exporter en Excel et en PDF.
- `campaign-monitor.html` / `campaign-monitor-en.html` : dashboard, import CSV local et données fictives. Aucune balise analytics sur ces pages.
- [Campaign Simulator](campaign-simulator.html) et [version anglaise](campaign-simulator-en.html) proposent trois campagnes fictives et un bilan exportable en CSV.
- [Pitch Shift](https://philippeszelag.fr/pitch-shift.html) est un jeu de gestion d’agence média en français. Recrutez votre équipe, répondez aux appels d’offres et présentez vos bilans aux clients.
- `insights.html` / `insights-en.html` : veille éditoriale et sources.
- `parcours.html` / `career.html` : frise interactive.
- `cv.html` / `resume.html` : CV public et téléchargements PDF/TXT dans `downloads/`.
- `portfolio-item*.html` : créations historiques et 21 articles Football Live avec leurs dates d'origine ; les articles restent en français.
- `css/home.css` : styles partagés et adaptations mobile.
- `CNAME` : domaine personnalisé, à conserver.

Aucune compilation ni dépendance n'est nécessaire pour servir le site. Les scripts Node.js ci-dessous servent uniquement à maintenir les pages statiques.

## Mise à jour des contenus

Depuis la racine du dépôt, après avoir modifié les fichiers de données correspondants :

```sh
node scripts/build-insights.cjs
node scripts/build-career.cjs
node scripts/build-resume.cjs
node scripts/build-simulator.cjs
node scripts/test-simulator.cjs
node scripts/build-planner.cjs
node scripts/test-planner.cjs
node scripts/build-academy.cjs
node scripts/test-academy.cjs
node scripts/build-funnel.cjs
node scripts/test-funnel.cjs
node scripts/build-studio.cjs
node scripts/test-studio.cjs
node scripts/seo.cjs
node scripts/seo.cjs --check
```

Les huit générateurs de contenu incorporent directement les métadonnées SEO.
Le générateur du CV recrée les pages et fichiers texte, mais les PDF doivent
être régénérés et vérifiés séparément lors d'une modification du CV.

## Études de cas

- Modifier les articles de la section `#travail` dans les deux pages d’accueil. Conserver les mêmes identifiants dans les deux langues pour préserver les liens partagés.
- Les fiches et [la vue d’ensemble](https://philippeszelag.fr/#missions-index) reprennent les mêmes textes avec `js/missions.js`. Sans JavaScript, les articles et leurs détails restent accessibles.
- Présenter uniquement des missions documentées et anonymisées. Les scénarios de simulation restent dans le Media Lab. Aucune donnée client, grille tarifaire ou performance chiffrée confidentielle ne doit figurer dans le dépôt.

## Portfolio créatif

- Les pages d’accueil restent centrées sur le conseil. Le sélecteur ouvre [la galerie](portfolio-item.html) ou [sa version anglaise](portfolio-en.html).
- Les textes, les visuels et les liens des dix projets se trouvent dans `data/studio.json`. La galerie conserve les liens vers les fiches sans JavaScript. Le mode plein écran est pilotable par les flèches du clavier, les miniatures et un balayage horizontal.
- La carte du Vendée Globe, la présentation du roman en cours et les deux jeux sont intégrés dans `scripts/build-studio.cjs`. Après une modification, lancer `node scripts/build-studio.cjs` puis `node scripts/test-studio.cjs`. Seule la présentation du roman est publique.

## Funnel Explorer

- [Funnel Explorer](funnel.html) et [sa version anglaise](funnel-en.html) comparent les chiffres saisis, collés depuis Excel ou importés en CSV ou TSV. Une ligne correspond à un groupe agrégé. Les colonnes `spend` et `purchases` sont obligatoires pour les imports. Les autres en-têtes du modèle sont facultatifs.
- `js/funnel-core.js` calcule le CPA, le ROAS et les taux entre les étapes communes. Une cellule vide indique une mesure absente. La décomposition logarithmique du CPA demande des volumes positifs, décroissants ou égaux, et une dépense positive. Les contributions s’additionnent à l’écart avant arrondi et ne permettent pas d’en identifier les causes.
- Les données restent en mémoire et sont effacées en quittant la page. Les libellés choisis figurent dans la synthèse et l’export CSV déclenchés par le visiteur. Aucun exemple de campagne n’est préchargé.
- Lancer `node scripts/test-funnel.cjs` pour contrôler les imports, les valeurs manquantes, les incohérences, l’additivité des contributions et l’inversion des deux groupes.

## PS Media Academy et PS Benchmarks

- `data/academy.cjs` contient sept leçons bilingues. Les identifiants des exercices validés sont partagés entre les langues dans `localStorage` sous la clé `ps.academy.v1`.
- `js/academy-core.js` regroupe les simulations, les huit définitions de KPI, les quartiles par interpolation linéaire et le jeu fictif en indices base 100. Les exemples ne constituent pas des références de marché.
- La comparaison accepte une colonne de 4 à 50 000 nombres, le CSV du Campaign Monitor ou le [modèle vierge](downloads/benchmarks.csv). Compléter `platform`, `objective`, `spend`, `impressions` et les volumes utiles au KPI. Utiliser une même devise, une même période d’analyse et des définitions de conversion comparables.
- Chaque combinaison renseignée de plateforme, objectif, optimisation (`optimization`), format et placement forme un groupe. Les colonnes facultatives entièrement vides sont ignorées. Avec un identifiant `campaign`, les volumes sont additionnés par campagne dans le groupe avant le calcul des ratios. Sans cet identifiant, une ligne représente une observation. Quatre observations exploitables sont nécessaires pour afficher les quartiles. Les données restent en mémoire sur la page, sans stockage persistant ni télémétrie.
- Reconstruire les quatre pages et le sitemap après modification des leçons. Les tests vérifient les simulations, les seuils, les imports et les liens vers les calculateurs.

## PS Media Planner

- `js/planner-core.js` calcule le net média, les frais par ligne, le forfait, les projections et le calendrier. Les dates sont inclusives. Les effets des trois scénarios portent sur les budgets nets. Les CPM, fréquences cibles et taux restent constants.
- La couverture est une estimation sur une cible commune. L’hypothèse de recouvrement interpole entre une union indépendante et la portée de la plus grande ligne.
- `js/planner.js` conserve le plan courant dans `sessionStorage` sous la clé `ps.planner.v1`. Le plan reste dans l’onglet et les deux langues partagent ce brouillon. Le Planner ne charge ni GTM ni GA4.
- `js/planner-xlsx.js` génère un classeur avec formules et valeurs initiales. `js/planner-pdf.js` produit les pages de présentation. Les deux exports fonctionnent dans le navigateur sans dépendances externes.
- `node scripts/test-planner.cjs` vérifie les projections, les dates, les plafonds de couverture, les frais, les budgets nuls et les exports. Vérifier également l’ouverture des fichiers, le recalcul des formules et la pagination lors de toute modification des exports.

## Campaign Simulator

- Le moteur `js/simulator-core.js` applique les hypothèses de coût, saturation, audience, fatigue et conversion. Chaque partie utilise un tirage reproductible. Les coefficients sont fictifs.
- L’interface bilingue `js/simulator.js` rejoue les choix enregistrés pour calculer les résultats. Les liens `#luma`, `#vesper` et `#alta` ouvrent directement un brief.
- Les sauvegardes des deux langues partagent la clé locale `ps.simulator.v1`. Une évolution incompatible des règles demande une migration ou un changement de version.
- Le jeu ne charge ni GTM ni GA4. Les exports CSV sont générés dans le navigateur. Les deux colonnes de cumuls de campagne sont répétées pour chaque plateforme de la semaine et ne doivent pas être additionnées.
- `node scripts/test-simulator.cjs` vérifie les budgets, la validité des choix, le reciblage, les résultats et la reproductibilité sur 256 tirages par stratégie et par marque.

## SEO et indexation

- `sitemap.xml` contient les URL HTML canoniques indexables. Les PDF et TXT restent accessibles via les pages CV ; ils ne sont pas ajoutés au sitemap.
- `robots.txt` permet l'exploration du contenu public et indique le sitemap.
- Les paires FR/EN disposent de liens `hreflang` réciproques et d'une URL canonique propre. Les articles Football Live n'ont pas de traduction fictive.
- `scripts/seo.cjs` actualise les blocs SEO statiques, les balises Open Graph et Twitter, ainsi que les graphes JSON-LD. Les identifiants Person et WebSite sont stables ; les dates de publication des archives proviennent de `data/football-live-index.json`.
- Les métadonnées sont déduites du contenu existant : pas de dates artificielles de fraîcheur, d'avis inventés ou de promesse de résultat enrichi.
- La commande `node scripts/seo.cjs --check` vérifie la cohérence des pages, des langues et du sitemap, ainsi que les liens HTML et la possibilité de reproduire les métadonnées.

Après publication, vérifier les URL dans Google Search Console, soumettre
`https://philippeszelag.fr/sitemap.xml` et suivre l'indexation. La présence
d'une page dans le sitemap ne garantit ni son indexation ni son classement.

## Apparence et accessibilité

- Le thème clair, sombre ou système est disponible sur toutes les pages. Le choix explicite est enregistré localement sous `ps.appearance.v1` ; le choix système efface cette préférence.
- `js/theme.js` est chargé avant les styles et ne transmet aucune donnée. `scripts/theme-assets.cjs` maintient son intégration et les versions CSS lors des régénérations SEO.
- Les couleurs sont centralisées dans `css/home.css`. Le thème sombre ne s'applique qu'à l'écran ; l'impression du CV reste claire. Les animations respectent `prefers-reduced-motion`.
- Vérifier les vues mobile et desktop, les formulaires, les graphiques et l'impression après chaque modification de palette.

## Mesure et contact

Le conteneur Google Tag Manager existant (`GTM-MRVVN2H`) est chargé
après consentement sur les pages qui utilisent la mesure d'audience.
Les événements de contenu et de contact réutilisent la configuration GA4
existante. Les formulaires de contact utilisent Formspree.
Le Campaign Performance Monitor fonctionne sans GA4 ni GTM : les données
importées sont traitées dans le navigateur.
Voir `tracking/README.md` pour la documentation de mesure.

## Déploiement

Fusionner les changements dans la branche configurée comme source dans
**Settings > Pages** du dépôt. Vérifier le déploiement GitHub Pages et le
domaine personnalisé après intégration.

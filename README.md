# Site personnel de Philippe Szelag

Site statique servi par GitHub Pages sur `https://philippeszelag.fr/`.

## Structure du site

- `index.html` / `en.html` : accueil et études de cas anonymisées.
- `media-lab.html` / `media-lab-en.html` : neuf calculateurs média et Marketing Science.
- `campaign-monitor.html` / `campaign-monitor-en.html` : dashboard, import CSV local et données fictives. Aucune balise analytics sur ces pages.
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
node scripts/seo.cjs
node scripts/seo.cjs --check
```

Les trois générateurs de contenu incorporent directement les métadonnées SEO.
Le générateur du CV recrée les pages et fichiers texte, mais les PDF doivent
être régénérés et vérifiés séparément lors d'une modification du CV.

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

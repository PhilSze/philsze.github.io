/* Editorial source for the seven lessons. Exercise cases stay fixed while the chart changes. */
module.exports=function lessons(en){
 const t=(fr,english)=>en?english:fr;
 const google=id=>'https://support.google.com/google-ads/answer/'+id+'?hl='+t('fr','en');
 return [
  {
   id:'cpm', name:t('CPM et performance','CPM and performance'),tool:'kpi',source:google(2472725),
   title:t('Le CPM le plus bas gagne-t-il toujours ?','Does the lowest CPM always win?'),
   text:t('Deux campagnes disposent du même budget. A génère 100 000 impressions et B en génère 80 000. Le coût pour mille impressions de B est donc 25 % plus élevé. Faites varier son taux de clic pour voir quand elle génère plus de trafic.',
     'Two campaigns have the same budget. A delivers 100,000 impressions and B delivers 80,000. B therefore pays 25% more per thousand impressions. Change its click-through rate to find out when it drives more traffic.'),
   controls:[[t('Taux de clic de B','B click-through rate'),.2,2,.05,1,'pct']],
   formula:t('Clics = impressions × taux de clic. À budget égal, plus de clics signifie un coût par clic plus faible. La qualité des visites reste à vérifier.',
     'Clicks = impressions × click-through rate. At equal spend, more clicks means a lower cost per click. Visit quality still needs checking.'),
   quiz:t('Pour égaler les 600 clics de A avec 80 000 impressions, quel taux de clic faut-il à B ?','What click-through rate does B need to match A’s 600 clicks with 80,000 impressions?'),
   choices:t(['0,60 %','0,75 %','1,25 %'],['0.60%','0.75%','1.25%']),answer:1,
   hint:t('Divisez le nombre de clics recherchés par les impressions de B.','Divide the target clicks by B’s impressions.'),
   solution:t('600 ÷ 80 000 = 0,75 %. À ce seuil, les deux campagnes ont aussi le même coût par clic.','600 ÷ 80,000 = 0.75%. At this point both campaigns also have the same cost per click.')
  },
  {
   id:'reach',name:t('Couverture dédupliquée','Unique reach'),tool:'overlap',source:google(2472714),
   title:t('Combien de personnes B touche-t-elle en plus de A ?','How many extra people does B reach?'),
   text:t('Sur une cible de 100 000 personnes, A en touche 60 000 et B en touche 45 000. Certaines voient les deux campagnes. Faites varier cette audience commune et observez ce que B ajoute réellement à la couverture de A.',
     'A reaches 60,000 people and B reaches 45,000 within a population of 100,000. Some people see both campaigns. Change the overlap and see how many new people B adds to A.'),
   controls:[[t('Personnes touchées par A et B','People reached by both A and B'),5000,45000,1000,20000,'n']],
   formula:t('Couverture unique = A + B − audience commune. Pour utiliser cette formule, les données doivent porter sur la même période, la même population et des personnes identifiées de façon comparable.',
     'Unique reach = A + B − shared audience. This calculation requires the same period, population and comparable identification of people.'),
   quiz:t('A touche 60 000 personnes, B en touche 45 000 et le total dédupliqué est de 90 000. Combien ont vu uniquement B ?','A reaches 60,000 people and B reaches 45,000. Combined unique reach is 90,000. How many saw only B?'),
   choices:t(['15 000','45 000','30 000'],['15,000','45,000','30,000']),answer:2,
   hint:t('Retirez toutes les personnes déjà touchées par A du total dédupliqué.','Remove everyone reached by A from the combined unique reach.'),
   solution:t('90 000 − 60 000 = 30 000 personnes supplémentaires. Les 15 000 autres personnes touchées par B ont aussi vu A.','90,000 − 60,000 = 30,000 additional people. The other 15,000 people reached by B also saw A.')
  },
  {
   id:'brand-lift',name:'Brand Lift Study',tool:'brand-lift',source:google(12383701),
   title:t('Un gain de six points est-il précis ?','How precise is a six-point lift?'),
   text:t('Dans une étude randomisée fictive, 30 % des répondants du groupe témoin reconnaissent une marque. Changez la part de réponses positives du groupe test, puis la taille des deux groupes. Observez si l’intervalle traverse zéro.',
     'In a fictional randomised study, 30% of respondents in the control group recognise a brand. Adjust the test group’s positive response rate and the sample size of both groups. Watch whether the interval crosses zero.'),
   controls:[[t('Réponses positives du test','Positive responses in test'),20,45,1,36,'pct'],[t('Répondants par groupe','Respondents per group'),100,4000,100,500,'n']],
   formula:t('Lift absolu = taux test − taux témoin. L’intervalle à 95 % utilise une approximation normale pour deux proportions indépendantes. Cette illustration suppose un échantillonnage simple, sans pondération ni correction de tests multiples.',
     'Absolute lift = test rate − control rate. The 95% interval uses a normal approximation for two independent proportions, assuming simple sampling with no weighting or multiple-testing adjustment.'),
   quiz:t('Avec 36 % de réponses positives en test et 30 % en témoin, quel est le lift relatif ?','With 36% positive responses in test and 30% in control, what is the relative lift?'),
   choices:t(['+20 %','+6 %','+36 %'],['+20%','+6%','+36%']),answer:0,
   hint:t('Rapportez l’écart de taux au taux du groupe témoin.','Divide the difference by the control rate.'),
   solution:t('Le gain absolu est de 6 points. Le gain relatif vaut 6 ÷ 30, soit 20 %. La précision dépend entre autres du nombre de répondants.','The absolute increase is 6 percentage points. The relative increase is 6 ÷ 30, or 20%. Precision depends in part on sample size.')
  },
  {
   id:'incrementality',name:t('Incrémentalité','Incrementality'),tool:'conversion-lift',source:google(12003020),
   title:t('Combien de ventes la campagne a-t-elle ajoutées ?','How many extra sales did the campaign generate?'),
   text:t('On répartit aléatoirement les personnes avant la diffusion. Dans le groupe témoin, 300 sur 10 000 achètent. Le groupe test compte 20 000 personnes. Estimez combien auraient acheté en l’absence de campagne avant de comparer les ventes.',
     'People are randomly assigned before delivery. In the control group, 300 of 10,000 make a purchase. The test group has 20,000 people. First estimate how many would have bought without the campaign, then compare sales.'),
   controls:[[t('Achats dans le groupe test','Purchases in test'),360,960,20,760,'n']],
   formula:t('Achats additionnels estimés = achats test − effectif test × taux témoin. Un écart observé peut tenir au hasard. Il faut aussi examiner son incertitude et vérifier que les groupes sont restés comparables.',
     'Estimated incremental purchases = test purchases − test population × control rate. A difference may arise by chance. Check uncertainty and whether the groups stayed comparable.'),
   quiz:t('Le test compte 720 achats sur 20 000 personnes. Le témoin en compte 300 sur 10 000. Quel est le gain estimé ?','Test has 720 purchases among 20,000 people. Control has 300 among 10,000. What is the estimated gain?'),
   choices:t(['420 achats','120 achats','720 achats'],['420 purchases','120 purchases','720 purchases']),answer:1,
   hint:t('Le groupe test compte deux fois plus de personnes. Ajustez le nombre d’achats attendu en conséquence.','The test group is twice as large. Adjust expected purchases accordingly.'),
   solution:t('Au taux témoin de 3 %, on attendrait 600 achats dans le test. Le gain estimé est donc de 720 − 600 = 120 achats.','At the control rate of 3%, we would expect 600 purchases in test. The estimated gain is 720 − 600 = 120 purchases.')
  },
  {
   id:'attribution',name:t('Attribution et causalité','Attribution and causality'),tool:'conversion-lift',source:google(14102450),
   title:t('Changer de fenêtre crée-t-il des ventes ?','Does a longer window create sales?'),
   text:t('Dans cet exemple, le groupe test réalise 800 ventes et un groupe témoin randomisé de même taille en réalise 700. Élargissez la fenêtre après clic. Le rapport attribue alors plus de ventes à la publicité, pour les mêmes achats observés.',
     'The test group makes 800 purchases and an equally sized randomised control group makes 700. Extend the post-click window. The report now credits advertising for more sales within the same set of purchases.'),
   controls:[[t('Fenêtre après clic','Post-click window'),1,7,1,3,'days']],
   formula:t('L’attribution applique une règle de crédit aux achats observés. L’expérience estime l’écart avec ce qui se serait passé sans diffusion. Ici, les effectifs et la période de mesure de l’expérience restent fixes.',
     'Attribution applies a crediting rule to observed purchases. The experiment estimates the difference from what would have happened without delivery. Here the experiment’s populations and measurement period stay fixed.'),
   quiz:t('Le nombre de ventes attribuées monte de 180 à 390 en allongeant la fenêtre. Que peut-on conclure ?','Credited sales rise from 180 to 390 after extending the window. What can we conclude?'),
   choices:t(['210 ventes ont été créées.','Les ventes ont doublé.','210 ventes de plus remplissent la règle.'],['210 sales were caused.','Sales doubled.','210 more sales meet the rule.']),answer:2,
   hint:t('La règle de comptage change. Les achats réellement observés restent les mêmes.','The counting rule changes. Observed purchases stay the same.'),
   solution:t('Les 210 ventes supplémentaires dans le rapport existaient déjà. L’estimation expérimentale reste de 800 − 700 = 100 ventes additionnelles.','The extra 210 credited purchases already existed. The experiment still estimates 800 − 700 = 100 additional sales.')
  },
  {
   id:'auction',name:t('Enchères publicitaires','Ad auctions'),tool:'planning',source:google(1722122),
   title:t('L’offre la plus haute gagne-t-elle ?','Does the highest bid always win?'),
   text:t('Deux annonces sont en concurrence. Dans ce modèle fictif, le score est égal à l’offre en points multipliée par la probabilité d’action. B propose 6 points avec 8 % de probabilité. Ajustez les paramètres de A.',
     'Two ads compete. In this fictional model, the score is the bid in points multiplied by the probability of an action. B bids 6 points with an 8% chance. Adjust the inputs for A.'),
   controls:[[t('Offre de A en points','A bid in points'),1,10,1,5,'n'],[t('Probabilité d’action de A','A action probability'),2,20,1,12,'pct']],
   formula:t('Le plus grand score remporte cette simulation. Les règles, signaux de qualité et mécanismes de prix dépendent des régies. Cette formule pédagogique ne prédit aucun prix réel.',
     'The higher score wins this simulation. Rules, quality signals and pricing depend on the platform. This teaching model does not predict actual prices.'),
   quiz:t('Avec cette règle, A propose 4 points à 15 % et B propose 6 points à 8 %. Qui gagne ?','Under this rule, A bids 4 points at 15% and B bids 6 at 8%. Who wins?'),
   choices:t(['A gagne.','B gagne.','Égalité.'],['A wins.','B wins.','It’s a tie.']),answer:0,
   hint:t('Multipliez chaque offre par sa propre probabilité d’action.','Multiply each bid by its own action probability.'),
   solution:t('Le score de A atteint 0,60 contre 0,48 pour B. Une meilleure probabilité d’action compense ici une offre plus basse.','A scores 0.60 versus B’s 0.48. A higher action probability offsets the lower bid in this example.')
  },
  {
   id:'fatigue',name:t('Fatigue créative','Creative fatigue'),tool:'significance',source:'https://ads.tiktok.com/resources/help/article/creative-best-practices',
   title:t('Faut-il déjà remplacer la création ?','Is it time for new creative?'),
   text:t('Le taux de clic diminue à mesure que la fréquence cumulée augmente. À partir de la quatrième semaine, la campagne s’élargit aussi à une nouvelle audience. Parcourez les six semaines avant de formuler votre diagnostic.',
     'Click-through rate declines as cumulative frequency increases. In week four, the campaign also expands to a new audience. Explore six weeks of results before deciding what to test.'),
   controls:[[t('Semaine observée','Week in focus'),1,6,1,5,'n']],
   formula:t('Pour isoler l’effet de la création, répartissez aléatoirement une même audience entre la version actuelle et une variante. Gardez les autres réglages comparables et fixez à l’avance l’indicateur de décision et la durée du test.',
     'To isolate the creative effect, randomly split a single audience between the current ad and a variant. Keep other settings comparable and choose the decision metric and duration before the test.'),
   quiz:t('Le CTR baisse après un changement de cible. Comment tester l’hypothèse de fatigue ?','CTR drops after targeting changes. How would you test creative fatigue?'),
   choices:t(['Couper immédiatement la création.','Tester une variante sur une audience comparable.','Augmenter le budget et la fréquence.'],['Stop the ad immediately.','Test a variant with a comparable audience.','Raise spend and frequency.']),answer:1,
   hint:t('Cherchez le moyen de faire varier un seul facteur, la création.','Look for a way to vary just one factor, the creative.'),
   solution:t('Un test contrôlé mesure l’effet du changement de création. Pour mieux distinguer fatigue et qualité intrinsèque, comparez aussi les résultats selon l’exposition antérieure.','A controlled test measures the effect of replacing creative. To separate fatigue from intrinsic quality, also examine results by prior exposure.')
  }
 ];
};

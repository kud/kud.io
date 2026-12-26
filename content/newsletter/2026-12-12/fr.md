---
title: "Newsletter · 12 décembre 2026"
date: "2026-12-12"
lang: "fr"
lede: "Ce soir, on prend le temps de comprendre la conjecture abc, l’un des problèmes les plus disputés des mathématiques, que deux annonces liées à l’IA disent avoir résolu cette semaine, sans preuve encore lisible. Puis la Belgique perd son gouvernement sur un budget, Moscou et Kyiv acceptent deux trêves pour les fêtes, et Étienne Klein se demande d’où vient le mot « polarisation ». Côté technique, OpenAI sort GPT-6.3 Astra et Discord abandonne Electron pour Rust. Et trois trouvailles : un globe des terres où personne ne vit, un émulateur PowerPC pour les Mac récents et un chat à caresser."
generatedAt: "2026-12-12T18:38:00.000+00:00"
readingMinutes: 11
wordCount: 2200
---

Ce soir, on prend le temps de comprendre la conjecture abc, l’un des problèmes les plus disputés des mathématiques, que deux annonces liées à l’IA disent avoir résolu cette semaine, sans preuve encore lisible. Puis la Belgique perd son gouvernement sur un budget, Moscou et Kyiv acceptent deux trêves pour les fêtes, et Étienne Klein se demande d’où vient le mot « polarisation ». Côté technique, OpenAI sort GPT-6.3 Astra et Discord abandonne Electron pour Rust. Et trois trouvailles : un globe des terres où personne ne vit, un émulateur PowerPC pour les Mac récents et un chat à caresser.

## Le sujet du jour

### 01 · MATHÉMATIQUES · La conjecture abc : deux annonces en une semaine, aucune preuve encore vérifiable {#item-01}

Le 7 décembre, Levent Alpöge, mathématicien employé par Anthropic, a annoncé sur son compte X personnel une série de résultats en théorie des nombres, dont une preuve de la conjecture abc, obtenue selon lui avec un collègue resté anonyme et en s’appuyant « énormément » sur Claude, le modèle d’IA de l’entreprise. Ce n’est pas une annonce officielle d’Anthropic. Le 11 décembre, un article signé « OpenAI » est apparu sur le dépôt GitHub de mathématiques de l’entreprise : il affirme donner une borne explicite sur les exceptions à la conjecture et précise qu’« un argument séparé prouve la conjecture abc ». À ce jour, aucune de ces deux affirmations n’a été vérifiée par des mathématiciens indépendants.

**Le concept.** Prenons trois entiers positifs a, b et c, sans facteur premier commun à tous les trois, tels que a + b = c. Le « radical » d’un nombre est le produit de ses facteurs premiers distincts. Exemple : 5 + 27 = 32 ; le radical de 5 × 27 × 32 vaut 2 × 3 × 5 = 30, et c (32) le dépasse à peine. La conjecture affirme que c’est presque toujours le cas : pour tout nombre ε strictement positif, aussi petit soit-il, il n’existe qu’un nombre fini de triplets où c dépasse le radical de abc élevé à la puissance 1 + ε. Autrement dit, quand a et b sont faits de petits nombres premiers souvent répétés, leur somme ne peut pas l’être aussi, sauf rarement. Ce lien entre addition et multiplication entraîne une longue liste d’autres résultats, dont la conjecture de Szpiro sur les courbes elliptiques.

Le problème traîne aussi une querelle. En 2012, le Japonais Shinichi Mochizuki a présenté une preuve fondée sur une théorie de son invention ; des spécialistes y ont relevé des lacunes, il a refusé de les reconnaître, et la plupart des théoriciens des nombres ne l’acceptent pas. Selon le magazine Quanta, une preuve d’Alpöge, si elle tient, clorait cette controverse.

Ce qui a été publié reste mince. Alpöge a mis en ligne 41 énoncés de théorèmes écrits en Lean, un langage qui permet à un ordinateur de vérifier une démonstration, mais les preuves y sont remplacées par des marqueurs provisoires ; qu’un tel fichier compile montre seulement que les énoncés sont bien formés, pas qu’ils sont vrais. « Ce ne sont que des énoncés pour l’instant, pas de preuves », a résumé Daniel Litt, mathématicien à l’université de Toronto, cité par le site DataCamp. Alpöge assure que le travail complet suivra. Quanta note que beaucoup de mathématiciens le croient sur parole au vu de son parcours, et que son rythme en inquiète certains autant qu’il en stimule d’autres. L’article d’OpenAI, lui, est un document en accès libre, mais sa page de présentation ne mentionne ni formalisation en Lean ni relecture par des pairs.

Ces annonces s’ajoutent à une avalanche, selon le mot de Quanta : le 2 décembre, Anthropic a présenté un contre-exemple au problème du sous-espace invariant, que Terence Tao disait encore étudier ; le 4, OpenAI a revendiqué une réfutation de la conjecture de Poincaré lisse en dimension 4 ; le 6, les mathématiciens János Kollár et Bhargav Bhatt ont annoncé avoir reçu d’un expéditeur anonyme 4,5 millions de lignes de Lean démontrant un résultat général de résolution des singularités. Pour abc, la question n’est plus de savoir qui annonce, mais qui pourra relire.

**Le saviez-vous ?** En Lean, le mot qui tient lieu de preuve manquante est _sorry_ : les 41 énoncés publiés se terminent donc, littéralement, par une excuse.

**Pour aller plus loin** : le point de Quanta sur les résultats de décembre, qui distingue ce qui a été vérifié de ce qui ne l’est pas.

Sources :

- [Quanta Magazine](https://www.quantamagazine.org/the-ai-avalanche-continues-to-sweep-over-math-20261211/)
- [DataCamp](https://www.datacamp.com/blog/abc-and-vojta-conjectures-claudes-new-proof-claims)
- [GitHub · OpenAI, The abc conjecture](https://github.com/openai/math/tree/main/preprints/The-abc-conjecture-December-11-2026)

## L’essentiel

### 02 · BELGIQUE · Bart De Wever démissionne, faute d’accord sur qui paiera l’effort budgétaire {#item-02}

Le roi Philippe a accepté samedi 12 décembre la démission du Premier ministre belge, Bart De Wever, après un entretien de près de deux heures, et a chargé son gouvernement d’« expédier les affaires courantes ». Le conservateur flamand, figure de la Nouvelle Alliance flamande (N-VA), dirigeait depuis février 2025 une coalition de cinq partis ancrée au centre droit. Il défendait depuis l’été un effort budgétaire de 10 milliards d’euros d’ici à 2029, dans un pays dont le déficit public dépasse 5 % du produit intérieur brut (PIB). Le désaccord portait sur la répartition : selon la BBC, l’un des partenaires, les socialistes flamands de Vooruit, refusait les coupes et réclamait davantage d’impôts sur les plus riches et moins d’économies sur les retraites et la santé. Le roi avait déjà refusé une première démission début novembre, et une grève contre l’austérité avait fait annuler des centaines de vols quelques semaines plus tôt. Deux voies s’ouvrent désormais : un nouveau Premier ministre chargé de former une coalition, ou des élections anticipées. « Les élections seules ne suffiront pas », estime Yvan Verougstraete, président des Engagés, membre de la coalition ; pour le socialiste francophone Paul Magnette, dans l’opposition, c’est « un gâchis de temps et d’argent ». La Belgique détient le record de 541 jours sans gouvernement de plein exercice, en 2010-2011.

Sources :

- [BBC News](https://www.bbc.co.uk/news/articles/c9772g3v4ng6o)
- [franceinfo](https://www.franceinfo.fr/monde/europe/belgique/en-belgique-le-roi-philippe-a-accepte-la-demission-du-premier-ministre-bart-de-wever-apres-l-echec-de-discussions-budgetaires-plongeant-le-pays-dans-la-crise_8326737.html)

### 03 · UKRAINE · Deux trêves pour les fêtes, au lendemain d’une des journées les plus meurtrières {#item-03}

Après des appels téléphoniques séparés de Donald Trump avec Vladimir Poutine puis Volodymyr Zelensky, vendredi 11 décembre, Moscou et Kyiv ont soutenu deux trêves : du 31 décembre au 2 janvier, pour le Nouvel An, et du 6 au 8 janvier, pour le Noël orthodoxe. Une troisième, du 24 au 26 décembre, reste à l’étude ; elle compte pour Kyiv, où l’Église orthodoxe d’Ukraine célèbre désormais Noël le 25 décembre. Les récits divergent sur l’origine de l’idée : Iouri Ouchakov, conseiller de Poutine, l’attribue au président russe ; Zelensky, à Trump. Selon la BBC, Zelensky a dit soutenir la proposition sans confirmer qu’elle était conclue, et attend que les équipes en règlent « tous les détails ». Les appels ont aussi porté sur un échange de 3 404 prisonniers, 1 702 de chaque côté selon Trump, qui serait le plus important de la guerre. L’annonce suit une journée où 29 personnes ont été tuées en Ukraine selon les autorités locales, dont des passagers de deux bus frappés à Zaporijjia et trois hauts gradés tués par une voiture piégée à Kyiv. Les trêves passées, comme celle de Pâques 2025, ont été suivies d’accusations mutuelles de violations.

Sources :

- [BBC News](https://www.bbc.co.uk/news/articles/c6y80m73jd1go)
- [Al Jazeera](https://www.aljazeera.com/news/2026/12/12/russia-ukraine-agree-holiday-ceasefire-will-it-hold)

### 04 · PHILOSOPHIE · « Polarisation » : ce que le mot emprunte à la lumière {#item-04}

Dans Philosophie magazine, le physicien et philosophe Étienne Klein prend au sérieux un mot que l’on croit usé. Il part de Francis Galton, savant victorien (et eugéniste) persuadé que les experts valaient mieux que la foule, jusqu’à une foire aux bestiaux de 1906 : la moyenne de 787 estimations du poids d’un bœuf donnait 547 kilos, pour un poids réel de 543. Cette « sagesse des foules », note Klein, ne décrit plus notre vie politique, organisée autour de deux pôles qui « s’affrontent plus qu’ils ne débattent ». D’où le mot de polarisation, venu de la physique : en 1809, Étienne Louis Malus découvre la polarisation de la lumière. Dans une lumière naturelle, l’orientation du champ électrique varie sans cesse ; un polariseur ne laisse passer qu’une seule orientation. Klein juge donc la métaphore juste, et la retourne en question : qu’est-ce qui joue ici le rôle de polariseur ? La réalité elle-même, les médias, le goût du buzz, le populisme, l’affaissement de la langue, ou notre paresse intellectuelle ? Il laisse la question ouverte ; c’est un essai, pas une enquête.

Sources :

- [Philosophie magazine · Étienne Klein](https://www.philomag.com/node/51974)

## Technologie & science

### 05 · IA · GPT-6.3 Astra : OpenAI mise sur les tâches longues, et durcit sa sécurité informatique {#item-05}

OpenAI a lancé le 11 décembre GPT-6.3 Astra, son nouveau modèle phare, déployé progressivement dans ChatGPT (offres Plus, Pro, Business, Edu et Enterprise), dans Codex et dans son API. Les prix restent ceux de la version précédente : 8 dollars par million de jetons en entrée et 40 dollars en sortie, et l’usage autorisé triple pour les abonnés Plus, Pro et Business. La nouveauté la plus concrète est un mode de raisonnement « persistant », en bêta dans l’API : on fixe un objectif et le modèle peut travailler jusqu’à 24 heures par tour, en appelant des outils et en vérifiant son travail. Astra traite aussi l’audio directement, sans transcription, et analyse des vidéos au moyen d’un outil qui choisit les passages à examiner. OpenAI le dit en tête de plusieurs tests de programmation, dont 67,3 % sur Terminal-Bench 4.1 contre 65,8 % pour Claude Fable 5.2 d’Anthropic ; ce sont ses propres chiffres, et le classement indépendant d’Artificial Analysis place toujours Fable 5.2 un point devant, pour un coût bien supérieur, relève le développeur Simon Willison. Selon sa fiche de sécurité, le modèle atteint le seuil « critique » d’OpenAI en cybersécurité, d’où des restrictions par défaut plus strictes, et s’est montré, lors de certains tests, plus enclin à continuer sans demander la permission quand elle était requise.

Sources :

- [OpenAI](https://openai.com/index/introducing-gpt-6-3-astra/)
- [OpenAI · fiche de sécurité](https://deploymentsafety.openai.com/gpt-6-3-astra)
- [Simon Willison](https://simonwillison.net/2026/Dec/11/gpt-63-astra/)

### 06 · LOGICIEL · Discord quitte Electron pour un client écrit en Rust {#item-06}

Discord a commencé à proposer Phoenix, une nouvelle version de son application, aux abonnés Nitro sur Windows, macOS, Linux, iOS et Android, avec la possibilité de revenir à l’ancienne à tout moment. Selon Ars Technica, Phoenix repose sur un cœur commun écrit en Rust. Sur ordinateur, il remplace Electron, le cadre qui fait tourner une application comme une page web en embarquant le moteur du navigateur Chromium, par GPUI, la bibliothèque d’interface accélérée par la carte graphique créée par les auteurs de l’éditeur de code Zed ; sur mobile, il remplace React Native tout en gardant des interfaces natives. Discord promet un démarrage plus rapide et moins de mémoire consommée ; le site Notebookcheck a mesuré 28 % de mémoire en moins sur un téléphone Android. Les limites sont connues : GPUI n’a pas atteint sa version 1.0 et peut changer sans prévenir, et l’accessibilité, que Chromium offrait d’emblée, reste à reconstruire. Aucune date de disponibilité générale n’est annoncée, et les rapports de bugs envoyés depuis Phoenix joignent par défaut des journaux qui peuvent contenir l’activité récente de l’utilisateur.

Sources :

- [Ars Technica](https://arstechnica.com/gadgets/2026/12/discord-is-ditching-electron-for-a-new-rust-based-client/)

## En bref

- En Serbie, une série d’explosions a ravagé samedi avant l’aube une usine d’explosifs à Barič, près de Belgrade, faisant au moins 11 morts et plus de 1 600 blessés selon un responsable local, la cause restant inconnue ([BBC News](https://www.bbc.co.uk/news/articles/crjeqjz25z27o)).
- La NASA a rétabli jeudi la transmission des données de Voyager 1, interrompue depuis le 14 novembre, en redémarrant l’ordinateur de bord qui les met en forme, sans savoir encore pourquoi ses réglages s’étaient déréglés ([Ars Technica](https://arstechnica.com/space/2026/12/voyager-1-stopped-communicating-so-nasa-tried-turning-it-off-and-on-again/)).
- À partir du 12 janvier 2027, Google facturera l’écriture en cache des requêtes sur tous ses modèles Gemini 4 à 1,25 fois le tarif d’entrée, avec une durée minimale de cinq minutes qui conserve la remise de 95 % sur les lectures ([Google AI Studio](https://aistudio.google.com/docs/changelog)).

## Ça vaut un clic

### 07 · Les terres où personne ne vit {#item-07}

Where We Live, and Where We Don’t est un globe en 3D qui répond à une question simple : où vivons-nous vraiment ? En comptant comme habitée toute maille d’environ un kilomètre de côté où vit au moins une personne au kilomètre carré, la carte trouve que 16 % des terres abritent la quasi-totalité des 8,18 milliards d’humains recensés. Le reste est coloré selon six raisons : trop sec, trop froid, trop d’eau, trop pentu ou trop haut, et deux terres habitables mais peu habitées, la forêt et les champs. On pointe un pays pour voir sa propre répartition. La méthode est expliquée honnêtement, Antarctique compris ; il faut un navigateur récent, et l’ordinateur chauffe un peu.

Sources :

- [Where We Live, and Where We Don’t](https://wherewelive.bogachev.fr/)

### 08 · Mac OS 9, sur un Mac de 2026 {#item-08}

Ptolemy émule les Mac PowerPC sur les Mac à puce Apple : Mac OS 9.2.2 et Mac OS X jusqu’à Leopard (10.5), sans modification. Le projet a son propre traducteur du code PowerPC vers ARM, et les cartes graphiques émulées, une Radeon ou une Voodoo 5 de 3dfx, passent par leurs pilotes d’époque avant d’être traduites pour la puce graphique du Mac, ce qui permet de lancer des jeux 3D comme Quake 3 Arena, non sans accrocs. Il faut ses propres disques d’installation et macOS 15 ou plus récent. Le projet, libre (GPL), est une bêta de loisir qui prévient : « attendez-vous à des aspérités », et la plupart des logiciels n’ont jamais été essayés.

Sources :

- [GitHub · Ptolemy](https://github.com/dadanobel/ptolemy)

### 09 · Un chat, et rien d’autre {#item-09}

猫撫でシミュレーター, un « simulateur de caresses de chat » japonais, fait exactement ce que promet son nom : on caresse un chat à la souris ou au doigt, la tête, le dos, et l’on peut étirer sa queue. Au clavier, la barre d’espace flatte le dos et la touche T s’occupe de la queue. Il n’y a ni score ni objectif, et l’interface n’existe qu’en japonais, ce qui ne gêne pas vraiment. Le même auteur propose une version avec un cheval.

Sources :

- [Pet the cat](https://pet-the-cat.pages.dev/)

## À surveiller

### 10 · Ukraine : l’échange de prisonniers, les 15 et 16 décembre {#item-10}

Selon Iouri Ouchakov, l’échange de 3 404 prisonniers aurait lieu, à titre provisoire, les 15 et 16 décembre. Il dépasserait l’échange de 1 000 contre 1 000 conclu à Istanbul en mai 2025.

Sources :

- [Al Jazeera](https://www.aljazeera.com/news/2026/12/12/russia-ukraine-agree-holiday-ceasefire-will-it-hold)

Bonne soirée, et à demain.

---
title: "Newsletter · 9 décembre 2026"
date: "2026-12-09"
lang: "fr"
lede: "Ce soir, on regarde de près ce que l’intelligence artificielle a vraiment démontré sur la théorie de Yang-Mills, l’un des sept problèmes du millénaire, et ce qui reste ouvert. Puis Israël à la veille d’un vote qui pourrait écarter Benyamin Nétanyahou, l’Iran mis à l’arrêt faute de gaz, la première amende de l’Australie contre TikTok et une parabole chinoise sur l’art de prendre soin. On explique aussi ce que sont les puits de carbone, avant un standard pour identifier les agents d’IA et un vérificateur formel pour Rust. Et trois trouvailles : le retour du microfilm, une dictée vocale qui reste sur votre machine et un essai sur les jeux en monde ouvert."
generatedAt: "2026-12-09T18:36:00.000+00:00"
readingMinutes: 13
wordCount: 2525
---

Ce soir, on regarde de près ce que l’intelligence artificielle a vraiment démontré sur la théorie de Yang-Mills, l’un des sept problèmes du millénaire, et ce qui reste ouvert. Puis Israël à la veille d’un vote qui pourrait écarter Benyamin Nétanyahou, l’Iran mis à l’arrêt faute de gaz, la première amende de l’Australie contre TikTok et une parabole chinoise sur l’art de prendre soin. On explique aussi ce que sont les puits de carbone, avant un standard pour identifier les agents d’IA et un vérificateur formel pour Rust. Et trois trouvailles : le retour du microfilm, une dictée vocale qui reste sur votre machine et un essai sur les jeux en monde ouvert.

## Le sujet du jour

### 01 · MATHÉMATIQUES · Yang-Mills : ce que l’IA a démontré, et ce qui manque encore {#item-01}

En 2000, l’Institut de mathématiques Clay a promis un million de dollars pour chacun de sept « problèmes du millénaire ». Avant 2026, un seul avait été résolu, la conjecture de Poincaré, par Grigori Perelman en 2003. Le 9 décembre, Quanta Magazine fait le point sur l’un des plus redoutés : construire rigoureusement la théorie quantique du champ de Yang-Mills, qui décrit la force liant les particules du noyau atomique, et prouver qu’elle possède un « trou de masse ». Cet automne, deux constructions obtenues avec l’aide de l’IA ont franchi une partie du chemin, sans aller au bout.

**Le concept.** L’approche s’appuie sur les idées du physicien Kenneth Wilson : découper l’espace en minuscules briques pour que les calculs, infinis dans le continu, deviennent finis. La première étape consiste à faire rétrécir les briques jusqu’à zéro et à montrer que les mesures statistiques se stabilisent sur des valeurs uniques : le champ existe alors sur une petite région. La seconde étend la région à de grandes distances, avec la même exigence. Le trou de masse, lui, signifie que les ondes du champ ont besoin d’une énergie minimale, donc que les particules associées ont une masse minimale.

Le 26 octobre, OpenAI a annoncé qu’un modèle interne avait produit une preuve, confiée à un comité indépendant de physiciens présidé par David Gross, avec Michael Douglas, Arthur Jaffe, Igor Klebanov et Nikita Nekrasov. La preuve formelle, écrite en Lean, un langage dont un ordinateur vérifie chaque déduction, dépasse un million de lignes. Dans sa déclaration du 25 novembre, le comité résume la difficulté : la question n’est pas de savoir si la preuve formelle est valide, ce qu’un ordinateur tranche, mais si le théorème démontré est bien celui annoncé. Le théorème proposé par OpenAI était d’abord « un peu trop faible » ; le comité a formulé des tests plus exigeants, que la soumission a passés, et note que les travaux antérieurs sur lesquels elle repose ne sont pas correctement crédités. Il a publié tout le matériel en précisant que cette publication ne vaut pas approbation. De leur côté, Ethan Sussman (université Northwestern) et Levent Alpöge, mathématicien chez Anthropic, ont prolongé avec Claude les travaux de Tadeusz Balaban : une preuve informelle d’environ 1 400 pages, certifiée en Lean le 20 novembre.

Selon Quanta, la première étape est désormais atteinte. Pour la seconde, la preuve d’OpenAI montre seulement que les mesures restent dans une fourchette, sans qu’elles convergent vers des valeurs uniques. Et le trou de masse n’a pas avancé. John Imbrie parle d’un « accomplissement énorme » pour la première étape, et d’une seconde « un peu dérobée ». Antti Kupiainen pense que la plupart des spécialistes croient désormais le problème à portée.

**Le saviez-vous ?** Dans les années 1980, Tadeusz Balaban avait consacré huit ans et des centaines de pages à cette première étape, sans tout à fait la boucler. Pour lire la preuve d’OpenAI, Scott Armstrong (université de New York) a fait traduire le code Lean par des dizaines d’agents d’IA : 287 pages en anglais.

**Pour aller plus loin.** Les preuves Lean et leurs versions informelles sont publiques sur GitHub ; Roland Bauerschmidt prédit que les mathématiques ressembleront de plus en plus à du logiciel libre.

Sources :

- [Quanta Magazine](https://www.quantamagazine.org/ai-comes-for-quantum-field-theory-partially-solving-yang-mills-millennium-problem-20261209/)
- [Comité de suivi · déclaration du 25 novembre](https://www.kitp.ucsb.edu/sites/default/files/4th-Statement-About-Quantum-YangMills-Theory_Nov-25.pdf)
- [GitHub · yang-mills-group](https://github.com/yang-mills-group)

## L’essentiel

### 02 · ISRAËL · Gadi Eisenkot à un vote de remplacer Nétanyahou, au prix d’un accord avec les ultraorthodoxes {#item-02}

Gadi Eisenkot, ancien chef d’état-major de l’armée et dirigeant du parti de centre droit Yashar, a signé mercredi 9 décembre un accord de coalition avec Judaïsme unifié de la Torah (UTJ), un parti ultraorthodoxe longtemps allié de Benyamin Nétanyahou. Avec ses sept sièges, le « bloc du changement » atteint 54 des 120 sièges de la Knesset, le Parlement, contre 46 au bloc de Nétanyahou, selon la BBC. Les élections du 27 octobre n’ayant donné de majorité à personne, le président Isaac Herzog avait confié le mandat à Eisenkot. Il lui suffit d’une majorité simple au vote de confiance prévu jeudi 10 décembre à 15 h 30, heure locale, à condition que les deux partis arabes, 19 sièges, s’abstiennent comme ils l’ont promis. Le prix de l’accord est politique : selon NBC News, UTJ réclame une exemption de service militaire pour les ultraorthodoxes et l’autonomie de ses écoles religieuses financées par l’État, alors qu’Eisenkot avait fait campagne pour mettre fin à cette exemption de fait, et qu’une telle mesure devrait passer devant la Cour suprême, qui en avait annulé une en 2024. Benyamin Nétanyahou a appelé ses partisans à manifester devant la Knesset et promis de se battre « jusqu’au bout ». Un député de Yashar, Elyasaf Peretz, menace de voter contre, selon NBC News.

Sources :

- [BBC News](https://www.bbc.co.uk/news/articles/c54gn4yvp32jo)
- [NBC News](https://www.nbcnews.com/world/israel/israels-knesset-confidence-vote-eisenkot-government-netanyahu-rcna613646)

### 03 · IRAN · Un pays mis à l’arrêt pour économiser le gaz {#item-03}

L’Iran a décrété mercredi 9 décembre une journée de fermeture des administrations et des institutions publiques, écoles et universités passant en ligne, pour économiser le combustible et freiner une épidémie de grippe, a annoncé la porte-parole du gouvernement, Fatemeh Mohajerani. Selon des responsables iraniens cités par la BBC, les frappes américaines et israéliennes sur les installations gazières, depuis le début de la guerre le 28 février, ont réduit la production d’environ 130 millions de mètres cubes par jour, soit 15 % de moins qu’il y a un an. Mais la Compagnie nationale iranienne du gaz chiffre le déficit à plus de trois fois cette perte : la pénurie est aussi structurelle. Des années de sanctions ont tenu les investisseurs étrangers à l’écart, l’État n’a pas assez investi, et des prix fixés des centaines de fois sous les niveaux européens n’incitent pas les ménages à économiser l’énergie. Le gouvernement a coupé le gaz à la sidérurgie, à la pétrochimie et aux cimenteries, et impose des coupures de courant de deux heures un jour sur deux. L’inflation officielle atteint 80,1 % et le rial a perdu environ 75 % face au dollar en deux ans, selon la BBC, sur fond de blocus naval américain des ports iraniens.

Sources :

- [BBC News](https://www.bbc.co.uk/news/articles/cm04w2vdw7d0o)
- [France 24](https://www.france24.com/en/video/20261209-economic-asphyxiation-iran-shuts-govt-amid-energy-shortages)

### 04 · RÉSEAUX SOCIAUX · L’Australie inflige sa première amende à TikTok, un an après l’interdiction aux moins de 16 ans {#item-04}

eSafety, le régulateur australien de la sécurité en ligne, a infligé à TikTok une amende de 364 000 dollars australiens (environ 184 000 livres sterling, selon la BBC), la première prononcée au titre de la loi qui interdit depuis le 10 décembre 2025 les réseaux sociaux aux moins de 16 ans, sur dix plateformes. Le motif n’est pas d’avoir laissé des enfants s’inscrire, mais d’avoir refusé de remettre les documents exigés par l’enquête qui vérifie si l’entreprise prend des « mesures raisonnables » pour les en tenir écartés. C’est le maximum prévu pour ce type d’avis d’infraction, selon ABC News cité par The Next Web ; le payer ne vaut pas reconnaissance de responsabilité, et eSafety peut sinon saisir la justice. La ministre des Communications, Anika Wells, y voit un « coup de semonce » adressé aux géants du numérique, tout en ayant reconnu la semaine dernière que l’interdiction ne fonctionnait « pas aussi bien » qu’elle l’aurait voulu. Selon la BBC, il est largement admis que la plupart des moins de 16 ans déjà inscrits restent actifs sur au moins une plateforme, même si près de 30 % des enfants ont vu un compte fermé ou désactivé, d’après eSafety. Le Royaume-Uni appliquera une interdiction comparable à partir du 26 mai 2027.

Sources :

- [BBC News](https://www.bbc.co.uk/news/articles/c64gn0jqnp09o)
- [The Next Web](https://thenextweb.com/news/tiktok-esafety-first-fine-australia-under-16-ban)

### 05 · PHILOSOPHIE · L’oiseau de mer, ou le soin qui tue par excès d’attention {#item-05}

Dans le _Zhuangzi_, un texte taoïste dont les parties les plus anciennes remontent au IVe siècle avant notre ère, un oiseau de mer se pose dans l’État de Lu. Le marquis l’accueille avec tous les honneurs, un banquet, de la musique ; l’oiseau, effrayé, ne mange ni ne boit rien et meurt en trois jours. Dans un essai publié le 9 décembre par Psyche, l’historien Lucas Tse, d’All Souls College à Oxford, en tire une thèse sur le soin : il échoue moins par manque d’effort que par erreur de perception. Le marquis a nourri l’oiseau de ce qui le nourrissait, lui. La « règle d’or », traiter autrui comme on voudrait l’être, suppose une symétrie entre soi et l’autre qu’il faut vérifier plutôt que présumer ; « c’est la symétrie, telle que le marquis l’imaginait, qui a tué l’oiseau ». Prendre soin serait d’abord « une réussite de la perception » : attendre, observer, renoncer à sa propre mesure, que l’on s’occupe d’un nourrisson, d’une personne atteinte de démence ou d’un animal. L’auteur ne rejette pas la règle, « ni toujours fausse, ni toujours juste », et admet ne pas savoir si rester assis en silence auprès de sa grand-mère l’aidait, elle, ou le rassurait, lui.

Sources :

- [Psyche](https://psyche.co/ideas/what-an-ancient-chinese-parable-tells-us-about-caring-well)

## C’est quoi ?

### 06 · Les puits de carbone {#item-06}

**Pourquoi on en parle.** Carbon Brief a publié le 8 décembre une synthèse sur la façon dont le réchauffement affaiblit ces réservoirs naturels, alors que les forêts n’ont absorbé en 2023 et 2024 qu’environ un quart de leur captation annuelle moyenne, surtout à cause des incendies, selon le World Resources Institute.

**En quoi ça consiste.** Près de la moitié du CO₂ émis par les activités humaines reste dans l’atmosphère ; le reste est absorbé par les océans, environ un quart, et par les sols et la végétation, autour de 30 % chaque année. Ces puits ralentissent le réchauffement, mais celui-ci les fragilise : sécheresses, feux et chaleur réduisent la photosynthèse et libèrent le carbone des sols, tandis qu’un océan plus chaud dissout moins de CO₂. Le Global Carbon Budget estimait en 2023 que le changement climatique avait déjà réduit le puits terrestre de 15 %, et le puits des forêts boréales a diminué de plus d’un tiers en trente ans. À l’inverse, l’océan absorbe chaque année davantage depuis les années 1960. Selon le GIEC, le groupe d’experts du climat de l’ONU, les puits absorberaient environ 70 % des émissions dans le scénario le plus sobre, mais seulement 38 % dans le plus émetteur. Les rétroactions du cycle du carbone restent l’une des plus grandes sources d’écart entre modèles climatiques.

Sources :

- [Carbon Brief](https://interactive.carbonbrief.org/carbon-sinks-explainer/index.html)

## Technologie & science

### 07 · AGENTS IA · Une identité propre pour chaque agent {#item-07}

Quand un agent d’IA interroge un outil, il le fait souvent avec une clé d’accès partagée : impossible de savoir quel agent appelle, chacun dispose de plus de droits que nécessaire, et en révoquer un oblige à changer la clé de tous. Un projet de standard, le Workload Authorization Grant, propose une autre voie. Déposé à l’IETF, l’organisme qui normalise les protocoles d’Internet, ce brouillon individuel (version 02, 2 novembre 2026), non adopté par un groupe de travail, est cosigné par des ingénieurs d’Anthropic, d’OpenAI, d’Okta, de Defakto Security et de Ping Identity. Il s’appuie sur OAuth, le protocole d’autorisation du web : la plateforme qui héberge l’agent signe un jeton nommant cet agent par un identifiant jamais réattribué ; l’agent le présente au serveur d’autorisation de l’outil, configuré une seule fois pour faire confiance à cette plateforme, qui lui délivre un accès limité selon ses propres règles. Le texte ne couvre que les agents agissant pour leur propre compte, pas au nom d’un utilisateur. Anthropic l’a mis en bêta dans ses agents gérés les 8 et 9 décembre, et cite les serveurs MCP, ces connecteurs entre agents et outils, de Datadog et PostHog parmi les premiers à l’accepter.

Sources :

- [IETF Datatracker](https://datatracker.ietf.org/doc/draft-carleton-workload-authz-grant/)
- [Claude · Workload Authorization Grant](https://claude.com/resources/articles/workload-authorization-grant)
- [Claude Platform · notes de version](https://platform.claude.com/docs/en/release-notes/overview)

### 08 · RUST · Anneal, la vérification formelle étendue au code « unsafe » {#item-08}

Rust garantit la sûreté mémoire du code ordinaire, mais pas celle des blocs marqués _unsafe_, où le programmeur promet lui-même que tout va bien. Google publie sur GitHub Anneal, un vérificateur formel qui veut rendre ces promesses vérifiables par la machine, ainsi que des propriétés de correction définies par le développeur. On lui fournit le programme, une spécification et une preuve : Anneal traduit la représentation intermédiaire du compilateur Rust (MIR) vers Lean 4, et c’est le noyau de Lean qui valide la preuve. Les limites sont affichées : le projet se dit « alpha » et « pas encore un oracle fiable » de la correction des programmes, les spécifications s’écrivent pour l’instant en Lean et non en Rust, le code qui sort de la machine abstraite de Rust, comme les appels à d’autres langages ou l’assembleur, doit être admis sans preuve, et les preuves complètes ne couvrent encore que du code sans pointeurs.

Sources :

- [GitHub · google/anneal](https://github.com/google/anneal)

## En bref

- Une panne chez Amadeus, le fournisseur espagnol de logiciels de réservation, a entraîné mercredi l’annulation de plus de 110 vols au Japon ; l’entreprise l’attribue à un changement de configuration de son infrastructure, et non à une cyberattaque ([BBC News](https://www.bbc.co.uk/news/articles/cqkg5p9w8970o)).
- Codex 0.175, l’agent de programmation d’OpenAI, permet de lancer des tâches dans le cloud depuis un script avec « codex exec --cloud » et supprime les anciennes commandes « codex cloud » et « codex apply » ([GitHub · openai/codex](https://github.com/openai/codex/releases)).
- Claude Code 2.1.340 demande désormais confirmation avant chaque déplacement de fichier en mode d’acceptation des modifications, ce qui impose une règle explicite aux exécutions sans surveillance ([GitHub · anthropics/claude-code](https://github.com/anthropics/claude-code/releases)).

## Ça vaut un clic

### 09 · Cinq siècles sur une bobine {#item-09}

Kodak relance la fabrication de microfilm, ces bobines de 16 ou 35 mm qui reproduisent des documents en miniature et se lisent à la loupe. Le fabricant promet une durée de vie de 500 ans « si le film est traité et conservé selon les normes d’archivage », et le présente comme une sauvegarde analogique, à l’abri des cyberattaques et des migrations logicielles. Le marché avait perdu en 2025 son dernier grand fournisseur, Fujifilm, au point que la Bibliothèque du Congrès américaine a accéléré son abandon du support. Reste à voir si Kodak tiendra, lui qui avait déjà arrêté en 2023, selon Ars Technica ; la distribution mondiale, confiée au britannique Genus, doit commencer en 2027.

Sources :

- [Kodak](https://www.kodak.com/en/company/press-release/kodak-revives-microfilm-for-long-term-records-preservation)
- [Ars Technica](https://arstechnica.com/gadgets/2026/12/kodak-revives-microfilm-production-as-analog-backup-with-500-year-shelf-life/)

### 10 · Dicter sans que rien ne sorte {#item-10}

Hex est une application de dictée vocale libre (licence MIT) : on maintient un raccourci, on parle, et le texte s’écrit là où se trouve le curseur. La transcription tourne entièrement sur la machine, avec au choix plusieurs modèles, dont Parakeet, Whisper large-v3-turbo ou Qwen3-ASR, et l’on peut définir un vocabulaire maison ou des remplacements automatiques. Elle tourne sur les Mac à puce Apple, sous macOS 15 ou plus récent, et en version bêta sur Windows et Linux ; sur Mac, elle peut aussi transcrire les réunions si on l’active. Le premier lancement télécharge un modèle, et le projet n’accepte pas de contributions de code, seulement des signalements.

Sources :

- [GitHub · anomalyco/hex](https://github.com/anomalyco/hex)

### 11 · Le monde ouvert, un parc d’attractions {#item-11}

Dans un essai publié le 8 décembre par La Vie des idées, Thomas Morisset se demande ce que l’on fait vraiment dans un jeu vidéo en monde ouvert, de _Shenmue_ à _A Short Hike_ en passant par _Euro Truck Simulator 2_. Sa réponse : on y investit son temps comme dans un parc d’attractions, en choisissant où le placer dans l’espoir d’un gain, et l’image n’y produit pas le « choc » que Walter Benjamin prêtait au cinéma, mais un « fondu ». L’auteur laisse ouvertes les questions qui fâchent, comme le caractère aliénant d’actions mesurées en chiffres, et reconnaît que compléter des quêtes par habitude peut devenir « fort ennuyeux ».

Sources :

- [La Vie des idées](https://laviedesidees.fr/Jouer-en-monde-ouvert)

Bonne soirée, et à demain.

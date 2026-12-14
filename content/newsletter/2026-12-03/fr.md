---
title: "Newsletter · 3 décembre 2026"
date: "2026-12-03"
lang: "fr"
lede: "Ce soir, on prend le temps de comprendre pourquoi l’agence de renseignement américaine et huit géants de la tech pressent tout le monde de changer de cryptographie, et ce que l’intelligence artificielle vient faire dans cette histoire. Puis un texte voté à l’Assemblée pour étudier des réparations de l’esclavage, une question d’anthropologue sur la façon dont les femmes dirigent, et un modèle de langage européen entièrement ouvert. Et trois trouvailles : un Magellan sans gloire, une grève vieille de plus de 3 000 ans et un graphique sur le retard des modèles ouverts."
generatedAt: "2026-12-03T18:34:00.000+00:00"
readingMinutes: 10
wordCount: 1899
---

Ce soir, on prend le temps de comprendre pourquoi l’agence de renseignement américaine et huit géants de la tech pressent tout le monde de changer de cryptographie, et ce que l’intelligence artificielle vient faire dans cette histoire. Puis un texte voté à l’Assemblée pour étudier des réparations de l’esclavage, une question d’anthropologue sur la façon dont les femmes dirigent, et un modèle de langage européen entièrement ouvert. Et trois trouvailles : un Magellan sans gloire, une grève vieille de plus de 3 000 ans et un graphique sur le retard des modèles ouverts.

## Le sujet du jour

### 01 · CRYPTOGRAPHIE · L’alerte « post-quantique » qui ne parle plus seulement de quantique {#item-01}

Mercredi 2 décembre, la NSA, l’agence américaine chargée du renseignement électronique et de la sécurité des systèmes de l’État, a demandé aux propriétaires, opérateurs et fournisseurs des systèmes de sécurité nationale d’accélérer leur passage à la cryptographie « post-quantique ». Une déclaration conjointe de la NSA, de la Cisa (l’agence fédérale de cybersécurité) et du bureau du directeur national de la cybersécurité ajoute, selon Cloudflare et la BBC, que des entreprises d’IA ont signalé des découvertes qui touchent la sécurité de certaines cryptographies en usage, sans menace « immédiate et généralisée ». Le même jour, Amazon, Anthropic, Apple, Cloudflare, Google, Microsoft, OpenAI et Oracle ont publié un texte commun appelant à adopter « dès que possible » les algorithmes post-quantiques normalisés par le NIST, l’institut américain des normes. Ni les agences ni les entreprises n’ont dit ce qui avait été découvert.

**Le concept.** Une grande partie de la sécurité sur Internet repose sur des problèmes mathématiques faciles dans un sens et extrêmement difficiles dans l’autre : multiplier deux grands nombres premiers est simple, retrouver ces facteurs à partir du produit ne l’est pas. C’est le principe de RSA et, sous une autre forme, de la cryptographie sur courbes elliptiques. En 1994, le mathématicien Peter Shor a montré qu’un ordinateur quantique suffisamment puissant résoudrait ces problèmes efficacement ; d’où la cryptographie post-quantique, fondée sur d’autres problèmes, notamment les « réseaux euclidiens » (lattices). Cette cryptographie sert à deux choses distinctes : chiffrer, pour garder un échange secret, et authentifier, par des signatures, pour prouver qu’un serveur ou une mise à jour logicielle est bien ce qu’il prétend être. La nouveauté de la semaine est l’hypothèse que l’IA, en aidant à trouver des raccourcis mathématiques, puisse affaiblir ces systèmes avant l’arrivée d’un ordinateur quantique, et même sur des machines ordinaires.

**Les dates clés**

- **1994** : Peter Shor publie l’algorithme quantique qui menace RSA et les courbes elliptiques.
- **2022** : Cloudflare active par défaut le chiffrement post-quantique entre les navigateurs et son réseau ; environ 73 % de ces connexions en bénéficient aujourd’hui, selon l’entreprise.
- **30 novembre 2026** : Anthropic annonce un résultat théorique contre certains réseaux structurés, ceux qui sous-tendent les normes ML-KEM et ML-DSA ; selon Decrypt, l’attaque exige un ordinateur quantique et ne fonctionne qu’à des tailles bien supérieures à celles utilisées en pratique.
- **2 décembre 2026** : avis de la NSA, déclaration conjointe des agences et texte des huit entreprises.
- **3 décembre 2026** : Cloudflare avance de 2029 à 2027 l’objectif d’être entièrement post-quantique, y compris pour l’authentification.

**Le saviez-vous ?** Ce qui inquiète n’est pas seulement le secret des messages. Avec la stratégie « collecter maintenant, déchiffrer plus tard », un adversaire peut enregistrer aujourd’hui des échanges chiffrés pour les lire le jour où il en aura les moyens ; d’où l’intérêt de migrer vite le chiffrement. Et si des signatures sur courbes elliptiques devenaient falsifiables, souligne le spécialiste de la sécurité Ryan Hurst, un attaquant pourrait se faire passer pour un serveur ou signer une fausse mise à jour sans attendre aucun ordinateur quantique.

Le désaccord porte sur le ton. Matthew Prince, patron de Cloudflare, dit avoir été informé de « quelque chose » de « sérieux » qu’il ne peut détailler et conseille de considérer comme concerné « tout ce qui utilise RSA ou les courbes elliptiques » ; Ciaran Martin, ancien directeur du NCSC, l’agence britannique de cybersécurité, a jugé son premier message « grotesquement irresponsable » et rappelé que le calendrier britannique, inchangé, prévoit des plans de migration d’ici 2028, les mises à niveau prioritaires d’ici 2031 et la transition complète d’ici 2035. Le cryptographe Filippo Valsorda lit dans l’avis de la NSA un signe que les courbes de 256 bits seraient affaiblies ; Ryan Hurst, plus prudent, estime que le texte public ne permet pas de trancher. Personne ne sait encore si le résultat d’Anthropic a déclenché l’alerte.

**Pour aller plus loin** : le billet de Ryan Hurst lit phrase par phrase l’avis de la NSA, du point de vue de ceux qui achètent du matériel prévu pour durer vingt ans.

Sources :

- [BBC News](https://www.bbc.co.uk/news/articles/cm9w9xrkqk5no)
- [The Conversation](https://theconversation.com/tech-companies-call-for-urgent-upgrade-to-advanced-encryption-how-worried-should-people-be-298278)
- [Anthropic · déclaration conjointe sur la cryptographie post-quantique](https://www.anthropic.com/news/joint-statement-post-quantum-cryptography)
- [Cloudflare · blog](https://blog.cloudflare.com/project-quantum-leap/)
- [Unmitigated Risk](https://unmitigatedrisk.com/2026/12/why-the-nsa-wants-you-to-hurry/)
- [Decrypt](https://decrypt.co/384360/anthropic-break-cryptography-why-nobody-panicking)

## L’essentiel

### 02 · ESCLAVAGE · L’Assemblée vote deux comités pour étudier des réparations, dont une restitution à Haïti {#item-02}

La proposition de loi du député écologiste de l’Essonne Steevy Gustave sur la traite et l’esclavage a été adoptée en première lecture jeudi 3 décembre, lors de la journée réservée au groupe écologiste, par 134 voix et 49 abstentions, sans aucun vote contre, rapporte franceinfo avec l’AFP. Le texte crée deux comités : l’un pour évaluer les préjudices résultant de la participation de la France à la traite et à l’esclavage et examiner les formes de réparation possibles ; l’autre pour étudier la restitution à Haïti des sommes que la France lui a imposées en 1825 en échange de la reconnaissance de son indépendance. Il ne crée aucun droit à indemnisation ni versement automatique. « Je ne demande ni humiliation, ni repentance, ni chèque automatique », a défendu l’élu, qui veut que la République « regarde en face les faits qu’elle a reconnus ». Le groupe macroniste a soutenu le texte ; LR et le RN se sont abstenus, Philippe Gosselin (LR) estimant que « reconnaître une responsabilité historique n’est pas nécessairement reconnaître une dette financière ». D’autres groupes ont émis des réserves sur ses conséquences juridiques et financières. Le Sénat doit encore l’examiner.

Sources :

- [franceinfo](https://www.franceinfo.fr/politique/une-proposition-de-loi-sur-les-reparations-de-la-traite-et-de-l-esclavage-adoptee-a-l-assemblee-nationale_8312781.html)

### 03 · ANTHROPOLOGIE · Diriger par la force ou par le prestige : ce que les femmes cheffes disent du pouvoir {#item-03}

Dans un long essai publié par Aeon, l’anthropologue évolutionniste Zachary Garfield, du Grinnell College, part d’un constat : début 2026, des femmes dirigeaient l’État ou le gouvernement dans 28 pays sur environ 195. Plutôt que d’y voir une question d’aptitude, il soutient que le pouvoir a été défini sur un modèle masculin. Il s’appuie sur une base de plus de 1 000 descriptions de dirigeants dans 59 sociétés non industrielles et sur un cadre proposé en 2001 par Joseph Henrich et Francisco Gil-White, qui distingue deux voies vers l’influence : la domination, par la contrainte et la peur, et le prestige, par la compétence reconnue et l’exemple. Même là où la politique est masculine et coercitive, les femmes y exercent une autorité réelle, souvent tardive, dans la santé, la médiation des conflits ou la gestion de la parenté, et fondée sur le prestige. Sa thèse : face à des crises où l’on ne peut pas punir les tricheurs, comme une pandémie ou le climat, l’adhésion doit être obtenue plutôt qu’imposée, et ces compétences deviennent stratégiques. Il cite une étude sur 177 pays selon laquelle la confiance comptait davantage que les capacités sanitaires pour limiter les infections au Covid-19. Il prend soin de dire que ces savoir-faire sont socialement acquis et non biologiques ; on peut pourtant lui objecter que parler de styles « féminins » risque de reconduire les stéréotypes qu’il combat.

Sources :

- [Aeon](https://aeon.co/essays/why-dont-voters-elect-women-women-do-lead-and-lead-well)

## Technologie & science

### 04 · IA · Prelude 9B, premier modèle du consortium européen OpenEuroLLM, ouvert de bout en bout {#item-04}

Le consortium OpenEuroLLM, cofinancé par l’Union européenne, a publié Prelude 9B, un modèle de langage de 9 milliards de paramètres. Il est ouvert au sens fort : outre le modèle, ses points de sauvegarde intermédiaires, ses données d’entraînement, son code, sa configuration et ses journaux d’entraînement sont publiés sous licence Apache 2.0, ce qui permet de vérifier et de reproduire ce qui a été fait, au-delà du simple téléchargement des « poids ». Il a été entraîné sur environ 10 000 milliards de jetons (des fragments de mots) avec 1 024 cartes graphiques du supercalculateur européen Leonardo, hébergé par le Cineca en Italie, et couvre 35 langues, même si 80 % des données restent de l’anglais, des mathématiques et du code. Selon le consortium, il figure parmi les meilleurs modèles ouverts évalués sur des tests multilingues. Limite importante, soulignée par ses auteurs : c’est un modèle de base, qui prédit la suite d’un texte sans avoir été réglé pour converser ni filtré pour la sécurité ; une version conversationnelle est annoncée dans les prochaines semaines. C’est donc d’abord un socle pour la recherche, et une démonstration qu’un modèle européen transparent est possible.

Sources :

- [OpenEuroLLM](https://openeurollm.eu/blog/prelude-announcement)

## En bref

- Avec une température moyenne de 15 °C contre 14,5 °C en 2022, 2026 sera l’année la plus chaude jamais enregistrée en France, selon le bilan provisoire de Météo-France, qui note aussi le deuxième été le plus sec depuis 1962 ([franceinfo](https://www.franceinfo.fr/environnement/crise-climatique/temperature-inedite-secheresse-extreme-incendies-generalises-meteo-france-dresse-le-bilan-climatique-de-l-annee-2026_8312478.html)).
- Les députés ont adopté à l’unanimité, en deuxième lecture et contre l’avis du gouvernement, un texte qui fait peser sur l’assureur la preuve que les fissures d’une maison ne viennent pas du retrait-gonflement des argiles, un risque auquel 12 millions de maisons sont exposées selon le gouvernement ([franceinfo](https://www.franceinfo.fr/environnement/evenements-meteorologiques-extremes/secheresse/les-deputes-adoptent-a-l-unanimite-un-texte-pour-mieux-indemniser-les-degats-causes-par-la-secheresse_8313195.html)).
- Le Parti travailliste norvégien n’a pas reconduit Jørgen Watne Frydnes à la présidence du comité Nobel de la paix, une première en 125 ans, ce qui fait craindre pour l’indépendance du comité ([BBC News](https://www.bbc.co.uk/news/articles/cw987n7qrqnyo)).
- Le plan de voirie 2027-2031 de New York prévoit cinq « quartiers à faible trafic » par an, inspirés des 113 de Londres, et les premières zones à priorité piétonne ([Dezeen](https://www.dezeen.com/2026/12/03/nyc-low-traffic-streets-plan/)).
- Mastodon, le réseau social décentralisé, sort en version 5.0, avec une interface remaniée et des outils de modération regroupés sur une seule page ([LWN.net](https://lwn.net/Articles/1111126/)).

## Ça vaut un clic

### 05 · Magellan, sans la gloire {#item-05}

Le cinéaste philippin Lav Diaz raconte Magellan, joué par Gael García Bernal, en caméra fixe, sans musique et presque sans dialogues : des plans composés comme des tableaux de la Renaissance, aucune bataille, seulement leurs lendemains. Selon l’historien qui en fait la critique pour The Conversation, le film est à la fois anticolonial et antinationaliste : il dépeint un navigateur vaniteux et cupide, et va jusqu’à traiter Lapulapu, héros national philippin, comme une légende, ce qui a fait grincer des dents aux Philippines. Le critique lui reproche aussi de reprendre le cliché des épidémies décimant les populations locales, qui ne correspond pas à ce qu’ont vécu les Philippines. Un film long et exigeant, pour qui aime le cinéma qui prend son temps.

Sources :

- [The Conversation](https://theconversation.com/magellan-is-a-meditative-masterpiece-that-reinterprets-a-history-of-resistance-in-the-philippines-297781)

### 06 · « Nous avons faim ! », sous Ramsès III {#item-06}

À Deir el-Médineh, près de l’actuelle Louxor, vivaient les artisans qui creusaient et décoraient les tombes de la vallée des Rois, payés en céréales par l’État. En l’an 29 du règne de Ramsès III, au XIIe siècle avant notre ère, privés de rations, ils ont quitté le chantier pour aller réclamer leur grain aux temples, qui servaient aussi d’entrepôts, puis exigé que leurs plaintes remontent au vizir et au pharaon. Le papyrus dit de la Grève, conservé à Turin, consigne l’épisode, l’un des plus anciens conflits du travail documentés. Une lecture courte qui rend des visages aux bâtisseurs des monuments.

Sources :

- [The Conversation](https://theconversation.com/egypte-ancienne-il-y-a-plus-de-3-000-ans-les-ouvriers-des-tombes-des-pharaons-se-mettaient-en-greve-297252)

### 07 · Combien de mois de retard pour les modèles ouverts ? {#item-07}

Le chercheur Sebastian Raschka a mesuré, pour chaque grand modèle aux poids ouverts, combien de jours s’étaient écoulés depuis qu’un modèle fermé public avait atteint le même score sur un indice d’Artificial Analysis. Le chinois Kimi K3.1 Pro avait 64 jours de retard à sa sortie le 4 novembre ; l’américain Amazon Ergo en avait 175 à la sienne, le 1er décembre. Les leaders ouverts chinois et américains seraient donc à environ trois mois d’écart. Un seul indice et des modèles privés non publiés échappent à la mesure, comme il le précise, mais le graphique est éclairant.

Sources :

- [Sebastian Raschka](https://sebastianraschka.com/blog/2026/how-far-behind-are-open-weight-models.html)

Bonne soirée, et à demain.

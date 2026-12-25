---
title: "Newsletter · 25 décembre 2026"
date: "2026-12-25"
lang: "fr"
lede: "Ce soir, on raconte comment une porte dérobée a passé un an cachée dans anacron, un petit outil présent sur de nombreuses machines Linux, avant d’être repérée la veille de Noël. Puis la Finlande, qui a très probablement abattu un missile de croisière russe, et la loi américaine sur les puces qui fait monter le ton à Pékin. Une idée à méditer : ce que les skateurs voient dans une ville. Côté technique, le bouton « Tout refuser » mis à l’épreuve et le Ruby de Noël, avant deux trouvailles : un client de synchronisation libre et un éditeur de pixel art."
generatedAt: "2026-12-25T18:38:00.000+00:00"
readingMinutes: 10
wordCount: 1948
---

Ce soir, on raconte comment une porte dérobée a passé un an cachée dans anacron, un petit outil présent sur de nombreuses machines Linux, avant d’être repérée la veille de Noël. Puis la Finlande, qui a très probablement abattu un missile de croisière russe, et la loi américaine sur les puces qui fait monter le ton à Pékin. Une idée à méditer : ce que les skateurs voient dans une ville. Côté technique, le bouton « Tout refuser » mis à l’épreuve et le Ruby de Noël, avant deux trouvailles : un client de synchronisation libre et un éditeur de pixel art.

## Le sujet du jour

### 01 · LOGICIEL LIBRE · Une porte dérobée dans anacron, cachée dans un message d’erreur {#item-01}

Jeudi 24 décembre, une équipe de sécurité de Google a révélé sur oss-security, la liste où les distributions Linux échangent sur leurs failles, avoir découvert une porte dérobée dans anacron lors d’un audit des paquets Debian. Anacron lance les tâches planifiées (sauvegardes, nettoyages) qu’une machine éteinte aurait manquées ; il tourne avec les droits de l’administrateur, root. Les versions 2.3-46 à 2.3-53 du paquet Debian sont touchées. Le code avait été ajouté en décembre 2025, présenté comme la correction d’un bug signalé par la personne même qui proposait le changement : une nouvelle fonction censée vérifier l’empreinte des fichiers d’anacron.

**Le concept** La ruse tient dans un message d’erreur. Parmi les textes affichés quand une ligne de configuration est invalide se trouve une chaîne qui ressemble à une empreinte d’exemple ; elle contient en réalité, encodée, l’empreinte SHA-256 d’une charge précise. Si un fichier nommé /tmp/anacron- suivi de sept caractères existe, pèse exactement 4 Ko et correspond à cette empreinte, anacron exécute son contenu comme une commande d’envoi de courrier, donc avec les droits root, tout en masquant cette tâche dans ses journaux. Les chercheurs ont vérifié le mécanisme en remplaçant l’empreinte par la leur. Ils ignorent ce que contenait la charge attendue et supposent un premier étage chargé d’en installer d’autres. Pour s’en servir, il faut déjà pouvoir écrire ce fichier sur la machine : c’est une élévation de privilèges, pas une porte d’entrée à distance, comme l’ont relevé des participants de la liste.

L’équipe de Google dit avoir prévenu Debian le 23 décembre. Le lendemain, Debian a retiré le code et publié la version 2.3-53.1, désormais dans testing selon le suivi des paquets. Toujours selon ce suivi, la version stable distribue anacron 2.3-43, hors de la plage touchée : le problème concernait surtout testing et unstable, les branches de développement, et les systèmes qui les suivent. Selon un message sur la liste, Ubuntu 26.04 LTS, la version à support long, et les versions antérieures ne sont pas concernées. Reste la question de l’auteur. Le chercheur en sécurité Michal Zalewski avance l’hypothèse d’un acteur patient, « probablement du renseignement », et s’étonne qu’un ajout aussi incongru ait été accepté ; il se demande si le compte du mainteneur n’a pas été compromis. Rien ne permet encore de trancher. L’ingénieur Florian Weimer rappelle un contexte : la dernière version officielle d’anacron date de 2000, et ce type d’outil, abandonné par ses auteurs, survit grâce aux distributions. C’est cette maintenance discrète, assurée par peu de mains, qui offre la prise.

**Les dates clés**

- **2000** : sortie d’anacron 2.3, sa dernière version officielle.
- **Mars 2024** : découverte d’une porte dérobée dans la bibliothèque de compression xz, introduite en amont, dans les versions publiées par le projet lui-même.
- **Décembre 2025** : le code piégé entre dans le paquet Debian.
- **24 décembre 2026** : révélation publique et retrait du code.

**Pour aller plus loin** Le [signalement de 2024 sur xz](https://www.openwall.com/lists/oss-security/2024/03/29/4), pour comparer deux attaques de la même famille.

Sources :

- [oss-security · signalement de Google Security](https://www.openwall.com/lists/oss-security/2026/12/24/12)
- [oss-security · réponse de l’équipe de sécurité Debian](https://www.openwall.com/lists/oss-security/2026/12/24/20)
- [oss-security · Michal Zalewski](https://www.openwall.com/lists/oss-security/2026/12/24/22)
- [oss-security · état d’Ubuntu](https://www.openwall.com/lists/oss-security/2026/12/25/1)
- [oss-security · Florian Weimer](https://www.openwall.com/lists/oss-security/2026/12/25/6)
- [Debian · suivi du paquet anacron](https://tracker.debian.org/pkg/anacron)
- [LWN](https://lwn.net/Articles/1116500/)
- [oss-security · signalement xz (2024)](https://www.openwall.com/lists/oss-security/2024/03/29/4)

## L’essentiel

### 02 · FINLANDE · Un missile russe probablement abattu au-dessus de la Finlande {#item-02}

Mercredi 23 décembre, un objet volant a franchi la frontière orientale de la Finlande à 11 h 18 ; des chasseurs F/A-18 Hornet l’ont suivi puis abattu à 11 h 55 au-dessus d’une zone boisée, à une vingtaine de kilomètres de Pihtipudas, dans le centre du pays, selon la radio publique Yle. Personne n’a été blessé. Vendredi, le président Alexander Stubb a déclaré qu’il s’agissait « très probablement » d’un missile de croisière russe armé, lancé depuis un bombardier, un Kh-101, selon les agences AFP, AP et Reuters. Ce modèle vole bas pour échapper aux radars et peut porter une charge de 450 kg ; il est employé massivement contre les villes ukrainiennes. Selon les autorités finlandaises, les contrôleurs aériens de Saint-Pétersbourg avaient prévenu de son approche, et l’engin est resté environ 35 minutes dans l’espace aérien finlandais. Alexander Stubb dit que rien n’indique que la Finlande était visée et que le pays ne fait face à aucune menace militaire directe ; la ministre des Affaires étrangères, Elina Valtonen, a convoqué l’ambassadeur de Russie, et le Kremlin attend l’enquête avant de commenter. D’après le commandant de l’armée de l’air, ce serait le premier engagement contre une cible hostile sur le sol finlandais depuis la Seconde Guerre mondiale. La Finlande, membre de l’OTAN depuis 2023, partage 1 340 km de frontière avec la Russie.

Sources :

- [Yle](https://yle.fi/a/74-20263893)
- [Al Jazeera](https://www.aljazeera.com/news/2026/12/25/finland-says-it-likely-shot-down-an-armed-russian-cruise-missile)

### 03 · PUCES · La loi américaine sur les puces fragilise la trêve avec Pékin {#item-03}

Le Congrès américain a adopté cette semaine une loi qui durcit les exportations de puces : licences plus strictes, obligation de suivre où se trouvent les puces exportées, contrôles élargis sur les machines servant à les fabriquer. Donald Trump a déclaré jeudi soir qu’il la signerait. Dans une déclaration inhabituellement directe, le ministère chinois du Commerce affirme que le texte « interfère gravement avec la souveraineté d’autres pays » et provoquera, s’il entre en vigueur, « une perturbation et un chaos massifs » dans les chaînes d’approvisionnement ; la Chine promet des « contre-mesures résolues ». Donald Trump avait lui-même dit au Wall Street Journal que ces lois allaient « probablement provoquer une guerre commerciale à grande échelle, et pire », tout en soulignant que « beaucoup de détails dépendent du président ». La loi touche aussi les alliés : l’Union européenne et le Japon l’ont critiquée, le néerlandais ASML, qui fabrique les machines de gravure les plus avancées, prévient que ses équipements moins sophistiqués et sa maintenance pourraient être touchés, et la Chambre de commerce européenne en Chine redoute que ses membres soient pris entre les sanctions américaines et les représailles chinoises. Le tout survient quelques jours après la prolongation de six mois de la trêve commerciale sino-américaine, rapporte la BBC.

Sources :

- [BBC News](https://www.bbc.co.uk/news/articles/c9x22ny8pjpno)

### 04 · IDÉES · Voir la ville avec des yeux de skateur {#item-04}

Là où un passant voit une rambarde, un skateur voit une figure possible. Dans un essai pour le magazine Psyche, les philosophes Andrei Buckareff (Marist College) et Brian Glenney (Norwich University) partent de cette expérience, l’« œil du skateur », pour défendre une thèse sur la perception. Ils s’appuient sur la notion d’affordance du psychologue James J. Gibson : nous percevons dans l’environnement des possibilités d’action, pas seulement des formes. Ce que chacun juge praticable dépend de son corps, de son niveau, de son histoire ; pourtant, ces regards individuels se ressemblent, parce qu’ils s’acquièrent par une pratique commune et sociale. Les auteurs empruntent à la psychologue Cecilia Heyes l’idée de « gadget cognitif », une compétence culturelle bâtie sur des capacités générales, comme la lecture. Leur point le plus fort tient au risque : « Sans le risque, la compétence ne s’acquiert jamais et n’est jamais fiable. » C’est une thèse conceptuelle, nourrie d’exemples plus que d’expériences ; leur conclusion, selon laquelle toute pratique virtuelle n’est qu’une « imitation », reste une affirmation plus qu’une démonstration. L’essai offre une belle porte d’entrée vers la cognition incarnée, et une autre façon de regarder le mobilier urbain.

Sources :

- [Psyche](https://psyche.co/ideas/what-does-it-take-to-see-the-world-with-a-skaters-eye)

## Technologie & science

### 05 · VIE PRIVÉE · « Tout refuser » ne coupe pas toujours le pistage {#item-05}

En Europe, un site doit obtenir votre accord avant d’activer des traceurs non essentiels. OpenDingo, un service gratuit qui note la sécurité et la confidentialité des sites, a voulu vérifier que le bouton « Tout refuser » est respecté. Entre novembre et décembre, son robot a visité 40 215 sites depuis l’Union européenne. Parmi les 9 260 sites où le refus a bien été enregistré, 3 877, soit 41,9 %, ont continué à charger des traceurs connus après le clic. Le problème commence souvent avant : 49,5 % des sites testés chargeaient déjà un traceur avant tout choix, et 59,5 % des sites dotés d’un bandeau le faisaient pendant que celui-ci attendait une réponse. Après un refus, Google Analytics apparaît sur 14,9 % des sites concernés, Meta Pixel sur 8,2 % et Microsoft Clarity sur 6,6 %. Les sites en domaine européen font un peu mieux (34,3 % de pistage persistant) que ceux en .com (43,7 %). L’étude présente ces chiffres comme un minimum, puisqu’elle ne compte que les services les plus connus. Deux réserves : OpenDingo vend sa propre lecture du problème, et, comme le rappelle Les Numériques, voir un traceur se charger ne suffit pas à prouver une infraction au RGPD, le règlement européen sur les données personnelles.

Sources :

- [OpenDingo · étude](https://opendingo.com/research/2026-11-popular-websites)
- [Les Numériques](https://www.lesnumeriques.com/societe-numerique/refuser-tous-les-cookies-ne-suffit-plus-42-des-sites-continuent-de-vous-pister-avec-des-traceurs-n269882.html)

### 06 · PROGRAMMATION · Ruby 4.1, le cadeau de Noël des rubyistes {#item-06}

Comme chaque 25 décembre, le langage Ruby publie sa version annuelle. Ruby 4.1 met en avant trois chantiers. La mémoire d’abord : sur le banc d’essai railsbench, il consomme 96 Mo, 16 % de moins que Ruby 4.0. Le parallélisme ensuite : le ramasse-miettes fonctionne désormais séparément pour chaque Ractor, l’unité d’exécution parallèle de Ruby, et l’équipe annonce un test huit fois plus rapide avec 16 Ractors ; ceux-ci restent toutefois expérimentaux. Enfin, ZJIT, le nouveau compilateur à la volée, est déclaré prêt pour la production : plus rapide que son prédécesseur YJIT sur 30 tests sur 49, mais environ 3 % plus lent en moyenne sur les 16 plus proches d’applications réelles. Ruby gagne aussi la cryptographie post-quantique, conçue pour résister aux futurs ordinateurs quantiques, à condition d’utiliser la bibliothèque de chiffrement OpenSSL en version 3.5 ou plus : RubyGems crée désormais par défaut des clés de signature ML-DSA pour les gems. Quelques changements peuvent casser du code existant, comme les expressions régulières désormais figées, et certaines bibliothèques changent de statut ou quittent la distribution par défaut.

Sources :

- [Ruby · annonce de version](https://www.ruby-lang.org/en/news/2026/12/25/ruby-4-1-0-released/)
- [LWN](https://lwn.net/Articles/1116502/)

## En bref

- La trêve de Noël de 48 heures en Ukraine tient malgré plus de 3 000 violations dénoncées par Moscou et plus de 500 par Kyiv, sans frappe majeure signalée ; le Kremlin dit vouloir respecter les deux trêves suivantes mais refuse un cessez-le-feu continu ([BBC News](https://www.bbc.co.uk/news/articles/c6eww2r589vzo)).
- Au moins 115 personnes sont mortes cette semaine dans les inondations de Kinshasa, en République démocratique du Congo, selon les autorités locales, qui redoutent une épidémie de choléra ([BBC News](https://www.bbc.co.uk/news/articles/cmx22n1ekdz3o)).
- En Bolivie, des plongeurs militaires ont secouru 26 mineurs bloqués deux jours sous terre après la crue d’une rivière liée à El Niño ; un mineur est mort ([The Guardian](https://www.theguardian.com/world/2026/dec/24/bolivian-miners-trapped-by-el-nino-floods-rescued-after-two-days-underground)).

## Ça vaut un clic

### 07 · Vos nuages, sans intermédiaire {#item-07}

DriveCraft synchronise dans un même dossier vos fichiers OneDrive, Google Drive, Dropbox et d’autres services, avec une vraie copie locale et une synchronisation dans les deux sens. Sous le capot, il s’appuie sur rclone, l’outil en ligne de commande de référence, auquel il ajoute une fenêtre, une icône et des garde-fous : rien ne se télécharge avant votre feu vert, un conflit garde les deux versions, et aucun serveur ni télémétrie ne s’intercale. Il est libre, écrit en Rust, pour macOS, Windows et Linux. C’est un projet jeune : l’installeur Windows n’est pas signé, Google Drive demande de créer sa propre application Google, et une suppression se propage partout, d’où le conseil de garder des sauvegardes.

Sources :

- [DriveCraft](https://drivecraft.fabrizioballiano.com/)

### 08 · Des lutins, pixel par pixel {#item-08}

Microsprite est un éditeur de pixel art et d’animation qui tourne dans le navigateur : crayon, remplissage, tramage, dessin en miroir, images clés avec la précédente en transparence, puis export en GIF ou en planche de sprites. Sa particularité : on peut le relier à Claude, ChatGPT ou Cursor par MCP, le protocole qui connecte les assistants à des outils, et demander un sprite dans une conversation pour le retrouver ensuite dans l’éditeur. Le résultat d’une IA reste un brouillon à retoucher, et le lien demande un compte. Le site se présente comme gratuit, avec une démonstration qui donne envie de dessiner.

Sources :

- [Microsprite](https://microsprite.com/)

Joyeux Noël à celles et ceux qui le fêtent, et une douce soirée à tout le monde.

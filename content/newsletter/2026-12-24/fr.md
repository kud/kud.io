---
title: "Newsletter · 24 décembre 2026"
date: "2026-12-24"
lang: "fr"
lede: "Ce soir, on se penche sur une question devenue très concrète en Ukraine : qui décide de ce que peut faire un réseau satellite privé en temps de guerre, après les explications de SpaceX sur les limites imposées à Starlink. Puis un tribunal néerlandais qui interdit la vente des lunettes connectées de Meta, et un philosophe qui propose une meilleure façon de penser le risque. Côté sciences, des articles truffés de nombres aléatoires et un juge britannique qui rédige des consignes pour les IA. Et deux trouvailles : un « grep » pour vos photos et un studio de musique libre écrit en Rust."
generatedAt: "2026-12-24T18:34:00.000+00:00"
readingMinutes: 9
wordCount: 1757
---

Ce soir, on se penche sur une question devenue très concrète en Ukraine : qui décide de ce que peut faire un réseau satellite privé en temps de guerre, après les explications de SpaceX sur les limites imposées à Starlink. Puis un tribunal néerlandais qui interdit la vente des lunettes connectées de Meta, et un philosophe qui propose une meilleure façon de penser le risque. Côté sciences, des articles truffés de nombres aléatoires et un juge britannique qui rédige des consignes pour les IA. Et deux trouvailles : un « grep » pour vos photos et un studio de musique libre écrit en Rust.

## Le sujet du jour

### 01 · UKRAINE · Starlink, ou quand une entreprise règle la vitesse d’une guerre {#item-01}

Mercredi 23 décembre, SpaceX a publié une longue déclaration pour justifier les restrictions imposées en octobre à ses services satellitaires en Ukraine. L’entreprise d’Elon Musk affirme avoir appris à la mi-octobre que des lignes fournies à l’Ukraine servaient peut-être à la guerre des drones, contrairement au contrat. Elle a alors limité « la vitesse de toutes les communications Starlink en Ukraine », fixée par défaut à 80 miles par heure (environ 129 km/h), la vitesse maximale sur les routes ukrainiennes. Kyiv, de son côté, parle d’un plafond de 100 miles par heure (160 km/h), imposé sans avertissement, et Volodymyr Zelensky a déclaré à la BBC que ses drones intercepteurs ne pouvaient plus suivre les Shahed russes.

**Le concept** Il ne s’agit pas d’un débit. Comme le précise Ars Technica, la limite porte sur la vitesse physique à laquelle un terminal peut se déplacer tout en restant connecté : une voiture passe, un drone rapide décroche. SpaceX exploite deux services. Starlink, l’offre commerciale, dont l’usage militaire est interdit par ses conditions ; l’Ukraine y a autorisé plus de 350 000 terminaux, selon l’entreprise. Et Starshield, sa version militarisée, achetée par l’État américain. L’armée de l’air américaine a acheté environ 3 500 lignes « Starshield Roaming » pour l’Ukraine, réservées à un usage sur terre et en mer, dit SpaceX, qui ajoute que l’armée de l’air a jugé ses restrictions conformes au contrat ; la BBC a demandé au Pentagone de le confirmer. L’entreprise affirme aussi qu’une bonne partie de l’usage « non autorisé » passait par des terminaux civils, et dit avoir levé les limites dans les zones contrôlées par Kyiv après avoir constaté que certains drones servaient à la défense. Elles restent en vigueur dans les territoires occupés par la Russie.

Le désaccord porte sur deux points. D’abord le contrat : selon Denys Sienik, chargé d’affaires ukrainien à Washington, Kyiv comprenait que les « plateformes aériennes lentes » étaient autorisées et n’avait reçu aucun signal de mauvais usage ; il rappelle que l’occupation ne change pas le statut juridique de ces territoires, qui restent ukrainiens. Ensuite, la décision elle-même : Elon Musk a attribué les limites à l’armée américaine et « en dernier ressort » au président, Donald Trump a dit ne pas être impliqué, et le secrétaire d’État Marco Rubio a désigné Musk. La déclaration de SpaceX ne dit pas si des responsables américains ont autorisé les restrictions d’octobre, ni n’explique une seconde coupure signalée par Kyiv le 12 novembre, note Ars Technica. « On s’attend à ce que l’ennemi interfère, pas à ce que ses alliés régulent ce que l’on fait au cœur de l’action », résume pour la BBC le général britannique Richard Barrons.

La réponse de SpaceX est de se retirer de la décision : l’entreprise accélère le déploiement d’un réseau de satellites appartenant à l’État américain, qu’elle dit pleinement opérationnel en Ukraine d’ici fin mars. La question de fond demeure : une armée qui dépend d’une infrastructure privée dépend aussi des choix de son propriétaire.

Sources :

- [Ars Technica](https://arstechnica.com/space/2026/12/facing-congressional-inquiries-spacex-details-its-restrictions-on-starlink-in-ukraine/)
- [BBC News](https://www.bbc.co.uk/news/articles/cxyvv777r1rdo)
- [Al Jazeera](https://www.aljazeera.com/news/2026/12/24/musk-confirms-ukraine-starlink-slowdown-did-kyiv-breach-spacex-contract)

## L’essentiel

### 02 · VIE PRIVÉE · Aux Pays-Bas, les lunettes connectées de Meta interdites à la vente {#item-02}

Le tribunal d’Amsterdam a ordonné jeudi 24 décembre à Meta de cesser immédiatement de vendre ses lunettes connectées aux Pays-Bas. Dans cette décision provisoire, il juge que l’entreprise propose ces lunettes, équipées d’une caméra et d’une IA, « sans garanties suffisamment efficaces pour protéger la vie privée d’autrui ». Leur ressemblance avec des lunettes ordinaires et un voyant d’enregistrement jugé insuffisant font que l’on peut être filmé à son insu ; et l’incertitude sur le fait d’être enregistré pèse sur la liberté avec laquelle chacun se comporte en public, selon le résumé du tribunal. Meta a aussi l’interdiction d’utiliser les enregistrements de résidents néerlandais pour entraîner ses modèles d’IA. Faute de s’y conformer, l’entreprise risque 100 000 euros d’astreinte par jour à partir du 18 janvier, dans la limite de 10 millions. L’action avait été intentée par l’association de consommateurs Consumentenbond et deux organisations de défense des droits numériques. Meta fera appel et affirme que ses lunettes respectent le RGPD, le règlement européen sur les données personnelles. Plus de sept millions de paires ont été vendues l’an dernier, selon l’agence AP. Les lunettes déjà achetées ne semblent pas visées, et certaines personnes malvoyantes disent s’en servir pour se faire décrire leur environnement.

Sources :

- [BBC News](https://www.bbc.co.uk/news/articles/cqdrrd642v36o)
- [Al Jazeera](https://www.aljazeera.com/news/2026/12/24/dutch-court-orders-meta-to-halt-sales-of-smart-glasses-over-privacy-fears)
- [The Verge](https://www.theverge.com/tech/1062676/meta-glasses-ban-sales-court-netherlands)

### 03 · IDÉES · Le risque ne se mesure pas seulement en probabilités {#item-03}

Dans un essai publié par Aeon, le philosophe Duncan Pritchard, de l’université de Californie à Irvine, s’attaque à la définition courante du risque comme probabilité d’un événement redouté. Son exemple : Alex Honnold, premier à gravir sans corde la paroi d’El Capitan, en 2017. Si le risque n’est qu’une probabilité, soit Honnold avait toutes les chances de mourir, ce que son talent et sa préparation démentent, soit son ascension n’était pas risquée, ce qui est absurde. Pritchard propose de mesurer le niveau de risque à sa fragilité : la facilité avec laquelle les choses pourraient mal tourner. Une prise qui lâche suffit ; l’escalade libre est donc risquée par nature. Le talent, lui, agit sur ce qu’il appelle la profondeur du risque : la probabilité que cela tourne mal. Il en tire une leçon pour nos grandes décisions, changer de métier, émigrer, se marier : elles restent fragiles quelle que soit la préparation, et le soin réduit seulement la probabilité d’échec. C’est une thèse, défendue par un auteur qui en a fait un livre, « Tempting Fate » (2026), pas un résultat démontré ; elle a le mérite de distinguer l’audace de l’inconscience.

Sources :

- [Aeon](https://aeon.co/essays/to-flourish-you-need-the-right-theory-of-risk)

## Technologie & science

### 04 · SCIENCE · Des données « réelles » tirées d’un générateur aléatoire {#item-04}

Un ordinateur ne produit pas de vrai hasard : ses nombres « aléatoires » sortent d’une procédure lancée à partir d’une graine, et la même graine redonne toujours la même suite. Deux enquêteurs de l’intégrité scientifique, Dan Elton, à la tête d’une petite organisation à but non lucratif, et Derik Kauffman, fondateur d’une start-up de vérification d’articles, ont exploité cette propriété : ils comparent les données publiées avec celles qu’auraient produites des graines courantes comme 42, 0 ou 123. Selon Ars Technica, ils ont trouvé des centaines d’articles dont les données présentées comme expérimentales semblent générées ainsi. Dans la revue Nature Communications, qui impose la publication des données, Elton estime à 0,073 % la part d’articles concernés ; l’analyse plus poussée de Kauffman avance 0,45 %. Environ deux tiers des cas sont innocents, simulations décrites ou bruit ajouté à un graphique, et une vingtaine d’auteurs ont répondu à Elton qu’il s’agissait d’erreurs de bonne foi. La méthode a déjà ses limites : un tri fait par IA, des listes publiées avant d’avoir contacté les auteurs, ce que les deux enquêteurs regrettent aujourd’hui, et des critiques de chercheurs qui y voient un travail précipité.

Sources :

- [Ars Technica](https://arstechnica.com/science/2026/12/researchers-find-many-papers-have-randomly-generated-data/)

### 05 · IA & JUSTICE · Un juge britannique écrit le prompt idéal pour les plaideurs {#item-05}

Les tribunaux du travail d’Angleterre et du pays de Galles, l’équivalent de nos prud’hommes, croulent sous les requêtes rédigées par IA. Leur président, le juge Barry Clarke, compare la situation à « de la mélasse plutôt que de l’huile dans une machine » : les demandes de « mesures provisoires », complexes et rarement accordées, sont passées d’une vingtaine par an à « des dizaines chaque semaine », et des demandes de réexamen arrivent parfois quelques minutes après un jugement. Les IA, écrit-il, « inventent des jurisprudences » et décrivent mal les documents. Plutôt que d’interdire l’outil, qu’il juge utile aux personnes sans avocat, non anglophones ou handicapées, il publie 18 pages de conseils et des consignes types à donner à l’IA : ne rien inventer, rester bref, ne pas dire à l’utilisateur ce qu’il veut entendre, et même « éviter les américanismes ». Le plaideur reste responsable de ce qu’il dépose et doit le comprendre, rapporte Ars Technica.

Sources :

- [Ars Technica](https://arstechnica.com/ai/2026/12/avoid-americanisms-drowning-in-ai-complaints-uk-judge-suggests-better-prompts/)

## En bref

- La trêve de Noël de 48 heures en Ukraine tient pour l’essentiel, disent Volodymyr Zelensky et Vladimir Poutine, malgré des violations que Moscou chiffre à 346 ; le Royaume-Uni, la France, l’Allemagne, l’Italie, la Pologne et la Commission européenne demandent un cessez-le-feu continu jusqu’au Noël orthodoxe ([BBC News](https://www.bbc.co.uk/news/articles/cmvggevxrdzno)).
- Les États-Unis et la Chine prolongent de six mois leur trêve commerciale, qui gèle les lourds droits de douane brandis de part et d’autre et devait expirer le 10 janvier ([BBC News](https://www.bbc.co.uk/news/articles/cwr55m6j35r9o)).
- Un séisme de magnitude 6,5 survenu en 2017 au Botswana a révélé qu’une faille vieille de 180 millions d’années se réveille au cœur du craton du Kalahari, un noyau continental de 3,7 milliards d’années qu’on croyait trop rigide pour se fracturer, selon une étude parue dans la revue Tectonics ([The Guardian](https://www.theguardian.com/science/2026/dec/23/a-37bn-year-old-continental-core-in-botswana-is-rewriting-plate-tectonics)).
- Depuis le 23 décembre, ChatGPT et Codex génèrent des effets sonores, des ambiances, de la musique et des voix à partir d’un texte, pour les abonnés payants sur le web et le bureau, mais pas par l’API ([OpenAI](https://help.openai.com/en/articles/6825453-chatgpt-release-notes)).

## Ça vaut un clic

### 06 · Chercher ses photos comme on cherche du texte {#item-06}

rclip se présente comme un « grep pour les images » : on tape « chien sur la plage » dans un terminal et il retrouve les photos correspondantes dans un dossier, sans les importer dans une photothèque. Il s’appuie sur un modèle de type CLIP qui place images et textes dans un même espace, et tout tourne en local une fois le modèle téléchargé. On peut aussi chercher à partir d’une image, ou additionner et soustraire des requêtes. Il est libre, sous licence MIT, pour Linux, Windows et les Mac à puce Apple. Limites : la première indexation d’une grosse photothèque peut prendre des heures, et les aperçus demandent un terminal compatible.

Sources :

- [rclip · GitHub](https://github.com/yurijmikhalevich/rclip)

### 07 · Des boucles, en Rust et en logiciel libre {#item-07}

LoopCraft est un studio de production musicale écrit de zéro en Rust : séquenceur de batterie, piano roll, playlist de motifs, table de mixage avec envois et sidechain, 16 instruments et 33 effets, plus les greffons CLAP et VST3 déjà installés. Il tourne sur macOS, Windows, Linux et FreeBSD, et même dans le navigateur grâce à WebAssembly ; son format de projet est un JSON documenté. Ses auteurs le disent eux-mêmes en « alpha précoce », loin d’un logiciel mûr, et les installeurs ne sont pas encore signés.

Sources :

- [LoopCraft · GitHub](https://github.com/storytold/loopcraft)

## À surveiller

### 08 · UKRAINE · Starlink devant le Congrès {#item-08}

Les démocrates prennent le contrôle du Congrès américain le 3 janvier et pourraient alors chercher à contraindre Elon Musk à témoigner.

Sources :

- [Ars Technica](https://arstechnica.com/space/2026/12/facing-congressional-inquiries-spacex-details-its-restrictions-on-starlink-in-ukraine/)

Joyeux réveillon à celles et ceux qui le fêtent, et douce soirée aux autres.

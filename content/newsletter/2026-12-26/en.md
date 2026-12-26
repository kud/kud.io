---
title: "Newsletter · 26 December 2026"
date: "2026-12-26"
lang: "en"
lede: "Tonight, we measure how long frontier AI takes to fit on a laptop: eleven months, by a new count. In the news, Serbia elects a president tomorrow, Chad mourns 56 soldiers, an Italian village prepares to give bees rights and cooperatives are building their own AI. Then we explain parametric insurance, which has just paid out for coral, before Freenet 1.0 and three finds, including a typeface that runs code."
generatedAt: "2026-12-26T20:33:00.000+00:00"
readingMinutes: 10
wordCount: 1940
---

Tonight, we measure how long frontier AI takes to fit on a laptop: eleven months, by a new count. In the news, Serbia elects a president tomorrow, Chad mourns 56 soldiers, an Italian village prepares to give bees rights and cooperatives are building their own AI. Then we explain parametric insurance, which has just paid out for coral, before Freenet 1.0 and three finds, including a typeface that runs code.

## Today’s focus

### 01 · AI · Frontier AI reaches the laptop eleven months later {#item-01}

The best language model you can run at home, with no connection to an online service, is roughly as capable as the best models on the market… from eleven months ago. That is the finding of Epoch AI, an independent research institute that tracks AI capabilities, in a note published on 22 December. It says a lot about how fast a rare capability becomes ordinary, and about who gets to control it.

**The idea** Epoch compares two curves since January 2024. The first follows records across all models, including those only available remotely from OpenAI, Anthropic or Google. The second follows "open-weight" (downloadable) models under 40 billion parameters, compact enough to fit in the 48GB of memory of a $3,299 MacBook Pro. Both are scored on the Epoch Capabilities Index (ECI), which aggregates many benchmarks. On average, the small-model curve reaches the frontier's level 11.2 months later (90% confidence interval: 9.8 to 12.2 months). The category's current record holder is Meta's Muse Glimmer 1.5, released on 18 December, which Epoch places close to Claude Opus 4.6 and Gemini 3.1 Pro, models from February 2026. To check this is not merely theoretical, the team put the three top models to work as coding agents on that laptop.

**What the average hides** The lag depends heavily on the task. On agentic coding and scientific reasoning, small models are only five to seven months behind. On factual knowledge without web access, they trail by about 28 months: knowledge of the world grows with parameter count, not release date. And the gap is widening, from 6.3 months in January 2024 to 16.2 months in December 2026, because the frontier improves faster (17.2 ECI points a year against roughly 13.5).

**How they catch up** Epoch lists several techniques: predicting several tokens at once to speed up generation, activating only part of the model for each token (mixture of experts), cheaper attention over long texts, and offloading some lookup tables to the SSD or system memory. The institute's tests also suggest that compressing weights to 4 bits, which is what lets them fit in memory, costs almost no capability, across the three comparisons it ran.

**Why it matters** A capability that runs locally escapes the subscription, the logging of prompts and the provider's terms of use. Epoch projects that a model this size will reach Claude Fable 5's level around mid-2027 (between May and November), provided the trend holds: an extrapolation, not a promise.

Sources:

- [Epoch AI](https://epoch.ai/data-insights/laptop-open-models-eci-gap)

## The essentials

### 02 · SERBIA · A presidential vote to finish the job {#item-02}

Serbians elect their president on Sunday 27 December, two months after a historic change of power. Aleksandar Vučić, who had dominated the country's politics for fourteen years, cut short his second presidential term to run for prime minister; he was soundly beaten in the 25 October parliamentary election by the Student List, born of the protest movement that emerged in 2024, which won 140 of the 250 seats. For the presidency, the movement is fielding Radomir Saičić, 65, a chemistry professor at the University of Belgrade and a member of the Serbian Academy of Sciences and Arts. Three candidates are standing, according to the Serbian broadcaster N1; Vučić, whom the constitution bars from a third term, had suggested his Serbian Progressive Party (SNS) might sit the vote out. The post is largely ceremonial, but the president nominates the prime minister and commands the armed forces. Saičić is urging a high turnout to show that support for the movement is not fading, and promises not to overstep his constitutional powers, "unlike my predecessor".

Sources:

- [Al Jazeera](https://www.aljazeera.com/news/2026/11/27/serbias-student-led-movement-nominates-chemistry-professor-for-presidency)
- [N1](https://n1info.rs/english/news/student-movement-presidential-candidate-two-candidates-will-lose-but-no-voters-should/)
- [N1 · Pozarevac](https://n1info.rs/english/news/presidential-candidate-saicic-dont-downplay-presidential-vote-stay-vigilant/)

### 03 · CHAD · Boko Haram kills 56 soldiers near Lake Chad {#item-03}

The jihadist group Boko Haram killed 56 Chadian soldiers and wounded 145, three of them seriously, in fighting on Thursday 24 December in the Lake Chad region near the border with Niger, according to Chad's army. Its spokesman, General Chanane Issakha Acheikh, said more than 200 attackers were killed, including four commanders; those figures have not been independently verified. The fighting reportedly lasted five hours. Lake Chad, shared by Nigeria, Niger, Chad and Cameroon, has sheltered Boko Haram and its breakaway faction, Islamic State West Africa Province (Iswap), since 2009. The multinational force set up in 2015 to fight them has been weakened since Niger announced its withdrawal in March 2025. President Mahamat Idriss Déby has vowed to continue operations; Emmanuel Macron condemned the attack, as relations between Paris and N'Djamena warm after the end of their military partnership in 2024.

Sources:

- [BBC](https://www.bbc.co.uk/news/articles/cm700e9dg8xwo)
- [Deutsche Welle](https://www.dw.com/en/boko-haram-attack-kills-56-chadian-soldiers-army-says/a-80297108)

### 04 · IDEAS · Rights for bees, and not just for their honey {#item-04}

Sant'Angelo Limosano, a village of a few hundred people in southern Italy, is due to vote on 29 December on a resolution recognising bees as sentient beings with rights, a first in Europe according to its backers. The text sets out practical measures: flowering corridors, ecological management of green spaces, shelters for wild bees, about one in ten European species of which is at risk of extinction. The idea comes from Peru, where four municipalities have granted rights to the Amazon's stingless bees, the first invertebrates to receive them anywhere. Forty Italian municipalities signed a declaration of intent in November. The heart of the move is philosophical: protecting bees no longer because they pollinate our crops, but for their own sake. "Their right to exist should not depend solely on their usefulness to humans," says Alejandro Hernández of the campaign group BuzzNature. Which leaves the question that follows every "right of nature": who will assert it on behalf of a being that cannot claim it?

Sources:

- [The Guardian](https://www.theguardian.com/environment/2026/dec/25/italy-town-votes-bees-rights-first-europe)

### 05 · AI & WORK · When cooperatives build their own AI {#item-05}

In Brazil, the Landless Workers' Movement and its partners built Iaraa, a chatbot that advises farmers on soil and pests. In Argentina, cooperatives in the FACTTIC federation built IA2, which anonymises court rulings before they are published. An essay in Rest of World gathers these experiments and argues for a "solidarity stack", an idea proposed by the researcher Trebor Scholz: treating AI as a stack of layers (energy, computing, data, models, human labour), each placed under democratic governance. According to the essay, 1.2 million workers in 53 countries already contribute to it. The authors are candid about the limits: these projects remain scattered, and Iaraa runs two of its three profiles on Anthropic's Claude. Their core argument is that ownership changes the trade-offs: the Rosario cooperative RedJar says AI raised its capacity by 30% without anyone being laid off, because its members decide where the gains go.

Sources:

- [Rest of World](https://restofworld.org/2026/workers-cooperatives-ai-alternatives/)

## Explainer

### 06 · Parametric insurance {#item-06}

**Why it's in the news.** For the first time, an insurance policy covering coral reefs has paid out in Hawaii: $200,000 after Hurricane Lala in August, then $300,000 after Hurricane Lowell. Bought four years ago by The Nature Conservancy, an environmental charity, it had never been used.

**What it is.** Conventional insurance pays after the damage has been assessed, which takes weeks. Parametric insurance pays a pre-agreed sum as soon as a measurable indicator crosses an agreed threshold, here wind speed: above 57 miles per hour (about 92km/h). Lala blew at sustained winds of 75mph (about 121km/h), so the money went out with no argument about the extent of the damage. For a reef, speed is everything: dislodged corals keep tumbling and breaking, and they have to be cemented back quickly. The money paid for divers and boats from a network of charities, universities and businesses, which on some days reattached 200 to 400 colonies. The trade-off is well known: the sum does not depend on the actual damage. "The funds were nowhere near sufficient," says Dustin Paradis of the Marine Institute at Maui Ocean Center.

Sources:

- [Inside Climate News](https://insideclimatenews.org/news/24122026/hawaii-hurricanes-coral-reef-insurance-payouts/)

## Technology & science

### 07 · OPEN SOURCE · Freenet 1.0, a web without servers {#item-07}

Freenet released version 1.0 on 25 December. The project presents itself as a decentralised replacement for the web: there are no servers; every user running a node lends a little bandwidth, storage and processing power, and together they host the applications. The more an app is used, the more peers hold its data. More than 180 applications already exist, from group chat to forums to a collaborative pixel canvas. For developers, 1.0 is chiefly a promise of backwards compatibility: apps already deployed will keep working. The team acknowledges that the network, running for a year, is "still experimental" in many respects and needs more users to find its flaws. You can try it in a browser through a gateway the project hosts, or run your own node.

Sources:

- [Freenet](https://freenet.org/about/news/freenet-1-0/)

## In brief

- At least 27 water-service websites linked to Suez are down in France after what the company calls a cyberattack; it closed its "Tout sur mon eau" customer portal on 24 December, and subscribers can no longer view or pay their bills online ([franceinfo](https://www.franceinfo.fr/internet/securite-sur-internet/cyberattaques/suez-vise-par-une-cyberattaque-plusieurs-sites-du-gestionnaire-d-eau-indisponibles-en-france_8345384.html)).
- El Niño keeps battering South America: at least 17 dead in landslides in Ecuador, a death toll now at 73 in Peru, and the evacuation of Alberdi, a town of 7,500, as the Paraguay River rises ([The Guardian](https://www.theguardian.com/environment/2026/dec/26/ecuador-landslides-deadly-mudslide-deaths-peru), [Al Jazeera](https://www.aljazeera.com/news/2026/12/26/paraguay-announces-evacuation-of-town-before-anticipated-el-nino-flooding)).
- The Ebola outbreak in the Democratic Republic of the Congo, caused by a strain with no approved vaccine or treatment, has killed 7,021 people out of nearly 14,000 cases, according to official figures published on Saturday ([Deutsche Welle](https://www.dw.com/en/dr-congo-ebola-outbreak-death-toll-tops-7000/a-80297642)).
- Pakistan has banned Al Jazeera from operating in the country, citing unmet regulatory requirements after condemning its coverage of an attack in Balochistan; the Qatari network calls it a serious escalation against press freedom ([BBC](https://www.bbc.co.uk/news/articles/cqz00rxr929lo)).

## Worth a click

### 08 · A typeface that does computing {#item-08}

Moonotype is a font: type a line of Lua, a programming language, and it draws the output underneath. The interpreter is built from glyph substitution rules, the kind that normally turn "f" and "i" into a ligature, and it runs while the browser lays out the text. The page has no JavaScript, yet it hosts a first-person maze and a game of snake. More a feat than a tool, and all the better for it.

Sources:

- [Moonotype](https://moonotype.jross.dev/)

### 09 · Where are you? Ask the speed of light {#item-09}

Roughly Here guesses roughly where you are with no GPS and no IP address lookup: it times public servers around the world and turns those delays into distances, using the speed of light in optical fibre. Its 3D globe also maps the undersea cables. An elegant demonstration of what latency alone gives away about you, and a reminder of the very physical plumbing beneath the network. It needs JavaScript and WebGL, and the precision is, as the name says, rough.

Sources:

- [Roughly Here](https://roughlyhere.com/)

### 10 · Pebble flowers where Aristotle taught {#item-10}

At Mieza in northern Greece, archaeologists have uncovered a 150-square-metre pebble mosaic from the mid-4th century BCE, in the royal school where Aristotle taught the young Alexander. Lilies, roses, crocuses and irises radiate from a large white flower, inside a meander border that echoes the shield of Philip II. It decorated a banqueting hall with 24 couches. According to Greece's culture minister, Lina Mendoni, it is by far the largest pavement of its kind known from the Classical era.

Sources:

- [Archaeology Magazine](https://archaeologymag.com/2026/12/pebble-mosaic-found-at-the-school-mieza-greece/)

## Watch next

### 11 · BANGLADESH · Sheikh Hasina's announced return {#item-11}

The former prime minister, ousted in 2024 and sentenced to death in absentia, says she will return from India on Monday 28 December through the Benapole border crossing. Supporters of her banned Awami League are already blocking roads, cutting more than 20 districts off from the capital: border security and the government's response are the things to watch.

Sources:

- [BBC](https://www.bbc.co.uk/news/articles/cqrkk011ggjno)

Have a good evening, and see you tomorrow.

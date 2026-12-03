---
title: "Newsletter · 3 December 2026"
date: "2026-12-03"
lang: "en"
lede: "Tonight, we take time to understand why the US signals intelligence agency and eight tech giants are urging everyone to change their cryptography, and where artificial intelligence fits into it. Then a vote in France’s National Assembly to study reparations for slavery, an anthropologist’s question about how women lead, and a fully open European language model. And three finds: a Magellan stripped of glory, a strike more than 3,000 years old and a chart of how far open models lag behind."
generatedAt: "2026-12-03T18:34:00.000+00:00"
readingMinutes: 9
wordCount: 1740
---

Tonight, we take time to understand why the US signals intelligence agency and eight tech giants are urging everyone to change their cryptography, and where artificial intelligence fits into it. Then a vote in France’s National Assembly to study reparations for slavery, an anthropologist’s question about how women lead, and a fully open European language model. And three finds: a Magellan stripped of glory, a strike more than 3,000 years old and a chart of how far open models lag behind.

## Today’s focus

### 01 · CRYPTOGRAPHY · The “post-quantum” alarm that is no longer only about quantum {#item-01}

On Wednesday 2 December the NSA, the US agency responsible for signals intelligence and for securing government systems, urged the owners, operators and suppliers of national security systems to speed up their move to “post-quantum” cryptography. A joint statement from the NSA, CISA (the federal cybersecurity agency) and the Office of the National Cyber Director adds, according to Cloudflare and the BBC, that AI companies have reported discoveries affecting the security of some cryptography in use, without an “immediate and widespread” threat. The same day Amazon, Anthropic, Apple, Cloudflare, Google, Microsoft, OpenAI and Oracle published a joint text calling for the post-quantum algorithms standardised by NIST, the US standards institute, to be adopted “as soon as possible”. Neither the agencies nor the companies have said what was found.

**The idea.** Much of the internet’s security rests on mathematical problems that are easy one way and extraordinarily hard the other: multiplying two large primes is simple, recovering them from the product is not. That is the principle behind RSA and, in another form, elliptic-curve cryptography. In 1994 the mathematician Peter Shor showed that a sufficiently powerful quantum computer could solve these problems efficiently; hence post-quantum cryptography, built on different problems, notably “lattices”. Cryptography does two separate jobs: encryption, which keeps an exchange secret, and authentication, through signatures, which proves that a server or a software update is what it claims to be. What is new this week is the suggestion that AI, by helping to find mathematical shortcuts, might weaken these systems before any quantum computer arrives, and even on ordinary machines.

**Key dates**

- **1994**: Peter Shor publishes the quantum algorithm that threatens RSA and elliptic curves.
- **2022**: Cloudflare switches on post-quantum encryption by default between browsers and its network; around 73% of those connections now use it, the company says.
- **30 November 2026**: Anthropic announces a theoretical result against certain structured lattices, the ones beneath the ML-KEM and ML-DSA standards; according to Decrypt, the attack needs a quantum computer and only works at sizes far larger than those used in practice.
- **2 December 2026**: the NSA advisory, the agencies’ joint statement and the eight companies’ text.
- **3 December 2026**: Cloudflare brings forward its goal of being fully post-quantum, authentication included, from 2029 to 2027.

**Did you know?** The worry is not only about secrecy. Under “harvest now, decrypt later”, an adversary can record encrypted traffic today and read it once it has the means; hence the case for moving encryption quickly. And if elliptic-curve signatures became forgeable, the security specialist Ryan Hurst points out, an attacker could impersonate a server or sign a fake update without waiting for any quantum computer.

The disagreement is about tone. Matthew Prince, Cloudflare’s chief executive, says he was briefed on “something” that is “a big deal” and cannot give details, and advises assuming that “anything that uses RSA or elliptic curve cryptography” is affected; Ciaran Martin, former head of the NCSC, the UK’s cybersecurity agency, called his first post “grotesquely irresponsible” and pointed out that Britain’s unchanged timetable sets migration plans by 2028, the most urgent upgrades by 2031 and the full transition by 2035. The cryptographer Filippo Valsorda reads the NSA advisory as a sign that 256-bit curves may be weakened; Ryan Hurst, more cautious, thinks the public wording does not settle it. Nobody yet knows whether Anthropic’s result prompted the alarm.

**Further reading**: Ryan Hurst’s post reads the NSA advisory sentence by sentence, from the point of view of people buying equipment meant to last twenty years.

Sources:

- [BBC News](https://www.bbc.co.uk/news/articles/cm9w9xrkqk5no)
- [The Conversation](https://theconversation.com/tech-companies-call-for-urgent-upgrade-to-advanced-encryption-how-worried-should-people-be-298278)
- [Anthropic · joint statement on post-quantum cryptography](https://www.anthropic.com/news/joint-statement-post-quantum-cryptography)
- [Cloudflare · blog](https://blog.cloudflare.com/project-quantum-leap/)
- [Unmitigated Risk](https://unmitigatedrisk.com/2026/12/why-the-nsa-wants-you-to-hurry/)
- [Decrypt](https://decrypt.co/384360/anthropic-break-cryptography-why-nobody-panicking)

## The essentials

### 02 · SLAVERY · French MPs vote for two committees to study reparations, including repayment to Haiti {#item-02}

A bill on the slave trade and slavery by Steevy Gustave, a Green MP for Essonne, passed its first reading in France’s National Assembly on Thursday 3 December, during the day set aside for the Green group, by 134 votes with 49 abstentions and none against, franceinfo reports with AFP. It creates two committees: one to assess the harm caused by France’s part in the slave trade and slavery and to examine possible forms of reparation; the other to study repaying Haiti the sums France imposed on it in 1825 in return for recognising its independence. It creates no right to compensation and no automatic payment. “I am asking for neither humiliation, nor repentance, nor an automatic cheque,” said Gustave, who wants the Republic to “look squarely at the facts it has recognised”. President Macron’s group backed the bill; the centre-right Republicans and the far-right National Rally abstained, with Philippe Gosselin (Republicans) arguing that “recognising a historical responsibility is not necessarily recognising a financial debt”. Other groups raised doubts about its legal and financial consequences. The Senate has yet to examine it.

Sources:

- [franceinfo](https://www.franceinfo.fr/politique/une-proposition-de-loi-sur-les-reparations-de-la-traite-et-de-l-esclavage-adoptee-a-l-assemblee-nationale_8312781.html)

### 03 · ANTHROPOLOGY · Leading by force or by prestige: what women leaders say about power {#item-03}

In a long essay for Aeon, the evolutionary anthropologist Zachary Garfield of Grinnell College starts from a fact: at the start of 2026, women led the state or government in 28 of roughly 195 countries. Rather than a question of aptitude, he argues, power has been defined on a male template. He draws on a database of more than 1,000 descriptions of leaders across 59 non-industrial societies, and on a framework proposed in 2001 by Joseph Henrich and Francisco Gil-White that separates two routes to influence: dominance, through coercion and fear, and prestige, through recognised skill and example. Even where politics is male and coercive, women hold real authority, often later in life, in health, conflict mediation or managing kinship, and it rests on prestige. His thesis: faced with crises where there is no free-rider to punish, such as a pandemic or the climate, compliance has to be given rather than forced, and those skills become strategic. He cites a study of 177 countries in which trust mattered more than health capacity in limiting Covid-19 infections. He is careful to say these skills are socially learnt, not biological; one can still object that talking of “women’s” styles risks reinforcing the stereotypes he is fighting.

Sources:

- [Aeon](https://aeon.co/essays/why-dont-voters-elect-women-women-do-lead-and-lead-well)

## Technology & science

### 04 · AI · Prelude 9B, the first model from Europe’s OpenEuroLLM, open from end to end {#item-04}

The OpenEuroLLM consortium, co-funded by the European Union, has released Prelude 9B, a 9-billion-parameter language model. It is open in the strong sense: alongside the model, its intermediate checkpoints, training data, code, configuration and training logs are all published under the Apache 2.0 licence, so what was done can be checked and reproduced, not just the “weights” downloaded. It was trained on around 10 trillion tokens (word fragments) using 1,024 GPUs on Leonardo, the European supercomputer hosted by CINECA in Italy, and covers 35 languages, although 80% of the data is still English, maths and code. According to the consortium, it ranks among the strongest open models evaluated on multilingual tests. An important limit, which its authors stress: it is a base model that predicts the next words of a text, not tuned for conversation or filtered for safety; a conversational version is promised in the coming weeks. It is first a foundation for research, and a demonstration that a transparent European model is possible.

Sources:

- [OpenEuroLLM](https://openeurollm.eu/blog/prelude-announcement)

## In brief

- With an average temperature of 15°C against 14.5°C in 2022, 2026 will be France’s hottest year on record, according to Météo-France’s provisional review, which also notes the second-driest summer since 1962 ([franceinfo](https://www.franceinfo.fr/environnement/crise-climatique/temperature-inedite-secheresse-extreme-incendies-generalises-meteo-france-dresse-le-bilan-climatique-de-l-annee-2026_8312478.html)).
- French MPs unanimously passed at second reading, against the government’s wishes, a bill that puts the burden on insurers to prove a house’s cracks were not caused by clay soils shrinking and swelling, a risk the government says 12 million houses face ([franceinfo](https://www.franceinfo.fr/environnement/evenements-meteorologiques-extremes/secheresse/les-deputes-adoptent-a-l-unanimite-un-texte-pour-mieux-indemniser-les-degats-causes-par-la-secheresse_8313195.html)).
- Norway’s Labour Party has not reappointed Jørgen Watne Frydnes as chair of the Nobel Peace Prize committee, a first in 125 years that has raised fears for the committee’s independence ([BBC News](https://www.bbc.co.uk/news/articles/cw987n7qrqnyo)).
- New York’s 2027–2031 streets plan sets out five “low-traffic neighbourhoods” a year, modelled on London’s 113, and the city’s first pedestrian priority districts ([Dezeen](https://www.dezeen.com/2026/12/03/nyc-low-traffic-streets-plan/)).
- Mastodon, the decentralised social network, has reached version 5.0, with a reworked interface and moderation tools gathered on a single page ([LWN.net](https://lwn.net/Articles/1111126/)).

## Worth a click

### 05 · Magellan, without the glory {#item-05}

The Filipino director Lav Diaz tells the story of Magellan, played by Gael García Bernal, with a static camera, no score and hardly any dialogue: shots composed like Renaissance paintings, no battles, only their aftermath. According to the historian reviewing it for The Conversation, the film is at once anti-colonial and anti-nationalist: it shows a vain, money-driven navigator, and even treats Lapulapu, a Philippine national hero, as a legend, which has ruffled feathers in the Philippines. The reviewer also faults it for reusing the trope of epidemics wiping out local people, which does not match what happened in the Philippines. Long and demanding, for anyone who likes cinema that takes its time.

Sources:

- [The Conversation](https://theconversation.com/magellan-is-a-meditative-masterpiece-that-reinterprets-a-history-of-resistance-in-the-philippines-297781)

### 06 · “We are hungry!”, under Ramesses III {#item-06}

At Deir el-Medina, near modern Luxor, lived the craftsmen who dug and decorated the tombs of the Valley of the Kings, paid in grain by the state. In the 29th year of Ramesses III’s reign, in the 12th century BCE, short of rations, they walked off the site to demand their grain from the temples, which doubled as storehouses, then insisted their complaints reach the vizier and the pharaoh. The Strike Papyrus, held in Turin, records the episode, one of the oldest documented labour disputes. A short read that puts faces to the builders of the monuments.

Sources:

- [The Conversation](https://theconversation.com/egypte-ancienne-il-y-a-plus-de-3-000-ans-les-ouvriers-des-tombes-des-pharaons-se-mettaient-en-greve-297252)

### 07 · How many months behind are open models? {#item-07}

The researcher Sebastian Raschka measured, for each major open-weights model, how many days had passed since a public closed model reached the same score on an Artificial Analysis index. China’s Kimi K3.1 Pro was 64 days behind at its release on 4 November; America’s Amazon Ergo was 175 days behind at its own, on 1 December. That would put the Chinese and US open leaders about three months apart. It is a single index and unreleased private models escape it, as he notes, but the chart is illuminating.

Sources:

- [Sebastian Raschka](https://sebastianraschka.com/blog/2026/how-far-behind-are-open-weight-models.html)

Have a good evening, and see you tomorrow.

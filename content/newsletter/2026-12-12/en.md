---
title: "Newsletter · 12 December 2026"
date: "2026-12-12"
lang: "en"
lede: "Tonight, we take time to understand the abc conjecture, one of the most disputed problems in mathematics, which two AI-linked announcements claimed to have solved this week, with no readable proof yet. Then Belgium loses its government over a budget, Moscow and Kyiv accept two holiday truces, and Étienne Klein asks where the word “polarisation” comes from. On the technical side, OpenAI releases GPT-6.3 Astra and Discord swaps Electron for Rust. And three finds: a globe of the land where nobody lives, a PowerPC emulator for current Macs and a cat to stroke."
generatedAt: "2026-12-12T18:38:00.000+00:00"
readingMinutes: 11
wordCount: 2105
---

Tonight, we take time to understand the abc conjecture, one of the most disputed problems in mathematics, which two AI-linked announcements claimed to have solved this week, with no readable proof yet. Then Belgium loses its government over a budget, Moscow and Kyiv accept two holiday truces, and Étienne Klein asks where the word “polarisation” comes from. On the technical side, OpenAI releases GPT-6.3 Astra and Discord swaps Electron for Rust. And three finds: a globe of the land where nobody lives, a PowerPC emulator for current Macs and a cat to stroke.

## Today’s focus

### 01 · MATHEMATICS · The abc conjecture: two claims in a week, no proof yet to check {#item-01}

On 7 December, Levent Alpöge, a mathematician employed by Anthropic, announced on his personal X account a series of results in number theory, including a proof of the abc conjecture, reached, he said, with a colleague who remains anonymous and by leaning “heavily” on Claude, the company’s AI model. It was not an official Anthropic announcement. On 11 December, a paper credited to “OpenAI” appeared in the company’s mathematics repository on GitHub: it claims an explicit bound on the exceptions to the conjecture and states that “a separate argument proves the abc conjecture”. Neither claim has yet been verified by independent mathematicians.

**The idea.** Take three positive whole numbers a, b and c, with no prime factor shared by all three, such that a + b = c. The “radical” of a number is the product of its distinct prime factors. For example, 5 + 27 = 32; the radical of 5 × 27 × 32 is 2 × 3 × 5 = 30, and c (32) barely exceeds it. The conjecture says this is almost always so: for any positive number ε, however small, only finitely many triples have c larger than the radical of abc raised to the power 1 + ε. Put differently, when a and b are built from a few small primes repeated many times, their sum rarely can be too. That link between addition and multiplication implies a long list of other results, including Szpiro’s conjecture about elliptic curves.

The problem also carries a feud. In 2012 the Japanese mathematician Shinichi Mochizuki presented a proof built on a theory of his own devising; specialists found gaps, he refused to accept them, and most number theorists do not accept his proof. According to Quanta Magazine, a proof by Alpöge, if it holds, would close that controversy.

What has been released is thin. Alpöge has posted 41 theorem statements written in Lean, a language that lets a computer check a proof, but the proofs themselves are replaced by placeholders; a file like that compiling shows only that the statements are well formed, not that they are true. “It’s just statements at present, no proofs,” said Daniel Litt, a mathematician at the University of Toronto, quoted by the site DataCamp. Alpöge says the full work will follow. Quanta notes that many mathematicians are taking him at his word given his track record, and that his pace unnerves some as much as it inspires others. OpenAI’s paper, for its part, is openly available, but its landing page mentions neither a Lean formalisation nor peer review.

These claims add to what Quanta calls an avalanche: on 2 December Anthropic presented a counterexample to the invariant subspace problem, which Terence Tao said he was still working through; on the 4th OpenAI claimed to disprove the smooth Poincaré conjecture in four dimensions; on the 6th the mathematicians János Kollár and Bhargav Bhatt announced that an anonymous sender had given them 4.5 million lines of Lean proving a general result on the resolution of singularities. For abc, the question is no longer who announces, but who can check.

**Did you know?** In Lean, the word that stands in for a missing proof is _sorry_: the 41 published statements therefore end, quite literally, with an apology.

**Further reading**: Quanta’s round-up of December’s results, which separates what has been verified from what has not.

Sources:

- [Quanta Magazine](https://www.quantamagazine.org/the-ai-avalanche-continues-to-sweep-over-math-20261211/)
- [DataCamp](https://www.datacamp.com/blog/abc-and-vojta-conjectures-claudes-new-proof-claims)
- [GitHub · OpenAI, The abc conjecture](https://github.com/openai/math/tree/main/preprints/The-abc-conjecture-December-11-2026)

## The essentials

### 02 · BELGIUM · Bart De Wever resigns, with no deal on who pays for the cuts {#item-02}

King Philippe accepted the resignation of Belgium’s prime minister, Bart De Wever, on Saturday 12 December after a meeting of nearly two hours, and asked his government to stay on as caretaker. The Flemish conservative, of the New Flemish Alliance (N-VA), had led a five-party, centre-right coalition since February 2025. Since the summer he had argued for a €10bn budget effort by 2029, in a country whose public deficit exceeds 5% of gross domestic product (GDP). The disagreement was over who bears it: according to the BBC, one partner, the Flemish socialists of Vooruit, refused the cuts and wanted higher taxes on the rich and smaller savings on pensions and health. The king had already turned down a first resignation in early November, and a strike against austerity had grounded hundreds of flights a few weeks earlier. Two paths now open: a new prime minister tasked with forming a coalition, or early elections. “Elections alone will not be enough,” said Yvan Verougstraete, leader of Les Engagés, a coalition member; for the French-speaking Socialist Paul Magnette, in opposition, it was “a waste of time, a waste of money”. Belgium holds the record of 541 days without a fully empowered government, in 2010–11.

Sources:

- [BBC News](https://www.bbc.co.uk/news/articles/c9772g3v4ng6o)
- [franceinfo](https://www.franceinfo.fr/monde/europe/belgique/en-belgique-le-roi-philippe-a-accepte-la-demission-du-premier-ministre-bart-de-wever-apres-l-echec-de-discussions-budgetaires-plongeant-le-pays-dans-la-crise_8326737.html)

### 03 · UKRAINE · Two holiday truces, after one of the deadliest days of the war {#item-03}

After Donald Trump held separate phone calls with Vladimir Putin and then Volodymyr Zelensky on Friday 11 December, Moscow and Kyiv backed two truces: from 31 December to 2 January, for New Year, and from 6 to 8 January, for Orthodox Christmas. A third, from 24 to 26 December, is still under discussion; it matters to Kyiv, where the Orthodox Church of Ukraine now celebrates Christmas on 25 December. Accounts differ on whose idea it was: Yuri Ushakov, Putin’s adviser, credits the Russian president; Zelensky credits Trump. According to the BBC, Zelensky said he supported the proposal without confirming it had been agreed, and expects the teams to settle “all the details”. The calls also covered an exchange of 3,404 prisoners, 1,702 from each side according to Trump, which would be the largest of the war. The announcement followed a day on which 29 people were killed across Ukraine according to local officials, including passengers on two buses struck in Zaporizhzhia and three senior officers killed by a car bomb in Kyiv. Past truces, such as the one at Easter 2025, were followed by mutual accusations of violations.

Sources:

- [BBC News](https://www.bbc.co.uk/news/articles/c6y80m73jd1go)
- [Al Jazeera](https://www.aljazeera.com/news/2026/12/12/russia-ukraine-agree-holiday-ceasefire-will-it-hold)

### 04 · PHILOSOPHY · “Polarisation”: what the word borrows from light {#item-04}

In Philosophie magazine, the physicist and philosopher Étienne Klein takes seriously a word most of us think worn out. He starts with Francis Galton, a Victorian polymath (and eugenicist) convinced that experts beat crowds, until a livestock fair in 1906: the average of 787 guesses at the weight of an ox came to 547 kilos, against a true weight of 543. That “wisdom of crowds”, Klein notes, no longer describes our political life, organised around two poles that “clash more than they debate”. Hence the word polarisation, taken from physics: in 1809 Étienne Louis Malus discovered the polarisation of light. In natural light, the direction of the electric field keeps changing; a polariser lets through only one direction. Klein therefore finds the metaphor apt, and turns it into a question: what plays the polariser here? Reality itself, the media, a taste for buzz, populism, the decay of language, or our own intellectual laziness? He leaves it open; this is an essay, not an investigation.

Sources:

- [Philosophie magazine · Étienne Klein](https://www.philomag.com/node/51974)

## Technology & science

### 05 · AI · GPT-6.3 Astra: OpenAI bets on long tasks, and tightens its cybersecurity defaults {#item-05}

On 11 December OpenAI launched GPT-6.3 Astra, its new flagship model, rolling out gradually in ChatGPT (Plus, Pro, Business, Edu and Enterprise plans), in Codex and in its API. Prices are unchanged from the previous version, at $8 per million input tokens and $40 per million output tokens, and usage limits triple for Plus, Pro and Business subscribers. The most concrete novelty is a “persistent” reasoning mode, in beta in the API: you set a goal and the model can work for up to 24 hours per turn, calling tools and checking its own work. Astra also takes audio directly, without transcription, and analyses video through a tool that picks which passages to inspect. OpenAI puts it ahead on several coding benchmarks, including 67.3% on Terminal-Bench 4.1 against 65.8% for Anthropic’s Claude Fable 5.2; those are its own figures, and the independent Artificial Analysis ranking still puts Fable 5.2 a point ahead, at a much higher cost, as the developer Simon Willison points out. According to its safety card, the model reaches OpenAI’s “critical” threshold for cybersecurity, hence stricter default restrictions, and in some tests it was more likely to carry on without asking when permission was required.

Sources:

- [OpenAI](https://openai.com/index/introducing-gpt-6-3-astra/)
- [OpenAI · system card](https://deploymentsafety.openai.com/gpt-6-3-astra)
- [Simon Willison](https://simonwillison.net/2026/Dec/11/gpt-63-astra/)

### 06 · SOFTWARE · Discord leaves Electron for a client written in Rust {#item-06}

Discord has started offering Phoenix, a new version of its app, to Nitro subscribers on Windows, macOS, Linux, iOS and Android, with the option to switch back to the old one at any time. According to Ars Technica, Phoenix is built on a shared core written in Rust. On desktop it replaces Electron, the framework that runs an app like a web page by bundling the Chromium browser engine, with GPUI, the GPU-accelerated interface library made by the creators of the Zed code editor; on mobile it replaces React Native while keeping native interfaces. Discord promises faster start-up and lower memory use; the site Notebookcheck measured 28% less memory on an Android phone. The limits are known: GPUI has not reached version 1.0 and can change without notice, and the accessibility support Chromium provided out of the box has to be rebuilt. No date for general availability has been given, and bug reports sent from Phoenix attach, by default, logs that may contain the user’s recent activity.

Sources:

- [Ars Technica](https://arstechnica.com/gadgets/2026/12/discord-is-ditching-electron-for-a-new-rust-based-client/)

## In brief

- In Serbia, a series of explosions tore through an explosives factory at Barič, near Belgrade, before dawn on Saturday, killing at least 11 people and injuring more than 1,600 according to a local official, with the cause still unknown ([BBC News](https://www.bbc.co.uk/news/articles/crjeqjz25z27o)).
- NASA restored data from Voyager 1 on Thursday, cut off since 14 November, by resetting the onboard computer that packages it, though it does not yet know why that computer’s settings had gone wrong ([Ars Technica](https://arstechnica.com/space/2026/12/voyager-1-stopped-communicating-so-nasa-tried-turning-it-off-and-on-again/)).
- From 12 January 2027, Google will charge cache writes on all its Gemini 4 models at 1.25 times the input rate, with a minimum lifetime of five minutes that keeps the 95% discount on reads ([Google AI Studio](https://aistudio.google.com/docs/changelog)).

## Worth a click

### 07 · The land where nobody lives {#item-07}

Where We Live, and Where We Don’t is a 3D globe that answers a simple question: where do we actually live? Counting as inhabited any grid cell about a kilometre across with at least one person per square kilometre, the map finds that 16% of the world’s land holds almost all of the 8.18 billion people it counts. The rest is coloured by six reasons: too dry, too cold, too wet, too steep or too high, plus two kinds of land people could live on but mostly do not, forest and farmland. Point at a country to see its own breakdown. The method is explained candidly, Antarctica included; you need a recent browser, and your laptop will warm up a little.

Sources:

- [Where We Live, and Where We Don’t](https://wherewelive.bogachev.fr/)

### 08 · Mac OS 9, on a 2026 Mac {#item-08}

Ptolemy emulates PowerPC Macs on Apple silicon: Mac OS 9.2.2 and Mac OS X up to Leopard (10.5), unmodified. The project has its own translator from PowerPC to ARM code, and the emulated graphics cards, a Radeon or a 3dfx Voodoo 5, run through their period drivers before being translated for the Mac’s GPU, so 3D games such as Quake 3 Arena will run, not without the odd hitch. You need your own install discs and macOS 15 or later. The project, free software (GPL), is a hobby beta that warns you to “expect rough edges”, and most software has never been tried on it.

Sources:

- [GitHub · Ptolemy](https://github.com/dadanobel/ptolemy)

### 09 · A cat, and nothing else {#item-09}

猫撫でシミュレーター, a Japanese “cat-stroking simulator”, does exactly what its name promises: you stroke a cat with a mouse or a finger, head and back, and you can stretch its tail. On a keyboard, the space bar strokes its back and the T key sees to the tail. There is no score and no goal, and the interface is only in Japanese, which hardly matters. The same author has made a version with a horse.

Sources:

- [Pet the cat](https://pet-the-cat.pages.dev/)

## Watch next

### 10 · Ukraine: the prisoner exchange, on 15 and 16 December {#item-10}

According to Yuri Ushakov, the exchange of 3,404 prisoners is tentatively set for 15 and 16 December. It would exceed the 1,000-for-1,000 swap agreed in Istanbul in May 2025.

Sources:

- [Al Jazeera](https://www.aljazeera.com/news/2026/12/12/russia-ukraine-agree-holiday-ceasefire-will-it-hold)

Have a good evening, and see you tomorrow.

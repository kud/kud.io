---
title: "Newsletter · 24 December 2026"
date: "2026-12-24"
lang: "en"
lede: "Tonight, we look at a question that has become very concrete in Ukraine: who decides what a private satellite network may do in wartime, now that SpaceX has explained the limits it put on Starlink. Then a Dutch court that bans sales of Meta’s smart glasses, and a philosopher with a better way to think about risk. On the science side, papers full of random numbers and a British judge writing instructions for chatbots. And two finds: “grep” for your photos and an open-source music studio written in Rust."
generatedAt: "2026-12-24T18:34:00.000+00:00"
readingMinutes: 8
wordCount: 1655
---

Tonight, we look at a question that has become very concrete in Ukraine: who decides what a private satellite network may do in wartime, now that SpaceX has explained the limits it put on Starlink. Then a Dutch court that bans sales of Meta’s smart glasses, and a philosopher with a better way to think about risk. On the science side, papers full of random numbers and a British judge writing instructions for chatbots. And two finds: “grep” for your photos and an open-source music studio written in Rust.

## Today’s focus

### 01 · UKRAINE · Starlink, or when a company sets the speed of a war {#item-01}

On Wednesday 23 December, SpaceX published a lengthy statement justifying the restrictions it placed on its satellite services in Ukraine in October. Elon Musk’s company says it learned in mid-October that lines supplied to Ukraine might be in use for drone warfare, contrary to the contract. It then limited “the speed of all Starlink-based communications in Ukraine”, setting the default at 80mph, the highest road speed limit in Ukraine. Kyiv, for its part, speaks of a 100mph (160km/h) cap imposed without warning, and Volodymyr Zelensky told the BBC that Ukraine’s interceptor drones could no longer keep up with Russia’s Shaheds.

**The idea** This is not about bandwidth. As Ars Technica points out, the limit applies to the physical speed at which a terminal can move and stay connected: a car gets through, a fast drone drops out. SpaceX runs two services. Starlink, the commercial offer, whose terms forbid military use; Ukraine has authorised more than 350,000 of its terminals, the company says. And Starshield, its militarised version, bought by the US government. The US Air Force bought about 3,500 “Starshield Roaming” lines for Ukraine, limited to use on land and at sea, according to SpaceX, which adds that the Air Force agreed its restrictions were consistent with the contract; the BBC has asked the Pentagon to confirm. The company also says much of the “unauthorised” use ran through civilian terminals, and that it lifted the limits in areas held by Kyiv after finding that some drones were being used defensively. They remain in force in Russian-occupied territory.

The dispute turns on two points. First, the contract: according to Denys Sienik, Ukraine’s chargé d’affaires in Washington, Kyiv understood that “low-speed aerial platforms” were permitted and had received no sign of misuse; he adds that occupation does not change the legal status of those territories, which remain Ukrainian. Second, the decision itself: Elon Musk attributed the limits to the US military and “ultimately” the president, Donald Trump said he was not involved, and the secretary of state, Marco Rubio, pointed to Musk. SpaceX’s statement does not say whether US officials authorised the October restrictions, nor does it address a second disruption Kyiv reported on 12 November, Ars Technica notes. “You expect your enemy to interfere with your activities – you do not expect your allies to regulate what you are doing in the heat of the moment,” Gen Sir Richard Barrons, a former head of operations for the UK armed forces, told the BBC.

SpaceX’s answer is to step out of the decision: it is speeding up the deployment of a constellation of US government-owned satellites, which it expects to be fully operational in Ukraine by the end of March. The underlying question remains: an army that depends on private infrastructure also depends on its owner’s choices.

Sources:

- [Ars Technica](https://arstechnica.com/space/2026/12/facing-congressional-inquiries-spacex-details-its-restrictions-on-starlink-in-ukraine/)
- [BBC News](https://www.bbc.co.uk/news/articles/cxyvv777r1rdo)
- [Al Jazeera](https://www.aljazeera.com/news/2026/12/24/musk-confirms-ukraine-starlink-slowdown-did-kyiv-breach-spacex-contract)

## The essentials

### 02 · PRIVACY · The Netherlands bans sales of Meta’s smart glasses {#item-02}

Amsterdam District Court on Thursday 24 December ordered Meta to stop selling its smart glasses in the Netherlands with immediate effect. In this interim ruling, it found that the company offers the glasses, which carry a camera and an AI assistant, “without sufficiently effective safeguards to protect the privacy of others”. Their resemblance to ordinary glasses and a recording light judged inadequate mean people can be filmed without knowing it; and uncertainty over whether one is being recorded affects how freely people behave in public, according to the court’s summary. Meta is also barred from using recordings of Dutch residents to train its AI models. If it fails to comply, it faces penalties of €100,000 a day from 18 January, up to €10m. The case was brought by the consumer association Consumentenbond and two digital rights groups. Meta will appeal and says its glasses comply with GDPR, the EU’s data protection law. More than seven million pairs were sold last year, according to the Associated Press. Pairs already bought do not appear to be affected, and some people with visual impairments say they use the glasses to have their surroundings described.

Sources:

- [BBC News](https://www.bbc.co.uk/news/articles/cqdrrd642v36o)
- [Al Jazeera](https://www.aljazeera.com/news/2026/12/24/dutch-court-orders-meta-to-halt-sales-of-smart-glasses-over-privacy-fears)
- [The Verge](https://www.theverge.com/tech/1062676/meta-glasses-ban-sales-court-netherlands)

### 03 · IDEAS · Risk is not just a matter of probability {#item-03}

In an essay for Aeon, the philosopher Duncan Pritchard, of the University of California, Irvine, takes on the usual definition of risk as the probability of a feared event. His example is Alex Honnold, the first to climb El Capitan without ropes, in 2017. If risk is only probability, either Honnold was likely to die, which his skill and preparation belie, or his ascent was not risky, which is absurd. Pritchard proposes that the level of risk is set by fragility: how easily things could go wrong. One failed hold is enough, so free solo climbing is risky by nature. Skill acts on what he calls the depth of risk: how likely it is that things go wrong. He draws a lesson for our big decisions, changing career, emigrating, marrying: they stay fragile however well prepared, and care only lowers the odds of failure. It is a thesis, argued by an author who has written a book on it, Tempting Fate (2026), not a demonstrated result; it does help tell boldness from recklessness.

Sources:

- [Aeon](https://aeon.co/essays/to-flourish-you-need-the-right-theory-of-risk)

## Technology & science

### 04 · SCIENCE · “Real” data drawn from a random number generator {#item-04}

Computers do not produce true randomness: their “random” numbers come from a procedure started from a seed, and the same seed always yields the same sequence. Two research-integrity sleuths, Dan Elton, who runs a small non-profit, and Derik Kauffman, founder of a paper-vetting start-up, have turned that property into a test: they compare published data with what common seeds such as 42, 0 or 123 would have produced. According to Ars Technica, they have found hundreds of papers whose data, presented as experimental, appears to have been generated that way. In Nature Communications, which requires authors to publish their data, Elton puts the share of affected papers at 0.073%; Kauffman’s more intensive scan claims 0.45%. Around two-thirds of cases are innocent, such as described simulations or jitter added to a plot, and about 20 authors have told Elton the data was included by mistake. The method has limits of its own: AI-assisted triage, lists published before authors were contacted, which both sleuths now regret, and criticism from researchers who see the work as rushed.

Sources:

- [Ars Technica](https://arstechnica.com/science/2026/12/researchers-find-many-papers-have-randomly-generated-data/)

### 05 · AI & LAW · A British judge writes the ideal prompt for litigants {#item-05}

The Employment Tribunals of England and Wales, which hear workplace disputes, are swamped by AI-written claims. Their president, Judge Barry Clarke, likens the situation to “putting treacle rather than oil into a machine”: applications for “interim relief”, complex and rarely granted, have risen from about 20 a year to “dozens each week”, and applications for reconsideration sometimes arrive within minutes of a judgment. AI tools, he writes, “invent authorities” and describe documents wrongly. Rather than ban them, which he sees as useful for people without a lawyer, whose first language is not English or who are disabled, he has issued 18 pages of guidance and sample standing instructions for chatbots: invent nothing, keep answers short, do not tell the user what they want to hear, and even “avoid Americanisms”. Litigants remain responsible for what they file and must understand it, Ars Technica reports.

Sources:

- [Ars Technica](https://arstechnica.com/ai/2026/12/avoid-americanisms-drowning-in-ai-complaints-uk-judge-suggests-better-prompts/)

## In brief

- Ukraine’s 48-hour Christmas ceasefire is largely holding, Volodymyr Zelensky and Vladimir Putin both say, despite violations Moscow puts at 346; the UK, France, Germany, Italy, Poland and the European Commission are calling for a continuous ceasefire until Orthodox Christmas ([BBC News](https://www.bbc.co.uk/news/articles/cmvggevxrdzno)).
- The United States and China are extending their trade truce, which paused the steep tariffs each side had threatened and was due to expire on 10 January, by six months ([BBC News](https://www.bbc.co.uk/news/articles/cwr55m6j35r9o)).
- A magnitude 6.5 earthquake in Botswana in 2017 has revealed that a 180-million-year-old fault is reawakening inside the Kalahari craton, a 3.7bn-year-old continental core thought too rigid to break apart, according to a study published in the journal Tectonics ([The Guardian](https://www.theguardian.com/science/2026/dec/23/a-37bn-year-old-continental-core-in-botswana-is-rewriting-plate-tectonics)).
- Since 23 December, ChatGPT and Codex can generate sound effects, ambience, music and speech from a text prompt, for paid subscribers on the web and desktop, though not through the API ([OpenAI](https://help.openai.com/en/articles/6825453-chatgpt-release-notes)).

## Worth a click

### 06 · Search your photos the way you search text {#item-06}

rclip bills itself as “grep for images”: type “dog on the beach” in a terminal and it finds the matching photos in a folder, without importing them into a photo library. It relies on a CLIP-style model that places images and text in the same space, and everything runs locally once the model is downloaded. You can also search by example image, or add and subtract queries. It is open source under the MIT licence, for Linux, Windows and Apple silicon Macs. The catches: the first index of a large library can take hours, and previews need a compatible terminal.

Sources:

- [rclip · GitHub](https://github.com/yurijmikhalevich/rclip)

### 07 · Loops, in Rust and open source {#item-07}

LoopCraft is a music production studio written from scratch in Rust: a drum step sequencer, piano roll, pattern playlist, a mixer with sends and sidechains, 16 instruments and 33 effects, plus any CLAP and VST3 plugins you already have. It runs on macOS, Windows, Linux and FreeBSD, and even in the browser through WebAssembly; its project format is documented JSON. Its authors call it “early alpha”, a long way from a mature workstation, and the installers are not yet signed.

Sources:

- [LoopCraft · GitHub](https://github.com/storytold/loopcraft)

## Watch next

### 08 · UKRAINE · Starlink before Congress {#item-08}

Democrats take control of the US Congress on 3 January and may then seek to compel Elon Musk to testify.

Sources:

- [Ars Technica](https://arstechnica.com/space/2026/12/facing-congressional-inquiries-spacex-details-its-restrictions-on-starlink-in-ukraine/)

A merry Christmas Eve to those celebrating, and a gentle evening to everyone else.

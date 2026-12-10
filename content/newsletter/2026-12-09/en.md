---
title: "Newsletter · 9 December 2026"
date: "2026-12-09"
lang: "en"
lede: "Tonight, we look closely at what artificial intelligence has actually proved about Yang–Mills theory, one of the seven Millennium Prize Problems, and what is still open. Then Israel on the eve of a vote that could remove Benjamin Netanyahu, Iran shut down for want of gas, Australia’s first fine against TikTok and a Chinese parable about the art of caring. We also explain what carbon sinks are, before a standard for identifying AI agents and a formal verifier for Rust. And three finds: microfilm’s return, voice dictation that stays on your machine and an essay on open-world games."
generatedAt: "2026-12-09T18:36:00.000+00:00"
readingMinutes: 12
wordCount: 2311
---

Tonight, we look closely at what artificial intelligence has actually proved about Yang–Mills theory, one of the seven Millennium Prize Problems, and what is still open. Then Israel on the eve of a vote that could remove Benjamin Netanyahu, Iran shut down for want of gas, Australia’s first fine against TikTok and a Chinese parable about the art of caring. We also explain what carbon sinks are, before a standard for identifying AI agents and a formal verifier for Rust. And three finds: microfilm’s return, voice dictation that stays on your machine and an essay on open-world games.

## Today’s focus

### 01 · MATHEMATICS · Yang–Mills: what AI has proved, and what is still missing {#item-01}

In 2000, the Clay Mathematics Institute offered a million dollars for each of seven “Millennium Prize Problems”. Before 2026, only one had been solved: the Poincaré conjecture, by Grigori Perelman in 2003. On 9 December, Quanta Magazine took stock of one of the most feared: rigorously constructing the quantum theory of the Yang–Mills field, which describes the force binding particles in the atomic nucleus, and proving that it has a “mass gap”. This autumn, two constructions obtained with AI’s help covered part of the way, without reaching the end.

**The idea.** The approach builds on the ideas of the physicist Kenneth Wilson: chop space into tiny bricks so that calculations which are infinite in the continuum become finite. Step one is to shrink the bricks to nothing and show that the statistical measurements settle on unique values: the field then exists over a small region. Step two extends the region to large distances, with the same demand. The mass gap means that waves in the field need a minimum energy, so the associated particles have a minimum mass.

On 26 October, OpenAI announced that an internal model had produced a proof, which it handed to an independent committee of physicists chaired by David Gross, with Michael Douglas, Arthur Jaffe, Igor Klebanov and Nikita Nekrasov. The formal proof, written in Lean, a language in which a computer checks every deduction, runs to more than a million lines. In its statement of 25 November, the committee summed up the difficulty: the hard question is not whether the formal proof is valid, which a computer settles, but whether the theorem proved is the one announced. The theorem OpenAI first offered was “a bit too weak”; the committee devised stronger tests, which the submission passed, and noted that the earlier work it rests on is not properly credited. It released all the material, stating that the release is not an endorsement. Separately, Ethan Sussman (Northwestern University) and Levent Alpöge, a mathematician at Anthropic, used Claude to extend Tadeusz Balaban’s work: an informal proof of about 1,400 pages, certified in Lean on 20 November.

According to Quanta, step one has now been achieved. For step two, OpenAI’s proof shows only that the measurements stay within a range, not that they converge on unique values. And the mass gap has not moved. John Imbrie calls step one a “huge accomplishment” and step two “a bit of a cop-out”. Antti Kupiainen thinks most specialists now believe the problem is within reach.

**Did you know?** In the 1980s, Tadeusz Balaban spent eight years and hundreds of pages on step one, without quite finishing it. To read OpenAI’s proof, Scott Armstrong (New York University) had dozens of AI agents translate the Lean code: 287 pages of English.

**Further reading.** The Lean proofs and their informal versions are public on GitHub; Roland Bauerschmidt predicts that mathematics will become more like open-source software.

Sources:

- [Quanta Magazine](https://www.quantamagazine.org/ai-comes-for-quantum-field-theory-partially-solving-yang-mills-millennium-problem-20261209/)
- [Shepherding Committee · statement of 25 November](https://www.kitp.ucsb.edu/sites/default/files/4th-Statement-About-Quantum-YangMills-Theory_Nov-25.pdf)
- [GitHub · yang-mills-group](https://github.com/yang-mills-group)

## The essentials

### 02 · ISRAEL · Gadi Eisenkot one vote from replacing Netanyahu, at the price of an ultra-Orthodox deal {#item-02}

Gadi Eisenkot, a former military chief of staff who leads the centre-right Yashar party, signed a coalition agreement on Wednesday 9 December with United Torah Judaism (UTJ), an ultra-Orthodox party long allied with Benjamin Netanyahu. Its seven seats take his “Change bloc” to 54 of the 120 seats in the Knesset, Israel’s parliament, against 46 for Netanyahu’s bloc, according to the BBC. As the election of 27 October gave nobody a majority, President Isaac Herzog had handed Eisenkot the mandate. He needs only a simple majority in the confidence vote scheduled for 15:30 local time on Thursday 10 December, provided the two Arab-led parties, with 19 seats, abstain as they have pledged to. The deal has a political price: according to NBC News, UTJ is seeking a military-service exemption for the ultra-Orthodox and autonomy for its state-funded religious schools, although Eisenkot campaigned to end that de facto exemption, and such a measure would need to get past the Supreme Court, which struck one down in 2024. Netanyahu has called on supporters to rally outside the Knesset and vowed to fight “until the end”. One Yashar lawmaker, Elyasaf Peretz, is threatening to vote against, NBC News reports.

Sources:

- [BBC News](https://www.bbc.co.uk/news/articles/c54gn4yvp32jo)
- [NBC News](https://www.nbcnews.com/world/israel/israels-knesset-confidence-vote-eisenkot-government-netanyahu-rcna613646)

### 03 · IRAN · A country shut down to save gas {#item-03}

Iran declared a one-day closure of government offices and public institutions on Wednesday 9 December, with schools and universities moving online, to conserve fuel and slow a flu outbreak, the government spokeswoman, Fatemeh Mohajerani, announced. According to Iranian officials quoted by the BBC, US and Israeli strikes on gas facilities since the war began on 28 February have cut production by around 130 million cubic metres a day, or 15% less than a year ago. But the National Iranian Gas Company puts the shortfall at more than three times that loss: the shortage is also structural. Years of sanctions have kept foreign investors out, the state has underinvested, and prices set hundreds of times below European levels give households no reason to save energy. The government has cut gas to steel, petrochemical and cement plants, and imposes two-hour power cuts every other day. Official inflation has reached 80.1% and the rial has lost some 75% of its value against the dollar in two years, the BBC reports, against the backdrop of a US naval blockade of Iranian ports.

Sources:

- [BBC News](https://www.bbc.co.uk/news/articles/cm04w2vdw7d0o)
- [France 24](https://www.france24.com/en/video/20261209-economic-asphyxiation-iran-shuts-govt-amid-energy-shortages)

### 04 · SOCIAL MEDIA · Australia fines TikTok, a year into its under-16 ban {#item-04}

eSafety, Australia’s online safety regulator, has fined TikTok A$364,000 (about £184,000, according to the BBC), the first penalty under the law that has barred under-16s from ten social media platforms since 10 December 2025. The offence is not letting children sign up, but failing to hand over documents demanded by the investigation into whether the company takes “reasonable steps” to keep them off. That is the maximum for this type of infringement notice, according to ABC News as cited by The Next Web; paying it is not an admission of liability, and otherwise eSafety may go to court. The communications minister, Anika Wells, called it a “shot across the bow” to big tech, having admitted last week that the ban was “not working as well as I would have liked”. According to the BBC, it is widely accepted that most under-16s who already had accounts are still active on at least one platform, even though almost 30% of children have had an account shut down or deactivated, according to eSafety. The UK will apply a comparable ban from 26 May 2027.

Sources:

- [BBC News](https://www.bbc.co.uk/news/articles/c64gn0jqnp09o)
- [The Next Web](https://thenextweb.com/news/tiktok-esafety-first-fine-australia-under-16-ban)

### 05 · PHILOSOPHY · The seabird, or care that kills with kindness {#item-05}

In the _Zhuangzi_, a Daoist text whose oldest parts date from the 4th century BCE, a seabird lands in the state of Lu. The marquis welcomes it with every honour, a banquet and music; the frightened bird eats and drinks nothing and dies within three days. In an essay published by Psyche on 9 December, the historian Lucas Tse, of All Souls College, Oxford, draws from it a thesis about care: it fails less through lack of effort than through misperception. The marquis fed the bird on what fed him. The “golden rule”, treating others as you would wish to be treated, assumes a symmetry between self and other that should be checked rather than presumed; “symmetry, as imagined in the marquis’s mind, is what killed the bird”. Caring, he argues, is first of all “a perceptual achievement”: waiting, watching, setting aside one’s own yardstick, whether one is looking after an infant, a person with dementia or an animal. The author does not reject the rule, “not always wrong, nor is it always correct”, and admits he cannot tell whether sitting quietly beside his grandmother helped her, or steadied him.

Sources:

- [Psyche](https://psyche.co/ideas/what-an-ancient-chinese-parable-tells-us-about-caring-well)

## Explainer

### 06 · Carbon sinks {#item-06}

**Why it’s in the news.** On 8 December, Carbon Brief published a review of how warming is weakening these natural reservoirs, after forests absorbed only about a quarter of their average annual uptake in 2023 and 2024, mainly because of wildfires, according to the World Resources Institute.

**What it is.** Almost half the CO₂ emitted by human activity stays in the atmosphere; the rest is absorbed by the oceans, about a quarter, and by soils and vegetation, around 30% each year. These sinks slow warming, but warming weakens them: drought, fire and heat reduce photosynthesis and release carbon from soils, while a warmer ocean dissolves less CO₂. The Global Carbon Budget estimated in 2023 that climate change had already reduced the land sink by 15%, and the boreal forest sink has shrunk by more than a third in three decades. The ocean, by contrast, has absorbed more each year since the 1960s. According to the IPCC, the UN’s panel of climate scientists, the sinks would absorb about 70% of emissions in the lowest-emission scenario, but only 38% in the highest. Carbon-cycle feedbacks remain one of the largest sources of disagreement between climate models.

Sources:

- [Carbon Brief](https://interactive.carbonbrief.org/carbon-sinks-explainer/index.html)

## Technology & science

### 07 · AI AGENTS · An identity of its own for every agent {#item-07}

When an AI agent calls a tool, it often does so with a shared access key: there is no telling which agent is calling, each has more rights than it needs, and revoking one means changing the key for all. A draft standard, the Workload Authorization Grant, proposes another way. Submitted to the IETF, the body that standardises internet protocols, this individual draft (version 02, 2 November 2026), not adopted by a working group, is co-written by engineers from Anthropic, OpenAI, Okta, Defakto Security and Ping Identity. It builds on OAuth, the web’s authorisation protocol: the platform hosting the agent signs a token naming that agent by an identifier that is never reassigned; the agent presents it to the tool’s authorisation server, configured once to trust that platform, which grants limited access under its own rules. The draft covers only agents acting on their own behalf, not on a user’s. Anthropic put it into beta in its managed agents on 8 and 9 December, and names the MCP servers, the connectors between agents and tools, of Datadog and PostHog among the first to accept it.

Sources:

- [IETF Datatracker](https://datatracker.ietf.org/doc/draft-carleton-workload-authz-grant/)
- [Claude · Workload Authorization Grant](https://claude.com/resources/articles/workload-authorization-grant)
- [Claude Platform · release notes](https://platform.claude.com/docs/en/release-notes/overview)

### 08 · RUST · Anneal brings formal verification to “unsafe” code {#item-08}

Rust guarantees memory safety for ordinary code, but not inside blocks marked _unsafe_, where the programmer vouches for correctness. Google has published Anneal on GitHub, a formal verifier that aims to make those promises machine-checkable, along with correctness properties the developer defines. You give it the program, a specification and a proof: Anneal translates the Rust compiler’s intermediate representation (MIR) into Lean 4, and Lean’s kernel checks the proof. The limits are stated plainly: the project calls itself “alpha” and “not yet a trustworthy oracle” of program correctness, specifications are for now written in Lean rather than Rust, code outside Rust’s abstract machine, such as calls into other languages or inline assembly, has to be taken on trust, and full proofs so far cover only pointer-free code.

Sources:

- [GitHub · google/anneal](https://github.com/google/anneal)

## In brief

- An outage at Amadeus, the Spanish travel-booking software provider, led to more than 110 flight cancellations in Japan on Wednesday; the company blames a change to its infrastructure configuration, not a cyberattack ([BBC News](https://www.bbc.co.uk/news/articles/cqkg5p9w8970o)).
- Codex 0.175, OpenAI’s coding agent, can launch cloud tasks from a script with “codex exec --cloud” and drops the old “codex cloud” and “codex apply” commands ([GitHub · openai/codex](https://github.com/openai/codex/releases)).
- Claude Code 2.1.340 now asks before every file move in accept-edits mode, so unattended runs need an explicit allow rule ([GitHub · anthropics/claude-code](https://github.com/anthropics/claude-code/releases)).

## Worth a click

### 09 · Five centuries on a reel {#item-09}

Kodak is going back into microfilm, the 16 mm or 35 mm reels that reproduce documents in miniature and can be read with a magnifying glass. The company promises a 500-year life “when processed and stored to archival standards”, and pitches it as an analogue backup, safe from cyberattacks and software migrations. The market lost its last major supplier, Fujifilm, in 2025, to the point that the US Library of Congress sped up its move away from the medium. Whether Kodak sticks with it is another matter, having already stopped once in 2023, according to Ars Technica; worldwide distribution, through the British firm Genus, is due to start in 2027.

Sources:

- [Kodak](https://www.kodak.com/en/company/press-release/kodak-revives-microfilm-for-long-term-records-preservation)
- [Ars Technica](https://arstechnica.com/gadgets/2026/12/kodak-revives-microfilm-production-as-analog-backup-with-500-year-shelf-life/)

### 10 · Dictation that never leaves the room {#item-10}

Hex is an open-source voice dictation app (MIT licence): hold a shortcut, speak, and the text appears wherever your cursor is. Transcription runs entirely on your machine, with a choice of models including Parakeet, Whisper large-v3-turbo and Qwen3-ASR, and you can set your own vocabulary or automatic replacements. It runs on Apple silicon Macs with macOS 15 or later, with betas for Windows and Linux; on the Mac, it can transcribe meetings too if you switch that on. The first launch downloads a model, and the project takes no code contributions, only issue reports.

Sources:

- [GitHub · anomalyco/hex](https://github.com/anomalyco/hex)

### 11 · The open world as a theme park {#item-11}

In an essay published by La Vie des idées on 8 December, Thomas Morisset asks what we really do in an open-world video game, from _Shenmue_ to _A Short Hike_ by way of _Euro Truck Simulator 2_. His answer: we invest our time as in a theme park, choosing where to spend it in the hope of a reward, and the image produces not the “shock” Walter Benjamin attributed to cinema but a “fade”. The author leaves the awkward questions open, such as whether actions measured in numbers are alienating, and concedes that completing quests out of habit can become “rather boring”.

Sources:

- [La Vie des idées](https://laviedesidees.fr/Jouer-en-monde-ouvert)

Have a good evening, and see you tomorrow.

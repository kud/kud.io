---
title: "Newsletter · 25 December 2026"
date: "2026-12-25"
lang: "en"
lede: "Tonight, we tell how a backdoor spent a year hidden in anacron, a small tool found on many Linux machines, before it was spotted on Christmas Eve. Then Finland, which very probably shot down a Russian cruise missile, and the US chip law that has Beijing raising its voice. An idea to ponder: what skateboarders see in a city. On the technical side, the “Reject all” button put to the test and the Christmas Ruby, before two finds: an open-source sync client and a pixel art editor."
generatedAt: "2026-12-25T18:38:00.000+00:00"
readingMinutes: 9
wordCount: 1824
---

Tonight, we tell how a backdoor spent a year hidden in anacron, a small tool found on many Linux machines, before it was spotted on Christmas Eve. Then Finland, which very probably shot down a Russian cruise missile, and the US chip law that has Beijing raising its voice. An idea to ponder: what skateboarders see in a city. On the technical side, the “Reject all” button put to the test and the Christmas Ruby, before two finds: an open-source sync client and a pixel art editor.

## Today’s focus

### 01 · OPEN SOURCE · A backdoor in anacron, hidden in an error message {#item-01}

On Thursday 24 December, a Google security team disclosed on oss-security, the list where Linux distributions discuss vulnerabilities, that it had found a backdoor in anacron during an audit of Debian packages. Anacron runs the scheduled jobs (backups, clean-ups) that a machine missed while it was switched off, and it runs with administrator rights, as root. Versions 2.3-46 to 2.3-53 of the Debian package are affected. The code was added in December 2025, presented as the fix for a bug reported by the very person proposing the change: a new feature meant to check the hashes of anacron’s files.

**The idea** The trick lives in an error message. Among the texts shown when a configuration line is invalid is a string that looks like a sample hash; in fact it holds, encoded, the SHA-256 hash of one specific payload. If a file named /tmp/anacron- followed by seven characters exists, is exactly 4KB and matches that hash, anacron runs its contents as a mail command, and therefore as root, while hiding the job from its logs. The researchers confirmed the mechanism by swapping in their own hash. They do not know what the expected payload contained and assume a first stage that installs more. To use it, an attacker must already be able to write that file on the machine: it is a privilege escalation, not a remote way in, as participants on the list noted.

The Google team says it alerted Debian on 23 December. The next day Debian removed the code and released version 2.3-53.1, now in testing according to the package tracker. According to the same tracker, the stable release ships anacron 2.3-43, outside the affected range: the problem mainly concerned testing and unstable, the development branches, and the systems that follow them. According to a message on the list, Ubuntu 26.04 LTS, the long-term support release, and earlier ones are not affected. That leaves the question of who did it. The security researcher Michal Zalewski suggests a patient actor, “probably intelligence”, and is puzzled that such an out-of-place addition was accepted; he wonders whether the maintainer’s account was compromised. Nothing yet settles it. The engineer Florian Weimer adds some context: anacron’s last official release dates from 2000, and tools of this kind, abandoned by their authors, live on through the distributions. That quiet maintenance, in few hands, is what offers the foothold.

**Key dates**

- **2000**: anacron 2.3, its last official release.
- **March 2024**: discovery of a backdoor in the xz compression library, planted upstream, in the project’s own releases.
- **December 2025**: the booby-trapped code enters the Debian package.
- **24 December 2026**: public disclosure and removal of the code.

**Further reading** The [2024 report on xz](https://www.openwall.com/lists/oss-security/2024/03/29/4), to compare two attacks from the same family.

Sources:

- [oss-security · Google Security report](https://www.openwall.com/lists/oss-security/2026/12/24/12)
- [oss-security · Debian security team reply](https://www.openwall.com/lists/oss-security/2026/12/24/20)
- [oss-security · Michal Zalewski](https://www.openwall.com/lists/oss-security/2026/12/24/22)
- [oss-security · Ubuntu status](https://www.openwall.com/lists/oss-security/2026/12/25/1)
- [oss-security · Florian Weimer](https://www.openwall.com/lists/oss-security/2026/12/25/6)
- [Debian · anacron package tracker](https://tracker.debian.org/pkg/anacron)
- [LWN](https://lwn.net/Articles/1116500/)
- [oss-security · xz report (2024)](https://www.openwall.com/lists/oss-security/2024/03/29/4)

## The essentials

### 02 · FINLAND · A Russian missile, probably, shot down over Finland {#item-02}

On Wednesday 23 December, a flying object crossed Finland’s eastern border at 11.18am; F/A-18 Hornet fighters followed it and shot it down at 11.55am over a forested area about 20km from Pihtipudas, in the centre of the country, according to the public broadcaster Yle. Nobody was hurt. On Friday, President Alexander Stubb said it was “highly likely” an armed Russian cruise missile launched from a bomber, a Kh-101, according to the AFP, AP and Reuters news agencies. The model flies low to evade radar and can carry a 450kg warhead; it has been used extensively against Ukrainian cities. According to the Finnish authorities, air traffic controllers in St Petersburg warned of its approach, and it spent about 35 minutes in Finnish airspace. Stubb said nothing suggests Finland was targeted and that the country faces no direct military threat; the foreign minister, Elina Valtonen, has summoned Russia’s ambassador, and the Kremlin says it will await the investigation before commenting. According to the air force commander, this would be the first engagement with a hostile target on Finnish soil since the Second World War. Finland, a Nato member since 2023, shares a 1,340km border with Russia.

Sources:

- [Yle](https://yle.fi/a/74-20263893)
- [Al Jazeera](https://www.aljazeera.com/news/2026/12/25/finland-says-it-likely-shot-down-an-armed-russian-cruise-missile)

### 03 · CHIPS · America’s chip law puts the truce with Beijing in doubt {#item-03}

The US Congress passed a law this week tightening chip exports: stricter licensing, a requirement to keep track of where exported chips end up, and wider controls on the machines used to make them. Donald Trump said on Thursday evening that he would sign it. In an unusually direct statement, China’s commerce ministry says the law “seriously interferes with the sovereignty of other countries” and, if implemented, will cause “massive disruption and chaos” in supply chains; China promises “resolute countermeasures”. Trump had himself told the Wall Street Journal that the laws would “likely cause a large-scale trade war, and worse”, while stressing that “a lot of the details are up to the president”. Allies are caught up too: the European Union and Japan have criticised it, the Dutch firm ASML, which makes the most advanced chipmaking machines, warns that its less advanced equipment and maintenance services could be affected, and the EU Chamber of Commerce in China worries that its members will be caught between US penalties and Chinese retaliation. All this comes days after China and the US extended their trade truce by six months, the BBC reports.

Sources:

- [BBC News](https://www.bbc.co.uk/news/articles/c9x22ny8pjpno)

### 04 · IDEAS · Seeing the city with a skater’s eye {#item-04}

Where a passer-by sees a handrail, a skateboarder sees a possible trick. In an essay for Psyche magazine, the philosophers Andrei Buckareff (Marist College) and Brian Glenney (Norwich University) start from that experience, the “skater’s eye”, to argue a point about perception. They draw on the psychologist James J. Gibson’s notion of affordances: we perceive possibilities for action in our surroundings, not just shapes. What each skater considers skateable depends on their body, ability and history; yet these individual ways of seeing resemble one another, because they are acquired through a shared, social practice. The authors borrow from the psychologist Cecilia Heyes the idea of a “cognitive gadget”, a cultural skill built on general abilities, like reading. Their strongest point is about risk: “Absent the risk, the skill will never be acquired nor be reliable.” It is a conceptual thesis, fed by examples rather than experiments; their conclusion that any virtual practice is only “an imitation” is asserted more than shown. The essay is a fine way into embodied cognition, and another way to look at street furniture.

Sources:

- [Psyche](https://psyche.co/ideas/what-does-it-take-to-see-the-world-with-a-skaters-eye)

## Technology & science

### 05 · PRIVACY · “Reject all” does not always stop the tracking {#item-05}

In Europe, a website must get your consent before switching on non-essential trackers. OpenDingo, a free service that grades websites on security and privacy, set out to check whether the “Reject all” button is respected. In November and December, its crawler visited 40,215 sites from the European Union. Of the 9,260 sites where the refusal was confirmed, 3,877, or 41.9%, kept loading well-known trackers after the click. The problem often starts earlier: 49.5% of the sites tested loaded a tracker before any choice was made, and 59.5% of sites with a banner did so while it was still waiting for an answer. After a refusal, Google Analytics appeared on 14.9% of the sites concerned, Meta Pixel on 8.2% and Microsoft Clarity on 6.6%. Sites on European domains did a little better (34.3% persistent tracking) than .com sites (43.7%). The study presents these figures as a lower bound, since it counts only the best-known services. Two caveats: OpenDingo is promoting its own reading of the problem, and, as Les Numériques points out, seeing a tracker load is not enough to prove a breach of GDPR, the EU’s data protection law.

Sources:

- [OpenDingo · study](https://opendingo.com/research/2026-11-popular-websites)
- [Les Numériques](https://www.lesnumeriques.com/societe-numerique/refuser-tous-les-cookies-ne-suffit-plus-42-des-sites-continuent-de-vous-pister-avec-des-traceurs-n269882.html)

### 06 · PROGRAMMING · Ruby 4.1, the Rubyists’ Christmas present {#item-06}

As every 25 December, the Ruby language has published its annual release. Ruby 4.1 highlights three areas. Memory first: on the railsbench benchmark it uses 96MB, 16% less than Ruby 4.0. Parallelism next: the garbage collector now runs separately for each Ractor, Ruby’s unit of parallel execution, and the team reports one test running eight times faster with 16 Ractors, though Ractors remain experimental. Finally, ZJIT, the new just-in-time compiler, is declared ready for production: faster than its predecessor YJIT on 30 of 49 benchmarks, but about 3% slower on average on the 16 closest to real applications. Ruby also gains post-quantum cryptography, designed to withstand future quantum computers, provided it is built against version 3.5 or later of the OpenSSL encryption library: RubyGems now creates ML-DSA signing keys for gems by default. A few changes may break existing code, such as regular expressions now being frozen, and some libraries change status or leave the default distribution.

Sources:

- [Ruby · release announcement](https://www.ruby-lang.org/en/news/2026/12/25/ruby-4-1-0-released/)
- [LWN](https://lwn.net/Articles/1116502/)

## In brief

- Ukraine’s 48-hour Christmas truce is holding despite more than 3,000 violations alleged by Moscow and more than 500 by Kyiv, with no major strikes reported; the Kremlin says it intends to respect the next two truces but resists a continuous ceasefire ([BBC News](https://www.bbc.co.uk/news/articles/c6eww2r589vzo)).
- At least 115 people have died this week in floods in Kinshasa, in the Democratic Republic of Congo, local officials say, amid fears of a cholera outbreak ([BBC News](https://www.bbc.co.uk/news/articles/cmx22n1ekdz3o)).
- In Bolivia, military divers rescued 26 miners trapped underground for two days after a river flooded by El Niño rains blocked their exit; one miner died ([The Guardian](https://www.theguardian.com/world/2026/dec/24/bolivian-miners-trapped-by-el-nino-floods-rescued-after-two-days-underground)).

## Worth a click

### 07 · Your clouds, with no middleman {#item-07}

DriveCraft syncs your OneDrive, Google Drive, Dropbox and other cloud files into a single folder, with real local copies and two-way sync. Under the bonnet it relies on rclone, the go-to command-line tool, and adds a window, a tray icon and safety checks: nothing downloads until you say so, a conflict keeps both versions, and no server or telemetry sits in between. It is open source, written in Rust, for macOS, Windows and Linux. It is a young project: the Windows installer is unsigned, Google Drive requires you to create your own Google app, and deletions propagate everywhere, hence the advice to keep backups.

Sources:

- [DriveCraft](https://drivecraft.fabrizioballiano.com/)

### 08 · Sprites, pixel by pixel {#item-08}

Microsprite is a pixel art and animation editor that runs in the browser: pen, fill, dithering, mirror drawing, frames with the previous one shown faintly underneath, then export as a GIF or a sprite sheet. Its twist: you can connect it to Claude, ChatGPT or Cursor through MCP, the protocol that links assistants to tools, ask for a sprite in a chat and find it waiting in the editor. What an AI draws is a draft to touch up, and the connection needs an account. The site bills itself as free, with a demo that makes you want to start drawing.

Sources:

- [Microsprite](https://microsprite.com/)

A merry Christmas to those celebrating, and a gentle evening to everyone.

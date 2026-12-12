# customersuccess-videogame spec (P2, working name "Sweep")

ID format: `P2-M<milestone>-<NN>`. Never renumber or reuse. Dropped lines stay, marked `DROPPED: <reason>`.
Tests cite IDs in their names. PRs list `Implements: <IDs>`.

Project: P2 "Sweep" (working name). Public repo on carderda, TypeScript. No edexia code or data anywhere in it.

## Goal
A low-cognitive-load, game-like customer success sim set in a seeded edtech universe. The player "becomes" a teacher, student or admin by popping icon thought bubbles that change as they move through a few day moments. They sweep a chapter of accounts, then end with an action list, a gaps list and a team insight digest. Realising what a person thinks must come from play and iconography, not reading panels.
Done = tests, CI, README with architecture, live link, 60-90 second demo.

## Out of scope (first build)
Real data adapters. Network layer (states, dioceses, IT approval gate). Other domains beyond edtech. Profile write-back. Free-roam world map. Fully polished art.

## M0 Repo and scaffold
- P2-M0-01 Repo and scaffold
  - mode: AFK | blocked-by: none | parallel-safe: yes
  - Public repo, TypeScript, CI running tests, README skeleton, data-contract note stating "no real data".
  - Acceptance: CI green on an empty-but-wired test; README opens with the architecture sketch placeholder. Test account: N/A (no auth).

## M1 First playable sweep
- P2-M1-01 Data contract
  - mode: AFK | blocked-by: P2-M0-01 | parallel-safe: no
  - One fixed shape for Profile (person, role, facts with source and confidence), Account (school, attributes for each lens), and Events. One source interface; the seed is the first implementation so a real adapter can slot in later. No write path exists.
  - Acceptance: tests load the seed through the interface; attempting to write a profile fails by design; swapping in a stub second source passes the same tests.
- P2-M1-02 Seed universe
  - mode: HITL (Carson checks realism and the planted patterns) | critical: yes (public repo must hold no real data) | blocked-by: P2-M1-01 | parallel-safe: yes
  - About 6 schools, about 20 people (teacher, student, admin). Every account carries risk, location and institution-type attributes. Facts are authored so that (a) some derivable insights exist, (b) some facts are deliberately missing (gaps), (c) at least one shared trait is planted per lens grouping.
  - Acceptance: a scan test confirms no real names, emails or edexia strings; a coverage test confirms each lens yields at least 2 chapters and at least one planted pattern per lens.
- P2-M1-03 Lens and chapters
  - mode: AFK | blocked-by: P2-M1-02 | parallel-safe: yes
  - Group accounts by the chosen lens into chapters; compute progress %; guided order within a lens is chapter by chapter.
  - Acceptance: tests for each lens; visiting a person moves progress; the sweep is complete only when every chapter is complete. Walkthrough as player: pick lens, see chapters and 0%.
- P2-M1-04 Bubble engine
  - mode: AFK | blocked-by: P2-M1-02 | parallel-safe: yes
  - Given a person and the current day moment, returns bubbles (icon kind, thought, evidence refs, confidence). Missing evidence returns a gap bubble. Deterministic.
  - Acceptance: tests that the same moment gives the same bubbles; every thought cites at least one fact; no thought exists without evidence or a gap marker.
- P2-M1-05 Day moments
  - mode: AFK | blocked-by: P2-M1-04 | parallel-safe: no
  - A few seeded moments per person (e.g. teacher grading at night, admin renewal question). Choices move the person to the next moment and change the bubble set.
  - Acceptance: tests that different choices produce different bubble sets; a person's full pass is finite and ends.
- P2-M1-06 Chapter-end noticing
  - mode: AFK | blocked-by: P2-M1-03, P2-M1-04 | parallel-safe: no
  - Step 1: open-ended "what did you notice" captured from the player first, with no suggestions shown. Step 2: only then the game proposes shared traits across the chapter's people; player accepts or rejects each; accepted ones are flagged game-suggested.
  - Acceptance: proposals are not computable or visible before step 1 is submitted; proposals match planted patterns in the seed; rejected proposals do not enter the digest.
- P2-M1-07 End-of-sweep outputs
  - mode: AFK | blocked-by: P2-M1-06 | parallel-safe: yes
  - Produces: action list, gaps found, team insight digest, exportable as markdown. Nothing is written back to any profile.
  - Acceptance: a scripted full sweep ends with all three outputs non-empty; gaps list equals the gap bubbles the player actually met.

## M2 Living town map
Design: `docs/design/map.html` (approved by Carson 11 Dec 2026). Only schools and teacher/admin homes are drawn. Information only: no points, quizzes or guesses.
- P2-M2-01 Town map
  - mode: AFK | blocked-by: P2-M1-02 | parallel-safe: no
  - One map with three areas you can see: metro (a coastal city in blocks), regional (green paddocks), remote (red dirt and scrub). One highway runs through all three and is drawn over every smaller road. Each school sits in its location's area with its staff homes around it, joined by roads that read as roads: sealed in metro and regional, dirt tracks in remote, square-cornered, never crossing the highway outside metro. A key explains every mark. Any school without a hand-placed spot still gets one inside its area.
  - Acceptance: every school and every teacher and admin is placed inside its own location's area, no two homes overlap, and every home has a road to its school; the key lists every mark on the map. Walkthrough as player: the map shows the three areas and every school.
- P2-M2-02 Day clock
  - mode: AFK | blocked-by: P2-M2-01 | parallel-safe: no
  - A clock from 6 am to 11:30 pm the player can drag or play. Each person is at school, on the way, home, still working at home, or asleep. Teachers leave at 3:30 pm, admins at 5 pm. Someone whose profile says they mark after 9 pm shows a bright glowing window and a moon after 9 pm; others show a plain lit window in the evening and dark when out or asleep. City staff walk; everyone else drives. Hovering or focusing a home shows the person, what they are doing at that time and, when working late, the evidence words with their source. Night darkens the map.
  - Acceptance: tests for each status at set times for a teacher, an admin and a late worker; the late glow appears only for people whose facts say so. Walkthrough as player: drag to 9:40 pm and see glows only at late workers' homes.
- P2-M2-03 Risk signals and labels
  - mode: AFK | blocked-by: P2-M2-01 | parallel-safe: yes
  - A high-risk school has a small fire on its roof, a medium-risk school a plume of smoke, a low-risk school neither. Label buttons (None, Risk, School type) tag every school sign with its risk or type. Hovering or focusing a school shows its location, type, risk, weeks to renewal and how many of its staff you have played.
  - Acceptance: fire exactly on high-risk schools and smoke exactly on medium-risk ones; each label shows the right word on every sign.
- P2-M2-04 Roam
  - mode: AFK | blocked-by: P2-M2-01, P2-M1-05 | parallel-safe: no
  - The map is the hub. Clicking any school, in any order, opens that school's comic page (today's page, one school); a button returns to the map. Progress counts teachers and admins played across the town. A person mid-day must finish before the player leaves the page.
  - Acceptance: any school can be opened first; people at a school can be played in any order; progress moves on each finished day; the map marks played people.
- P2-M2-05 Pins and closing note
  - mode: AFK | blocked-by: P2-M2-04, P2-M1-06, P2-M1-07 | parallel-safe: no
  - The player can pin a short note at any time on the map; each pin keeps the clock time it was pinned at. Once one person has been played, Finish opens the closing note: the player's own words first, with no hints. Only then does the game propose shared traits among the people played, grouped by risk, location and school type; the player keeps or drops each. The digest includes the closing note and pins (you noticed), kept proposals with their proof (game-suggested), and lists schools not visited.
  - Acceptance: no proposal exists before the closing note is submitted; proposals cover only people played; dropped ones stay out of the digest; pins appear in the digest with their time; unvisited schools are listed.

## M3 Map signals
Design: `docs/design/signals.html` (A + C, approved by Carson 11 Dec 2026; smoke style C "fading trail" picked the same day). New marks are drawn in the map's own pixel vocabulary, folded into existing objects where possible. Map signals show only facts a CS person already has on file; traits the player is meant to discover appear only after the player has found them.
- P2-M3-01 Renewal on the sign
  - mode: AFK | blocked-by: P2-M2-03 | parallel-safe: yes
  - Every school's sign has a renewal row under its name: "RENEWS IN n WK", filled orange when n is 10 or fewer. A school with no renewal date on file shows a grey "RENEWAL DATE ?" instead (a gap, not a guess).
  - Acceptance: each seed school's sign shows its weeks from the source; exactly the schools with 10 weeks or fewer are orange; a school without a date shows "RENEWAL DATE ?".
- P2-M3-02 Contact marks
  - mode: AFK | blocked-by: P2-M2-01 | parallel-safe: yes
  - A home whose person has a support ticket on file shows a mailbox with its flag up. A home whose person has a renewal call or email on file shows a speech tab. Hovering or focusing the home adds one line per mark: what it is, its date and the detail on file. Marks come only from events on file, never from profile traits.
  - Acceptance: exactly the people with a support_ticket event show a mailbox, and exactly those with a renewal_call or email event show a speech tab; the hover line quotes the event's date and detail.
- P2-M3-03 What you found
  - mode: AFK | blocked-by: P2-M2-04 | parallel-safe: no
  - After a person's day is played, a small tab over their roof shows the comic's own icons for the kinds of bubble the player popped there (up to three, in the order worry, time, gap, AI, trust, pride; gaps in grey). Nothing shows before they are played, and kinds the player never popped are not shown. Hovering the home adds "you found: …".
  - Acceptance: no tab on any unplayed home; after playing a person, the tab holds exactly the popped kinds (at most three, in order); a person played without popping anything shows no tab.
- P2-M3-04 Fire and smoke
  - mode: AFK | blocked-by: P2-M2-03 | parallel-safe: yes
  - The fire is a bigger pixel flame (about twice its M2 size) with a red edge, orange body and yellow core. Smoke is a fading trail of three soft puffs with no outline, each bigger and paler than the one below, rising from the school's top-left corner, dark enough at the roof to stand out on city grey and red dirt. Both still animate gently and stop with reduced motion.
  - Acceptance: fire stays exactly on high-risk schools and smoke on medium-risk ones; neither overlaps another school, home or its label; headless screenshots on metro, regional and remote ground, at noon and 9:40 pm, show both clearly.
- P2-M3-05 Key
  - mode: AFK | blocked-by: P2-M3-01, P2-M3-02, P2-M3-03 | parallel-safe: no
  - The key gains the renewal row, the mailbox, the speech tab and the "what you found" tab, and shows the new fire and smoke.
  - Acceptance: the key lists every mark on the map, including the four new ones.

## M4 Weekly town
Direction set by Carson 12 Dec 2026 after four adversarial reviews (software engineer, CS manager, head of CS, game designer). Purpose: understand customers over time. The player becomes each person for their week, then steps back as the CSM. The world stays invented (public repo, no real data) and moves on a simulated live feed pinned to the real calendar. Information, not outcomes: no score, no win or lose, no replaying a week to chase a renewal. Designs: `docs/design/pins.html` (ledger, direction B) and `docs/design/sentiment.html` (thermometer, direction B). Every UI line is checked at 1280x800 and 390x844.
- P2-M4-01 Simulated term
  - mode: HITL (Carson checks the arcs read true) | critical: yes (public repo must hold no real data) | blocked-by: P2-M1-02 | parallel-safe: no
  - The town runs a scripted term of 10 weeks pinned to the real calendar: the current week comes from today's date and the term's start date, and each real day releases that day's data. Every week, every playable person has data: task activity by task type (marking essays, quizzes, feedback, reports, lesson prep) as on the platform with AI, on the platform by hand, or off the platform; their own words (tickets, emails, call notes); and any survey answer. A quiet week is data too ("no logins this week", "same use as last week"). Each person follows an arc across the term (e.g. against the platform in week 1, warming by week 3, settled by week 6 because of a named cause). Planted patterns are noisy: each holds for most of its group, has at least one counter-example, and comes with a base rate outside the group.
  - Acceptance: the same date always gives the same week and the same data; every person has a record for every released week; data dated after today is never shown; a coverage test shows each planted pattern has at least one counter-example and a base rate; the scan test still finds no real names, emails or edexia strings.
- P2-M4-02 Weeks: catch up or skip ahead
  - mode: AFK | blocked-by: P2-M4-01 | parallel-safe: no
  - Played weeks are locked: no redo. If weeks were missed (it's week 8, last played week 4), the player either plays the earliest missed week (5) or skips ahead to any released week (6, 7 or 8). A skipped week stays skipped and shows as skipped in the log. A weeks scrubber sits above the map; inside a week, the day clock works as today.
  - Acceptance: a finished week can't be replayed; from week 4 played and week 8 current, exactly weeks 5–8 are offered; skipping to 7 marks 5 and 6 skipped; future weeks can't be opened. Walkthrough as player at both widths.
- P2-M4-03 School facts
  - mode: AFK | blocked-by: P2-M4-01 | parallel-safe: yes
  - Each school carries: seats bought vs teachers active this week, usage trend (up, flat or down over the last 3 weeks), champion, renewal signer, last contact with each, contract value and an expansion signal (another department or a sister school). Shown on the school's hover and at the top of its page; the renewal row on the sign stays. A fact the data can't give is a gap ("signer ?"), never a guess.
  - Acceptance: each fact matches the term data for the chosen week; an unknown signer shows as a gap; trend changes when the week changes.
- P2-M4-04 Risk from signals
  - mode: AFK | blocked-by: P2-M4-01, P2-M4-03 | parallel-safe: yes
  - Risk is worked out each week from the signals, not set in the seed: weeks to renewal, signer known or not, usage trend, open tickets and the people's warmth. Fire and smoke follow it, so they can grow or die down week to week. The school's hover and the key give the top two reasons (e.g. "no known signer · renews in 6 wks").
  - Acceptance: a rule table test covers every input; an unknown signer within 10 weeks of renewal is at least medium; risk changes on the map when the week changes; every fire or smoke has two reasons on hover.
- P2-M4-05 Task strip
  - mode: AFK | blocked-by: P2-M4-01 | parallel-safe: no
  - Replaces day moments and their choices. A person's week is one screen: a strip of their tasks on the day clock, each marked on the platform with AI, on the platform by hand, or off the platform. Bubbles over the person explain why; tapping a bubble shows the thought at once in a large balloon (no second hover), with source and confidence under it. A school opens as one page with its people's strips stacked, so a full weekly sweep takes far fewer clicks than today's ~195. Everyone counts every week: a quiet or unchanged week is shown as a signal, not skipped.
  - Acceptance: every task in the week's data appears on the strip with the right mark; tapping a bubble shows its words with no further action; a whole school can be swept from one page; a scripted full weekly sweep takes at most 60 clicks; no choice buttons remain.
- P2-M4-06 Warmth thermometer
  - mode: AFK | blocked-by: P2-M4-01 | parallel-safe: yes
  - Each person gets a weekly warmth toward the platform (cool, mixed, warm), read from their own words, usage shifts and survey answers. Shown as a thermometer: the tube fills cool blue, amber or warm orange; a grey bulb with "?" means no evidence that week. Hover or focus shows the 2–3 pieces of evidence behind it, so it is never a bare verdict. The marks explain themselves: no symbol that needs a key.
  - Acceptance: tests that each person's warmth follows their arc's evidence; a week with no evidence shows "?"; every warmth has evidence on hover. Pixel review at both widths.
- P2-M4-07 School ledger and margin notes
  - mode: AFK | blocked-by: P2-M4-02, P2-M4-06 | parallel-safe: no
  - Each school has a ledger: rows are its people, columns are weeks (skipped weeks marked, future weeks hatched), each cell holds the thermometer. Pins become margin notes written in this week's cell for a person. The view is one school, so rows never repeat the school name. A house mark beside each name lights that home on the map on hover or focus. Replaces the free pin box under the map.
  - Acceptance: a note written for a person in week 3 shows in their week-3 cell and in the digest; hovering a row's house mark lights exactly that home; skipped and future weeks look different from played ones.
- P2-M4-08 CSM move, bets and reactions
  - mode: AFK | blocked-by: P2-M4-05, P2-M4-06 | parallel-safe: no
  - At the end of a school's week, the player steps back as the CSM: they pick a move for the school from a short list (e.g. book a check-in, offer a training, send a guide, escalate to the signer, wait) with an optional line of their own, and bet each person's warmth for next week. Next week the ledger shows the bet as a dashed line on that person's thermometer beside the actual warmth, and the people react to the move in their own words, as written in the term script. No score, no right answer, no undo.
  - Acceptance: a bet made in week 3 shows as a dashed line in week 4; the reactions shown match the move picked; nothing anywhere ranks or scores the player's bets; a week's move can't be changed once the week is finished.
- P2-M4-09 Week opener
  - mode: AFK | blocked-by: P2-M4-02, P2-M4-08 | parallel-safe: yes
  - Each week opens on the player's open bets from last week ("You expected Dana to warm up after the PD offer") and the week in numbers across the town (people, tasks on the platform vs last week, new tickets, survey replies). Week 1 opens on one framed line; each map icon is taught the first time it matters, and the key folds away. Finish and the week's progress are visible without scrolling at 1280x800.
  - Acceptance: the opener lists exactly the bets made last week; the numbers match the week's data; week 1 shows no bets; Finish is on screen at 1280x800 on load.
- P2-M4-10 Map shows what you understand
  - mode: AFK | blocked-by: P2-M4-05, P2-M4-08 | parallel-safe: yes
  - Nothing to win or lose. A school is marked understood for the week once every person's strip has been opened, every bubble on an off-platform task has been tapped, and a move has been logged; the map marks it (a stamp on its sign). Fire and smoke still show risk; understanding never hides them.
  - Acceptance: the stamp appears only when all three conditions hold for that week, and resets for a new week; risk marks are unchanged by it.
- P2-M4-11 Weekly digest
  - mode: AFK | blocked-by: P2-M4-07, P2-M4-08 | parallel-safe: no
  - Written for three readers: the player next week, their CS team and the product team. Your own read is written first, then the game's patterns unlock. Four sections: (1) since last week: per person, bet vs actual warmth and the reason; (2) off-platform map: per school, the task types still off the platform and the blocker for each (the product team's section); (3) patterns, each with its counter-examples and base rate ("5 of 6 at high-risk schools vs 1 of 7 elsewhere"); (4) next moves per school and open gaps grouped by question (one line per question, listing the people, not one line per person). Student-level gaps that change no CS decision are left out. Markdown export stamped with the week and date; player text can't break the markdown structure.
  - Acceptance: a scripted week produces all four sections; gaps are grouped by question; every pattern line shows a counter-example count and a base rate; the export carries the week and date; a closing note containing "## heading" stays inside its section.

## Prototype (throwaway, no IDs, no tests): Scene screen
- mode: HITL | blocked-by: P2-M1-04
- One screen, 3 variants behind a switch: (1) Sims-style icon bubbles floating over a character, (2) sequential inner monologue told through icons with evidence underneath, (3) one wildcard that breaks one of Carson's UI signals on purpose. Reading kept minimal; thought text only on tap. Ed-tech "Boxed form" is the starting vocabulary and may be challenged with a reason. Light only, neutral accent, proposed on the LEFT and any existing version on the RIGHT, pixel-level review. Spec the real Scene, free-roam map and guided-flow screens only after Carson picks.
- DROPPED: Carson picked from static mock-ups in a pre-build design session (10 Dec 2026); no clickable prototype needed. See CHANGE lines below.

## Open decisions
1. Action list ranking rule (risk, leverage, or both). → decided, see CHANGE.
2. Gap bubble look (dashed "?") and whether tapping it logs it automatically. → decided, see CHANGE.
3. Scene visual direction (decided by the prototype). → decided, see CHANGE.
4. Free-roam navigation (map or list) and the opt-out from guided mode. → decided, see CHANGE (town map, roam).
5. When the network and IT-gate layer returns (suggest M2). → still deferred.
6. Final project name. → decided, see CHANGE.
7. Term replay (watch a person or school over weeks, not one day). → decided, see M4 (weekly town).
8. Move list for P2-M4-08: which moves, and whether free text alone is allowed. Default: book a check-in, offer a training, send a guide, escalate to the signer, wait.
9. What "understood" means for P2-M4-10. Default: every strip opened, every off-platform bubble tapped, a move logged.
10. After week 10: a new term, or the finished term stays open as a record. Default: it stays open; a new term is a new seed.
11. The night dimming that turns the orange renewal row brick-brown at 9:40 pm (noticed in M3 review).

## Dropped or shortened (flagged, not silent)
- Network layer (states, dioceses, IT approval gate) and network-level effects: deferred, you chose tiny and no network type.
- Student voice via their own sentiment data: students exist as people, but no separate "what students tell the teacher" feed in the first build.
- Free-roam navigation and Sims-like universe map: deferred pending the prototype.
- Automated sweep with opt-out: guided chapter order only until the navigation decision.
- Real-data adapters: interface only.
- Profile enrichment: removed on purpose (profiles stay static).
- Policy-level "robust user profiles" ambition: covered only by the data contract and seed.

## Changes
- CHANGE 2026-12-10: project name is `customersuccess-videogame` (open decision 6).
- CHANGE 2026-12-10: P2-M1-04 gap bubble = dashed grey "?"; tapping it logs the gap automatically (open decision 2).
- CHANGE 2026-12-10: P2-M1-07 action list ranked by risk × leverage (open decision 1).
- CHANGE 2026-12-10: P2-M1-03 lenses group schools (accounts), not individuals; the lens screen is a sorting table where switching the lens re-sorts school crests into chapter columns. People appear only inside a chapter.
- CHANGE 2026-12-10: Scene = "U1 comic page" (open decision 3): a chapter is one page, rows = people, columns = day moments (time of day); the current person's row is raised with evidence and choices in its gutter; unvisited people are blank panels. Each school's rows open with a pixel-building panel (type = building, location = backdrop).
- CHANGE 2026-12-10: P2-M1-06 noticing happens on the U1 page: free-text first, then the icon key unlocks and proposals appear with keep/drop.
- CHANGE 2026-12-10: P2-M1-07 digest screen = three boxes (actions, gaps met, team insights) with a small proof grid beside each insight; export as markdown.
- CHANGE 2026-12-10: art: 16 × 27 pixel sprites, "Staffroom" palette (teacher cardigan + mug, shorter student in hoodie + backpack, admin suit + centred tie); pixel icons in bubbles, line icons on decision buttons. Design mock-ups in `docs/design/`.
- CHANGE 2026-12-10: demo = Carson records it; the build supplies a click-path script (`docs/demo-script.md`).
- CHANGE 2026-12-10: P2-M1-02 rev 1 (Carson): CS never role-plays as a student (too low leverage). Playable people = teachers and admins only (about 17). Each teacher has exactly 1 class on the platform of 15–20 students. Students are anonymous records ("Student 7") whose facts feed teacher and admin bubbles as evidence (e.g. "12 of 18 ask the AI before me"). Every school has an admin. Planted patterns may be about the teacher (scope self) or their class (scope class: over half the class).
- CHANGE 2026-12-10: P2-M1-03 progress % = teachers and admins visited / teachers and admins in the lens. U1 rows = teachers and admins; the student sprite appears only as the class (crowd) in teacher panels.
- CHANGE 2026-12-11: P2-M1-04 rev 1 (Carson, "show, don't say"): every thought carries a picture: counts as a row of small figures (n of N lit), late nights as a shaded calendar, a single fact as the person's own icon, a gap as a dashed "?" next to what is unknown. The exact words, source and confidence appear on hover or keyboard focus. Faces show the mood of the moment (tired, proud, worried) and situation props (marking stack, late clock, phone). Choices are big icons with short labels; the full wording is on hover.
- CHANGE 2026-12-11: P2-M1-03 rev 1: each person's row shows a map of their day (seen, now, not seen); the chapter header shows each school's weeks to renewal with the worries and gaps found there so far. Information only: no points, quizzes, guesses or drag-to-order (Carson: gamify the presentation, never the judgment). Design: `docs/design/combined.html`.
- CHANGE 2026-12-11: P2-M1-04 rev 1 (Carson): a teacher carries their coffee mug only at school (classroom, staffroom), never at home.
- CHANGE 2026-12-11: P2-M1-03 rev 2 (Carson: the anonymous day map "doesn't make sense"): under each name, a trail of the actual choices. Each fork shows its time, the option taken (inked) and the option not taken (greyed but named); the full wording is on hover; the moment being played shows "now". Replaces the day map.
- CHANGE 2026-12-11: open decision 4 (Carson): free roam on a living town map; see M2. The out-of-scope "free-roam world map" line no longer applies.
- CHANGE 2026-12-11: P2-M1-03 rev 3 (Carson): the lens screen and guided chapter order are replaced by the town map (P2-M2-04): one comic page per school, opened in any order. Lenses survive as map labels (P2-M2-03) and as the groups the closing proposals use (P2-M2-05).
- CHANGE 2026-12-11: P2-M1-06 rev 1 (Carson): chapter-end notes are replaced by pins plus one closing note before the digest (P2-M2-05); "your words first, then the game's suggestions" is unchanged.
- CHANGE 2026-12-11: P2-M1-07 rev 1: the digest also lists pins with their time and the schools not visited.
- CHANGE 2026-12-11: the "Dropped or shortened" lines on free-roam navigation and guided chapter order no longer apply: both are settled by M2 (town map, roam in any order).
- CHANGE 2026-12-11: devices: every UI acceptance line is checked at 1280x800 (laptop) and 390x844 (phone).
- CHANGE 2026-12-11: P2-M2-04 rev 1: a reload restores the game and the screen; browser Back from a school returns to the map.
- CHANGE 2026-12-12: open decision 7 (Carson): term replay is the core of M4; a week is a real calendar week (or less), tied to a live simulated feed.
- CHANGE 2026-12-12: P2-M1-05 day moments and their choices are replaced by the task strip (P2-M4-05). Reason: choices decided which evidence a player saw, so one path never showed the key finding (reviewers).
- CHANGE 2026-12-12: P2-M2-05 pins become margin notes in the school ledger (P2-M4-07); the closing note's "your words first, then the game's patterns" carries into the weekly digest (P2-M4-11).
- CHANGE 2026-12-12: P2-M1-07 digest is replaced by the weekly digest (P2-M4-11); actions ranked by risk × leverage no longer apply.
- CHANGE 2026-12-12: P2-M2-03 risk is no longer a fixed seed attribute; it is worked out each week (P2-M4-04). Fire, smoke and risk labels stay as the "go here" signal (Carson).
- CHANGE 2026-12-12: "Real-data adapters" and "Profile enrichment" stay out: the world is invented (Carson); profiles stay static, and change over time comes from the weekly term data, not from editing profiles.
- CHANGE 2026-12-12: P2-M4-01 rev 1 (Carson): US school year. School started Mon 31 Aug 2026; the term is Q2 of semester 1, Mon 26 Oct 2026 to Fri 15 Jan 2027: 10 school weeks, so 12 Dec 2026 is week 7. Thanksgiving week (23 Nov) has 2 school days; winter break (21 Dec to 1 Jan) is not a term week and releases nothing; weeks 9–10 are report-card season (the semester ends 15 Jan).
- CHANGE 2026-12-12: P2-M4-04 (Carson): the worked-out risk replaces the seed's fixed risk everywhere (fire and smoke, Risk label, school page, digest grouping); the seed value is only week 1's starting point.
- CHANGE 2026-12-12: M4 ships as 3 PRs: (1) P2-M4-01..04, (2) P2-M4-05..07, (3) P2-M4-08..11. Where the ledger sits on screen (P2-M4-07) is decided from a mock-up before PR 2.
- CHANGE 2026-12-12: P2-M1-02 rev 2 (Carson): the seed uses US wording: grades ("9th Grade Math"), "Harlow Grove Public School", "Wattle Creek Virtual Academy", "Red Gum Learning Center", the "Virtual school" type label, and dates written "Nov 20". Test assertions that quoted the old names were updated to match.
- CHANGE 2026-12-12: P2-M4-04 rev 1: the people's warmth joins the risk rules with P2-M4-06 (PR 2), where warmth is worked out from evidence; PR 1 uses renewal, signer, usage trend, tickets and seats used. Usage trend compares the same stretch of the week with two full weeks earlier (one in week 2; a short week is never compared), and seats used count only once the week is over. A passed renewal date reads "renewal due". Week 1 is exactly the handed-over seed risk; the unknown-signer floor applies from week 2.
- CHANGE 2026-12-12: P2-M4-07 placement (Carson picked B from docs/design/ledger-placement.html): clicking a school on the map opens its ledger in a panel beside the map, which stays in view. Skipped weeks collapse into one column and future weeks into one hatched column. A ✎ marks a cell with a margin note; hovering or focusing it shows the note, and this week's cell has "+ note". The school page holds the people's strips for the week.
- CHANGE 2026-12-12: P2-M4-06 rev 1: each scripted line carries its tone (cool, mixed or warm): the game reads warmth from that tone, survey answers (0–4 cool, 5–6 mixed, 7–10 warm) and use (a task moving on or off the platform moves warmth one step, never past how the person uses it overall; steady use carries last week's warmth; a no-login week with nothing said is "?"). Arcs were adjusted where their evidence disagreed (dana w2, priya w5–6, callum w1 and w6–7, hale w7, ines w6, june w5–6, rafi w8–10, arlo w5), and 6 week-1 lines were added (hale, june, elena, ruth, hamish, gus) so each handed-over warmth has evidence. Risk adds: staff cool +1 (at least half the staff with a reading), signer cool +2, everyone warm −1.
- CHANGE 2026-12-12: P2-M4-05 rev 1: opening a school's page counts everyone there as seen (the strips are all on one page). The map's "found" marks come from the tone of lines the player tapped (cool → worry, mixed → trust, warm → pride). Tests for replaced behaviour were removed or rewritten: Step in, choices, the choice trail (P2-M1-03 rev 2), picture cards (P2-M1-04) and pins (P2-M2-05).
- CHANGE 2026-12-12: devices: laptop (1280x800) and iPad (1180x820 landscape, 820x1180 portrait) only; phones are out of scope for now (Carson).
- CHANGE 2026-12-12: P2-M4-07 rev 2 (Carson): the map always keeps its full width; clicking a school pops its ledger up over the half of the map away from that school; a click anywhere else on the map closes it. Replaces "beside the map" (placement B).
- CHANGE 2026-12-12: P2-M4-04 rev 2 (review round 2): risk rises as soon as the signals say so but eases at most one level a week ("easing from high last week"); a low risk's reasons say what keeps it low, and anything pushing it up is marked "watch:". Seats used are teacher seats ("…, by teachers"). P2-M4-02/07: writing a margin note starts the week, so it can't be skipped past. P2-M4-07: opening a ledger hides the school's hover card and moves focus into the ledger; Escape closes it and returns focus to the school.
- CHANGE 2026-12-12: open decision 8 (Carson): moves are book a check-in, offer a training, send a guide, escalate to the signer, wait; the player may instead write a move of their own (free text alone is allowed).
- CHANGE 2026-12-12: P2-M4-08 reactions (Carson): scripted per school × move × the warmth next week of the person the move targets (cool, mixed, warm), so a reaction always agrees with that person's arc.
- CHANGE 2026-12-12: P2-M4-06 rev 2 (Carson, from review round 2): this week's thermometer in the ledger stays empty until the player opens that school this week; it fills in once they have. Past weeks are unchanged.
- CHANGE 2026-12-12: PR 3 design (Carson): the move and bets panel, the week opener and the weekly digest get a mock-up round (3 directions each) before they are built.
- CHANGE 2026-12-12: PR 3 designs (Carson picked from docs/design/pr3-screens.html): P2-M4-08 = A, the ledger grows a next-week column where each person's bet is set in their own row, with the move box under the table (the ledger also shows under the strips on the school page); P2-M4-09 = B, "The Town Weekly" front page opens each week before the map (masthead with week and date, a lead line from the week's numbers, a "your forecasts" column listing last week's bets without results, then "Open the town"); P2-M4-11 = B, a routing memo: one column that reads like the markdown export, each section stamped with its readers (me next week, CS team, product) and a filter to preview one reader's copy.
- CHANGE 2026-12-12: PR 3 build: Finish now opens the weekly digest (P2-M4-11) and the closing note screen is gone (your read replaces it, per the P2-M1-06/M2-05 CHANGE lines). App tests were updated: a setup helper clicks "Open the town" past each week's front page (P2-M4-09) before testing the map; the five tests that drove the closing note and its keep/drop proposals now drive the weekly digest instead (the keep/drop test became "two quick bets both count"). Progress and Finish moved from under the map to the week bar; the map key folds away (open on demand). A move in your own words alone gets no scripted reaction. "Understood" counts bubbles on the strips of people who did a task off the platform that week.
- CHANGE 2026-12-12: dead code removed with PR 3: the closing note screen, the Look screen and the M1 digest (P2-M1-07, replaced by P2-M4-11), with their tests (test/look.test.ts, test/digest.test.ts and the P2-M2-05 digest case in test/roam.test.ts). The day/moment/noticing engine still backs game.ts and stays for now.
- CHANGE 2026-12-12: P2-M4-08 (review): an escalation always reaches the signer (the champion when no signer is on file) and is answered in their own voice; the "with" choice applies to the other moves. Player text in the export is escaped inline too (links, emphasis, code, HTML) and code fences cannot open.

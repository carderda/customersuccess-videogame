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
7. Term replay (watch a person or school over weeks, not one day). → deferred; Carson: needed later to understand experience over time.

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

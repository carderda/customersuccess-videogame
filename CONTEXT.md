# Context: domain language

Words in the code and UI mean exactly this. "Not" lists words to avoid.

- **Profile**: static record of facts about one person, each with source and confidence. Read-only in play. (not "enriched profile")
- **Insight**: something the player derives by combining existing profile facts (A+B+C gives D). Lives only in the digest and action list. (not "profile update")
- **Gap**: something the data cannot say (E). Shown as a missing-evidence bubble. (not "unknown field")
- **Bubble**: icon thought over a person (worry, trust, pride, doubt, AI-attitude, etc.). Tap reveals thought, then evidence.
- **Day moment**: short seeded situation for a person; the player's choice changes which bubbles appear.
- **Scene**: the screen where the player is inside one person. In this build the scene lives on the comic page (one row per person).
- **Lens**: the attribute the player chooses to group accounts by at sweep start (risk, location, institution type: traditional, distance ed, tutoring; extensible).
- **Chapter**: one group of accounts under the chosen lens.
- **Sweep**: one pass through all chapters of a lens. Progress % = people visited / people in lens.
- **Digest**: end-of-chapter and end-of-sweep patterns the team can act on.
- **Account**: one school (or centre). Lenses group accounts. (not "customer" in code)
- **Source**: the read-only interface the game reads profiles, accounts and events through. The seed is the first source.
- **Class**: the one class a teacher has on the platform, 15–20 students.
- **Student**: anonymous record in a class. Never playable; a student's facts are evidence in the teacher's and admin's bubbles.
- **Playable person**: a teacher or admin; the only people the player visits.

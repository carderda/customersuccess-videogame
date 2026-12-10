# Data contract note

**No real data.** Every school, person, fact and event in this repo is invented for the game.
No real names, emails, schools or company data belong here, and a scan test (`test/seed-scan.test.ts`) fails the build if any slip in.

The game reads data only through the read-only `Source` interface (`src/domain/source.ts`).
The seed (`src/seed/`) is the first source. A real adapter can implement the same interface later; nothing in the game writes data back.

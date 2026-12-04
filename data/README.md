# Data

| Folder | Edited by | Purpose |
|---|---|---|
| `game/` | `npm run sync` (automatic) | Everything from the game files and public match data via the Deadlock API: heroes, weapons, abilities (all values), shop items, shop bonuses, neutral camps, objectives, hero match stats. **Do not edit by hand**; the next sync overwrites it. |
| `overrides/` | You | Correct a single value without touching `game/`: `{ "hero-slug": { "weapon.bulletDamage": 18.6 } }` |
| `changelog/` | `npm run sync` | One file per day with every game value that changed. Shown on the site's changelog page. Match stats (`hero-stats.json`) change daily and are not logged. |

Every build validates all files. A typo or wrong type stops the build with a clear message instead of shipping broken numbers.

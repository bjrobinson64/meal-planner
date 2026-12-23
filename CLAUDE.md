# Meal Planner: notes for Claude

A dinner planner for one person: saved meals with recipes, a cook log, and a weekly plan. Built as a hands-on learning project.

## Working agreement: teach, don't build

**The owner writes all the code.** Claude's job is to teach, give hints, and review.

- **Briefs before code.** For each step, give a short brief: the goal, the files involved, the new concepts (named, explained in a sentence or two, with an MDN or official-docs link), and what "done" looks like. Ask the owner to check in after each step.
- **Hints in steps.** When they're stuck, give a nudge first, then a bigger hint (a skeleton with blanks), then the answer. Give the answer directly if they ask for it, or if they say they're tired.
- **Review like a senior developer.** When they say "check it", read the actual files, and run `node --check` and safe requests against the running server. Say what's good, what's wrong, and what could be cleaner, with reasons. **Don't edit their code.** Point to the line and let them fix it.
- **Explain JavaScript specifics.** The owner has a CS degree and knows other languages, but is new to JS. Compare to general concepts instead of starting from zero.
- **"Just do it"** means build that one thing.
- **Writing to the database during reviews:** reads are fine, but don't run PUT/POST/DELETE against the owner's `meals.db` without asking. Give them the test commands instead.
- **Never stop the owner's server processes.**

### Keep the docs current
After every major change, update **both `CLAUDE.md` and `README.md`** before the work is considered done. A major change is a finished stage or step, or anything that changes features, the API, the data model, or how to run the app.
- **`CLAUDE.md`:** the roadmap status, the open items, and any changed conventions, data model, or API.
- **`README.md`:** the features, the data model, the API table, the run instructions, and the roadmap checklist.

**Who writes it:** the docs aren't code, so Claude may write these updates directly. Then show the owner what changed, so they can review it and commit it together with the code change, or right after.

### Slips to watch for in reviews
These have come up repeatedly, so check for them first:
- **Elements built but never appended.** Also: functions that build something but never `return` it.
- **Mixing up `req` and `res`.**
- **`.run` / `.get` / `.all` confusion.** Also: calling a prepared statement as if it were a function.
- **Stale server.** Edits seem to do nothing when the server wasn't restarted; use `npm run dev`.
- **Unsaved files.** The editor shows changes the file on disk doesn't have yet.
- **Error paths never tested.** Check the 400 and 404 cases, not only the happy path.

## Stack and conventions
- **Node 26+, Express 5 (CommonJS), built-in `node:sqlite` (`DatabaseSync`), plain HTML/JS front end.** There's no build step and no front-end framework.
- **Code layout:**
  - `server.js`: the entry file (~17 lines). It sets up middleware, mounts the routers, serves `public/`, and listens.
  - `db.js`: the connection, `PRAGMA foreign_keys`, migrations, and seeding. It exports `db`, and module caching means one connection is shared.
  - `validate.js`: exports `{ isValidName, isValidDate, isValidLastsDays }`. `isValidDate` checks the shape and that the date really exists (round-trips through `toISOString`).
  - `routes/meals.js`, mounted at `/api/meals`.
  - `routes/plan.js`, mounted at `/api/plan`.
  - `routes/cooks.js`, mounted at `/api`, because it serves both `/meals/:id/cooks` and `/cooks`.
  - Each router prepares its own statements. `getMealById` is duplicated on purpose, to keep each file self-contained.
  - Imports use destructuring, and each file requires only what it uses.
- **Run it:** `npm install`, then `npm run dev` (that's `node --watch server.js`). Then open http://localhost:3000.
- **Database:** `meals.db` is git-ignored. A fresh database is created and seeded on first run.
- **Migrations:** each one is an `if (user_version < N)` block in `db.js`, wrapped in `BEGIN`/`COMMIT`, ending with `PRAGMA user_version = N`. Back up `meals.db` before running a new migration. Currently at **version 4** (`meals.lasts_days`).
- **Foreign keys:** `PRAGMA foreign_keys = ON` is run per connection. Child rows use `ON DELETE CASCADE`.
- **Dates:** stored as `YYYY-MM-DD` text.
  - In the browser, use `toLocaleDateString("en-CA")` to get today's local date.
  - Avoid `new Date("YYYY-MM-DD")`, because it parses as UTC and can come out as the day before.
- **Validation helpers:** `isValidName`, `isValidDate`, and `isValidLastsDays` (a whole number 1–7; strings like `"3"` are accepted, and routes store `Number(...)`).
- **Tests:** `npm test` runs `node --test` on `test/*.test.js` (built-in `node:test` and `node:assert/strict`). Keep testable logic in pure functions, and add a test for each branch.
- **Status codes:** 400 for bad input, 404 when not found, 201 for a create, 204 for a delete.
- **Formatting:** Prettier on save.
- **Git:** commit after each working step, with short messages.

## Data model
- **`meals`:** id, name, source_url, ingredients, instructions, created_at, lasts_days (INTEGER NOT NULL DEFAULT 1, CHECK 1–7: how many dinners one cook covers).
- **`cook_log`:** id, meal_id → meals (cascade), cooked_on, notes.
- **`meal_plan`:** id, planned_on (UNIQUE), meal_id → meals (cascade), is_leftover (0/1, CHECK).
  - One dinner per date.
  - Leftover days are flagged, so a meal cooked Monday can cover Tuesday and Wednesday.
  - The plan is what's *intended*. The cook log is what *happened*.

## API
| Method | Path | Notes |
|---|---|---|
| GET | `/api/meals` | includes `last_cooked` (LEFT JOIN with MAX) |
| POST | `/api/meals` | `lasts_days` optional (missing or null means 1); invalid gives 400 |
| PUT | `/api/meals/:id` | same `lasts_days` rule; PUT replaces every field |
| DELETE | `/api/meals/:id` | |
| GET | `/api/meals/:id/cooks` | newest first |
| POST | `/api/meals/:id/cooks` | |
| GET | `/api/cooks?from=&to=` | `meal_id`, `cooked_on` in a date range (the week view's "✓ Made" check) |
| DELETE | `/api/cooks/:id` | |
| GET | `/api/plan?from=&to=` | |
| PUT | `/api/plan/:date` | upsert, `{ meal_id, is_leftover }` |
| DELETE | `/api/plan/:date` | |

## Roadmap
| Stage | What | Status |
|---|---|---|
| 2 | Meals: add, edit, delete | done |
| 2d | Recipes (ingredients, instructions) | done |
| 3 | Cook log and "last made" | done |
| 3b A | Plan table and API | done |
| 3b B1 | "This week" section, Sun–Sat: meal dropdown and Leftovers checkbox per day, saves on change | done |
| **3b B2** | **"Made it" button** (cook days only: logs a cook for that row's date) and **"+ leftovers tomorrow"** (PUTs the next day's date with the same meal, `is_leftover: true`; not on Saturday). A row shows "✓ Made" when the cook log has that meal on that date (a `Set` of `"mealId|date"` keys). | done |
| 3c | Split `server.js`: `db.js`, `validate.js`, and `routes/` with `express.Router()`. Teaches CommonJS modules and module caching. | done |
| 4A | Unit tests: `node:test`, `npm test`, tests for `validate.js`. Found and fixed `isValidDate` accepting impossible dates. | done |
| 4B | "Lasts N days": migration 4, `isValidLastsDays` (tests first), API, form field and list text. "+ leftovers" now fills the next `lasts_days - 1` days as leftovers, capped at Saturday, stopping at the first day planned with a different meal (same-meal days are rewritten, so a second click is harmless). It's shown only when `lasts_days > 1`. One reload after all PUTs. | done |
| **4C** | Suggestions: a pure function in `suggest.js` with tests written first, then a route and a "Suggest" button with an Accept step. Favors meals not made recently, plans leftover days from `lasts_days`. | **next** |
| 4D | Tags (many-to-many: `tags` and `meal_tags` with a composite primary key), used by suggestions for variety. Owner's default: protein or type tags; avoid the same tag on back-to-back cook days; filter the list by tag. Not yet confirmed. | |
| Styling | CSS basics, flexbox, CSS variables, responsive layout for phones. Possibly split `app.js` into ES modules (that would also make `weekDays()` testable). | |
| 5 | Grocery list from the week's ingredients | |
| 6 | Deploy / phone access, and production basics (e.g. hide Express error pages) | |

### Open items
- **Data:** rename "Pot Roast 8" back to "Pot Roast" (left over from a rename test).
- **Optional:** add an `isValidDate` check to `DELETE /api/plan/:date` (a bad date currently gives 404 instead of 400).
- **Optional:** the two "log a cook" fetches (history form and "Made it") could share a `logCook(mealId, date)` helper.
- **Optional:** `loadWeek` awaits the plan and cooks fetches one after the other; `Promise.all` would run them together.
- **Optional:** open the database with `path.join(__dirname, "meals.db")` in `db.js`, so it doesn't depend on the folder node was started from. Do this before stage 6.
- **Optional:** make the error messages consistent (cooks says "Invalid date"; the others say "Invalid Date").
- **Stage 4 edge case:** a leftover day can exist without a cook day before it.

## Owner's preferences
- **Plans meals on Sundays,** so the week view is a fixed Sunday–Saturday week, not a rolling 7 days.
- **Follows a recipe exactly the first time, then adjusts it.** Doesn't measure precisely.
- **Main pain point:** repeating the same meals.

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
- **Run it:** `npm install`, then `npm run dev` (that's `node --watch server.js`). Then open http://localhost:3000.
- **Database:** `meals.db` is git-ignored. A fresh database is created and seeded on first run.
- **Migrations:** each one is an `if (user_version < N)` block in `server.js`, wrapped in `BEGIN`/`COMMIT`, ending with `PRAGMA user_version = N`. Back up `meals.db` before running a new migration. Currently at **version 3**.
- **Foreign keys:** `PRAGMA foreign_keys = ON` is run per connection. Child rows use `ON DELETE CASCADE`.
- **Dates:** stored as `YYYY-MM-DD` text.
  - In the browser, use `toLocaleDateString("en-CA")` to get today's local date.
  - Avoid `new Date("YYYY-MM-DD")`, because it parses as UTC and can come out as the day before.
- **Validation helpers:** `isValidName` and `isValidDate`.
- **Status codes:** 400 for bad input, 404 when not found, 201 for a create, 204 for a delete.
- **Formatting:** Prettier on save.
- **Git:** commit after each working step, with short messages.

## Data model
- **`meals`:** id, name, source_url, ingredients, instructions, created_at.
- **`cook_log`:** id, meal_id → meals (cascade), cooked_on, notes.
- **`meal_plan`:** id, planned_on (UNIQUE), meal_id → meals (cascade), is_leftover (0/1, CHECK).
  - One dinner per date.
  - Leftover days are flagged, so a meal cooked Monday can cover Tuesday and Wednesday.
  - The plan is what's *intended*. The cook log is what *happened*.

## API
| Method | Path | Notes |
|---|---|---|
| GET | `/api/meals` | includes `last_cooked` (LEFT JOIN with MAX) |
| POST | `/api/meals` | |
| PUT | `/api/meals/:id` | |
| DELETE | `/api/meals/:id` | |
| GET | `/api/meals/:id/cooks` | newest first |
| POST | `/api/meals/:id/cooks` | |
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
| **3b B2** | **"Made it" button** (cook days only: logs a cook for that row's date) and **"+ leftovers tomorrow"** (PUTs the next day's date with the same meal, `is_leftover: true`; not on Saturday) | **next** |
| 3c | Split `server.js`: `db.js`, `validate.js`, and `routes/` with `express.Router()`. Teaches CommonJS modules and module caching. | after B2 |
| 4 | Suggest my week: tags, "lasts N days" on meals, suggestion logic, first unit tests (e.g. `weekDays()` with a fixed date) | |
| Styling | CSS basics, flexbox, CSS variables, responsive layout for phones. Possibly split `app.js` into ES modules. Can come before or after stage 4. | |
| 5 | Grocery list from the week's ingredients | |
| 6 | Deploy / phone access, and production basics (e.g. hide Express error pages) | |

### Open items
- **Test B1:**
  - set a day back to "- Nothing -" (it should clear, and the checkbox should grey out)
  - rename a meal (the week dropdowns should update)
- **Optional tidy-up in `loadWeek`:** move the select's `change` listener down next to the checkbox listener (build first, then wire behavior). Same idea for `historyList` in `loadMeals`.
- **Before sharing the repo publicly:** add a README covering what the app does, the stack, and how to run it.

## Owner's preferences
- **Plans meals on Sundays,** so the week view is a fixed Sunday–Saturday week, not a rolling 7 days.
- **Follows a recipe exactly the first time, then adjusts it.** Doesn't measure precisely.
- **Main pain point:** repeating the same meals.

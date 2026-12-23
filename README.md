# Meal Planner

A small web app for planning dinners and keeping track of what you've cooked, so the same few meals don't keep coming around.

Save your meals with their recipes, log each time you make one, and plan the week ahead. The app shows how long it's been since you last made each meal, and it handles cooking once for several nights (Monday's pot roast covering Tuesday and Wednesday as leftovers).

## Features
- **Meals:** add, edit, and delete meals, each with a source link, ingredients, and instructions.
- **Cook log:** record each time you make a meal, with optional notes ("used half the salt, better"). Remove entries added by mistake.
- **"Last made":** every meal shows "Made 3 days ago," "Made yesterday," or "Never made."
- **This week:** a Sunday–Saturday view with a meal for each day. Changes save as you make them.
- **Leftover days:** mark a day as leftovers of an earlier meal.
- **How long a meal lasts:** each meal records how many dinners it covers (1–7), shown in the list as "Lasts 3 days".
- **Shortcuts in the week:** "Made it" logs a cook for that day (and shows "✓ Made" once logged). "+ leftovers" fills the following days as leftovers, for as many days as the meal lasts. It never goes past Saturday and never overwrites a different meal.

## Tech stack
- **Server:** Node.js and Express 5, with a small REST API.
- **Database:** SQLite, using Node's built-in `node:sqlite` module.
- **Front end:** plain HTML and JavaScript. It uses the DOM directly and `fetch` for the API, with no framework and no build step.

### Project layout
```
server.js        entry point: middleware, routers, static files
db.js            SQLite connection, migrations, seed data
validate.js      input validation helpers
routes/
  meals.js       /api/meals
  cooks.js       /api/meals/:id/cooks and /api/cooks
  plan.js        /api/plan
public/          the front end (index.html, app.js)
```

## Running it locally
**Requires:** Node.js 26 or newer (for `node:sqlite`).

```bash
git clone https://github.com/bjrobinson64/meal-planner.git
cd meal-planner
npm install
npm run dev
```

Open http://localhost:3000. On first run, the app creates `meals.db` and adds a few sample meals. `npm run dev` restarts the server automatically when you save a file; `npm start` runs it without that.

**Tests:** `npm test` runs the unit tests with Node's built-in test runner. There's nothing extra to install.

## How it works

### Data model
| Table | Purpose |
|---|---|
| `meals` | Name, source URL, ingredients, instructions, how many days it lasts |
| `cook_log` | One row per time a meal was cooked (date and notes) |
| `meal_plan` | One row per planned date: the meal, and whether it's a leftover day |

**How the tables relate:**
- **Many to one:** cook log entries and plan days each point to a meal, through a foreign key.
- **Deletes cascade:** deleting a meal also removes its history and its plan days.
- **One dinner per date:** a `UNIQUE` constraint on `planned_on` enforces this.
- **Leftover flag:** a `CHECK` constraint keeps `is_leftover` to 0 or 1.
- **The plan and the log are kept separate.** The plan is what you intend to cook; the log is what you actually cooked.

**Schema changes** are versioned migrations, using SQLite's `user_version` and a transaction for each one. An existing database upgrades in place without losing data.

### API
| Method | Path | Description |
|---|---|---|
| GET | `/api/meals` | All meals, each with its most recent cook date |
| POST | `/api/meals` | Add a meal `{ name, source_url, ingredients, instructions, lasts_days }` (`lasts_days` is optional and defaults to 1) |
| PUT | `/api/meals/:id` | Update a meal (same fields) |
| DELETE | `/api/meals/:id` | Delete a meal and its history |
| GET | `/api/meals/:id/cooks` | A meal's cook history, newest first |
| POST | `/api/meals/:id/cooks` | Log a cook `{ cooked_on, notes }` |
| GET | `/api/cooks?from=YYYY-MM-DD&to=YYYY-MM-DD` | Cooks logged in a date range |
| DELETE | `/api/cooks/:id` | Remove a cook log entry |
| GET | `/api/plan?from=YYYY-MM-DD&to=YYYY-MM-DD` | Planned days in a date range |
| PUT | `/api/plan/:date` | Set a day's meal `{ meal_id, is_leftover }` (creates or replaces) |
| DELETE | `/api/plan/:date` | Clear a day |

**Responses:**
- **Bad input** gets `400` with `{ "error": "..." }`.
- **Missing records** get `404`.
- **Creates** return `201` with the new record.
- **Deletes** return `204`.

**Safety:** every SQL statement uses placeholders, so user input is never inserted into SQL directly. The front end displays text with `textContent`, not `innerHTML`.

## Roadmap
- [x] Meals with recipes
- [x] Cook log and "last made"
- [x] Weekly plan with leftover days
- [x] "Made it" and "+ leftovers" shortcuts in the week view
- [x] Split the server into modules (database, validation, one router per resource)
- [ ] Suggest a week: meal tags, how many days a meal lasts, suggestions that favor meals you haven't had in a while
- [x] Unit tests (validation so far)
- [x] How many days a meal lasts, and leftovers that fill in automatically
- [ ] Styling, and a layout that works on a phone
- [ ] Grocery list built from the week's ingredients
- [ ] Deploy for access from a phone

## About this project
I built this to learn JavaScript and full-stack web development by building something I use. I wrote all of the code. I used Claude (an AI assistant) as a tutor and code reviewer: it explained concepts, gave hints, and reviewed my work.

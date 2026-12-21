const { DatabaseSync } = require("node:sqlite");
const path = require("node:path");
const express = require("express");
const app = express();
const port = 3000;
const seedMeals = [
  { name: "Pot Roast" },
  { name: "Steak, rice, and Cheese" },
  { name: "Pizza" },
];
const db = new DatabaseSync("./meals.db");

//Build DB--------------------------------------------------------
db.exec(`
    PRAGMA foreign_keys = ON
    `);

db.exec(`
    CREATE TABLE IF NOT EXISTS meals(
        id INTEGER PRIMARY KEY,
        name TEXT NOT NULL,
        source_url TEXT, 
        created_at TEXT DEFAULT (datetime('now')))
            `);

const { user_version } = db.prepare("PRAGMA user_version").get();

if (user_version < 1) {
  db.exec(`
    BEGIN;
    ALTER TABLE meals ADD COLUMN ingredients TEXT;
    ALTER TABLE meals ADD COLUMN instructions TEXT;
    PRAGMA user_version = 1;
    COMMIT;
    `);
}
if (user_version < 2) {
  db.exec(`
    BEGIN;
    CREATE TABLE cook_log(
        id INTEGER PRIMARY KEY,
        meal_id INTEGER NOT NULL REFERENCES meals(id) ON DELETE CASCADE,
        cooked_on TEXT NOT NULL,
        notes TEXT
        );
    PRAGMA user_version = 2;
    COMMIT;
    `);
}

if (user_version < 3) {
  db.exec(`
    BEGIN;
    CREATE TABLE meal_plan(
        id INTEGER PRIMARY KEY,
        planned_on TEXT NOT NULL UNIQUE,
        meal_id INTEGER NOT NULL REFERENCES meals(id) ON DELETE CASCADE,
        is_leftover INTEGER NOT NULL DEFAULT 0 CHECK (is_leftover IN (0,1))
    );
    PRAGMA user_version = 3;
    COMMIT;
    `);
}

//Seeding---------------------------------------------------------
const row = db.prepare("SELECT COUNT(*) AS count FROM meals").get();
if (row.count === 0) {
  const insert = db.prepare("INSERT INTO meals (name) VALUES (?)");
  for (const meal of seedMeals) {
    insert.run(meal.name);
  }
}

//Prepared Statements------------------------------------------------------------------------

//Meal Statements
const listMeals = db.prepare(`
    SELECT meals.*, MAX(cook_log.cooked_on) AS last_cooked
    FROM meals
    LEFT JOIN cook_log ON cook_log.meal_id = meals.id
    GROUP BY meals.id
    ORDER BY meals.name
    `);

const insertMeal = db.prepare(`
    INSERT INTO meals (name, source_url, ingredients, instructions) 
    VALUES (?,?,?,?)
    `);
const getMealById = db.prepare("SELECT * FROM meals WHERE id = ?");

const updateMeal = db.prepare(`
    UPDATE meals 
    SET name = ?, 
        source_url = ?, 
        ingredients = ?, 
        instructions = ? 
    WHERE id = ?
`);

const deleteMeal = db.prepare("DELETE FROM meals WHERE id = ?");

//Cook Statements
const insertCookLog = db.prepare(`
    INSERT INTO cook_log(meal_id, cooked_on, notes)
    VALUES (?,?,?)
    `);

const getCookLogById = db.prepare("SELECT * FROM cook_log WHERE id = ?");

const getCookLogsByMeal = db.prepare(`
    SELECT * 
    FROM cook_log
    WHERE meal_id = ?
    ORDER BY cooked_on DESC
    `);

const deleteCookLog = db.prepare("DELETE FROM cook_log where id = ?");

const getCookLogsByDate = db.prepare(`
    SELECT meal_id, cooked_on 
    FROM cook_log 
    WHERE cooked_on BETWEEN ? AND ?`);

//Plan Statements
const getMealPlan = db.prepare(`
    SELECT meal_plan.planned_on, meal_plan.is_leftover, meals.id AS meal_id, meals.name
    FROM meal_plan
    JOIN meals ON meals.id = meal_plan.meal_id
    WHERE meal_plan.planned_on BETWEEN ? AND ?
    ORDER BY meal_plan.planned_on
    `);

const insertMealPlan = db.prepare(`
    INSERT INTO meal_plan (planned_on, meal_id, is_leftover)
    VALUES (?,?,?)
    ON CONFLICT(planned_on) DO UPDATE SET
        meal_id = excluded.meal_id,
        is_leftover = excluded.is_leftover
    `);

const deleteMealPlan = db.prepare("DELETE FROM meal_plan WHERE planned_on = ?");

//express settings -------------------------------------------------------------------------------
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

//functions-------------------------------------------------------------------------------------------

function isValidName(name) {
  return typeof name === "string" && name.trim() !== "";
}

function isValidDate(date) {
  return typeof date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(date);
}

//Routes

//Meal Routes ----------------------------------------------------
app.get("/api/meals", (req, res) => {
  res.json(listMeals.all());
});

app.post("/api/meals", (req, res) => {
  const { name, source_url, ingredients, instructions } = req.body;

  if (!isValidName(name)) {
    return res.status(400).json({ error: "Invalid Name" });
  }

  const result = insertMeal.run(
    name.trim(),
    source_url ?? null,
    ingredients ?? null,
    instructions ?? null,
  );
  res.status(201).json(getMealById.get(result.lastInsertRowid));
});

app.put("/api/meals/:id", (req, res) => {
  const { name, source_url, ingredients, instructions } = req.body;
  const id = Number(req.params.id);

  if (!isValidName(name)) {
    return res.status(400).json({ error: "Invalid Name" });
  }

  const result = updateMeal.run(
    name.trim(),
    source_url ?? null,
    ingredients ?? null,
    instructions ?? null,
    id,
  );

  if (result.changes === 0) {
    return res.status(404).json({ error: "Meal not found" });
  }

  return res.status(200).json(getMealById.get(id));
});

app.delete("/api/meals/:id", (req, res) => {
  const result = deleteMeal.run(Number(req.params.id));
  if (result.changes === 0) {
    return res.status(404).json({ error: "Meal not found" });
  }

  res.status(204).end();
});

//Cook routes------------------------------------------------------------------------------------------
app.get("/api/meals/:id/cooks", (req, res) => {
  const id = Number(req.params.id);

  if (!getMealById.get(id)) {
    return res.status(404).json({ error: "Meal not found" });
  }

  res.status(200).json(getCookLogsByMeal.all(id));
});

app.get("/api/cooks", (req, res) => {
  const from = req.query.from;
  const to = req.query.to;

  if (!isValidDate(from) || !isValidDate(to)) {
    return res.status(400).json({ error: "Invalid date" });
  }

  res.status(200).json(getCookLogsByDate.all(from, to));
});

app.post("/api/meals/:id/cooks", (req, res) => {
  const { cooked_on, notes } = req.body;
  const id = Number(req.params.id);

  if (!getMealById.get(id)) {
    return res.status(404).json({ error: "Meal not found" });
  }
  if (!isValidDate(cooked_on)) {
    return res.status(400).json({ error: "Invalid Date" });
  }

  const result = insertCookLog.run(id, cooked_on, notes || null);
  res.status(201).json(getCookLogById.get(result.lastInsertRowid));
});

app.delete("/api/cooks/:id", (req, res) => {
  const result = deleteCookLog.run(Number(req.params.id));
  if (result.changes === 0) {
    return res.status(404).json({ error: "Cook not found" });
  }

  res.status(204).end();
});

//Plan routes----------------------------------------------------------------------------
app.get("/api/plan", (req, res) => {
  const from = req.query.from;
  const to = req.query.to;

  if (!isValidDate(from) || !isValidDate(to)) {
    return res.status(400).json({ error: "Invalid Date" });
  }

  res.status(200).json(getMealPlan.all(from, to));
});

app.put("/api/plan/:date", (req, res) => {
  const date = req.params.date;
  const { meal_id, is_leftover } = req.body;
  const mealId = Number(meal_id);

  if (!isValidDate(date)) {
    return res.status(400).json({ error: "Invalid Date" });
  }

  if (!getMealById.get(mealId)) {
    return res.status(404).json({ error: "Meal not found" });
  }

  insertMealPlan.run(date, mealId, is_leftover ? 1 : 0);

  res.status(200).json(getMealPlan.get(date, date));
});

app.delete("/api/plan/:date", (req, res) => {
  const date = req.params.date;

  const result = deleteMealPlan.run(date);
  if (result.changes === 0) {
    return res.status(404).json({ error: "Plan not found" });
  }
  res.status(204).end();
});

app.listen(port, () => {
  console.log(`Meal Planner running at http://localhost:${port}`);
});

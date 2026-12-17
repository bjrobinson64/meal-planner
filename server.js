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
db.exec(`CREATE TABLE IF NOT EXISTS meals(
            id INTEGER PRIMARY KEY,
            name TEXT NOT NULL,
            source_url TEXT, 
            created_at TEXT DEFAULT (datetime('now')))`);

const { user_version } = db.prepare("PRAGMA user_version").get();
if (user_version < 1) {
  db.exec(`BEGIN;
             ALTER TABLE meals ADD COLUMN ingredients TEXT;
             ALTER TABLE meals ADD COLUMN instructions TEXT;
             PRAGMA user_version = 1;
             COMMIT;`);
}

const row = db.prepare("SELECT COUNT(*) AS count FROM meals").get();
if (row.count === 0) {
  const insert = db.prepare("INSERT INTO meals (name) VALUES (?)");
  for (const meal of seedMeals) {
    insert.run(meal.name);
  }
}

//Prepared Statements
const listMeals = db.prepare("SELECT * FROM meals ORDER BY name");
const insertMeal =
  db.prepare(`INSERT INTO meals (name, source_url, ingredients, instructions) 
                               VALUES (?,?,?,?)`);
const getMealById = db.prepare("SELECT * FROM meals WHERE id = ?");
const updateMeal = db.prepare(
  "UPDATE meals SET name = ?, source_url = ?, ingredients = ?, instructions = ? WHERE id = ?",
);
const deleteMeal = db.prepare("DELETE FROM meals WHERE id = ?");

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

//functions

function isValidName(name) {
  return typeof name === "string" && name.trim() !== "";
}

//Routes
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

app.delete("/api/meals/:id", (req, res) => {
  const result = deleteMeal.run(Number(req.params.id));
  if (result.changes === 0) {
    return res.status(404).json({ error: "Meal not found" });
  }

  res.status(204).end();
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

app.listen(port, () => {
  console.log(`Meal Planner running at http://localhost:${port}`);
});

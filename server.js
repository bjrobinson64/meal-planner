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

const row = db.prepare("SELECT COUNT(*) AS count FROM meals").get();
if (row.count === 0) {
  const insert = db.prepare("INSERT INTO meals (name) VALUES (?)");
  for (const meal of seedMeals) {
    insert.run(meal.name);
  }
}

//Prepared Statements
const listMeals = db.prepare("SELECT * FROM meals ORDER BY name");
const insertMeal = db.prepare(`INSERT INTO meals (name, source_url) 
                               VALUES (?,?)`);
const getMealById = db.prepare("SELECT * FROM meals WHERE id = ?");

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));
//Routes
app.get("/api/meals", (req, res) => {
  res.json(listMeals.all());
});

app.post("/api/meals", (req, res) => {
  const { name, source_url } = req.body;

  if (!name || typeof name !== "string" || !name.trim()) {
    return res.status(400).json({ error: "Name is required" });
  }

  const result = insertMeal.run(name.trim(), source_url ?? null);
  res.status(201).json(getMealById.get(result.lastInsertRowid));
});

app.listen(port, () => {
  console.log(`Meal Planner running at http://localhost:${port}`);
});

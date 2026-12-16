const { DatabaseSync } = require("node:sqlite");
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
app.get("/", (req, res) => {
  res.send("Hello World");
});

app.get("/api/meals", (req, res) => {
  const query = db.prepare("SELECT * FROM MEALS ORDER BY name").all();
  res.json(query);
});

app.listen(port, () => {
  console.log(`Meal Palnner running at http://localhost:${port}`);
});

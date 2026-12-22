const { DatabaseSync } = require("node:sqlite");
const path = require("node:path");
const seedMeals = [
  { name: "Pot Roast" },
  { name: "Steak, rice, and Cheese" },
  { name: "Pizza" },
];
const db = new DatabaseSync(path.join(__dirname, "meals.db"));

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

if (user_version < 4) {
  db.exec(`
    BEGIN;
    ALTER TABLE meals 
    ADD COLUMN lasts_days INTEGER NOT NULL DEFAULT 1 
    CHECK (lasts_days BETWEEN 1 AND 7);
    PRAGMA user_version = 4;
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

module.exports = db;

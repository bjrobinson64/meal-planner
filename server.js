const path = require("node:path");
const express = require("express");
const { isValidName, isValidDate } = require("./validate");
const db = require("./db");
const planRoutes = require("./routes/plan");
const app = express();
const port = 3000;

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

//express settings -------------------------------------------------------------------------------
app.use(express.json());
app.use("/api/plan", planRoutes);
app.use(express.static(path.join(__dirname, "public")));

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

app.listen(port, () => {
  console.log(`Meal Planner running at http://localhost:${port}`);
});

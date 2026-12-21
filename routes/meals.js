const express = require("express");
const { isValidName } = require("../validate");
const db = require("../db");
const router = express.Router();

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

router.get("/", (req, res) => {
  res.json(listMeals.all());
});

router.post("/", (req, res) => {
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

router.put("/:id", (req, res) => {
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

router.delete("/:id", (req, res) => {
  const result = deleteMeal.run(Number(req.params.id));
  if (result.changes === 0) {
    return res.status(404).json({ error: "Meal not found" });
  }

  res.status(204).end();
});

module.exports = router;

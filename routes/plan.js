const express = require("express");
const isValidDate = require("../validate").isValidDate;
const db = require("../db");

const router = express.Router();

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
const getMealById = db.prepare("SELECT * FROM meals WHERE id = ?");

router.get("/", (req, res) => {
  const from = req.query.from;
  const to = req.query.to;

  if (!isValidDate(from) || !isValidDate(to)) {
    return res.status(400).json({ error: "Invalid Date" });
  }

  res.status(200).json(getMealPlan.all(from, to));
});

router.put("/:date", (req, res) => {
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

router.delete("/:date", (req, res) => {
  const date = req.params.date;

  const result = deleteMealPlan.run(date);
  if (result.changes === 0) {
    return res.status(404).json({ error: "Plan not found" });
  }
  res.status(204).end();
});

module.exports = router;

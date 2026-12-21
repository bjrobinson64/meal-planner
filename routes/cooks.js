const express = require("express");
const { isValidDate } = require("../validate");
const db = require("../db");
const router = express.Router();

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

const getMealById = db.prepare("SELECT * FROM meals WHERE id = ?");

router.get("/meals/:id/cooks", (req, res) => {
  const id = Number(req.params.id);

  if (!getMealById.get(id)) {
    return res.status(404).json({ error: "Meal not found" });
  }

  res.status(200).json(getCookLogsByMeal.all(id));
});

router.get("/cooks", (req, res) => {
  const from = req.query.from;
  const to = req.query.to;

  if (!isValidDate(from) || !isValidDate(to)) {
    return res.status(400).json({ error: "Invalid date" });
  }

  res.status(200).json(getCookLogsByDate.all(from, to));
});

router.post("/meals/:id/cooks", (req, res) => {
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

router.delete("/cooks/:id", (req, res) => {
  const result = deleteCookLog.run(Number(req.params.id));
  if (result.changes === 0) {
    return res.status(404).json({ error: "Cook not found" });
  }

  res.status(204).end();
});

module.exports = router;

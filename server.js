const path = require("node:path");
const express = require("express");
const planRoutes = require("./routes/plan");
const mealRoutes = require("./routes/meals");
const cookRoutes = require("./routes/cooks");
const app = express();
const port = 3000;

app.use(express.json());
app.use("/api", cookRoutes);
app.use("/api/plan", planRoutes);
app.use("/api/meals", mealRoutes);
app.use(express.static(path.join(__dirname, "public")));

app.listen(port, () => {
  console.log(`Meal Planner running at http://localhost:${port}`);
});

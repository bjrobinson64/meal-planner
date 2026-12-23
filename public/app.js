const list = document.querySelector("#meals");
const form = document.querySelector("#meal-form");
const nameInput = document.querySelector("#meal-name");
const urlInput = document.querySelector("#meal-url");
const errorText = document.querySelector("#error");
const submitButton = document.querySelector("#submit-button");
const cancelButton = document.querySelector("#cancel-button");
const ingredientsInput = document.querySelector("#meal-ingredients");
const instructionsInput = document.querySelector("#meal-instructions");
const lastsDaysInput = document.querySelector("#meal-days");
const week = document.querySelector("#week");

let editingId = null;

const openMeals = new Set();

function exitEditMode() {
  form.reset();
  editingId = null;
  submitButton.textContent = "Add Meal";
  cancelButton.hidden = true;
}
cancelButton.addEventListener("click", exitEditMode);

function addSection(parent, title, text) {
  const header = document.createElement("h4");
  header.textContent = title;
  const div = document.createElement("div");
  div.className = "recipe";
  div.textContent = text;
  parent.append(header, div);
}

function todayString() {
  return new Date().toLocaleDateString("en-CA");
}

function weekDays() {
  const days = [];

  for (let i = 0; i < 7; i++) {
    const d = new Date();
    d.setDate(d.getDate() + i - d.getDay());

    const day = {
      date: d.toLocaleDateString("en-CA"),
      label: d.toLocaleDateString("en-US", {
        weekday: "short",
        month: "numeric",
        day: "numeric",
      }),
    };
    days.push(day);
  }

  return days;
}

async function savePlan(date, mealId, isLeftover) {
  const res = await fetch(`/api/plan/${date}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ meal_id: mealId, is_leftover: isLeftover }),
  });

  if (!res.ok) {
    const data = await res.json();
    errorText.textContent = data.error;
    return;
  }
  errorText.textContent = "";
  loadMeals();
}

async function loadWeek(meals) {
  const days = weekDays();
  const planFetch = await fetch(
    `/api/plan?from=${days[0].date}&to=${days[6].date}`,
  );
  const cooksFetch = await fetch(
    `/api/cooks?from=${days[0].date}&to=${days[6].date}`,
  );

  const planRows = await planFetch.json();
  const cookRows = await cooksFetch.json();

  const cookedSet = new Set();
  for (const c of cookRows) {
    cookedSet.add(`${c.meal_id}|${c.cooked_on}`);
  }

  const planMap = new Map();
  for (const p of planRows) {
    planMap.set(p.planned_on, p);
  }

  week.replaceChildren();

  for (let i = 0; i < days.length; i++) {
    const day = days[i];
    const plan = planMap.get(day.date);
    const row = document.createElement("tr");
    const label = document.createElement("td");
    label.textContent = day.label;

    const mealCell = document.createElement("td");
    const select = document.createElement("select");

    const noneOption = document.createElement("option");
    noneOption.value = "";
    noneOption.textContent = "- Nothing -";
    select.append(noneOption);

    for (const meal of meals) {
      const option = document.createElement("option");
      option.value = meal.id;
      option.textContent = meal.name;

      select.append(option);
    }

    select.value = plan?.meal_id ?? "";
    mealCell.append(select);

    const leftoverCell = document.createElement("td");
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";

    checkbox.checked = plan?.is_leftover === 1;
    checkbox.disabled = !plan;

    checkbox.addEventListener("change", () => {
      savePlan(day.date, select.value, checkbox.checked);
    });
    select.addEventListener("change", async () => {
      if (select.value === "") {
        await fetch(`/api/plan/${day.date}`, { method: "DELETE" });
        loadMeals();
        return;
      }
      savePlan(day.date, select.value, checkbox.checked);
    });

    leftoverCell.append(checkbox, " Leftovers");

    const actionsCell = document.createElement("td");

    if (plan?.is_leftover === 0) {
      if (day.date <= todayString()) {
        if (cookedSet.has(`${plan.meal_id}|${day.date}`)) {
          actionsCell.append("✓ Made");
        } else {
          const madeButton = document.createElement("button");
          madeButton.textContent = "Made it";

          madeButton.addEventListener("click", async () => {
            const res = await fetch(`/api/meals/${plan.meal_id}/cooks`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ cooked_on: day.date }),
            });

            if (!res.ok) {
              const data = await res.json();
              errorText.textContent = data.error;
              return;
            }

            errorText.textContent = "";
            loadMeals();
          });

          actionsCell.append(madeButton);
        }
      }

      const meal = meals.find((m) => m.id === plan.meal_id);
      const lastsDays = meal?.lasts_days ?? 1;

      if (lastsDays > 1 && i < days.length - 1) {
        const leftoverButton = document.createElement("button");
        leftoverButton.textContent = "+ leftovers";

        leftoverButton.addEventListener("click", async () => {
          const lastIndex = Math.min(i + lastsDays - 1, days.length - 1);
          for (let j = i + 1; j <= lastIndex; j++) {
            const existing = planMap.get(days[j].date);
            if (existing && existing.meal_id !== plan.meal_id) {
              break;
            }

            const res = await fetch(`/api/plan/${days[j].date}`, {
              method: "PUT",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                meal_id: plan.meal_id,
                is_leftover: true,
              }),
            });
            if (!res.ok) {
              const data = await res.json();
              errorText.textContent = data.error;
              return;
            }
          }

          errorText.textContent = "";
          loadMeals();
        });
        actionsCell.append(" ", leftoverButton);
      }
    }

    row.append(label, mealCell, leftoverCell, actionsCell);
    week.append(row);
  }
}

function lastMadeText(lastCooked) {
  if (!lastCooked) return "Never made";

  const today = todayString();

  const ms = Date.parse(today) - Date.parse(lastCooked);
  const days = Math.round(ms / 86400000);

  if (days === 0) return "Made today";
  if (days === 1) return "Made yesterday";
  if (days > 1) return `Made ${days} days ago`;
  if (days < 0) return "Planned";

  return "Unknown";
}

function createCookForm(meal) {
  const cookForm = document.createElement("form");

  const dateInput = document.createElement("input");
  dateInput.type = "date";
  dateInput.value = todayString();
  dateInput.required = true;

  const notesInput = document.createElement("input");
  notesInput.placeholder = "Notes (Optional)";

  const madeButton = document.createElement("button");
  madeButton.textContent = "Made it";

  cookForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const url = `/api/meals/${meal.id}/cooks`;

    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        cooked_on: dateInput.value,
        notes: notesInput.value || null,
      }),
    });

    if (!res.ok) {
      const data = await res.json();
      errorText.textContent = data.error;
      return;
    }

    errorText.textContent = "";
    loadMeals();
  });

  cookForm.append(dateInput, notesInput, madeButton);
  return cookForm;
}

async function loadMeals() {
  const res = await fetch("/api/meals");
  const meals = await res.json();

  list.replaceChildren();

  for (const meal of meals) {
    const li = document.createElement("li");
    const details = document.createElement("details");
    const summary = document.createElement("summary");
    let summaryString = `${meal.name} · ${lastMadeText(meal.last_cooked)}`;
    if (meal.lasts_days > 1) {
      summaryString += ` · Lasts ${meal.lasts_days} days`;
    }
    summary.textContent = summaryString;
    details.append(summary);

    if (meal.ingredients) addSection(details, "Ingredients", meal.ingredients);

    if (meal.instructions)
      addSection(details, "Instructions", meal.instructions);

    const deleteButton = document.createElement("button");
    deleteButton.textContent = "Delete";
    const editButton = document.createElement("button");
    editButton.textContent = "Edit";

    editButton.addEventListener("click", () => {
      nameInput.value = meal.name;
      urlInput.value = meal.source_url ?? "";
      ingredientsInput.value = meal.ingredients ?? "";
      instructionsInput.value = meal.instructions ?? "";
      lastsDaysInput.value = meal.lasts_days;
      editingId = meal.id;
      submitButton.textContent = "Save";
      cancelButton.hidden = false;
    });

    deleteButton.addEventListener("click", async () => {
      if (!confirm(`Delete ${meal.name}?`)) {
        return;
      }

      await fetch(`/api/meals/${meal.id}`, { method: "DELETE" });

      if (meal.id === editingId) {
        exitEditMode();
      }

      loadMeals();
    });

    details.addEventListener("toggle", async () => {
      if (!details.open) {
        openMeals.delete(meal.id);
        return;
      } else {
        openMeals.add(meal.id);
      }

      const res = await fetch(`/api/meals/${meal.id}/cooks`);
      const cooks = await res.json();

      historyList.replaceChildren();

      for (const cook of cooks) {
        const item = document.createElement("li");
        item.textContent = cook.notes
          ? `${cook.cooked_on} - ${cook.notes}`
          : cook.cooked_on;

        const removeButton = document.createElement("button");
        removeButton.textContent = "X";
        removeButton.addEventListener("click", async () => {
          if (!confirm(`Remove the ${cook.cooked_on} entry?`)) {
            return;
          }

          await fetch(`/api/cooks/${cook.id}`, { method: "DELETE" });

          loadMeals();
        });

        item.append(" ", removeButton);
        historyList.append(item);
      }
    });

    if (openMeals.has(meal.id)) {
      details.open = true;
    }

    details.append(createCookForm(meal));

    const historyList = document.createElement("ul");
    details.append(historyList);

    details.append(" ", editButton, " ", deleteButton);

    li.append(details);

    list.append(li);
  }
  loadWeek(meals);
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  const method = editingId === null ? "POST" : "PUT";
  const url = editingId === null ? "/api/meals" : `/api/meals/${editingId}`;

  const res = await fetch(url, {
    method: method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: nameInput.value,
      source_url: urlInput.value || null,
      ingredients: ingredientsInput.value || null,
      instructions: instructionsInput.value || null,
      lasts_days: lastsDaysInput.value || null,
    }),
  });

  if (!res.ok) {
    const data = await res.json();
    errorText.textContent = data.error;
    return;
  }

  errorText.textContent = "";
  exitEditMode();
  loadMeals();
});

loadMeals();

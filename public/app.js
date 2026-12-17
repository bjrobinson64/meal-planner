const list = document.querySelector("#meals");
const form = document.querySelector("#meal-form");
const nameInput = document.querySelector("#meal-name");
const urlInput = document.querySelector("#meal-url");
const errorText = document.querySelector("#error");
const submitButton = document.querySelector("#submit-button");
const cancelButton = document.querySelector("#cancel-button");
const ingredientsInput = document.querySelector("#meal-ingredients");
const instructionsInput = document.querySelector("#meal-instructions");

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
    summary.textContent = `${meal.name} · ${lastMadeText(meal.last_cooked)}`;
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

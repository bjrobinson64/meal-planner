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

async function loadMeals() {
  const res = await fetch("/api/meals");
  const meals = await res.json();

  list.replaceChildren();

  for (const meal of meals) {
    const li = document.createElement("li");
    const details = document.createElement("details");
    const summary = document.createElement("summary");
    summary.textContent = meal.name;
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

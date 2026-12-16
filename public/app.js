const list = document.querySelector("#meals");
const form = document.querySelector("#meal-form");
const nameInput = document.querySelector("#meal-name");
const urlInput = document.querySelector("#meal-url");
const errorText = document.querySelector("#error");

async function loadMeals() {
  const res = await fetch("/api/meals");
  const meals = await res.json();

  list.replaceChildren();

  for (const meal of meals) {
    const li = document.createElement("li");
    li.textContent = meal.name;
    list.append(li);
  }
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  const res = await fetch("/api/meals", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: nameInput.value,
      source_url: urlInput.value || null,
    }),
  });

  if (!res.ok) {
    const data = await res.json();
    errorText.textContent = data.error;
    return;
  }

  errorText.textContent = "";
  form.reset();
  loadMeals();
});

loadMeals();

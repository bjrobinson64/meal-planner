const list = document.querySelector("#meals");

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

loadMeals();

function isValidName(name) {
  return typeof name === "string" && name.trim() !== "";
}

function isValidDate(date) {
  if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return false;
  }

  const parsed = new Date(date);

  if (isNaN(parsed)) {
    return false;
  }

  return parsed.toISOString().slice(0, 10) === date;
}

function isValidLastsDays(value) {
  const n = Number(value);

  return Number.isInteger(n) && n >= 1 && n <= 7;
}

module.exports = { isValidName, isValidDate, isValidLastsDays };

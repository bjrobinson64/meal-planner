function isValidName(name) {
  return typeof name === "string" && name.trim() !== "";
}

function isValidDate(date) {
  return typeof date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(date);
}

module.exports = { isValidName, isValidDate };

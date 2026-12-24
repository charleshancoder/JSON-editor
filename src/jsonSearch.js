export function findJsonMatches(value, query) {
  if (!query) return [];

  const searchTerm = query.toLowerCase();
  const matches = [];

  function visit(currentValue, path) {
    if (typeof currentValue === "string") {
      if (currentValue.toLowerCase().includes(searchTerm)) {
        matches.push({ path, field: "value" });
      }
      return;
    }

    if (currentValue === null || typeof currentValue !== "object") return;

    for (const [key, child] of Object.entries(currentValue)) {
      const childPath = Array.isArray(currentValue)
        ? [...path, Number(key)]
        : [...path, key];

      if (
        !Array.isArray(currentValue) &&
        key.toLowerCase().includes(searchTerm)
      ) {
        matches.push({ path: childPath, field: "key" });
      }

      visit(child, childPath);
    }
  }

  visit(value, []);
  return matches;
}

export function getJsonSearchPathKey(path) {
  return JSON.stringify(path);
}

export function describeJsonPath(path) {
  return path.reduce((label, segment) => {
    if (typeof segment === "number") return `${label}[${segment}]`;
    return /^[A-Za-z_$][\w$]*$/.test(segment)
      ? `${label}.${segment}`
      : `${label}[${JSON.stringify(segment)}]`;
  }, "$");
}

function isRecord(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

export function discoverRecordArrays(value) {
  const datasets = [];

  function visit(current, path) {
    if (Array.isArray(current)) {
      if (current.length > 0 && current.every(isRecord)) {
        datasets.push({
          path,
          pathKey: JSON.stringify(path),
          label: describeJsonPath(path),
          records: current,
        });
      }
      current.forEach((item, index) => visit(item, [...path, index]));
      return;
    }

    if (!isRecord(current)) return;
    for (const [key, child] of Object.entries(current)) {
      visit(child, [...path, key]);
    }
  }

  visit(value, []);
  return datasets;
}

function getValueType(value) {
  if (value === null) return "null";
  if (Array.isArray(value)) return "array";
  return typeof value === "object" ? "object" : typeof value;
}

function formatExampleValue(value) {
  if (typeof value === "string") {
    const serialized = JSON.stringify(value);
    return serialized.length > 80 ? `${JSON.stringify(value.slice(0, 60))}…` : serialized;
  }
  if (Array.isArray(value)) {
    return value.length === 0 ? "[]" : `Array (${value.length} items)`;
  }
  if (isRecord(value)) {
    const propertyCount = Object.keys(value).length;
    if (propertyCount === 0) return "{}";
    return `Object (${propertyCount} ${
      propertyCount === 1 ? "property" : "properties"
    })`;
  }
  return String(value);
}

export function discoverJsonObjects(value) {
  const objects = [];

  function visit(current, path) {
    if (Array.isArray(current)) {
      current.forEach((item, index) => visit(item, [...path, index]));
      return;
    }
    if (!isRecord(current)) return;

    objects.push({
      path,
      pathKey: JSON.stringify(path),
      label: describeJsonPath(path),
      value: current,
    });
    for (const [key, child] of Object.entries(current)) {
      visit(child, [...path, key]);
    }
  }

  visit(value, []);
  return objects;
}

function countNullItems(value) {
  return Array.isArray(value)
    ? value.filter((item) => item === null).length
    : 0;
}

export function describeObjectProperties(value) {
  if (!isRecord(value)) return [];
  return Object.entries(value).map(([name, propertyValue]) => ({
    name,
    type: getValueType(propertyValue),
    exampleValue: formatExampleValue(propertyValue),
    nullCount: countNullItems(propertyValue),
  }));
}

export function summarizeRecords(records) {
  const fieldNames = new Set();
  for (const record of records) {
    for (const field of Object.keys(record)) fieldNames.add(field);
  }

  const fields = [...fieldNames].map((name) => {
    const typeCounts = {};
    const distinctValues = new Set();
    let missingCount = 0;
    let nullCount = 0;
    let arrayNullCount = 0;
    let numericCount = 0;
    let numericMin = Infinity;
    let numericMax = -Infinity;
    let numericTotal = 0;

    for (const record of records) {
      if (!Object.hasOwn(record, name)) {
        missingCount += 1;
        continue;
      }

      const value = record[name];
      if (value === null) {
        nullCount += 1;
        continue;
      }

      arrayNullCount += countNullItems(value);
      const type = getValueType(value);
      typeCounts[type] = (typeCounts[type] ?? 0) + 1;
      distinctValues.add(JSON.stringify(value));
      if (typeof value === "number" && Number.isFinite(value)) {
        numericCount += 1;
        numericMin = Math.min(numericMin, value);
        numericMax = Math.max(numericMax, value);
        numericTotal += value;
      }
    }

    const types = Object.keys(typeCounts);
    const type = types.length === 0 ? "null" : types.length === 1 ? types[0] : "mixed";
    const numericStats =
      type !== "number" || numericCount === 0
        ? null
        : {
            min: numericMin,
            max: numericMax,
            average: numericTotal / numericCount,
            count: numericCount,
          };

    return {
      name,
      type,
      typeCounts,
      missingCount,
      nullCount,
      arrayNullCount,
      distinctCount: distinctValues.size,
      numericStats,
    };
  });

  return { rowCount: records.length, fields };
}

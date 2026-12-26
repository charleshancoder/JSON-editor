import assert from "node:assert/strict";
import test from "node:test";
import {
  describeObjectProperties,
  discoverJsonObjects,
  discoverRecordArrays,
  summarizeRecords,
} from "../src/jsonAnalysis.js";

test("discovers root, nested, and array item objects by JSON path", () => {
  const value = {
    profile: { name: "Casey", config: {} },
    items: [{ sku: "A" }, { sku: "B" }],
  };

  assert.deepEqual(
    discoverJsonObjects(value).map(({ label }) => label),
    ["$", "$.profile", "$.profile.config", "$.items[0]", "$.items[1]"],
  );
});

test("describes object properties with types and concise example values", () => {
  assert.deepEqual(
    describeObjectProperties({
      name: "Casey",
      enabled: true,
      optional: null,
      tags: ["one", "two"],
      profile: { city: "Wellington" },
      empty: {},
    }),
    [
      { name: "name", type: "string", exampleValue: '"Casey"', nullCount: 0 },
      { name: "enabled", type: "boolean", exampleValue: "true", nullCount: 0 },
      { name: "optional", type: "null", exampleValue: "null", nullCount: 0 },
      { name: "tags", type: "array", exampleValue: "Array (2 items)", nullCount: 0 },
      { name: "profile", type: "object", exampleValue: "Object (1 property)", nullCount: 0 },
      { name: "empty", type: "object", exampleValue: "{}", nullCount: 0 },
    ],
  );
});

test("discovers record arrays at the root and nested paths", () => {
  const value = {
    users: [{ id: 1 }, { id: 2 }],
    response: {
      items: [{ name: "A" }],
      ignored: [1, 2, 3],
      "odd-key": [{ ok: true }],
      empty: [],
    },
  };

  assert.deepEqual(
    discoverRecordArrays(value).map(({ label, records }) => [label, records.length]),
    [
      ["$.users", 2],
      ["$.response.items", 1],
      ['$.response["odd-key"]', 1],
    ],
  );
});

test("ignores mixed arrays but discovers record arrays inside nested arrays", () => {
  const value = {
    mixed: [{ id: 1 }, null],
    nested: [[{ id: 1 }]],
  };

  assert.deepEqual(
    discoverRecordArrays(value).map(({ label }) => label),
    ["$.nested[0]"],
  );
});

test("summarizes missing, null, distinct, mixed, and numeric field values", () => {
  const summary = summarizeRecords([
    { score: 2, name: "A", optional: null },
    { score: 4, name: "A", optional: "present" },
    { score: 6, name: null, extra: true },
  ]);

  assert.equal(summary.rowCount, 3);
  assert.deepEqual(summary.fields, [
    {
      name: "score",
      type: "number",
      typeCounts: { number: 3 },
      missingCount: 0,
      nullCount: 0,
      arrayNullCount: 0,
      distinctCount: 3,
      numericStats: { min: 2, max: 6, average: 4, count: 3 },
    },
    {
      name: "name",
      type: "string",
      typeCounts: { string: 2 },
      missingCount: 0,
      nullCount: 1,
      arrayNullCount: 0,
      distinctCount: 1,
      numericStats: null,
    },
    {
      name: "optional",
      type: "string",
      typeCounts: { string: 1 },
      missingCount: 1,
      nullCount: 1,
      arrayNullCount: 0,
      distinctCount: 1,
      numericStats: null,
    },
    {
      name: "extra",
      type: "boolean",
      typeCounts: { boolean: 1 },
      missingCount: 2,
      nullCount: 0,
      arrayNullCount: 0,
      distinctCount: 1,
      numericStats: null,
    },
  ]);
});

test("labels fields with multiple observed types as mixed", () => {
  const [field] = summarizeRecords([{ value: 12 }, { value: "12" }]).fields;

  assert.equal(field.type, "mixed");
  assert.deepEqual(field.typeCounts, { number: 1, string: 1 });
  assert.equal(field.numericStats, null);
});

test("counts direct null items inside array properties and record fields", () => {
  const [mixedArray] = describeObjectProperties({
    items: [null, "a", null, { nested: null }],
  });
  assert.equal(mixedArray.nullCount, 2);

  const [nestedOnly] = describeObjectProperties({
    items: [{ nested: null }],
  });
  assert.equal(nestedOnly.nullCount, 0);

  const [recordField] = summarizeRecords([
    { tags: ["a", null] },
    { tags: [null, null] },
    { tags: null },
  ]).fields;
  assert.equal(recordField.nullCount, 1);
  assert.equal(recordField.arrayNullCount, 3);
});

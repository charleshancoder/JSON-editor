import test from "node:test";
import assert from "node:assert/strict";
import { findJsonMatches } from "../src/jsonSearch.js";

test("finds case-insensitive partial matches in keys and string values", () => {
  const value = {
    Settings: {
      theme: "LIGHT mode",
    },
  };

  assert.deepEqual(findJsonMatches(value, "light"), [
    { path: ["Settings", "theme"], field: "value" },
  ]);
  assert.deepEqual(findJsonMatches(value, "setting"), [
    { path: ["Settings"], field: "key" },
  ]);
});

test("searches strings inside arrays and ignores non-string primitive values", () => {
  const value = {
    items: ["match here", 42, true, null],
  };

  assert.deepEqual(findJsonMatches(value, "match"), [
    { path: ["items", 0], field: "value" },
  ]);
  assert.deepEqual(findJsonMatches(value, "42"), []);
});

test("finds a matching root string and returns no matches for an empty query", () => {
  assert.deepEqual(findJsonMatches("Root value", "value"), [
    { path: [], field: "value" },
  ]);
  assert.deepEqual(findJsonMatches({ key: "value" }, ""), []);
});

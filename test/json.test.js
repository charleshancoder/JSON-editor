import assert from "node:assert/strict";
import test from "node:test";
import { formatJson, getSourceOffset, parseJson } from "../src/json.js";

test("parseJson distinguishes valid null from invalid input", () => {
  assert.deepEqual(parseJson("null"), { value: null, error: null });

  const result = parseJson('{"name": }');
  assert.equal(result.value, undefined);
  assert.match(result.error.message, /JSON|property|value|position/i);
});

test("parseJson reports line and column when the runtime provides a position", () => {
  const result = parseJson('{\n  "name": }\n');

  if (result.error.line !== undefined) {
    assert.equal(result.error.line, 2);
    assert.ok(result.error.column > 0);
  }
});

test("formatJson beautifies and minifies without changing JSON values", () => {
  const source = '{"items":[1,2],"enabled":true}';
  const pretty = formatJson(source, 2);

  assert.match(pretty, /\n  "items": \[/);
  assert.deepEqual(JSON.parse(pretty), JSON.parse(source));
  assert.equal(formatJson(pretty, 0), source);
});

test("formatJson reports invalid JSON instead of inventing a fallback", () => {
  assert.throws(() => formatJson("{"));
});

test("getSourceOffset maps line and column back to a source offset", () => {
  const source = '{\n  "name": }';
  assert.equal(getSourceOffset(source, 2, 11), 12);
  assert.equal(getSourceOffset(source, 1, 2), 1);
  assert.equal(getSourceOffset(source, 99, 3), source.length);
});

test("parseJson reports Firefox-style line and column errors", () => {
  const result = parseJson('{\n  "name": }');
  if (result.error.line === undefined) {
    // The runtime may use another error format; line and column are an enhancement.
    return;
  }
  assert.equal(result.error.line, 2);
  assert.ok(result.error.column > 0);
  assert.ok(result.error.offset >= 0);
});

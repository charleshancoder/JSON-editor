import assert from "node:assert/strict";
import test from "node:test";
import {
  createJsonGraph,
  findMatchingGraphNodeIds,
  getExpandableArrayIds,
  getHiddenGraphMatchCount,
  getVisibleJsonGraph,
} from "../src/jsonGraph.js";

test("creates object nodes with inline scalar fields and labeled child edges", () => {
  const { nodes, edges } = createJsonGraph({
    name: "Casey",
    enabled: true,
    profile: { city: "Wellington" },
  });

  assert.deepEqual(nodes.map(({ data }) => [data.label, data.pathLabel, data.kind]), [
    ["$", "$", "object"],
    ["profile", "$.profile", "object"],
  ]);
  assert.deepEqual(nodes[0].data.properties, [
    { name: "name", type: "string", value: '"Casey"' },
    { name: "enabled", type: "boolean", value: "true" },
  ]);
  assert.deepEqual(edges.map(({ label, source, target }) => ({
    label,
    source,
    target,
  })), [
    {
      label: "profile",
      source: 'json:[]',
      target: 'json:["profile"]',
    },
  ]);
});

test("caps node height when its property list exceeds the scroll viewport", () => {
  const properties = Object.fromEntries(
    Array.from({ length: 8 }, (_, index) => [`field${index}`, index]),
  );
  const { nodes } = createJsonGraph(properties);

  assert.equal(nodes[0].height, 284);
});

test("represents arrays as nodes and keeps primitive items inline", () => {
  const { nodes, edges } = createJsonGraph({
    items: [1, null, { id: "A" }, []],
  });

  assert.deepEqual(nodes.map(({ data }) => [data.label, data.kind]), [
    ["$", "object"],
    ["items", "array"],
    ["[2]", "object"],
    ["[3]", "array"],
  ]);
  assert.deepEqual(nodes[1].data.properties, [
    { name: "[0]", type: "number", value: "1" },
    { name: "[1]", type: "null", value: "null" },
  ]);
  assert.equal(nodes[1].data.nullCount, 1);
  assert.equal(nodes[0].data.nullCount, 0);
  assert.deepEqual(edges.map(({ label }) => label), ["items", "[2]", "[3]"]);
  assert.equal(nodes[3].data.isEmpty, true);
  assert.equal(nodes[3].data.nullCount, 0);
});

test("counts direct null items in arrays for collapsed and expanded views", () => {
  const value = {
    mixed: [null, "ok", null, { nested: null }],
    nestedOnly: [{ value: null }],
  };

  const collapsed = getVisibleJsonGraph(value);
  const mixed = collapsed.nodes.find(({ id }) => id === 'json:["mixed"]');
  const nestedOnly = collapsed.nodes.find(({ id }) => id === 'json:["nestedOnly"]');

  assert.equal(mixed.data.nullCount, 2);
  assert.equal(nestedOnly.data.nullCount, 0);

  const expanded = getVisibleJsonGraph(value, new Set(['json:["mixed"]']));
  const expandedMixed = expanded.nodes.find(({ id }) => id === 'json:["mixed"]');
  assert.equal(expandedMixed.data.nullCount, 2);
});

test("creates a root value node for primitive JSON and empty nodes for collections", () => {
  const primitive = createJsonGraph("hello");
  const emptyObject = createJsonGraph({});
  const emptyArray = createJsonGraph([]);

  assert.deepEqual(primitive.nodes[0].data.properties, [
    { name: "value", type: "string", value: '"hello"' },
  ]);
  assert.equal(primitive.nodes[0].type, "value");
  assert.equal(emptyObject.nodes[0].data.isEmpty, true);
  assert.equal(emptyArray.nodes[0].data.isEmpty, true);
});

test("hides array descendants by default and reveals them when expanded", () => {
  const value = { members: [{ name: "Avery" }, { name: "Riley" }] };
  const graph = createJsonGraph(value);
  const arrayId = graph.nodes.find(({ type }) => type === "array").id;
  const collapsed = getVisibleJsonGraph(value);
  const expanded = getVisibleJsonGraph(value, new Set([arrayId]));

  assert.deepEqual(collapsed.nodes.map(({ data }) => data.label), ["$", "members"]);
  assert.equal(collapsed.nodes[1].data.isExpanded, false);
  assert.deepEqual(collapsed.edges.map(({ label }) => label), ["members"]);
  assert.deepEqual(expanded.nodes.map(({ data }) => data.label), [
    "$",
    "members",
    "[0]",
    "[1]",
  ]);
  assert.equal(expanded.nodes[1].data.isExpanded, true);
  assert.deepEqual(expanded.edges.map(({ label }) => label), [
    "members",
    "[0]",
    "[1]",
  ]);
});

test("matches graph nodes case-insensitively by label, key, or displayed value", () => {
  const value = {
    project: "Northstar",
    active: true,
    settings: {
      theme: "light",
      refreshSeconds: 30,
    },
    members: [{ name: "Avery", role: "editor" }],
  };
  const { nodes } = getVisibleJsonGraph(value);

  assert.deepEqual([...findMatchingGraphNodeIds(nodes, "")], []);
  assert.deepEqual([...findMatchingGraphNodeIds(nodes, "   ")], []);
  assert.deepEqual([...findMatchingGraphNodeIds(nodes, "north")], ["json:[]"]);
  assert.deepEqual([...findMatchingGraphNodeIds(nodes, "30")], [
    'json:["settings"]',
  ]);
  assert.deepEqual([...findMatchingGraphNodeIds(nodes, "true")], ["json:[]"]);
  assert.deepEqual([...findMatchingGraphNodeIds(nodes, "settings")], [
    'json:["settings"]',
  ]);
  assert.deepEqual([...findMatchingGraphNodeIds(nodes, "THEME")], [
    'json:["settings"]',
  ]);
  assert.deepEqual([...findMatchingGraphNodeIds(nodes, "avery")], []);
});

test("does not match hidden primitive items inside collapsed arrays and counts hidden matches", () => {
  const value = {
    tags: ["alpha", "beta"],
    members: [{ name: "Avery", role: "editor" }],
  };
  const collapsed = getVisibleJsonGraph(value);
  const tagsId = 'json:["tags"]';
  const membersId = 'json:["members"]';

  assert.deepEqual([...findMatchingGraphNodeIds(collapsed.nodes, "alpha")], []);
  assert.equal(getHiddenGraphMatchCount(value, new Set(), "alpha"), 1);
  assert.equal(getHiddenGraphMatchCount(value, new Set(), "avery"), 1);
  assert.equal(getHiddenGraphMatchCount(value, new Set(), "tags"), 0);

  const expanded = getVisibleJsonGraph(value, new Set([tagsId, membersId]));
  assert.deepEqual([...findMatchingGraphNodeIds(expanded.nodes, "alpha")], [
    tagsId,
  ]);
  assert.deepEqual([...findMatchingGraphNodeIds(expanded.nodes, "avery")], [
    'json:["members",0]',
  ]);
  assert.equal(
    getHiddenGraphMatchCount(value, new Set([tagsId, membersId]), "alpha"),
    0,
  );
  assert.equal(
    getHiddenGraphMatchCount(value, new Set([tagsId, membersId]), "avery"),
    0,
  );
});

test("collects all non-empty array ids including nested arrays for expand all", () => {
  const value = {
    empty: [],
    tags: ["alpha"],
    teams: [
      {
        name: "Core",
        members: [{ name: "Avery" }],
        notes: [],
      },
    ],
  };

  assert.deepEqual(getExpandableArrayIds("hello"), []);
  assert.deepEqual(getExpandableArrayIds({ a: 1, empty: [] }), []);

  const expandableIds = getExpandableArrayIds(value);
  assert.deepEqual(expandableIds, [
    'json:["tags"]',
    'json:["teams"]',
    'json:["teams",0,"members"]',
  ]);

  const fullGraph = createJsonGraph(value);
  const expanded = getVisibleJsonGraph(value, new Set(expandableIds));
  assert.equal(expanded.nodes.length, fullGraph.nodes.length);
  assert.equal(expanded.edges.length, fullGraph.edges.length);
  assert.equal(
    getHiddenGraphMatchCount(value, new Set(expandableIds), "avery"),
    0,
  );
});

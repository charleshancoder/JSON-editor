export const JSON_SAMPLES = [
  {
    id: "project",
    label: "Project config",
    detail: "Nested object",
    source: `{
  "project": "Northstar",
  "active": true,
  "settings": {
    "theme": "light",
    "refreshSeconds": 30
  },
  "members": [
    { "name": "Avery", "role": "editor" },
    { "name": "Riley", "role": "viewer" }
  ]
}`,
  },
  {
    id: "api",
    label: "API response",
    detail: "User & orders",
    source: `{
  "status": "ok",
  "requestId": "req_9f3c2a",
  "user": {
    "id": 482,
    "name": "Maya Lin",
    "email": "maya@example.com",
    "verified": true,
    "preferences": {
      "locale": "en-NZ",
      "timezone": "Pacific/Auckland",
      "notifications": true
    }
  },
  "orders": [
    {
      "id": "ord_101",
      "total": 84.5,
      "currency": "NZD",
      "paid": true
    },
    {
      "id": "ord_102",
      "total": 142.0,
      "currency": "NZD",
      "paid": false
    }
  ]
}`,
  },
  {
    id: "dataset",
    label: "Sales dataset",
    detail: "Record array",
    source: `[
  { "region": "North", "quarter": "Q1", "revenue": 42000, "units": 310, "online": true },
  { "region": "South", "quarter": "Q1", "revenue": 31500, "units": 240, "online": false },
  { "region": "West", "quarter": "Q1", "revenue": 54800, "units": 412, "online": true },
  { "region": "North", "quarter": "Q2", "revenue": 46900, "units": 355, "online": true },
  { "region": "East", "quarter": "Q2", "revenue": 29200, "units": 198, "online": false },
  { "region": "West", "quarter": "Q2", "revenue": 61300, "units": 460, "online": true }
]`,
  },
  {
    id: "schema",
    label: "Nulls & edges",
    detail: "Mixed types",
    source: `{
  "service": "inventory",
  "version": 2,
  "deprecated": null,
  "tags": ["warehouse", null, "nz", null],
  "limits": {
    "maxItems": 500,
    "retry": {
      "attempts": 3,
      "backoffMs": 250
    }
  },
  "items": [
    { "sku": "A-10", "stock": 14, "note": null },
    { "sku": "B-22", "stock": 0, "note": "Backordered" }
  ]
}`,
  },
];

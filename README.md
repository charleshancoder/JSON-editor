# JSON Editor

A small React app for editing JSON and exploring it first as an interactive node graph, with read-only tree and analysis views also available. The Graph view shows objects as nodes, with primitive properties inside each node and nested objects or arrays connected below. Array nodes start collapsed; expand one to reveal their items. The Analyze view explores object properties, profiles arrays of records, and charts numeric or categorical fields. Parsing, formatting, searching, importing, copying, saving, and analysis run entirely in the browser. JSON is never sent to or processed by a server.

The current document is stored in browser `localStorage`, so it remains available after refreshing or reopening the app on the same browser. Clearing the source removes it from local storage.

## Run locally

Use Node.js 22 or later.

```sh
npm install
npm run dev
```

Run the focused tests with `npm test` and create a production build with `npm run build`.

## Deploy to GitHub Pages

The included GitHub Actions workflow builds and deploys the site when changes are pushed to `main`.

1. In the repository settings, open **Pages** and set the build and deployment source to **GitHub Actions**.
2. Push a change to `main`, or run the **Deploy to GitHub Pages** workflow manually from the Actions tab.
3. Open the Pages URL shown in the deployment workflow.

Vite uses `/JSON-editor/` as the production base path for this repository.

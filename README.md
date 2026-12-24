# JSON Editor

A small React app for editing JSON and inspecting its structure in a read-only tree. Formatting and parsing happen in your browser; the app has no backend.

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

# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Assumption: people who need to inspect or edit JSON in a browser. A narrower primary audience is unconfirmed.

## Product Purpose

Provide a JavaScript-based JSON editor that can be hosted on GitHub Pages. Success means a user can edit JSON in the browser and see a readable tree view.

## Positioning

Open decision: no differentiator beyond the requested browser-based editor has been established.

## Operating Context

Assumption: users paste or type JSON into a text editor and inspect its structure in a synchronized visual tree.

## Capabilities and Constraints

- Confirmed: React implementation, static GitHub Pages hosting, client-side operation, text editing, read-only tree view, beautify/minify, and parse-error feedback.
- Confirmed: an Analyze view can inspect root and nested objects, profile arrays of records, and show simple field distributions locally.
- Confirmed: JSON import/export and analysis are handled in the browser without server-side processing.
- Confirmed: JSON content remains in the browser; no server-side processing is needed.

## Brand Commitments

None established.

## Evidence on Hand

No product-specific assets, user research, or external proof supplied.

## Product Principles

- Keep the editing task central.
- Make invalid JSON recoverable by preserving its text and showing parse errors.
- Keep the first version static and client-side.


# AGENTS.md

## Overview

This repository contains a static frontend app for analyzing HAR files locally in the browser.

Core expectations:

- keep the app browser-first
- do not introduce a backend unless explicitly requested
- preserve local-first persistence with IndexedDB
- preserve the current one-HAR-per-tab model

## Architecture

- `src/App.tsx`: app shell, theme toggle, import flow wiring, conditional right pane
- `src/store.ts`: workspace state and persistence coordination
- `src/lib/har.ts`: HAR validation, normalization, search, summaries
- `src/lib/storage.ts`: IndexedDB schema and persistence helpers
- `src/components/*`: UI panels and inspector views
- `src/styles.css`: global layout and theme tokens for light/dark mode

## Development Rules

- Prefer small focused changes over broad rewrites.
- Keep the right pane conditional on request selection.
- Keep request inspection categories aligned with current DevTools-style sections.
- If you add UI states, make sure they work in both light and dark themes.
- If you add persistence, keep storage local to the browser unless told otherwise.
- Do not commit generated files like `dist/`, `node_modules/`, or `*.tsbuildinfo`.

## Validation

Before finishing changes, run:

```bash
npm test
npm run build
```

## Testing Priorities

When modifying behavior, prefer covering:

- HAR import and restore flow
- request selection and right-pane visibility
- search/filter behavior
- request/response body rendering
- persistence-sensitive state changes

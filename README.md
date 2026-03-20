# HAR Manager

HAR Manager is a browser-first web app for inspecting `.har` files exported from browser DevTools.

It lets you:

- import HAR files with a file picker
- keep imported HARs open as persistent tabs
- restore tabs after reload with IndexedDB
- search and filter requests within each HAR
- inspect requests across overview, request, response, headers, cookies, timings, and raw views
- switch between light and dark theme

## Stack

- React
- TypeScript
- Vite
- Zustand
- IndexedDB via `idb`
- Zod
- Vitest
- Playwright

## Getting Started

Install dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

Build for production:

```bash
npm run build
```

Run tests:

```bash
npm test
```

## Project Structure

```text
src/
  components/   UI building blocks
  lib/          HAR parsing, formatting, IndexedDB persistence
  App.tsx       App shell and high-level state wiring
  store.ts      Workspace state management
  styles.css    Global styles and theme tokens
  types.ts      Shared types

tests/
  App.test.tsx  Component-level behavior tests
  har.test.ts   HAR parsing and search tests
```

## Notes

- Imported HAR data is stored locally in the browser. There is no backend.
- The right inspector pane only appears after selecting a request.
- Request and response JSON bodies are pretty-printed in the preview when possible.


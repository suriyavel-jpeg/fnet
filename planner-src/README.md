# Fnet Planner

[Open Planner](https://suriyavel-jpeg.github.io/fnet/planner/) from the Fnet header. The planner is a static React and TypeScript application. Fnet supplies its shared fonts, colors, pointer and question index. No account, API key or server is required.

## Planning

Use Today to add assignments, paste several lines, or open the task menu to move or duplicate work. Calendar provides date-only Month, Week, Day and Agenda views. Estimated minutes describe workload. Preply uses the same events as Calendar.

In Mastery, type a decimal between 0 and 10. Blank topic scores show the rated subtopic average. The topic pencil edits priority, preparation, deadline and notes. The subtopic pencil edits notes alone. Use Organize to rename or move items. View notes on the deadline in Day or open its calendar entry.

## Storage

Data stays in IndexedDB in the current browser. Use Settings to export JSON before switching devices or clearing storage. Import replaces the plan after confirmation. Keep exports private. Schema v3 migrates older backups, keeps approved reviews as ordinary assignments and preserves previous subtopic deadlines in notes. Templates are no longer offered. There is no connection to practice history.

## Development and GitHub Pages

Use Node.js 22.12+ and npm. From the repository root run

```sh
cd planner-src
npm ci
npm test
npm run build
cd ..
mkdir -p planner
cp -R planner-src/dist/. planner/
python3 -m http.server 8000 --bind 127.0.0.1
```

Open http://127.0.0.1:8000/planner/ for integration testing. Serve the whole repository so the shared styles and practice index resolve. For iterative development use `npm run dev` in planner-src with Vite configured to serve the parent assets, or rebuild and refresh the root server. The build intentionally leaves the parent stylesheets external.

Tests cover calendar boundaries, rating validation, migration and invalid backups. Publish the built planner directory with the source on main. GitHub Pages serves the repository root with relative paths and hash navigation.

Original planner code uses the MIT license. See LICENSE and public/THIRD_PARTY_LICENSES.txt. This does not cover Fnet content or official exam materials.

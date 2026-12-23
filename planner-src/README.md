# Fnet Planner

[Open Planner](https://suriyavel-jpeg.github.io/fnet/planner/) from the Fnet header. The planner is a static React and TypeScript application. Fnet supplies its shared fonts, colors, pointer and question index. No account, API key or server is required.

## How to plan

- **Today** uses your local calendar date. Type a task and press Enter, paste several lines or start with a template. Templates append independent tasks. Use the task menu to rename, move, copy, reorder or delete. Completed tasks can be reopened. Use the top arrows for undo and redo.
- **Calendar** offers month, week, day and agenda views. Drag a task onto a time slot or edit its scheduled date and time. A deadline can differ from when you plan to work. On small screens the week becomes a stack of days. To create an exam, choose Create and add the Exam property. It starts at 75 minutes and 25 questions. Save + plan review opens a second draft. Exam paper reservations are reminders only and do not filter Fnet practice.
- **Tasks** includes a searchable inbox, starred and unscheduled tasks and custom lists. Add properties only as needed. Repeating tasks have a finite end date. Copy day/week creates new manual tasks without copying extra time blocks or deadlines.
- **Mastery** is manual. An unrated entry is excluded while a zero counts. Add or hide columns using Properties. Ratings have no effect on your schedule.
- **Preply** uses the same session as the calendar. Write the agenda, questions and reflection together. Use Previous sessions to bring forward selected material. Links and equations go in notes. Type /heading, /list, /checklist or /equation on its own line and press Enter.
- Use the gear for defaults, appearance, start page, templates and backups. Search with Ctrl/Cmd+K.

## Performance sync

This local preference starts off. Turn it on in Today or Settings. In the same browser profile and origin, Today reads Fnet's `fnet.v1` practice attempts and matches IDs against the public question index. Each question counts once, using its latest result. Misses and skips are grouped by topic and ordered by the number left to solve. Voided and unknown questions are excluded. A correct retry updates the ideas. Suggestions can be dismissed or disabled.

Plan review opens a draft with question IDs and a three-minute estimate per problem. Nothing is scheduled until you save. An approved Sync task remains editable and is never automatically moved or deleted. Turning sync off hides those tasks across views and totals. Turning it on restores them. Choose Keep in my plan to make an individual task permanent. Manual tasks, ratings and notes are independent of the switch. Changing a manual task while sync is on is still a manual edit.

## Privacy and backups

Planner records live in IndexedDB (`fma-preparation`, store `plans`). Settings and data edits save locally. The sync permission is a browser preference (`fnet.planner.sync` in localStorage). There is no cross-device service and no practice history is uploaded. Multiple tabs detect conflicting saves, so prefer one editing tab. Clearing site data, changing origin, private browsing or browser eviction can remove access to local records.

Use Settings → Export JSON backup before switching devices, clearing storage or importing. Store it privately. On the destination choose Import JSON backup, check the summary, export the existing plan if needed and confirm replacement. Import replaces the plan, including hidden Sync tasks. It does not import practice history, change the device sync preference or merge plans. Use Fnet's separate progress export for practice records. Resetting the planner does not clear Fnet. Backups can contain private study notes and question IDs. Never commit them.

Schema v2 validates imports with Zod before replacement. Version 1 backups use the old ability score if present, otherwise confidence. If the ratings differed, both old scores remain in the subtopic notes. Former task references and session fields move into notes. To migrate from a standalone version use its JSON export. Future transformations belong in migrate() before current schema validation.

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

Tests exercise dates, ratings, template independence, migration, invalid imports, latest-attempt logic and visibility across toggles. Before a release check a manual task, a missed practice question, approving a suggestion, toggling off, refresh and toggling back on. Check phone-size and desktop calendars, editing, undo and restore with disposable local data.

Publish by committing both planner-src and planner, removing superseded hashed assets in planner/assets after checking references. This repository serves the main branch root through GitHub Pages. Keep .nojekyll and the relative paths. No second deployment workflow is needed. The browser uses hash navigation under /planner/ so refresh requires no rewrite rules.

## Architecture and license

The store serializes IndexedDB writes, tracks revisions and supplies visible tasks to all views. The model owns stable IDs, validation and migrations. performance.ts is a pure read model. sync.tsx reads local practice when enabled. FullCalendar handles calendar interactions, TanStack Table renders topic columns, and Tiptap and KaTeX support formatted notes. The planner's original code is MIT licensed. See LICENSE and public/THIRD_PARTY_LICENSES.txt. That license does not cover other Fnet content, textbooks or exam materials.

# AGENTS.md — Obsidian Simple Calendar

## Project overview

Obsidian plugin (id `obsidian-simple-calendar`) that renders reminders as a day-planner calendar and fires system notifications. Supports one-shot, daily/weekly/monthly/yearly recurring reminders with intra-day single-time or interval modes.

Backwards compatible with the former `simple-reminder` plugin: same data schema, `simple-reminder` code block still registered, and a one-click import of `.obsidian/plugins/simple-reminder/data.json` (auto on first load when the plugin has no reminders of its own, plus a manual command/settings button). Never break that compatibility surface: plugin id, data schema, `simple-reminder` code block name, and command ids are all part of the public contract.

Completed one-shot reminders are auto-deleted after 3 days unless re-opened. Each reminder can have a custom emoji icon and an optional "remind before" pre-alert.

## Tech stack

- **TypeScript** (strict mode, ES2018 target, ESM)
- **esbuild** for bundling
- **vitest** for unit tests
- **ESLint + Prettier** for code quality and static analysis
- **Obsidian Plugin API** (external, not bundled)

## Key commands

```bash
npm run dev          # watch mode with inline sourcemaps
npm run build        # typecheck + production build (minified)
npm run deploy -- /path/to/vault   # copy dist/ into a vault plugin folder (or set OBSIDIAN_VAULT)
npm test             # run unit tests once
npm run test:watch   # run tests in watch mode
npm run lint         # check code quality
npm run lint:fix     # auto-fix lint issues
npm run format       # format code with Prettier
```

**After each feature:** run `npm run lint && npm test && npm run build` to verify code quality, tests, and build.

## Architecture

```
src/
  main.ts              — Plugin entry (SimpleCalendarPlugin): lifecycle, check loop, notifications, view management, pruning, code block processors, legacy import
  types.ts             — Reminder, PluginSettings, LegacyReminder, CodeBlockConfig interfaces + defaults
  utils.ts             — Pure functions: generateId, fmtDate, calcNextTrigger, advanceTrigger, migrateLegacyReminder, pruneOldCompleted, parseCodeBlockConfig, event span helpers (calcDurationMinFromDateTime, calcRepeatDurationMin, calcRepeatEndOffset, calcAllDayDurationMin, localTsFromYmdHm), calendar geometry (buildCalendarEvents, layoutOverlaps, eventSpan, occurrencesForDay)
  api.ts               — Public API for other plugins (add/remove/get reminders, event system)
  i18n.ts              — EN/RU string dictionaries, language resolution
  ReminderWidget.ts    — Reusable interactive reminder list/widget UI
  CalendarWidget.ts    — Reusable day-planner calendar UI (day/multi-day, all-day band, now-line)
  ReminderCodeBlock.ts — Markdown code block processor (MarkdownRenderChild)
  CalendarCodeBlock.ts — `simple-reminder-calendar` code block processor
  ReminderView.ts      — Obsidian ItemView (sidebar panel)
  CalendarView.ts      — Obsidian ItemView (calendar panel)
  ReminderViewModal.ts — Reminder detail view modal
  AddReminderModal.ts  — Modal for creating/editing reminders
  CalendarModal.ts     — Calendar overview modal
  SettingsTab.ts       — Obsidian PluginSettingTab
  emojis.ts            — Emoji categories and selection list
scripts/
  deploy.mjs           — Copies dist/ into <vault>/.obsidian/plugins/obsidian-simple-calendar/
tests/
  utils.test.ts        — Tests for scheduling, migration, helpers, remindBefore, calendar geometry, legacy import, parseCodeBlockConfig
  i18n.test.ts         — Tests for i18n strings, EN/RU consistency
dist/                  — Build output (main.js, manifest.json, styles.css) — gitignored
```

## Conventions

- **No comments** unless explicitly requested
- **No emojis** in code (only in UI strings in i18n.ts and user-chosen emoji)
- Follow existing naming: `camelCase` for variables/functions, `PascalCase` for types/classes
- All UI strings go through `i18n.ts` — never hardcode text in components
- Pure logic lives in `utils.ts` — keep it framework-agnostic
- DOM manipulation stays in views/modals — use Obsidian's `createEl`/`createDiv` API
- **Mobile compatibility** — all changes must work correctly on mobile devices (iOS/Android): touch events, no hover-only interactions, responsive layout
- **IMPORTANT RULE**: Any changes to existing logic, addition of new features, or removal of mechanics MUST be documented in `README.md` as well. This is a strict requirement to keep documentation in sync with the codebase.

## Important implementation details

### Reminder types
- `once` — fires at `specificTs`, then marks as `checked = true` with `completedAt` timestamp
- `repeat` — uses `repUnit`/`repStep` for inter-day scheduling + `intraDayMode` for time-of-day

### Intra-day modes
- `single` — fires at a specific HH:MM each valid day
- `interval` — fires every N minutes within a time window (`timeWindowStart` to `timeWindowEnd`)

### Emoji
- Each reminder has an `emoji` field (string, default `'⏰'`)
- Shown in the sidebar list and used in OS notifications
- User can type/paste any emoji in the modal form

### Remind before ("Напомнить за")
- Optional pre-alert that fires X minutes/hours/days/weeks/months/years before the main trigger
- Stored as `remindBeforeValue` + `remindBeforeUnit` on the reminder
- Runtime `remindBeforeTrigger` tracks when the pre-alert should fire
- When `remindBeforeTrigger` fires: sends notification, sets `remindBeforeTrigger = null`
- When main trigger fires and advances (repeat): recalculates `remindBeforeTrigger`
- Business logic in utils.ts: `remindBeforeToMs(value, unit)`, `calcRemindBeforeTrigger(r)`

### Check loop
- Runs at `checkIntervalSec` (default 30s, min 2s)
- Two-pass per reminder:
  1. Check `remindBeforeTrigger` — if due, fire pre-alert and clear trigger
  2. Check `nextTrigger` — if due, fire main notification
- On fire (once): 
  - If `nagMode` is false: notification → `checked = true` → `completedAt = now` → clear triggers → save → refresh view
  - If `nagMode` is true: notification → `advanceTrigger` by `nagIntervalMin` → recalculate `remindBeforeTrigger` → save → refresh view
- On fire (repeat): notification → `advanceTrigger` → recalculate `remindBeforeTrigger` → save → refresh view

### Completed reminder pruning
- `pruneOldCompleted()` removes reminders where `checked === true` and `completedAt` is older than 3 days
- Called on plugin load and at the start of each check cycle
- Re-opening a reminder via edit modal resets `checked`, `completedAt`, and restores `nextTrigger`

### API events
- `reminder-fired` — when a reminder triggers
- `reminder-added` / `reminder-removed` / `reminder-updated` — CRUD operations
- Access via `app.plugins.plugins['simple-reminder'].api`

### Nag Mode (Persistent Notification)
- Can be enabled for `once` reminders.
- If enabled (`nagMode = true`), the reminder does not auto-complete on trigger.
- Instead, `nextTrigger` is advanced by `nagIntervalMin` minutes.
- It will keep firing and advancing until the user manually checks it off in the UI.
- If nag mode is disabled for an overdue one-shot reminder, `shouldAutoCompleteOnceReminder` marks it as completed (`checked = true`, `completedAt = now`) on save and on the nearest check loop tick.

### Notification Click Handling
- Logic handled via `shouldCompleteReminderOnClick(r, now, isPreAlert)` pure function in `utils.ts`
- If notification clicked and event date has not arrived yet (`now < eventDate` or `isPreAlert`), or if `nagMode` is enabled: reminder is not completed; opens modal/URL
- If notification clicked, event date has arrived (`now >= eventDate`), and `nagMode` is false: marked as completed (`checked = true`, `completedAt = now`, clears triggers)
- For repeat reminders with `nagMode`: silences nag until next trigger

### Naming and compatibility surface

- Plugin id / manifest id / vault folder: `obsidian-simple-calendar`; display name comes from `t.pluginName`
- Command **ids** are stable (`open-panel`, `add-reminder`, `insert-widget`, …) — only display names are prefixed with the plugin name via `cmd()`
- Code blocks: `simple-reminder` + `simple-reminder-list` + `simple-calendar-list` render the reminder list; `simple-calendar` + `simple-reminder-calendar` render the calendar
- Public API interface/class: `SimpleCalendarAPI` / `SimpleCalendarAPIImpl`; API version stays `1.1.0` while changes are additive
- Legacy import: `readLegacySettings()` scans `LEGACY_PLUGIN_IDS` paths, `parseLegacySettings()` validates, `mergeImportedReminders()` dedupes by id; `settings.legacyImported` guards the automatic run

### Event span fields (modal)

`AddReminderModal` models an event with an explicit start and an optional end, switched by a single **All day** checkbox that sits directly under the date/time heading in both modes:

- **One-shot, timed** — `specificDate` (`datetime-local`) plus optional `onceEndDate`; `durationMin = calcDurationMinFromDateTime(start, end)`
- **One-shot, all day** — `allDayStartDate` + `allDayTime` (labelled *On-the-day reminder time*, not a pre-alert) build `specificTs` via `localTsFromYmdHm`; `allDayEndDate` (inclusive) feeds `calcAllDayDurationMin`
- **Repeat, timed** — `intraTime` plus optional `repEndTime` and `repEndOffsetDays` (0…6); `durationMin = calcRepeatDurationMin(...)`, and `calcRepeatEndOffset` recovers the offset when re-opening an event
- **Repeat, all day** — `allDayTime` becomes `intraDayTime`, the duration drop-down (1…7 days) becomes `durationMin`, and `allDayStartDate` is written to `startDate` (the duplicate **Repetition starts on date** toggle is hidden in Advanced while all-day is on)
- The on-the-day reminder time always lands on the start date (first day of a multi-day span) — `simple-reminder` all-day reminders keep firing unchanged
- The persistent-notification toggle is a standalone section below the timing block, in both modes
- `reminderToFD` round-trips every case above, so re-opening an event never loses its span

### Calendar (day-planner)
- `CalendarWidget` renders any range of reminders as an hour grid; pure geometry lives in `utils.ts`
- `Reminder.durationMin` (minutes) and `Reminder.allDay` are **display-only** — they never affect triggers, nagging, or completion
- Normalization on load: `durationMin` → `null` unless a positive number, `allDay` → strict boolean (`normalizeReminder` in `main.ts`)
- Settings (`calendarDayStartHour`, `calendarDayEndHour`, `calendarRowMinutes`, `calendarWeekDays`, `calendarAutoScrollNow`) are clamped by `normalizeCalendarSettings()` and applied live via `applyCalendarSettings()`
- Multi-day columns always start on Monday (`mondayOf`); all-day spans are excluded from lane layout
- Registered as `VIEW_TYPE_CALENDAR` (`simple-reminder-calendar-view`) with ribbon icon, commands, and the `simple-reminder-calendar` code block (`view: day|multi`)

### Migration
- `migrateLegacyReminder` converts old reminder formats (`specific`, `flexible`, `scheduled`, `periodic`) to the current `once`/`repeat` schema
- Already-migrated reminders pass through unchanged

## Testing

Tests cover the critical scheduling logic in `utils.ts` and i18n dictionaries. **All business logic (pure functions in utils.ts) must be covered by unit tests.**

**`tests/utils.test.ts`** (215 tests):
- `generateId` — uniqueness, format
- `mondayOf` — all edge cases (Mon-Sun, time reset, immutability)
- `calcNextTrigger` — once (future/past/null/equal), daily/weekly/monthly/yearly with step > 1, interval mode, overnight windows, end dates, malformed inputs, null fields
- `advanceTrigger` — once null, progression, null nextTrigger, past endDate
- `migrateLegacyReminder` — all legacy types (specific/flexible/scheduled/periodic), defaults, empty objects
- `pruneOldCompleted` — removes old completed, keeps recent, handles edge cases
- `remindBeforeToMs` — all 6 units (minute, hour, day, week, month, year), zero value
- `calcRemindBeforeTrigger` — future trigger, null fields, past trigger, different units
- Event span helpers — `calcDurationMinFromDateTime`, `calcRepeatDurationMin`, `calcRepeatEndOffset`, `calcAllDayDurationMin`, `localTsFromYmdHm`
- Calendar geometry — `calendarDayCount`, `occurrencesForDay`, `eventSpan`, `buildCalendarEvents`, `layoutOverlaps`, `formatScheduleSummary` with duration/all-day, `parseCodeBlockConfig` view key

**`tests/i18n.test.ts`** (63 tests):
- `resolveLanguage` — explicit en/ru, auto fallback
- English strings — all UI text, plural/singular forms, rule formatters
- Russian strings — all UI text, plural forms, rule formatters
- Calendar / event-span strings — EN + RU labels, duration formatter, validation notices, key-set parity

Run with `npm test`. Add tests for any new scheduling logic or language strings.

## Linting

ESLint + Prettier enforce code quality:
- `@typescript-eslint/recommended` rules (strict mode for `src/`)
- Prettier formatting (single quotes, trailing commas, 120 char line width)
- Additional strict rules: `eqeqeq` (smart), `no-var`, `prefer-const`, `@typescript-eslint/no-explicit-any` (error)
- Test files have relaxed rules (no unused-var, no-explicit-any checks)
- Run `npm run lint && npm test && npm run build` after each feature addition

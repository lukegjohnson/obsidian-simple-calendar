# Obsidian Simple Calendar

[English](#features) | [Русский](#возможности)

An Obsidian plugin that turns your reminders into a day-planner calendar with system notifications. Create tasks, schedule recurring reminders, view them on an hour-by-hour timeline, embed interactive widgets directly in your notes, and never miss a deadline.

> **Coming from [Simple Reminder](#migrating-from-simple-reminder)?** Simple Calendar is a drop-in successor: your reminders, code blocks and settings keep working. Import them in one click from plugin settings.

---

## Features

- **Two Reminder Types:**
  - **Once** — single notification at a specific date and time
  - **Repeat** — recurring reminders (daily, weekly, monthly, yearly) with customizable intervals
- **Intra-Day Modes for Recurring Reminders:**
  - **Single** — triggers at a specific time (HH:MM) on scheduled days
  - **Interval** — triggers every N minutes within an active time window
- **Desktop System Notifications** via the Web Notification API with automatic fallback to Obsidian Notice on mobile devices or when system permissions are denied
- **Configurable Check Interval** — from 2 seconds upwards (default: 30s)
- **Automatic Pruning** — completed one-shot reminders are automatically deleted after 3 days (customizable)
- **Pre-Alert Notifications ("Remind Before")** — receive heads-up notifications minutes, hours, days, weeks, months, or years before the event
- **Reopen Completed Reminders** — easily uncheck completed reminders before they are pruned
- **Nag Mode (Persistent Notifications):**
  - **For one-shot reminders**: repeats every N minutes until manually checked off. If the trigger time has passed, the cycle continues without interruption even after editing
  - **For recurring reminders**: repeats every N minutes until clicked or until the next trigger
- **URL & Note Links:**
  - Attach multiple links: up to one internal note link (`[[Note Name]]`) and any number of external web links (http, https, ftp, ssh, etc.)
  - Clicking a notification triggers all links: opens all external URLs in your browser and navigates to the note in Obsidian
- **Calendar Overview:**
  - Annual and monthly calendar modal with quick navigation, reminder indicators, and day schedule
  - Add reminders directly from the month view with the compact `+` button
  - Click any reminder in the calendar list to edit it directly
- **Day-Planner Calendar** (`simple-calendar`) — a day/timeline view of your reminders with proportional event blocks, an all-day band, a now-line and auto-scroll to the current time
  - **Day view** — a single day laid out as an hour grid; events are drawn with the correct height and offset
  - **Multi-day view** — 3, 5 or 7 day columns (Monday start) with horizontal scrolling when they don't fit
  - **Event durations & all-day** — reminders can carry an end time or a multi-day all-day span; this only affects the calendar display, never notifications
  - Tap an event to open its details, tap an empty slot to create a reminder prefilled with that date and time
- **Markdown Code Block Widget** (`simple-reminder`, `simple-reminder-list`, `simple-calendar-list`) — embed interactive reminder lists inside any note with custom filtering, grouping, and headers
- **Markdown Calendar Widget** (`simple-calendar`, alias `simple-reminder-calendar`) — embed the day-planner calendar inside any note, in day or multi-day mode
- **Backwards compatible with Simple Reminder** — one-click import of existing reminders, identical data format, and the old `simple-reminder` code block keeps working
- **Bilingual Interface** — English and Russian with automatic locale detection or manual selection
- **Full Theme Compatibility** — built using Obsidian CSS variables to seamlessly match any theme

---

## Mobile Devices

> On **iOS and Android**, notifications only fire **while Obsidian is open and active on screen**. If the app is closed, minimized, or the device is locked, notifications will not appear due to OS platform restrictions.

---

## Installation

### Community Plugins *(coming soon)*

1. In Obsidian, go to **Settings → Community plugins → Browse**
2. Search for **Simple Calendar**
3. Click **Install**, then **Enable**

### Manual Installation

1. Download the latest release from [Releases](../../releases)
2. Extract the archive containing `main.js`, `manifest.json`, and `styles.css`
3. Copy these files into `<vault-path>/.obsidian/plugins/obsidian-simple-calendar/`
4. In Obsidian: **Settings → Community plugins** → enable **Simple Calendar**

### Via BRAT (Beta Reviewer Auto-update Tool)

1. Install the [BRAT](https://github.com/TfTHacker/obsidian42-brat) plugin from Community Plugins
2. In BRAT settings, choose **BRAT: Add a beta plugin for testing**
3. Enter the repository URL: `https://github.com/dimanchello/obsidian-simple-calendar`
4. Click **Add Plugin**, then enable it in Obsidian settings

---

## Building from Source

**Requirements:** Node.js >= 18, npm >= 9

```bash
git clone https://github.com/dimanchello/obsidian-simple-calendar.git
cd obsidian-simple-calendar
npm install

# Development watch mode
npm run dev

# Production build
npm run build

# Copy the build straight into a vault (see "Testing in your own vault")
npm run deploy -- /path/to/your/vault

# Run unit tests
npm test

# Linting and formatting
npm run lint
npm run format
```

Copy the build output from `dist/` (`main.js`, `manifest.json`, `styles.css`) to your vault's plugin directory, or use `npm run deploy`.

### Testing in Your Own Vault

The plugin id is `obsidian-simple-calendar`, so the build must live in `<vault>/.obsidian/plugins/obsidian-simple-calendar/`.

**Option A — deploy script (recommended).** Builds are copied for you; the vault is auto-detected from Obsidian's own config if you omit the path:

```bash
npm run build
npm run deploy -- /path/to/your/vault   # or: OBSIDIAN_VAULT=/path/to/your/vault npm run deploy
```

**Option B — watch mode.** Run `npm run dev` in one terminal, then reload Obsidian after each save with `Ctrl/Cmd + P → Reload app without saving`.

**Option C — symlink**, so a rebuild is picked up on reload without copying:

```bash
mkdir -p "/path/to/vault/.obsidian/plugins/obsidian-simple-calendar"
ln -s "$PWD/dist/main.js" "/path/to/vault/.obsidian/plugins/obsidian-simple-calendar/main.js"
cp manifest.json styles.css "/path/to/vault/.obsidian/plugins/obsidian-simple-calendar/"
```

After any build: enable the plugin under **Settings → Community plugins** (turn off **Restricted mode** first) and reload Obsidian. Use a separate test vault first if you already keep reminders in it.

### Migrating from Simple Reminder

Simple Calendar replaces the `simple-reminder` plugin but keeps everything backwards compatible:

- **Reminders import automatically.** If Simple Calendar has no reminders of its own and it finds `.obsidian/plugins/simple-reminder/data.json` in the vault, it imports them on the first load (legacy reminder formats are migrated the same way as before).
- **Or import manually:** run **Simple Calendar: Import from Simple Reminder** or press **Import** in **Settings → Management**. Importing never overwrites existing reminders — only reminders with unknown ids are added.
- **Copying the folder works too:** the data file format is unchanged, so copying `data.json` from `simple-reminder` into `obsidian-simple-calendar` (then reloading Obsidian) is equivalent to the import button.
- **Existing notes keep working.** The `simple-reminder` code block is still registered, and the reminder data schema is identical.
- **Settings** such as check interval, language, grouping and pruning are read from the imported file when it is adopted.

> The old `simple-reminder` plugin and Simple Calendar can stay installed side by side; Simple Calendar never writes to the other plugin's folder.

### Project Structure

```
obsidian-simple-calendar/
├── dist/                    # Build output (copy to your Obsidian vault)
│   ├── main.js
│   ├── manifest.json
│   └── styles.css
├── src/
│   ├── main.ts              # Entry point, check loop, notification dispatcher
│   ├── types.ts             # TypeScript interfaces and defaults
│   ├── utils.ts             # Pure functions: scheduling, migration, pruning, parsing
│   ├── api.ts               # Public API for third-party plugins
│   ├── i18n.ts              # Localization dictionaries and language resolver
│   ├── ReminderWidget.ts    # Reusable interactive reminder list UI
│   ├── CalendarWidget.ts    # Reusable day-planner calendar UI
│   ├── ReminderCodeBlock.ts # Markdown code block processor (MarkdownRenderChild)
│   ├── CalendarCodeBlock.ts # Markdown calendar code block processor
│   ├── ReminderView.ts      # Obsidian ItemView (sidebar panel)
│   ├── CalendarView.ts      # Obsidian ItemView (calendar panel)
│   ├── AddReminderModal.ts  # Modal for creating/editing reminders
│   └── SettingsTab.ts       # Plugin settings page
├── tests/
│   ├── utils.test.ts        # Unit tests for scheduling, parsing, and migration
│   └── i18n.test.ts         # Unit tests for translation dictionaries
├── scripts/
│   └── deploy.mjs           # Copies dist/ into a vault's plugin folder
├── styles.css               # Plugin stylesheet
├── manifest.json            # Obsidian plugin manifest (id: obsidian-simple-calendar)
├── package.json
├── tsconfig.json
└── esbuild.config.mjs
```

---

## Usage

### Opening the Sidebar Panel

Click the **bell icon** in the left ribbon or run the command **Simple Calendar: Open panel** from the command palette (`Ctrl/Cmd + P`).

### Opening the Calendar Panel

Click the **calendar icon** in the left ribbon or run the command **Simple Calendar: Open calendar panel**. The panel opens in day view; use the **Day / Multi-day** switch to change mode, the arrows or **Today** to navigate, the date label to open the month/year calendar, and **+** to add a reminder.

Use the command **Simple Calendar: Switch calendar view** to toggle every open calendar panel and calendar widget between day and multi-day mode.

### Embedding Widgets in Notes (Code Block)

You can render an interactive reminder list in any markdown file using the `simple-reminder` code block:

````markdown
```simple-reminder
```
````

> **Tip:** Use the command **Simple Calendar: Insert reminder widget** (`Ctrl/Cmd + P`) to insert the snippet at your current cursor position.

The widget supports interactive checkboxes, adding and editing reminders, viewing details, and opening the calendar. All actions instantly sync across all open notes and the sidebar panel.

#### Code Block Parameters:

| Parameter | Options | Default | Description |
|---|---|---|---|
| `tab` | `all`, `active`, `done` | `all` | Filter reminders by completion status |
| `group` / `groupBy` | `none`, `minute`, `hour`, `day`, `week`, `month`, `year` | From settings | Group reminders by timeframe |
| `header` | `true`, `false` | `true` | Show or hide the top header |
| `tabs` | `true`, `false` | `true` | Show or hide status tabs |
| `title` | Text | `Simple Calendar` | Custom widget header title |

> The block is also available as `simple-reminder-list` and `simple-calendar-list` — all three are identical.

#### Examples:

Compact list of active reminders only:
````markdown
```simple-reminder
tab: active
header: false
tabs: false
```
````

Reminders grouped by day with a custom title:
````markdown
```simple-reminder
tab: all
group: day
title: Today's Tasks
```
````

### Calendar Code Block

Render the day-planner calendar inside a note with the `simple-calendar` code block (`simple-reminder-calendar` is kept as an alias):

````markdown
```simple-calendar
view: day
```
````

> **Tip:** Use the command **Simple Calendar: Insert calendar widget** to insert the snippet at the cursor.

| Parameter | Options | Default | Description |
|---|---|---|---|
| `view` | `day`, `multi` | `day` | Start in day view or multi-day columns |
| `title` | Text | — | Custom header title |
| `header` / `showHeader` | `true`, `false` | `true` | Show or hide the calendar header |

### Event Duration and All-Day

Both one-shot and recurring reminders start with an **All day** checkbox right under the date/time heading.

**All day unchecked — timed events**

- *One-shot*: **Start date/time** plus an optional **End date/time** field. A later end date supports events that span several days (`01.03 22:00 → 03.03 06:00`); the field shows the resulting duration while you type.
- *Recurring*: **Start time** and an optional **End time**, next to a drop-down that picks the day the end falls on — **Same day**, **+1 day** … **+6 days**. Overnight events (`22:00 → 06:00 (+1 day)`) are supported.

**All day checked — all-day events**

- **Start date**, **On-the-day reminder time** (the moment the notification fires, on the event day itself — not a pre-alert) and an optional span:
  - *One-shot*: **End date** — the last covered day, counted inclusively.
  - *Recurring*: **Duration** drop-down with daily increments from 1 to 7 days. The start date of the recurrence is taken from this field.
- All-day reminders are rendered in the all-day band; a span of more than one day shows a `N days` badge instead of a time range.

> **Important:** duration and all-day are **display-only**. They do not change when notifications fire, how often a reminder repeats, or when it is marked as completed. The on-the-day reminder time of an all-day reminder is the only part that affects notifications — it always lands on the start date, or on the first day of a multi-day span, so reminders created by `simple-reminder` keep firing exactly as before.

Recurring reminders keep their bounds and the persistent-notification (nag) option in their own places: the nag checkbox sits directly under the timing section, and **Repetition starts on date** / **Repetition ends on date** live under **Advanced settings**.

### Adding a Reminder

Click **+ Add** in the panel or widget header and fill in the form:
- **Title**: text shown in the notification and list
- **Type**: One-shot or Recurring
- **Schedule**: set specific date/time, recurring frequency, or intra-day intervals
- **All day**: optional — turns the reminder into an all-day event with a start date, a reminder time and an optional end date (one-shot) or duration (recurring)
- **Remind before**: optional pre-alert before the main trigger
- **Nag Mode**: keep notifying until manually completed

---

## Settings

| Option | Default | Description |
|---|---|---|
| Language | Auto | `Auto` (system locale), `English`, `Russian` |
| Check Interval | 30s | Frequency of checking due reminders (minimum 2s) |
| Calendar Start Hour | 0 | First hour shown in the calendar grid (0–23) |
| Calendar End Hour | 24 | Last hour shown in the calendar grid (1–24) |
| Calendar Row Height | 30 min | Minutes per grid row (15, 30 or 60) |
| Calendar Days in Multi-Day View | 3 | Columns shown in multi-day mode (3, 5 or 7) |
| Scroll to Current Time | On | Auto-scroll the calendar to the current time on open |
| Import from Simple Reminder | — | Loads reminders saved by the `simple-reminder` plugin in this vault |
| Open Reminder Panel | — | Quick button to open the sidebar panel |
| Test Notification | — | Send a test system notification |
| Request Permission | — | Request notification permission from the OS |
| Delete All Reminders | — | Permanently delete all stored reminders |

---

## Public API

Other plugins can integrate with Simple Calendar using the exposed API:

```typescript
const api = app.plugins.plugins['obsidian-simple-calendar'].api;
// falls back to app.plugins.plugins['simple-reminder'].api for the old plugin

// Add a reminder
const id = api.addReminder({
  title: 'Meeting with team',
  type: 'once',
  date: new Date('2026-10-01T10:00:00'),
});

// Retrieve reminders
const reminders = api.getReminders();

// Subscribe to events
api.on('reminder-fired', (info) => {
  console.log('Reminder triggered:', info.title);
});
```

See [API.md](./API.md) for full API documentation.

---

# Obsidian Simple Calendar (на русском)

Плагин для Obsidian, который превращает напоминания в календарь-планинер с системными уведомлениями. Создавайте задачи, задавайте расписание, смотрите их на часовой сетке, встраивайте виджеты прямо в заметки и получайте уведомления вовремя.

> **Переходите с [Simple Reminder](#миграция-с-simple-reminder)?** Simple Calendar — прямой наследник: напоминания, кодовые блоки и настройки продолжают работать. Импортируйте их в один клик из настроек плагина.

---

## Возможности

- **Два типа напоминаний:**
  - **Разовое** — однократное уведомление в конкретную дату и время
  - **Повторяющееся** — регулярные напоминания (ежедневно, еженедельно, ежемесячно, ежегодно) с внутридневными режимами
- **Внутридневные режимы для повторяющихся:**
  - **Одиночный** — срабатывает в определённое время (ЧЧ:ММ) каждый подходящий день
  - **Интервальный** — срабатывает каждые N минут в заданном временном окне
- **Системные уведомления** через Web Notification API (десктоп); автоматический fallback на Obsidian Notice на мобильных или при отклонённых разрешениях
- **Настраиваемый интервал проверки** — любое значение >= 2 секунд
- **Автоматическое удаление выполненных** — разовые напоминания удаляются через 3 дня после выполнения
- **Предварительные уведомления (Напомнить за)** — получайте уведомления за X минут/часов/дней до наступления события (с указанием оставшегося времени в заголовке)
- **Переоткрытие напоминаний** — выполненные напоминания можно переоткрыть до их удаления
- **Чекбокс задачи** — отключает уведомления без удаления напоминания
- **Редактирование любого напоминания** — название, тип, даты, интервалы
- **Публичный API** для других плагинов — добавление/удаление/получение напоминаний, подписка на события
- **Два языка:** английский и русский (автоопределение по локали системы или ручной выбор)
- **Настойчивые уведомления (Nag Mode)**:
  - **Для разовых напоминаний**: включите эту опцию, чтобы они повторялись каждые N минут, пока вы вручную не отметите их как выполненные. Если время напоминания уже наступило, цикл уведомлений продолжается, и даже при редактировании параметров напоминания плагин автоматически вычисляет ближайший следующий интервал повторов без прерывания и сброса расписания
  - **Для повторяющихся напоминаний**: уведомление будет повторяться каждые N минут до момента клика на него или до наступления следующего триггера. После клика "наг" останавливается до следующего срабатывания
  - Идеально для важных задач, которые нельзя пропустить!
- **Ссылки в напоминаниях**:
  - Прикрепляйте несколько ссылок: максимум одну ссылку на заметку (`[[Название заметки]]`) и сколько угодно ссылок на веб-сайты (http://, https://, ftp://, ssh:// и т.д.)
  - При нажатии на уведомление отрабатывают все ссылки: ссылки на сайты открываются в браузере, а ссылка на заметку — в Obsidian
  - Если ссылки не указаны, открывается окно с подробностями напоминания
- **Календарный обзор**:
  - Годовой и месячный календарь с индикаторами напоминаний и списком задач на выбранный день
  - Быстрое добавление напоминаний в режиме месяца через компактную кнопку `+`
  - Редактирование напоминаний по клику прямо из списка календаря
- **Календарь в стиле планинера дня** (````simple-calendar````) — представление напоминаний в виде сетки часов с блоками событий пропорциональной высоты, полосой «Весь день», линией текущего времени и автопрокруткой
  - **Режим «День»** — один день в виде часовой сетки; события рисуются с точной высотой и смещением
  - **Режим «Несколько дней»** — 3, 5 или 7 колонок (неделя начинается с понедельника) с горизонтальной прокруткой, если не помещаются
  - **Длительность и «Весь день»** — напоминание может иметь время окончания или многодневный all-dayspan; это влияет только на отображение в календаре, но не на уведомления
  - Клик по событию открывает детали, клик по свободному слоту создаёт напоминание с уже подставленной датой и временем
- **Встраивание в заметки через кодовый блок** (````simple-reminder````, ````simple-reminder-list````, ````simple-calendar-list````) — интерактивный виджет напоминаний прямо внутри заметок с гибкой настройкой фильтрации, группировки и внешнего вида
- **Встраивание календаря через кодовый блок** (````simple-calendar````, псевдоним ````simple-reminder-calendar````) — календарь-планинер прямо внутри заметок, в режиме дня или нескольких дней
- **Обратная совместимость с Simple Reminder** — импорт существующих напоминаний в один клик, тот же формат данных и работающий кодовый блок `simple-reminder`
- **Полная совместимость** с любой темой Obsidian — все стили через CSS-переменные

---

## Мобильные устройства

> На **iOS и Android** уведомления работают **только пока Obsidian открыт и активен на экране**. Если приложение свёрнуто или экран заблокирован, уведомления не придут. Это ограничение ОС, а не плагина.

---

## Установка

### Через Community Plugins *(скоро)*

1. Откройте **Settings → Community plugins → Browse**
2. Найдите **Simple Calendar**
3. Нажмите **Install**, затем **Enable**

### Ручная установка

1. Скачайте последний релиз из [Releases](../../releases)
2. Распакуйте архив — он должен содержать `main.js`, `manifest.json` и `styles.css`
3. Скопируйте папку в `<vault-path>/.obsidian/plugins/obsidian-simple-calendar/`
4. В Obsidian: **Settings → Community plugins** → включите **Simple Calendar**

### Через BRAT (Beta Reviewer Auto-update Tool)

1. Установите плагин [BRAT](https://github.com/TfTHacker/obsidian42-brat) из Community Plugins
2. Включите BRAT в настройках
3. Откройте команду **BRAT: Add a beta plugin for testing**
4. Вставьте URL репозитория: `https://github.com/dimanchello/obsidian-simple-calendar`
5. Нажмите **Add Plugin**
6. Перезагрузите Obsidian и включите **Simple Calendar** в настройках

---

## Сборка из исходников

**Требования:** Node.js >= 18, npm >= 9

```bash
git clone https://github.com/dimanchello/obsidian-simple-calendar.git
cd obsidian-simple-calendar
npm install

# Режим разработки (watch + source maps)
npm run dev

# Продакшен-сборка (минифицированная, без source maps)
npm run build

# Копирование сборки прямо в хранилище (см. «Проверка в своём хранилище»)
npm run deploy -- /path/to/your/vault

# Запуск тестов
npm test

# Проверка качества кода
npm run lint
npm run format
```

После `npm run build` скопируйте содержимое `dist/` (`main.js`, `manifest.json` и `styles.css`) в папку плагина в вашем хранилище или используйте `npm run deploy`.

### Проверка в своём хранилище

Идентификатор плагина — `obsidian-simple-calendar`, поэтому сборка должна лежать в `<vault>/.obsidian/plugins/obsidian-simple-calendar/`.

**Вариант A — скрипт деплоя (рекомендуется).** Копирует сборку за вас; путь к хранилищу можно не указывать — он берётся из конфигурации Obsidian:

```bash
npm run build
npm run deploy -- /path/to/your/vault   # или: OBSIDIAN_VAULT=/path/to/your/vault npm run deploy
```

**Вариант B — режим наблюдения.** Запустите `npm run dev` в одном терминале, а после каждого сохранения перезагружайте Obsidian через `Ctrl/Cmd + P → Reload app without saving`.

**Вариант C — симлинк**, чтобы пересборка подхватывалась без копирования:

```bash
mkdir -p "/path/to/vault/.obsidian/plugins/obsidian-simple-calendar"
ln -s "$PWD/dist/main.js" "/path/to/vault/.obsidian/plugins/obsidian-simple-calendar/main.js"
cp manifest.json styles.css "/path/to/vault/.obsidian/plugins/obsidian-simple-calendar/"
```

После каждой сборки: включите плагин в **Settings → Community plugins** (сначала отключите **Restricted mode**) и перезагрузите Obsidian. Если в основном хранилище уже есть напоминания, сначала протестируйте в отдельном.

### Миграция с Simple Reminder

Simple Calendar заменяет плагин `simple-reminder`, оставаясь полностью обратно совместимым:

- **Напоминания импортируются автоматически.** Если у Simple Calendar нет своих напоминаний и в хранилище есть `.obsidian/plugins/simple-reminder/data.json`, плагин импортирует их при первой загрузке (старые форматы напоминаний мигрируют как раньше).
- **Или импортируйте вручную:** команда **Simple Calendar: Import from Simple Reminder** или кнопка **Импортировать** в **Settings → Management**. Импорт не перезаписывает существующие напоминания — добавляются только те, чьих id ещё нет.
- **Копирование папки тоже работает:** формат файла данных не изменился, поэтому копирование `data.json` из `simple-reminder` в `obsidian-simple-calendar` (и перезагрузка Obsidian) равносильно кнопке импорта.
- **Существующие заметки продолжают работать.** Кодовый блок `simple-reminder` по-прежнему зарегистрирован, а схема данных напоминаний не изменилась.
- **Настройки** — интервал проверки, язык, группировка и удаление выполненных — подхватываются из импортированного файла.

> Старый плагин `simple-reminder` и Simple Calendar могут быть установлены одновременно; Simple Calendar никогда не пишет в папку другого плагина.

### Структура проекта

```
obsidian-simple-calendar/
├── dist/                    # Результат сборки (установить в хранилище Obsidian)
│   ├── main.js
│   ├── manifest.json
│   └── styles.css
├── src/
│   ├── main.ts              # Точка входа, цикл проверки, уведомления
│   ├── types.ts             # Интерфейсы Reminder, PluginSettings, LegacyReminder
│   ├── utils.ts             # Чистые функции: calcNextTrigger, advanceTrigger, pruneOldCompleted
│   ├── api.ts               # Публичный API для других плагинов
│   ├── i18n.ts              # Переводы EN/RU + определение языка
│   ├── ReminderWidget.ts    # Общий интерактивный UI виджета напоминаний
│   ├── CalendarWidget.ts    # Общий UI календаря-планинера
│   ├── ReminderCodeBlock.ts # Интеграция Markdown кодовых блоков (MarkdownRenderChild)
│   ├── CalendarCodeBlock.ts # Кодовый блок календаря (MarkdownRenderChild)
│   ├── ReminderView.ts      # Боковая панель (ItemView)
│   ├── CalendarView.ts      # Панель календаря (ItemView)
│   ├── AddReminderModal.ts  # Модальное окно создания/редактирования
│   └── SettingsTab.ts       # Страница настроек плагина
├── tests/
│   ├── utils.test.ts        # Юнит-тесты логики расписаний
│   └── i18n.test.ts         # Юнит-тесты строк i18n
├── scripts/
│   └── deploy.mjs           # Копирует dist/ в папку плагина в хранилище
├── styles.css               # Исходные стили (копируются в dist/ при сборке)
├── manifest.json            # Манифест плагина, id: obsidian-simple-calendar
├── package.json
├── tsconfig.json
└── esbuild.config.mjs
```

---

## Использование

### Открыть панель

Нажмите на **значок колокольчика** на боковой панели или выполните команду **Simple Calendar: Open panel**.

### Открыть панель календаря

Нажмите на **значок календаря** на боковой панели или выполните команду **Simple Calendar: Open calendar panel**. Панель открывается в режиме дня; переключатель **День / Несколько дней** меняет режим, стрелки и **Сегодня** — навигацию, подпись с датой открывает месячный/годовой календарь, **+** создаёт напоминание.

Команда **Simple Calendar: Switch calendar view** переключает все открытые панели и виджеты календаря между режимом дня и несколькими днями.

### Встраивание в заметки (Code Block)

Вы можете отобразить список напоминаний прямо внутри любой заметки с помощью кодового блока `simple-reminder`:

````markdown
```simple-reminder
```
````

> **Совет:** Чтобы не писать название блока вручную, используйте команду **Simple Calendar: Insert reminder widget** в палитре команд (`Ctrl/Cmd + P`), и блок автоматически вставится в текущее место заметки.

Виджет полностью интерактивен: позволяет отмечать задачи чекбоксами, добавлять и редактировать напоминания, открывать календарь и детали. Все действия мгновенно синхронизируются с боковой панелью и другими открытыми заметками.

#### Доступные параметры конфигурации:

| Параметр | Возможные значения | По умолчанию | Описание |
|---|---|---|---|
| `tab` | `all`, `active`, `done` | `all` | Фильтрация по статусу напоминаний |
| `group` / `groupBy` | `none`, `minute`, `hour`, `day`, `week`, `month`, `year` | Из настроек | Группировка напоминаний |
| `header` | `true`, `false` | `true` | Отображение шапки (заголовок, календарь, кнопка добавления) |
| `tabs` | `true`, `false` | `true` | Отображение переключателя вкладок |
| `title` | Текст | `Simple Calendar` | Пользовательский заголовок в шапке |

> Блок также доступен как `simple-reminder-list` и `simple-calendar-list` — все три эквивалентны.

#### Примеры использования:

Только активные задачи в виде компактного списка:
````markdown
```simple-reminder
tab: active
header: false
tabs: false
```
````

Задачи с группировкой по дням:
````markdown
```simple-reminder
tab: all
group: day
title: Мои напоминания
```
````

### Кодовый блок календаря

Отобразить календарь-планинер внутри заметки можно кодовым блоком `simple-calendar` (`simple-reminder-calendar` сохранён как псевдоним):

````markdown
```simple-calendar
view: day
```
````

> **Совет:** Команда **Simple Calendar: Insert calendar widget** вставит этот блок в текущую позицию курсора.

| Параметр | Возможные значения | По умолчанию | Описание |
|---|---|---|---|
| `view` | `day`, `multi` | `day` | Открывать в режиме дня или в нескольких колонках дней |
| `title` | Текст | — | Пользовательский заголовок |
| `header` / `showHeader` | `true`, `false` | `true` | Отображение шапки календаря |

### Длительность события и «Весь день»

И для разовых, и для повторяющихся напоминаний сразу под полем даты и времени стоит флажок **Весь день**.

**Флажок «Весь день» снят — события со временем**

- *Разовое*: **Дата и время начала** и необязательное поле **Дата и время окончания**. Более поздняя дата окончания поддерживает события на несколько дней (`01.03 22:00 → 03.03 06:00`); при вводе показывается готовая длительность.
- *Повторяющееся*: **Время начала** и необязательное **Время окончания** с выпадающим списком дня, в который приходится окончание, — **В тот же день**, **+1 день** … **+6 дней**. События с переходом через полночь (`22:00 → 06:00 (+1 день)`) поддерживаются.

**Флажок «Весь день» установлен — события на весь день**

- **Дата начала**, **Время напоминания в день события** (момент уведомления — в день события, а не заранее) и необязательный период:
  - *Разовое*: **Дата окончания** — последний включительно день.
  - *Повторяющееся*: выпадающий список **Длительность** с шагом в дни от 1 до 7. Дата начала повторов берётся из этого поля.
- События «Весь день» рисуются в полосе «Весь день»; при периоде больше одного дня вместо диапазона времени показывается значок `N дн.`

> **Важно:** длительность и режим «Весь день» влияют **только на отображение в календаре**. Они не меняют время срабатывания уведомлений, частоту повторов или момент пометки выполнения. На уведомления влияет только время напоминания в день события — оно всегда приходится на дату начала или на первый день многодневного периода, поэтому напоминания, созданные плагином `simple-reminder`, продолжают срабатывать точно так же.

У повторяющихся напоминаний границы и настойчивые уведомления (Nag Mode) остались на своих местах: флажок настойчивых уведомлений находится сразу под разделом времени, а **Повторение начинается с даты** и **Повторение заканчивается датой** — в разделе **Дополнительные настройки**.

### Добавить напоминание

Нажмите **+ Добавить** в заголовке панели и заполните форму:

| Поле | Описание |
|---|---|
| Название задачи | Текст, который появится в уведомлении |
| Тип | Разовое или Повтор |
| Единица повтора | День, Неделя, Месяц, Год |
| Интервал | Повторять каждые N единиц |
| Время | Для одиночного режима — конкретное ЧЧ:ММ; для интервального — шаг и временное окно |
| Весь день | Необязательно — событие на весь день с датой начала, временем напоминания и (для разового) датой окончания либо (для повтора) длительностью в днях; влияет только на отображение в календаре |

### Редактировать напоминание

Нажмите на **значок карандаша** у любого напоминания — форма откроется с предзаполненными данными. Через редактирование можно переоткрыть выполненное напоминание, сняв галочку «Выполнено». При редактировании активных разовых напоминаний с настойчивыми уведомлениями (Nag Mode), время которых уже наступило, расписание и цикл повторов сохраняются — плагин автоматически рассчитывает ближайший будущий интервал.

### Выполнить напоминание

Разовые напоминания автоматически помечаются как выполненные после срабатывания (если не включён Nag Mode — при активном режиме они продолжают повторяться до ручной отметки). Выполненные напоминания удаляются через 3 дня.

### Удалить напоминание

Нажмите на **кнопку ✕** справа от напоминания.

---

## Настройки

| Параметр | По умолчанию | Описание |
|---|---|---|
| Язык | Авто | `Авто` (системная локаль), `English`, `Русский` |
| Интервал проверки | 30с | Как часто плагин проверяет наступившие напоминания. Минимум: 2с |
| Час начала календаря | 0 | Первый час в сетке календаря (0–23) |
| Час окончания календаря | 24 | Последний час в сетке календаря (1–24) |
| Высота строки календаря | 30 мин | Минут в одной строке сетки (15, 30 или 60) |
| Дней в режиме «Несколько дней» | 3 | Количество колонок (3, 5 или 7) |
| Прокрутка к текущему времени | Вкл | Автопрокрутка календаря к текущему времени при открытии |
| Импорт из Simple Reminder | — | Загружает напоминания, сохранённые плагином `simple-reminder` в этом хранилище |
| Открыть панель | — | Кнопка для открытия боковой панели |
| Тестовое уведомление | — | Отправляет тестовое системное уведомление |
| Запросить разрешение | — | Повторный запрос разрешения ОС на уведомления |
| Удалить все | — | Безвозвратно удаляет все напоминания |

---

## Как работают уведомления

1. Плагин запускает таймер (настраиваемый интервал, по умолчанию 30с), который проходит по всем активным напоминаниям
2. Если `now >= nextTrigger` — срабатывает уведомление
3. `nextTrigger` сдвигается на один период, пропуская прошедшие интервалы — длительный простой Obsidian не вызывает спам уведомлениями
4. Разовые напоминания (`once`) после срабатывания помечаются как выполненные (`checked = true`, `completedAt = now`) и `nextTrigger` становится null (если включён Nag Mode — `nextTrigger` сдвигается на заданный интервал и продолжает повторяться до ручной отметки выполнения, в том числе при редактировании прошедшей задачи)
5. Выполненные напоминания автоматически удаляются через 3 дня
6. Предварительные уведомления ("Напомнить за") срабатывают до основного события и отображают оставшееся время прямо в заголовке уведомления (например, "Скоро (через 1 неделю):")
7. При нажатии на предварительное уведомление (текущее время раньше основного срабатывания) — открывается модалка с подробностями **без** пометки напоминания как выполненного. Напоминание помечается выполненным только при нажатии на основное уведомление (когда время наступило)
8. Все надписи расписания корректно склоняются на обоих языках: "Каждый день", "Каждую неделю", "Каждые 2 дня", "Каждые 21 день", "Every day", "Every 3 weeks" и т.д.
9. Всё состояние сохраняется в хранилище плагина Obsidian (`data.json`)

---

## Публичный API

Другие плагины могут взаимодействовать с Simple Calendar через:

```typescript
const api = app.plugins.plugins['obsidian-simple-calendar'].api;
// falls back to app.plugins.plugins['simple-reminder'].api for the old plugin

// Добавить напоминание
const id = api.addReminder({
  title: 'Встреча',
  type: 'once',
  date: new Date('2025-12-01T10:00:00'),
});

// Получить все напоминания
const reminders = api.getReminders();

// Подписаться на события
api.on('reminder-fired', (info) => {
  console.log('Сработало:', info.title);
});
```

Полная документация в [API.md](./API.md).

---

## Лицензия

MIT © 2026 Dimon

import { getLanguage } from 'obsidian';

export interface Strings {
  pluginName: string;
  addBtn: string;
  tabAll: string;
  tabActive: string;
  tabDone: string;
  statActiveLabel: string;
  statDoneLabel: string;
  noReminders: string;
  noRemindersHint: string;
  tagOnce: string;
  tagRepeat: string;
  nextLabel: string;
  alreadyFired: string;
  endsLabel: string;
  daysShort: string[];
  monthsShort: string[];
  deleteAriaLabel: string;
  editAriaLabel: string;

  modalTitle: string;
  modalEditTitle: string;
  fieldName: string;
  fieldNamePlaceholder: string;
  descriptionLabel: string;
  descriptionTitle: string;
  descriptionPlaceholder: string;
  sectionType: string;
  typeOnce: string;
  typeRepeat: string;

  calDayOfWeek: string;
  calDayOfMonth: string;
  calMonthLabel: string;
  monthsFull: string[];

  periodicEvery: string;
  periodicEverySingular: string;
  periodicUnitFew: string[];
  periodicUnitLabels: string[];
  periodicUnitSingular: string[];
  periodicUnitShort: string[];
  periodicTimeLabel: string;
  sectionTiming: string;

  advSettings: string;
  toggleStartDate: string;
  hintStartDate: string;
  toggleEndDate: string;
  hintEndDate: string;
  toggleIntraDay: string;
  hintIntraDay: string;
  fieldDateTime: string;
  fieldIntervalUnit: string;
  fieldTimeFrom: string;
  fieldTimeTo: string;
  toggleNagMode: string;
  hintNagMode: string;
  hintNagModeRepeat: string;
  fieldNagInterval: string;

  fieldEmoji: string;
  urlLabel: string;
  urlPlaceholder: string;
  urlPlaceholderExternal: string;
  urlPlaceholderNote: string;
  urlTypeExternal: string;
  urlTypeNote: string;
  urlHint: string;
  urlAddExternalBtn: string;
  urlAddNoteBtn: string;
  errMultipleNoteLinks: string;
  remindBeforeLabel: string;
  formatRemindBefore: (value: number, unit: string) => string;
  remindBeforeUnitLabels: string[];
  remindBeforeAddBtn: string;

  saveBtn: string;
  updateBtn: string;

  errNoTitle: string;
  errNoDate: string;
  errBadDate: string;
  errBadInterval: string;
  errNoDays: string;
  errNoTime: string;
  errPeriodNMin: string;
  okAdded: string;
  okUpdated: string;

  // Описание правила
  ruleAt: (time: string) => string;
  ruleInterval: (mins: number, from: string, to: string) => string;
  formatEvery: (n: number, unitIdx: number) => string;

  // Настройки
  settingsH2: string;
  mobileH3: string;
  mobileBody: string;
  secManagement: string;
  openPanelName: string;
  openPanelDesc: string;
  openPanelBtn: string;
  checkIntervalName: string;
  checkIntervalDesc: string;
  languageName: string;
  languageDesc: string;
  langAuto: string;
  langEn: string;
  langRu: string;
  testName: string;
  testDesc: string;
  testBtn: string;
  reqPermName: string;
  reqPermDesc: string;
  reqPermBtn: string;
  deleteAllName: string;
  deleteAllDesc: string;
  deleteAllBtn: string;
  secStats: string;
  secCalendar: string;
  statTotal: string;
  statActive: string;
  statDone: string;
  secAbout: string;
  aboutText: (s: number) => string;
  okAllDeleted: string;
  testBody: string;
  testFallback: string;
  okPermGranted: string;
  warnPermDenied: string;
  warnPermBlocked: string;
  okPermAlready: string;
  remindBeforePrefix: (timeStr?: string) => string;
  deleteConfirm: string;
  confirmYes: string;
  confirmNo: string;

  // Calendar modal
  calendarBtn: string;
  calendarBack: string;
  calendarAddReminder: string;
  calendarRemindersFor: string;
  calendarNoReminders: string;

  // Event span (duration / all-day)
  toggleAllDay: string;
  hintAllDay: string;
  fieldStartDateTime: string;
  fieldEndDateTime: string;
  hintEndDateTime: string;
  fieldStartTime: string;
  fieldEndTime: string;
  fieldAllDayStart: string;
  fieldAllDayReminderTime: string;
  hintAllDayReminderTime: string;
  fieldAllDayEnd: string;
  fieldAllDayDuration: string;
  durationDaysLabel: (n: number) => string;
  dayOffsetLabel: (n: number) => string;
  allDayLabel: string;
  daysCountLabel: (n: number) => string;
  formatDuration: (mins: number) => string;
  durationHint: (startHHMM: string, endHHMM: string, extraDays: number) => string;
  errEndBeforeStart: string;
  errAllDayEndBeforeStart: string;

  // Calendar widget
  calViewDay: string;
  calViewMulti: string;
  calTodayBtn: string;
  calPrevAria: string;
  calNextAria: string;
  calMoreLabel: (n: number) => string;
  calEmptyDay: string;
  calDayTitle: (dateLabel: string) => string;
  calRangeTitle: (fromLabel: string, toLabel: string) => string;
  calNowLabel: string;
  calDoneAria: string;
  calUndoneAria: string;
  addReminderName: string;
  insertWidgetName: string;
  legacyImportName: string;
  legacyImportDesc: string;
  legacyImportBtn: string;
  legacyImportDone: (n: number) => string;
  legacyImportNone: string;
  openCalendarPanelName: string;
  openCalendarPanelDesc: string;
  insertCalendarName: string;
  switchCalendarViewName: string;
  calendarDayStartHourName: string;
  calendarDayStartHourDesc: string;
  calendarDayEndHourName: string;
  calendarDayEndHourDesc: string;
  calendarRowMinutesName: string;
  calendarRowMinutesDesc: string;
  calendarAutoScrollNowName: string;
  calendarAutoScrollNowDesc: string;
  calendarWeekDaysName: string;
  calendarWeekDaysDesc: string;

  groupByName: string;
  groupByDesc: string;
  groupByNone: string;
  groupByMinute: string;
  groupByHour: string;
  groupByDay: string;
  groupByWeek: string;
  groupByMonth: string;
  groupByYear: string;
  groupNoTrigger: string;
  groupWeekLabel: (week: number, year: number) => string;
  pruneCompletedDaysName: string;
  pruneCompletedDaysDesc: string;
}

const en: Strings = {
  pluginName: 'Simple Calendar',
  addBtn: '+ Add',
  tabAll: '📋',
  tabActive: '⏳',
  tabDone: '✅',
  statActiveLabel: 'Active',
  statDoneLabel: 'Done',
  noReminders: 'No reminders',
  noRemindersHint: 'Click «+ Add» to create your first reminder',
  tagOnce: '📅 Once',
  tagRepeat: '🔁 Repeat',
  nextLabel: 'Scheduled for:',
  alreadyFired: '✅ Already fired',
  endsLabel: 'Until:',
  daysShort: ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'],
  monthsShort: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  deleteAriaLabel: 'Delete',
  editAriaLabel: 'Edit',

  modalTitle: 'New Reminder',
  modalEditTitle: 'Edit Reminder',
  fieldName: 'Task name',
  fieldNamePlaceholder: 'e.g. Drink water',
  descriptionLabel: '📝 Add description',
  descriptionTitle: 'Description',
  descriptionPlaceholder: 'Notes, details, links...',
  sectionType: 'Type',
  typeOnce: '📅  Once — specific date & time',
  typeRepeat: '🔁  Repeat — regularly (daily, weekly, etc.)',

  calDayOfWeek: 'Day of week',
  calDayOfMonth: 'Day of month',
  calMonthLabel: 'Month',
  monthsFull: [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ],

  periodicEvery: 'Every',
  periodicEverySingular: 'Every',
  periodicUnitFew: ['days', 'weeks', 'months', 'years'],
  periodicUnitLabels: ['days', 'weeks', 'months', 'years'],
  periodicUnitSingular: ['day', 'week', 'month', 'year'],
  periodicUnitShort: ['Day', 'Week', 'Month', 'Year'],
  periodicTimeLabel: 'At time',
  sectionTiming: 'Timing',

  advSettings: '⚙️ Advanced settings',
  toggleStartDate: '▶️ Repetition starts on date',
  hintStartDate: 'First day this reminder is active',
  toggleEndDate: '⏹️ Repetition ends on date',
  hintEndDate: 'Last day this reminder is active',
  toggleIntraDay: '🔄 Multiple times a day',
  hintIntraDay: 'Fire repeatedly within a time window',
  fieldDateTime: 'Date and time',
  fieldIntervalUnit: 'mins.',
  fieldTimeFrom: 'Active from',
  fieldTimeTo: 'to',
  toggleNagMode: '🔔 Persistent notification',
  hintNagMode: 'Repeat notification until marked as done',
  hintNagModeRepeat: 'Repeat notification until clicked (silences until next trigger)',
  fieldNagInterval: 'Repeat every (mins)',

  fieldEmoji: 'Icon',
  urlLabel: '🔗 Links',
  urlPlaceholder: 'https://example.com or [[Note name]]',
  urlPlaceholderExternal: 'https://example.com',
  urlPlaceholderNote: '[[Note name]]',
  urlTypeExternal: 'Web link',
  urlTypeNote: 'Note link',
  urlHint: 'Opens when you click on the notification',
  urlAddExternalBtn: '+ Web link',
  urlAddNoteBtn: '+ Note link',
  errMultipleNoteLinks: 'Only one note link is allowed',
  remindBeforeLabel: 'Remind before',
  formatRemindBefore: (v, u) => {
    const idx = ['minute', 'hour', 'day', 'week', 'month', 'year'].indexOf(u);
    if (idx < 0) return `${v} ${u}`;
    const singular = ['minute', 'hour', 'day', 'week', 'month', 'year'];
    const plural = ['minutes', 'hours', 'days', 'weeks', 'months', 'years'];
    return `${v} ${v === 1 ? singular[idx] : plural[idx]}`;
  },
  remindBeforeUnitLabels: ['minutes', 'hours', 'days', 'weeks', 'months', 'years'],
  remindBeforeAddBtn: '+ Add pre-alert',

  saveBtn: 'Save',
  updateBtn: 'Update',

  errNoTitle: '⚠️ Enter a reminder title',
  errNoDate: '⚠️ Select date and time',
  errBadDate: '⚠️ Invalid date',
  errBadInterval: '⚠️ Interval must be at least 1 minute',
  errNoDays: '⚠️ Select at least one day',
  errNoTime: '⚠️ Enter notification time',
  errPeriodNMin: '⚠️ Interval must be at least 1',
  okAdded: '✅ Reminder added',
  okUpdated: '✅ Reminder updated',

  ruleAt: (time) => `at ${time}`,
  ruleInterval: (mins, f, t) => `every ${mins}m (${f}-${t})`,
  formatEvery: (n, idx) => {
    const singular = ['day', 'week', 'month', 'year'];
    const plural = ['days', 'weeks', 'months', 'years'];
    if (n === 1) return `Every ${singular[idx]}`;
    return `Every ${n} ${plural[idx]}`;
  },

  settingsH2: '⏰ Simple Reminder',
  mobileH3: '📱 Mobile devices (iOS / Android)',
  mobileBody:
    '⚠️ On mobile devices, system notifications work ONLY while the Obsidian app is open and active on screen.',
  secManagement: 'Management',
  openPanelName: 'Open reminder panel',
  openPanelDesc: 'Opens the side panel with the reminder list',
  openPanelBtn: 'Open',
  checkIntervalName: 'Check interval (seconds)',
  checkIntervalDesc: 'How often the plugin checks for due reminders. Minimum: 2 seconds.',
  languageName: 'Language',
  languageDesc: '"Auto" detects the language from your system settings.',
  langAuto: 'Auto (system)',
  langEn: 'English',
  langRu: 'Русский',
  testName: 'Test notification',
  testDesc: 'Send a test system notification',
  testBtn: 'Test',
  reqPermName: 'Request notification permission',
  reqPermDesc: 'Re-request system permission to display notifications',
  reqPermBtn: 'Request',
  deleteAllName: 'Delete all reminders',
  deleteAllDesc: 'Permanently delete the entire reminder list',
  deleteAllBtn: 'Delete all',
  secStats: 'Statistics',
  secCalendar: '📅 Calendar',
  statTotal: 'Total',
  statActive: 'Active',
  statDone: 'Done (✓)',
  secAbout: 'About',
  aboutText: (s) => `Simple Reminder v1.1.0 — checked every ${s}s.`,
  okAllDeleted: '🗑️ All reminders deleted',
  testBody: '⏰ Test notification works! 🎉',
  testFallback: '⏰ Test (Notification API unavailable — showing Notice)',
  okPermGranted: '✅ Notification permission granted',
  warnPermDenied: '⚠️ Permission denied. Check system settings.',
  warnPermBlocked: '⚠️ Notifications blocked. Check system / browser settings.',
  okPermAlready: '✅ Notifications already allowed',
  remindBeforePrefix: (t) => (t ? `Soon (in ${t}):` : 'Reminder soon:'),
  deleteConfirm: 'Delete this reminder?',
  confirmYes: 'Yes',
  confirmNo: 'No',

  calendarBtn: '📅 Calendar',
  calendarBack: 'Back',
  calendarAddReminder: '+ Add reminder',
  calendarRemindersFor: 'Reminders for',
  calendarNoReminders: 'No reminders on this day',

  toggleAllDay: 'All day',
  hintAllDay: 'Show in the all-day band without a time',
  fieldStartDateTime: 'Start date/time',
  fieldEndDateTime: 'End date/time (optional)',
  hintEndDateTime: 'How long this event lasts on the calendar',
  fieldStartTime: 'Start time',
  fieldEndTime: 'End time (optional)',
  fieldAllDayStart: 'Start date',
  fieldAllDayReminderTime: 'On-the-day reminder time',
  hintAllDayReminderTime: 'When the notification fires, on the event day itself — not a pre-alert',
  fieldAllDayEnd: 'End date (optional)',
  fieldAllDayDuration: 'Duration',
  durationDaysLabel: (n) => (n === 1 ? '1 day' : `${n} days`),
  dayOffsetLabel: (n) => (n === 0 ? 'Same day' : n === 1 ? '+1 day' : `+${n} days`),
  allDayLabel: 'All day',
  daysCountLabel: (n) => (n === 1 ? '1 day' : `${n} days`),
  formatDuration: (mins) => {
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    if (h > 0 && m > 0) return `${h}h ${m}m`;
    if (h > 0) return `${h}h`;
    return `${m}m`;
  },
  durationHint: (startHHMM: string, endHHMM: string, extraDays: number) => {
    const label = extraDays === 1 ? '+1 day' : `+${extraDays} days`;
    return `${startHHMM} \u2192 ${endHHMM}${extraDays > 0 ? ` (${label})` : ''}`;
  },
  errEndBeforeStart: '⚠️ End must be after the start',
  errAllDayEndBeforeStart: '⚠️ End date cannot be before the start date',

  calViewDay: 'Day',
  calViewMulti: 'Multi-day',
  calTodayBtn: 'Today',
  calPrevAria: 'Previous',
  calNextAria: 'Next',
  calMoreLabel: (n) => `+${n} more`,
  calEmptyDay: 'No events on this day',
  calDayTitle: (dateLabel) => dateLabel,
  calRangeTitle: (fromLabel, toLabel) => `${fromLabel} \u2013 ${toLabel}`,
  calNowLabel: 'Now',
  calDoneAria: 'Mark as done',
  calUndoneAria: 'Mark as not done',
  addReminderName: 'Add new reminder',
  insertWidgetName: 'Insert reminder widget',
  legacyImportName: 'Import from Simple Reminder',
  legacyImportDesc: 'Load reminders saved by the Simple Reminder plugin in this vault',
  legacyImportBtn: 'Import',
  legacyImportDone: (n) => `Imported ${n} reminder${n === 1 ? '' : 's'} from Simple Reminder`,
  legacyImportNone: 'No Simple Reminder data found in this vault',
  openCalendarPanelName: 'Open calendar panel',
  openCalendarPanelDesc: 'Opens the side panel with the day planner calendar',
  insertCalendarName: 'Insert calendar widget',
  switchCalendarViewName: 'Switch calendar view',
  calendarDayStartHourName: 'Calendar day starts at',
  calendarDayStartHourDesc: 'First hour shown on the calendar timeline (0-23)',
  calendarDayEndHourName: 'Calendar day ends at',
  calendarDayEndHourDesc: 'Last hour shown on the calendar timeline (1-24)',
  calendarRowMinutesName: 'Timeline row height (minutes)',
  calendarRowMinutesDesc: 'Minutes per hour row: 15, 30 or 60',
  calendarAutoScrollNowName: 'Scroll to current time',
  calendarAutoScrollNowDesc: 'Scroll the timeline to the current time when the calendar opens',
  calendarWeekDaysName: 'Multi-day view width',
  calendarWeekDaysDesc: 'Number of day columns in the multi-day view: 3, 5 or 7',

  groupByName: 'Group reminders by',
  groupByDesc: 'Display dividers between groups in the sidebar',
  groupByNone: 'No grouping',
  groupByMinute: 'Minute',
  groupByHour: 'Hour',
  groupByDay: 'Day',
  groupByWeek: 'Week',
  groupByMonth: 'Month',
  groupByYear: 'Year',
  groupNoTrigger: 'No scheduled time',
  groupWeekLabel: (week, year) => `Week ${week}, ${year}`,
  pruneCompletedDaysName: 'Auto-delete completed after (days)',
  pruneCompletedDaysDesc: 'Days to keep completed reminders. Set to 0 to keep them forever.',
};

function pluralDaysRu(n: number): string {
  const m10 = n % 10;
  const m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return 'день';
  if (m10 >= 2 && m10 <= 4 && (m100 < 10 || m100 >= 20)) return 'дня';
  return 'дней';
}

const ru: Strings = {
  pluginName: 'Простой календарь',
  addBtn: '+ Добавить',
  tabAll: '📋',
  tabActive: '⏳',
  tabDone: '✅',
  statActiveLabel: 'Активных',
  statDoneLabel: 'Выполнено',
  noReminders: 'Нет напоминаний',
  noRemindersHint: 'Нажмите «+ Добавить» чтобы создать первое',
  tagOnce: '📅 Разово',
  tagRepeat: '🔁 Повтор',
  nextLabel: 'Сработает:',
  alreadyFired: '✅ Уже сработало',
  endsLabel: 'До:',
  daysShort: ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'],
  monthsShort: ['Янв', 'Фев', 'Мар', 'Апр', 'Май', 'Июн', 'Июл', 'Авг', 'Сен', 'Окт', 'Ноя', 'Дек'],
  deleteAriaLabel: 'Удалить',
  editAriaLabel: 'Редактировать',

  modalTitle: 'Новое напоминание',
  modalEditTitle: 'Редактировать напоминание',
  fieldName: 'Название задачи',
  fieldNamePlaceholder: 'Например: Выпить воды',
  descriptionLabel: '📝 Описание',
  descriptionTitle: 'Описание',
  descriptionPlaceholder: 'Заметки, подробности, ссылки...',
  sectionType: 'Тип',
  typeOnce: '📅  Разово — конкретная дата и время',
  typeRepeat: '🔁  Повтор — регулярно (дни, недели и т.д.)',

  calDayOfWeek: 'День недели',
  calDayOfMonth: 'День месяца',
  calMonthLabel: 'Месяц',
  monthsFull: [
    'Январь',
    'Февраль',
    'Март',
    'Апрель',
    'Май',
    'Июнь',
    'Июль',
    'Август',
    'Сентябрь',
    'Октябрь',
    'Ноябрь',
    'Декабрь',
  ],

  periodicEvery: 'Каждые',
  periodicEverySingular: 'Каждый',
  periodicUnitFew: ['дня', 'недели', 'месяца', 'года'],
  periodicUnitLabels: ['дней', 'недель', 'месяцев', 'лет'],
  periodicUnitSingular: ['день', 'неделю', 'месяц', 'год'],
  periodicUnitShort: ['День', 'Неделю', 'Месяц', 'Год'],
  periodicTimeLabel: 'Время',
  sectionTiming: 'Время',

  advSettings: '⚙️ Дополнительные настройки',
  toggleStartDate: '▶️ Повторение начинается с даты',
  hintStartDate: 'Первый день активности напоминания',
  toggleEndDate: '⏹️ Повторение заканчивается датой',
  hintEndDate: 'Последний день активности напоминания',
  toggleIntraDay: '🔄 Несколько раз в день',
  hintIntraDay: 'Срабатывать повторно в течение окна',
  fieldDateTime: 'Дата и время',
  fieldIntervalUnit: 'мин.',
  fieldTimeFrom: 'С',
  fieldTimeTo: 'до',
  toggleNagMode: '🔔 Настойчивое уведомление',
  hintNagMode: 'Повторять уведомление, пока вы его не отметите',
  hintNagModeRepeat: 'Повторять уведомление, пока не нажмёте (отключает спам до следующего триггера)',
  fieldNagInterval: 'Повторять каждые (мин)',

  fieldEmoji: 'Иконка',
  urlLabel: '🔗 Ссылки',
  urlPlaceholder: 'https://example.com или [[Название заметки]]',
  urlPlaceholderExternal: 'https://example.com',
  urlPlaceholderNote: '[[Название заметки]]',
  urlTypeExternal: 'Ссылка на сайт',
  urlTypeNote: 'Ссылка на заметку',
  urlHint: 'Откроется при нажатии на уведомление',
  urlAddExternalBtn: '+ Ссылка на сайт',
  urlAddNoteBtn: '+ Ссылка на заметку',
  errMultipleNoteLinks: 'Разрешена только одна ссылка на заметку',
  remindBeforeLabel: 'Напомнить за',
  formatRemindBefore: (v, u) => {
    const idx = ['minute', 'hour', 'day', 'week', 'month', 'year'].indexOf(u);
    if (idx < 0) return `${v} ${u}`;
    const m10 = v % 10;
    const m100 = v % 100;
    let form = 2; // many
    if (m10 === 1 && m100 !== 11)
      form = 0; // singular
    else if (m10 >= 2 && m10 <= 4 && (m100 < 10 || m100 >= 20)) form = 1; // few

    const singular = ['минуту', 'час', 'день', 'неделю', 'месяц', 'год'];
    const few = ['минуты', 'часа', 'дня', 'недели', 'месяца', 'года'];
    const many = ['минут', 'часов', 'дней', 'недель', 'месяцев', 'лет'];

    return `${v} ${form === 0 ? singular[idx] : form === 1 ? few[idx] : many[idx]}`;
  },
  remindBeforeUnitLabels: ['минут', 'часов', 'дней', 'недель', 'месяцев', 'лет'],
  remindBeforeAddBtn: '+ Добавить пред-уведомление',

  saveBtn: 'Сохранить',
  updateBtn: 'Обновить',

  errNoTitle: '⚠️ Введите название напоминания',
  errNoDate: '⚠️ Выберите дату и время',
  errBadDate: '⚠️ Некорректная дата',
  errBadInterval: '⚠️ Интервал должен быть не менее 1 минуты',
  errNoDays: '⚠️ Выберите хотя бы один день',
  errNoTime: '⚠️ Укажите время уведомления',
  errPeriodNMin: '⚠️ Интервал должен быть не менее 1',
  okAdded: '✅ Напоминание добавлено',
  okUpdated: '✅ Напоминание обновлено',

  ruleAt: (time) => `в ${time}`,
  ruleInterval: (mins, f, t) => `каждые ${mins} мин (${f}-${t})`,
  formatEvery: (n, idx) => {
    const singular = ['день', 'неделю', 'месяц', 'год'];
    const few = ['дня', 'недели', 'месяца', 'года'];
    const many = ['дней', 'недель', 'месяцев', 'лет'];
    const everySingular = ['Каждый', 'Каждую', 'Каждый', 'Каждый'];
    if (n === 1) return `${everySingular[idx]} ${singular[idx]}`;
    const m10 = n % 10;
    const m100 = n % 100;
    let form: string;
    if (m10 === 1 && m100 !== 11) form = singular[idx];
    else if (m10 >= 2 && m10 <= 4 && (m100 < 10 || m100 >= 20)) form = few[idx];
    else form = many[idx];
    const prefix = m10 === 1 && m100 !== 11 ? everySingular[idx] : 'Каждые';
    return `${prefix} ${n} ${form}`;
  },

  settingsH2: '⏰ Simple Reminder',
  mobileH3: '📱 Мобильные устройства (iOS / Android)',
  mobileBody:
    '⚠️ На мобильных устройствах системные уведомления работают ТОЛЬКО пока приложение Obsidian открыто и активно на экране.',
  secManagement: 'Управление',
  openPanelName: 'Открыть панель напоминаний',
  openPanelDesc: 'Открывает боковую панель со списком напоминаний',
  openPanelBtn: 'Открыть',
  checkIntervalName: 'Интервал проверки (секунды)',
  checkIntervalDesc: 'Как часто плагин проверяет наступившие напоминания. Минимум: 2 секунды.',
  languageName: 'Язык',
  languageDesc: '«Авто» определяет язык по системным настройкам.',
  langAuto: 'Авто (системный)',
  langEn: 'English',
  langRu: 'Русский',
  testName: 'Тестовое уведомление',
  testDesc: 'Отправить тестовое системное уведомление',
  testBtn: 'Проверить',
  reqPermName: 'Запросить разрешение на уведомления',
  reqPermDesc: 'Повторно запросить разрешение на показ уведомлений',
  reqPermBtn: 'Запросить',
  deleteAllName: 'Удалить все напоминания',
  deleteAllDesc: 'Безвозвратно удалить весь список',
  deleteAllBtn: 'Удалить все',
  secStats: 'Статистика',
  secCalendar: '📅 Календарь',
  statTotal: 'Всего',
  statActive: 'Активных',
  statDone: 'Выполнено (✓)',
  secAbout: 'О плагине',
  aboutText: (s) => `Simple Reminder v1.1.0 — проверка каждые ${s} сек.`,
  okAllDeleted: '🗑️ Все напоминания удалены',
  testBody: '⏰ Тестовое уведомление работает! 🎉',
  testFallback: '⏰ Тест (Notification API недоступен)',
  okPermGranted: '✅ Разрешение на уведомления получено',
  warnPermDenied: '⚠️ Разрешение отклонено. Проверьте настройки системы.',
  warnPermBlocked: '⚠️ Уведомления заблокированы. Проверьте настройки.',
  okPermAlready: '✅ Уведомления уже разрешены',
  remindBeforePrefix: (t) => (t ? `Скоро (через ${t}):` : 'Скоро напоминание:'),
  deleteConfirm: 'Удалить это напоминание?',
  confirmYes: 'Да',
  confirmNo: 'Нет',

  calendarBtn: '📅 Календарь',
  calendarBack: 'Назад',
  calendarAddReminder: '+ Добавить напоминание',
  calendarRemindersFor: 'Напоминания на',
  calendarNoReminders: 'На этот день нет напоминаний',

  toggleAllDay: 'Весь день',
  hintAllDay: 'Показывать в полосе «весь день» без времени',
  fieldStartDateTime: 'Дата и время начала',
  fieldEndDateTime: 'Дата и время окончания (необязательно)',
  hintEndDateTime: 'Сколько длится событие в календаре',
  fieldStartTime: 'Время начала',
  fieldEndTime: 'Время окончания (необязательно)',
  fieldAllDayStart: 'Дата начала',
  fieldAllDayReminderTime: 'Время напоминания в день события',
  hintAllDayReminderTime: 'Когда придёт уведомление — в день события, а не заранее',
  fieldAllDayEnd: 'Дата окончания (необязательно)',
  fieldAllDayDuration: 'Длительность',
  durationDaysLabel: (n) => `${n} ${pluralDaysRu(n)}`,
  dayOffsetLabel: (n) => (n === 0 ? 'В тот же день' : `+${n} ${n === 1 ? 'день' : pluralDaysRu(n)}`),
  allDayLabel: 'Весь день',
  daysCountLabel: (n) => `${n} дн.`,
  formatDuration: (mins) => {
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    if (h > 0 && m > 0) return `${h} ч ${m} мин`;
    if (h > 0) return `${h} ч`;
    return `${mins} мин`;
  },
  durationHint: (startHHMM: string, endHHMM: string, extraDays: number) => {
    const label = extraDays === 1 ? '+1 день' : `+${extraDays} ${pluralDaysRu(extraDays)}`;
    return `${startHHMM} \u2192 ${endHHMM}${extraDays > 0 ? ` (${label})` : ''}`;
  },
  errEndBeforeStart: '⚠️ Окончание должно быть позже начала',
  errAllDayEndBeforeStart: '⚠️ Дата окончания не может быть раньше даты начала',

  calViewDay: 'День',
  calViewMulti: 'Несколько дней',
  calTodayBtn: 'Сегодня',
  calPrevAria: 'Назад',
  calNextAria: 'Вперёд',
  calMoreLabel: (n) => `ещё ${n}`,
  calEmptyDay: 'На этот день нет событий',
  calDayTitle: (dateLabel) => dateLabel,
  calRangeTitle: (fromLabel, toLabel) => `${fromLabel} \u2013 ${toLabel}`,
  calNowLabel: 'Сейчас',
  calDoneAria: 'Отметить выполненным',
  calUndoneAria: 'Снять отметку выполнения',
  addReminderName: 'Добавить напоминание',
  insertWidgetName: 'Вставить виджет напоминаний',
  legacyImportName: 'Импорт из Simple Reminder',
  legacyImportDesc: 'Загрузить напоминания, сохранённые плагином Simple Reminder в этом хранилище',
  legacyImportBtn: 'Импортировать',
  legacyImportDone: (n) => `Импортировано напоминаний: ${n}`,
  legacyImportNone: 'Данные Simple Reminder в этом хранилище не найдены',
  openCalendarPanelName: 'Открыть панель календаря',
  openCalendarPanelDesc: 'Открывает боковую панель с календарём-планировщиком',
  insertCalendarName: 'Вставить виджет календаря',
  switchCalendarViewName: 'Переключить вид календаря',
  calendarDayStartHourName: 'Начало дня в календаре',
  calendarDayStartHourDesc: 'Первый час на шкале времени календаря (0-23)',
  calendarDayEndHourName: 'Конец дня в календаре',
  calendarDayEndHourDesc: 'Последний час на шкале времени календаря (1-24)',
  calendarRowMinutesName: 'Высота строки шкалы (минут)',
  calendarRowMinutesDesc: 'Минут на строку часа: 15, 30 или 60',
  calendarAutoScrollNowName: 'Прокручивать к текущему времени',
  calendarAutoScrollNowDesc: 'Прокручивать шкалу к текущему времени при открытии календаря',
  calendarWeekDaysName: 'Ширина вида «Несколько дней»',
  calendarWeekDaysDesc: 'Число колонок дней в виде «Несколько дней»: 3, 5 или 7',

  groupByName: 'Группировать напоминания по',
  groupByDesc: 'Отображать разделители между группами в панели',
  groupByNone: 'Без группировки',
  groupByMinute: 'Минута',
  groupByHour: 'Час',
  groupByDay: 'День',
  groupByWeek: 'Неделя',
  groupByMonth: 'Месяц',
  groupByYear: 'Год',
  groupNoTrigger: 'Без даты',
  groupWeekLabel: (week, year) => `Неделя ${week}, ${year}`,
  pruneCompletedDaysName: 'Авто-удаление завершенных через (дней)',
  pruneCompletedDaysDesc: 'Сколько дней хранить завершенные напоминания. Установите 0, чтобы хранить вечно.',
};

const STRINGS: Record<'en' | 'ru', Strings> = { en, ru };

export function resolveLanguage(lang?: string): 'en' | 'ru' {
  if (lang === 'en') return 'en';
  if (lang === 'ru') return 'ru';
  if (lang && lang !== 'auto') {
    return lang.toLowerCase().startsWith('ru') ? 'ru' : 'en';
  }
  let currentLang: string | undefined;
  try {
    currentLang = typeof getLanguage === 'function' ? getLanguage() : undefined;
  } catch {
    currentLang = undefined;
  }
  if (currentLang) {
    return currentLang.toLowerCase().startsWith('ru') ? 'ru' : 'en';
  }
  const nav = (typeof navigator !== 'undefined' ? navigator.language : 'en') ?? 'en';
  return nav.toLowerCase().startsWith('ru') ? 'ru' : 'en';
}

export function getStrings(lang?: string): Strings {
  return STRINGS[resolveLanguage(lang)];
}

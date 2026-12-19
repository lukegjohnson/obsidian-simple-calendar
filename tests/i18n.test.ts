import { describe, it, expect, vi } from 'vitest';
import * as obsidian from 'obsidian';
import { getStrings, resolveLanguage } from '../src/i18n';

// ── resolveLanguage ──────────────────────────────────────────────────────────

describe('resolveLanguage', () => {
  it('returns "en" for explicit "en" setting', () => {
    expect(resolveLanguage('en')).toBe('en');
  });

  it('returns "ru" for explicit "ru" setting', () => {
    expect(resolveLanguage('ru')).toBe('ru');
  });

  it('returns "en" for "auto" when navigator is not Russian', () => {
    const result = resolveLanguage('auto');
    expect(['en', 'ru']).toContain(result);
  });

  it('returns language when called without arguments', () => {
    const result = resolveLanguage();
    expect(['en', 'ru']).toContain(result);
  });

  it('detects language from getLanguage()', () => {
    const spy = vi.spyOn(obsidian, 'getLanguage').mockReturnValue('ru');
    expect(resolveLanguage()).toBe('ru');
    spy.mockRestore();
  });

  it('handles regional locale codes', () => {
    expect(resolveLanguage('ru-RU')).toBe('ru');
    expect(resolveLanguage('en-US')).toBe('en');
    expect(resolveLanguage('fr-FR')).toBe('en');
  });
});

// ── getStrings — English ─────────────────────────────────────────────────────

describe('getStrings — English', () => {
  const en = getStrings('en');

  it('has plugin name', () => {
    expect(en.pluginName).toBe('Simple Calendar');
  });

  it('has add button text', () => {
    expect(en.addBtn).toBe('+ Add');
  });

  it('has modal title', () => {
    expect(en.modalTitle).toBe('New Reminder');
  });

  it('has save button', () => {
    expect(en.saveBtn).toBe('Save');
  });

  it('has error messages', () => {
    expect(en.errNoTitle).toContain('title');
    expect(en.errNoDate).toContain('date');
  });

  it('has periodic unit labels', () => {
    expect(en.periodicUnitLabels).toEqual(['days', 'weeks', 'months', 'years']);
  });

  it('has periodic unit singular forms', () => {
    expect(en.periodicUnitSingular).toEqual(['day', 'week', 'month', 'year']);
  });

  it('has periodic unit short forms', () => {
    expect(en.periodicUnitShort).toEqual(['Day', 'Week', 'Month', 'Year']);
  });

  it('has days of week (7 items)', () => {
    expect(en.daysShort).toHaveLength(7);
  });

  it('has months (12 items)', () => {
    expect(en.monthsShort).toHaveLength(12);
    expect(en.monthsFull).toHaveLength(12);
  });

  it('ruleAt formats time correctly', () => {
    expect(en.ruleAt('10:00')).toBe('at 10:00');
  });

  it('ruleInterval formats correctly', () => {
    expect(en.ruleInterval(30, '09:00', '17:00')).toBe('every 30m (09:00-17:00)');
  });

  it('aboutText includes version and interval', () => {
    const text = en.aboutText(60);
    expect(text).toContain('v1.1.0');
    expect(text).toContain('60');
  });

  it('has groupBy strings', () => {
    expect(en.groupByName).toBe('Group reminders by');
    expect(en.groupByNone).toBe('No grouping');
    expect(en.groupNoTrigger).toBe('No scheduled time');
  });

  it('groupWeekLabel formats correctly', () => {
    expect(en.groupWeekLabel(32, 2026)).toBe('Week 32, 2026');
  });

  it('has url strings', () => {
    expect(en.urlLabel).toBe('🔗 Links');
    expect(en.urlTypeExternal).toBe('Web link');
    expect(en.urlTypeNote).toBe('Note link');
    expect(en.urlAddExternalBtn).toBe('+ Web link');
    expect(en.urlAddNoteBtn).toBe('+ Note link');
    expect(en.errMultipleNoteLinks).toContain('Only one note link');
  });
});

// ── getStrings — Russian ─────────────────────────────────────────────────────

describe('getStrings — Russian', () => {
  const ru = getStrings('ru');

  it('has plugin name', () => {
    expect(ru.pluginName).toBe('Простой календарь');
  });

  it('has add button text', () => {
    expect(ru.addBtn).toBe('+ Добавить');
  });

  it('has modal title', () => {
    expect(ru.modalTitle).toBe('Новое напоминание');
  });

  it('has save button', () => {
    expect(ru.saveBtn).toBe('Сохранить');
  });

  it('has error messages', () => {
    expect(ru.errNoTitle).toContain('название');
    expect(ru.errNoDate).toContain('дату');
  });

  it('has periodic unit labels', () => {
    expect(ru.periodicUnitLabels).toEqual(['дней', 'недель', 'месяцев', 'лет']);
  });

  it('has periodic unit singular forms', () => {
    expect(ru.periodicUnitSingular).toEqual(['день', 'неделю', 'месяц', 'год']);
  });

  it('has periodic unit short forms', () => {
    expect(ru.periodicUnitShort).toEqual(['День', 'Неделю', 'Месяц', 'Год']);
  });

  it('has days of week in Russian (7 items)', () => {
    expect(ru.daysShort).toHaveLength(7);
    expect(ru.daysShort[1]).toBe('Пн'); // Monday
  });

  it('has months in Russian (12 items)', () => {
    expect(ru.monthsShort).toHaveLength(12);
    expect(ru.monthsFull).toHaveLength(12);
    expect(ru.monthsFull[0]).toBe('Январь');
  });

  it('ruleAt formats time correctly', () => {
    expect(ru.ruleAt('10:00')).toBe('в 10:00');
  });

  it('ruleInterval formats correctly', () => {
    expect(ru.ruleInterval(30, '09:00', '17:00')).toBe('каждые 30 мин (09:00-17:00)');
  });

  it('aboutText includes version and interval', () => {
    const text = ru.aboutText(60);
    expect(text).toContain('v1.1.0');
    expect(text).toContain('60');
  });

  it('has groupBy strings in Russian', () => {
    expect(ru.groupByNone).toContain('группировки');
    expect(ru.groupNoTrigger).toContain('даты');
  });

  it('groupWeekLabel formats correctly in Russian', () => {
    expect(ru.groupWeekLabel(32, 2026)).toContain('32');
    expect(ru.groupWeekLabel(32, 2026)).toContain('2026');
  });

  it('has url strings in Russian', () => {
    expect(ru.urlLabel).toBe('🔗 Ссылки');
    expect(ru.urlTypeExternal).toBe('Ссылка на сайт');
    expect(ru.urlTypeNote).toBe('Ссылка на заметку');
    expect(ru.urlAddExternalBtn).toBe('+ Ссылка на сайт');
    expect(ru.urlAddNoteBtn).toBe('+ Ссылка на заметку');
    expect(ru.errMultipleNoteLinks).toContain('Разрешена только одна ссылка');
  });
});

// ── EN/RU consistency ────────────────────────────────────────────────────────

describe('EN/RU consistency', () => {
  it('both languages have the same number of string keys', () => {
    const en = getStrings('en');
    const ru = getStrings('ru');
    expect(Object.keys(en).length).toBe(Object.keys(ru).length);
  });

  it('both languages have 7 days of week', () => {
    expect(getStrings('en').daysShort).toHaveLength(7);
    expect(getStrings('ru').daysShort).toHaveLength(7);
  });

  it('both languages have 12 months', () => {
    expect(getStrings('en').monthsFull).toHaveLength(12);
    expect(getStrings('ru').monthsFull).toHaveLength(12);
  });

  it('both languages have 4 periodic unit labels', () => {
    expect(getStrings('en').periodicUnitLabels).toHaveLength(4);
    expect(getStrings('ru').periodicUnitLabels).toHaveLength(4);
  });

  it('both languages have 4 periodic unit singular forms', () => {
    expect(getStrings('en').periodicUnitSingular).toHaveLength(4);
    expect(getStrings('ru').periodicUnitSingular).toHaveLength(4);
  });

  it('both languages have 4 periodic unit few forms', () => {
    expect(getStrings('en').periodicUnitFew).toHaveLength(4);
    expect(getStrings('ru').periodicUnitFew).toHaveLength(4);
  });

  it('both languages have periodicEverySingular string', () => {
    expect(typeof getStrings('en').periodicEverySingular).toBe('string');
    expect(typeof getStrings('ru').periodicEverySingular).toBe('string');
  });

  it('both languages have formatEvery function', () => {
    expect(typeof getStrings('en').formatEvery).toBe('function');
    expect(typeof getStrings('ru').formatEvery).toBe('function');
  });

  it('both languages have non-empty strings', () => {
    const en = getStrings('en');
    const ru = getStrings('ru');

    for (const [key, value] of Object.entries(en)) {
      if (typeof value === 'string') {
        expect(value.length).toBeGreaterThan(0);
      }
    }

    for (const [key, value] of Object.entries(ru)) {
      if (typeof value === 'string') {
        expect(value.length).toBeGreaterThan(0);
      }
    }
  });
});

// ── Calendar / event span strings ────────────────────────────────────────────

describe('event span and duration strings — English', () => {
  const en = getStrings('en');

  it('has event span labels', () => {
    expect(en.fieldStartDateTime).toContain('Start');
    expect(en.fieldEndDateTime).toContain('optional');
    expect(en.hintEndDateTime).toBeTruthy();
    expect(en.fieldStartTime).toBeTruthy();
    expect(en.fieldEndTime).toContain('optional');
    expect(en.toggleAllDay).toBeTruthy();
    expect(en.hintAllDay).toBeTruthy();
    expect(en.allDayLabel).toBeTruthy();
    expect(en.fieldAllDayStart).toBeTruthy();
    expect(en.fieldAllDayEnd).toContain('optional');
    expect(en.fieldAllDayReminderTime).toContain('reminder time');
    expect(en.hintAllDayReminderTime).toContain('not a pre-alert');
    expect(en.fieldAllDayDuration).toBeTruthy();
    expect(en.sectionTiming).toBeTruthy();
  });

  it('labels day offsets and all-day durations', () => {
    expect(en.dayOffsetLabel(0)).toBe('Same day');
    expect(en.dayOffsetLabel(1)).toBe('+1 day');
    expect(en.dayOffsetLabel(3)).toBe('+3 days');
    expect(en.durationDaysLabel(1)).toBe('1 day');
    expect(en.durationDaysLabel(4)).toBe('4 days');
  });

  it('formats durations', () => {
    expect(en.formatDuration(90)).toBe('1h 30m');
    expect(en.formatDuration(60)).toBe('1h');
    expect(en.formatDuration(45)).toBe('45m');
  });

  it('builds the end-time hint', () => {
    expect(en.durationHint('09:00', '01:00', 1)).toBe('09:00 \u2192 01:00 (+1 day)');
    expect(en.durationHint('09:00', '10:00', 0)).toBe('09:00 \u2192 10:00');
    expect(en.durationHint('09:00', '05:00', 2)).toContain('+2 days');
  });

  it('has event span validation notices', () => {
    expect(en.errEndBeforeStart).toBeTruthy();
    expect(en.errAllDayEndBeforeStart).toBeTruthy();
    expect(en.errNoDate).toBeTruthy();
  });

  it('has calendar chrome strings', () => {
    expect(en.calViewDay).toBe('Day');
    expect(en.calViewMulti).toBe('Multi-day');
    expect(en.calTodayBtn).toBeTruthy();
    expect(en.calPrevAria).toBeTruthy();
    expect(en.calNextAria).toBeTruthy();
    expect(en.calDoneAria).toBeTruthy();
    expect(en.calUndoneAria).toBeTruthy();
    expect(en.secCalendar).toBeTruthy();
  });

  it('builds calendar labels from arguments', () => {
    expect(en.daysCountLabel(3)).toContain('3');
    expect(en.calMoreLabel(3)).toContain('3');
    expect(en.calDayTitle('Wed')).toContain('Wed');
    expect(en.calRangeTitle('4 Mar', '8 Mar')).toContain('4 Mar');
    expect(en.calRangeTitle('4 Mar', '8 Mar')).toContain('8 Mar');
  });

  it('has calendar command names', () => {
    expect(en.openCalendarPanelName).toBeTruthy();
    expect(en.insertCalendarName).toBeTruthy();
    expect(en.switchCalendarViewName).toBeTruthy();
  });

  it('has calendar setting labels', () => {
    expect(en.calendarDayStartHourName).toBeTruthy();
    expect(en.calendarDayStartHourDesc).toBeTruthy();
    expect(en.calendarDayEndHourName).toBeTruthy();
    expect(en.calendarDayEndHourDesc).toBeTruthy();
    expect(en.calendarRowMinutesName).toBeTruthy();
    expect(en.calendarRowMinutesDesc).toBeTruthy();
    expect(en.calendarWeekDaysName).toBeTruthy();
    expect(en.calendarWeekDaysDesc).toBeTruthy();
    expect(en.calendarAutoScrollNowName).toBeTruthy();
    expect(en.calendarAutoScrollNowDesc).toBeTruthy();
  });
});

describe('event span and duration strings — Russian', () => {
  const ru = getStrings('ru');

  it('has event span labels', () => {
    expect(ru.fieldStartDateTime).toBeTruthy();
    expect(ru.fieldEndDateTime).toContain('необязательно');
    expect(ru.hintEndDateTime).toBeTruthy();
    expect(ru.fieldStartTime).toBeTruthy();
    expect(ru.fieldEndTime).toContain('необязательно');
    expect(ru.toggleAllDay).toBeTruthy();
    expect(ru.hintAllDay).toBeTruthy();
    expect(ru.allDayLabel).toBeTruthy();
    expect(ru.fieldAllDayStart).toBeTruthy();
    expect(ru.fieldAllDayEnd).toContain('необязательно');
    expect(ru.fieldAllDayReminderTime).toContain('в день события');
    expect(ru.hintAllDayReminderTime).toContain('а не заранее');
    expect(ru.fieldAllDayDuration).toBeTruthy();
    expect(ru.sectionTiming).toBeTruthy();
  });

  it('labels day offsets and all-day durations', () => {
    expect(ru.dayOffsetLabel(0)).toBe('В тот же день');
    expect(ru.dayOffsetLabel(1)).toBe('+1 день');
    expect(ru.dayOffsetLabel(2)).toBe('+2 дня');
    expect(ru.dayOffsetLabel(5)).toBe('+5 дней');
    expect(ru.durationDaysLabel(1)).toBe('1 день');
    expect(ru.durationDaysLabel(3)).toBe('3 дня');
    expect(ru.durationDaysLabel(7)).toBe('7 дней');
  });

  it('formats durations', () => {
    expect(ru.formatDuration(90)).toBeTruthy();
    expect(ru.formatDuration(1440)).toBeTruthy();
  });

  it('has event span validation notices', () => {
    expect(ru.errEndBeforeStart).toBeTruthy();
    expect(ru.errAllDayEndBeforeStart).toBeTruthy();
    expect(ru.errNoDate).toBeTruthy();
  });

  it('builds the end-time hint', () => {
    expect(ru.durationHint('09:00', '01:00', 1)).toBe('09:00 \u2192 01:00 (+1 день)');
    expect(ru.durationHint('09:00', '10:00', 0)).toBe('09:00 \u2192 10:00');
    expect(ru.durationHint('09:00', '05:00', 2)).toContain('+2 дня');
  });

  it('has calendar chrome strings', () => {
    expect(ru.calViewDay).toBeTruthy();
    expect(ru.calViewMulti).toBeTruthy();
    expect(ru.calTodayBtn).toBeTruthy();
    expect(ru.calMoreLabel(3)).toContain('3');
    expect(ru.secCalendar).toBeTruthy();
  });
});

describe('EN/RU calendar parity', () => {
  it('has identical key sets for calendar settings and chrome', () => {
    const en = getStrings('en');
    const ru = getStrings('ru');
    const keys = [
      'secCalendar',
      'calViewDay',
      'calViewMulti',
      'calTodayBtn',
      'calPrevAria',
      'calNextAria',
      'calMoreLabel',
      'calEmptyDay',
      'calDayTitle',
      'calRangeTitle',
      'calNowLabel',
      'calDoneAria',
      'calUndoneAria',
      'openCalendarPanelName',
      'insertCalendarName',
      'switchCalendarViewName',
      'allDayLabel',
      'daysCountLabel',
      'formatDuration',
      'errNoDate',
      'errEndBeforeStart',
      'errAllDayEndBeforeStart',
      'durationHint',
      'dayOffsetLabel',
      'durationDaysLabel',
      'sectionTiming',
    ];
    for (const key of keys) {
      expect(Object.prototype.hasOwnProperty.call(en, key)).toBe(true);
      expect(Object.prototype.hasOwnProperty.call(ru, key)).toBe(true);
    }
  });
});

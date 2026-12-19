import { describe, it, expect } from 'vitest';
import {
  calcNextTrigger,
  advanceTrigger,
  generateId,
  mondayOf,
  isValidDay,
  migrateLegacyReminder,
  migrateRemindBefore,
  pruneOldCompleted,
  remindBeforeToMs,
  calcRemindBeforeTriggers,
  calcRemindBeforeTarget,
  formatScheduleSummary,
  getGroupKey,
  formatGroupLabel,
  groupReminders,
  parseCodeBlockConfig,
  mergeImportedReminders,
  parseLegacySettings,
  calcDurationMinFromDateTime,
  calcRepeatDurationMin,
  calcRepeatEndOffset,
  calcAllDayDurationMin,
  localTsFromYmdHm,
  startOfDayLocal,
  calendarDayCount,
  occurrencesForDay,
  eventSpan,
  buildCalendarEvents,
  layoutOverlaps,
  isWikiLink,
  isExternalUrl,
} from '../src/utils';
import { Reminder } from '../src/types';
import { getStrings } from '../src/i18n';

function makeReminder(overrides: Partial<Reminder> = {}): Reminder {
  return {
    id: 'test',
    title: 'Test',
    checked: false,
    type: 'once',
    specificTs: null,
    nagMode: false,
    nagIntervalMin: null,
    repUnit: null,
    repStep: null,
    repDaysOfWeek: null,
    repDayOfMonth: null,
    repMonth: null,
    startDate: null,
    endDate: null,
    intraDayMode: null,
    intraDayTime: null,
    intraDayStepMin: null,
    timeWindowStart: null,
    timeWindowEnd: null,
    nextTrigger: null,
    remindBefore: [],
    completedAt: null,
    emoji: '⏰',
    nagSilencedUntil: null,
    ...overrides,
  };
}

// ── generateId ───────────────────────────────────────────────────────────────

describe('generateId', () => {
  it('returns unique strings', () => {
    const ids = new Set<string>();
    for (let i = 0; i < 100; i++) ids.add(generateId());
    expect(ids.size).toBe(100);
  });

  it('returns non-empty strings', () => {
    const id = generateId();
    expect(id.length).toBeGreaterThan(0);
  });

  it('returns alphanumeric strings (base36)', () => {
    const id = generateId();
    expect(id).toMatch(/^[a-z0-9]+$/);
  });
});

// ── mondayOf ─────────────────────────────────────────────────────────────────

describe('mondayOf', () => {
  it('returns Monday for a Wednesday', () => {
    const wed = new Date(2025, 0, 15);
    const mon = mondayOf(wed);
    expect(mon.getDay()).toBe(1);
    expect(mon.getDate()).toBe(13);
  });

  it('returns same day for a Monday', () => {
    const mon = new Date(2025, 0, 13);
    const result = mondayOf(mon);
    expect(result.getDay()).toBe(1);
    expect(result.getDate()).toBe(13);
  });

  it('handles Sunday correctly (previous Monday)', () => {
    const sun = new Date(2025, 0, 19);
    const result = mondayOf(sun);
    expect(result.getDay()).toBe(1);
    expect(result.getDate()).toBe(13);
  });

  it('resets time to midnight', () => {
    const d = new Date(2025, 5, 15, 14, 30, 45, 123);
    const mon = mondayOf(d);
    expect(mon.getHours()).toBe(0);
    expect(mon.getMinutes()).toBe(0);
    expect(mon.getSeconds()).toBe(0);
    expect(mon.getMilliseconds()).toBe(0);
  });

  it('does not mutate the input date', () => {
    const original = new Date(2025, 0, 15, 10, 30);
    const originalTime = original.getTime();
    mondayOf(original);
    expect(original.getTime()).toBe(originalTime);
  });
});

// ── isValidDay ──────────────────────────────────────────────────────────────

describe('isValidDay', () => {
  it('returns true for same day with daily unit', () => {
    const d = new Date(2025, 0, 15);
    const anchor = new Date(2025, 0, 15);
    const r = makeReminder({ type: 'repeat', repUnit: 'day', repStep: 1 });
    expect(isValidDay(d, anchor, r)).toBe(true);
  });

  it('returns true for day matching daily step', () => {
    const d = new Date(2025, 0, 17);
    const anchor = new Date(2025, 0, 15);
    const r = makeReminder({ type: 'repeat', repUnit: 'day', repStep: 2 });
    expect(isValidDay(d, anchor, r)).toBe(true);
  });

  it('returns false for day not matching daily step', () => {
    const d = new Date(2025, 0, 16);
    const anchor = new Date(2025, 0, 15);
    const r = makeReminder({ type: 'repeat', repUnit: 'day', repStep: 3 });
    expect(isValidDay(d, anchor, r)).toBe(false);
  });

  it('returns false for day before anchor', () => {
    const d = new Date(2025, 0, 14);
    const anchor = new Date(2025, 0, 15);
    const r = makeReminder({ type: 'repeat', repUnit: 'day', repStep: 1 });
    expect(isValidDay(d, anchor, r)).toBe(false);
  });

  it('returns true for correct weekday with weekly unit', () => {
    const mon = new Date(2025, 5, 16); // Monday
    const anchor = new Date(2025, 5, 16);
    const r = makeReminder({ type: 'repeat', repUnit: 'week', repStep: 1, repDaysOfWeek: [1, 3] });
    expect(isValidDay(mon, anchor, r)).toBe(true);
  });

  it('returns false for wrong weekday with weekly unit', () => {
    const tue = new Date(2025, 5, 17); // Tuesday
    const anchor = new Date(2025, 5, 16);
    const r = makeReminder({ type: 'repeat', repUnit: 'week', repStep: 1, repDaysOfWeek: [1, 3] });
    expect(isValidDay(tue, anchor, r)).toBe(false);
  });

  it('returns false for wrong week with repStep > 1', () => {
    const mon2 = new Date(2025, 5, 23); // Monday + 1 week
    const anchor = new Date(2025, 5, 16);
    const r = makeReminder({ type: 'repeat', repUnit: 'week', repStep: 3, repDaysOfWeek: [1] });
    expect(isValidDay(mon2, anchor, r)).toBe(false);
  });

  it('returns true for correct day of month', () => {
    const d = new Date(2025, 1, 15);
    const anchor = new Date(2025, 0, 15);
    const r = makeReminder({ type: 'repeat', repUnit: 'month', repStep: 1 });
    expect(isValidDay(d, anchor, r)).toBe(true);
  });

  it('adjusts day of month for shorter month', () => {
    const d = new Date(2025, 1, 28); // Feb 28
    const anchor = new Date(2025, 0, 31);
    const r = makeReminder({ type: 'repeat', repUnit: 'month', repStep: 1 });
    expect(isValidDay(d, anchor, r)).toBe(true);
  });

  it('skips month not matching repStep', () => {
    const d = new Date(2025, 2, 15); // March
    const anchor = new Date(2025, 0, 15);
    const r = makeReminder({ type: 'repeat', repUnit: 'month', repStep: 3 });
    expect(isValidDay(d, anchor, r)).toBe(false);
  });

  it('returns true for correct year-month-day', () => {
    const d = new Date(2025, 5, 15);
    const anchor = new Date(2025, 5, 15);
    const r = makeReminder({ type: 'repeat', repUnit: 'year', repStep: 1, repMonth: 5 });
    expect(isValidDay(d, anchor, r)).toBe(true);
  });

  it('returns false for wrong month in yearly', () => {
    const d = new Date(2025, 6, 15); // July
    const anchor = new Date(2025, 5, 15);
    const r = makeReminder({ type: 'repeat', repUnit: 'year', repStep: 1, repMonth: 5 });
    expect(isValidDay(d, anchor, r)).toBe(false);
  });

  it('returns false for unknown repUnit', () => {
    const d = new Date(2025, 0, 15);
    const anchor = new Date(2025, 0, 15);
    const r = makeReminder({ type: 'repeat', repUnit: null, repStep: 1 });
    expect(isValidDay(d, anchor, r)).toBe(false);
  });
});

// ── calcNextTrigger — once ──────────────────────────────────────────────────

describe('calcNextTrigger — once', () => {
  it('returns specificTs when in the future', () => {
    const now = Date.now();
    const future = now + 3600_000;
    const r = makeReminder({ type: 'once', specificTs: future });
    expect(calcNextTrigger(r, now)).toBe(future);
  });

  it('returns null when specificTs is in the past and nagMode is false', () => {
    const now = Date.now();
    const past = now - 3600_000;
    const r = makeReminder({ type: 'once', specificTs: past, nagMode: false });
    expect(calcNextTrigger(r, now)).toBeNull();
  });

  it('returns null when specificTs is null', () => {
    const r = makeReminder({ type: 'once', specificTs: null });
    expect(calcNextTrigger(r, Date.now())).toBeNull();
  });

  it('returns null when specificTs equals now and nagMode is false', () => {
    const now = Date.now();
    const r = makeReminder({ type: 'once', specificTs: now, nagMode: false });
    expect(calcNextTrigger(r, now)).toBeNull();
  });

  it('returns next nag trigger when specificTs is in the past and nagMode is active', () => {
    const now = Date.now();
    const specificTs = now - 15 * 60_000;
    const r = makeReminder({
      type: 'once',
      specificTs,
      nagMode: true,
      nagIntervalMin: 5,
      checked: false,
    });
    const next = calcNextTrigger(r, now);
    expect(next).toBe(now + 5 * 60_000);
  });

  it('returns next nag trigger with correct step when multiple intervals passed', () => {
    const now = Date.now();
    const specificTs = now - 12 * 60_000;
    const r = makeReminder({
      type: 'once',
      specificTs,
      nagMode: true,
      nagIntervalMin: 5,
      checked: false,
    });
    const next = calcNextTrigger(r, now);
    expect(next).toBe(specificTs + 3 * 5 * 60_000);
    expect(next).toBe(now + 3 * 60_000);
  });

  it('returns next nag trigger when specificTs equals now and nagMode is active', () => {
    const now = Date.now();
    const r = makeReminder({
      type: 'once',
      specificTs: now,
      nagMode: true,
      nagIntervalMin: 10,
      checked: false,
    });
    const next = calcNextTrigger(r, now);
    expect(next).toBe(now + 10 * 60_000);
  });

  it('returns null when nagMode is enabled but checked is true', () => {
    const now = Date.now();
    const past = now - 3600_000;
    const r = makeReminder({
      type: 'once',
      specificTs: past,
      nagMode: true,
      nagIntervalMin: 5,
      checked: true,
    });
    expect(calcNextTrigger(r, now)).toBeNull();
  });

  it('returns null when nagMode is enabled but nagIntervalMin is null or 0', () => {
    const now = Date.now();
    const past = now - 3600_000;
    const rNull = makeReminder({
      type: 'once',
      specificTs: past,
      nagMode: true,
      nagIntervalMin: null,
      checked: false,
    });
    expect(calcNextTrigger(rNull, now)).toBeNull();

    const rZero = makeReminder({
      type: 'once',
      specificTs: past,
      nagMode: true,
      nagIntervalMin: 0,
      checked: false,
    });
    expect(calcNextTrigger(rZero, now)).toBeNull();
  });
});

// ── calcNextTrigger — repeat daily ──────────────────────────────────────────

describe('calcNextTrigger — repeat daily', () => {
  it('finds next trigger for daily single time', () => {
    const now = new Date(2025, 5, 15, 8, 0).getTime();
    const r = makeReminder({
      type: 'repeat',
      repUnit: 'day',
      repStep: 1,
      intraDayMode: 'single',
      intraDayTime: '10:00',
      startDate: now,
    });
    const next = calcNextTrigger(r, now);
    expect(next).not.toBeNull();
    const d = new Date(next!);
    expect(d.getFullYear()).toBe(2025);
    expect(d.getMonth()).toBe(5);
    expect(d.getDate()).toBe(15);
    expect(d.getHours()).toBe(10);
    expect(d.getMinutes()).toBe(0);
  });

  it('skips to next day when time has passed', () => {
    const now = new Date(2025, 5, 15, 14, 0).getTime();
    const r = makeReminder({
      type: 'repeat',
      repUnit: 'day',
      repStep: 1,
      intraDayMode: 'single',
      intraDayTime: '10:00',
      startDate: now,
    });
    const next = calcNextTrigger(r, now);
    expect(next).not.toBeNull();
    const d = new Date(next!);
    expect(d.getDate()).toBe(16);
    expect(d.getHours()).toBe(10);
  });

  it('respects repStep > 1', () => {
    const now = new Date(2025, 5, 15, 8, 0).getTime();
    const r = makeReminder({
      type: 'repeat',
      repUnit: 'day',
      repStep: 3,
      intraDayMode: 'single',
      intraDayTime: '09:00',
      startDate: now,
    });
    const next = calcNextTrigger(r, now);
    expect(next).not.toBeNull();
    const d = new Date(next!);
    expect(d.getDate()).toBe(15);
  });

  it('returns null when intraDayMode is null', () => {
    const now = Date.now();
    const r = makeReminder({
      type: 'repeat',
      repUnit: 'day',
      repStep: 1,
      intraDayMode: null,
      startDate: now,
    });
    expect(calcNextTrigger(r, now)).toBeNull();
  });

  it('uses default 09:00 when intraDayTime is malformed', () => {
    const now = new Date(2025, 5, 15, 8, 0).getTime();
    const r = makeReminder({
      type: 'repeat',
      repUnit: 'day',
      repStep: 1,
      intraDayMode: 'single',
      intraDayTime: 'bad',
      startDate: now,
    });
    const next = calcNextTrigger(r, now);
    expect(next).not.toBeNull();
    const d = new Date(next!);
    expect(d.getHours()).toBe(9);
    expect(d.getMinutes()).toBe(0);
  });
});

// ── calcNextTrigger — repeat weekly ─────────────────────────────────────────

describe('calcNextTrigger — repeat weekly', () => {
  it('finds next trigger on selected days of week', () => {
    const now = new Date(2025, 5, 16, 8, 0).getTime(); // Mon June 16
    const r = makeReminder({
      type: 'repeat',
      repUnit: 'week',
      repStep: 1,
      repDaysOfWeek: [1, 3], // Mon, Wed
      intraDayMode: 'single',
      intraDayTime: '09:00',
      startDate: now,
    });
    const next = calcNextTrigger(r, now);
    expect(next).not.toBeNull();
    const d = new Date(next!);
    expect(d.getDay()).toBe(1);
  });

  it('falls back to anchor day when repDaysOfWeek is empty', () => {
    const now = new Date(2025, 5, 16, 8, 0).getTime(); // Monday
    const r = makeReminder({
      type: 'repeat',
      repUnit: 'week',
      repStep: 1,
      repDaysOfWeek: [],
      intraDayMode: 'single',
      intraDayTime: '09:00',
      startDate: now,
    });
    const next = calcNextTrigger(r, now);
    expect(next).not.toBeNull();
    const d = new Date(next!);
    expect(d.getDay()).toBe(1); // Monday (anchor day)
  });

  it('skips weeks when repStep > 1', () => {
    const startDate = new Date(2025, 5, 9, 9, 0).getTime(); // Mon week 0
    const now = new Date(2025, 5, 9, 10, 0).getTime(); // Mon week 0, past trigger
    const r = makeReminder({
      type: 'repeat',
      repUnit: 'week',
      repStep: 2,
      repDaysOfWeek: [1],
      intraDayMode: 'single',
      intraDayTime: '09:00',
      startDate,
    });
    const next = calcNextTrigger(r, now);
    expect(next).not.toBeNull();
    const d = new Date(next!);
    // Should be 2 weeks later (week 0 skipped, week 1 not valid, week 2 is next valid)
    const diffDays = Math.round((d.getTime() - startDate) / 86400_000);
    expect(diffDays).toBe(14);
  });
});

// ── calcNextTrigger — repeat monthly ────────────────────────────────────────

describe('calcNextTrigger — repeat monthly', () => {
  it('triggers on the same day of month', () => {
    const now = new Date(2025, 0, 15, 8, 0).getTime();
    const r = makeReminder({
      type: 'repeat',
      repUnit: 'month',
      repStep: 1,
      intraDayMode: 'single',
      intraDayTime: '09:00',
      startDate: now,
    });
    const next = calcNextTrigger(r, now);
    expect(next).not.toBeNull();
    const d = new Date(next!);
    expect(d.getMonth()).toBe(0);
    expect(d.getDate()).toBe(15);
  });

  it('handles month with fewer days (31 -> 28)', () => {
    const startDate = new Date(2025, 0, 31, 9, 0).getTime();
    const now = new Date(2025, 0, 31, 12, 0).getTime();
    const r = makeReminder({
      type: 'repeat',
      repUnit: 'month',
      repStep: 1,
      intraDayMode: 'single',
      intraDayTime: '09:00',
      startDate,
    });
    const next = calcNextTrigger(r, now);
    expect(next).not.toBeNull();
    const d = new Date(next!);
    expect(d.getMonth()).toBe(1);
    expect(d.getDate()).toBe(28);
  });

  it('skips months when repStep > 1', () => {
    const now = new Date(2025, 0, 15, 8, 0).getTime();
    const r = makeReminder({
      type: 'repeat',
      repUnit: 'month',
      repStep: 3,
      intraDayMode: 'single',
      intraDayTime: '09:00',
      startDate: now,
    });
    const next = calcNextTrigger(r, now);
    expect(next).not.toBeNull();
    const d = new Date(next!);
    expect(d.getMonth()).toBe(0); // Jan (0 % 3 === 0)
  });
});

// ── calcNextTrigger — repeat yearly ─────────────────────────────────────────

describe('calcNextTrigger — repeat yearly', () => {
  it('triggers on the same month and day', () => {
    const now = new Date(2025, 5, 15, 8, 0).getTime();
    const r = makeReminder({
      type: 'repeat',
      repUnit: 'year',
      repStep: 1,
      repMonth: 5,
      intraDayMode: 'single',
      intraDayTime: '09:00',
      startDate: now,
    });
    const next = calcNextTrigger(r, now);
    expect(next).not.toBeNull();
    const d = new Date(next!);
    expect(d.getFullYear()).toBe(2025);
    expect(d.getMonth()).toBe(5);
    expect(d.getDate()).toBe(15);
  });

  it('falls back to anchor month when repMonth is null', () => {
    const now = new Date(2025, 5, 15, 8, 0).getTime();
    const r = makeReminder({
      type: 'repeat',
      repUnit: 'year',
      repStep: 1,
      repMonth: null,
      intraDayMode: 'single',
      intraDayTime: '09:00',
      startDate: now,
    });
    const next = calcNextTrigger(r, now);
    expect(next).not.toBeNull();
    const d = new Date(next!);
    expect(d.getMonth()).toBe(5); // June (anchor month)
  });
});

// ── calcNextTrigger — intra-day interval ────────────────────────────────────

describe('calcNextTrigger — intra-day interval', () => {
  it('finds next interval slot', () => {
    const now = new Date(2025, 5, 15, 9, 5).getTime();
    const r = makeReminder({
      type: 'repeat',
      repUnit: 'day',
      repStep: 1,
      intraDayMode: 'interval',
      intraDayStepMin: 30,
      timeWindowStart: '09:00',
      timeWindowEnd: '17:00',
      startDate: now,
    });
    const next = calcNextTrigger(r, now);
    expect(next).not.toBeNull();
    const d = new Date(next!);
    expect(d.getHours()).toBe(9);
    expect(d.getMinutes()).toBe(30);
  });

  it('returns null when outside time window', () => {
    const now = new Date(2025, 5, 15, 18, 0).getTime();
    const r = makeReminder({
      type: 'repeat',
      repUnit: 'day',
      repStep: 1,
      intraDayMode: 'interval',
      intraDayStepMin: 30,
      timeWindowStart: '09:00',
      timeWindowEnd: '17:00',
      startDate: now,
    });
    const next = calcNextTrigger(r, now);
    expect(next).not.toBeNull();
    const d = new Date(next!);
    expect(d.getHours()).toBe(9);
    expect(d.getMinutes()).toBe(0);
  });

  it('handles overnight windows', () => {
    const now = new Date(2025, 5, 15, 20, 0).getTime();
    const r = makeReminder({
      type: 'repeat',
      repUnit: 'day',
      repStep: 1,
      intraDayMode: 'interval',
      intraDayStepMin: 60,
      timeWindowStart: '23:00',
      timeWindowEnd: '06:00',
      startDate: now,
    });
    const next = calcNextTrigger(r, now);
    expect(next).not.toBeNull();
    const d = new Date(next!);
    expect(d.getHours()).toBe(23);
    expect(d.getMinutes()).toBe(0);
  });

  it('uses default values when time window fields are missing', () => {
    const now = new Date(2025, 5, 15, 8, 0).getTime();
    const r = makeReminder({
      type: 'repeat',
      repUnit: 'day',
      repStep: 1,
      intraDayMode: 'interval',
      intraDayStepMin: 15,
      timeWindowStart: null,
      timeWindowEnd: null,
      startDate: now,
    });
    const next = calcNextTrigger(r, now);
    expect(next).not.toBeNull();
    const d = new Date(next!);
    expect(d.getHours()).toBeGreaterThanOrEqual(0);
  });
});

// ── calcNextTrigger — end date ──────────────────────────────────────────────

describe('calcNextTrigger — end date', () => {
  it('returns null when next trigger is after endDate', () => {
    const now = new Date(2025, 5, 15, 8, 0).getTime();
    const end = new Date(2025, 5, 15, 7, 0).getTime();
    const r = makeReminder({
      type: 'repeat',
      repUnit: 'day',
      repStep: 1,
      intraDayMode: 'single',
      intraDayTime: '09:00',
      startDate: now,
      endDate: end,
    });
    expect(calcNextTrigger(r, now)).toBeNull();
  });

  it('returns trigger when before endDate', () => {
    const now = new Date(2025, 5, 15, 8, 0).getTime();
    const end = new Date(2025, 5, 20, 23, 59).getTime();
    const r = makeReminder({
      type: 'repeat',
      repUnit: 'day',
      repStep: 1,
      intraDayMode: 'single',
      intraDayTime: '09:00',
      startDate: now,
      endDate: end,
    });
    const next = calcNextTrigger(r, now);
    expect(next).not.toBeNull();
    expect(next!).toBeLessThanOrEqual(end);
  });
});

// ── calcNextTrigger — negative / edge cases ─────────────────────────────────

describe('calcNextTrigger — edge cases', () => {
  it('returns null for unknown type', () => {
    const now = Date.now();
    const r = makeReminder({ type: 'unknown' as any, startDate: now });
    expect(calcNextTrigger(r, now)).toBeNull();
  });

  it('returns null when repUnit is null for repeat type', () => {
    const now = Date.now();
    const r = makeReminder({
      type: 'repeat',
      repUnit: null,
      intraDayMode: 'single',
      intraDayTime: '09:00',
      startDate: now,
    });
    expect(calcNextTrigger(r, now)).toBeNull();
  });

  it('uses current time as fallback when startDate is null', () => {
    const now = new Date(2025, 5, 15, 8, 0).getTime();
    const r = makeReminder({
      type: 'repeat',
      repUnit: 'day',
      repStep: 1,
      intraDayMode: 'single',
      intraDayTime: '09:00',
      startDate: null,
    });
    const next = calcNextTrigger(r, now);
    expect(next).not.toBeNull();
  });
});

// ── advanceTrigger ──────────────────────────────────────────────────────────

describe('advanceTrigger', () => {
  it('returns null for once reminders without nagMode', () => {
    const r = makeReminder({ type: 'once', nagMode: false });
    expect(advanceTrigger(r, Date.now())).toBeNull();
  });

  it('advances once reminders with nagMode to next interval', () => {
    const now = Date.now();
    const specificTs = now - 10 * 60_000;
    const r = makeReminder({
      type: 'once',
      specificTs,
      nagMode: true,
      nagIntervalMin: 5,
      checked: false,
      nextTrigger: now,
    });
    const next = advanceTrigger(r, now);
    expect(next).toBe(now + 5 * 60_000);
  });

  it('advances once reminders with nagMode when nextTrigger is ahead of now', () => {
    const now = Date.now();
    const specificTs = now - 20 * 60_000;
    const nextTrigger = now + 5 * 60_000;
    const r = makeReminder({
      type: 'once',
      specificTs,
      nagMode: true,
      nagIntervalMin: 10,
      checked: false,
      nextTrigger,
    });
    const next = advanceTrigger(r, now);
    expect(next).toBe(specificTs + 3 * 10 * 60_000);
    expect(next).toBe(now + 10 * 60_000);
  });

  it('returns null for once reminders with nagMode when checked is true', () => {
    const now = Date.now();
    const r = makeReminder({
      type: 'once',
      specificTs: now - 10 * 60_000,
      nagMode: true,
      nagIntervalMin: 5,
      checked: true,
      nextTrigger: now,
    });
    expect(advanceTrigger(r, now)).toBeNull();
  });

  it('finds next trigger after current one fires', () => {
    const now = new Date(2025, 5, 15, 10, 0).getTime();
    const r = makeReminder({
      type: 'repeat',
      repUnit: 'day',
      repStep: 1,
      intraDayMode: 'single',
      intraDayTime: '10:00',
      startDate: now,
      nextTrigger: now,
    });
    const next = advanceTrigger(r, now);
    expect(next).not.toBeNull();
    const d = new Date(next!);
    expect(d.getDate()).toBe(16);
  });

  it('handles null nextTrigger gracefully', () => {
    const now = Date.now();
    const r = makeReminder({
      type: 'repeat',
      repUnit: 'day',
      repStep: 1,
      intraDayMode: 'single',
      intraDayTime: '09:00',
      startDate: now,
      nextTrigger: null,
    });
    const next = advanceTrigger(r, now);
    expect(next).not.toBeNull();
  });

  it('returns null when all future triggers are past endDate', () => {
    const now = new Date(2025, 5, 15, 10, 0).getTime();
    const r = makeReminder({
      type: 'repeat',
      repUnit: 'day',
      repStep: 1,
      intraDayMode: 'single',
      intraDayTime: '10:00',
      startDate: now,
      endDate: now,
      nextTrigger: now,
    });
    const next = advanceTrigger(r, now);
    expect(next).toBeNull();
  });
});

// ── migrateLegacyReminder ───────────────────────────────────────────────────

describe('migrateLegacyReminder', () => {
  it('passes through already-migrated reminders', () => {
    const r = makeReminder({ type: 'repeat' });
    const result = migrateLegacyReminder(r);
    expect(result.type).toBe('repeat');
  });

  it('migrates "specific" type to "once"', () => {
    const legacy = { id: '1', title: 'Test', checked: false, type: 'specific', specificTs: 123 };
    const result = migrateLegacyReminder(legacy);
    expect(result.type).toBe('once');
    expect(result.specificTs).toBe(123);
  });

  it('migrates "flexible" type to "repeat" with interval mode', () => {
    const legacy = {
      id: '2',
      title: 'Flex',
      checked: false,
      type: 'flexible',
      startTs: 100,
      interval: 30,
      timeWindowStart: '09:00',
      timeWindowEnd: '18:00',
    };
    const result = migrateLegacyReminder(legacy);
    expect(result.type).toBe('repeat');
    expect(result.repUnit).toBe('day');
    expect(result.intraDayMode).toBe('interval');
    expect(result.intraDayStepMin).toBe(30);
  });

  it('migrates "scheduled" type to "repeat" with interval mode', () => {
    const legacy = {
      id: '3',
      title: 'Scheduled',
      checked: false,
      type: 'scheduled',
      startTs: 200,
      interval: 60,
      timeWindowStart: '08:00',
      timeWindowEnd: '20:00',
    };
    const result = migrateLegacyReminder(legacy);
    expect(result.type).toBe('repeat');
    expect(result.repUnit).toBe('day');
    expect(result.intraDayMode).toBe('interval');
  });

  it('migrates "periodic" type to "repeat" with single mode', () => {
    const legacy = {
      id: '4',
      title: 'Periodic',
      checked: false,
      type: 'periodic',
      periodicUnit: 'week' as const,
      periodicN: 2,
      periodicTime: '14:00',
    };
    const result = migrateLegacyReminder(legacy);
    expect(result.type).toBe('repeat');
    expect(result.repUnit).toBe('week');
    expect(result.repStep).toBe(2);
    expect(result.intraDayMode).toBe('single');
    expect(result.intraDayTime).toBe('14:00');
  });

  it('uses defaults for missing fields in flexible migration', () => {
    const legacy = { id: '5', title: 'Min', checked: false, type: 'flexible' };
    const result = migrateLegacyReminder(legacy);
    expect(result.intraDayStepMin).toBe(15);
    expect(result.timeWindowStart).toBe('00:00');
    expect(result.timeWindowEnd).toBe('23:59');
  });

  it('uses defaults for missing fields in periodic migration', () => {
    const legacy = { id: '6', title: 'Min', checked: false, type: 'periodic' };
    const result = migrateLegacyReminder(legacy);
    expect(result.repUnit).toBe('day');
    expect(result.repStep).toBe(1);
    expect(result.intraDayTime).toBe('09:00');
  });

  it('calculates nextTrigger after migration', () => {
    const legacy = { id: '7', title: 'Test', checked: false, type: 'specific', specificTs: Date.now() + 3600_000 };
    const result = migrateLegacyReminder(legacy);
    expect(result.nextTrigger).not.toBeNull();
  });

  it('provides default values for empty legacy object', () => {
    const legacy = { type: 'unknown' };
    const result = migrateLegacyReminder(legacy);
    expect(result.id).toBe('');
    expect(result.title).toBe('');
    expect(result.checked).toBe(false);
    expect(result.type).toBe('once');
  });
});

describe('pruneOldCompleted', () => {
  const now = 1000_000_000_000;
  const dayMs = 86400_000;

  it('removes completed reminders older than 3 days', () => {
    const reminders: Reminder[] = [
      makeReminder({ id: '1', checked: true, completedAt: now - 4 * dayMs }),
      makeReminder({ id: '2', checked: true, completedAt: now - 2 * dayMs }),
      makeReminder({ id: '3', checked: false }),
    ];
    const result = pruneOldCompleted(reminders, 3, now);
    expect(result.map((r) => r.id)).toEqual(['2', '3']);
  });

  it('retains completed reminders within 3 days', () => {
    const reminders: Reminder[] = [makeReminder({ id: '1', checked: true, completedAt: now - 3 * dayMs })];
    const result = pruneOldCompleted(reminders, 3, now);
    expect(result).toHaveLength(1);
  });

  it('retains completed reminders with null completedAt', () => {
    const reminders: Reminder[] = [makeReminder({ id: '1', checked: true, completedAt: null })];
    const result = pruneOldCompleted(reminders, 3, now);
    expect(result).toHaveLength(1);
  });

  it('returns empty array for empty input', () => {
    expect(pruneOldCompleted([], 3, now)).toEqual([]);
  });

  it('keeps all reminders if keepDays is 0', () => {
    const reminders: Reminder[] = [
      makeReminder({ id: '1', checked: true, completedAt: now - 4 * dayMs }),
      makeReminder({ id: '2', checked: true, completedAt: now - 2 * dayMs }),
    ];
    const result = pruneOldCompleted(reminders, 0, now);
    expect(result).toHaveLength(2);
  });
});

describe('remindBeforeToMs', () => {
  it('converts minutes correctly', () => {
    expect(remindBeforeToMs(30, 'minute')).toBe(30 * 60_000);
  });

  it('converts hours correctly', () => {
    expect(remindBeforeToMs(2, 'hour')).toBe(2 * 60 * 60_000);
  });

  it('converts days correctly', () => {
    expect(remindBeforeToMs(3, 'day')).toBe(3 * 1440 * 60_000);
  });

  it('converts weeks correctly', () => {
    expect(remindBeforeToMs(2, 'week')).toBe(2 * 10080 * 60_000);
  });

  it('converts months correctly (30 days)', () => {
    expect(remindBeforeToMs(1, 'month')).toBe(43200 * 60_000);
  });

  it('converts years correctly (365 days)', () => {
    expect(remindBeforeToMs(1, 'year')).toBe(525600 * 60_000);
  });

  it('returns 0 for value 0', () => {
    expect(remindBeforeToMs(0, 'minute')).toBe(0);
  });
});

describe('calcRemindBeforeTriggers', () => {
  it('returns entries with computed triggers for future nextTrigger', () => {
    const future = Date.now() + 7200_000; // 2 hours from now
    const entries = [{ value: 30, unit: 'minute' as const, trigger: null }];
    const result = calcRemindBeforeTriggers(future, entries);
    expect(result).toHaveLength(1);
    expect(result[0].trigger).toBe(future - 30 * 60_000);
  });

  it('returns null triggers when nextTrigger is null', () => {
    const entries = [{ value: 30, unit: 'minute' as const, trigger: null }];
    const result = calcRemindBeforeTriggers(null, entries);
    expect(result[0].trigger).toBeNull();
  });

  it('returns null trigger when computed time is in the past', () => {
    const entries = [{ value: 30, unit: 'minute' as const, trigger: null }];
    const result = calcRemindBeforeTriggers(Date.now() + 60_000, entries);
    expect(result[0].trigger).toBeNull();
  });

  it('returns entries with computed triggers for hour unit', () => {
    const future = Date.now() + 7200_000; // 2 hours from now
    const entries = [{ value: 1, unit: 'hour' as const, trigger: null }];
    const result = calcRemindBeforeTriggers(future, entries);
    expect(result[0].trigger).toBe(future - 3600_000);
  });

  it('handles empty entries array', () => {
    const result = calcRemindBeforeTriggers(Date.now() + 3600_000, []);
    expect(result).toEqual([]);
  });

  it('handles multiple entries', () => {
    const future = Date.now() + 7200_000;
    const entries = [
      { value: 30, unit: 'minute' as const, trigger: null },
      { value: 1, unit: 'hour' as const, trigger: null },
    ];
    const result = calcRemindBeforeTriggers(future, entries);
    expect(result).toHaveLength(2);
    expect(result[0].trigger).toBe(future - 30 * 60_000);
    expect(result[1].trigger).toBe(future - 3600_000);
  });

  it('clamps date to end of month when subtracting month on 31st (March 31 -> Feb 28)', () => {
    const march31 = new Date(2026, 2, 31, 10, 0).getTime();
    const trigger = calcRemindBeforeTarget(march31, 1, 'month');
    const d = new Date(trigger);
    expect(d.getMonth()).toBe(1); // February
    expect(d.getDate()).toBe(28); // Clamped to Feb 28
  });
});

const tEn = getStrings('en');

describe('formatScheduleSummary', () => {
  it('formats once reminder summary correctly', () => {
    const r = makeReminder({ type: 'once', specificTs: new Date(2025, 5, 15, 10, 0).getTime() });
    const summary = formatScheduleSummary(r, tEn);
    expect(summary.isOnce).toBe(true);
    expect(summary.tagCls).toBe('sr-tag sr-tag--once');
    expect(summary.tagText).toBe(tEn.tagOnce);
    expect(summary.mainText).not.toBe('—');
  });

  it('formats repeat reminder with step=1 without number', () => {
    const r = makeReminder({
      type: 'repeat',
      repUnit: 'day',
      repStep: 1,
      intraDayMode: 'single',
      intraDayTime: '09:00',
    });
    const summary = formatScheduleSummary(r, tEn);
    expect(summary.isOnce).toBe(false);
    expect(summary.tagCls).toBe('sr-tag sr-tag--repeat');
    expect(summary.mainText).toContain('Every day');
    expect(summary.mainText).not.toContain('Every 1');
    expect(summary.mainText).toContain('at 09:00');
  });

  it('formats repeat reminder with step>1 with number', () => {
    const r = makeReminder({
      type: 'repeat',
      repUnit: 'day',
      repStep: 3,
      intraDayMode: 'single',
      intraDayTime: '09:00',
    });
    const summary = formatScheduleSummary(r, tEn);
    expect(summary.mainText).toContain('Every 3 days');
  });

  it('includes end date badge if endDate is set', () => {
    const r = makeReminder({
      type: 'repeat',
      repUnit: 'day',
      repStep: 1,
      intraDayMode: 'single',
      intraDayTime: '09:00',
      endDate: new Date(2025, 11, 31).getTime(),
    });
    const summary = formatScheduleSummary(r, tEn);
    expect(summary.endBadgeText).toBeDefined();
    expect(summary.endBadgeText).toContain(tEn.endsLabel);
  });
});

// ── formatEvery — English ────────────────────────────────────────────────────

describe('formatEvery — English', () => {
  it('n=1 day: "Every day" (no number)', () => {
    expect(tEn.formatEvery(1, 0)).toBe('Every day');
  });

  it('n=1 week: "Every week"', () => {
    expect(tEn.formatEvery(1, 1)).toBe('Every week');
  });

  it('n=1 month: "Every month"', () => {
    expect(tEn.formatEvery(1, 2)).toBe('Every month');
  });

  it('n=1 year: "Every year"', () => {
    expect(tEn.formatEvery(1, 3)).toBe('Every year');
  });

  it('n=2 days: "Every 2 days"', () => {
    expect(tEn.formatEvery(2, 0)).toBe('Every 2 days');
  });

  it('n=5 weeks: "Every 5 weeks"', () => {
    expect(tEn.formatEvery(5, 1)).toBe('Every 5 weeks');
  });

  it('n=12 months: "Every 12 months"', () => {
    expect(tEn.formatEvery(12, 2)).toBe('Every 12 months');
  });
});

// ── formatEvery — Russian ────────────────────────────────────────────────────

describe('formatEvery — Russian', () => {
  const tRu = getStrings('ru');

  it('n=1: singular without number', () => {
    expect(tRu.formatEvery(1, 0)).toBe('Каждый день');
    expect(tRu.formatEvery(1, 1)).toBe('Каждую неделю');
    expect(tRu.formatEvery(1, 2)).toBe('Каждый месяц');
    expect(tRu.formatEvery(1, 3)).toBe('Каждый год');
  });

  it('n=2-4: few form', () => {
    expect(tRu.formatEvery(2, 0)).toBe('Каждые 2 дня');
    expect(tRu.formatEvery(3, 1)).toBe('Каждые 3 недели');
    expect(tRu.formatEvery(4, 2)).toBe('Каждые 4 месяца');
    expect(tRu.formatEvery(2, 3)).toBe('Каждые 2 года');
  });

  it('n=5-20: many form', () => {
    expect(tRu.formatEvery(5, 0)).toBe('Каждые 5 дней');
    expect(tRu.formatEvery(10, 1)).toBe('Каждые 10 недель');
    expect(tRu.formatEvery(11, 2)).toBe('Каждые 11 месяцев');
    expect(tRu.formatEvery(14, 3)).toBe('Каждые 14 лет');
    expect(tRu.formatEvery(20, 0)).toBe('Каждые 20 дней');
  });

  it('n=11-14: many form (exception)', () => {
    expect(tRu.formatEvery(11, 0)).toBe('Каждые 11 дней');
    expect(tRu.formatEvery(12, 0)).toBe('Каждые 12 дней');
    expect(tRu.formatEvery(13, 0)).toBe('Каждые 13 дней');
    expect(tRu.formatEvery(14, 0)).toBe('Каждые 14 дней');
  });

  it('n=21: singular form with correct prefix', () => {
    expect(tRu.formatEvery(21, 0)).toBe('Каждый 21 день');
    expect(tRu.formatEvery(21, 1)).toBe('Каждую 21 неделю');
    expect(tRu.formatEvery(21, 2)).toBe('Каждый 21 месяц');
    expect(tRu.formatEvery(21, 3)).toBe('Каждый 21 год');
  });

  it('n=22-24: few form', () => {
    expect(tRu.formatEvery(22, 0)).toBe('Каждые 22 дня');
    expect(tRu.formatEvery(23, 1)).toBe('Каждые 23 недели');
    expect(tRu.formatEvery(24, 2)).toBe('Каждые 24 месяца');
  });

  it('n=25-30: many form', () => {
    expect(tRu.formatEvery(25, 0)).toBe('Каждые 25 дней');
    expect(tRu.formatEvery(30, 0)).toBe('Каждые 30 дней');
  });

  it('n=111: many form (11x exception)', () => {
    expect(tRu.formatEvery(111, 0)).toBe('Каждые 111 дней');
  });
});

// ── getGroupKey ──────────────────────────────────────────────────────────────

describe('getGroupKey', () => {
  const ts = new Date(2026, 7, 9, 14, 35, 22).getTime(); // 2026-08-09 14:35:22

  it('returns empty string for none', () => {
    expect(getGroupKey(ts, 'none')).toBe('');
  });

  it('returns __no_trigger__ for null ts', () => {
    expect(getGroupKey(null, 'day')).toBe('__no_trigger__');
  });

  it('groups by minute', () => {
    expect(getGroupKey(ts, 'minute')).toBe('2026-08-09 14:35');
  });

  it('groups by hour', () => {
    expect(getGroupKey(ts, 'hour')).toBe('2026-08-09 14:00');
  });

  it('groups by day', () => {
    expect(getGroupKey(ts, 'day')).toBe('2026-08-09');
  });

  it('groups by week', () => {
    const key = getGroupKey(ts, 'week');
    expect(key).toMatch(/^2026-W\d{2}$/);
  });

  it('groups by month', () => {
    expect(getGroupKey(ts, 'month')).toBe('2026-08');
  });

  it('groups by year', () => {
    expect(getGroupKey(ts, 'year')).toBe('2026');
  });

  it('same hour different minutes produce same hour key', () => {
    const ts1 = new Date(2026, 0, 1, 10, 5).getTime();
    const ts2 = new Date(2026, 0, 1, 10, 55).getTime();
    expect(getGroupKey(ts1, 'hour')).toBe(getGroupKey(ts2, 'hour'));
  });

  it('different hours produce different hour keys', () => {
    const ts1 = new Date(2026, 0, 1, 10, 0).getTime();
    const ts2 = new Date(2026, 0, 1, 11, 0).getTime();
    expect(getGroupKey(ts1, 'hour')).not.toBe(getGroupKey(ts2, 'hour'));
  });

  it('returns __no_trigger__ for null ts regardless of groupBy', () => {
    expect(getGroupKey(null, 'minute')).toBe('__no_trigger__');
    expect(getGroupKey(null, 'year')).toBe('__no_trigger__');
  });
});

// ── formatGroupLabel ────────────────────────────────────────────────────────

describe('formatGroupLabel', () => {
  it('returns empty string for none', () => {
    expect(formatGroupLabel('', 'none', tEn)).toBe('');
  });

  it('returns groupNoTrigger for __no_trigger__', () => {
    expect(formatGroupLabel('__no_trigger__', 'day', tEn)).toBe(tEn.groupNoTrigger);
  });

  it('formats minute label', () => {
    expect(formatGroupLabel('2026-08-09 14:35', 'minute', tEn)).toBe('09 Aug 2026, 14:35');
  });

  it('formats hour label', () => {
    expect(formatGroupLabel('2026-08-09 14:00', 'hour', tEn)).toBe('09 Aug 2026, 14:00');
  });

  it('formats day label', () => {
    expect(formatGroupLabel('2026-08-09', 'day', tEn)).toBe('09 Aug 2026');
  });

  it('formats week label EN', () => {
    expect(formatGroupLabel('2026-W32', 'week', tEn)).toBe('Week 32, 2026');
  });

  it('formats week label RU', () => {
    const tRu = getStrings('ru');
    expect(formatGroupLabel('2026-W32', 'week', tRu)).toContain('32');
    expect(formatGroupLabel('2026-W32', 'week', tRu)).toContain('2026');
  });

  it('formats month label', () => {
    expect(formatGroupLabel('2026-08', 'month', tEn)).toBe('Aug 2026');
  });

  it('formats year label', () => {
    expect(formatGroupLabel('2026', 'year', tEn)).toBe('2026');
  });
});

// ── groupReminders ──────────────────────────────────────────────────────────

describe('groupReminders', () => {
  it('returns single group for none', () => {
    const items = [makeReminder({ nextTrigger: Date.now() + 60000 })];
    const groups = groupReminders(items, 'none', tEn);
    expect(groups).toHaveLength(1);
    expect(groups[0].label).toBe('');
    expect(groups[0].items).toHaveLength(1);
  });

  it('returns single group with empty items for empty list', () => {
    const groups = groupReminders([], 'day', tEn);
    expect(groups).toHaveLength(1);
    expect(groups[0].items).toHaveLength(0);
  });

  it('groups items by day into separate groups', () => {
    const day1 = new Date(2026, 7, 9, 10, 0).getTime();
    const day2 = new Date(2026, 7, 10, 15, 0).getTime();
    const items = [
      makeReminder({ id: 'a', nextTrigger: day1 }),
      makeReminder({ id: 'b', nextTrigger: day1 + 3600000 }),
      makeReminder({ id: 'c', nextTrigger: day2 }),
    ];
    const groups = groupReminders(items, 'day', tEn);
    expect(groups).toHaveLength(2);
    expect(groups[0].items).toHaveLength(2);
    expect(groups[1].items).toHaveLength(1);
  });

  it('puts null-trigger items in no-trigger group', () => {
    const items = [makeReminder({ id: 'a', nextTrigger: null }), makeReminder({ id: 'b', nextTrigger: null })];
    const groups = groupReminders(items, 'day', tEn);
    expect(groups).toHaveLength(1);
    expect(groups[0].label).toBe(tEn.groupNoTrigger);
  });

  it('uses completedAt for checked reminders', () => {
    const ts1 = new Date(2026, 7, 9, 10, 0).getTime();
    const ts2 = new Date(2026, 7, 10, 10, 0).getTime();
    const items = [
      makeReminder({ id: 'a', checked: true, completedAt: ts1, nextTrigger: null }),
      makeReminder({ id: 'b', checked: true, completedAt: ts2, nextTrigger: null }),
    ];
    const groups = groupReminders(items, 'day', tEn);
    expect(groups).toHaveLength(2);
  });

  it('preserves item order within groups', () => {
    const ts = new Date(2026, 7, 9, 10, 0).getTime();
    const items = [
      makeReminder({ id: 'first', nextTrigger: ts }),
      makeReminder({ id: 'second', nextTrigger: ts + 60000 }),
    ];
    const groups = groupReminders(items, 'day', tEn);
    expect(groups[0].items[0].id).toBe('first');
    expect(groups[0].items[1].id).toBe('second');
  });
});

// ── parseCodeBlockConfig ───────────────────────────────────────────────────

describe('parseCodeBlockConfig', () => {
  it('returns empty object for empty or whitespace source', () => {
    expect(parseCodeBlockConfig('')).toEqual({});
    expect(parseCodeBlockConfig('   \n  \n  ')).toEqual({});
  });

  it('parses valid tab options', () => {
    expect(parseCodeBlockConfig('tab: all')).toEqual({ tab: 'all' });
    expect(parseCodeBlockConfig('tab: active')).toEqual({ tab: 'active' });
    expect(parseCodeBlockConfig('tab: done')).toEqual({ tab: 'done' });
    expect(parseCodeBlockConfig('TAB: Active')).toEqual({ tab: 'active' });
  });

  it('ignores invalid tab options', () => {
    expect(parseCodeBlockConfig('tab: invalid')).toEqual({});
  });

  it('parses valid group / groupby options', () => {
    expect(parseCodeBlockConfig('group: day')).toEqual({ groupBy: 'day' });
    expect(parseCodeBlockConfig('groupBy: week')).toEqual({ groupBy: 'week' });
    expect(parseCodeBlockConfig('group: month')).toEqual({ groupBy: 'month' });
    expect(parseCodeBlockConfig('group: year')).toEqual({ groupBy: 'year' });
    expect(parseCodeBlockConfig('group: hour')).toEqual({ groupBy: 'hour' });
    expect(parseCodeBlockConfig('group: minute')).toEqual({ groupBy: 'minute' });
    expect(parseCodeBlockConfig('group: none')).toEqual({ groupBy: 'none' });
  });

  it('ignores invalid group options', () => {
    expect(parseCodeBlockConfig('group: decade')).toEqual({});
  });

  it('parses header / showheader options', () => {
    expect(parseCodeBlockConfig('header: false')).toEqual({ showHeader: false });
    expect(parseCodeBlockConfig('header: no')).toEqual({ showHeader: false });
    expect(parseCodeBlockConfig('header: 0')).toEqual({ showHeader: false });
    expect(parseCodeBlockConfig('header: off')).toEqual({ showHeader: false });
    expect(parseCodeBlockConfig('showHeader: true')).toEqual({ showHeader: true });
    expect(parseCodeBlockConfig('header: yes')).toEqual({ showHeader: true });
    expect(parseCodeBlockConfig('header: 1')).toEqual({ showHeader: true });
    expect(parseCodeBlockConfig('header: on')).toEqual({ showHeader: true });
  });

  it('parses tabs / showtabs options', () => {
    expect(parseCodeBlockConfig('tabs: false')).toEqual({ showTabs: false });
    expect(parseCodeBlockConfig('tabs: no')).toEqual({ showTabs: false });
    expect(parseCodeBlockConfig('tabs: 0')).toEqual({ showTabs: false });
    expect(parseCodeBlockConfig('tabs: off')).toEqual({ showTabs: false });
    expect(parseCodeBlockConfig('showTabs: true')).toEqual({ showTabs: true });
    expect(parseCodeBlockConfig('tabs: yes')).toEqual({ showTabs: true });
  });

  it('parses custom title', () => {
    expect(parseCodeBlockConfig('title: My Custom Reminders')).toEqual({ title: 'My Custom Reminders' });
  });

  it('parses complex multi-line configuration with comments and empty lines', () => {
    const source = `
      # This is a comment
      // Another comment
      tab: active
      group: day
      header: false
      tabs: true
      title: Project Deadlines
    `;
    expect(parseCodeBlockConfig(source)).toEqual({
      tab: 'active',
      groupBy: 'day',
      showHeader: false,
      showTabs: true,
      title: 'Project Deadlines',
    });
  });

  it('ignores malformed lines without colons', () => {
    expect(parseCodeBlockConfig('some random text\nanother line')).toEqual({});
  });
});

describe('isWikiLink', () => {
  it('identifies wiki links correctly', () => {
    expect(isWikiLink('[[Note]]')).toBe(true);
    expect(isWikiLink('[[Folder/Note.md]]')).toBe(true);
    expect(isWikiLink('  [[Note with spaces]]  ')).toBe(true);
  });

  it('rejects non-wiki links', () => {
    expect(isWikiLink('https://example.com')).toBe(false);
    expect(isWikiLink('Note')).toBe(false);
    expect(isWikiLink('[Note]')).toBe(false);
    expect(isWikiLink('[[Note')).toBe(false);
    expect(isWikiLink('Note]]')).toBe(false);
    expect(isWikiLink('')).toBe(false);
  });
});

describe('isExternalUrl', () => {
  it('identifies external URLs with various schemes', () => {
    expect(isExternalUrl('https://example.com')).toBe(true);
    expect(isExternalUrl('http://localhost:3000')).toBe(true);
    expect(isExternalUrl('ftp://files.example.org')).toBe(true);
    expect(isExternalUrl('ssh://user@host')).toBe(true);
    expect(isExternalUrl('mailto:user@example.com')).toBe(true);
  });

  it('rejects non-external URLs', () => {
    expect(isExternalUrl('[[Note]]')).toBe(false);
    expect(isExternalUrl('example.com')).toBe(false);
    expect(isExternalUrl('note/path.md')).toBe(false);
    expect(isExternalUrl('')).toBe(false);
  });
});

describe('urls migration', () => {
  it('initializes urls array in migrateLegacyReminder', () => {
    const res = migrateLegacyReminder({ id: '1', title: 'Test', type: 'specific', specificTs: 1000 });
    expect(res.urls).toEqual([]);
  });

  it('migrates legacy single url to urls array in migrateRemindBefore', () => {
    const r = makeReminder({ url: 'https://example.com' });
    delete (r as any).urls;
    const res = migrateRemindBefore(r);
    expect(res.urls).toEqual(['https://example.com']);
  });

  it('preserves existing urls array in migrateRemindBefore', () => {
    const r = makeReminder({ urls: ['https://example.com', '[[Note]]'] });
    const res = migrateRemindBefore(r);
    expect(res.urls).toEqual(['https://example.com', '[[Note]]']);
  });
});

describe('calcDurationMinFromDateTime', () => {
  it('computes a duration inside the same day', () => {
    expect(calcDurationMinFromDateTime('2026-03-01T09:00', '2026-03-01T10:30')).toBe(90);
  });

  it('computes a multi-day duration', () => {
    expect(calcDurationMinFromDateTime('2026-03-01T22:00', '2026-03-03T06:00')).toBe(32 * 60);
  });

  it('returns a negative or zero duration when the end is not after the start', () => {
    expect(calcDurationMinFromDateTime('2026-03-01T10:00', '2026-03-01T09:00')).toBe(-60);
    expect(calcDurationMinFromDateTime('2026-03-01T09:00', '2026-03-01T09:00')).toBe(0);
  });

  it('accepts a space instead of the T separator', () => {
    expect(calcDurationMinFromDateTime('2026-03-01 09:00', '2026-03-01T11:00')).toBe(120);
  });

  it('returns 0 for malformed or empty input', () => {
    expect(calcDurationMinFromDateTime('', '2026-03-01T09:00')).toBe(0);
    expect(calcDurationMinFromDateTime('2026-03-01', '2026-03-01T09:00')).toBe(0);
    expect(calcDurationMinFromDateTime('bogus', 'nonsense')).toBe(0);
  });
});

describe('calcRepeatDurationMin', () => {
  it('computes a duration inside the same day', () => {
    expect(calcRepeatDurationMin('09:00', '17:30', 0)).toBe(510);
  });

  it('adds full days from the offset selector', () => {
    expect(calcRepeatDurationMin('09:00', '09:00', 3)).toBe(3 * 1440);
    expect(calcRepeatDurationMin('22:00', '06:00', 1)).toBe(8 * 60);
  });

  it('ignores negative offsets', () => {
    expect(calcRepeatDurationMin('09:00', '10:00', -2)).toBe(60);
  });

  it('returns 0 for malformed times', () => {
    expect(calcRepeatDurationMin('', '10:00', 0)).toBe(0);
    expect(calcRepeatDurationMin('09:00', 'xx', 0)).toBe(0);
  });
});

describe('calcRepeatEndOffset', () => {
  it('is 0 without a duration', () => {
    expect(calcRepeatEndOffset('09:00', null)).toBe(0);
    expect(calcRepeatEndOffset('09:00', 0)).toBe(0);
  });

  it('stays on the same day for same-day durations', () => {
    expect(calcRepeatEndOffset('09:00', 60)).toBe(0);
    expect(calcRepeatEndOffset('09:00', 600)).toBe(0);
  });

  it('rolls over to the next day when the end wraps past midnight', () => {
    expect(calcRepeatEndOffset('23:00', 120)).toBe(1);
    expect(calcRepeatEndOffset('09:00', 1500)).toBe(1);
  });

  it('counts whole extra days', () => {
    expect(calcRepeatEndOffset('09:00', 2 * 1440)).toBe(2);
    expect(calcRepeatEndOffset('09:00', 2 * 1440 + 60)).toBe(2);
  });

  it('is 0 for a malformed start time', () => {
    expect(calcRepeatEndOffset('nope', 1440)).toBe(0);
  });
});

describe('calcAllDayDurationMin', () => {
  it('counts the end date inclusively', () => {
    expect(calcAllDayDurationMin('2026-03-01', '2026-03-01')).toBe(1440);
    expect(calcAllDayDurationMin('2026-03-01', '2026-03-05')).toBe(5 * 1440);
  });

  it('falls back to a single day when the end is missing or reversed', () => {
    expect(calcAllDayDurationMin('2026-03-01', '')).toBe(1440);
    expect(calcAllDayDurationMin('2026-03-01', null)).toBe(1440);
    expect(calcAllDayDurationMin('2026-03-05', '2026-03-01')).toBe(1440);
  });

  it('falls back to a single day for malformed input', () => {
    expect(calcAllDayDurationMin('2026-03', '2026-03-05')).toBe(1440);
    expect(calcAllDayDurationMin(null as any, '2026-03-05')).toBe(1440);
  });
});

describe('localTsFromYmdHm', () => {
  it('builds a local timestamp at the given time', () => {
    const ts = localTsFromYmdHm('2026-03-01', '09:30')!;
    const d = new Date(ts);
    expect(d.getFullYear()).toBe(2026);
    expect(d.getMonth()).toBe(2);
    expect(d.getDate()).toBe(1);
    expect(d.getHours()).toBe(9);
    expect(d.getMinutes()).toBe(30);
  });

  it('defaults to midnight when the time is missing or malformed', () => {
    expect(localTsFromYmdHm('2026-03-01', '')).toBe(localTsFromYmdHm('2026-03-01', 'zz'));
    expect(new Date(localTsFromYmdHm('2026-03-01', '')!).getHours()).toBe(0);
  });

  it('returns null for a malformed date', () => {
    expect(localTsFromYmdHm('2026-03', '09:00')).toBeNull();
    expect(localTsFromYmdHm('', '09:00')).toBeNull();
  });
});

describe('calendarDayCount', () => {
  it('is 1 for non all-day reminders', () => {
    expect(calendarDayCount(makeReminder({ allDay: false, durationMin: 10080 }))).toBe(1);
  });

  it('rounds up partial days', () => {
    expect(calendarDayCount(makeReminder({ allDay: true, durationMin: 1440 }))).toBe(1);
    expect(calendarDayCount(makeReminder({ allDay: true, durationMin: 2000 }))).toBe(2);
  });

  it('is at least 1 without a duration', () => {
    expect(calendarDayCount(makeReminder({ allDay: true }))).toBe(1);
  });
});

describe('occurrencesForDay', () => {
  const day = new Date(2026, 2, 4, 0, 0, 0, 0);
  const dayStart = new Date(2026, 2, 4).getTime();

  it('returns the single trigger for a once reminder on the same day', () => {
    const r = makeReminder({ type: 'once', specificTs: dayStart + 9 * 3600e3, durationMin: 60 });
    expect(occurrencesForDay(r, day)).toEqual([{ startTs: dayStart + 9 * 3600e3, durationMin: 60 }]);
  });

  it('returns nothing for a once reminder on another day', () => {
    const r = makeReminder({ type: 'once', specificTs: dayStart - 3600e3 });
    expect(occurrencesForDay(r, day)).toEqual([]);
    expect(occurrencesForDay(makeReminder({ type: 'once', specificTs: null }), day)).toEqual([]);
  });

  it('returns the daily trigger at the configured time', () => {
    const r = makeReminder({
      type: 'repeat',
      repUnit: 'day',
      repStep: 1,
      intraDayMode: 'single',
      intraDayTime: '18:30',
      startDate: dayStart - 86400e3,
    });
    expect(occurrencesForDay(r, day)).toEqual([{ startTs: dayStart + 18.5 * 3600e3, durationMin: null }]);
  });

  it('respects weekly day-of-week selection', () => {
    const weekly = makeReminder({
      type: 'repeat',
      repUnit: 'week',
      repStep: 1,
      intraDayMode: 'single',
      intraDayTime: '10:00',
      repDaysOfWeek: [2],
      startDate: dayStart - 86400e3,
    });
    expect(occurrencesForDay(weekly, day)).toEqual([]);
  });

  it('returns nothing before the start date', () => {
    const r = makeReminder({
      type: 'repeat',
      repUnit: 'day',
      repStep: 1,
      intraDayMode: 'single',
      intraDayTime: '10:00',
      startDate: dayStart + 86400e3,
    });
    expect(occurrencesForDay(r, day)).toEqual([]);
  });

  it('respects the end date', () => {
    const r = makeReminder({
      type: 'repeat',
      repUnit: 'day',
      repStep: 1,
      intraDayMode: 'single',
      intraDayTime: '10:00',
      startDate: dayStart - 86400e3,
      endDate: dayStart - 3600e3,
    });
    expect(occurrencesForDay(r, day)).toEqual([]);
  });

  it('expands interval mode inside the time window', () => {
    const r = makeReminder({
      type: 'repeat',
      repUnit: 'day',
      repStep: 1,
      intraDayMode: 'interval',
      timeWindowStart: '09:00',
      timeWindowEnd: '09:30',
      intraDayStepMin: 15,
      startDate: dayStart - 86400e3,
    });
    const occ = occurrencesForDay(r, day);
    expect(occ.map((o) => o.startTs)).toEqual([
      dayStart + 9 * 3600e3,
      dayStart + 9.25 * 3600e3,
      dayStart + 9.5 * 3600e3,
    ]);
  });
});

describe('eventSpan', () => {
  const ts = new Date(2026, 2, 4, 9, 0).getTime();

  it('extends a timed reminder by its duration', () => {
    const r = makeReminder({ type: 'once', specificTs: ts, durationMin: 90 });
    expect(eventSpan(r, ts)).toEqual({ startTs: ts, endTs: ts + 90 * 60e3, isAllDay: false, dayCount: 1 });
  });

  it('collapses a timed reminder without duration to a point', () => {
    const r = makeReminder({ type: 'once', specificTs: ts });
    expect(eventSpan(r, ts).endTs).toBe(ts);
  });

  it('normalizes all-day spans to local midnight', () => {
    const r = makeReminder({ type: 'once', specificTs: ts + 9 * 3600e3, allDay: true, durationMin: 2 * 1440 });
    const span = eventSpan(r, ts);
    expect(span.isAllDay).toBe(true);
    expect(span.dayCount).toBe(2);
    expect(span.startTs).toBe(new Date(2026, 2, 4).getTime());
    expect(span.endTs - span.startTs).toBe(2 * 86400e3);
  });
});

describe('all-day on-the-day reminder time', () => {
  it('anchors the trigger to the start date at the given time', () => {
    const d = new Date(localTsFromYmdHm('2026-03-04', '09:30')!);
    expect([d.getFullYear(), d.getMonth(), d.getDate()]).toEqual([2026, 2, 4]);
    expect([d.getHours(), d.getMinutes()]).toEqual([9, 30]);
  });

  it('keeps the reminder time on the first day of a multi-day span', () => {
    const triggerTs = localTsFromYmdHm('2026-03-04', '23:30')!;
    const r = makeReminder({ type: 'once', specificTs: triggerTs, allDay: true, durationMin: 3 * 1440 });
    const span = eventSpan(r, triggerTs);
    expect(span.dayCount).toBe(3);
    expect(span.startTs).toBe(startOfDayLocal(triggerTs));
    expect(span.endTs - span.startTs).toBe(3 * 86400e3);
  });

  it('keeps a recurring all-day reminder on each occurrence day', () => {
    const start = localTsFromYmdHm('2026-03-01', '08:00')!;
    const r = makeReminder({
      type: 'repeat',
      repUnit: 'day',
      repStep: 1,
      intraDayMode: 'single',
      intraDayTime: '08:00',
      startDate: start,
      allDay: true,
      durationMin: 2 * 1440,
    });
    expect(occurrencesForDay(r, new Date(2026, 2, 4))).toEqual([
      { startTs: localTsFromYmdHm('2026-03-04', '08:00')!, durationMin: 2 * 1440 },
    ]);
  });
});

describe('buildCalendarEvents', () => {
  const from = new Date(2026, 2, 4).getTime();
  const to = from + 86400e3;

  it('returns nothing for an empty range', () => {
    expect(buildCalendarEvents([], to, from)).toEqual([]);
  });

  it('collects events of the visible day', () => {
    const r = makeReminder({ type: 'once', specificTs: from + 10 * 3600e3, durationMin: 60 });
    const events = buildCalendarEvents([r], from, to);
    expect(events).toHaveLength(1);
    expect(events[0].startTs).toBe(from + 10 * 3600e3);
    expect(events[0].endTs).toBe(from + 11 * 3600e3);
    expect(events[0].checked).toBe(false);
  });

  it('includes events without duration as points', () => {
    const r = makeReminder({ type: 'once', specificTs: from + 10 * 3600e3 });
    const events = buildCalendarEvents([r], from, to);
    expect(events).toHaveLength(1);
    expect(events[0].endTs).toBe(events[0].startTs);
  });

  it('includes all-day events spanning several days', () => {
    const r = makeReminder({ type: 'once', specificTs: from, allDay: true, durationMin: 3 * 1440 });
    const events = buildCalendarEvents([r], from, to);
    expect(events).toHaveLength(1);
    expect(events[0].isAllDay).toBe(true);
    expect(events[0].dayCount).toBe(3);
  });

  it('includes multi-day events that started before the range', () => {
    const r = makeReminder({
      type: 'once',
      specificTs: from - 86400e3,
      allDay: true,
      durationMin: 3 * 1440,
    });
    const events = buildCalendarEvents([r], from, to);
    expect(events).toHaveLength(1);
    expect(events[0].startTs).toBe(from);
  });

  it('collects several occurrences of a daily reminder', () => {
    const r = makeReminder({
      type: 'repeat',
      repUnit: 'day',
      repStep: 1,
      intraDayMode: 'single',
      intraDayTime: '08:00',
      startDate: from - 7 * 86400e3,
      durationMin: 30,
    });
    const events = buildCalendarEvents([r], from, from + 3 * 86400e3);
    expect(events).toHaveLength(3);
  });

  it('sorts events by start time', () => {
    const later = makeReminder({ id: 'b', type: 'once', specificTs: from + 14 * 3600e3 });
    const earlier = makeReminder({ id: 'a', type: 'once', specificTs: from + 8 * 3600e3 });
    const events = buildCalendarEvents([later, earlier], from, to);
    expect(events.map((e) => e.reminder.id)).toEqual(['a', 'b']);
  });
});

describe('layoutOverlaps', () => {
  const base = new Date(2026, 2, 4).getTime();
  const mk = (id: string, startHour: number, durationMin: number, isAllDay = false): any => ({
    reminder: makeReminder({ id }),
    startTs: base + startHour * 3600e3,
    endTs: base + startHour * 3600e3 + durationMin * 60e3,
    isAllDay,
    dayCount: 1,
    checked: false,
  });

  it('assigns a single lane to non-overlapping events', () => {
    const laid = layoutOverlaps([mk('a', 9, 60), mk('b', 10, 60)]);
    expect(laid.map((l) => [l.event.reminder.id, l.lane, l.lanes])).toEqual([
      ['a', 0, 1],
      ['b', 0, 1],
    ]);
  });

  it('gives overlapping events separate lanes and a shared lane count', () => {
    const laid = layoutOverlaps([mk('a', 9, 120), mk('b', 10, 60)]);
    expect(laid.map((l) => [l.event.reminder.id, l.lane])).toEqual([
      ['a', 0],
      ['b', 1],
    ]);
    expect(laid.every((l) => l.lanes === 2)).toBe(true);
  });

  it('reuses a lane freed by an earlier event inside the same cluster', () => {
    const laid = layoutOverlaps([mk('a', 9, 120), mk('b', 9, 30), mk('c', 10, 30)]);
    expect(laid.map((l) => [l.event.reminder.id, l.lane])).toEqual([
      ['a', 0],
      ['b', 1],
      ['c', 1],
    ]);
    expect(laid.every((l) => l.lanes === 2)).toBe(true);
  });

  it('starts a new cluster after the previous one ends', () => {
    const laid = layoutOverlaps([mk('a', 9, 60), mk('b', 9, 60), mk('c', 11, 60)]);
    expect(laid.map((l) => [l.event.reminder.id, l.lane, l.lanes])).toEqual([
      ['a', 0, 2],
      ['b', 1, 2],
      ['c', 0, 1],
    ]);
  });

  it('excludes all-day events', () => {
    const laid = layoutOverlaps([mk('a', 9, 60, true), mk('b', 9, 60)]);
    expect(laid).toHaveLength(1);
    expect(laid[0].event.reminder.id).toBe('b');
  });

  it('returns an empty array for no events', () => {
    expect(layoutOverlaps([])).toEqual([]);
  });
});

describe('parseCodeBlockConfig — calendar view', () => {
  it('defaults to no view', () => {
    expect(parseCodeBlockConfig('title: Today').view).toBeUndefined();
  });

  it('parses day and multi', () => {
    expect(parseCodeBlockConfig('view: day').view).toBe('day');
    expect(parseCodeBlockConfig('view: multi').view).toBe('multi');
  });

  it('ignores unknown view values', () => {
    expect(parseCodeBlockConfig('view: week').view).toBeUndefined();
  });
});

describe('formatScheduleSummary — duration and all-day', () => {
  it('shows a time range for a once reminder with a duration', () => {
    const r = makeReminder({
      type: 'once',
      specificTs: new Date(2026, 2, 4, 9, 0).getTime(),
      durationMin: 90,
    });
    const summary = formatScheduleSummary(r, tEn);
    expect(summary.mainText).toContain('09:00');
    expect(summary.mainText).toContain('10:30');
  });

  it('ignores duration when it is zero or missing', () => {
    const zero = makeReminder({
      type: 'once',
      specificTs: new Date(2026, 2, 4, 9, 0).getTime(),
      durationMin: 0,
    });
    expect(formatScheduleSummary(zero, tEn).mainText).not.toContain('10:30');
  });

  it('labels an all-day reminder', () => {
    const r = makeReminder({
      type: 'once',
      specificTs: new Date(2026, 2, 4, 9, 0).getTime(),
      allDay: true,
    });
    const summary = formatScheduleSummary(r, tEn);
    expect(summary.mainText).toContain(tEn.allDayLabel);
    expect(summary.mainText).not.toContain('09:00');
  });

  it('shows a day counter for multi-day all-day reminders', () => {
    const r = makeReminder({
      type: 'once',
      specificTs: new Date(2026, 2, 4, 9, 0).getTime(),
      allDay: true,
      durationMin: 3 * 1440,
    });
    const summary = formatScheduleSummary(r, tEn);
    expect(summary.mainText).toContain(tEn.daysCountLabel(3));
  });

  it('shows the duration as a badge for a repeat reminder', () => {
    const r = makeReminder({
      type: 'repeat',
      repUnit: 'day',
      repStep: 1,
      intraDayMode: 'single',
      intraDayTime: '09:00',
      durationMin: 120,
    });
    const summary = formatScheduleSummary(r, tEn);
    expect(summary.endBadgeText).toBe(tEn.formatDuration(120));
  });

  it('merges duration and end-date badges for a repeat reminder', () => {
    const r = makeReminder({
      type: 'repeat',
      repUnit: 'day',
      repStep: 1,
      intraDayMode: 'single',
      intraDayTime: '09:00',
      durationMin: 60,
      endDate: new Date(2026, 11, 31).getTime(),
    });
    const summary = formatScheduleSummary(r, tEn);
    expect(summary.endBadgeText).toContain(tEn.formatDuration(60));
    expect(summary.endBadgeText).toContain(tEn.endsLabel);
  });

  it('marks an all-day repeat reminder', () => {
    const r = makeReminder({
      type: 'repeat',
      repUnit: 'day',
      repStep: 1,
      intraDayMode: 'single',
      intraDayTime: '09:00',
      allDay: true,
    });
    expect(formatScheduleSummary(r, tEn).mainText).toContain(tEn.allDayLabel);
  });

  it('does not crash with missing fields', () => {
    const r = makeReminder({ type: 'once', specificTs: null });
    expect(formatScheduleSummary(r, tEn).mainText).toBeTruthy();
  });
});

describe('mergeImportedReminders', () => {
  it('adds every incoming reminder when nothing exists', () => {
    const a = makeReminder({ id: 'a' });
    const b = makeReminder({ id: 'b' });
    const res = mergeImportedReminders([], [a, b]);
    expect(res.added).toBe(2);
    expect(res.reminders.map((r) => r.id)).toEqual(['a', 'b']);
  });

  it('skips reminders whose id already exists', () => {
    const existing = makeReminder({ id: 'a', title: 'Local' });
    const incoming = makeReminder({ id: 'a', title: 'Imported' });
    const res = mergeImportedReminders([existing], [incoming]);
    expect(res.added).toBe(0);
    expect(res.reminders).toHaveLength(1);
    expect(res.reminders[0].title).toBe('Local');
  });

  it('keeps existing order and appends new ones', () => {
    const res = mergeImportedReminders(
      [makeReminder({ id: 'a' })],
      [makeReminder({ id: 'c' }), makeReminder({ id: 'b' }), makeReminder({ id: 'a' })],
    );
    expect(res.added).toBe(2);
    expect(res.reminders.map((r) => r.id)).toEqual(['a', 'c', 'b']);
  });

  it('does not mutate the existing array', () => {
    const existing = [makeReminder({ id: 'a' })];
    mergeImportedReminders(existing, [makeReminder({ id: 'b' })]);
    expect(existing).toHaveLength(1);
  });

  it('ignores malformed entries', () => {
    const res = mergeImportedReminders([], [null as any, { id: 1 } as any, makeReminder({ id: 'ok' })]);
    expect(res.added).toBe(1);
  });

  it('does not add duplicates within the incoming batch', () => {
    const res = mergeImportedReminders([], [makeReminder({ id: 'a' }), makeReminder({ id: 'a' })]);
    expect(res.added).toBe(1);
  });
});

describe('parseLegacySettings', () => {
  it('parses a legacy settings payload with reminders', () => {
    const raw = JSON.stringify({ reminders: [{ id: '1', type: 'specific', specificTs: 1000 }], language: 'ru' });
    const parsed = parseLegacySettings(raw);
    expect(parsed?.reminders).toHaveLength(1);
    expect(parsed?.language).toBe('ru');
  });

  it('returns null for null, invalid JSON, arrays and payloads without reminders', () => {
    expect(parseLegacySettings(null)).toBeNull();
    expect(parseLegacySettings('not json')).toBeNull();
    expect(parseLegacySettings('[]')).toBeNull();
    expect(parseLegacySettings(JSON.stringify({ language: 'en' }))).toBeNull();
  });

  it('accepts an empty reminders array', () => {
    expect(parseLegacySettings(JSON.stringify({ reminders: [] }))).toEqual({ reminders: [] });
  });
});

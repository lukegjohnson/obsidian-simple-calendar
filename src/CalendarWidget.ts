import type SimpleReminderPlugin from './main';
import { AddReminderModal } from './AddReminderModal';
import { CalendarModal } from './CalendarModal';
import { ReminderViewModal } from './ReminderViewModal';
import { CalendarViewMode, DEFAULT_EMOJI } from './types';
import { Strings } from './i18n';
import {
  CalendarEvent,
  DAY_MS,
  MINUTE_MS,
  addDaysLocal,
  buildCalendarEvents,
  layoutOverlaps,
  mondayOf,
  startOfDayLocal,
} from './utils';

export interface CalendarWidgetOptions {
  containerEl: HTMLElement;
  plugin: SimpleReminderPlugin;
  initialView?: CalendarViewMode;
  initialDate?: Date;
  title?: string;
  showHeader?: boolean;
  isEmbedded?: boolean;
}

const MIN_BLOCK_PX = 20;
const GUTTER_PX = 46;
const BAND_VISIBLE = 6;

function clamp(value: number, min: number, max: number): number {
  if (isNaN(value)) return min;
  return Math.min(max, Math.max(min, value));
}

function pad2(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

export class CalendarWidget {
  private containerEl: HTMLElement;
  private plugin: SimpleReminderPlugin;
  private view: CalendarViewMode;
  private cursor: Date;
  private title?: string;
  private showHeader: boolean;
  private isEmbedded: boolean;
  private bandExpanded = false;

  constructor(options: CalendarWidgetOptions) {
    this.containerEl = options.containerEl;
    this.plugin = options.plugin;
    this.view = options.initialView === 'multi' ? 'multi' : 'day';
    this.cursor = this.normalize(options.initialDate ?? new Date());
    this.title = options.title;
    this.showHeader = options.showHeader ?? true;
    this.isEmbedded = options.isEmbedded ?? false;
  }

  private normalize(d: Date): Date {
    const r = new Date(d);
    r.setHours(0, 0, 0, 0);
    return r;
  }

  getView(): CalendarViewMode {
    return this.view;
  }

  toggleView(): void {
    this.setView(this.view === 'day' ? 'multi' : 'day');
  }

  setView(view: CalendarViewMode): void {
    this.view = view;
    this.bandExpanded = false;
    this.render();
  }

  private days(): Date[] {
    if (this.view === 'day') return [this.cursor];
    const count = clamp(this.plugin.settings.calendarWeekDays, 3, 7);
    const start = mondayOf(this.cursor);
    return Array.from({ length: count }, (_, i) => this.normalize(new Date(addDaysLocal(start.getTime(), i))));
  }

  render(): void {
    const t = this.plugin.t;
    const root = this.containerEl;
    root.empty();
    root.addClass('sr-calw');
    if (this.isEmbedded) root.addClass('sr-embedded');

    const days = this.days();
    const rangeFrom = startOfDayLocal(days[0].getTime());
    const rangeTo = startOfDayLocal(days[days.length - 1].getTime()) + DAY_MS;
    const events = buildCalendarEvents(this.plugin.allReminders, rangeFrom, rangeTo);
    const allDay = events.filter((e) => e.isAllDay);
    const timed = events.filter((e) => !e.isAllDay);

    if (this.showHeader) {
      this.renderHeader(root, t, days, rangeFrom, rangeTo);
    }
    if (events.length === 0) {
      const empty = root.createDiv('sr-calw-empty');
      empty.createDiv({ cls: 'sr-calw-empty-icon', text: '📅' });
      empty.createDiv({ cls: 'sr-calw-empty-text', text: t.noReminders });
      return;
    }
    this.renderBand(root, t, allDay, days, rangeFrom, rangeTo);
    this.renderGrid(root, t, days, timed, rangeFrom, rangeTo);
  }

  private renderHeader(root: HTMLElement, t: Strings, days: Date[], rangeFrom: number, rangeTo: number): void {
    const header = root.createDiv('sr-calw-header');

    const toggle = header.createDiv('sr-calw-switch');
    (['day', 'multi'] as CalendarViewMode[]).forEach((mode) => {
      const btn = toggle.createEl('button', {
        cls: 'sr-calw-switch-btn' + (this.view === mode ? ' sr-calw-switch-btn--active' : ''),
        text: mode === 'day' ? t.calViewDay : t.calViewMulti,
        type: 'button',
      });
      btn.addEventListener('click', () => {
        if (this.view !== mode) this.setView(mode);
      });
    });

    const nav = header.createDiv('sr-calw-nav');
    const prev = nav.createEl('button', { cls: 'sr-calw-nav-btn', text: '◀', type: 'button' });
    prev.setAttribute('aria-label', t.calPrevAria);
    prev.addEventListener('click', () => this.shift(-1));

    const today = nav.createEl('button', { cls: 'sr-calw-nav-btn sr-calw-today', text: t.calTodayBtn, type: 'button' });
    today.addEventListener('click', () => {
      this.cursor = this.normalize(new Date());
      this.bandExpanded = false;
      this.render();
    });

    const next = nav.createEl('button', { cls: 'sr-calw-nav-btn', text: '▶', type: 'button' });
    next.setAttribute('aria-label', t.calNextAria);
    next.addEventListener('click', () => this.shift(1));

    const label = header.createEl('button', {
      cls: 'sr-calw-label',
      text: this.rangeLabel(t, days, rangeFrom, rangeTo),
      type: 'button',
    });
    label.addEventListener('click', () => new CalendarModal(this.plugin.app, this.plugin).open());

    const add = header.createEl('button', { cls: 'sr-calw-add', text: '➕', type: 'button' });
    add.setAttribute('aria-label', t.addBtn);
    add.addEventListener('click', () => this.openAdd(this.prefillDate(days[0])));
  }

  private shift(dir: number): void {
    const step = this.view === 'day' ? 1 : clamp(this.plugin.settings.calendarWeekDays, 3, 7);
    this.cursor = this.normalize(new Date(addDaysLocal(this.cursor.getTime(), dir * step)));
    this.bandExpanded = false;
    this.render();
  }

  private rangeLabel(t: Strings, days: Date[], rangeFrom: number, rangeTo: number): string {
    if (this.view === 'day') {
      const label = days[0].toLocaleDateString(undefined, {
        weekday: 'short',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      });
      return t.calDayTitle(label);
    }
    const first = new Date(rangeFrom).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
    const last = new Date(rangeTo - 1).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
    return t.calRangeTitle(first, last);
  }

  private prefillDate(day: Date): Date {
    const now = new Date();
    const d = this.normalize(day);
    if (d.getTime() === startOfDayLocal(now.getTime())) {
      d.setHours(now.getHours(), now.getMinutes(), 0, 0);
    } else {
      d.setHours(9, 0, 0, 0);
    }
    return d;
  }

  private openAdd(date: Date, allDay = false): void {
    new AddReminderModal(
      this.plugin.app,
      this.plugin,
      () => {
        this.render();
        this.plugin.refreshView();
        void this.plugin.checkReminders();
      },
      null,
      date,
      allDay,
    ).open();
  }

  private renderBand(
    root: HTMLElement,
    t: Strings,
    events: CalendarEvent[],
    days: Date[],
    rangeFrom: number,
    rangeTo: number,
  ): void {
    const band = root.createDiv('sr-calw-allday');
    band.createDiv({ cls: 'sr-calw-allday-label', text: t.allDayLabel });

    if (events.length === 0) return;

    const list = band.createDiv('sr-calw-allday-list');
    list.addEventListener('click', (e) => {
      if ((e.target as HTMLElement).closest('.sr-calw-allday-chip')) return;
      this.openAdd(this.prefillDate(days[0]), true);
    });
    if (this.view === 'multi') {
      list.style.gridTemplateColumns = `repeat(${days.length}, minmax(72px, 1fr))`;
    }

    const visible = this.bandExpanded ? events : events.slice(0, BAND_VISIBLE);
    const hidden = events.length - visible.length;

    for (const ev of visible) {
      const chip = list.createDiv('sr-calw-allday-chip' + (ev.checked ? ' sr-calw-allday-chip--done' : ''));
      chip.appendChild(this.renderCheckButton(ev));
      chip.createSpan({ cls: 'sr-calw-chip-emoji', text: ev.reminder.emoji || DEFAULT_EMOJI });
      chip.createSpan({ cls: 'sr-calw-chip-text', text: ev.reminder.title });
      if (this.view === 'multi' && ev.dayCount > 1) {
        const from = Math.max(ev.startTs, rangeFrom);
        const to = Math.min(ev.endTs, rangeTo);
        const spanDays = Math.max(1, Math.round((to - from) / DAY_MS));
        chip.style.gridColumn = `span ${Math.min(spanDays, days.length)}`;
      }
      chip.addEventListener('click', () => {
        new ReminderViewModal(this.plugin.app, ev.reminder, t).open();
      });
    }

    if (hidden > 0 && !this.bandExpanded) {
      const more = list.createDiv({ cls: 'sr-calw-allday-more', text: t.calMoreLabel(hidden) });
      more.addEventListener('click', () => {
        this.bandExpanded = true;
        this.render();
      });
    }
  }

  private renderGrid(
    root: HTMLElement,
    t: Strings,
    days: Date[],
    events: CalendarEvent[],
    rangeFrom: number,
    rangeTo: number,
  ): void {
    const settings = this.plugin.settings;
    const startHour = clamp(settings.calendarDayStartHour, 0, 23);
    let endHour = clamp(settings.calendarDayEndHour, 1, 24);
    if (endHour <= startHour) endHour = Math.min(24, startHour + 1);
    const rowMinutes = [15, 30, 60].includes(settings.calendarRowMinutes) ? settings.calendarRowMinutes : 30;
    const rows = endHour - startHour;
    const gridHeight = rows * rowMinutes;
    const windowStart = startHour * 60 * MINUTE_MS;
    const windowEnd = endHour * 60 * MINUTE_MS;

    const scroll = root.createDiv('sr-calw-scroll' + (this.view === 'multi' ? ' sr-calw-scroll--multi' : ''));
    if (this.view === 'multi') {
      this.renderDayHeaders(scroll, t, days);
    }
    const grid = scroll.createDiv('sr-calw-grid');
    grid.style.height = `${gridHeight}px`;

    for (let h = startHour; h < endHour; h++) {
      const row = grid.createDiv('sr-calw-row');
      row.style.height = `${rowMinutes}px`;
      row.createSpan({ cls: 'sr-calw-hour', text: `${pad2(h)}:00` });
    }

    const cols = grid.createDiv('sr-calw-cols');
    cols.style.gridTemplateColumns = `repeat(${days.length}, minmax(${this.view === 'multi' ? 72 : 0}px, 1fr))`;
    cols.style.marginLeft = `${GUTTER_PX}px`;
    if (this.view === 'multi') {
      cols.style.minWidth = `calc(${days.length} * 72px + ${GUTTER_PX}px)`;
    }

    days.forEach((day) => {
      const dayStart = startOfDayLocal(day.getTime());
      const col = cols.createDiv('sr-calw-col');
      col.addEventListener('click', (e) => {
        const target = e.target as HTMLElement;
        if (target.closest('.sr-calw-event')) return;
        const rect = col.getBoundingClientRect();
        const offsetMin = ((e.clientY - rect.top) / rowMinutes) * 60;
        const snapped = Math.round(offsetMin / 15) * 15;
        const ts = dayStart + windowStart + snapped * MINUTE_MS;
        this.openAdd(new Date(ts));
      });
      this.renderDayColumn(col, dayStart, events, windowStart, windowEnd, rowMinutes, t);
    });

    this.renderNowLine(grid, days, rangeFrom, rangeTo, startHour, windowStart, rowMinutes);
    this.scrollToNow(scroll, days, windowStart, rowMinutes);
  }

  private renderDayHeaders(root: HTMLElement, t: Strings, days: Date[]): void {
    const headers = root.createDiv('sr-calw-days');
    const spacer = headers.createDiv('sr-calw-days-spacer');
    spacer.style.width = `${GUTTER_PX}px`;
    const wrap = headers.createDiv('sr-calw-days-wrap');
    wrap.style.gridTemplateColumns = `repeat(${days.length}, minmax(72px, 1fr))`;
    wrap.style.marginLeft = `${GUTTER_PX}px`;

    const today = startOfDayLocal(Date.now());
    for (const day of days) {
      const cell = wrap.createDiv('sr-calw-day-cell');
      if (startOfDayLocal(day.getTime()) === today) cell.addClass('sr-calw-day-cell--today');
      const dow = day.toLocaleDateString(undefined, { weekday: 'short' });
      cell.createSpan({ cls: 'sr-calw-day-dow', text: dow });
      cell.createSpan({ cls: 'sr-calw-day-num', text: String(day.getDate()) });
      cell.addEventListener('click', () => {
        this.cursor = this.normalize(day);
        this.setView('day');
      });
      cell.setAttribute('aria-label', t.calDayTitle(dow));
    }
  }

  private renderDayColumn(
    col: HTMLElement,
    dayStart: number,
    events: CalendarEvent[],
    windowStart: number,
    windowEnd: number,
    rowMinutes: number,
    t: Strings,
  ): void {
    const dayEvents = events.filter((e) => !e.isAllDay && e.startTs < dayStart + DAY_MS && e.endTs > dayStart);
    if (dayEvents.length === 0) return;

    const segments = dayEvents
      .map((ev) => ({
        event: ev,
        startTs: Math.max(ev.startTs, dayStart + windowStart),
        endTs: Math.min(ev.endTs, dayStart + windowEnd),
      }))
      .filter((seg) => seg.endTs > seg.startTs || seg.startTs === seg.endTs);

    const laidOut = layoutOverlaps(
      segments.map((seg) => ({
        reminder: seg.event.reminder,
        startTs: seg.startTs,
        endTs: Math.max(seg.endTs, seg.startTs),
        isAllDay: false,
        dayCount: 1,
        checked: seg.event.checked,
      })),
    );

    for (const item of laidOut) {
      const ev = item.event;
      const offsetMin = (ev.startTs - dayStart - windowStart) / MINUTE_MS;
      if (offsetMin < 0) continue;
      const durationMin = Math.max(0, (ev.endTs - ev.startTs) / MINUTE_MS);
      const height = Math.max(MIN_BLOCK_PX, (durationMin / 60) * rowMinutes);
      const top = (offsetMin / 60) * rowMinutes;

      const block = col.createDiv('sr-calw-event' + (ev.checked ? ' sr-calw-event--done' : ''));
      block.style.top = `${top}px`;
      block.style.height = `${height}px`;
      const laneWidth = 100 / Math.max(1, item.lanes);
      block.style.left = `${item.lane * laneWidth}%`;
      block.style.width = `calc(${laneWidth}% - 4px)`;
      block.setAttribute('aria-label', ev.reminder.title);

      block.appendChild(this.renderCheckButton(ev));
      block.createSpan({ cls: 'sr-calw-event-emoji', text: ev.reminder.emoji || DEFAULT_EMOJI });
      const text = block.createDiv('sr-calw-event-text');
      text.createDiv({ cls: 'sr-calw-event-title', text: ev.reminder.title });
      if (durationMin > 0) {
        text.createDiv({
          cls: 'sr-calw-event-time',
          text: `${new Date(ev.startTs).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}–${new Date(
            ev.startTs + durationMin * MINUTE_MS,
          ).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}`,
        });
      }

      block.addEventListener('click', (e) => {
        e.stopPropagation();
        new ReminderViewModal(this.plugin.app, ev.reminder, t).open();
      });
    }
  }

  private renderCheckButton(ev: CalendarEvent): HTMLElement {
    const t = this.plugin.t;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'sr-calw-check' + (ev.checked ? ' sr-calw-check--on' : '');
    btn.setAttribute('aria-label', ev.checked ? t.calUndoneAria : t.calDoneAria);
    btn.textContent = ev.checked ? '✓' : '';
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.plugin.api.setChecked(ev.reminder.id, !ev.checked);
    });
    return btn;
  }

  private renderNowLine(
    grid: HTMLElement,
    days: Date[],
    rangeFrom: number,
    rangeTo: number,
    startHour: number,
    windowStart: number,
    rowMinutes: number,
  ): void {
    const now = Date.now();
    if (now < rangeFrom || now >= rangeTo) return;
    const dayStart = startOfDayLocal(now);
    if (dayStart < rangeFrom || dayStart >= rangeTo) return;
    if (!days.some((d) => startOfDayLocal(d.getTime()) === dayStart)) return;

    const offsetMin = (now - dayStart - windowStart) / MINUTE_MS;
    if (offsetMin < 0) return;
    const totalMin = (24 - startHour) * 60;
    if (offsetMin > totalMin) return;

    const line = grid.createDiv('sr-calw-now');
    line.style.top = `${(offsetMin / 60) * rowMinutes}px`;
  }

  private scrollToNow(scroll: HTMLElement, days: Date[], windowStart: number, rowMinutes: number): void {
    if (!this.plugin.settings.calendarAutoScrollNow) return;
    const now = Date.now();
    const dayStart = startOfDayLocal(now);
    if (!days.some((d) => startOfDayLocal(d.getTime()) === dayStart)) return;
    const offsetMin = (now - dayStart - windowStart) / MINUTE_MS;
    if (offsetMin < 0) return;
    const top = (offsetMin / 60) * rowMinutes;
    scroll.scrollTop = Math.max(0, top - scroll.clientHeight / 3);
  }
}

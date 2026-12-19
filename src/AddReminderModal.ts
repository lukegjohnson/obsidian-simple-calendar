import { App, Modal, Notice } from 'obsidian';
import type SimpleCalendarPlugin from './main';
import { RepeatUnit, Reminder, RemindBeforeUnit, DEFAULT_EMOJI } from './types';
import { EMOJIS } from './emojis';
import {
  generateId,
  calcNextTrigger,
  calcRemindBeforeTriggers,
  remindBeforeToMs,
  isWikiLink,
  isExternalUrl,
  calcDurationMinFromDateTime,
  calcRepeatDurationMin,
  calcRepeatEndOffset,
  calcAllDayDurationMin,
  calendarDayCount,
  localTsFromYmdHm,
  parseHHMM,
} from './utils';
import { Strings } from './i18n';

type ReminderMode = 'once' | 'repeat';
type BoolFormDataKey = 'useStart' | 'useEnd' | 'isIntraDay' | 'useDescription' | 'useUrl' | 'useNagMode';

const MAX_END_OFFSET_DAYS = 6;
const MAX_ALL_DAY_DURATION = 7;

interface RemindBeforeFormItem {
  value: number;
  unit: RemindBeforeUnit;
}

export interface FormUrlItem {
  type: 'note' | 'external';
  url: string;
}

interface FormData {
  title: string;
  useDescription: boolean;
  description: string;
  useUrl: boolean;
  urls: FormUrlItem[];
  mode: ReminderMode;
  specificDate: string;
  onceEndDate: string;
  useNagMode: boolean;
  nagIntervalMin: number;

  repUnit: RepeatUnit;
  repStep: number;
  repDaysOfWeek: boolean[];
  repDayOfMonth: number;
  repMonth: number;

  useStart: boolean;
  startDate: string;
  useEnd: boolean;
  endDate: string;

  isIntraDay: boolean;
  intraTime: string;
  repEndTime: string;
  useRepEndTime: boolean;
  repEndOffsetDays: number;
  intraStepMin: number;
  timeFrom: string;
  timeTo: string;

  allDay: boolean;
  allDayStartDate: string;
  allDayTime: string;
  allDayEndDate: string;
  allDayDurationDays: number;

  emoji: string;
  remindBeforeEnabled: boolean;
  remindBeforeList: RemindBeforeFormItem[];
}

function tsToLocal(ts: number): string {
  const d = new Date(ts);
  const pad = (n: number): string => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function tsToDateLocal(ts: number): string {
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function addDaysToYmd(ymd: string, days: number): string {
  const parts = ymd.split('-').map(Number);
  if (parts.length !== 3 || parts.some(isNaN)) return ymd;
  const d = new Date(parts[0], parts[1] - 1, parts[2] + days);
  return tsToDateLocal(d.getTime());
}

function allDayReferenceYmd(r: Reminder): string {
  const base = r.specificTs ?? r.startDate ?? Date.now();
  return tsToDateLocal(base);
}

function durationToHHMM(startHHMM: string, durationMin: number): string {
  const total = (parseHHMM(startHHMM) + durationMin) % 1440;
  const h = Math.floor(total / 60);
  const m = total % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function hhmmOfTs(ts: number): string {
  return tsToLocal(ts).slice(11, 16);
}

function reminderToFD(r: Reminder): FormData {
  const isRepeat = r.type === 'repeat';
  const rb = [...r.remindBefore]
    .filter((e) => e.value > 0)
    .sort((a, b) => remindBeforeToMs(b.value, b.unit) - remindBeforeToMs(a.value, a.unit));

  const rawUrls: string[] = (r.urls && r.urls.length > 0 ? r.urls : r.url ? [r.url] : [])
    .map((u) => u.trim())
    .filter(Boolean);
  const urlsList: FormUrlItem[] = rawUrls.map((u) => ({
    type: isWikiLink(u) ? 'note' : 'external',
    url: u,
  }));
  const useUrl = urlsList.length > 0;
  if (urlsList.length === 0) {
    urlsList.push({ type: 'external', url: '' });
  }

  const durationMin = r.durationMin && r.durationMin > 0 ? r.durationMin : null;
  const dayCount = calendarDayCount(r);
  const repeatStart = r.intraDayTime || '09:00';

  return {
    title: r.title,
    useDescription: !!r.description,
    description: r.description || '',
    useUrl,
    urls: urlsList,
    mode: isRepeat ? 'repeat' : 'once',
    specificDate: !isRepeat && r.specificTs && !r.allDay ? tsToLocal(r.specificTs) : '',
    onceEndDate:
      !isRepeat && !r.allDay && durationMin != null && r.specificTs != null
        ? tsToLocal(r.specificTs + durationMin * 60_000)
        : '',
    useNagMode: r.nagMode ?? false,
    nagIntervalMin: r.nagIntervalMin ?? 15,
    repUnit: r.repUnit || 'day',
    repStep: r.repStep || 1,
    repDaysOfWeek: Array.from({ length: 7 }, (_, i) =>
      Array.isArray(r.repDaysOfWeek) ? r.repDaysOfWeek.includes(i) : false,
    ),
    repDayOfMonth: r.repDayOfMonth || 1,
    repMonth: r.repMonth || 0,
    useStart: !!r.startDate,
    startDate: r.startDate ? tsToDateLocal(r.startDate) : '',
    useEnd: !!r.endDate,
    endDate: r.endDate ? tsToDateLocal(r.endDate) : '',
    isIntraDay: r.intraDayMode === 'interval',
    intraTime: repeatStart,
    repEndTime: !isRepeat || r.allDay || durationMin == null ? '' : durationToHHMM(repeatStart, durationMin % 1440),
    useRepEndTime: durationMin != null,
    repEndOffsetDays: !isRepeat || r.allDay ? 0 : calcRepeatEndOffset(repeatStart, durationMin),
    intraStepMin: r.intraDayStepMin || 30,
    timeFrom: r.timeWindowStart || '09:00',
    timeTo: r.timeWindowEnd || '18:00',
    allDay: !!r.allDay,
    allDayStartDate: allDayReferenceYmd(r),
    allDayTime: isRepeat ? repeatStart : r.specificTs != null ? hhmmOfTs(r.specificTs) : '09:00',
    allDayEndDate: isRepeat ? '' : addDaysToYmd(allDayReferenceYmd(r), dayCount - 1),
    allDayDurationDays: Math.min(MAX_ALL_DAY_DURATION, Math.max(1, dayCount)),
    emoji: r.emoji || DEFAULT_EMOJI,
    remindBeforeEnabled: rb.length > 0,
    remindBeforeList:
      rb.length > 0 ? rb.map((e) => ({ value: e.value, unit: e.unit })) : [{ value: 30, unit: 'minute' }],
  };
}

function defaultFD(initialDate?: Date, initialAllDay = false): FormData {
  let specificDate = '';
  let startDate = '';
  let useStart = false;
  const todayYmd = tsToDateLocal(Date.now());

  if (initialDate) {
    specificDate = tsToLocal(initialDate.getTime());
    startDate = tsToDateLocal(initialDate.getTime());
    useStart = true;
  }

  return {
    title: '',
    useDescription: false,
    description: '',
    useUrl: false,
    urls: [{ type: 'external', url: '' }],
    mode: 'once',
    specificDate,
    onceEndDate: '',
    useNagMode: false,
    nagIntervalMin: 15,
    repUnit: 'day',
    repStep: 1,
    repDaysOfWeek: [false, false, false, false, false, false, false],
    repDayOfMonth: initialDate ? initialDate.getDate() : 1,
    repMonth: initialDate ? initialDate.getMonth() : 0,
    useStart,
    startDate,
    useEnd: false,
    endDate: '',
    isIntraDay: false,
    intraTime: initialDate ? tsToLocal(initialDate.getTime()).slice(11, 16) : '09:00',
    repEndTime: '',
    useRepEndTime: false,
    repEndOffsetDays: 0,
    intraStepMin: 30,
    timeFrom: '09:00',
    timeTo: '18:00',
    allDay: initialAllDay,
    allDayStartDate: startDate || todayYmd,
    allDayTime: initialDate ? tsToLocal(initialDate.getTime()).slice(11, 16) : '09:00',
    allDayEndDate: '',
    allDayDurationDays: 1,
    emoji: DEFAULT_EMOJI,
    remindBeforeEnabled: false,
    remindBeforeList: [{ value: 30, unit: 'minute' }],
  };
}

export class AddReminderModal extends Modal {
  private plugin: SimpleCalendarPlugin;
  private onSave: () => void;
  private existing: Reminder | null;
  private fd: FormData;
  private bodyEl!: HTMLElement;
  private advContentEl: HTMLElement | null = null;
  private advBuilder: ((c: HTMLElement) => void) | null = null;
  private closeEmojiPopoverOnOutside: ((evt: MouseEvent) => void) | null = null;

  constructor(
    app: App,
    plugin: SimpleCalendarPlugin,
    onSave: () => void,
    existing?: Reminder | null,
    initialDate?: Date,
    initialAllDay = false,
  ) {
    super(app);
    this.plugin = plugin;
    this.onSave = onSave;
    this.existing = existing ?? null;
    this.fd = existing ? reminderToFD(existing) : defaultFD(initialDate, initialAllDay);
  }

  onOpen(): void {
    const { contentEl } = this;
    contentEl.addClass('sr-modal');
    const t = this.plugin.t,
      isEdit = this.existing !== null;
    const hdr = contentEl.createDiv('sr-modal-header');
    hdr.createSpan({ cls: 'sr-modal-icon', text: isEdit ? '✏️' : '➕' });
    hdr.createEl('h3', { cls: 'sr-modal-title', text: isEdit ? t.modalEditTitle : t.modalTitle });
    this.buildForm(contentEl.createDiv('sr-modal-form'), t, isEdit);
  }

  onClose(): void {
    if (this.closeEmojiPopoverOnOutside) {
      document.removeEventListener('click', this.closeEmojiPopoverOnOutside);
      this.closeEmojiPopoverOnOutside = null;
    }
    this.contentEl.empty();
  }

  private buildForm(form: HTMLElement, t: Strings, isEdit: boolean): void {
    const g1 = form.createDiv('sr-field-group');
    g1.createEl('label', { cls: 'sr-label', text: t.fieldName });
    const ti = g1.createEl('input', { cls: 'sr-input', type: 'text', placeholder: t.fieldNamePlaceholder });
    ti.value = this.fd.title;
    ti.addEventListener('input', (e) => {
      this.fd.title = (e.target as HTMLInputElement).value;
    });
    ti.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') this.submit(isEdit);
    });
    window.setTimeout(() => ti.focus(), 50);

    this.addToggle(form, t.descriptionLabel, 'useDescription', (c) => {
      const ta = c.createEl('textarea', { cls: 'sr-input sr-textarea', placeholder: t.descriptionPlaceholder });
      ta.value = this.fd.description;
      ta.addEventListener('input', (e) => {
        this.fd.description = (e.target as HTMLTextAreaElement).value;
      });
    });

    this.addToggle(form, t.urlLabel, 'useUrl', (c) => {
      this.buildUrlsSection(c);
    });

    const g2 = form.createDiv('sr-field-group');
    g2.createEl('label', { cls: 'sr-label', text: t.sectionType });
    const typeRow = g2.createDiv('sr-type-row');
    const modes: [ReminderMode, string][] = [
      ['once', t.typeOnce],
      ['repeat', t.typeRepeat],
    ];

    modes.forEach(([mode, label], idx) => {
      const lbl = typeRow.createEl('label', {
        cls: 'sr-type-btn' + (this.fd.mode === mode ? ' sr-type-btn--active' : ''),
      });
      const radio = lbl.createEl('input', { type: 'radio' });
      radio.name = 'sr-mode';
      radio.value = mode;
      radio.checked = this.fd.mode === mode;
      lbl.createSpan({ text: label });
      radio.addEventListener('change', () => {
        this.fd.mode = mode;
        typeRow
          .querySelectorAll<HTMLElement>('.sr-type-btn')
          .forEach((el, i) => el.classList.toggle('sr-type-btn--active', i === idx));
        this.buildBody(t);
      });
    });

    this.bodyEl = form.createDiv('sr-modal-body');
    this.buildBody(t);

    const btnRow = form.createDiv('sr-btn-row');
    btnRow
      .createEl('button', { cls: 'sr-save-btn', text: isEdit ? t.updateBtn : t.saveBtn })
      .addEventListener('click', () => this.submit(isEdit));
  }

  private buildBody(t: Strings): void {
    this.bodyEl.empty();
    if (this.fd.mode === 'once') this.buildOnceBody(this.bodyEl, t);
    else this.buildRepeatBody(this.bodyEl, t);
  }

  private buildOnceBody(body: HTMLElement, t: Strings): void {
    const g = body.createDiv('sr-field-group');
    g.createEl('label', { cls: 'sr-label', text: t.fieldDateTime });
    const holder = g.createDiv('sr-timing-holder');
    this.addAllDayCheck(g, t, () => this.renderOnceTiming(holder, t));
    this.renderOnceTiming(holder, t);

    this.addNagToggle(body, t, t.hintNagMode);

    this.buildEmojiField(body, t);
    this.buildRemindBeforeField(body, t);
  }

  private renderOnceTiming(holder: HTMLElement, t: Strings): void {
    holder.empty();
    if (this.fd.allDay) {
      this.buildAllDayFields(holder, t, false);
      return;
    }

    const gS = holder.createDiv('sr-field-group');
    gS.createEl('label', { cls: 'sr-label', text: t.fieldStartDateTime });
    const inS = gS.createEl('input', { cls: 'sr-input', type: 'datetime-local' });
    if (this.fd.specificDate) inS.value = this.fd.specificDate;
    inS.addEventListener('change', (e) => {
      this.fd.specificDate = (e.target as HTMLInputElement).value;
      updateHint();
    });

    const gE = holder.createDiv('sr-field-group');
    gE.createEl('label', { cls: 'sr-label', text: t.fieldEndDateTime });
    const inE = gE.createEl('input', { cls: 'sr-input', type: 'datetime-local' });
    if (this.fd.onceEndDate) inE.value = this.fd.onceEndDate;
    const hint = gE.createSpan({ cls: 'sr-hint', text: t.hintEndDateTime });

    const updateHint = (): void => {
      if (!this.fd.onceEndDate || !this.fd.specificDate) {
        hint.setText(t.hintEndDateTime);
        return;
      }
      const durationMin = calcDurationMinFromDateTime(this.fd.specificDate, this.fd.onceEndDate);
      hint.setText(durationMin >= 1 ? t.formatDuration(durationMin) : t.errEndBeforeStart);
    };
    inE.addEventListener('change', (e) => {
      this.fd.onceEndDate = (e.target as HTMLInputElement).value;
      updateHint();
    });
    updateHint();
  }

  private buildRepeatBody(body: HTMLElement, t: Strings): void {
    const card = body.createDiv('sr-cal-card');

    const ug = card.createDiv('sr-field-group');
    ug.createEl('label', { cls: 'sr-label', text: t.periodicEvery });
    const unitRow = ug.createDiv('sr-cal-unit-row');
    const dynArea = card.createDiv('sr-cal-dynamic');

    const units: RepeatUnit[] = ['day', 'week', 'month', 'year'];
    units.forEach((unit, idx) => {
      const btn = unitRow.createEl('button', {
        cls: 'sr-unit-btn' + (this.fd.repUnit === unit ? ' sr-unit-btn--active' : ''),
        text: t.periodicUnitShort[idx],
        type: 'button',
      });
      btn.addEventListener('click', () => {
        this.fd.repUnit = unit;
        unitRow
          .querySelectorAll<HTMLElement>('.sr-unit-btn')
          .forEach((el, i) => el.classList.toggle('sr-unit-btn--active', i === idx));
        this.buildRepeatDynamic(dynArea, t);
      });
    });

    this.buildRepeatDynamic(dynArea, t);

    const timing = body.createDiv('sr-field-group');
    timing.createEl('label', { cls: 'sr-label', text: t.sectionTiming });
    const holder = timing.createDiv('sr-timing-holder');
    this.addAllDayCheck(timing, t, () => {
      this.renderRepeatTiming(holder, t);
      this.refreshAdvanced();
    });
    this.renderRepeatTiming(holder, t);

    this.addNagToggle(body, t, t.hintNagModeRepeat);

    const advWrap = body.createDiv('sr-adv-wrap');
    this.addAdvToggle(advWrap, t.advSettings, (content) => {
      this.buildAdvSettings(content, t);
    });

    this.buildEmojiField(body, t);
    this.buildRemindBeforeField(body, t);
  }

  private renderRepeatTiming(holder: HTMLElement, t: Strings): void {
    holder.empty();
    if (this.fd.allDay) {
      this.buildAllDayFields(holder, t, true);
      return;
    }

    const gS = holder.createDiv('sr-field-group');
    gS.createEl('label', { cls: 'sr-label', text: t.fieldStartTime });
    const inS = gS.createEl('input', { cls: 'sr-input sr-input--time', type: 'time' });
    inS.value = this.fd.intraTime;
    inS.addEventListener('change', (e) => {
      this.fd.intraTime = (e.target as HTMLInputElement).value;
      updateHint();
    });

    const gE = holder.createDiv('sr-field-group');
    gE.createEl('label', { cls: 'sr-label', text: t.fieldEndTime });
    const row = gE.createDiv('sr-end-row');

    const inE = row.createEl('input', { cls: 'sr-input sr-input--time', type: 'time' });
    if (this.fd.repEndTime) inE.value = this.fd.repEndTime;

    const sel = row.createEl('select', { cls: 'sr-select sr-end-offset' });
    for (let n = 0; n <= MAX_END_OFFSET_DAYS; n++) {
      const opt = sel.createEl('option', { text: t.dayOffsetLabel(n) });
      opt.value = String(n);
      if (n === this.fd.repEndOffsetDays) opt.selected = true;
    }

    const hint = gE.createSpan({ cls: 'sr-hint sr-event-span-hint' });

    const updateHint = (): void => {
      if (!this.fd.repEndTime) {
        hint.setText('');
        return;
      }
      const durationMin = calcRepeatDurationMin(this.fd.intraTime, this.fd.repEndTime, this.fd.repEndOffsetDays);
      hint.setText(
        durationMin >= 1
          ? t.durationHint(this.fd.intraTime, this.fd.repEndTime, this.fd.repEndOffsetDays)
          : t.errEndBeforeStart,
      );
    };

    inE.addEventListener('change', (e) => {
      const val = (e.target as HTMLInputElement).value;
      this.fd.repEndTime = val;
      this.fd.useRepEndTime = !!val;
      updateHint();
    });
    sel.addEventListener('change', (e) => {
      this.fd.repEndOffsetDays = parseInt((e.target as HTMLSelectElement).value, 10) || 0;
      updateHint();
    });
    updateHint();
  }

  private buildAllDayFields(parent: HTMLElement, t: Strings, isRepeat: boolean): void {
    const row = parent.createDiv('sr-time-row');
    let endInput: HTMLInputElement | null = null;

    const gS = row.createDiv('sr-field-group');
    gS.createEl('label', { cls: 'sr-label', text: t.fieldAllDayStart });
    const inS = gS.createEl('input', { cls: 'sr-input sr-input--time', type: 'date' });
    inS.value = this.fd.allDayStartDate;
    inS.addEventListener('change', (e) => {
      this.fd.allDayStartDate = (e.target as HTMLInputElement).value;
      if (endInput) endInput.min = this.fd.allDayStartDate;
    });

    const gT = row.createDiv('sr-field-group');
    gT.createEl('label', { cls: 'sr-label', text: t.fieldAllDayReminderTime });
    const inT = gT.createEl('input', { cls: 'sr-input sr-input--time', type: 'time' });
    inT.value = this.fd.allDayTime;
    inT.addEventListener('change', (e) => {
      this.fd.allDayTime = (e.target as HTMLInputElement).value;
    });
    gT.createSpan({ cls: 'sr-hint', text: t.hintAllDayReminderTime });

    const gE = parent.createDiv('sr-field-group');
    gE.createEl('label', { cls: 'sr-label', text: isRepeat ? t.fieldAllDayDuration : t.fieldAllDayEnd });
    if (isRepeat) {
      const sel = gE.createEl('select', { cls: 'sr-select' });
      for (let n = 1; n <= MAX_ALL_DAY_DURATION; n++) {
        const opt = sel.createEl('option', { text: t.durationDaysLabel(n) });
        opt.value = String(n);
        if (n === this.fd.allDayDurationDays) opt.selected = true;
      }
      sel.addEventListener('change', (e) => {
        this.fd.allDayDurationDays = parseInt((e.target as HTMLSelectElement).value, 10) || 1;
      });
      return;
    }

    const inE = gE.createEl('input', { cls: 'sr-input sr-input--time', type: 'date' });
    endInput = inE;
    if (this.fd.allDayEndDate) inE.value = this.fd.allDayEndDate;
    if (this.fd.allDayStartDate) inE.min = this.fd.allDayStartDate;
    inE.addEventListener('change', (e) => {
      this.fd.allDayEndDate = (e.target as HTMLInputElement).value;
    });
  }

  private addNagToggle(parent: HTMLElement, t: Strings, hint: string): void {
    this.addToggle(parent, t.toggleNagMode, 'useNagMode', (c) => {
      c.createSpan({ cls: 'sr-hint', text: hint });
      const nRow = c.createDiv('sr-interval-row');
      nRow.createEl('label', { cls: 'sr-label sr-label--inline', text: t.fieldNagInterval });
      const nInp = nRow.createEl('input', { cls: 'sr-input sr-input--short', type: 'number' });
      nInp.min = '1';
      nInp.value = String(this.fd.nagIntervalMin);
      nInp.addEventListener('input', (e) => {
        const v = parseInt((e.target as HTMLInputElement).value, 10);
        this.fd.nagIntervalMin = Math.max(1, isNaN(v) ? 15 : v);
      });
    });
  }

  private addAllDayCheck(parent: HTMLElement, t: Strings, onChange: () => void): void {
    const row = parent.createDiv('sr-check-row');
    const cb = row.createEl('input', { type: 'checkbox', cls: 'sr-toggle-check' });
    cb.checked = this.fd.allDay;
    row.createSpan({ cls: 'sr-toggle-label', text: t.toggleAllDay });
    cb.addEventListener('change', () => {
      this.fd.allDay = cb.checked;
      if (cb.checked) this.syncAllDayFields();
      onChange();
    });
  }

  /** Carries the already-entered timing over when the all-day mode is switched on. */
  private syncAllDayFields(): void {
    if (this.fd.mode === 'once' && this.fd.specificDate) {
      this.fd.allDayStartDate = this.fd.specificDate.slice(0, 10);
      const hhmm = this.fd.specificDate.slice(11, 16);
      if (hhmm) this.fd.allDayTime = hhmm;
    } else if (this.fd.useStart && this.fd.startDate) {
      this.fd.allDayStartDate = this.fd.startDate;
    }
  }

  private buildRepeatDynamic(area: HTMLElement, t: Strings): void {
    area.empty();
    const unit = this.fd.repUnit;
    const unitIdx = ['day', 'week', 'month', 'year'].indexOf(unit);

    const nRow = area.createDiv('sr-interval-row');
    nRow.createEl('label', { cls: 'sr-label sr-label--inline', text: t.periodicEvery });
    const nInp = nRow.createEl('input', { cls: 'sr-input sr-input--short', type: 'number' });
    nInp.min = '1';
    nInp.value = String(this.fd.repStep);
    nInp.addEventListener('input', (e) => {
      const v = parseInt((e.target as HTMLInputElement).value, 10);
      this.fd.repStep = Math.max(1, isNaN(v) ? 1 : v);
    });
    nRow.createSpan({ cls: 'sr-interval-unit', text: t.periodicUnitLabels[unitIdx] });

    if (unit === 'week') {
      const g = area.createDiv('sr-field-group');
      g.createEl('label', { cls: 'sr-label', text: t.calDayOfWeek });
      const wrap = g.createDiv('sr-days-wrap');
      // Порядок: Пн, Вт, Ср, Чт, Пт, Сб, Вс
      const monFirstOrder = [1, 2, 3, 4, 5, 6, 0];
      monFirstOrder.forEach((jsDay) => {
        const btn = wrap.createEl('button', {
          cls: 'sr-day-btn' + (this.fd.repDaysOfWeek[jsDay] ? ' sr-day-btn--active' : ''),
          text: t.daysShort[jsDay],
          type: 'button',
        });
        btn.addEventListener('click', () => {
          this.fd.repDaysOfWeek[jsDay] = !this.fd.repDaysOfWeek[jsDay];
          btn.classList.toggle('sr-day-btn--active', this.fd.repDaysOfWeek[jsDay]);
        });
      });
    }

    if (unit === 'month' || unit === 'year') {
      if (unit === 'year') {
        const row = area.createDiv('sr-grid-2');
        const dg = row.createDiv('sr-field-group');
        dg.createEl('label', { cls: 'sr-label', text: t.calDayOfMonth });
        const inp = dg.createEl('input', { cls: 'sr-input', type: 'number' });
        inp.min = '1';
        inp.max = '31';
        inp.value = String(this.fd.repDayOfMonth);
        inp.addEventListener('input', (e) => {
          const v = parseInt((e.target as HTMLInputElement).value, 10);
          this.fd.repDayOfMonth = Math.min(31, Math.max(1, isNaN(v) ? 1 : v));
        });

        const mg = row.createDiv('sr-field-group');
        mg.createEl('label', { cls: 'sr-label', text: t.calMonthLabel });
        const sel = mg.createEl('select', { cls: 'sr-select' });
        t.monthsFull.forEach((name, idx) => {
          const opt = sel.createEl('option', { text: name });
          opt.value = String(idx);
          if (idx === this.fd.repMonth) opt.selected = true;
        });
        sel.addEventListener('change', (e) => {
          this.fd.repMonth = parseInt((e.target as HTMLSelectElement).value, 10);
        });
      } else {
        const g = area.createDiv('sr-field-group');
        g.createEl('label', { cls: 'sr-label', text: t.calDayOfMonth });
        const inp = g.createEl('input', { cls: 'sr-input sr-input--short', type: 'number' });
        inp.min = '1';
        inp.max = '31';
        inp.value = String(this.fd.repDayOfMonth);
        inp.addEventListener('input', (e) => {
          const v = parseInt((e.target as HTMLInputElement).value, 10);
          this.fd.repDayOfMonth = Math.min(31, Math.max(1, isNaN(v) ? 1 : v));
        });
      }
    }
  }

  private buildAdvSettings(container: HTMLElement, t: Strings): void {
    container.empty();

    const hideStartDate = this.fd.mode === 'repeat' && this.fd.allDay;
    if (!hideStartDate) {
      this.addToggle(container, t.toggleStartDate, 'useStart', (c) => {
        c.createSpan({ cls: 'sr-hint', text: t.hintStartDate });
        const inp = c.createEl('input', { cls: 'sr-input', type: 'date' });
        if (this.fd.startDate) inp.value = this.fd.startDate;
        inp.addEventListener('change', (e) => {
          this.fd.startDate = (e.target as HTMLInputElement).value;
        });
      });
    }

    this.addToggle(container, t.toggleEndDate, 'useEnd', (c) => {
      c.createSpan({ cls: 'sr-hint', text: t.hintEndDate });
      const inp = c.createEl('input', { cls: 'sr-input', type: 'date' });
      if (this.fd.endDate) inp.value = this.fd.endDate;
      inp.addEventListener('change', (e) => {
        this.fd.endDate = (e.target as HTMLInputElement).value;
      });
    });

    // Внутри-дневные настройки (интервальный режим)
    this.addToggle(container, t.toggleIntraDay, 'isIntraDay', (c) => {
      c.createSpan({ cls: 'sr-hint', text: t.hintIntraDay });
      this.buildIntraInterval(c, t);
    });
  }

  private buildIntraInterval(c: HTMLElement, t: Strings): void {
    const nRow = c.createDiv('sr-interval-row');
    nRow.createEl('label', { cls: 'sr-label sr-label--inline', text: t.periodicEvery });
    const nInp = nRow.createEl('input', { cls: 'sr-input sr-input--short', type: 'number' });
    nInp.min = '1';
    nInp.value = String(this.fd.intraStepMin);
    nInp.addEventListener('input', (e) => {
      const v = parseInt((e.target as HTMLInputElement).value, 10);
      this.fd.intraStepMin = Math.max(1, isNaN(v) ? 1 : v);
    });
    nRow.createSpan({ cls: 'sr-interval-unit', text: t.fieldIntervalUnit });

    const tw = c.createDiv('sr-time-row');
    const gF = tw.createDiv('sr-field-group');
    gF.createEl('label', { cls: 'sr-label', text: t.fieldTimeFrom });
    const from = gF.createEl('input', { cls: 'sr-input sr-input--time', type: 'time' });
    from.value = this.fd.timeFrom;
    from.addEventListener('change', (e) => {
      this.fd.timeFrom = (e.target as HTMLInputElement).value;
    });

    const gT = tw.createDiv('sr-field-group');
    gT.createEl('label', { cls: 'sr-label', text: t.fieldTimeTo });
    const to = gT.createEl('input', { cls: 'sr-input sr-input--time', type: 'time' });
    to.value = this.fd.timeTo;
    to.addEventListener('change', (e) => {
      this.fd.timeTo = (e.target as HTMLInputElement).value;
    });
  }

  private buildEmojiField(parent: HTMLElement, t: Strings): void {
    const g = parent.createDiv('sr-field-group sr-emoji-group');
    g.createEl('label', { cls: 'sr-label', text: t.fieldEmoji });
    const header = g.createDiv('sr-emoji-header');
    const preview = header.createEl('button', {
      cls: 'sr-emoji-preview',
      text: this.fd.emoji,
      type: 'button',
    });
    const wrap = g.createDiv('sr-emoji-popover');
    const contentArea = wrap.createDiv('sr-emoji-content');
    const grid = contentArea.createDiv('sr-emoji-grid');

    EMOJIS.forEach((emojiChar) => {
      const btn = grid.createEl('button', {
        cls: 'sr-emoji-btn' + (this.fd.emoji === emojiChar ? ' sr-emoji-btn--active' : ''),
        text: emojiChar,
        type: 'button',
      });
      btn.setAttribute('aria-label', `${t.fieldEmoji}: ${emojiChar}`);
      btn.addEventListener('click', () => {
        this.fd.emoji = emojiChar;
        preview.textContent = emojiChar;
        grid.querySelectorAll('.sr-emoji-btn').forEach((b) => b.classList.remove('sr-emoji-btn--active'));
        btn.classList.add('sr-emoji-btn--active');
        toggle();
      });
    });

    let open = false;
    const toggle = (): void => {
      open = !open;
      wrap.classList.toggle('sr-emoji-popover--open', open);
    };
    preview.addEventListener('click', toggle);

    if (this.closeEmojiPopoverOnOutside) {
      document.removeEventListener('click', this.closeEmojiPopoverOnOutside);
      this.closeEmojiPopoverOnOutside = null;
    }

    this.closeEmojiPopoverOnOutside = (evt: MouseEvent): void => {
      if (open && !g.contains(evt.target as Node)) {
        toggle();
      }
    };
    document.addEventListener('click', this.closeEmojiPopoverOnOutside);
  }

  private buildRemindBeforeField(parent: HTMLElement, t: Strings): void {
    const wrap = parent.createDiv('sr-toggle-block' + (this.fd.remindBeforeEnabled ? ' sr-toggle-block--open' : ''));
    const header = wrap.createDiv('sr-toggle-header');
    const cb = header.createEl('input', { type: 'checkbox', cls: 'sr-toggle-check' });
    cb.checked = this.fd.remindBeforeEnabled;
    header.createSpan({ cls: 'sr-toggle-label', text: t.remindBeforeLabel });
    const content = wrap.createDiv('sr-toggle-content');

    const renderList = (): void => {
      content.empty();
      const scrollWrap = content.createDiv('sr-rb-scroll');
      const list = scrollWrap.createDiv('sr-rb-list');

      const renderEntry = (idx: number): void => {
        const entry = this.fd.remindBeforeList[idx];
        const rowWrap = list.createDiv('sr-rb-row-wrap');
        const row = rowWrap.createDiv('sr-rb-row');
        row.dataset.idx = String(idx);

        const nInp = row.createEl('input', { cls: 'sr-input sr-input--short', type: 'number' });
        nInp.min = '1';
        nInp.value = String(entry.value);

        const sel = row.createEl('select', { cls: 'sr-select' });
        const units: RemindBeforeUnit[] = ['minute', 'hour', 'day', 'week', 'month', 'year'];
        units.forEach((u, i) => {
          const opt = sel.createEl('option', { text: t.remindBeforeUnitLabels[i] });
          opt.value = u;
          if (entry.unit === u) opt.selected = true;
        });

        const delBtn = row.createEl('button', { cls: 'sr-rb-del-btn', text: '✕' });
        delBtn.addEventListener('click', () => {
          this.fd.remindBeforeList.splice(idx, 1);
          renderList();
        });

        nInp.addEventListener('input', (e) => {
          const v = parseInt((e.target as HTMLInputElement).value, 10);
          entry.value = Math.max(1, isNaN(v) ? 1 : v);
        });

        sel.addEventListener('change', (e) => {
          entry.unit = (e.target as HTMLSelectElement).value as RemindBeforeUnit;
        });
      };

      for (let i = 0; i < this.fd.remindBeforeList.length; i++) {
        renderEntry(i);
      }

      const addBtn = content.createEl('button', { cls: 'sr-rb-add-btn', text: t.remindBeforeAddBtn });
      addBtn.addEventListener('click', () => {
        this.fd.remindBeforeList.push({ value: 30, unit: 'minute' });
        renderList();
      });
    };

    if (this.fd.remindBeforeEnabled) renderList();

    cb.addEventListener('change', () => {
      this.fd.remindBeforeEnabled = cb.checked;
      wrap.classList.toggle('sr-toggle-block--open', cb.checked);
      if (cb.checked) {
        if (this.fd.remindBeforeList.length === 0) {
          this.fd.remindBeforeList.push({ value: 30, unit: 'minute' });
        }
        renderList();
      } else {
        content.empty();
      }
    });
  }

  private buildUrlsSection(container: HTMLElement): void {
    const t = this.plugin.t;

    const renderList = (): void => {
      container.empty();

      if (this.fd.urls.length === 0) {
        this.fd.urls.push({ type: 'external', url: '' });
      }

      const listWrap = container.createDiv('sr-url-list');
      const hasNote = this.fd.urls.some((item) => item.type === 'note');

      this.fd.urls.forEach((entry, idx) => {
        const row = listWrap.createDiv('sr-url-row');

        const typeSel = row.createEl('select', { cls: 'sr-select sr-url-type-select' });

        const extOpt = typeSel.createEl('option', { value: 'external', text: t.urlTypeExternal });
        if (entry.type === 'external') {
          extOpt.selected = true;
        }

        const noteOpt = typeSel.createEl('option', { value: 'note', text: t.urlTypeNote });
        const isOtherNote = this.fd.urls.some((item, i) => i !== idx && item.type === 'note');
        if (isOtherNote) {
          noteOpt.disabled = true;
        }
        if (entry.type === 'note') {
          noteOpt.selected = true;
        }

        const inp = row.createEl('input', {
          cls: 'sr-input sr-url-input',
          type: 'text',
          placeholder: entry.type === 'note' ? t.urlPlaceholderNote : t.urlPlaceholderExternal,
        });
        inp.value = entry.url;

        if (entry.type === 'note') {
          const datalistId = `sr-note-suggestions-${Date.now()}-${idx}`;
          const datalist = row.createEl('datalist', { attr: { id: datalistId } });
          inp.setAttribute('list', datalistId);
          inp.setAttribute('autocomplete', 'off');

          inp.addEventListener('input', (e) => {
            const val = (e.target as HTMLInputElement).value;
            entry.url = val;

            const query =
              val.includes('[[') && !val.endsWith(']]')
                ? val.substring(val.lastIndexOf('[[') + 2)
                : val.replace(/^\[+|\]+$/g, '');

            datalist.empty();
            if (query.trim().length > 0) {
              const files = this.app.vault.getMarkdownFiles();
              const filtered = files.filter((f) => f.path.toLowerCase().includes(query.toLowerCase())).slice(0, 20);

              filtered.forEach((f) => {
                const opt = datalist.createEl('option');
                if (val.includes('[[')) {
                  opt.value = val.substring(0, val.lastIndexOf('[[')) + `[[${f.path}]]`;
                } else {
                  opt.value = `[[${f.path}]]`;
                }
                opt.setAttribute('label', f.path);
              });
            }
          });
        } else {
          inp.addEventListener('input', (e) => {
            entry.url = (e.target as HTMLInputElement).value;
          });
        }

        typeSel.addEventListener('change', () => {
          entry.type = typeSel.value as 'note' | 'external';
          renderList();
        });

        const delBtn = row.createEl('button', { cls: 'sr-url-del-btn', text: '✕' });
        delBtn.setAttribute('type', 'button');
        delBtn.setAttribute('aria-label', t.deleteAriaLabel);
        delBtn.addEventListener('click', () => {
          this.fd.urls.splice(idx, 1);
          renderList();
        });
      });

      const btnRow = container.createDiv('sr-url-btn-row');

      const addExtBtn = btnRow.createEl('button', {
        cls: 'sr-url-add-btn',
        text: t.urlAddExternalBtn,
      });
      addExtBtn.setAttribute('type', 'button');
      addExtBtn.addEventListener('click', () => {
        this.fd.urls.push({ type: 'external', url: '' });
        renderList();
      });

      const addNoteBtn = btnRow.createEl('button', {
        cls: 'sr-url-add-btn',
        text: t.urlAddNoteBtn,
      });
      addNoteBtn.setAttribute('type', 'button');
      if (hasNote) {
        addNoteBtn.disabled = true;
        addNoteBtn.addClass('sr-btn-disabled');
      }
      addNoteBtn.addEventListener('click', () => {
        if (!this.fd.urls.some((item) => item.type === 'note')) {
          this.fd.urls.push({ type: 'note', url: '' });
          renderList();
        }
      });

      container.createSpan({ cls: 'sr-hint', text: t.urlHint });
    };

    renderList();
  }

  private refreshAdvanced(): void {
    if (!this.advContentEl || !this.advBuilder) return;
    this.advBuilder(this.advContentEl);
  }

  private addAdvToggle(parent: HTMLElement, label: string, buildContent: (c: HTMLElement) => void): void {
    let isOpen = this.fd.useStart || this.fd.useEnd || this.fd.isIntraDay;
    this.advContentEl = null;
    this.advBuilder = buildContent;
    const block = parent.createDiv('sr-toggle-block sr-toggle-adv' + (isOpen ? ' sr-toggle-block--open' : ''));
    const header = block.createDiv('sr-toggle-header');
    header.createSpan({ cls: 'sr-toggle-label', text: label });
    const content = block.createDiv('sr-toggle-content');
    if (isOpen) {
      this.advContentEl = content;
      buildContent(content);
    }

    header.addEventListener('click', (e) => {
      if ((e.target as HTMLElement).tagName === 'INPUT') {
        return;
      }
      isOpen = !isOpen;
      block.classList.toggle('sr-toggle-block--open', isOpen);
      content.empty();
      if (isOpen) {
        this.advContentEl = content;
        buildContent(content);
      }
    });
  }

  private addToggle(
    parent: HTMLElement,
    label: string,
    fdKey: BoolFormDataKey,
    buildOn: (c: HTMLElement) => void,
    buildOff?: (c: HTMLElement) => void,
    onChange?: () => void,
  ): void {
    const isActive = this.fd[fdKey];
    const block = parent.createDiv('sr-toggle-block' + (isActive ? ' sr-toggle-block--open' : ''));
    const header = block.createDiv('sr-toggle-header');
    const cb = header.createEl('input', { type: 'checkbox', cls: 'sr-toggle-check' });
    cb.checked = isActive;
    header.createSpan({ cls: 'sr-toggle-label', text: label });
    const content = block.createDiv('sr-toggle-content');

    if (isActive) {
      buildOn(content);
    } else if (buildOff) {
      buildOff(content);
    }

    cb.addEventListener('change', () => {
      this.fd[fdKey] = cb.checked;
      block.classList.toggle('sr-toggle-block--open', cb.checked);
      content.empty();
      if (cb.checked) {
        buildOn(content);
      } else if (buildOff) {
        buildOff(content);
      }
      if (onChange) onChange();
    });
  }

  private submit(isEdit: boolean): void {
    const d = this.fd,
      t = this.plugin.t,
      now = Date.now();
    if (!d.title.trim()) {
      new Notice(t.errNoTitle);
      return;
    }

    const r: Reminder =
      isEdit && this.existing
        ? this.existing
        : {
            id: generateId(),
            title: '',
            type: 'once',
            checked: false,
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
            remindBefore: [],
            emoji: DEFAULT_EMOJI,
            urls: [],
            durationMin: null,
            allDay: false,
            nextTrigger: null,
            completedAt: null,
            nagSilencedUntil: null,
          };

    r.title = d.title.trim();
    r.description = d.useDescription ? d.description.trim() : '';

    if (d.useUrl) {
      const urls: string[] = [];
      let noteFound = false;
      for (const item of d.urls) {
        let val = item.url.trim();
        if (!val) continue;
        if (item.type === 'note') {
          if (noteFound) {
            new Notice(t.errMultipleNoteLinks);
            return;
          }
          noteFound = true;
          if (!isWikiLink(val)) {
            val = `[[${val.replace(/^\[+|\]+$/g, '')}]]`;
          }
        } else {
          if (!isExternalUrl(val) && !isWikiLink(val)) {
            val = 'https://' + val;
          }
        }
        urls.push(val);
      }
      r.urls = urls;
      r.url = urls[0] ?? undefined;
    } else {
      r.urls = [];
      r.url = undefined;
    }

    r.specificTs = null;
    r.repUnit = null;
    r.repStep = null;
    r.repDaysOfWeek = null;
    r.repDayOfMonth = null;
    r.repMonth = null;
    r.startDate = null;
    r.endDate = null;
    r.intraDayMode = null;
    r.intraDayTime = null;
    r.intraDayStepMin = null;
    r.timeWindowStart = null;
    r.timeWindowEnd = null;
    r.remindBefore = [];
    r.nagMode = false;
    r.nagIntervalMin = null;
    r.emoji = d.emoji || DEFAULT_EMOJI;
    r.durationMin = null;
    r.allDay = false;

    if (d.mode === 'once') {
      if (d.allDay) {
        if (!d.allDayStartDate || !d.allDayTime) {
          new Notice(t.errNoDate);
          return;
        }
        if (d.allDayEndDate && d.allDayEndDate < d.allDayStartDate) {
          new Notice(t.errAllDayEndBeforeStart);
          return;
        }
        const ts = localTsFromYmdHm(d.allDayStartDate, d.allDayTime);
        if (ts == null) {
          new Notice(t.errBadDate);
          return;
        }
        r.type = 'once';
        r.specificTs = ts;
        r.allDay = true;
        r.durationMin = calcAllDayDurationMin(d.allDayStartDate, d.allDayEndDate);
      } else {
        if (!d.specificDate) {
          new Notice(t.errNoDate);
          return;
        }
        const ts = new Date(d.specificDate).getTime();
        if (isNaN(ts)) {
          new Notice(t.errBadDate);
          return;
        }
        if (d.onceEndDate) {
          const durationMin = calcDurationMinFromDateTime(d.specificDate, d.onceEndDate);
          if (durationMin < 1) {
            new Notice(t.errEndBeforeStart);
            return;
          }
          r.durationMin = durationMin;
        }
        r.type = 'once';
        r.specificTs = ts;
      }
      if (d.useNagMode) {
        r.nagMode = true;
        r.nagIntervalMin = d.nagIntervalMin;
      }
    } else {
      if (d.repStep < 1) {
        new Notice(t.errPeriodNMin);
        return;
      }
      if (d.repUnit === 'week') {
        const days = d.repDaysOfWeek.map((v, i) => (v ? i : -1)).filter((i) => i >= 0);
        if (days.length === 0) {
          new Notice(t.errNoDays);
          return;
        }
        r.repDaysOfWeek = days;
      }

      r.type = 'repeat';
      if (d.allDay && d.allDayStartDate) {
        d.useStart = true;
        d.startDate = d.allDayStartDate;
      }
      r.repUnit = d.repUnit;
      r.repStep = d.repStep;
      r.repDayOfMonth = d.repUnit === 'month' || d.repUnit === 'year' ? d.repDayOfMonth : null;
      r.repMonth = d.repUnit === 'year' ? d.repMonth : null;

      if (d.useNagMode) {
        r.nagMode = true;
        r.nagIntervalMin = d.nagIntervalMin;
      }

      if (d.useStart && d.startDate) {
        const parts = d.startDate.split('-').map(Number);
        if (parts.length !== 3 || parts.some(isNaN)) {
          new Notice(t.errBadDate);
          return;
        }
        r.startDate = new Date(parts[0], parts[1] - 1, parts[2]).getTime();
      } else if (!r.startDate) {
        r.startDate = now;
      }
      if (d.useEnd && d.endDate) {
        const parts = d.endDate.split('-').map(Number);
        if (parts.length !== 3 || parts.some(isNaN)) {
          new Notice(t.errBadDate);
          return;
        }
        r.endDate = new Date(parts[0], parts[1] - 1, parts[2], 23, 59, 59, 999).getTime();
      }

      r.allDay = d.allDay;

      if (d.isIntraDay) {
        if (d.intraStepMin < 1) {
          new Notice(t.errBadInterval);
          return;
        }
        r.intraDayMode = 'interval';
        r.intraDayStepMin = d.intraStepMin;
        r.timeWindowStart = d.timeFrom || '00:00';
        r.timeWindowEnd = d.timeTo || '23:59';
        if (d.allDay) {
          if (!d.allDayTime) {
            new Notice(t.errNoTime);
            return;
          }
          r.intraDayTime = d.allDayTime;
        }
      } else {
        if (!d.intraTime) {
          new Notice(t.errNoTime);
          return;
        }
        r.intraDayMode = 'single';
        r.intraDayTime = d.intraTime;

        if (d.allDay) {
          if (!d.allDayTime) {
            new Notice(t.errNoTime);
            return;
          }
          r.intraDayTime = d.allDayTime;
          r.durationMin = d.allDayDurationDays * 24 * 60;
        } else if (d.useRepEndTime && d.repEndTime) {
          const durationMin = calcRepeatDurationMin(d.intraTime, d.repEndTime, d.repEndOffsetDays);
          if (durationMin < 1) {
            new Notice(t.errEndBeforeStart);
            return;
          }
          r.durationMin = durationMin;
        }
      }
    }

    r.nextTrigger = calcNextTrigger(r, now);

    if (d.remindBeforeEnabled && d.remindBeforeList.some((e) => e.value > 0)) {
      const sortedEntries = d.remindBeforeList
        .filter((e) => e.value > 0)
        .sort((a, b) => remindBeforeToMs(b.value, b.unit) - remindBeforeToMs(a.value, a.unit))
        .map((e) => ({ ...e, trigger: null }));
      r.remindBefore = calcRemindBeforeTriggers(r.nextTrigger, sortedEntries);
    } else {
      r.remindBefore = [];
    }

    if (isEdit && r.nextTrigger != null && r.nextTrigger > now) {
      r.checked = false;
      r.completedAt = null;
    }

    if (!isEdit) this.plugin.reminders.push(r);
    void this.plugin.saveSettings();
    new Notice(isEdit ? t.okUpdated : t.okAdded);
    this.onSave();
    this.close();
  }
}

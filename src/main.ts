import { Editor, MarkdownPostProcessorContext, Notice, Plugin } from 'obsidian';
import { PluginSettings, Reminder, DEFAULT_SETTINGS, DEFAULT_EMOJI, RemindBeforeEntry } from './types';
import { ReminderView, VIEW_TYPE_REMINDER } from './ReminderView';
import { CalendarView, VIEW_TYPE_CALENDAR } from './CalendarView';
import { ReminderCodeBlockChild } from './ReminderCodeBlock';
import { CalendarCodeBlockChild } from './CalendarCodeBlock';
import { AddReminderModal } from './AddReminderModal';
import { ReminderViewModal } from './ReminderViewModal';
import { ReminderSettingTab } from './SettingsTab';
import {
  advanceTrigger,
  migrateLegacyReminder,
  pruneOldCompleted,
  calcRemindBeforeTriggers,
  isWikiLink,
  isExternalUrl,
  mergeImportedReminders,
  parseLegacySettings,
} from './utils';
import { getStrings, Strings } from './i18n';
import { SimpleCalendarAPIImpl } from './api';

export const LEGACY_PLUGIN_IDS = ['simple-reminder', 'obsidian-simple-reminder'];

export default class SimpleCalendarPlugin extends Plugin {
  settings!: PluginSettings;
  reminders!: Reminder[];
  t!: Strings;
  api!: SimpleCalendarAPIImpl;

  private checkTimer: number | null = null;
  private lastPruneTime: number = 0;
  private isChecking: boolean = false;
  private activeCodeBlocks: Set<() => void> = new Set();
  private activeCalendarCodeBlocks: Set<{ refresh: () => void; toggle: () => void }> = new Set();
  private legacyImported = false;

  get allReminders(): Reminder[] {
    return this.reminders;
  }

  registerCodeBlock(refresh: () => void): () => void {
    this.activeCodeBlocks.add(refresh);
    return () => {
      this.activeCodeBlocks.delete(refresh);
    };
  }

  registerCalendarCodeBlock(refresh: () => void, toggle: () => void): () => void {
    const entry = { refresh, toggle };
    this.activeCalendarCodeBlocks.add(entry);
    return () => {
      this.activeCalendarCodeBlocks.delete(entry);
    };
  }

  async onload(): Promise<void> {
    await this.loadSettings();
    this.refreshStrings();

    this.api = new SimpleCalendarAPIImpl(this);

    this.registerView(VIEW_TYPE_REMINDER, (leaf) => new ReminderView(leaf, this));
    this.registerView(VIEW_TYPE_CALENDAR, (leaf) => new CalendarView(leaf, this));

    const renderList = (source: string, el: HTMLElement, ctx: MarkdownPostProcessorContext): void => {
      ctx.addChild(new ReminderCodeBlockChild(el, this, source));
    };
    const renderCalendar = (source: string, el: HTMLElement, ctx: MarkdownPostProcessorContext): void => {
      ctx.addChild(new CalendarCodeBlockChild(el, this, source));
    };

    this.registerMarkdownCodeBlockProcessor('simple-reminder', renderList);
    this.registerMarkdownCodeBlockProcessor('simple-reminder-list', renderList);
    this.registerMarkdownCodeBlockProcessor('simple-calendar-list', renderList);

    this.registerMarkdownCodeBlockProcessor('simple-reminder-calendar', renderCalendar);
    this.registerMarkdownCodeBlockProcessor('simple-calendar', renderCalendar);

    this.addRibbonIcon('bell', this.t.pluginName, () => this.activateView());
    this.addRibbonIcon('calendar', this.t.openCalendarPanelName, () => this.activateCalendarView());

    this.addCommand({
      id: 'open-panel',
      name: this.cmd(this.t.openPanelName),
      callback: () => this.activateView(),
    });

    this.addCommand({
      id: 'add-reminder',
      name: this.cmd(this.t.addReminderName),
      callback: () =>
        new AddReminderModal(this.app, this, () => {
          this.refreshView();
          void this.checkReminders();
        }).open(),
    });

    this.addCommand({
      id: 'insert-widget',
      name: this.cmd(this.t.insertWidgetName),
      editorCallback: (editor: Editor) => {
        const cursor = editor.getCursor();
        const line = editor.getLine(cursor.line);
        const snippet = line.trim().length > 0 ? '\n```simple-reminder\n```\n' : '```simple-reminder\n```\n';
        editor.replaceSelection(snippet);
      },
    });

    this.addCommand({
      id: 'open-calendar-panel',
      name: this.cmd(this.t.openCalendarPanelName),
      callback: () => this.activateCalendarView(),
    });

    this.addCommand({
      id: 'insert-calendar-widget',
      name: this.cmd(this.t.insertCalendarName),
      editorCallback: (editor: Editor) => {
        const cursor = editor.getCursor();
        const line = editor.getLine(cursor.line);
        const snippet =
          line.trim().length > 0 ? '\n```simple-reminder-calendar\n```\n' : '```simple-reminder-calendar\n```\n';
        editor.replaceSelection(snippet);
      },
    });

    this.addCommand({
      id: 'switch-calendar-view',
      name: this.cmd(this.t.switchCalendarViewName),
      callback: () => this.switchCalendarView(),
    });

    this.addCommand({
      id: 'import-from-simple-reminder',
      name: this.cmd(this.t.legacyImportName),
      callback: () => {
        void this.importFromLegacyPlugin();
      },
    });

    this.addSettingTab(new ReminderSettingTab(this.app, this));
    this.requestNotificationPermission(false);

    this.app.workspace.onLayoutReady(async () => {
      await this.autoImportFromLegacy();
      await this.checkReminders();
      this.startCheckLoop();
    });
  }

  onunload(): void {
    this.stopCheckLoop();
  }

  async loadSettings(): Promise<void> {
    const saved = ((await this.loadData()) as Partial<PluginSettings> | null) ?? {};
    this.settings = Object.assign({}, DEFAULT_SETTINGS, saved);
    this.settings = this.normalizeCalendarSettings(this.settings);
    this.reminders = (Array.isArray(this.settings.reminders) ? this.settings.reminders : []).map((r) =>
      this.normalizeReminder(migrateLegacyReminder(r)),
    );
    this.pruneOldCompleted();
  }

  private cmd(name: string): string {
    return `${this.t.pluginName}: ${name}`;
  }

  private legacyDataPath(pluginId: string): string {
    return `.obsidian/plugins/${pluginId}/data.json`;
  }

  private async readLegacySettings(): Promise<Partial<PluginSettings> | null> {
    const adapter = this.app.vault.adapter;
    for (const id of LEGACY_PLUGIN_IDS) {
      if (id === this.manifest.id) continue;
      const path = this.legacyDataPath(id);
      try {
        if (!(await adapter.exists(path))) continue;
        const parsed = parseLegacySettings(await adapter.read(path));
        if (parsed) return parsed;
      } catch {
        continue;
      }
    }
    return null;
  }

  async importFromLegacyPlugin(): Promise<number> {
    return this.runLegacyImport(false);
  }

  private async runLegacyImport(silent: boolean): Promise<number> {
    const legacy = await this.readLegacySettings();
    if (!legacy) {
      if (!silent) new Notice(this.t.legacyImportNone);
      return 0;
    }

    const incoming = (Array.isArray(legacy.reminders) ? legacy.reminders : []).map((r) =>
      this.normalizeReminder(migrateLegacyReminder(r)),
    );
    const merged = mergeImportedReminders(this.reminders, incoming);
    if (merged.added === 0) {
      if (!silent) new Notice(this.t.legacyImportNone);
      return 0;
    }

    this.reminders = merged.reminders;
    this.legacyImported = true;
    this.settings.legacyImported = true;
    await this.saveSettings();
    this.refreshView();
    new Notice(this.t.legacyImportDone(merged.added));
    return merged.added;
  }

  private async autoImportFromLegacy(): Promise<void> {
    if (this.settings.legacyImported || this.reminders.length > 0) return;
    const added = await this.runLegacyImport(true);
    if (added > 0) {
      this.legacyImported = true;
      this.settings.legacyImported = true;
      await this.saveSettings();
    }
  }

  private normalizeReminder(r: Reminder): Reminder {
    r.durationMin = typeof r.durationMin === 'number' && r.durationMin > 0 ? Math.round(r.durationMin) : null;
    r.allDay = r.allDay === true;
    return r;
  }

  normalizeCalendarSettings(settings: PluginSettings): PluginSettings {
    const rowMinutes = [15, 30, 60].includes(settings.calendarRowMinutes) ? settings.calendarRowMinutes : 30;
    const weekDays = [3, 5, 7].includes(settings.calendarWeekDays) ? settings.calendarWeekDays : 3;
    let startHour = Math.round(settings.calendarDayStartHour);
    let endHour = Math.round(settings.calendarDayEndHour);
    if (isNaN(startHour)) startHour = 0;
    if (isNaN(endHour)) endHour = 24;
    startHour = Math.min(23, Math.max(0, startHour));
    endHour = Math.min(24, Math.max(1, endHour));
    if (endHour <= startHour) endHour = Math.min(24, startHour + 1);

    return {
      ...settings,
      calendarDayStartHour: startHour,
      calendarDayEndHour: endHour,
      calendarRowMinutes: rowMinutes,
      calendarWeekDays: weekDays,
      calendarAutoScrollNow: settings.calendarAutoScrollNow !== false,
    };
  }

  async applyCalendarSettings(patch: Partial<PluginSettings>): Promise<void> {
    Object.assign(this.settings, patch);
    this.settings = this.normalizeCalendarSettings(this.settings);
    await this.saveSettings();
    this.refreshView();
  }

  async saveSettings(): Promise<void> {
    this.settings.reminders = this.reminders;
    await this.saveData(this.settings);
  }

  refreshStrings(): void {
    this.t = getStrings(this.settings.language);
  }

  async activateView(): Promise<void> {
    await this.revealLeafOfType(VIEW_TYPE_REMINDER);
  }

  async activateCalendarView(): Promise<void> {
    await this.revealLeafOfType(VIEW_TYPE_CALENDAR);
  }

  private async revealLeafOfType(viewType: string): Promise<void> {
    const { workspace } = this.app;
    let leaf = workspace.getLeavesOfType(viewType)[0];
    if (!leaf) {
      const right = workspace.getRightLeaf(false);
      if (right) {
        await right.setViewState({ type: viewType, active: true });
        leaf = right;
      }
    }
    if (leaf) await workspace.revealLeaf(leaf);
  }

  switchCalendarView(): void {
    const leaves = this.app.workspace.getLeavesOfType(VIEW_TYPE_CALENDAR);
    for (const leaf of leaves) {
      const view = leaf.view;
      if (view instanceof CalendarView) {
        view.toggleView();
      }
    }
    for (const entry of this.activeCalendarCodeBlocks) {
      entry.toggle();
    }
  }

  refreshView(): void {
    const leaves = this.app.workspace.getLeavesOfType(VIEW_TYPE_REMINDER);
    for (const leaf of leaves) {
      if (leaf && leaf.view instanceof ReminderView) {
        leaf.view.refresh();
      }
    }
    const calLeaves = this.app.workspace.getLeavesOfType(VIEW_TYPE_CALENDAR);
    for (const leaf of calLeaves) {
      if (leaf && leaf.view instanceof CalendarView) {
        leaf.view.refresh();
      }
    }
    for (const refresh of this.activeCodeBlocks) {
      refresh();
    }
    for (const entry of this.activeCalendarCodeBlocks) {
      entry.refresh();
    }
  }

  startCheckLoop(): void {
    this.stopCheckLoop();
    const ms = Math.max(2, this.settings.checkIntervalSec) * 1000;
    this.checkTimer = window.setInterval(() => {
      void this.checkReminders();
    }, ms);
  }

  stopCheckLoop(): void {
    if (this.checkTimer !== null) {
      window.clearInterval(this.checkTimer);
      this.checkTimer = null;
    }
  }

  restartCheckLoop(): void {
    this.startCheckLoop();
  }

  pruneOldCompleted(): void {
    const before = this.reminders.length;
    this.reminders = pruneOldCompleted(this.reminders, this.settings.pruneCompletedDays);
    if (this.reminders.length !== before) {
      void this.saveSettings();
      this.refreshView();
    }
  }

  async checkReminders(): Promise<void> {
    if (this.isChecking) {
      return;
    }
    this.isChecking = true;
    try {
      const now = Date.now();

      if (now - this.lastPruneTime > 3600_000) {
        this.pruneOldCompleted();
        this.lastPruneTime = now;
      }

      let changed = false;
      const all = this.allReminders;

      for (const r of all) {
        if (!r.checked && Array.isArray(r.remindBefore)) {
          for (const entry of r.remindBefore) {
            if (entry.trigger != null && now >= entry.trigger) {
              if (r.nextTrigger != null && now >= r.nextTrigger) {
                entry.trigger = null;
                changed = true;
                continue;
              }
              this.fireNotification(r, entry);
              entry.trigger = null;
              changed = true;
            }
          }
        }

        if (r.checked) {
          continue;
        }
        if (r.nextTrigger == null) {
          continue;
        }
        if (r.nagSilencedUntil != null && now < r.nagSilencedUntil) {
          continue;
        }
        if (now < r.nextTrigger) {
          continue;
        }

        this.fireNotification(r);
        this.api._emitFired(r);

        if (r.type === 'once') {
          if (r.nagMode && r.nagIntervalMin) {
            r.nextTrigger = advanceTrigger(r, now);
            if (r.remindBefore.length > 0) {
              r.remindBefore = calcRemindBeforeTriggers(r.nextTrigger, r.remindBefore);
            }
          } else {
            r.checked = true;
            r.completedAt = now;
            r.nextTrigger = null;
            r.remindBefore.forEach((e) => {
              e.trigger = null;
            });
          }
        } else {
          const nextT = advanceTrigger(r, now);
          r.nextTrigger = nextT;
          if (r.nagMode && r.nagIntervalMin) {
            r.nagSilencedUntil = nextT;
          }
          if (nextT && r.remindBefore.length > 0) {
            r.remindBefore = calcRemindBeforeTriggers(nextT, r.remindBefore);
          }
        }
        changed = true;
      }

      if (changed) {
        await this.saveSettings();
        this.refreshView();
      }
    } finally {
      this.isChecking = false;
    }
  }

  requestNotificationPermission(showNotice: boolean): void {
    if (typeof Notification === 'undefined') return;
    if (Notification.permission === 'granted') {
      if (showNotice) new Notice(this.t.okPermAlready);
      return;
    }
    Notification.requestPermission()
      .then((perm) => {
        if (!showNotice) return;
        new Notice(perm === 'granted' ? this.t.okPermGranted : this.t.warnPermDenied, 6000);
      })
      .catch(() => {});
  }

  fireNotification(r: Reminder, preAlertEntry?: RemindBeforeEntry): void {
    const emoji = r.emoji || DEFAULT_EMOJI;
    let prefix = `${emoji} ${this.t.pluginName}`;
    if (preAlertEntry) {
      const formattedTime = this.t.formatRemindBefore(preAlertEntry.value, preAlertEntry.unit);
      prefix = `${emoji} ${this.t.remindBeforePrefix(formattedTime)}`;
    }
    if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
      try {
        const notif = new Notification(prefix, { body: r.title, silent: false });
        notif.onclick = (): void => {
          window.focus();
          this.handleReminderClick(r);
        };
        return;
      } catch {
        /* ignore */
      }
    }
    new Notice(`${emoji} ${r.title}`, 8000);
  }

  private handleReminderClick(r: Reminder): void {
    const isPreAlert = r.type === 'once' && r.nextTrigger != null && Date.now() < r.nextTrigger;

    if (r.type === 'once' && !isPreAlert) {
      r.checked = true;
      r.completedAt = Date.now();
      r.nextTrigger = null;
      r.remindBefore.forEach((e) => {
        e.trigger = null;
      });
      void this.saveSettings();
      this.refreshView();
    }

    if (r.type === 'repeat' && r.nagMode && r.nagSilencedUntil != null) {
      r.nextTrigger = advanceTrigger(r, Date.now());
      r.nagSilencedUntil = null;
      if (r.remindBefore.length > 0) {
        r.remindBefore = calcRemindBeforeTriggers(r.nextTrigger, r.remindBefore);
      }
      void this.saveSettings();
      this.refreshView();
    }

    const urls = (r.urls && r.urls.length > 0 ? r.urls : r.url ? [r.url] : []).map((u) => u.trim()).filter(Boolean);

    if (urls.length > 0) {
      let openedAny = false;
      const noteUrls = urls.filter((u) => this.isWikiLink(u));
      const extUrls = urls.filter((u) => this.isExternalUrl(u) || (!this.isWikiLink(u) && u.includes('.')));

      for (const extUrl of extUrls) {
        const targetUrl = this.isExternalUrl(extUrl) ? extUrl : `https://${extUrl}`;
        window.open(targetUrl, '_blank');
        openedAny = true;
      }

      for (const noteUrl of noteUrls) {
        this.openNote(noteUrl);
        openedAny = true;
      }

      if (!openedAny) {
        new ReminderViewModal(this.app, r, this.t).open();
      }
    } else {
      new ReminderViewModal(this.app, r, this.t).open();
    }
  }

  private isWikiLink(url: string): boolean {
    return isWikiLink(url);
  }

  private isExternalUrl(url: string): boolean {
    return isExternalUrl(url);
  }

  private openNote(wikiLink: string): void {
    const notePath = wikiLink.slice(2, -2);
    const file = this.app.metadataCache.getFirstLinkpathDest(notePath, '');
    if (file) {
      void this.app.workspace.getLeaf(true).openFile(file);
    } else {
      new Notice(`Note not found: ${notePath}`);
    }
  }

  fireTestNotification(): void {
    if (typeof Notification === 'undefined') {
      new Notice(this.t.testFallback, 5000);
      return;
    }
    const fire = (): void => {
      new Notification(`⏰ ${this.t.pluginName}`, { body: this.t.testBody });
    };
    if (Notification.permission === 'granted') {
      fire();
    } else if (Notification.permission === 'default') {
      void Notification.requestPermission().then((p) => {
        if (p === 'granted') {
          fire();
        } else {
          new Notice(this.t.warnPermDenied, 5000);
        }
      });
    } else {
      new Notice(this.t.warnPermBlocked, 6000);
    }
  }
}

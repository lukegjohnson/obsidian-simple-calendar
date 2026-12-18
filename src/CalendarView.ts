import { ItemView, WorkspaceLeaf } from 'obsidian';
import type SimpleReminderPlugin from './main';
import { CalendarWidget } from './CalendarWidget';

export const VIEW_TYPE_CALENDAR = 'simple-reminder-calendar-view';

export class CalendarView extends ItemView {
  private plugin: SimpleReminderPlugin;
  private widget: CalendarWidget;

  constructor(leaf: WorkspaceLeaf, plugin: SimpleReminderPlugin) {
    super(leaf);
    this.plugin = plugin;
    this.widget = new CalendarWidget({
      containerEl: this.contentEl,
      plugin: this.plugin,
      isEmbedded: false,
    });
  }

  getViewType(): string {
    return VIEW_TYPE_CALENDAR;
  }
  getDisplayText(): string {
    return `${this.plugin.t.pluginName} — ${this.plugin.t.calViewDay}`;
  }
  getIcon(): string {
    return 'calendar';
  }

  async onOpen(): Promise<void> {
    this.render();
  }
  async onClose(): Promise<void> {}

  refresh(): void {
    this.render();
  }

  toggleView(): void {
    this.widget.toggleView();
  }

  private render(): void {
    this.widget.render();
  }
}

import { MarkdownRenderChild } from 'obsidian';
import type SimpleReminderPlugin from './main';
import { CalendarWidget } from './CalendarWidget';
import { parseCodeBlockConfig } from './utils';

export class CalendarCodeBlockChild extends MarkdownRenderChild {
  private plugin: SimpleReminderPlugin;
  private widget: CalendarWidget;
  private unregister: (() => void) | null = null;

  constructor(containerEl: HTMLElement, plugin: SimpleReminderPlugin, source: string) {
    super(containerEl);
    this.plugin = plugin;
    const config = parseCodeBlockConfig(source);
    this.widget = new CalendarWidget({
      containerEl,
      plugin,
      initialView: config.view,
      title: config.title,
      showHeader: config.showHeader,
      isEmbedded: true,
    });
  }

  onload(): void {
    this.unregister = this.plugin.registerCalendarCodeBlock(
      () => this.render(),
      () => this.widget.toggleView(),
    );
    this.render();
  }

  onunload(): void {
    if (this.unregister) {
      this.unregister();
      this.unregister = null;
    }
  }

  render(): void {
    this.widget.render();
  }
}

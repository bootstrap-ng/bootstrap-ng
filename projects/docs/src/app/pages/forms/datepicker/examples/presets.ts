import { Component, signal } from '@angular/core';
import { BsButton, BsDatepicker, BsDatepickerDisplay, toIsoDate } from 'bootstrap-ng';

@Component({
  selector: 'docs-datepicker-presets-example',
  imports: [BsButton, BsDatepicker, BsDatepickerDisplay],
  templateUrl: './presets.html',
})
export class DatepickerPresetsExample {
  protected readonly numeric: Intl.DateTimeFormatOptions = {
    month: '2-digit',
    day: '2-digit',
    year: 'numeric',
  };
  protected readonly presets = [
    { label: 'Today', days: 1 },
    { label: 'Last 7 days', days: 7 },
    { label: 'Last 30 days', days: 30 },
  ];
  protected readonly report = signal<string | string[] | null>(this.lastDays(7));

  /** The range of the last `days` days, ending today, in the local time zone. */
  protected lastDays(days: number): string[] {
    const today = new Date();
    const [year, month, day] = [today.getFullYear(), today.getMonth(), today.getDate()];
    return [toIsoDate(year, month, day - days + 1), toIsoDate(year, month, day)];
  }
}

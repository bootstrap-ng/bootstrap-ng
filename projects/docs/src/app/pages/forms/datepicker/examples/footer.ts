import { Component, signal } from '@angular/core';
import { BsButton, BsDatepicker, BsFormControl, BsFormLabel, toIsoDate } from 'bootstrap-ng';

@Component({
  selector: 'docs-datepicker-footer-example',
  imports: [BsButton, BsDatepicker, BsFormControl, BsFormLabel],
  templateUrl: './footer.html',
})
export class DatepickerFooterExample {
  protected readonly stay = signal<string | string[] | null>([]);
  protected readonly lengths = [3, 7, 14];

  /** A stay of `nights` nights from today. */
  protected fromToday(nights: number): string[] {
    const today = new Date();
    const [year, month, day] = [today.getFullYear(), today.getMonth(), today.getDate()];
    return [toIsoDate(year, month, day), toIsoDate(year, month, day + nights)];
  }
}

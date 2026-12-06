import { Component, signal } from '@angular/core';
import { BsDatepicker, BsFormControl, BsFormLabel } from 'bootstrap-ng';

@Component({
  selector: 'docs-datepicker-holidays-example',
  imports: [BsDatepicker, BsFormControl, BsFormLabel],
  templateUrl: './holidays.html',
})
export class DatepickerHolidaysExample {
  protected readonly delivery = signal<string | string[] | null>('2026-12-21');
  private readonly holidays = new Map([
    ['2026-12-24', 'Christmas Eve'],
    ['2026-12-25', 'Christmas Day'],
    ['2026-12-31', 'New Year’s Eve'],
    ['2027-01-01', 'New Year’s Day'],
  ]);
  protected readonly holidayClass = (iso: string) =>
    this.holidays.has(iso) ? 'fg-danger fw-semibold' : null;
  protected readonly holidayName = (iso: string) => this.holidays.get(iso);
}

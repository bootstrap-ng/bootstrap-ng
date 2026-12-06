import { NgTemplateOutlet } from '@angular/common';
import {
  afterNextRender,
  afterRenderEffect,
  booleanAttribute,
  Component,
  computed,
  ElementRef,
  forwardRef,
  inject,
  input,
  linkedSignal,
  LOCALE_ID,
  model,
  numberAttribute,
  output,
  Provider,
  signal,
  TemplateRef,
  untracked,
} from '@angular/core';
import { NG_VALUE_ACCESSOR } from '@angular/forms';
import { configToken, provideConfig, uniqueId } from 'bootstrap-ng/util';
import { BsValueControl } from 'bootstrap-ng/forms';

/** How a calendar selects dates. `range` selects a start and an end date. */
export type BsDateSelectionMode = 'single' | 'multiple' | 'range';

/**
 * A calendar value: an ISO date (`YYYY-MM-DD`) or `null` in `single` mode, and an array
 * of ISO dates in `multiple` and `range` modes.
 */
export type BsDateValue = string | string[] | null;

/**
 * How weeks are numbered. `iso` follows ISO 8601: week 1 holds the year's first Thursday.
 * `simple` makes week 1 the week holding 1 January, with weeks starting on `firstWeekday`
 * (the US convention when weeks start on Sunday).
 */
export type BsWeekNumbering = 'iso' | 'simple';

/**
 * A color mode for a calendar: `light` or `dark`, or `auto` to follow the operating
 * system. `null` follows the surrounding page.
 */
export type BsCalendarColorMode = 'light' | 'dark' | 'auto' | null;

/** Returns classes for a date, such as `fg-danger` for holidays. */
export type BsDateClass = (iso: string) => string | string[] | null | undefined;

/** Returns a description of a date, such as a holiday's name, or nothing. */
export type BsDateDescription = (iso: string) => string | null | undefined;

/** What a calendar's `footer` template gets. */
export interface BsCalendarFooterContext {
  /** The calendar's value. */
  $implicit: BsDateValue;
  /**
   * Selects dates and completes the selection, like picking a date: a datepicker closes
   * its popup and returns focus to its trigger.
   */
  select: (value: BsDateValue) => void;
}

interface CalendarDay {
  iso: string;
  day: number;
  /** `prev` or `next` for days of the neighboring months. */
  month: 'prev' | 'next' | null;
}

interface CalendarWeek {
  number: number;
  days: (CalendarDay | null)[];
}

/** A month or a year that can be picked in the month and year views. */
interface PickerCell {
  value: number;
  label: string;
  disabled: boolean;
  selected: boolean;
}

/** Which grid the calendar shows instead of the days: months or years to pick from. */
type CalendarPicker = 'months' | 'years';

/** Months per row in the month view, and years per row and per page in the year view. */
const MONTH_COLUMNS = 4;
const YEAR_COLUMNS = 5;
/** Japanese era years, whose labels are wide, are listed one per row. */
const WAREKI_YEAR_COLUMNS = 1;
const YEARS_PER_PAGE = 15;
/** Earliest year the calendar shows, so it never lists year 0 or negative years. */
const FIRST_YEAR = 1;
/** 1 January of `FIRST_YEAR`, as an ISO date. */
const FIRST_DAY = '0001-01-01';

interface CalendarMonth {
  id: string;
  year: number;
  month: number;
  weeks: CalendarWeek[];
}

/** Splits cells into rows. */
const chunk = <T>(cells: T[], size: number): T[][] =>
  Array.from({ length: Math.ceil(cells.length / size) }, (_, i) =>
    cells.slice(i * size, i * size + size),
  );

const pad = (value: number, length = 2) => String(value).padStart(length, '0');

/** `new Date(year, month, day)`, without reading years 0 to 99 as 1900 to 1999. */
function localDate(year: number, month: number, day: number): Date {
  const date = new Date(2000, 0, 1);
  date.setFullYear(year, month, day);
  return date;
}

/** Returns the ISO date of a local date, normalizing overflowing months and days. */
export function toIsoDate(year: number, month: number, day: number): string {
  const date = localDate(year, month, day);
  return `${pad(date.getFullYear(), 4)}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Parses an ISO date (`YYYY-MM-DD`) as a local date. Returns null when invalid. */
export function parseIsoDate(value: string | null | undefined): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value?.trim() ?? '');
  if (!match) {
    return null;
  }
  const [year, month, day] = [Number(match[1]), Number(match[2]) - 1, Number(match[3])];
  const date = localDate(year, month, day);
  return date.getMonth() === month && date.getDate() === day ? date : null;
}

/** Parses a date the component produced itself, so it is always valid. */
const requireDate = (iso: string): Date => {
  const date = parseIsoDate(iso);
  if (!date) {
    throw new Error(`Invalid ISO date: ${iso}`);
  }
  return date;
};

const addDays = (iso: string, days: number) => {
  const date = requireDate(iso);
  return toIsoDate(date.getFullYear(), date.getMonth(), date.getDate() + days);
};

const monthStart = (iso: string) => {
  const date = requireDate(iso);
  return toIsoDate(date.getFullYear(), date.getMonth(), 1);
};

const addMonths = (iso: string, months: number) => {
  const date = requireDate(iso);
  const target = localDate(date.getFullYear(), date.getMonth() + months, 1);
  const lastDay = localDate(target.getFullYear(), target.getMonth() + 1, 0).getDate();
  return toIsoDate(target.getFullYear(), target.getMonth(), Math.min(date.getDate(), lastDay));
};

const DAY = 24 * 60 * 60 * 1000;

/** Days from 1 January of `year` to a date, counted in UTC to ignore daylight saving. */
const dayOfYear = (date: Date, year = date.getFullYear()) =>
  Math.round(
    (Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) - Date.UTC(year, 0, 1)) / DAY,
  );

/**
 * Returns the number of the week that starts on `weekStart`, a date that falls on
 * `firstWeekday` (0 for Sunday). With `iso` numbering a week that doesn't start on Monday
 * takes the number of its Thursday's ISO week, which holds most of its days.
 */
export function weekNumber(
  weekStart: Date,
  firstWeekday = 1,
  numbering: BsWeekNumbering = 'iso',
): number {
  const [year, month, day] = [weekStart.getFullYear(), weekStart.getMonth(), weekStart.getDate()];
  if (numbering === 'iso') {
    const thursday = localDate(year, month, day + ((4 - firstWeekday + 7) % 7));
    return Math.floor(dayOfYear(thursday) / 7) + 1;
  }
  // The week holding 1 January of the year the week ends in is week 1.
  const end = localDate(year, month, day + 6);
  const firstWeek = -((localDate(end.getFullYear(), 0, 1).getDay() - firstWeekday + 7) % 7);
  return Math.floor((dayOfYear(weekStart, end.getFullYear()) - firstWeek) / 7) + 1;
}

/** Dates of a value, as an array. */
export function selectedDates(value: BsDateValue): string[] {
  return (Array.isArray(value) ? value : value ? [value] : []).filter((iso) => parseIsoDate(iso));
}

/** Defaults for the inputs of calendars. Inputs set on a component win over them. */
export interface BsCalendarConfig {
  /** First day of the week: 0 for Sunday, 1 for Monday. */
  firstWeekday: number;
  /** Number of months shown side by side. */
  monthsCount: number;
  /** Locale for month and day names, such as `en-US`, instead of `LOCALE_ID`. */
  locale: string;
  /** Accessible name of the previous month button. */
  prevLabel: string;
  /** Accessible name of the next month button. */
  nextLabel: string;
  /** Hides the neighboring months' days. */
  hideOutsideDays: boolean;
  /** Shows the week numbers before each week. */
  weekNumbers: boolean;
  /** How weeks are numbered: ISO 8601 or from 1 January. */
  weekNumbering: BsWeekNumbering;
  /** Accessible name of the week numbers column. */
  weekLabel: string;
  /** Makes the month in the header a button that shows the months to pick from. */
  monthSelection: boolean;
  /** Makes the year in the header a button that shows the years to pick from. */
  yearSelection: boolean;
  /** Description of the month button in the header. */
  monthSelectionLabel: string;
  /** Description of the year button in the header. */
  yearSelectionLabel: string;
  /** Accessible name of the previous button while years are shown. */
  prevYearsLabel: string;
  /** Accessible name of the next button while years are shown. */
  nextYearsLabel: string;
  /** Shows years as Japanese era years (Wareki), such as 令和8年（2026）. */
  wareki: boolean;
  /** Shows a Today button below the dates. */
  todayButton: boolean;
  /** Shows a Clear button below the dates. */
  clearButton: boolean;
  /** Text of the Today button. */
  todayLabel: string;
  /** Text of the Clear button. */
  clearLabel: string;
  /** Announced to screen readers after a range's start date is picked. */
  rangeEndLabel: string;
}

/** The defaults set with `provideBsCalendarConfig()`. */
export const BS_CALENDAR_CONFIG = configToken<BsCalendarConfig>('BS_CALENDAR_CONFIG');

/**
 * Sets defaults for the inputs of calendars, for the whole app in `bootstrapApplication()`,
 * or for part of it in a component's `providers`.
 *
 * ```ts
 * providers: [provideBsCalendarConfig({ firstWeekday: 0, weekNumbers: true })]
 * ```
 */
export function provideBsCalendarConfig(config: Partial<BsCalendarConfig>): Provider {
  return provideConfig(BS_CALENDAR_CONFIG, config);
}

/**
 * A calendar for picking dates, shown inline. It renders the markup that Bootstrap’s
 * datepicker styles (Bootstrap wraps Vanilla Calendar Pro; bootstrap-ng renders the
 * calendar in Angular). Bind it with `[formControl]`, `[(ngModel)]`, `[formField]` or
 * `[(value)]`. For a popup, use `bsDatepicker` on an input or button.
 *
 * The dates form an ARIA grid: arrow keys move by day and week, Home and End to the
 * start and end of the week, Page Up and Page Down by month (with Shift, by year).
 * The month and year in the header are buttons that show grids of months and years to
 * pick from, like Bootstrap’s datepicker; Escape returns to the days.
 *
 * ```html
 * <div bsCalendar selectionMode="range" [monthsCount]="2" [(value)]="stay"></div>
 * ```
 */
@Component({
  selector: '[bsCalendar]',
  exportAs: 'bsCalendar',
  imports: [NgTemplateOutlet],
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => BsCalendar), multi: true },
  ],
  template: `
    <div data-vc="controls">
      @if (picker() !== 'months') {
        <!-- aria-disabled rather than disabled, so a press that reaches the limit keeps focus on the button. -->
        <button
          type="button"
          data-vc-arrow="prev"
          [class.opacity-50]="!canMove(-1)"
          [attr.aria-disabled]="!canMove(-1) || null"
          [attr.aria-label]="picker() === 'years' ? prevYearsLabel() : prevLabel()"
          (click)="move(-1)"></button>
        <button
          type="button"
          data-vc-arrow="next"
          [class.opacity-50]="!canMove(1)"
          [attr.aria-disabled]="!canMove(1) || null"
          [attr.aria-label]="picker() === 'years' ? nextYearsLabel() : nextLabel()"
          (click)="move(1)"></button>
      }
    </div>
    <div
      data-vc="grid"
      [style.min-width.px]="pickerSize()?.width"
      [style.min-height.px]="pickerSize()?.height">
      @if (picker(); as picker) {
        <div data-vc="column">
          <ng-container
            *ngTemplateOutlet="
              header;
              context: {
                id: idPrefix + '-picker',
                index: pickerColumn,
                month: monthName(pickerTarget()),
                year: yearLabel(pickerYear(), pickerTarget().month),
              }
            " />
          <div data-vc="content">
            @if (picker === 'months') {
              <div
                data-vc="months"
                class="justify-content-around"
                role="grid"
                [attr.aria-labelledby]="idPrefix + '-picker'">
                @for (row of monthRows(); track $index) {
                  <div data-vc-months="row" role="row">
                    @for (month of row; track month.value) {
                      <div
                        data-vc-months="cell"
                        role="gridcell"
                        [attr.aria-selected]="month.selected || null">
                        <button
                          type="button"
                          [attr.data-vc-months-month]="month.value"
                          [attr.data-vc-months-month-selected]="month.selected ? '' : null"
                          [class.fg-4]="month.disabled"
                          [class.pe-none]="month.disabled"
                          [tabIndex]="month.value === pickerFocusMonth() ? 0 : -1"
                          [attr.aria-disabled]="month.disabled || null"
                          (click)="pickMonth(month)"
                          (keydown)="onPickerKeydown($event, month.value)">
                          {{ month.label }}
                        </button>
                      </div>
                    }
                  </div>
                }
              </div>
            } @else {
              <div
                data-vc="years"
                role="grid"
                [class.justify-content-around]="!wareki()"
                [class.row-gap-1]="wareki()"
                [class.overflow-y-auto]="wareki()"
                [class.position-relative]="wareki()"
                [style.--bs-vc-columns]="wareki() ? yearColumns() : null"
                [style.max-height.px]="wareki() ? pickerSize()?.content : null"
                [attr.aria-label]="yearsRange()">
                @for (row of yearRows(); track $index) {
                  <div data-vc-years="row" role="row">
                    @for (year of row; track year.value) {
                      <div
                        data-vc-years="cell"
                        role="gridcell"
                        [attr.aria-selected]="year.selected || null">
                        <button
                          type="button"
                          [attr.data-vc-years-year]="year.value"
                          [attr.data-vc-years-year-selected]="year.selected ? '' : null"
                          [class.fg-4]="year.disabled"
                          [class.pe-none]="year.disabled"
                          [class.fs-sm]="wareki()"
                          [tabIndex]="year.value === pickerYear() ? 0 : -1"
                          [attr.aria-disabled]="year.disabled || null"
                          (click)="pickYear(year)"
                          (keydown)="onPickerKeydown($event, year.value)">
                          {{ year.label }}
                        </button>
                      </div>
                    }
                  </div>
                }
              </div>
            }
          </div>
        </div>
      } @else {
        @for (month of months(); track month.id; let index = $index) {
          <div data-vc="column">
            <ng-container
              *ngTemplateOutlet="
                header;
                context: {
                  id: month.id,
                  index: index,
                  month: monthName(month),
                  year: yearLabel(month.year, month.month),
                }
              " />
            <div
              data-vc="content"
              role="grid"
              [attr.aria-labelledby]="month.id"
              [attr.aria-multiselectable]="selectionMode() === 'single' ? null : true">
              <div data-vc="week" role="row" [style.grid-template-columns]="gridColumns()">
                @if (weekNumbers()) {
                  <abbr
                    data-vc-week-numbers="title"
                    class="text-decoration-none d-flex align-items-center justify-content-center fs-xs fw-semibold fg-3"
                    role="columnheader"
                    [attr.aria-label]="weekLabel()"
                    >#</abbr
                  >
                }
                @for (day of weekDays(); track day.short) {
                  <abbr
                    data-vc-week-day
                    class="text-decoration-none"
                    role="columnheader"
                    [attr.aria-label]="day.long"
                    >{{ day.short }}</abbr
                  >
                }
              </div>
              <div data-vc="dates" role="rowgroup">
                @for (week of month.weeks; track $index) {
                  <div data-vc-dates="row" role="row" [style.grid-template-columns]="gridColumns()">
                    @if (weekNumbers()) {
                      <div
                        data-vc-week-number
                        role="rowheader"
                        class="d-flex align-items-center justify-content-center fs-xs fw-semibold fg-3">
                        {{ week.number }}
                      </div>
                    }
                    @for (day of week.days; track $index) {
                      @if (day) {
                        <div
                          role="gridcell"
                          [attr.data-vc-date]="day.iso"
                          [attr.data-vc-date-month]="day.month"
                          [attr.data-vc-date-today]="day.iso === today ? '' : null"
                          [attr.data-vc-date-disabled]="
                            isDisabled() || isDateDisabled(day.iso) ? '' : null
                          "
                          [attr.data-vc-date-selected]="selectedState(day.iso)"
                          [attr.data-vc-date-hover]="hoverState(day.iso)"
                          [attr.aria-selected]="selectedState(day.iso) !== null">
                          <button
                            type="button"
                            data-vc-date-btn
                            [attr.data-iso]="day.iso"
                            [class]="dateClasses(day.iso)"
                            [tabIndex]="day.iso === tabStop() && !day.month ? 0 : -1"
                            [attr.aria-label]="dateLabel(day.iso)"
                            [attr.title]="describeDate(day.iso)"
                            [attr.aria-current]="day.iso === today ? 'date' : null"
                            [attr.aria-disabled]="isDisabled() || isDateDisabled(day.iso) || null"
                            (click)="pick(day.iso)"
                            (keydown)="onKeydown($event, day.iso)"
                            (mouseenter)="hovered.set(day.iso)"
                            (mouseleave)="hovered.set(null)"
                            (focus)="focused.set(day.iso)">
                            {{ day.day }}
                          </button>
                        </div>
                      } @else {
                        <div data-vc-date role="gridcell"></div>
                      }
                    }
                  </div>
                }
              </div>
            </div>
          </div>
        }
      }
    </div>
    @if (monthSelection() || yearSelection()) {
      <span class="visually-hidden" [id]="idPrefix + '-month-hint'">{{
        monthSelectionLabel()
      }}</span>
      <span class="visually-hidden" [id]="idPrefix + '-year-hint'">{{ yearSelectionLabel() }}</span>
    }
    @if (selectionMode() === 'range') {
      <!-- Stays on the page, so screen readers notice when its text changes. -->
      <span class="visually-hidden" role="status">{{ rangeStatus() }}</span>
    }
    @if (todayButton() || clearButton()) {
      <div class="d-grid gap-2 mt-3" [class.grid-cols-2]="todayButton() && clearButton()">
        @if (todayButton()) {
          <button
            type="button"
            class="btn-solid theme-secondary btn-sm"
            [disabled]="isDisabled() || isDateDisabled(today)"
            (click)="selectToday()">
            {{ todayLabel() }}
          </button>
        }
        @if (clearButton()) {
          <button
            type="button"
            class="btn-text theme-secondary btn-sm"
            [disabled]="isDisabled()"
            (click)="select(emptyValue)">
            {{ clearLabel() }}
          </button>
        }
      </div>
    }
    @if (footer(); as footer) {
      <ng-container *ngTemplateOutlet="footer; context: footerContext()" />
    }
    <ng-template #header let-id="id" let-index="index" let-month="month" let-year="year">
      <div data-vc="header">
        <div data-vc-header="content" aria-live="polite" [id]="id">
          <!-- Japanese puts the year before the month: 令和8年（2026） 3月. -->
          @if (wareki()) {
            <ng-container *ngTemplateOutlet="yearPart; context: { index: index, year: year }" />
          }
          @if (monthSelection()) {
            <button
              type="button"
              data-vc="month"
              [attr.aria-describedby]="idPrefix + '-month-hint'"
              (click)="togglePicker('months', index)">
              {{ month }}
            </button>
          } @else {
            <span data-vc="month">{{ month }}</span>
          }
          @if (!wareki()) {
            <ng-container *ngTemplateOutlet="yearPart; context: { index: index, year: year }" />
          }
        </div>
      </div>
    </ng-template>
    <ng-template #yearPart let-index="index" let-year="year">
      @if (yearSelection()) {
        <button
          type="button"
          data-vc="year"
          [attr.aria-describedby]="idPrefix + '-year-hint'"
          (click)="togglePicker('years', index)">
          {{ year }}
        </button>
      } @else {
        <span data-vc="year">{{ year }}</span>
      }
    </ng-template>
  `,
  host: {
    'data-vc': 'calendar',
    '[attr.data-bs-theme]': 'colorMode() === "auto" ? null : colorMode()',
    // Some Bootstrap versions set `color-scheme: light dark` on the calendar, which follows
    // the OS color mode instead of the page's `data-bs-theme`; inherit the page's instead.
    // Bootstrap's colors use `light-dark()`, so `light dark` follows the OS for `auto`.
    '[style.color-scheme]':
      'colorMode() === "auto" ? "light dark" : colorMode() ? null : "inherit"',
    '(focusout)': 'onFocusout($event)',
    '(keydown)': 'onHostKeydown($event)',
  },
})
export class BsCalendar extends BsValueControl<BsDateValue> {
  private readonly config = inject(BS_CALENDAR_CONFIG);
  private readonly localeId = inject(LOCALE_ID);
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  /** The selected date or dates. Supports two-way binding with `[(value)]`. */
  readonly value = model<BsDateValue>(null);
  protected get emptyValue(): BsDateValue {
    return this.selectionMode() === 'single' ? null : [];
  }

  /** How dates are selected. */
  readonly selectionMode = input<BsDateSelectionMode>('single');
  /** Earliest selectable date, as `YYYY-MM-DD`. */
  readonly min = input<string | null>(null);
  /** Latest selectable date, as `YYYY-MM-DD`. */
  readonly max = input<string | null>(null);
  /** Returns true for dates that can't be selected, such as weekends. */
  readonly dateDisabled = input<((iso: string) => boolean) | null>(null);
  /** First day of the week: 0 for Sunday, 1 for Monday. */
  readonly firstWeekday = input(this.config.firstWeekday ?? 1, { transform: numberAttribute });
  /** Number of months shown side by side. */
  readonly monthsCount = input(this.config.monthsCount ?? 1, { transform: numberAttribute });
  /**
   * Locale for month and day names, such as `en-US`. Defaults to Angular's `LOCALE_ID`;
   * `undefined` uses the browser's language.
   */
  readonly locale = input<string | undefined>(this.config.locale ?? this.localeId);
  /**
   * Forces a color mode for the calendar: `light` or `dark`, or `auto` to follow the
   * operating system.
   */
  readonly colorMode = input<BsCalendarColorMode>(null);
  /** Accessible name of the previous month button. */
  readonly prevLabel = input(this.config.prevLabel ?? 'Previous month');
  /** Accessible name of the next month button. */
  readonly nextLabel = input(this.config.nextLabel ?? 'Next month');
  /** Hides the neighboring months' days. */
  readonly hideOutsideDays = input(this.config.hideOutsideDays ?? false, {
    transform: booleanAttribute,
  });
  /** Shows the week numbers before each week. */
  readonly weekNumbers = input(this.config.weekNumbers ?? false, { transform: booleanAttribute });
  /** How weeks are numbered: ISO 8601 or from 1 January. */
  readonly weekNumbering = input<BsWeekNumbering>(this.config.weekNumbering ?? 'iso');
  /** Accessible name of the week numbers column. */
  readonly weekLabel = input(this.config.weekLabel ?? 'Week');
  /** Makes the month in the header a button that shows the months to pick from. */
  readonly monthSelection = input(this.config.monthSelection ?? true, {
    transform: booleanAttribute,
  });
  /** Makes the year in the header a button that shows the years to pick from. */
  readonly yearSelection = input(this.config.yearSelection ?? true, {
    transform: booleanAttribute,
  });
  /** Description of the month button in the header. */
  readonly monthSelectionLabel = input(this.config.monthSelectionLabel ?? 'Choose month');
  /** Description of the year button in the header. */
  readonly yearSelectionLabel = input(this.config.yearSelectionLabel ?? 'Choose year');
  /** Accessible name of the previous button while years are shown. */
  readonly prevYearsLabel = input(this.config.prevYearsLabel ?? 'Previous years');
  /** Accessible name of the next button while years are shown. */
  readonly nextYearsLabel = input(this.config.nextYearsLabel ?? 'Next years');
  /**
   * Shows years as Japanese era years (Wareki) followed by the Gregorian year, such as
   * 令和8年（2026）, in the header and the year view. Era names come from
   * `Intl.DateTimeFormat`'s `japanese` calendar in the calendar's `locale`, so use a
   * Japanese locale such as `ja-JP` for 令和; other locales show names such as Reiwa.
   */
  readonly wareki = input(this.config.wareki ?? false, { transform: booleanAttribute });
  /** Returns classes for a date's button, such as `fg-danger` for holidays. */
  readonly dateClass = input<BsDateClass | null>(null);
  /**
   * Returns a description of a date, such as a holiday's name. It is added to the date's
   * accessible name and shown as a tooltip.
   */
  readonly dateDescription = input<BsDateDescription | null>(null);
  /** Shows a Today button below the dates, which selects today. */
  readonly todayButton = input(this.config.todayButton ?? false, { transform: booleanAttribute });
  /** Shows a Clear button below the dates, which clears the selection. */
  readonly clearButton = input(this.config.clearButton ?? false, { transform: booleanAttribute });
  /** Text of the Today button. */
  readonly todayLabel = input(this.config.todayLabel ?? 'Today');
  /** Text of the Clear button. */
  readonly clearLabel = input(this.config.clearLabel ?? 'Clear');
  /** Announced to screen readers after a range's start date is picked. */
  readonly rangeEndLabel = input(this.config.rangeEndLabel ?? 'Choose an end date.');
  /**
   * Content shown below the dates, such as buttons for date presets. The template gets
   * the value, and a `select` function that selects dates and completes the selection.
   */
  readonly footer = input<TemplateRef<BsCalendarFooterContext> | null>(null);

  /** Emits when the user completes a selection: a date, a range's end date, or an action. */
  readonly selectionComplete = output<BsDateValue>();

  protected readonly today = toIsoDate(
    new Date().getFullYear(),
    new Date().getMonth(),
    new Date().getDate(),
  );
  private readonly dates = computed(() => selectedDates(this.value()));
  /**
   * First day of the first month shown. Follows the value unless one of its dates is
   * already in view or it was cleared.
   */
  protected readonly view = linkedSignal<string[], string>({
    source: this.dates,
    computation: (dates, previous) => {
      if (previous && (!dates.length || dates.some((iso) => this.isInView(iso, previous.value)))) {
        return previous.value;
      }
      return monthStart(dates[0] ?? this.today);
    },
  });
  /** Date that is in the tab order and gets focus. */
  protected readonly focused = linkedSignal<string[], string>({
    source: this.dates,
    computation: (dates, previous) =>
      // Only a change of the dates resets it: `moveView` keeps the day when the view moves.
      previous && untracked(() => this.isInView(previous.value))
        ? previous.value
        : (dates[0] ?? this.today),
  });
  /** Date in the tab order: always a day of the months in view. */
  protected readonly tabStop = computed(() => {
    const view = this.view();
    const inView = (iso: string) => this.isInView(iso, view);
    const focused = this.focused();
    if (inView(focused)) {
      return focused;
    }
    return this.dates().find(inView) ?? (inView(this.today) ? this.today : view);
  });
  protected readonly hovered = signal<string | null>(null);
  private focusPending = false;
  /** Whether the grid is switching, which removes the focused button. */
  private switching = false;
  protected readonly idPrefix = uniqueId('bs-calendar');

  /** The grid of months or years shown instead of the days, if any. */
  protected readonly picker = signal<CalendarPicker | null>(null);
  /** Index of the month column whose header opened the picker. */
  protected pickerColumn = 0;
  /** Month whose header opened the picker: it is shown selected. */
  protected readonly pickerTarget = signal({ year: 0, month: 0 });
  /** Year of the months shown, or the focused year among the years shown. */
  protected readonly pickerYear = signal(0);
  /** Focused month (0 to 11) among the months shown. */
  protected readonly pickerFocusMonth = signal(0);
  /** First of the years shown. */
  private readonly yearsStart = signal(0);
  /** Size of the days grid, kept while the picker is shown so the calendar doesn't jump. */
  protected readonly pickerSize = signal<{
    width: number;
    height: number;
    /** Height of the days below the header, which the scrolling list of era years fills. */
    content: number | null;
  } | null>(null);

  protected readonly yearsRange = computed(() => {
    const start = this.yearsStart();
    const end = start + YEARS_PER_PAGE - 1;
    return this.wareki()
      ? `${this.yearLabel(start, 11)} – ${this.yearLabel(end, 11)}`
      : `${start} – ${end}`;
  });
  /** Years per row in the year view. */
  protected readonly yearColumns = computed(() =>
    this.wareki() ? WAREKI_YEAR_COLUMNS : YEAR_COLUMNS,
  );

  protected readonly monthRows = computed(() => {
    const year = this.pickerYear();
    const target = this.pickerTarget();
    const short = new Intl.DateTimeFormat(this.locale(), { month: 'short' });
    const cells = Array.from({ length: 12 }, (_, month): PickerCell => {
      const date = localDate(year, month, 1);
      return {
        value: month,
        label: short.format(date),
        disabled: this.isSpanDisabled(toIsoDate(year, month, 1), toIsoDate(year, month + 1, 0)),
        selected: year === target.year && month === target.month,
      };
    });
    return chunk(cells, MONTH_COLUMNS);
  });

  protected readonly yearRows = computed(() => {
    const start = this.yearsStart();
    const target = this.pickerTarget();
    const cells = Array.from({ length: YEARS_PER_PAGE }, (_, i): PickerCell => {
      const year = start + i;
      // A year with two eras, such as 2019, is named after the era it ends in (令和元年).
      return {
        value: year,
        label: this.yearLabel(year, 11),
        disabled: this.isSpanDisabled(toIsoDate(year, 0, 1), toIsoDate(year, 11, 31)),
        selected: year === target.year,
      };
    });
    return chunk(cells, this.yearColumns());
  });

  protected readonly weekDays = computed(() => {
    const locale = this.locale();
    const short = new Intl.DateTimeFormat(locale, { weekday: 'short' });
    const long = new Intl.DateTimeFormat(locale, { weekday: 'long' });
    // 2023-01-01 was a Sunday.
    return Array.from({ length: 7 }, (_, i) => {
      const date = localDate(2023, 0, 1 + ((i + this.firstWeekday()) % 7));
      return { short: short.format(date), long: long.format(date) };
    });
  });

  /** Adds a column for the week numbers to Bootstrap's seven-column rows. */
  protected readonly gridColumns = computed(() =>
    this.weekNumbers() ? '1.5rem repeat(7, 1fr)' : null,
  );

  protected readonly months = computed<CalendarMonth[]>(() => {
    const start = requireDate(this.view());
    const count = Math.max(1, this.monthsCount());
    const outside = count === 1 && !this.hideOutsideDays();
    return Array.from({ length: count }, (_, i) => {
      const year = localDate(start.getFullYear(), start.getMonth() + i, 1).getFullYear();
      const month = localDate(start.getFullYear(), start.getMonth() + i, 1).getMonth();
      const offset = (localDate(year, month, 1).getDay() - this.firstWeekday() + 7) % 7;
      const length = localDate(year, month + 1, 0).getDate();
      const cells = Math.ceil((offset + length) / 7) * 7;
      const days = Array.from({ length: cells }, (_, cell): CalendarDay | null => {
        const day = cell - offset + 1;
        const date = localDate(year, month, day);
        const kind = day < 1 ? 'prev' : day > length ? 'next' : null;
        if (kind && !outside) {
          return null;
        }
        return { iso: toIsoDate(year, month, day), day: date.getDate(), month: kind };
      });
      const weeks = Array.from({ length: cells / 7 }, (_, w) => ({
        number: weekNumber(
          localDate(year, month, w * 7 - offset + 1),
          this.firstWeekday(),
          this.weekNumbering(),
        ),
        days: days.slice(w * 7, w * 7 + 7),
      }));
      return { id: `${this.idPrefix}-${year}-${month}`, year, month, weeks };
    });
  });

  constructor() {
    super();
    afterRenderEffect(() => {
      this.focused();
      if (this.focusPending) {
        this.focusPending = false;
        this.focusDate();
      }
    });
  }

  /** Moves focus into the calendar, to the selected date or today. */
  focus(): void {
    if (!this.focusDate()) {
      afterNextRender(() => this.focusDate(), { injector: this.injector });
    }
  }

  /**
   * Selects dates and completes the selection, as if the user picked them: emits
   * `valueChange` and `selectionComplete`, and shows the first date.
   */
  select(value: BsDateValue): void {
    if (this.isDisabled()) {
      return;
    }
    const dates = [...new Set(selectedDates(value))].sort();
    let next: BsDateValue;
    switch (this.selectionMode()) {
      case 'single':
        next = dates[0] ?? null;
        break;
      case 'multiple':
        next = dates;
        break;
      case 'range': {
        // A range has both dates, so one date selects a one-day range.
        const start = dates[0];
        next = start ? [start, dates.at(-1) ?? start] : [];
        break;
      }
    }
    this.updateValue(next);
    const first = selectedDates(next)[0];
    if (first) {
      this.focused.set(first);
    }
    this.markTouched();
    this.selectionComplete.emit(next);
  }

  /** Selects today: alone, as a one-day range, or added to multiple dates. */
  protected selectToday(): void {
    const mode = this.selectionMode();
    this.select(
      mode === 'single'
        ? this.today
        : mode === 'range'
          ? [this.today, this.today]
          : [...this.dates(), this.today],
    );
  }

  protected readonly footerContext = computed<BsCalendarFooterContext>(() => ({
    $implicit: this.value(),
    select: (value) => this.select(value),
  }));

  /** Tells screen readers to pick an end date while a range has only its start. */
  protected readonly rangeStatus = computed(() =>
    this.selectionMode() === 'range' && this.dates().length === 1 ? this.rangeEndLabel() : '',
  );

  protected dateClasses(iso: string): string | string[] | null {
    return this.dateClass()?.(iso) ?? null;
  }

  protected describeDate(iso: string): string | null {
    const description = this.dateDescription()?.(iso)?.trim();
    // An empty description adds nothing.
    if (!description) {
      return null;
    }
    return description;
  }

  /** Whether a date can't be selected because of `min`, `max` or `dateDisabled`. */
  isDateDisabled(iso: string): boolean {
    const min = this.min();
    const max = this.max();
    return (!!min && iso < min) || (!!max && iso > max) || !!this.dateDisabled()?.(iso);
  }

  /** Created once per locale, because the grid labels every day on each render. */
  private readonly monthFormat = computed(
    () => new Intl.DateTimeFormat(this.locale(), { month: 'long' }),
  );
  private readonly dateFormat = computed(
    () => new Intl.DateTimeFormat(this.locale(), { dateStyle: 'full' }),
  );

  protected monthName(month: { year: number; month: number }): string {
    return this.monthFormat().format(localDate(month.year, month.month, 1));
  }

  /** Formats Japanese era years, and whether to use full-width brackets. */
  private readonly eraFormat = computed(() => {
    if (!this.wareki()) {
      return null;
    }
    const format = new Intl.DateTimeFormat(this.locale(), {
      calendar: 'japanese',
      era: 'long',
      year: 'numeric',
    });
    return { format, japanese: format.resolvedOptions().locale.startsWith('ja') };
  });

  /** The Japanese era year of a month, such as 令和8年, and its Gregorian year in brackets. */
  private eraYear(year: number, month: number): { name: string; gregorian: string } | null {
    const era = this.eraFormat();
    if (!era) {
      return null;
    }
    return {
      name: era.format.format(localDate(year, month, 1)),
      gregorian: era.japanese ? `（${year}）` : `(${year})`,
    };
  }

  /** The year shown in the header: `2026`, or `令和8年（2026）` with `wareki`. */
  protected yearLabel(year: number, month: number): string {
    const era = this.eraYear(year, month);
    if (!era) {
      return String(year);
    }
    return this.eraFormat()?.japanese ? era.name + era.gregorian : `${era.name} ${era.gregorian}`;
  }

  protected dateLabel(iso: string): string {
    const label = this.dateFormat().format(requireDate(iso));
    const description = this.describeDate(iso);
    return description ? `${label}, ${description}` : label;
  }

  protected selectedState(iso: string): string | null {
    const dates = this.dates();
    if (this.selectionMode() !== 'range') {
      return dates.includes(iso) ? '' : null;
    }
    const start = dates[0];
    if (!start) {
      return null;
    }
    const end = dates[1] ?? start;
    if (iso < start || iso > end) {
      return null;
    }
    if (start === end) {
      return 'first-and-last';
    }
    return iso === start ? 'first' : iso === end ? 'last' : 'middle';
  }

  protected hoverState(iso: string): string | null {
    const dates = this.dates();
    const hovered = this.hovered();
    const selected = dates[0];
    if (this.selectionMode() !== 'range' || dates.length !== 1 || !selected || !hovered) {
      return null;
    }
    const [from, to] = [selected, hovered].sort() as [string, string];
    if (iso < from || iso > to || from === to) {
      return null;
    }
    return iso === from ? 'first' : iso === to ? 'last' : '';
  }

  /**
   * Whether the previous (-1) or next (1) button shows any date that `min` and `max`
   * allow: the month before or after those in view, or the page of years.
   */
  protected canMove(direction: -1 | 1): boolean {
    const min = this.min();
    const max = this.max();
    if (this.picker() === 'years') {
      const start = this.yearsStart();
      return direction < 0
        ? start > FIRST_YEAR && (!min || toIsoDate(start - 1, 11, 31) >= min)
        : !max || toIsoDate(start + YEARS_PER_PAGE, 0, 1) <= max;
    }
    const view = this.view();
    return direction < 0
      ? view > FIRST_DAY && (!min || addDays(view, -1) >= min)
      : !max || addMonths(view, Math.max(1, this.monthsCount())) <= max;
  }

  protected move(direction: -1 | 1): void {
    if (!this.canMove(direction)) {
      return;
    }
    if (this.picker() === 'years') {
      this.moveYears(direction);
    } else {
      this.moveView(direction);
    }
  }

  protected moveView(months: number): void {
    const view = addMonths(this.view(), months);
    if (view < FIRST_DAY) {
      return;
    }
    this.view.set(view);
    const focused = this.focused();
    if (!this.isInView(focused)) {
      this.focused.set(addMonths(focused, months));
    }
  }

  protected pick(iso: string): void {
    if (this.isDisabled() || this.isDateDisabled(iso)) {
      return;
    }
    this.focused.set(iso);
    const dates = this.dates();
    switch (this.selectionMode()) {
      case 'single':
        this.updateValue(iso);
        this.selectionComplete.emit(iso);
        break;
      case 'multiple':
        this.updateValue(
          dates.includes(iso) ? dates.filter((d) => d !== iso) : [...dates, iso].sort(),
        );
        break;
      case 'range':
        if (dates.length === 1) {
          const range = [dates[0] ?? iso, iso].sort();
          this.updateValue(range);
          this.selectionComplete.emit(range);
        } else {
          this.updateValue([iso]);
        }
        break;
    }
    this.markTouched();
  }

  protected onFocusout(event: FocusEvent): void {
    if (this.switching && !event.relatedTarget) {
      // The focused button is removed when switching between days, months and years.
      return;
    }
    const next = event.relatedTarget;
    if (!(next instanceof Node) || !this.element.contains(next)) {
      this.markTouched();
    }
  }

  protected onKeydown(event: KeyboardEvent, iso: string): void {
    if (hasShortcutModifier(event)) {
      return;
    }
    const weekday = (requireDate(iso).getDay() - this.firstWeekday() + 7) % 7;
    let next: string;
    let step: (candidate: string) => string;
    switch (event.key) {
      case 'ArrowLeft':
        step = (d) => addDays(d, this.isRtl() ? 1 : -1);
        next = step(iso);
        break;
      case 'ArrowRight':
        step = (d) => addDays(d, this.isRtl() ? -1 : 1);
        next = step(iso);
        break;
      case 'ArrowUp':
        step = (d) => addDays(d, -7);
        next = step(iso);
        break;
      case 'ArrowDown':
        step = (d) => addDays(d, 7);
        next = step(iso);
        break;
      case 'Home':
        step = (d) => addDays(d, 1);
        next = addDays(iso, -weekday);
        break;
      case 'End':
        step = (d) => addDays(d, -1);
        next = addDays(iso, 6 - weekday);
        break;
      case 'PageUp':
        step = (d) => addMonths(d, event.shiftKey ? -12 : -1);
        next = step(iso);
        break;
      case 'PageDown':
        step = (d) => addMonths(d, event.shiftKey ? 12 : 1);
        next = step(iso);
        break;
      default:
        return;
    }
    event.preventDefault();
    next = this.skipDisabled(iso, next, step);
    if (next === this.focused()) {
      // The signal won't change, so focus the date now rather than after a render.
      this.focusDate();
    } else {
      this.focusPending = true;
      this.focused.set(next);
    }
    if (!this.isInView(next)) {
      const date = requireDate(next);
      const first = requireDate(this.view());
      const forward = date > first;
      const count = Math.max(1, this.monthsCount());
      this.view.set(
        forward
          ? toIsoDate(date.getFullYear(), date.getMonth() - count + 1, 1)
          : toIsoDate(date.getFullYear(), date.getMonth(), 1),
      );
    }
  }

  /** Shows the months or years to pick from, or the days again if they are shown. */
  protected togglePicker(picker: CalendarPicker, column: number): void {
    if (this.picker() === picker) {
      this.closePicker();
      return;
    }
    if (!this.picker()) {
      const grid = this.element.querySelector('[data-vc="grid"]');
      const rect = grid?.getBoundingClientRect();
      const content = grid?.querySelector('[data-vc="content"]')?.getBoundingClientRect();
      this.pickerSize.set(
        rect
          ? {
              width: rect.width,
              height: rect.height,
              content: content?.height ?? null,
            }
          : null,
      );
      this.pickerColumn = column;
      const month = requireDate(addMonths(this.view(), column));
      this.pickerTarget.set({ year: month.getFullYear(), month: month.getMonth() });
      this.pickerYear.set(month.getFullYear());
      this.pickerFocusMonth.set(month.getMonth());
    }
    if (picker === 'years') {
      this.yearsStart.set(Math.max(FIRST_YEAR, this.pickerYear() - Math.floor(YEARS_PER_PAGE / 2)));
    }
    this.picker.set(picker);
    this.afterRender(() => {
      this.focusPicker();
      this.centerYear();
    });
  }

  /** Shows the previous or next page of years. */
  protected moveYears(pages: number): void {
    this.yearsStart.update((start) => Math.max(FIRST_YEAR, start + pages * YEARS_PER_PAGE));
    this.pickerYear.update((year) => Math.max(FIRST_YEAR, year + pages * YEARS_PER_PAGE));
    this.afterRender(() => this.centerYear());
  }

  protected pickMonth(cell: PickerCell): void {
    if (!cell.disabled) {
      this.showMonth(this.pickerYear(), cell.value);
    }
  }

  protected pickYear(cell: PickerCell): void {
    if (!cell.disabled) {
      this.showMonth(cell.value, this.pickerTarget().month);
    }
  }

  protected onHostKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape' && this.picker()) {
      // Return to the days rather than letting a datepicker close its popup.
      event.preventDefault();
      event.stopImmediatePropagation();
      this.closePicker();
    }
  }

  /** Moves focus among the months or years, which form a grid like the days. */
  protected onPickerKeydown(event: KeyboardEvent, value: number): void {
    if (hasShortcutModifier(event)) {
      return;
    }
    const months = this.picker() === 'months';
    const columns = months ? MONTH_COLUMNS : this.yearColumns();
    const page = months ? 12 : YEARS_PER_PAGE;
    // In a list of one year per row, Home and End go to the first and last year shown.
    const row = columns === 1 ? page : columns;
    const column = (months ? value : value - this.yearsStart()) % row;
    let step: number;
    switch (event.key) {
      case 'ArrowLeft':
        step = this.isRtl() ? 1 : -1;
        break;
      case 'ArrowRight':
        step = this.isRtl() ? -1 : 1;
        break;
      case 'ArrowUp':
        step = -columns;
        break;
      case 'ArrowDown':
        step = columns;
        break;
      case 'Home':
        step = -column;
        break;
      case 'End':
        step = row - 1 - column;
        break;
      case 'PageUp':
        step = -page;
        break;
      case 'PageDown':
        step = page;
        break;
      default:
        return;
    }
    event.preventDefault();
    if (!step) {
      return;
    }
    if (months) {
      // A move before January of the first year stops there.
      const total = Math.max(FIRST_YEAR * 12, this.pickerYear() * 12 + value + step);
      this.pickerYear.set(Math.floor(total / 12));
      this.pickerFocusMonth.set(((total % 12) + 12) % 12);
    } else {
      // A move before the first year stops there, on the first page of years.
      const year = Math.max(FIRST_YEAR, value + step);
      const start = this.yearsStart();
      this.pickerYear.set(year);
      this.yearsStart.set(
        Math.max(FIRST_YEAR, start + Math.floor((year - start) / YEARS_PER_PAGE) * YEARS_PER_PAGE),
      );
    }
    this.afterRender(() => this.focusPicker());
  }

  /** Shows a month (clamped to `min` and `max`) in the picker's column, and the days again. */
  private showMonth(year: number, month: number): void {
    let start = toIsoDate(year, month, 1);
    const min = parseIsoDate(this.min());
    const max = parseIsoDate(this.max());
    if (min && addMonths(start, 1) <= toIsoDate(min.getFullYear(), min.getMonth(), min.getDate())) {
      start = toIsoDate(min.getFullYear(), min.getMonth(), 1);
    }
    if (max && start > toIsoDate(max.getFullYear(), max.getMonth(), max.getDate())) {
      start = toIsoDate(max.getFullYear(), max.getMonth(), 1);
    }
    const shown = requireDate(start);
    const day = requireDate(this.focused()).getDate();
    const lastDay = localDate(shown.getFullYear(), shown.getMonth() + 1, 0).getDate();
    this.view.set(addMonths(start, -this.pickerColumn));
    this.focused.set(toIsoDate(shown.getFullYear(), shown.getMonth(), Math.min(day, lastDay)));
    this.closePicker();
  }

  private closePicker(): void {
    this.picker.set(null);
    this.pickerSize.set(null);
    this.afterRender(() => this.focusDate());
  }

  /** Whether no date from `first` to `last` can be selected. */
  private isSpanDisabled(first: string, last: string): boolean {
    if (this.isDisabled()) {
      return true;
    }
    const min = this.min();
    const max = this.max();
    if ((!!min && last < min) || (!!max && first > max)) {
      return true;
    }
    return !this.spanHasSelectableDay(first, last);
  }

  /** Whether at least one date between `first` and `last` can be selected. */
  private spanHasSelectableDay(first: string, last: string): boolean {
    const [start, end] = first <= last ? [first, last] : [last, first];
    let iso = start;
    for (;;) {
      if (!this.isDateDisabled(iso)) {
        return true;
      }
      if (iso >= end) {
        return false;
      }
      iso = addDays(iso, 1);
    }
  }

  private skipDisabled(iso: string, next: string, step: (candidate: string) => string): string {
    if (this.isDisabled() || !parseIsoDate(next) || next < FIRST_DAY) {
      return iso;
    }
    if (!this.isDateDisabled(next)) {
      return next;
    }
    let candidate = next;
    for (let i = 0; i < 400; i++) {
      if (!this.isDateDisabled(candidate)) {
        return candidate;
      }
      const further = step(candidate);
      if (further === candidate || !parseIsoDate(further) || further < FIRST_DAY) {
        break;
      }
      candidate = further;
    }
    return iso;
  }

  private focusPicker(): void {
    const selector =
      this.picker() === 'months'
        ? `[data-vc-months-month="${this.pickerFocusMonth()}"]`
        : `[data-vc-years-year="${this.pickerYear()}"]`;
    this.element.querySelector<HTMLElement>(selector)?.focus();
  }

  /** Scrolls the list of Japanese era years so the focused year is in the middle. */
  private centerYear(): void {
    const list = this.element.querySelector<HTMLElement>('[data-vc="years"]');
    const year = list?.querySelector<HTMLElement>(`[data-vc-years-year="${this.pickerYear()}"]`);
    if (list && year && list.scrollHeight > list.clientHeight) {
      list.scrollTop = year.offsetTop - (list.clientHeight - year.offsetHeight) / 2;
    }
  }

  /** Runs a callback once the view has switched or moved, to focus a button in it. */
  private afterRender(callback: () => void): void {
    this.switching = true;
    afterNextRender(
      () => {
        this.switching = false;
        callback();
      },
      { injector: this.injector },
    );
  }

  private isInView(iso: string, start = this.view()): boolean {
    return iso >= start && iso < addMonths(start, Math.max(1, this.monthsCount()));
  }

  private focusDate(): boolean {
    const button = this.element.querySelector<HTMLElement>(
      `[data-vc-date-btn][data-iso="${this.tabStop()}"]`,
    );
    button?.focus();
    return !!button;
  }

  private isRtl(): boolean {
    return getComputedStyle(this.element).direction === 'rtl';
  }
}

/**
 * Whether Alt, Ctrl or Cmd is held, so the key is a shortcut, such as Alt+Left for Back,
 * that belongs to the browser. Shift is kept: Shift+PageUp moves by a year.
 */
function hasShortcutModifier(event: KeyboardEvent): boolean {
  return event.altKey || event.ctrlKey || event.metaKey;
}

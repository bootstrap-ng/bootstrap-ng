import { Component } from '@angular/core';
import { DocsPage, DocsPageData } from '../../../shared/page';
import { DatepickerBasicExample } from './examples/basic';
import basicHtml from './examples/basic.html' with { loader: 'text' };
// @ts-expect-error The text loader returns the file's source, not the module.
import basicTs from './examples/basic.ts' with { loader: 'text' };
import { DatepickerFieldExample } from './examples/field';
import fieldHtml from './examples/field.html' with { loader: 'text' };
import { DatepickerIconExample } from './examples/icon';
import iconHtml from './examples/icon.html' with { loader: 'text' };
import { DatepickerActionsExample } from './examples/actions';
import actionsHtml from './examples/actions.html' with { loader: 'text' };
import { DatepickerFooterExample } from './examples/footer';
import footerHtml from './examples/footer.html' with { loader: 'text' };
// @ts-expect-error The text loader returns the file's source, not the module.
import footerTs from './examples/footer.ts' with { loader: 'text' };
import { DatepickerHolidaysExample } from './examples/holidays';
import holidaysHtml from './examples/holidays.html' with { loader: 'text' };
// @ts-expect-error The text loader returns the file's source, not the module.
import holidaysTs from './examples/holidays.ts' with { loader: 'text' };
import { DatepickerPresetsExample } from './examples/presets';
import presetsHtml from './examples/presets.html' with { loader: 'text' };
// @ts-expect-error The text loader returns the file's source, not the module.
import presetsTs from './examples/presets.ts' with { loader: 'text' };
import { DatepickerToggleExample } from './examples/toggle';
import toggleHtml from './examples/toggle.html' with { loader: 'text' };
import { DatepickerMinMaxExample } from './examples/min-max';
import min_maxHtml from './examples/min-max.html' with { loader: 'text' };
// @ts-expect-error The text loader returns the file's source, not the module.
import min_maxTs from './examples/min-max.ts' with { loader: 'text' };
import { DatepickerMonthYearExample } from './examples/month-year';
import month_yearHtml from './examples/month-year.html' with { loader: 'text' };
// @ts-expect-error The text loader returns the file's source, not the module.
import month_yearTs from './examples/month-year.ts' with { loader: 'text' };
import { DatepickerMultipleExample } from './examples/multiple';
import multipleHtml from './examples/multiple.html' with { loader: 'text' };
// @ts-expect-error The text loader returns the file's source, not the module.
import multipleTs from './examples/multiple.ts' with { loader: 'text' };
import { DatepickerRangeExample } from './examples/range';
import rangeHtml from './examples/range.html' with { loader: 'text' };
// @ts-expect-error The text loader returns the file's source, not the module.
import rangeTs from './examples/range.ts' with { loader: 'text' };
import { DatepickerFirstWeekdayExample } from './examples/first-weekday';
import first_weekdayHtml from './examples/first-weekday.html' with { loader: 'text' };
import { DatepickerWeekNumbersExample } from './examples/week-numbers';
import week_numbersHtml from './examples/week-numbers.html' with { loader: 'text' };
import { DatepickerTypedExample } from './examples/typed';
import typedHtml from './examples/typed.html' with { loader: 'text' };
// @ts-expect-error The text loader returns the file's source, not the module.
import typedTs from './examples/typed.ts' with { loader: 'text' };
import { DatepickerWarekiExample } from './examples/wareki';
import warekiHtml from './examples/wareki.html' with { loader: 'text' };
// @ts-expect-error The text loader returns the file's source, not the module.
import warekiTs from './examples/wareki.ts' with { loader: 'text' };
import { DatepickerPlacementExample } from './examples/placement';
import placementHtml from './examples/placement.html' with { loader: 'text' };
import { DatepickerSizesExample } from './examples/sizes';
import sizesHtml from './examples/sizes.html' with { loader: 'text' };
import { DatepickerButtonExample } from './examples/button';
import buttonHtml from './examples/button.html' with { loader: 'text' };
// @ts-expect-error The text loader returns the file's source, not the module.
import buttonTs from './examples/button.ts' with { loader: 'text' };
import { DatepickerInlineExample } from './examples/inline';
import inlineHtml from './examples/inline.html' with { loader: 'text' };
// @ts-expect-error The text loader returns the file's source, not the module.
import inlineTs from './examples/inline.ts' with { loader: 'text' };
import { DatepickerDarkExample } from './examples/dark';
import darkHtml from './examples/dark.html' with { loader: 'text' };
import { DatepickerKeyboardExample } from './examples/keyboard';
import keyboardHtml from './examples/keyboard.html' with { loader: 'text' };

const PAGE: DocsPageData = {
  title: 'Datepicker',
  lead: 'A calendar and date picker popup, opened from an input or a button, with range selection, multiple months and more.',
  bootstrapDocs: 'https://getbootstrap.com/docs/6.0/forms/datepicker/',
  sections: [
    {
      id: 'overview',
      title: 'Overview',
      description:
        'Add <code>bsDatepicker</code> to a text input. The calendar opens below it on focus or click, and closes after you pick a date, on <kbd>Escape</kbd>, on a click outside, or when focus leaves it. <kbd>↓</kbd> moves focus into the calendar. The value is an ISO date (<code>YYYY-MM-DD</code>), which the input shows and accepts when typed. On macOS and iPadOS the input gets <code>inputmode="numeric"</code>, so the iPad on-screen keyboard shows the keys a date needs; iPhones keep the default keyboard. Unlike Bootstrap’s datepicker, the calendar is rendered by Angular, with no Vanilla Calendar Pro dependency.',
      example: DatepickerBasicExample,
      html: basicHtml,
      ts: basicTs,
    },
    {
      id: 'with-form-field',
      title: 'With form field',
      description:
        'Use a <a href="forms/field">form field</a> for a label, description and validation feedback.',
      example: DatepickerFieldExample,
      html: fieldHtml,
    },
    {
      id: 'with-icon',
      title: 'With icon',
      description:
        'Put the input in a <a href="forms/form-adorn">form adorn</a> with <code>end</code> for a calendar icon on the right. The calendar lines up with the adorn.',
      example: DatepickerIconExample,
      html: iconHtml,
    },
    {
      id: 'calendar-button',
      title: 'Input with calendar button',
      description:
        'Add a button with <code>bsDatepickerToggle</code>, set to the input’s <code>bsDatepicker</code>, to open the calendar from an icon, and set <code>openOnFocus="false"</code> on the input so the calendar doesn’t cover what is being typed. The button opens the calendar and moves focus into it, and focus returns to it when a date is picked. <kbd>↓</kbd> in the input still opens the calendar. Give the button an accessible name. A <code>bsFormAdorn</code> is a label and can’t hold a button, so use a <code>div</code> with <code>.form-control.form-adorn</code>.',
      example: DatepickerToggleExample,
      html: toggleHtml,
    },
    {
      id: 'min-max-dates',
      title: 'Min and max dates',
      description:
        'Restrict the selectable dates with <code>min</code> and <code>max</code>, or with a <code>dateDisabled</code> function, such as one that disables weekends. The <a href="#api-date-helpers">date helpers</a> turn the ISO dates it receives into <code>Date</code> objects.',
      example: DatepickerMinMaxExample,
      html: min_maxHtml,
      ts: min_maxTs,
    },
    {
      id: 'holidays',
      title: 'Holidays',
      description:
        'Mark dates without disabling them with <code>dateClass</code>, a function that returns classes for a date’s button, such as utilities like <code>.fg-danger</code>. Color alone doesn’t tell everyone why a date stands out, so also set <code>dateDescription</code>: its text, such as the holiday’s name, is added to the date’s accessible name and shown as a tooltip.',
      example: DatepickerHolidaysExample,
      html: holidaysHtml,
      ts: holidaysTs,
    },
    {
      id: 'typed-dates',
      title: 'Typed dates',
      description:
        'Inputs accept dates typed as <code>YYYY-MM-DD</code>, and in the format <code>dateFormat</code> options show, such as <code>27/11/2026</code> or <code>Nov 27, 2026</code>. With <code>wareki</code>, they also accept Japanese era dates such as 令和8年11月27日. For other formats, such as one a <code>dateFormat</code> function shows, set <code>dateParser</code> to a function that returns the typed date as <code>YYYY-MM-DD</code>, or <code>null</code> to fall back to the built-in parsing. Typed dates are still checked against <code>min</code>, <code>max</code> and <code>dateDisabled</code>. Text that isn’t accepted is put back to the selected dates, and <code>textInvalid</code> emits it with the reason. Set <code>invalidBehavior="keep"</code> to leave it in the input to fix instead: the value becomes empty, <code>textError</code> gives the reason, and forms get a <code>bsDate</code> validation error, so <code>bsInvalidFeedback</code> shows.',
      example: DatepickerTypedExample,
      html: typedHtml,
      ts: typedTs,
    },
    {
      id: 'month-and-year',
      title: 'Month and year',
      description:
        'Click the month in the header to pick from the twelve months, or the year to pick from fifteen years at a time, like Bootstrap’s datepicker. The arrow buttons page through the years. Picking a month or a year shows its days again, and months and years outside <code>min</code> and <code>max</code> can’t be picked. This makes far-away dates, such as a date of birth, quick to reach. Set <code>monthSelection</code> or <code>yearSelection</code> to <code>false</code> on <code>bsCalendar</code>, or in <code>provideBsCalendarConfig()</code> for datepickers too, to show plain text instead.',
      example: DatepickerMonthYearExample,
      html: month_yearHtml,
      ts: month_yearTs,
    },
    {
      id: 'multiple-dates',
      title: 'Multiple dates',
      description:
        'Set <code>selectionMode="multiple"</code> to pick several dates. The value is an array, and the calendar stays open while you pick.',
      example: DatepickerMultipleExample,
      html: multipleHtml,
      ts: multipleTs,
    },
    {
      id: 'date-range',
      title: 'Date range',
      description:
        'Set <code>selectionMode="range"</code> to pick a start and an end date, and <code>monthsCount</code> to show months side by side. On screens narrower than 576px, the popup shows one month at a time. After the start date, screen readers hear “Choose an end date.” (set <code>rangeEndLabel</code> in <code>provideBsCalendarConfig()</code> to change it), and the calendar closes once both dates are picked.',
      example: DatepickerRangeExample,
      html: rangeHtml,
      ts: rangeTs,
    },
    {
      id: 'today-and-clear',
      title: 'Today and Clear buttons',
      description:
        'Add <code>todayButton</code> and <code>clearButton</code> for a row of buttons below the dates. Today selects today (as a one-day range in <code>range</code> mode, or adds it to <code>multiple</code> dates), Clear clears the value, and both close the calendar and return focus to the input. Change their text with <code>todayLabel</code> and <code>clearLabel</code> in <code>provideBsCalendarConfig()</code>, and show them on every datepicker with <code>provideBsDatepickerConfig({ todayButton: true, clearButton: true })</code>.',
      example: DatepickerActionsExample,
      html: actionsHtml,
    },
    {
      id: 'date-presets',
      title: 'Date presets',
      description:
        'Set the value from buttons next to the datepicker for common ranges, such as the last 7 days. <code>toIsoDate()</code> turns a local date into an ISO date, and rolls over days before the 1st. While the end date of a range is being picked, <code>endPlaceholder</code> on <code>bsDatepickerDisplay</code> shows the start date and a hint for the end date.',
      example: DatepickerPresetsExample,
      html: presetsHtml,
      ts: presetsTs,
    },
    {
      id: 'custom-footer',
      title: 'Custom footer',
      description:
        'Set <code>footer</code> to an <code>ng-template</code> to show your own content below the dates, such as presets inside the calendar. The template’s <code>select</code> function selects dates and closes the calendar, like picking a date, and its implicit value is the current value.',
      example: DatepickerFooterExample,
      html: footerHtml,
      ts: footerTs,
    },
    {
      id: 'first-day-of-week',
      title: 'First day of week',
      description:
        'Weeks start on Monday. Set <code>firstWeekday</code> to <code>0</code> to start on Sunday. Set <code>locale</code> for month and day names in another language.',
      example: DatepickerFirstWeekdayExample,
      html: first_weekdayHtml,
    },
    {
      id: 'week-numbers',
      title: 'Week numbers',
      description:
        'Add <code>weekNumbers</code> to show each week’s number before it. Weeks are numbered by ISO 8601, where week 1 holds the year’s first Thursday. Set <code>weekNumbering="simple"</code> to make week 1 the week holding 1 January, as in the US with <code>firstWeekday="0"</code>. The numbers are row headers of the date grid, so screen readers announce them with the dates.',
      example: DatepickerWeekNumbersExample,
      html: week_numbersHtml,
    },
    {
      id: 'japanese-era-years',
      title: 'Japanese era years',
      description:
        "Add <code>wareki</code> to show years as Japanese era years (和暦), followed by the Gregorian year, such as 令和8年（2026）. The year comes before the month in the header, and the year view lists era years one per row. A year with two eras, such as 2019, is named after the era it ends in. Era names come from <code>Intl.DateTimeFormat</code>’s <code>japanese</code> calendar in the <code>locale</code>, so set a Japanese locale such as <code>ja-JP</code>. Values stay ISO dates; to show the picked date with its era, set <code>dateFormat</code> to options with <code>calendar: 'japanese'</code>.",
      example: DatepickerWarekiExample,
      html: warekiHtml,
      ts: warekiTs,
    },
    {
      id: 'placement',
      title: 'Placement',
      description:
        'Set <code>placement</code> to open the calendar elsewhere. It flips when there isn’t room.',
      example: DatepickerPlacementExample,
      html: placementHtml,
    },
    {
      id: 'sizes',
      title: 'Sizes',
      description:
        'Set <code>size</code> to <code>sm</code> or <code>lg</code> to add <code>.form-control-sm</code> or <code>.form-control-lg</code>, like a <a href="forms/form-control#sizes">form control</a>. Set a default for every datepicker with <code>provideBsDatepickerConfig({ size: \'sm\' })</code>. Button datepickers ignore it; size them with the button’s own <code>size</code>.',
      example: DatepickerSizesExample,
      html: sizesHtml,
    },
    {
      id: 'button-trigger',
      title: 'Button trigger',
      description:
        'Use <code>bsDatepicker</code> on a button, for example for a dashboard date filter. A click opens the calendar and moves focus into it. Put the text in a <code>bsDatepickerDisplay</code> element to keep icons when a date is picked. Buttons show dates in the locale’s medium format; change it with <code>dateFormat</code>.',
      example: DatepickerButtonExample,
      html: buttonHtml,
      ts: buttonTs,
    },
    {
      id: 'inline-mode',
      title: 'Inline mode',
      description:
        'Use <code>bsCalendar</code> for an always-visible calendar. It takes the same options and binds to forms the same way.',
      example: DatepickerInlineExample,
      html: inlineHtml,
      ts: inlineTs,
    },
    {
      id: 'dark-mode',
      title: 'Dark mode',
      description:
        'The calendar is rendered next to its input, so it follows the surrounding color mode. Set <code>colorMode</code> to <code>light</code> or <code>dark</code> to force one for the calendar only, or to <code>auto</code> to follow the operating system.',
      example: DatepickerDarkExample,
      html: darkHtml,
    },
    {
      id: 'accessibility',
      title: 'Accessibility',
      description:
        'The trigger has <code>aria-haspopup="dialog"</code> and <code>aria-expanded</code>, and the popup is a labeled dialog. Dates form an ARIA grid with one date in the tab order: <kbd>←</kbd> <kbd>→</kbd> move by day, <kbd>↑</kbd> <kbd>↓</kbd> by week, <kbd>Home</kbd> and <kbd>End</kbd> to the start and end of the week, <kbd>Page Up</kbd> and <kbd>Page Down</kbd> by month, and with <kbd>Shift</kbd> by year. Each date is labeled with its full date, today has <code>aria-current="date"</code>, and the month heading is announced when it changes. The month and year buttons in the header are described as “Choose month” and “Choose year”, and move focus into a grid of months or years that works the same way: arrow keys move by one and by row, <kbd>Home</kbd> and <kbd>End</kbd> to the start and end of the row, and <kbd>Page Up</kbd> and <kbd>Page Down</kbd> by a year or a page of years. <kbd>Enter</kbd> picks one and <kbd>Escape</kbd> returns to the days, without closing the popup.',
      example: DatepickerKeyboardExample,
      html: keyboardHtml,
    },
  ],
  api: [
    {
      name: 'BsDatepicker',
      selector: 'input[bsDatepicker], button[bsDatepicker]',
      exportAs: 'bsDatepicker',
      inputs: [
        {
          name: 'value',
          type: 'BsDateValue',
          default: 'null',
          description: 'ISO date, or an array of them with multiple and range. Supports [(value)].',
        },
        {
          name: 'selectionMode',
          type: "'single' | 'multiple' | 'range'",
          default: "'single'",
          description: 'How dates are selected.',
        },
        {
          name: 'min',
          type: 'string | null',
          default: 'null',
          description: 'Earliest selectable date, as YYYY-MM-DD.',
        },
        {
          name: 'max',
          type: 'string | null',
          default: 'null',
          description: 'Latest selectable date, as YYYY-MM-DD.',
        },
        {
          name: 'dateDisabled',
          type: '((iso: string) => boolean) | null',
          default: 'null',
          description: 'Returns true for dates that can’t be selected.',
        },
        {
          name: 'firstWeekday',
          type: 'number',
          default: '1',
          description: 'First day of the week: 0 for Sunday, 1 for Monday.',
        },
        {
          name: 'monthsCount',
          type: 'number',
          default: '1',
          description: 'Number of months shown side by side.',
        },
        {
          name: 'weekNumbers',
          type: 'boolean',
          default: 'false',
          description: 'Shows the week numbers before each week.',
        },
        {
          name: 'weekNumbering',
          type: "'iso' | 'simple'",
          default: "'iso'",
          description: 'How weeks are numbered: ISO 8601, or from the week holding 1 January.',
        },
        {
          name: 'wareki',
          type: 'boolean',
          default: 'false',
          description: 'Shows years as Japanese era years, such as 令和8年（2026）.',
        },
        {
          name: 'locale',
          type: 'string | undefined',
          default: 'LOCALE_ID',
          description:
            'Locale for dates and month and day names. Set undefined to use the browser’s language.',
        },
        {
          name: 'colorMode',
          type: "'light' | 'dark' | 'auto' | null",
          default: 'null',
          description: 'Forces a color mode for the calendar, or follows the OS with auto.',
        },
        {
          name: 'dateClass',
          type: '((iso: string) => string | string[] | null | undefined) | null',
          default: 'null',
          description: 'Returns classes for a date’s button, such as fg-danger for holidays.',
        },
        {
          name: 'dateDescription',
          type: '((iso: string) => string | null | undefined) | null',
          default: 'null',
          description: 'Returns a description added to a date’s accessible name and tooltip.',
        },
        {
          name: 'todayButton',
          type: 'boolean',
          default: 'false',
          description: 'Shows a Today button, which selects today and closes the calendar.',
        },
        {
          name: 'clearButton',
          type: 'boolean',
          default: 'false',
          description: 'Shows a Clear button, which clears the value and closes the calendar.',
        },
        {
          name: 'footer',
          type: 'TemplateRef<BsCalendarFooterContext> | null',
          default: 'null',
          description:
            'Content below the dates. Its context has the value and a select function that selects dates and closes the calendar.',
        },
        {
          name: 'openOnFocus',
          type: 'boolean',
          default: 'true',
          description:
            'Opens the calendar when an input gets focus or is clicked. Set false to open it from a bsDatepickerToggle.',
        },
        {
          name: 'dateFormat',
          type: 'Intl.DateTimeFormatOptions | ((date, locale) => string) | null',
          default: 'null',
          description:
            'How dates are shown. Inputs show ISO dates by default, buttons the locale’s medium date.',
        },
        {
          name: 'dateParser',
          type: '((text, locale) => string | null) | null',
          default: 'null',
          description:
            'Reads a typed date as YYYY-MM-DD, or returns null to fall back to the built-in parsing.',
        },
        {
          name: 'invalidBehavior',
          type: "'revert' | 'keep'",
          default: "'revert'",
          description:
            'What happens to typed text that isn’t accepted: put back, or kept with a bsDate form error.',
        },
        {
          name: 'placement',
          type: 'BsResponsivePlacement',
          default: "'bottom-start'",
          description: 'Where the calendar opens.',
        },
        {
          name: 'positionElement',
          type: 'HTMLElement | null',
          default: 'null',
          description: 'Element to open the calendar next to, instead of the input or button.',
        },
        {
          name: 'calendarLabel',
          type: 'string',
          default: "'Choose date'",
          description: 'Accessible name of the calendar popup.',
        },
        {
          name: 'size',
          type: "'sm' | 'md' | 'lg'",
          default: "'md'",
          description: 'Size of an input: adds .form-control-sm or .form-control-lg.',
        },
        {
          name: 'open',
          type: 'boolean',
          default: 'false',
          description: 'Opens the calendar.',
        },
        {
          name: 'disabled',
          type: 'boolean',
          default: 'false',
          description: 'Disables the control. Forms also disable it through the form control.',
        },
      ],
      outputs: [
        {
          name: 'valueChange',
          type: 'BsDateValue',
          description: 'Emits the value when the user picks or types dates.',
        },
        {
          name: 'openChange',
          type: 'boolean',
          description: 'Emits when the calendar opens or closes.',
        },
        {
          name: 'shown',
          type: 'void',
          description: 'Emits once the calendar has opened, after its transition.',
        },
        {
          name: 'hidden',
          type: 'void',
          description: 'Emits once the calendar has closed, after its transition.',
        },
        {
          name: 'selectionChange',
          type: 'BsDateValue',
          description:
            'Emits when the user changes the selection in the calendar. Typing and changes from code don’t emit it.',
        },
        {
          name: 'textInvalid',
          type: 'BsDateTextInvalid',
          description:
            "Emits typed text that isn’t accepted, with the reason: 'parse', 'out-of-range', 'disabled' or 'count'.",
        },
      ],
      methods: [
        {
          name: 'show() / hide() / toggle()',
          type: 'void',
          description: 'Opens or closes the calendar.',
        },
        {
          name: 'focusCalendar()',
          type: 'void',
          description: 'Opens the calendar and moves focus into it.',
        },
        {
          name: 'isOpen',
          type: 'Signal<boolean>',
          description: 'Whether the calendar is open.',
        },
        {
          name: 'display',
          type: 'Signal<string>',
          description: 'The selected dates as text.',
        },
        {
          name: 'rangeStart',
          type: 'Signal<string | null>',
          description: 'The start date picked while a range waits for its end date, or null.',
        },
        {
          name: 'textError',
          type: "Signal<'parse' | 'out-of-range' | 'disabled' | 'count' | null>",
          description:
            'Why the text kept with invalidBehavior="keep" isn’t accepted, or null while it is.',
        },
      ],
    },
    {
      name: 'BsDatepickerDisplay',
      selector: '[bsDatepickerDisplay]',
      inputs: [
        {
          name: 'endPlaceholder',
          type: 'string | null',
          default: 'null',
          description:
            'Shown after the start date while a range’s end date is being picked, such as MM/DD/YYYY.',
        },
      ],
    },
    {
      name: 'BsDatepickerToggle',
      selector: 'button[bsDatepickerToggle]',
      exportAs: 'bsDatepickerToggle',
      inputs: [
        {
          name: 'bsDatepickerToggle',
          type: 'BsDatepicker',
          description: 'The datepicker that the button opens. Required.',
        },
      ],
    },
    {
      name: 'BsCalendar',
      selector: '[bsCalendar]',
      exportAs: 'bsCalendar',
      inputs: [
        {
          name: 'value',
          type: 'BsDateValue',
          default: 'null',
          description: 'ISO date, or an array of them with multiple and range. Supports [(value)].',
        },
        {
          name: 'selectionMode',
          type: "'single' | 'multiple' | 'range'",
          default: "'single'",
          description: 'How dates are selected.',
        },
        {
          name: 'min',
          type: 'string | null',
          default: 'null',
          description: 'Earliest selectable date, as YYYY-MM-DD.',
        },
        {
          name: 'max',
          type: 'string | null',
          default: 'null',
          description: 'Latest selectable date, as YYYY-MM-DD.',
        },
        {
          name: 'dateDisabled',
          type: '((iso: string) => boolean) | null',
          default: 'null',
          description: 'Returns true for dates that can’t be selected.',
        },
        {
          name: 'firstWeekday',
          type: 'number',
          default: '1',
          description: 'First day of the week: 0 for Sunday, 1 for Monday.',
        },
        {
          name: 'monthsCount',
          type: 'number',
          default: '1',
          description: 'Number of months shown side by side.',
        },
        {
          name: 'weekNumbers',
          type: 'boolean',
          default: 'false',
          description: 'Shows the week numbers before each week.',
        },
        {
          name: 'weekNumbering',
          type: "'iso' | 'simple'",
          default: "'iso'",
          description: 'How weeks are numbered: ISO 8601, or from the week holding 1 January.',
        },
        {
          name: 'wareki',
          type: 'boolean',
          default: 'false',
          description: 'Shows years as Japanese era years, such as 令和8年（2026）.',
        },
        {
          name: 'locale',
          type: 'string | undefined',
          default: 'LOCALE_ID',
          description:
            'Locale for dates and month and day names. Set undefined to use the browser’s language.',
        },
        {
          name: 'colorMode',
          type: "'light' | 'dark' | 'auto' | null",
          default: 'null',
          description: 'Forces a color mode for the calendar, or follows the OS with auto.',
        },
        {
          name: 'dateClass',
          type: '((iso: string) => string | string[] | null | undefined) | null',
          default: 'null',
          description: 'Returns classes for a date’s button, such as fg-danger for holidays.',
        },
        {
          name: 'dateDescription',
          type: '((iso: string) => string | null | undefined) | null',
          default: 'null',
          description: 'Returns a description added to a date’s accessible name and tooltip.',
        },
        {
          name: 'todayButton',
          type: 'boolean',
          default: 'false',
          description: 'Shows a Today button below the dates, which selects today.',
        },
        {
          name: 'clearButton',
          type: 'boolean',
          default: 'false',
          description: 'Shows a Clear button below the dates, which clears the selection.',
        },
        {
          name: 'todayLabel',
          type: 'string',
          default: "'Today'",
          description: 'Text of the Today button.',
        },
        {
          name: 'clearLabel',
          type: 'string',
          default: "'Clear'",
          description: 'Text of the Clear button.',
        },
        {
          name: 'rangeEndLabel',
          type: 'string',
          default: "'Choose an end date.'",
          description: 'Announced to screen readers after a range’s start date is picked.',
        },
        {
          name: 'footer',
          type: 'TemplateRef<BsCalendarFooterContext> | null',
          default: 'null',
          description:
            'Content below the dates. Its context has the value and a select function that selects dates.',
        },
        {
          name: 'prevLabel',
          type: 'string',
          default: "'Previous month'",
          description: 'Accessible name of the previous month button.',
        },
        {
          name: 'nextLabel',
          type: 'string',
          default: "'Next month'",
          description: 'Accessible name of the next month button.',
        },
        {
          name: 'hideOutsideDays',
          type: 'boolean',
          default: 'false',
          description: 'Hides the neighboring months’ days. Always hidden with several months.',
        },
        {
          name: 'weekLabel',
          type: 'string',
          default: "'Week'",
          description: 'Accessible name of the week numbers column.',
        },
        {
          name: 'monthSelection',
          type: 'boolean',
          default: 'true',
          description: 'Makes the month in the header a button that shows the months to pick from.',
        },
        {
          name: 'yearSelection',
          type: 'boolean',
          default: 'true',
          description: 'Makes the year in the header a button that shows the years to pick from.',
        },
        {
          name: 'monthSelectionLabel',
          type: 'string',
          default: "'Choose month'",
          description: 'Description of the month button in the header.',
        },
        {
          name: 'yearSelectionLabel',
          type: 'string',
          default: "'Choose year'",
          description: 'Description of the year button in the header.',
        },
        {
          name: 'prevYearsLabel',
          type: 'string',
          default: "'Previous years'",
          description: 'Accessible name of the previous button while years are shown.',
        },
        {
          name: 'nextYearsLabel',
          type: 'string',
          default: "'Next years'",
          description: 'Accessible name of the next button while years are shown.',
        },
        {
          name: 'disabled',
          type: 'boolean',
          default: 'false',
          description: 'Disables the control. Forms also disable it through the form control.',
        },
      ],
      outputs: [
        {
          name: 'valueChange',
          type: 'BsDateValue',
          description: 'Emits the value when the user picks a date.',
        },
        {
          name: 'selectionComplete',
          type: 'BsDateValue',
          description:
            'Emits when a date, a range’s end date, or a Today, Clear or footer action is picked.',
        },
      ],
      methods: [
        {
          name: 'focus()',
          type: 'void',
          description: 'Moves focus to the selected date or today.',
        },
        {
          name: 'select(value)',
          type: 'void',
          description:
            'Selects dates as if the user picked them: emits valueChange and selectionComplete.',
        },
        {
          name: 'isDateDisabled(iso)',
          type: 'boolean',
          description: 'Whether a date is outside min and max or disabled.',
        },
      ],
    },
    {
      name: 'Date helpers',
      importFrom: 'bootstrap-ng/calendar',
      functions: [
        {
          name: 'parseIsoDate(value)',
          type: 'Date | null',
          description:
            'Parses an ISO date (YYYY-MM-DD) as a local date. Returns null for other text and for dates that don’t exist, such as 2026-02-30.',
        },
        {
          name: 'toIsoDate(year, month, day)',
          type: 'string',
          description:
            'Returns the ISO date of a local date. The month counts from 0 like Date, and overflowing months and days roll over.',
        },
        {
          name: 'selectedDates(value)',
          type: 'string[]',
          description:
            'Returns the valid dates of a BsDateValue as an array, for single, multiple and range values alike.',
        },
        {
          name: 'weekNumber(weekStart, firstWeekday?, numbering?)',
          type: 'number',
          description:
            "Returns the week number shown for a week starting on the weekStart date. firstWeekday defaults to 1 (Monday) and numbering to 'iso', like the weekNumbers option.",
        },
      ],
    },
  ],
};

@Component({
  selector: 'docs-datepicker-page',
  imports: [DocsPage],
  template: '<docs-page [page]="page" />',
})
export default class DatepickerPage {
  protected readonly page = PAGE;
}

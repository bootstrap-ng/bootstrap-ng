# Changelog

Notable changes to bootstrap-ng. While Bootstrap 6 is in alpha, any release may include breaking changes.

## 6.0.0-alpha.20 - 2026-12-24

- Button: `[(pressed)]` makes a toggle button.
- Carousel: `interval` on a `bsCarouselItem` overrides the carousel's for that slide.
- Carousel: a carousel that was hidden, for example in a closed dialog or an inactive tab, shows its active slide when it appears instead of the first one.
- Carousel: autoplay starts when slides are added after the first interval has passed, for example once they have loaded.
- Chips, combobox and typeahead: in Safari, Enter that accepts an input method's conversion, such as Japanese, no longer adds the unfinished text or picks an option, and Escape that cancels it no longer clears the field.
- Collapse: `hash` opens the content and scrolls to it when the URL's fragment is its `id`, also with the Angular router.
- Collapse: opening one closes the others with the same `parent`, an element or a CSS selector.
- Combobox: `maxItems` limits the values of a `multiple` button combobox too, and `bsComboboxMenu` takes `offset` and `boundary`.
- Datepicker: `positionElement` opens the calendar next to another element.
- Dialog: `BsDialogService.open()` takes `modal: false`.
- Dialog and drawer: `beforeClose` can keep one open, for example to ask about unsaved changes. `BsDialogService` takes it as an option.
- Dialog and drawer: `closePrevented` emits when a static backdrop or `keyboard="false"` keeps one open.
- Menu: `reference` places it next to the toggle's parent, another element or a point, `display="static"` leaves the position to CSS, and new `boundary` and `update()`.
- Nav overflow: `moreIcon` and `menuPlacement` change the icon of the "More" toggle and where its menu opens.
- Nav overflow: links in the "More" menu follow changes to their originals, such as the active link after a navigation or a new count in the text.
- OTP input: `pasteTransformer` changes pasted text before it is filtered, for example to take the code out of a message.
- Password strength: `strengthChange` emits when the level changes.
- Scrollspy: `rootMargin` and `threshold` set the options of its `IntersectionObserver`.
- Tabs: `hash` on a `bsTabPane` shows it when the URL's fragment is its id.
- Toast: changing `autohide` or `delay` applies to a toast that is already shown.
- Tooltip and popover: new `offset`, `customClass`, `fallbackPlacements`, `boundary`, `container`, `disabled` and `update()`, and `delay` takes `{ show, hide }`.
- Tooltip, popover and menu: `offset` can be a function.
- Tooltip, popover, menu, combobox, datepicker and typeahead: `placement` can change at breakpoints, such as `placement="top md:end"`.

## 6.0.0-alpha.19 - 2026-12-23

- Combobox: `bsComboboxSearch` inputs get `type="search"` automatically, and Escape clears the typed text before a second Escape closes the menu.
- Combobox: Escape that cancels an input method's composition, such as Japanese, in a `bsComboboxSearch` field no longer clears the field or closes the menu in Safari.
- Combobox: the menu is at least as wide as its button or field, also when that resizes while the menu is open.
- Dialog and drawer: opening one again right after it has closed no longer closes it at once.

## 6.0.0-alpha.18 - 2026-12-22

- Chips and combobox: pasted lines, such as a column copied from a spreadsheet, become one value each when a `separator` is set, instead of being joined into one value.
- Chips and combobox: pasting or typing several values split by the separator announces all of them to screen readers, not only the last one.
- Chips: Escape in the text field that clears typed text or selected chips no longer also closes a surrounding dialog.
- Dual range: a press on the track near the end, when the span from `min` to `max` isn't a whole number of steps, stops at the last step instead of setting `max`, which the thumb couldn't show.
- Icon: ids inside SVG icons, such as of gradients and clip paths, are made unique for each icon shown, so icons that share ids, as minified SVGs often do, or a copy in a hidden element no longer break each other's gradients, clipping and masks.
- Placeholder: a `width` that isn't a number, such as `width="auto"`, gives a full-width placeholder instead of the invalid class `col-NaN`.
- Toaster: new `icon`, `iconLibrary` and `iconLabel` options show an icon before the title. Toasts read out the labels of labelled icons when they open.
- Typeahead: the suggestion list stays at least as wide as the input when the input resizes while the list is open.

## 6.0.0-alpha.17 - 2026-12-14

- Avatar: with server-side rendering, an image that fails to load before the page hydrates now falls back to the initials.
- Chips and combobox: Ctrl+A or Cmd+A selects every chip with Caps Lock on too.
- Chips, combobox and file dropzone: the screen reader announcements of added and removed items can be translated with new `addedText` and `removedText` inputs and config options. They were always in English.
- Collapse, drawer, menu and toggler: holding Space on a toggle that isn't a `<button>` toggles it once, like a button, instead of over and over.
- Combobox: `removeValue()` returns `false` when the value's chip is disabled or the combobox is disabled, as it removes nothing.
- Datepicker: typed dates in formats with two-digit years of other calendars, such as Thai short dates (`27/11/69`), are read as the right year.
- Drawer: a `responsive` drawer laid out inline at its breakpoint no longer opens as a modal from its toggle, `show()` or `[open]`, and an open drawer that turns inline closes. New `isInline` signal.
- File dropzone: sizes that round up to 1,000 of a unit show in the next unit, such as “1 MB” instead of “1,000 kB”.
- Forms: controls stop showing as invalid after `resetForm()` on a submitted Reactive Forms or `ngModel` form.
- Forms: in a `bsValidate` form, picking a radio clears the invalid style from the other radios of its group too.
- Forms: validation styles follow the new control when `[formControl]` or `[formGroup]` is bound to another control or group after the first render.
- Nav overflow: items the app hides, for example with `.d-none`, stay hidden and out of the "More" menu, and showing or hiding an item measures the nav again.
- OTP input: full-width digits and letters, as typed with Japanese, Chinese or Korean input methods or pasted from codes in those languages, and other scripts' digits, such as Arabic-Indic, are entered as ASCII instead of dropped.
- Popover and tooltip: with `trigger="click focus"`, a second click on the trigger closes the tip even though the trigger still has focus.
- Tabs: tab keys with spaces, such as `bsTab="my account"`, give valid tab and pane ids, so `aria-controls` and `aria-labelledby` point at one element.
- Tooltip and popover: on a form control, such as a `bsFormControl` in a `bsFormField`, the trigger's `aria-describedby` keeps the field's help text and feedback alongside the tip.

## 6.0.0-alpha.16 - 2026-12-11

- Accordion: panels animate open and shut in browsers without `interpolate-size`, such as Safari and Firefox.
- Alert: new `role` input (and config default) sets `'alert'`, `'status'`, `'note'` or `null` for no role, so alerts on the page when it loads don't interrupt screen reader users.
- Alert: `icon` shows a `bs-icon` before the message, centered on its first line, with `iconLibrary` and an optional `iconLabel` for screen readers.
- Dual range: decimal steps such as 0.1 give clean values like 0.3 instead of 0.30000000000000004 on track presses and at `minGap`.
- Rating: arrow keys, Home, End and Delete with Alt, Ctrl or Cmd are left to the browser, so Alt+Left goes back instead of changing the rating.
- Menu: arrow keys with Alt, Ctrl or Cmd in submenus are left to the browser, so Alt+Left goes back instead of closing the submenu.
- Table: column resize handles leave arrow keys with Alt, Ctrl or Cmd to the browser, so Alt+Left goes back instead of resizing the column.
- Combobox: chips of disabled options in `bsComboboxInput` take focus after a removal or arrow key but are no longer marked as selected for removal.
- Chip input and combobox: arrow keys, Home and End with Alt, Ctrl or Cmd are left to the browser in chip lists, so Alt+Left goes back instead of moving between chips.

## 6.0.0-alpha.15 - 2026-12-09

- Combobox: new editable `div[bsComboboxInput]`, a text field that filters a `bsComboboxMenu` as you type, with chips for `multiple` values, free entry with `allowCustom`, `separator`, `createOnBlur` and `maxItems`, like Bootstrap 6's editable combobox.
- Chip input: uses Bootstrap 6's `.combobox-control` styles, since Bootstrap 6.0.0-alpha.2 dropped `.chip-input`.
- Menu: `offset` sets the menu's distance from its toggle, or `[skidding, distance]` like Bootstrap's.
- Menu: `container="body"` (or a selector or element) moves the open menu out of ancestors with `overflow: hidden`.
- Menu: `submenuTrigger` opens submenus on `'click'`, `'hover'` or `'both'`, and `submenuDelay` sets how long a hovered submenu stays open after the pointer leaves.

## 6.0.0-alpha.14 - 2026-12-08

- Calendar and datepicker: `todayButton` and `clearButton` show Today and Clear buttons below the dates, with labels in the calendar config.
- Calendar and datepicker: `footer` takes an `ng-template` shown below the dates, whose `select` function selects dates, such as presets, and closes a datepicker.
- Calendar: new `select()` method, which selects dates as if the user picked them.
- Datepicker: new `bsDatepickerToggle` button that opens an input's calendar, and `openOnFocus` to stop the input opening it on focus and click.
- Calendar and datepicker: in `range` mode, screen readers hear "Choose an end date." (`rangeEndLabel`) after the start date is picked.
- Datepicker: `endPlaceholder` on `bsDatepickerDisplay` shows the start date and a hint while a range's end date is being picked, and the new `rangeStart` signal holds that start date.
- Calendar and datepicker: `dateClass` and `dateDescription` add classes and a description, such as a holiday's name, to dates.
- Datepicker: popups show one month at a time on screens narrower than 576px.
- Datepicker: the popup plays Bootstrap's closing transition, and new `shown` and `hidden` outputs emit after the opening and closing transitions.
- Datepicker: new `selectionChange` output, which emits only when the user changes the selection in the calendar.
- Calendar and datepicker: `colorMode="auto"` makes the calendar follow the operating system's color mode.
- Dual range: the end thumb is no longer partly hidden by the track once the start thumb passes the middle.

## 6.0.0-alpha.13 - 2026-12-02

- Dual range: new `bsDualRange`, a range slider with two thumbs, a filled track between them and a `minGap` that keeps them from crossing.
- List group: a disabled link item no longer navigates or runs its click handlers when activated from the keyboard, a screen reader or code.
- Carousel: Alt, Ctrl, Cmd and Shift with the left and right arrow keys are left to the browser, so Alt+Left goes back again instead of changing the slide.
- Calendar and datepicker: arrow keys and other navigation keys with Alt, Ctrl or Cmd are left to the browser, so Alt+Left goes back again instead of moving the focused date.

## 6.0.0-alpha.12 - 2026-12-01

- Tooltip and popover: hide when their trigger is hidden while open, such as an item of a menu that closes, instead of moving to the top left corner of the page.
- Calendar and datepicker: the previous and next buttons are disabled when `min` or `max` leaves nothing to pick before or after the months or years in view.
- Calendar and datepicker: the days, months and years views stop at year 1 instead of moving on into year 0 and negative years, which threw an error.
- Menu: clicks and focus in a popup opened from inside the menu, such as a popover, typeahead suggestions or a datepicker, no longer close it.
- Menu and datepicker: a press that starts inside the menu, or in the datepicker field or popup, and ends outside, such as selecting text, no longer closes it.

## 6.0.0-alpha.11 - 2026-11-28

- Table: the left and right arrow keys on a column resize handle follow the handle in right-to-left layouts.
- Scrollspy: Ctrl/Cmd, Shift and Alt clicks on a link open it in a new tab or window again instead of scrolling.
- Chip input: arrow keys follow the chips in right-to-left layouts.
- Breaking: `BsTypeaheadPopup`, the typeahead's internal suggestion list, is no longer exported.
- Docs: the `parseIsoDate`, `toIsoDate`, `selectedDates`, `weekNumber` and `formatFileSize` helpers.
- Dialog and drawer: a static `open` attribute opens them as a modal.
- Toaster: visible toasts stay on the page when the modal dialog holding them is removed while open.
- Live announcer: a polite announcement no longer drops a pending assertive one.
- Form controls: a native form reset clears the validation state of controls without an Angular form control.
- Calendar: the arrow buttons keep the focused day after the value changes; years before 100 are no longer read as 1900 to 1999.
- Combobox: opening it focuses the first enabled option when the selected option is disabled.
- OTP input: ArrowLeft moves to the previous slot from a filled slot in left-to-right layouts.
- Chip input: Shift with an arrow key starts a new selection after the selection was cleared.
- Typeahead: no highlight on the wrong letters when lowercasing changes the suggestion's length, such as with `İ`.
- Table: a resize handle's `aria-valuenow` follows the column's width after the data or loading state changes.
- Table: pinned columns stick in place on the first render instead of after the next frame.

## 6.0.0-alpha.10 - 2026-11-27

- Datepicker: typed dates are read in the `dateFormat` options' format (and as Japanese era dates with `wareki`), with a `dateParser` input for other formats, a `textInvalid` output, and `invalidBehavior="keep"` to keep rejected text with a `textError` signal and `bsDate` form error.
- Datepicker: typed text that matches the current value is formatted again.
- Datepicker: typed multiple selection deduplicates dates; range mode accepts unspaced ISO hyphen pairs; the popup removes host listeners when it closes.
- Calendar: keyboard navigation skips disabled days; month and year pickers respect `dateDisabled`.
- Dialog service: `size` accepts `'2xl'`.
- Form adorn: a `bs-icon` in `bsFormAdornIcon` takes the adorn icon size.
- Icon: inline and loaded SVGs reject obfuscated `javascript:` URLs and strip animation elements that can set `href` at runtime.
- Chip input and typeahead: arrow keys and Enter no longer run while IME composition is active.
- Rating: decreasing from zero no longer raises the value when `resettable` is off.
- Docs and dev dependency target Bootstrap 6.0.0-alpha.2.
- Docs: button group toggle examples, dialog size and fullscreen examples, and a VS Code extension page.

## 6.0.0-alpha.9 - 2026-11-22

- Menu, combobox and typeahead: a menu taller than the space left in the viewport is capped to it and scrolls.
- Collapse: no opening animation when it renders already open.
- OTP input: Undo and Redo work, taps and arrow keys follow the slots in right-to-left layouts, and a native form reset updates the slots.
- Toaster and screen reader announcements: work while a modal dialog is open.
- Datepicker: a range only reaches the form once both dates are picked, and dismissing the popup keeps the previous range.
- Calendar and datepicker: `wareki` year view lists one year per row.

## 6.0.0-alpha.8 - 2026-11-20

- Breaking: form control `controlSize` is renamed to `size`.
- Datepicker: `size` (`sm`, `md`, `lg`).
- Calendar and datepicker: month and year views.
- Calendar and datepicker: `wareki` for Japanese era years.
- The `bootstrap` peer dependency is optional.

## 6.0.0-alpha.7 - 2026-11-19

- Typeahead: binds objects through Angular forms, with a new `editable` option.
- Dialog no longer closes when a file input's picker is cancelled.
- Password strength counts any non-letter, non-digit character as a symbol.
- Submenus stay on screen.
- Disabled nav links no longer run click handlers.

## 6.0.0-alpha.6 - 2026-11-17

- Support for Angular 21.2 and newer.
- Drawer: `sheet` variant.
- Menu and nav overflow: `strategy` / `menuStrategy` (`absolute` or `fixed`).

## 6.0.0-alpha.5 - 2026-10-24

- Breaking: calendar and datepicker `locale` defaults to Angular's `LOCALE_ID`.
- Global configuration with `provideBs*Config()` for 26 components.
- Per-component entry points (`bootstrap-ng/button`, etc.).
- Icon: bundled icons and the Phosphor Icons library.
- Table: multi-column sorting, virtual scrolling and pinned columns.
- Calendar and datepicker: week numbers.
- Combobox button announces its selected value.
- Toaster `closeLabel` reaches the close button.

## 6.0.0-alpha.4 - 2026-10-17

- Table: sort changes are announced to screen readers.
- Datepicker: numeric keyboard on macOS and iPadOS.
- Rating: partial stars render at full size.
- Table: larger sort button target.

## 6.0.0-alpha.3 - 2026-10-14

- New file dropzone component.
- Datepicker follows the page's color mode.

## 6.0.0-alpha.2 - 2026-10-14

- New table component.
- Form control: `clearable`.

## 6.0.0-alpha.1 - 2026-10-14

First release, for Bootstrap 6.0.0-alpha.1 and Angular 22.

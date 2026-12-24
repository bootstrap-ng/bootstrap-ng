import {
  afterRenderEffect,
  booleanAttribute,
  Component,
  computed,
  effect,
  ElementRef,
  forwardRef,
  inject,
  input,
  model,
  numberAttribute,
  signal,
  untracked,
  viewChild,
  viewChildren,
} from '@angular/core';
import { NG_VALUE_ACCESSOR } from '@angular/forms';
import { BsChipDismiss } from 'bootstrap-ng/chips';
import {
  BS_CONTROL_HOST,
  BsControl,
  BsFormControlSize,
  BsValidation,
  BsValueControl,
} from 'bootstrap-ng/forms';
import { BsLiveAnnouncer, isImeKey, uniqueId } from 'bootstrap-ng/util';
import { BS_COMBOBOX_CONFIG, BsComboboxMenu, BsComboboxOption } from './combobox';
import { BsComboboxHost, normalize } from './shared';

/** Whether a key has Alt, Ctrl or Cmd, such as Alt+Left (Back), and is left to the browser. */
function isShortcut(event: KeyboardEvent): boolean {
  return event.altKey || event.ctrlKey || event.metaKey;
}

/** A selected value shown as a chip. */
interface Chip {
  value: unknown;
  label: string;
  disabled: boolean;
}

/**
 * An editable combobox: a text field that filters a `bsComboboxMenu` as you type. Arrow
 * keys highlight options while focus stays in the field, and Enter selects the
 * highlighted one. Typing alone selects nothing.
 *
 * With `multiple`, selected values show as chips in the field (Bootstrap's
 * `.combobox-control`). Backspace in the empty field moves to the last chip, and arrow
 * keys, Home, End, Shift and Ctrl/Cmd+A select chips to remove. With `allowCustom`, Enter
 * also accepts text that matches no option.
 *
 * Bind the value with `[formControl]`, `[(ngModel)]`, `[formField]` or `[(value)]`: the
 * selected option's `value` (or the typed text with `allowCustom`), or an array of them
 * with `multiple`. Set `name` to also submit the value with a native form.
 *
 * ```html
 * <div bsFormField>
 *   <label bsFormLabel>Language</label>
 *   <div bsComboboxInput [menu]="languages" placeholder="Choose a language" [formControl]="language"></div>
 * </div>
 * <div bsComboboxMenu #languages="bsComboboxMenu">
 *   <button bsComboboxOption value="en">English</button>
 *   <button bsComboboxOption value="fr">French</button>
 * </div>
 * ```
 */
@Component({
  selector: 'div[bsComboboxInput]',
  exportAs: 'bsComboboxInput',
  imports: [BsControl, BsChipDismiss],
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => BsComboboxInput), multi: true },
  ],
  viewProviders: [{ provide: BS_CONTROL_HOST, useExisting: forwardRef(() => BsComboboxInput) }],
  template: `
    @for (chip of chips(); track $index) {
      <span
        #chip
        class="chip"
        role="group"
        tabindex="-1"
        [attr.aria-label]="chip.label"
        [attr.aria-disabled]="chip.disabled || null"
        [attr.aria-description]="selectedChips().has($index) ? selectedChipText() : null"
        [class.active]="selectedChips().has($index)"
        [class.disabled]="chip.disabled"
        (click)="onChipClick($event, $index)"
        (keydown)="onChipKeydown($event, $index)">
        <span>{{ chip.label }}</span>
        <button
          bsChipDismiss
          tabindex="-1"
          [aria-label]="removeLabel() + ' ' + chip.label"
          [disabled]="chip.disabled"
          (focus)="selectChip($index)"
          (click)="$event.stopPropagation(); removeAt([$index])"></button>
      </span>
    }
    <input
      #input
      type="text"
      bsControl
      role="combobox"
      autocomplete="off"
      aria-autocomplete="list"
      [id]="inputId() ?? defaultId"
      [class]="inputClasses()"
      [validation]="validation()"
      [value]="text()"
      [placeholder]="placeholder()"
      [disabled]="isDisabled()"
      [attr.aria-label]="ariaLabel()"
      [attr.aria-expanded]="isOpen()"
      [attr.aria-controls]="menu()?.listboxId() ?? null"
      [attr.aria-activedescendant]="isOpen() ? (menu()?.active()?.id ?? null) : null"
      (input)="onInput()"
      (paste)="onPaste($event)"
      (keydown)="onInputKeydown($event)"
      (focus)="clearChipSelection()"
      (click)="show()" />
    @if (name()) {
      @for (item of submitValues(); track $index) {
        <input type="hidden" [name]="name()" [value]="item" />
      }
    }
  `,
  host: {
    '[class]': 'hostClasses()',
    '[class.disabled]': 'isDisabled()',
    '[attr.aria-label]': 'null',
    '(click)': 'onHostClick($event)',
    '(focusout)': 'onFocusout($event)',
  },
})
export class BsComboboxInput extends BsValueControl<unknown> implements BsComboboxHost {
  private readonly config = inject(BS_COMBOBOX_CONFIG);
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly announcer = inject(BsLiveAnnouncer);
  /** Values added from one text, such as a paste, to announce together. */
  private batch: string[] | null = null;

  /** The selected value, or an array of values with `multiple`. Supports `[(value)]`. */
  readonly value = model<unknown>(null);
  protected get emptyValue(): unknown {
    return this.multiple() ? [] : null;
  }

  /** The menu of options. Optional with `allowCustom`, for free entry only. */
  readonly menu = input<BsComboboxMenu | null>(null);
  /** Selects several values, shown as chips in the field. */
  readonly multiple = input(false, { transform: booleanAttribute });
  /** Accepts typed text that matches no option as a value. */
  readonly allowCustom = input(false, { transform: booleanAttribute });
  /** With `allowCustom`, adds the typed text when focus leaves the field. */
  readonly createOnBlur = input(false, { transform: booleanAttribute });
  /** Character that splits typed or pasted text into several values, or `null`. */
  readonly separator = input<string | null>(null);
  /** Maximum number of values with `multiple`, or `null` for no limit. */
  readonly maxItems = input<number | null, unknown>(null, {
    transform: (value) => (value === null || value === '' ? null : numberAttribute(value)),
  });
  /** Placeholder of the field. */
  readonly placeholder = input('');
  /** Name of hidden inputs that submit the value with a native form, one per value. */
  readonly name = input<string | null>(null);
  /** Size of the field without `multiple`. */
  readonly size = input<BsFormControlSize>(this.config.size ?? 'md');
  /** Compares option values with the selected value. */
  readonly compareWith = input<(a: unknown, b: unknown) => boolean>(Object.is);
  /** Start of the chips’ remove buttons’ accessible names, followed by the chip’s label. */
  readonly removeLabel = input(this.config.removeLabel ?? 'Remove');
  /** Accessible description of chips selected for removal. */
  readonly selectedChipText = input(this.config.selectedChipText ?? 'Selected for removal');
  /** Text announced to screen readers when values are added. Return `''` to stay silent. */
  readonly addedText = input<(labels: string[]) => string>(
    this.config.addedText ?? ((labels) => `Added ${labels.join(', ')}`),
  );
  /** Text announced to screen readers when values are removed. Return `''` to stay silent. */
  readonly removedText = input<(labels: string[]) => string>(
    this.config.removedText ?? ((labels) => `Removed ${labels.join(', ')}`),
  );
  /** Id of the text field, for a `<label for>`. Generated when not set. */
  readonly inputId = input<string | null>(null);
  /** Accessible name of the field, when it has no visible label. */
  readonly ariaLabel = input<string | null>(null, { alias: 'aria-label' });
  /** Validation styles of the field. See `BsControl`. */
  readonly validation = input<BsValidation>('auto');

  /** Whether the menu is open. */
  readonly isOpen = computed(() => this.menu()?.menu.isOpen() ?? false);
  /** @internal */
  readonly editable = true;

  protected readonly defaultId = uniqueId('bs-combobox-input');
  /** Text typed since the last selection, or `null` while the field shows the value. */
  private readonly query = signal<string | null>(null);
  private readonly emptySet = new Set<number>();
  /** Indexes of the chips selected for removal. */
  protected readonly selectedChips = signal<ReadonlySet<number>>(this.emptySet);
  private anchor: number | null = null;
  private readonly labelId = signal<string | null>(null);
  private readonly inputElement = viewChild.required<ElementRef<HTMLInputElement>>('input');
  private readonly chipElements = viewChildren<ElementRef<HTMLElement>>('chip');

  /** The selected values as an array, in both modes. */
  private readonly values = computed<unknown[]>(() => {
    const value = this.value();
    if (this.multiple()) {
      return Array.isArray(value) ? value : [];
    }
    return value == null ? [] : [value];
  });
  protected readonly chips = computed<Chip[]>(() => {
    if (!this.multiple()) {
      return [];
    }
    return this.values().map((value) => {
      const option = this.optionFor(value);
      return {
        value,
        label: this.labelFor(value),
        disabled: this.isDisabled() || !!option?.disabled(),
      };
    });
  });
  protected readonly text = computed(() => {
    const query = this.query();
    if (query !== null || this.multiple()) {
      return query ?? '';
    }
    return this.values().length ? this.labelFor(this.values()[0]) : '';
  });
  protected readonly submitValues = computed(() => this.values().map((value) => String(value)));
  protected readonly hostClasses = computed(() =>
    this.multiple() ? 'combobox-control' : 'combobox',
  );
  protected readonly inputClasses = computed(() => {
    if (this.multiple()) {
      return 'form-ghost combobox-input';
    }
    const size = this.size();
    return size === 'md'
      ? 'form-control combobox-input'
      : `form-control form-control-${size} combobox-input`;
  });

  constructor() {
    super();
    effect((onCleanup) => {
      const menu = this.menu();
      if (!menu) {
        return;
      }
      menu.combobox.set(this);
      menu.menu.registerToggle(this.element);
      onCleanup(() => {
        menu.combobox.set(null);
        menu.menu.registerToggle(null);
      });
    });
    // Filter the options by the typed text.
    effect(() => {
      const query = this.query();
      untracked(() => this.menu()?.query.set(normalize((query ?? '').trim())));
    });
    // Forget a highlighted option that the search hides or the menu closes on.
    effect(() => {
      const menu = this.menu();
      const active = menu?.active();
      if (menu && active && (!menu.menu.isOpen() || !menu.available().includes(active))) {
        menu.active.set(null);
      }
    });
    afterRenderEffect(() => {
      this.menu()?.active()?.element.scrollIntoView({ block: 'nearest' });
    });
    // Name the listbox after the field's label.
    afterRenderEffect(() => {
      const label = this.inputElement().nativeElement.labels?.[0];
      if (label && !label.id) {
        label.id = uniqueId('bs-combobox-label');
      }
      this.labelId.set(label?.id ?? null);
    });
  }

  /** @internal */
  full(): boolean {
    const max = this.maxItems();
    return this.multiple() && max !== null && this.values().length >= max;
  }

  /** @internal */
  listboxLabelledBy(): string | null {
    return this.labelId();
  }

  /** @internal */
  listboxLabel(): string | null {
    if (this.labelId()) {
      return null;
    }
    return this.ariaLabel() ?? (this.placeholder() === '' ? null : this.placeholder());
  }

  /** Whether a value is selected. */
  isSelected(value: unknown): boolean {
    const compare = this.compareWith();
    return this.values().some((item) => compare(item, value));
  }

  /**
   * Selects a value. With `multiple`, adds it, or removes it when it is already selected.
   * The typed text is cleared.
   */
  select(value: unknown): void {
    if (this.isDisabled()) {
      return;
    }
    this.query.set(null);
    if (!this.multiple()) {
      this.updateValue(value);
      this.hide();
      return;
    }
    if (this.isSelected(value)) {
      this.removeValue(value);
    } else {
      this.add(value);
    }
  }

  /**
   * Adds a value to a `multiple` combobox, or selects it in a single one. Returns false
   * when it is already selected or the combobox is full.
   */
  add(value: unknown): boolean {
    if (this.isDisabled() || this.isSelected(value) || this.full()) {
      return false;
    }
    if (!this.multiple()) {
      this.updateValue(value);
      return true;
    }
    this.updateValue([...this.values(), value]);
    if (this.batch) {
      this.batch.push(this.labelFor(value));
    } else {
      this.announce(this.addedText()([this.labelFor(value)]));
    }
    return true;
  }

  /**
   * Removes a selected value. Returns false when it isn't selected, its chip is disabled
   * or the combobox is disabled.
   */
  removeValue(value: unknown): boolean {
    const compare = this.compareWith();
    const index = this.values().findIndex((item) => compare(item, value));
    return index !== -1 && this.removeAt([index], false);
  }

  /** Removes every value and the typed text. */
  clear(): void {
    this.query.set(null);
    this.clearChipSelection();
    this.updateValue(this.emptyValue);
  }

  /** Focuses the text field. */
  focus(): void {
    this.inputElement().nativeElement.focus();
  }

  /** Opens the menu, when there is one. */
  show(): void {
    if (!this.isDisabled()) {
      this.menu()?.menu.show();
    }
  }

  hide(): void {
    this.menu()?.menu.hide();
  }

  toggle(): void {
    if (this.isOpen()) {
      this.hide();
    } else {
      this.show();
    }
  }

  /** @internal Adds unfinished text and marks the control touched when focus leaves it. */
  onFocusout(event: FocusEvent): void {
    const next = event.relatedTarget;
    if (
      next instanceof Node &&
      (this.element.contains(next) || !!this.menu()?.element.contains(next))
    ) {
      return;
    }
    const query = this.query();
    if (query !== null) {
      if (this.createOnBlur() && this.allowCustom()) {
        this.commitText(query);
      }
      this.query.set(null);
    }
    this.clearChipSelection();
    this.markTouched();
  }

  protected onInput(): void {
    const text = this.inputElement().nativeElement.value;
    const separator = this.separator();
    if (separator && text.includes(separator)) {
      const parts = text.split(separator);
      // Text after the last separator is still being typed.
      const rest = parts.pop() ?? '';
      // Announce the values together: a newer message replaces one that is still pending.
      const added: string[] = [];
      this.batch = added;
      const rejected = parts.filter((part) => part.trim() && !this.commitText(part));
      this.batch = null;
      if (added.length) {
        this.announce(this.addedText()(added));
      }
      this.query.set([...rejected, rest].join(separator));
      this.inputElement().nativeElement.value = this.query() ?? '';
    } else {
      this.query.set(text);
    }
    // Editing a single value clears it until an option is selected again.
    if (!this.multiple() && this.value() != null) {
      this.updateValue(null);
    }
    this.menu()?.active.set(null);
    this.show();
  }

  /** A text field drops line breaks, so pasted lines become values split by the separator. */
  protected onPaste(event: ClipboardEvent): void {
    const separator = this.separator();
    const text = event.clipboardData?.getData('text') ?? '';
    if (!separator || !/[\r\n]/.test(text)) {
      return;
    }
    event.preventDefault();
    const input = this.inputElement().nativeElement;
    const start = input.selectionStart ?? input.value.length;
    input.setRangeText(
      text.replace(/\r\n|[\r\n]/g, separator),
      start,
      input.selectionEnd ?? start,
      'end',
    );
    this.onInput();
  }

  protected onInputKeydown(event: KeyboardEvent): void {
    if (isImeKey(event)) {
      return;
    }
    switch (event.key) {
      case 'ArrowDown':
      case 'ArrowUp':
        if (this.menu()) {
          event.preventDefault();
          this.moveActive(event.key === 'ArrowDown' ? 1 : -1);
        }
        break;
      case 'Enter':
        this.onEnter(event);
        break;
      case 'Escape':
        this.onEscape(event);
        break;
      default:
        this.onChipShortcut(event);
    }
  }

  /** Selects the highlighted option, or with `allowCustom` the typed text. */
  private onEnter(event: KeyboardEvent): void {
    const input = this.inputElement().nativeElement;
    const active = this.isOpen() ? this.menu()?.active() : null;
    if (active) {
      event.preventDefault();
      this.select(active.value());
    } else if (this.allowCustom() && input.value.trim()) {
      event.preventDefault();
      if (this.commitText(input.value)) {
        this.query.set(null);
        input.value = this.text();
      }
    }
  }

  /** Closes the menu, or else drops the typed text. */
  private onEscape(event: KeyboardEvent): void {
    if (this.isOpen()) {
      event.preventDefault();
      // Keep a surrounding dialog open.
      event.stopPropagation();
      this.hide();
    } else if (this.query() !== null) {
      event.preventDefault();
      this.query.set(null);
      this.inputElement().nativeElement.value = this.text();
    }
  }

  /** Moves from the field to the chips with Backspace, Delete, the back arrow or Ctrl/Cmd+A. */
  private onChipShortcut(event: KeyboardEvent): void {
    const input = this.inputElement().nativeElement;
    const last = this.chips().length - 1;
    if (last < 0) {
      return;
    }
    const back = this.isRtl() ? 'ArrowRight' : 'ArrowLeft';
    const atStart = input.selectionStart === 0 && input.selectionEnd === 0;
    if (
      ((event.key === 'Backspace' || event.key === 'Delete') && !input.value) ||
      (event.key === back && atStart && !isShortcut(event))
    ) {
      event.preventDefault();
      this.selectChip(last, event.shiftKey);
      this.focusChip(last);
    } else if (event.key.toLowerCase() === 'a' && isSelectAll(event) && !input.value) {
      event.preventDefault();
      this.selectAllChips();
      this.focusChip(0);
    }
  }

  protected onChipKeydown(event: KeyboardEvent, index: number): void {
    const last = this.chips().length - 1;
    const rtl = this.isRtl();
    const move = (to: number) => {
      if (isShortcut(event)) {
        return;
      }
      event.preventDefault();
      if (to > last) {
        this.clearChipSelection();
        this.focus();
        return;
      }
      this.selectChip(to, event.shiftKey);
      this.focusChip(to);
    };

    switch (event.key) {
      case 'Backspace':
      case 'Delete': {
        event.preventDefault();
        const selected = [...this.selectedChips()];
        this.removeAt(selected.length ? selected : [index]);
        break;
      }
      case rtl ? 'ArrowRight' : 'ArrowLeft':
        move(Math.max(index - 1, 0));
        break;
      case rtl ? 'ArrowLeft' : 'ArrowRight':
        move(index + 1);
        break;
      case 'Home':
        move(0);
        break;
      case 'End':
        // Shift+End extends the selection to the last chip; End returns to the field.
        move(event.shiftKey ? last : last + 1);
        break;
      case 'Escape':
        move(last + 1);
        break;
      // Caps Lock turns the key into 'A'.
      case 'a':
      case 'A':
        if (isSelectAll(event)) {
          event.preventDefault();
          this.selectAllChips();
        }
        break;
    }
  }

  protected onChipClick(event: MouseEvent, index: number): void {
    if (this.chips()[index]?.disabled) {
      return;
    }
    if (event.metaKey || event.ctrlKey) {
      const selected = new Set(this.selectedChips());
      if (selected.has(index)) {
        selected.delete(index);
      } else {
        selected.add(index);
      }
      this.selectedChips.set(selected);
      this.anchor = index;
    } else {
      this.selectChip(index, event.shiftKey);
    }
    this.focusChip(index);
  }

  protected onHostClick(event: MouseEvent): void {
    // Clicks on the padding focus the field, like a native text field.
    if (event.target === event.currentTarget) {
      this.focus();
    }
  }

  /** Announces a message to screen readers, unless it is empty. */
  private announce(message: string): void {
    if (message) {
      this.announcer.announce(message);
    }
  }

  /** Removes the values of the chips at `indexes`, except disabled ones. Returns whether any were. */
  protected removeAt(indexes: number[], moveFocus = true): boolean {
    const chips = this.chips();
    const removable = indexes.filter((i) => chips[i] && !chips[i].disabled);
    if (this.isDisabled() || !removable.length) {
      return false;
    }
    const removed = removable.map((i) => chips[i]?.label ?? '');
    this.updateValue(this.values().filter((_, i) => !removable.includes(i)));
    this.clearChipSelection();
    this.announce(this.removedText()(removed));
    if (!moveFocus) {
      return true;
    }
    // Focus the chip that took the place of the first removed one, or the field.
    const next = Math.min(...removable);
    const remaining = this.values().length;
    queueMicrotask(() => {
      if (next < remaining) {
        this.selectChip(next);
        this.focusChip(next);
      } else {
        this.focus();
      }
    });
    return true;
  }

  /** Selects a chip for removal. With `extend`, selects the range from the anchor. */
  protected selectChip(index: number, extend = false): void {
    if (extend && this.anchor !== null) {
      const [from, to] = [Math.min(this.anchor, index), Math.max(this.anchor, index)];
      const chips = this.chips();
      const range = Array.from({ length: to - from + 1 }, (_, i) => from + i);
      this.selectedChips.set(new Set(range.filter((i) => !chips[i]?.disabled)));
      return;
    }
    this.anchor = index;
    // A chip that can't be removed takes focus but is never selected for removal.
    this.selectedChips.set(this.chips()[index]?.disabled ? this.emptySet : new Set([index]));
  }

  /** Deselects every chip. */
  protected clearChipSelection(): void {
    this.anchor = null;
    this.selectedChips.set(this.emptySet);
  }

  private selectAllChips(): void {
    const chips = this.chips();
    this.anchor = 0;
    this.selectedChips.set(new Set(chips.flatMap((chip, i) => (chip.disabled ? [] : [i]))));
  }

  private focusChip(index: number): void {
    this.chipElements()[index]?.nativeElement.focus();
  }

  /** Highlights the next or previous available option, opening the menu first. */
  private moveActive(step: 1 | -1): void {
    const menu = this.menu();
    if (!menu || this.isDisabled()) {
      return;
    }
    const wasOpen = this.isOpen();
    this.show();
    const options = menu.available();
    if (!options.length) {
      return;
    }
    const active = menu.active();
    let index: number;
    if (!wasOpen || !active) {
      const selected = options.findIndex((option) => option.selected());
      index = selected !== -1 && !this.multiple() ? selected : step === 1 ? 0 : options.length - 1;
    } else {
      index = (options.indexOf(active) + step + options.length) % options.length;
    }
    menu.active.set(options[index] ?? null);
  }

  /**
   * Selects the option whose label matches `text`, or with `allowCustom` the text itself.
   * Returns whether a value was selected.
   */
  private commitText(raw: string): boolean {
    const text = raw.trim();
    if (!text) {
      return false;
    }
    const key = normalize(text);
    // Text that matches a value already selected doesn't add another.
    if (this.multiple() && this.values().some((value) => normalize(this.labelFor(value)) === key)) {
      return false;
    }
    const option = this.menu()
      ?.options()
      .find((o) => !o.disabled() && normalize(o.displayLabel()) === key);
    if (option && this.multiple()) {
      return this.add(option.value());
    }
    if (option) {
      this.select(option.value());
      return true;
    }
    if (!this.allowCustom()) {
      return false;
    }
    if (!this.multiple()) {
      this.select(text);
      return true;
    }
    return this.add(text);
  }

  private optionFor(value: unknown): BsComboboxOption | undefined {
    const compare = this.compareWith();
    return this.menu()
      ?.options()
      .find((option) => compare(option.value(), value));
  }

  private labelFor(value: unknown): string {
    return this.optionFor(value)?.displayLabel() ?? String(value);
  }

  private isRtl(): boolean {
    return getComputedStyle(this.inputElement().nativeElement).direction === 'rtl';
  }
}

/** Ctrl+A or Cmd+A, also with Caps Lock on. */
function isSelectAll(event: KeyboardEvent): boolean {
  return (event.metaKey || event.ctrlKey) && !event.shiftKey && !event.altKey;
}

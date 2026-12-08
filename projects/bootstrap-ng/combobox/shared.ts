// Shared by the combobox components. Not exported from the entry point.

/** Lowercases text and strips accents, for search matching. */
export function normalize(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();
}

/**
 * @internal What a `bsComboboxMenu` needs from the combobox that owns it: the
 * `bsCombobox` button or the editable `bsComboboxInput`.
 */
export interface BsComboboxHost {
  /** Whether several values can be selected. */
  multiple(): boolean;
  /** Whether focus stays in a text field while options are highlighted. */
  readonly editable: boolean;
  /** Whether no more values can be selected. */
  full(): boolean;
  /** Id of the element that names the listbox. */
  listboxLabelledBy(): string | null;
  /** Accessible name of the listbox, when no element names it. */
  listboxLabel(): string | null;
  isSelected(value: unknown): boolean;
  select(value: unknown): void;
  onFocusout(event: FocusEvent): void;
}

import { Component } from '@angular/core';
import { DocsPage, DocsPageData } from '../../../shared/page';
import { ComboboxBasicExample } from './examples/basic';
import basicHtml from './examples/basic.html' with { loader: 'text' };
// @ts-expect-error The text loader returns the file's source, not the module.
import basicTs from './examples/basic.ts' with { loader: 'text' };
import { ComboboxFieldExample } from './examples/field';
import fieldHtml from './examples/field.html' with { loader: 'text' };
// @ts-expect-error The text loader returns the file's source, not the module.
import fieldTs from './examples/field.ts' with { loader: 'text' };
import { ComboboxCustomExample } from './examples/custom';
import customHtml from './examples/custom.html' with { loader: 'text' };
// @ts-expect-error The text loader returns the file's source, not the module.
import customTs from './examples/custom.ts' with { loader: 'text' };
import { ComboboxSearchExample } from './examples/search';
import searchHtml from './examples/search.html' with { loader: 'text' };
// @ts-expect-error The text loader returns the file's source, not the module.
import searchTs from './examples/search.ts' with { loader: 'text' };
import { ComboboxGroupsExample } from './examples/groups';
import groupsHtml from './examples/groups.html' with { loader: 'text' };
// @ts-expect-error The text loader returns the file's source, not the module.
import groupsTs from './examples/groups.ts' with { loader: 'text' };
import { ComboboxMultipleExample } from './examples/multiple';
import multipleHtml from './examples/multiple.html' with { loader: 'text' };
// @ts-expect-error The text loader returns the file's source, not the module.
import multipleTs from './examples/multiple.ts' with { loader: 'text' };
import { ComboboxEditableExample } from './examples/editable';
import editableHtml from './examples/editable.html' with { loader: 'text' };
// @ts-expect-error The text loader returns the file's source, not the module.
import editableTs from './examples/editable.ts' with { loader: 'text' };
import { ComboboxChipsExample } from './examples/chips';
import chipsHtml from './examples/chips.html' with { loader: 'text' };
// @ts-expect-error The text loader returns the file's source, not the module.
import chipsTs from './examples/chips.ts' with { loader: 'text' };
import { ComboboxFreeEntryExample } from './examples/free-entry';
import freeEntryHtml from './examples/free-entry.html' with { loader: 'text' };
// @ts-expect-error The text loader returns the file's source, not the module.
import freeEntryTs from './examples/free-entry.ts' with { loader: 'text' };
import { ComboboxSizingExample } from './examples/sizing';
import sizingHtml from './examples/sizing.html' with { loader: 'text' };
import { ComboboxDisabledExample } from './examples/disabled';
import disabledHtml from './examples/disabled.html' with { loader: 'text' };
import { ComboboxSubmissionExample } from './examples/submission';
import submissionHtml from './examples/submission.html' with { loader: 'text' };

const PAGE: DocsPageData = {
  title: 'Combobox',
  lead: 'A select-like button or an editable text field with rich options, search, multiple selection as chips and free entry, built on the menu.',
  bootstrapDocs: 'https://getbootstrap.com/docs/6.0/forms/combobox/',
  sections: [
    {
      id: 'example',
      title: 'Example',
      description:
        'Point a <code>bsCombobox</code> button at a <code>bsComboboxMenu</code> of <code>bsComboboxOption</code> buttons. Its value is the selected option’s <code>value</code>, bound with <code>[formControl]</code>, <code>[(ngModel)]</code>, <code>[formField]</code> or <code>[(value)]</code>. The menu opens with a click, <kbd>Enter</kbd>, <kbd>Space</kbd> or the arrow keys, and arrow keys move between options.',
      example: ComboboxBasicExample,
      html: basicHtml,
      ts: basicTs,
    },
    {
      id: 'with-form-field',
      title: 'With form field',
      description:
        'In a <code>bsFormField</code>, the label names the combobox, and help text and feedback describe it. The combobox follows its form control’s validation state.',
      example: ComboboxFieldExample,
      html: fieldHtml,
      ts: fieldTs,
    },
    {
      id: 'custom-content',
      title: 'Custom content',
      description:
        'Options are ordinary buttons, so they can hold icons (<code>.menu-item-icon</code>) and descriptions (<code>.menu-item-content</code> and <code>.menu-item-description</code>). The combobox shows the first <code>.menu-item-content</code> span, or set <code>label</code> on the option. Set <code>check</code> on the menu for check marks on selected options.',
      example: ComboboxCustomExample,
      html: customHtml,
      ts: customTs,
    },
    {
      id: 'search-menu-items',
      title: 'Search menu items',
      description:
        'Put a <code>bsComboboxSearch</code> input in a <code>.combobox-search</code> at the top of the menu to filter options by their text, ignoring case and accents. It gets focus when the menu opens, and <kbd>↓</kbd> moves to the options. <kbd>Escape</kbd> clears the typed text, and pressing it again closes the menu. Add a <code>bsComboboxNoResults</code> message for when nothing matches.',
      example: ComboboxSearchExample,
      html: searchHtml,
      ts: searchTs,
    },
    {
      id: 'groups',
      title: 'Groups',
      description: 'Label groups of options with <code>.menu-header</code> elements.',
      example: ComboboxGroupsExample,
      html: groupsHtml,
      ts: groupsTs,
    },
    {
      id: 'multiple-select',
      title: 'Multiple select',
      description:
        'Set <code>multiple</code> to select several options. The value is an array, the menu stays open while you pick, and the button shows the count when more than one is selected. Change that text with <code>countText</code>.',
      example: ComboboxMultipleExample,
      html: multipleHtml,
      ts: multipleTs,
    },
    {
      id: 'sizing',
      title: 'Sizing',
      description:
        'Set <code>size</code> to <code>sm</code> or <code>lg</code> to match form control sizes.',
      example: ComboboxSizingExample,
      html: sizingHtml,
    },
    {
      id: 'disabled',
      title: 'Disabled',
      description:
        'Disable the whole combobox with <code>disabled</code> or its form control, or single options with <code>disabled</code> on the option.',
      example: ComboboxDisabledExample,
      html: disabledHtml,
    },
    {
      id: 'editable',
      title: 'Editable',
      description:
        'Point a <code>bsComboboxInput</code> at the same kind of menu to get a text field that filters the options as you type, ignoring case and accents. <kbd>↓</kbd> and <kbd>↑</kbd> highlight an option while focus stays in the field, and <kbd>Enter</kbd> selects it. Typing alone selects nothing, and editing a selected value clears it until an option is selected again. The field’s label also names the list. Add a <code>bsComboboxNoResults</code> message for when nothing matches.',
      example: ComboboxEditableExample,
      html: editableHtml,
      ts: editableTs,
    },
    {
      id: 'multiple-selections-as-chips',
      title: 'Multiple selections as chips',
      description:
        'With <code>multiple</code>, selected values show as chips in the field (Bootstrap’s <code>.combobox-control</code>), and choosing an option clears the typed text so you can search for the next. Each chip has a remove button. <kbd>Backspace</kbd> in the empty field moves to the last chip, <kbd>←</kbd> and <kbd>→</kbd> move between chips, <kbd>Shift</kbd> extends the selection, <kbd>Ctrl</kbd>/<kbd>Cmd</kbd>+<kbd>A</kbd> selects them all, and <kbd>Backspace</kbd> or <kbd>Delete</kbd> removes the selected chips. Clicking a chip selects it, with <kbd>Ctrl</kbd>/<kbd>Cmd</kbd> or <kbd>Shift</kbd> for several.',
      example: ComboboxChipsExample,
      html: chipsHtml,
      ts: chipsTs,
    },
    {
      id: 'free-entry-values',
      title: 'Free-entry values',
      description:
        'Set <code>allowCustom</code> to accept text that matches no option: <kbd>Enter</kbd> adds it as a value. Text that matches an option’s label selects that option, and text that matches a selected value adds nothing. Set <code>separator</code> to split typed or pasted text into several values, <code>maxItems</code> to limit how many can be selected, and <code>createOnBlur</code> to add unfinished text when focus leaves the field. The menu is optional with <code>allowCustom</code>.',
      example: ComboboxFreeEntryExample,
      html: freeEntryHtml,
      ts: freeEntryTs,
    },
    {
      id: 'form-submission',
      title: 'Form submission',
      description:
        'Set <code>name</code> to submit the value with a native form: the combobox renders a hidden input, with values joined by commas when <code>multiple</code>. A <code>bsComboboxInput</code> renders one hidden input per value instead, like Bootstrap’s.',
      example: ComboboxSubmissionExample,
      html: submissionHtml,
    },
  ],
  api: [
    {
      name: 'BsCombobox',
      selector: 'button[bsCombobox]',
      exportAs: 'bsCombobox',
      inputs: [
        {
          name: 'menu',
          type: 'BsComboboxMenu',
          description: 'The menu of options. Required.',
        },
        {
          name: 'value',
          type: 'unknown',
          default: 'null',
          description: 'Selected option value, or an array with multiple. Supports [(value)].',
        },
        {
          name: 'multiple',
          type: 'boolean',
          default: 'false',
          description: 'Selects several options.',
        },
        {
          name: 'placeholder',
          type: 'string',
          default: "''",
          description: 'Text shown when nothing is selected.',
        },
        {
          name: 'name',
          type: 'string | null',
          default: 'null',
          description: 'Name of a hidden input that submits the value with a native form.',
        },
        {
          name: 'size',
          type: "'sm' | 'md' | 'lg'",
          default: "'md'",
          description: 'Size of the button.',
        },
        {
          name: 'maxItems',
          type: 'number | null',
          default: 'null',
          description: 'Maximum number of values with multiple.',
        },
        {
          name: 'compareWith',
          type: '(a, b) => boolean',
          default: 'Object.is',
          description: 'Compares option values with the value.',
        },
        {
          name: 'countText',
          type: '(count: number) => string',
          default: '`${count} selected`',
          description: 'Text shown when several options are selected.',
        },
        {
          name: 'disabled',
          type: 'boolean',
          default: 'false',
          description: 'Disables the control. Forms also disable it through the form control.',
        },
        {
          name: 'id',
          type: 'string',
          default: 'generated',
          description: 'Element id. Generated when not set, and used for the field’s label.',
        },
        {
          name: 'validation',
          type: "'auto' | 'valid' | 'invalid' | 'none'",
          default: "'auto'",
          description: 'Validation styles. auto follows the bound Angular form control.',
        },
      ],
      outputs: [
        {
          name: 'valueChange',
          type: 'unknown',
          description: 'Emits the value when the user selects an option.',
        },
      ],
      methods: [
        {
          name: 'select(value)',
          type: 'void',
          description: 'Selects an option, or toggles it with multiple.',
        },
        {
          name: 'isSelected(value)',
          type: 'boolean',
          description: 'Whether a value is selected.',
        },
        {
          name: 'show() / hide() / toggle()',
          type: 'void',
          description: 'Opens or closes the menu.',
        },
        {
          name: 'isOpen()',
          type: 'boolean',
          description: 'Whether the menu is open.',
        },
      ],
    },
    {
      name: 'BsComboboxInput',
      selector: 'div[bsComboboxInput]',
      exportAs: 'bsComboboxInput',
      inputs: [
        {
          name: 'menu',
          type: 'BsComboboxMenu | null',
          default: 'null',
          description: 'The menu of options. Optional with allowCustom.',
        },
        {
          name: 'value',
          type: 'unknown',
          default: 'null',
          description:
            'Selected option value (or typed text with allowCustom), or an array with multiple. Supports [(value)].',
        },
        {
          name: 'multiple',
          type: 'boolean',
          default: 'false',
          description: 'Selects several values, shown as chips in the field.',
        },
        {
          name: 'allowCustom',
          type: 'boolean',
          default: 'false',
          description: 'Accepts typed text that matches no option as a value.',
        },
        {
          name: 'separator',
          type: 'string | null',
          default: 'null',
          description: 'Character that splits typed or pasted text into several values.',
        },
        {
          name: 'createOnBlur',
          type: 'boolean',
          default: 'false',
          description: 'With allowCustom, adds the typed text when focus leaves the field.',
        },
        {
          name: 'maxItems',
          type: 'number | null',
          default: 'null',
          description: 'Maximum number of values with multiple.',
        },
        {
          name: 'placeholder',
          type: 'string',
          default: "''",
          description: 'Placeholder of the field.',
        },
        {
          name: 'name',
          type: 'string | null',
          default: 'null',
          description:
            'Name of hidden inputs that submit the value with a native form, one per value.',
        },
        {
          name: 'size',
          type: "'sm' | 'md' | 'lg'",
          default: "'md'",
          description: 'Size of the field without multiple.',
        },
        {
          name: 'compareWith',
          type: '(a, b) => boolean',
          default: 'Object.is',
          description: 'Compares option values with the value.',
        },
        {
          name: 'removeLabel',
          type: 'string',
          default: "'Remove'",
          description:
            'Start of the chips’ remove buttons’ accessible names, followed by the label.',
        },
        {
          name: 'selectedChipText',
          type: 'string',
          default: "'Selected for removal'",
          description: 'Accessible description of chips selected for removal.',
        },
        {
          name: 'addedText',
          type: '(labels: string[]) => string',
          default: '“Added French”',
          description:
            "Text announced to screen readers when values are added. Return '' to stay silent.",
        },
        {
          name: 'removedText',
          type: '(labels: string[]) => string',
          default: '“Removed French”',
          description:
            "Text announced to screen readers when values are removed. Return '' to stay silent.",
        },
        {
          name: 'inputId',
          type: 'string | null',
          default: 'null',
          description: 'Id of the text field, for a <label for>. Generated when not set.',
        },
        {
          name: 'aria-label',
          type: 'string | null',
          default: 'null',
          description: 'Accessible name of the field, when it has no visible label.',
        },
        {
          name: 'disabled',
          type: 'boolean',
          default: 'false',
          description: 'Disables the control. Forms also disable it through the form control.',
        },
        {
          name: 'validation',
          type: "'auto' | 'valid' | 'invalid' | 'none'",
          default: "'auto'",
          description:
            'Validation styles of the field. auto follows the bound Angular form control.',
        },
      ],
      outputs: [
        {
          name: 'valueChange',
          type: 'unknown',
          description: 'Emits the value when the user selects, adds or removes a value.',
        },
      ],
      methods: [
        {
          name: 'select(value)',
          type: 'void',
          description: 'Selects a value, or toggles it with multiple. Clears the typed text.',
        },
        {
          name: 'add(value)',
          type: 'boolean',
          description:
            'Adds a value. Returns false when it is already selected or the field is full.',
        },
        {
          name: 'removeValue(value)',
          type: 'boolean',
          description: 'Removes a selected value. Returns false when it isn’t selected.',
        },
        {
          name: 'clear()',
          type: 'void',
          description: 'Removes every value and the typed text.',
        },
        {
          name: 'isSelected(value)',
          type: 'boolean',
          description: 'Whether a value is selected.',
        },
        {
          name: 'focus()',
          type: 'void',
          description: 'Focuses the text field.',
        },
        {
          name: 'show() / hide() / toggle()',
          type: 'void',
          description: 'Opens or closes the menu.',
        },
        {
          name: 'isOpen()',
          type: 'boolean',
          description: 'Whether the menu is open.',
        },
      ],
    },
    {
      name: 'BsComboboxMenu',
      selector: '[bsComboboxMenu]',
      exportAs: 'bsComboboxMenu',
      inputs: [
        {
          name: 'check',
          type: 'boolean',
          default: 'false',
          description: 'Shows check marks on selected options. Always on with multiple.',
        },
        {
          name: 'placement',
          type: 'BsResponsivePlacement',
          default: "'bottom-start'",
          description: 'Where the menu opens.',
        },
        {
          name: 'offset',
          type: 'number | [skidding, distance] | function',
          default: '2',
          description: 'Distance from the field, as on bsMenu.',
        },
        {
          name: 'boundary',
          type: "'clippingParents' | HTMLElement",
          default: "'clippingParents'",
          description: 'What the menu has to stay inside of.',
        },
      ],
      methods: [
        {
          name: 'query()',
          type: 'string',
          description: 'Current search text, lowercased and without accents.',
        },
        {
          name: 'noResults()',
          type: 'boolean',
          description: 'Whether no option matches the search.',
        },
      ],
    },
    {
      name: 'BsComboboxOption',
      selector: 'button[bsComboboxOption]',
      exportAs: 'bsComboboxOption',
      inputs: [
        {
          name: 'value',
          type: 'unknown',
          description: 'Value of the option. Required.',
        },
        {
          name: 'label',
          type: 'string | undefined',
          default: 'undefined',
          description:
            'Text shown in the combobox when selected. Defaults to the first .menu-item-content span, or the text.',
        },
        {
          name: 'disabled',
          type: 'boolean',
          default: 'false',
          description: 'Disables the option. Options also disable when a maxItems field is full.',
        },
      ],
      methods: [
        {
          name: 'selected()',
          type: 'boolean',
          description: 'Whether the option is selected.',
        },
        {
          name: 'displayLabel()',
          type: 'string',
          description: 'Text shown in the combobox when the option is selected.',
        },
      ],
    },
    {
      name: 'BsComboboxSearch',
      selector: 'input[bsComboboxSearch]',
      inputs: [],
    },
    {
      name: 'BsComboboxNoResults',
      selector: '[bsComboboxNoResults]',
      inputs: [],
    },
  ],
};

@Component({
  selector: 'docs-combobox-page',
  imports: [DocsPage],
  template: '<docs-page [page]="page" />',
})
export default class ComboboxPage {
  protected readonly page = PAGE;
}
